import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { AI_CONFIG } from "@/lib/ai/config";
import { getModelPricing, calculateSimulatedCost } from "@/lib/ai/pricing";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "7d"; // today, 7d, 30d, all
    const activeModel = AI_CONFIG.GEMINI_MODEL || "gemini-3.5-flash-lite";

    const todayIso = new Date().toISOString().split("T")[0];

    // 1. Fetch Today's Daily Usage Count
    const { data: usageRow } = await supabase
      .from("ai_daily_usage")
      .select("count")
      .eq("date", todayIso)
      .maybeSingle();

    const todayUsed = usageRow?.count || 0;
    const dailyLimit = AI_CONFIG.DAILY_REQUEST_CAP || 50;
    const remainingRequests = Math.max(0, dailyLimit - todayUsed);

    // 2. Determine Date Cutoff
    let startDate: string | null = null;
    const now = new Date();
    if (range === "today") {
      startDate = todayIso;
    } else if (range === "7d") {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      startDate = d.toISOString().split("T")[0];
    } else if (range === "30d") {
      const d = new Date();
      d.setDate(d.getDate() - 29);
      startDate = d.toISOString().split("T")[0];
    }

    // 3. Fetch Token Logs from Supabase
    let logs: any[] = [];
    try {
      let query = supabase
        .from("ai_token_logs")
        .select("*")
        .order("created_at", { ascending: false });

      if (startDate) {
        query = query.gte("date", startDate);
      }

      const { data, error } = await query;
      if (!error && data) {
        logs = data;
      }
    } catch (err) {
      console.warn("Could not query ai_token_logs table:", err);
    }

    // 4. Fallback / Seed from ai_batch_logs if ai_token_logs has no data yet
    if (logs.length === 0) {
      try {
        const { data: batchLogs } = await supabase
          .from("ai_batch_logs")
          .select("id, created_at, summary")
          .order("created_at", { ascending: false })
          .limit(30);

        if (batchLogs && batchLogs.length > 0) {
          logs = batchLogs.map((b) => {
            const date = b.created_at.split("T")[0];
            // Reasonable benchmark estimate for structured parser
            const prompt_tokens = 920;
            const candidates_tokens = 240;
            return {
              id: b.id,
              created_at: b.created_at,
              date,
              model: activeModel,
              prompt_tokens,
              candidates_tokens,
              total_tokens: prompt_tokens + candidates_tokens,
              duration_ms: 780,
              action_summary: b.summary || "Parsed activity note",
              modules: ["finance", "habits"],
              status: "success",
              batch_id: b.id,
              is_estimated: true,
            };
          });

          // Filter by startDate if applied
          if (startDate) {
            logs = logs.filter((l) => l.date >= startDate!);
          }
        }
      } catch (err) {
        console.warn("Could not fallback to ai_batch_logs:", err);
      }
    }

    // 5. Aggregate metrics
    let totalPromptTokens = 0;
    let totalCandidatesTokens = 0;
    let totalTokens = 0;
    let totalDurationMs = 0;
    let totalCount = logs.length;

    // Daily breakdown dictionary for chart
    const dailyMap: Record<
      string,
      { prompt: number; candidates: number; total: number; count: number }
    > = {};

    for (const log of logs) {
      const p = Number(log.prompt_tokens) || 0;
      const c = Number(log.candidates_tokens) || 0;
      const t = Number(log.total_tokens) || p + c;
      const d = Number(log.duration_ms) || 0;

      totalPromptTokens += p;
      totalCandidatesTokens += c;
      totalTokens += t;
      totalDurationMs += d;

      const dateKey = log.date || log.created_at?.split("T")[0] || todayIso;
      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = { prompt: 0, candidates: 0, total: 0, count: 0 };
      }
      dailyMap[dateKey].prompt += p;
      dailyMap[dateKey].candidates += c;
      dailyMap[dateKey].total += t;
      dailyMap[dateKey].count += 1;
    }

    // Pricing models catalog
    const { pricing } = await getModelPricing();
    const activePricing =
      pricing.find((m) => m.model_id === activeModel) || pricing[0];

    // Estimated cost under standard paid rates
    const estimatedCostUsd = calculateSimulatedCost(
      totalPromptTokens,
      totalCandidatesTokens,
      activePricing.prompt_per_1m,
      activePricing.completion_per_1m
    );

    // Build timeline chart data
    const chartData = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([dateStr, stats]) => {
        const parts = dateStr.split("-");
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const month = monthNames[parseInt(parts[1], 10) - 1] || parts[1];
        const day = parts[2];
        const displayDate = `${month} ${day}`;

        const dayCost = calculateSimulatedCost(
          stats.prompt,
          stats.candidates,
          activePricing.prompt_per_1m,
          activePricing.completion_per_1m
        );

        return {
          date: dateStr,
          displayDate,
          promptTokens: stats.prompt,
          candidatesTokens: stats.candidates,
          totalTokens: stats.total,
          requests: stats.count,
          costUsd: Number(dayCost.toFixed(4)),
        };
      });

    // If chartData is empty, add today with 0 for rendering empty state smoothly
    if (chartData.length === 0) {
      const parts = todayIso.split("-");
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const displayDate = `${monthNames[parseInt(parts[1], 10) - 1]} ${parts[2]}`;
      chartData.push({
        date: todayIso,
        displayDate,
        promptTokens: 0,
        candidatesTokens: 0,
        totalTokens: 0,
        requests: 0,
        costUsd: 0,
      });
    }

    const avgLatencyMs =
      totalCount > 0 ? Math.round(totalDurationMs / totalCount) : 0;

    // Separate counts for Flash and Pro for today
    const todayLogs = logs.filter((l) => (l.date === todayIso || l.created_at?.startsWith(todayIso)));
    const proTodayUsed = todayLogs.filter((l) => l.model?.toLowerCase().includes("pro")).length;
    const flashTodayUsed = todayLogs.filter((l) => !l.model?.toLowerCase().includes("pro")).length;

    const requestedModel = (searchParams.get("model") || req.headers.get("x-gemini-model") || activeModel).trim();
    const isPro = requestedModel.toLowerCase().includes("pro");
    const currentTierUsed = isPro ? proTodayUsed : (flashTodayUsed || todayUsed);
    const currentTierLimit = isPro ? 50 : (AI_CONFIG.DAILY_REQUEST_CAP || 1500);
    const currentTierRemaining = Math.max(0, currentTierLimit - currentTierUsed);

    return NextResponse.json({
      ok: true,
      plan: "Google Gemini Free Tier",
      activeModel: requestedModel,
      isFreePlan: true,
      dailyQuota: {
        activeTier: isPro ? "pro" : "flash",
        todayUsed: currentTierUsed,
        limit: currentTierLimit,
        remaining: currentTierRemaining,
        percentUsed: Math.min(100, Math.round((currentTierUsed / currentTierLimit) * 100)),
        resetTime: "00:00 IST",
        isIndependentBuckets: true,
        flashQuota: {
          used: flashTodayUsed || (isPro ? 0 : todayUsed),
          limit: 1500,
          remaining: Math.max(0, 1500 - (flashTodayUsed || (isPro ? 0 : todayUsed))),
        },
        proQuota: {
          used: proTodayUsed,
          limit: 50,
          remaining: Math.max(0, 50 - proTodayUsed),
        },
        freeTierLimits: {
          rpm: isPro ? 2 : (activePricing.free_rpm || 15),
          rpd: currentTierLimit,
          tpm: isPro ? 32_000 : 1_000_000,
        },
      },
      summary: {
        totalTokens,
        totalPromptTokens,
        totalCandidatesTokens,
        promptRatio:
          totalTokens > 0
            ? Math.round((totalPromptTokens / totalTokens) * 100)
            : 0,
        totalRequests: totalCount,
        estimatedCostUsd: Number(estimatedCostUsd.toFixed(4)),
        savedVsPaidUsd: Number(estimatedCostUsd.toFixed(4)),
        avgLatencyMs,
      },
      chartData,
      recentLogs: logs.slice(0, 50),
    });
  } catch (err: any) {
    console.error("Error in GET /api/ai/tokens:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to generate token analytics." },
      { status: 500 }
    );
  }
}
