import { NextRequest, NextResponse } from "next/server";
import { runAgentQuery, AgentChatMessage } from "@/lib/ai/agent/engine";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { messages, preferredModel, timezone, todayIso } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Missing or invalid 'messages' array in request body." },
        { status: 400 }
      );
    }

    const result = await runAgentQuery(messages as AgentChatMessage[], {
      preferredModel,
      timezone,
      todayIso,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.answer || result.error || "Failed to process query.",
          modelUsed: result.modelUsed,
        },
        { status: result.status || 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      answer: result.answer,
      toolTraces: result.toolTraces,
      modelUsed: result.modelUsed,
      tokens: result.tokens,
      durationMs: result.durationMs,
    });
  } catch (err: any) {
    console.error("Error in /api/ai/agent:", err);
    return NextResponse.json(
      { ok: false, error: err?.message || "Internal server error occurred while processing agent query." },
      { status: 500 }
    );
  }
}
