import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { AI_CONFIG } from "@/lib/ai/config";
import { fetchDatabaseNames } from "@/lib/ai/matcher";
import { callGeminiAgent } from "@/lib/ai/gemini";

export async function POST(req: NextRequest) {
  try {
    // 1. Passcode Authentication
    const serverPasscode = process.env.APP_PASSCODE;
    const clientPasscode = req.headers.get("x-app-passcode");

    if (serverPasscode && serverPasscode.trim()) {
      if (!clientPasscode || clientPasscode.trim() !== serverPasscode.trim()) {
        return NextResponse.json(
          { ok: false, error: "Invalid passcode. Please enter the correct passcode." },
          { status: 401 }
        );
      }
    }

    // 2. Parse payload & determine active model
    const body = await req.json().catch(() => ({}));
    const { text, timezone = "Asia/Kolkata", date } = body;
    const clientRequestedModel = (req.headers.get("x-gemini-model") || body.model || "").trim();
    const effectiveModel = clientRequestedModel || AI_CONFIG.GEMINI_MODEL;
    const isPro = effectiveModel.toLowerCase().includes("pro");
    const activeDailyCap = isPro ? 50 : (AI_CONFIG.DAILY_REQUEST_CAP || 1500);

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { ok: false, error: "Please provide spoken or typed text to process." },
        { status: 400 }
      );
    }

    const todayIso = date || new Date().toISOString().split("T")[0];

    // 3. Separate Quota Checks for Flash vs Pro
    let tierTodayCount = 0;
    try {
      let logQuery = supabase
        .from("ai_token_logs")
        .select("id", { count: "exact", head: true })
        .eq("date", todayIso);

      if (isPro) {
        logQuery = logQuery.ilike("model", "%pro%");
      } else {
        logQuery = logQuery.not("model", "ilike", "%pro%");
      }

      const { count, error: countErr } = await logQuery;
      if (!countErr && typeof count === "number") {
        tierTodayCount = count;
      } else {
        const { data: usageRow } = await supabase
          .from("ai_daily_usage")
          .select("count")
          .eq("date", todayIso)
          .maybeSingle();
        tierTodayCount = usageRow?.count || 0;
      }
    } catch {
      tierTodayCount = 0;
    }

    if (tierTodayCount >= activeDailyCap) {
      return NextResponse.json(
        {
          ok: false,
          error: `Daily quota limit reached for ${effectiveModel} (${tierTodayCount}/${activeDailyCap} requests used today). ${
            isPro
              ? "Your 1,500 daily Gemini Flash requests are still available! Switch to Flash mode to continue."
              : "Please try again tomorrow."
          }`,
          isQuotaExceeded: true,
        },
        { status: 429 }
      );
    }

    // 4. Match Context: Fetch Short Lists of Names from Database
    const dbNames = await fetchDatabaseNames();

    // 5. Call Gemini
    const geminiResult = await callGeminiAgent(text.trim(), todayIso, timezone, dbNames, effectiveModel);

    if (!geminiResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: geminiResult.error || "Failed to process text with AI agent.",
        },
        { status: geminiResult.status || 500 }
      );
    }

    // 6. Increment Daily Usage Counter in Supabase
    const newCount = tierTodayCount + 1;
    await supabase.from("ai_daily_usage").upsert(
      {
        date: todayIso,
        count: newCount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "date" }
    );

    // 7. Generate a unique batch ID for this voice/text note
    const batchId = crypto.randomUUID();
    const modelUsed = geminiResult.modelUsed || AI_CONFIG.GEMINI_MODEL;
    const promptTokens = geminiResult.tokens?.promptTokens || 0;
    const candidatesTokens = geminiResult.tokens?.candidatesTokens || 0;
    const totalTokens = geminiResult.tokens?.totalTokens || (promptTokens + candidatesTokens);
    const durationMs = geminiResult.durationMs || 0;
    const modules = Array.from(new Set(geminiResult.events?.map((e) => e.module).filter(Boolean) || []));

    // 8. Persist token audit log
    try {
      await supabase.from("ai_token_logs").insert({
        id: crypto.randomUUID(),
        date: todayIso,
        model: modelUsed,
        prompt_tokens: promptTokens,
        candidates_tokens: candidatesTokens,
        total_tokens: totalTokens,
        duration_ms: durationMs,
        action_summary: geminiResult.summary || `Parsed ${geminiResult.events?.length || 0} activities`,
        modules,
        status: "success",
        batch_id: batchId,
      });
    } catch (logErr) {
      console.warn("Could not write to ai_token_logs:", logErr);
    }

    return NextResponse.json({
      ok: true,
      batchId,
      summary: geminiResult.summary,
      events: geminiResult.events || [],
      clarificationQuestion: geminiResult.clarificationQuestion || "",
      modelUsed,
      usage: {
        todayUsed: newCount,
        limit: activeDailyCap,
        tokens: {
          promptTokens,
          candidatesTokens,
          totalTokens,
        },
        durationMs,
      },
    });
  } catch (err: any) {
    console.error("Error in /api/ai/process:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || "Internal server error occurred while processing AI request.",
      },
      { status: 500 }
    );
  }
}
