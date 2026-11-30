import { NextRequest, NextResponse } from "next/server";
import { getModelPricing, syncLatestPricing } from "@/lib/ai/pricing";

export async function GET(req: NextRequest) {
  try {
    const data = await getModelPricing();
    return NextResponse.json({
      ok: true,
      ...data,
    });
  } catch (err: any) {
    console.error("Error in GET /api/ai/pricing:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch model pricing catalog." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const result = await syncLatestPricing();
    return NextResponse.json({
      ok: true,
      message: "Successfully synchronized model pricing to latest benchmarks.",
      ...result,
    });
  } catch (err: any) {
    console.error("Error in POST /api/ai/pricing:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to update latest pricing." },
      { status: 500 }
    );
  }
}
