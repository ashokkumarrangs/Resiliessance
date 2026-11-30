import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { AI_CONFIG } from "@/lib/ai/config";

export async function GET(req: NextRequest) {
  try {
    const todayIso = new Date().toISOString().split("T")[0];

    const { data: usageRow } = await supabase
      .from("ai_daily_usage")
      .select("count")
      .eq("date", todayIso)
      .maybeSingle();

    const todayUsed = usageRow?.count || 0;

    return NextResponse.json({
      ok: true,
      model: AI_CONFIG.GEMINI_MODEL,
      limit: AI_CONFIG.DAILY_REQUEST_CAP,
      todayUsed,
      remaining: Math.max(0, AI_CONFIG.DAILY_REQUEST_CAP - todayUsed),
      date: todayIso,
      hasPasscodeConfigured: Boolean(process.env.APP_PASSCODE && process.env.APP_PASSCODE.trim()),
    });
  } catch (err: any) {
    console.error("Error in /api/ai/stats:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch AI usage statistics." },
      { status: 500 }
    );
  }
}
