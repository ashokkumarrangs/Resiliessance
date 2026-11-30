import { createClient } from "@supabase/supabase-js";
import fs from "fs";

// Load .env.local
const envContent = fs.readFileSync(".env.local", "utf8");
const envVars: Record<string, string> = {};
for (const line of envContent.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const eq = trimmed.indexOf("=");
  if (eq > -1) {
    envVars[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
  }
}

const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing Supabase credentials in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function wipeTable(tableName: string, pkCol: string = "id") {
  try {
    // Check if table exists by doing a select limit 1
    const { count, error: countErr, data } = await supabase
      .from(tableName)
      .select("*", { count: "exact" })
      .limit(1);

    if (countErr || count === null) {
      console.log(`  [SKIP] ${tableName} does not exist in DB`);
      return;
    }

    if (count === 0) {
      console.log(`  [EMPTY] ${tableName} (0 rows)`);
      return;
    }

    // Special handling for self-referencing tables: null out self-FKs first
    if (tableName === "tasks") {
      await supabase.from("tasks").update({ parent_id: null }).not("parent_id", "is", null);
    } else if (tableName === "family_members") {
      await supabase.from("family_members").update({ father_id: null, mother_id: null, spouse_id: null }).not("id", "is", null);
    } else if (tableName === "inventory_locations") {
      await supabase.from("inventory_locations").update({ parent_id: null }).not("parent_id", "is", null);
    }

    const { error: delErr } = await supabase
      .from(tableName)
      .delete()
      .not(pkCol, "is", null);

    if (delErr) {
      console.error(`  [ERROR] Failed to wipe ${tableName}:`, delErr.message);
      throw delErr;
    }

    console.log(`  [WIPED] ${tableName} (${count} rows deleted)`);
  } catch (err: any) {
    console.error(`  [FAIL] ${tableName}: ${err.message}`);
    throw err;
  }
}

export async function runWipe() {
  console.log("=== STARTING DATABASE WIPE ===");
  console.log(`Target Host: ${new URL(supabaseUrl).host}`);

  // FK-Safe Wipe Order (children before parents)
  const steps: [string, string][] = [
    // 1. Savings allocations & maintenance logs & wishlists
    ["savings_allocations", "id"],
    ["inventory_wishlist", "id"],
    ["asset_maintenance_logs", "id"],
    ["asset_maintenance_schedules", "id"],

    // 2. Vehicle logs & components
    ["vehicle_component_history", "id"],
    ["vehicle_components", "id"],
    ["vehicle_fuel_logs", "id"],
    ["vehicle_service_logs", "id"],
    ["vehicle_mileage_logs", "id"],

    // 3. Pets
    ["pet_logs", "id"],
    ["pet_medical_logs", "id"],
    ["pet_weight_logs", "id"],

    // 4. Brain
    ["brain_links", "id"],
    ["brain_cards", "id"],

    // 5. Workout
    ["workout_template_set", "id"],
    ["workout_template_exercise", "id"],
    ["scheduled_workout", "id"],
    ["workout_template", "id"],
    ["workout_log", "id"],

    // 6. Habits & Events
    ["habit_data", "id"],
    ["event_log", "id"],
    ["habit_config", "id"],

    // 7. Finance & Capital History
    ["history_assets", "id"],
    ["history_liabilities", "id"],
    ["history_receivables", "id"],
    ["history_expenses", "id"],
    ["budget_plans", "id"],
    ["subscriptions", "id"],
    ["savings_goals", "id"],
    ["assets", "id"],
    ["liabilities", "party"],
    ["receivables", "id"],
    ["liquidity", "account_name"],

    // 8. Tasks & SquareShift
    ["action_tasks", "id"],
    ["action_projects", "id"],
    ["tasks", "id"],

    // 9. Skills
    ["skill_logs", "id"],
    ["skill_items", "id"],

    // 10. Inventory & Vehicles & People
    ["inventory_items", "id"],
    ["inventory_locations", "id"],
    ["vehicle_config", "id"],
    ["pet_profile", "id"],
    ["family_members", "id"],
    ["people", "id"],

    // 11. Activity & AI & Push
    ["activity_logs", "id"],
    ["ai_batch_logs", "id"],
    ["ai_daily_usage", "date"],
    ["push_subscriptions", "id"],

    // 12. Diet & Biometrics if exist
    ["diet_logs", "id"],
    ["diet_water_logs", "date"],
    ["diet_combos", "id"],
    ["diet_food_library", "id"],
    ["diet_targets", "id"],
    ["biometrics_logs", "id"],
    ["biometrics_targets", "metric_type"],
    ["biometrics_definitions", "id"]
  ];

  for (const [table, pk] of steps) {
    await wipeTable(table, pk);
  }

  console.log("\n=== VERIFYING ALL TABLES ARE EMPTY ===");
  let hasRemaining = false;
  for (const [table] of steps) {
    const { count, error } = await supabase.from(table).select("*", { count: "exact" }).limit(1);
    if (!error && count && count > 0) {
      console.warn(`  [WARNING] ${table} still has ${count} rows!`);
      hasRemaining = true;
    }
  }

  if (!hasRemaining) {
    console.log("  [SUCCESS] All target tables are confirmed at 0 rows!");
  } else {
    throw new Error("Some tables could not be wiped completely.");
  }
}

if (import.meta.url.endsWith(process.argv[1]) || process.argv[1]?.endsWith("wipe.ts")) {
  runWipe().catch((err) => {
    console.error("Wipe failed:", err);
    process.exit(1);
  });
}
