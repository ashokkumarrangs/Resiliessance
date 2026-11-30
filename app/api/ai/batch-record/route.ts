import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const serverPasscode = process.env.APP_PASSCODE;
    const clientPasscode = req.headers.get("x-app-passcode");

    if (serverPasscode && serverPasscode.trim()) {
      if (!clientPasscode || clientPasscode.trim() !== serverPasscode.trim()) {
        return NextResponse.json(
          { ok: false, error: "Invalid passcode." },
          { status: 401 }
        );
      }
    }

    const body = await req.json().catch(() => ({}));
    const { batchId, rawInput, summary, createdItems } = body;

    if (!batchId) {
      return NextResponse.json(
        { ok: false, error: "batchId is required." },
        { status: 400 }
      );
    }

    const { error } = await supabase.from("ai_batch_logs").insert({
      id: batchId,
      raw_input: rawInput || "",
      summary: summary || "",
      created_items: createdItems || [],
      is_reverted: false,
    });

    if (error) {
      console.error("Failed to record batch log:", error);
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: "Batch recorded successfully." });
  } catch (err: any) {
    console.error("Error in /api/ai/batch-record:", err);
    return NextResponse.json({ ok: false, error: err?.message }, { status: 500 });
  }
}
