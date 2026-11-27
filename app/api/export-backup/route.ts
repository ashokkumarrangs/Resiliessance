import { supabase } from "@/lib/supabase";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const tables = [
      "history_expenses",
      "liquidity",
      "budget_plans",
      "assets",
      "liabilities",
      "subscriptions",
      "savings_goals",
      "savings_allocations",
      "habit_config",
      "habit_data",
      "tasks",
      "action_tasks",
      "workout_log",
      "workout_template",
      "scheduled_workout",
      "vehicle_config",
      "vehicle_fuel_logs",
      "vehicle_service_logs",
      "vehicle_mileage_logs",
      "pet_profile",
      "pet_logs",
      "brain_cards",
      "brain_links",
      "skill_items",
      "skill_logs",
      "inventory_items",
      "people",
      "family_members",
    ];

    const results: Record<string, any[]> = {};
    let totalRecords = 0;

    await Promise.all(
      tables.map(async (table) => {
        try {
          const { data, error } = await supabase.from(table).select("*");
          if (!error && data) {
            results[table] = data;
            totalRecords += data.length;
          } else {
            results[table] = [];
          }
        } catch {
          results[table] = [];
        }
      })
    );

    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];

    const backupPayload = {
      app: "Resiliessance Life OS",
      version: "1.0",
      export_date: now.toISOString(),
      total_records: totalRecords,
      tables: results,
    };

    const jsonString = JSON.stringify(backupPayload, null, 2);

    return new Response(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="resiliessance-backup-${dateStr}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Failed to export backup: " + err.message },
      { status: 500 }
    );
  }
}
