import { NextRequest, NextResponse } from "next/server";
import { AI_CONFIG } from "@/lib/ai/config";
import { supabase } from "@/lib/supabase";

interface CorrelationDataPoint {
  x: number;
  y: number;
  date: string;
  dow: number;
}

interface CorrelationRequestBody {
  mode?: "single" | "scan";
  xLabel?: string;
  yLabel?: string;
  r?: number | null;
  dataPoints?: CorrelationDataPoint[];
  scanCandidates?: Array<{
    pairId: string;
    xLabel: string;
    yLabel: string;
    r: number;
    sampleSize: number;
  }>;
}

export async function POST(req: NextRequest) {
  try {
    const body: CorrelationRequestBody = await req.json();
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { ok: false, error: "GEMINI_API_KEY is not configured in server environment." },
        { status: 500 }
      );
    }

    const model = AI_CONFIG.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const endpoint = `${AI_CONFIG.API_BASE_URL}/models/${model}:generateContent?key=${apiKey}`;

    const startTime = Date.now();
    let prompt = "";

    if (body.mode === "scan") {
      // Matrix Scan Mode: Analyzing multiple pairs to extract top 3 life discoveries
      const candidates = (body.scanCandidates || []).slice(0, 15);
      prompt = `You are a world-class Behavioral Scientist and Personal Performance Epidemiologist.
Below is a matrix of mathematical correlations across a person's real-life data (habits, spending, workouts, tasks):

${candidates.map((c, i) => `${i + 1}. ${c.xLabel} vs ${c.yLabel} -> Pearson r: ${c.r.toFixed(2)} (n=${c.sampleSize} days)`).join("\n")}

YOUR MISSION:
Identify the top 3 most significant, surprising, or actionable real-life relationships.
For each of the top 3, explain:
1. The Real-Life Meaning (why this is happening in human terms, avoid pure math jargon)
2. Practical Consequence (what this costs or benefits the user)
3. One concrete Actionable Advice (what behavioral tweak to test for 7 days)

FORMAT YOUR RESPONSE IN CLEAN MARKDOWN with bold highlights and bullet points.`;
    } else {
      // Single Pair Deep Dive Mode
      const { xLabel, yLabel, r, dataPoints = [] } = body;
      const validPoints = dataPoints.slice(0, 60);

      // Compute simple stats for prompt context
      const xVals = validPoints.map((p) => p.x);
      const yVals = validPoints.map((p) => p.y);
      const avgX = xVals.length ? (xVals.reduce((a, b) => a + b, 0) / xVals.length).toFixed(1) : "0";
      const avgY = yVals.length ? (yVals.reduce((a, b) => a + b, 0) / yVals.length).toFixed(1) : "0";
      const minX = xVals.length ? Math.min(...xVals) : 0;
      const maxX = xVals.length ? Math.max(...xVals) : 0;

      // Compute day of week distribution
      const dowAgg: Record<number, { xSum: number; ySum: number; count: number }> = {};
      validPoints.forEach((p) => {
        if (!dowAgg[p.dow]) dowAgg[p.dow] = { xSum: 0, ySum: 0, count: 0 };
        dowAgg[p.dow].xSum += p.x;
        dowAgg[p.dow].ySum += p.y;
        dowAgg[p.dow].count += 1;
      });

      prompt = `You are a world-class Behavioral Scientist and Personal Performance Coach.
Analyze the real-life correlation between these two aspects of the user's life:
- Variable X: "${xLabel}" (Average: ${avgX}, Range: ${minX} to ${maxX})
- Variable Y: "${yLabel}" (Average: ${avgY})
- Pearson Correlation Coefficient: ${r !== null && r !== undefined ? r.toFixed(2) : "Insufficient"}
- Sample Size: ${validPoints.length} recorded days

Recent data sample:
${validPoints.slice(-10).map((p) => `Date: ${p.date} (Day ${p.dow}): ${xLabel} = ${p.x}, ${yLabel} = ${p.y}`).join("\n")}

PROVIDE A CONCISE, DEEP REAL-LIFE ANALYSIS (4 sections):
1. **Real-Life Meaning**: Translate this statistical relationship into human terms. Explain the psychological, physiological, or environmental mechanics behind why these two variables move together or inversely.
2. **The Golden Sweet Spot / Threshold**: Identify what specific range of ${xLabel} appears to yield the optimal result for ${yLabel} (e.g. "Between X and Y is optimal").
3. **The Hidden Lag Effect**: Explain how changes in ${xLabel} on Day 0 likely propagate into ${yLabel} on Day +1 (e.g., fatigue, compounding momentum, or financial debt).
4. **Actionable Prescription**: Give ONE concrete, testable 7-day behavioral experiment the user can implement starting today.

Tone: Objective, empathetic, sharp, and practical. Format with Markdown headers and bullet points.`;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generation_config: { temperature: 0.2 },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { ok: false, error: `Gemini API error: ${errText}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    const answer = data.candidates?.[0]?.content?.parts?.[0]?.text || "No analysis generated.";
    const durationMs = Date.now() - startTime;
    const usage = data.usageMetadata;

    // Log to ai_token_logs table
    try {
      const todayIso = new Date().toISOString().split("T")[0];
      await supabase.from("ai_token_logs").insert({
        id: crypto.randomUUID(),
        date: todayIso,
        model,
        prompt_tokens: usage?.promptTokenCount || 0,
        candidates_tokens: usage?.candidatesTokenCount || 0,
        total_tokens: usage?.totalTokenCount || 0,
        duration_ms: durationMs,
        action_summary: `Correlation Insights: ${body.xLabel || "Matrix"} vs ${body.yLabel || "Scan"}`,
        modules: ["reports", "correlations", "habits"],
        status: "success",
      });
    } catch (e) {
      console.warn("Could not write correlation token log:", e);
    }

    return NextResponse.json({
      ok: true,
      analysis: answer,
      modelUsed: model,
      durationMs,
      tokens: {
        totalTokens: usage?.totalTokenCount || 0,
      },
    });
  } catch (err: any) {
    console.error("Error in /api/ai/correlations:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
