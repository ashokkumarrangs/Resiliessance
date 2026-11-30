/**
 * SEED RUNNER FOR NEWLY CREATED TABLES
 *
 * Populates:
 * - diet_targets
 * - diet_food_library
 * - diet_combos
 * - diet_logs (2,013 rows)
 * - diet_water_logs (183 rows)
 * - biometrics_targets
 * - biometrics_logs (135 rows)
 * - tamil_relationship_master (61 rows)
 * - ai_model_pricing (7 models)
 * - ai_token_logs (183 rows)
 */

import { createClient } from "@supabase/supabase-js";
import { SeededRNG } from "./rng";
import { generateDietBiometricsSeed } from "./modules/diet_biometrics";
import { INITIAL_RELATIONSHIP_MASTER } from "../../lib/services/relationships";
import * as fs from "fs";
import * as path from "path";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

async function batchInsert<T>(tableName: string, rows: T[], chunkSize = 400) {
  console.log(`Inserting into ${tableName} (${rows.length} rows)...`);
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const { error } = await supabase.from(tableName).upsert(chunk as any);
    if (error) {
      console.error(`Error inserting chunk ${i} into ${tableName}:`, error);
      throw error;
    }
  }
  console.log(`  ✓ Successfully inserted ${rows.length} rows into ${tableName}`);
}

async function run() {
  console.log("================================================================================");
  console.log("  NUTRITION, BIOMETRICS & SYSTEM TABLES SEED RUNNER");
  console.log("================================================================================\n");

  const rng = new SeededRNG(42);
  const diet = generateDietBiometricsSeed(rng);

  // 1. Diet Target
  const targetRow = {
    id: "default",
    calories: diet.target.calories,
    protein: diet.target.protein,
    carbs: diet.target.carbs,
    fat: diet.target.fat,
    fiber: diet.target.fiber,
    water_goal: diet.target.water_goal,
    updated_at: new Date().toISOString()
  };
  await batchInsert("diet_targets", [targetRow]);

  // 2. Food Library
  await batchInsert("diet_food_library", diet.foodLibrary);

  // 3. Combos
  const comboRows = diet.combos.map(c => ({
    id: c.id,
    name: c.name,
    items: c.items
  }));
  await batchInsert("diet_combos", comboRows);

  // 4. Diet Logs
  await batchInsert("diet_logs", diet.logs, 400);

  // 5. Water Logs
  const waterRows = Object.entries(diet.waterLogs).map(([date, amount_ml]) => ({
    date,
    amount_ml: Number(amount_ml)
  }));
  await batchInsert("diet_water_logs", waterRows, 400);

  // 6. Biometrics Targets
  const bioTargets = diet.biometricTargets.map(bt => ({
    metric_type: bt.metric_type,
    target_value: bt.target_value
  }));
  await batchInsert("biometrics_targets", bioTargets);

  // 7. Biometrics Logs
  const bioLogs = diet.biometricsLogs.map(bl => ({
    id: bl.id,
    date: bl.date,
    metric_type: bl.metric_type,
    value: bl.value,
    notes: bl.notes
  }));
  await batchInsert("biometrics_logs", bioLogs, 300);

  // 8. Tamil Relationship Master
  await batchInsert("tamil_relationship_master", INITIAL_RELATIONSHIP_MASTER, 100);

  // 9. AI Model Pricing
  const pricingCatalog = [
    {
      model_id: "gemini-3.5-flash-lite",
      name: "Gemini 3.5 Flash Lite",
      provider: "Google",
      prompt_per_1m: 0.075,
      completion_per_1m: 0.30,
      free_tier_available: true,
      free_rpm: 15,
      free_rpd: 1500,
      context_window_k: 1000
    },
    {
      model_id: "gemini-3.5-flash",
      name: "Gemini 3.5 Flash",
      provider: "Google",
      prompt_per_1m: 0.15,
      completion_per_1m: 0.60,
      free_tier_available: true,
      free_rpm: 15,
      free_rpd: 1500,
      context_window_k: 1000
    },
    {
      model_id: "gemini-2.5-flash",
      name: "Gemini 2.5 Flash",
      provider: "Google",
      prompt_per_1m: 0.15,
      completion_per_1m: 0.60,
      free_tier_available: true,
      free_rpm: 15,
      free_rpd: 1500,
      context_window_k: 1000
    },
    {
      model_id: "gemini-2.5-pro",
      name: "Gemini 2.5 Pro",
      provider: "Google",
      prompt_per_1m: 1.25,
      completion_per_1m: 5.00,
      free_tier_available: true,
      free_rpm: 2,
      free_rpd: 50,
      context_window_k: 2000
    },
    {
      model_id: "claude-3-5-sonnet",
      name: "Claude 3.5 Sonnet",
      provider: "Anthropic",
      prompt_per_1m: 3.00,
      completion_per_1m: 15.00,
      free_tier_available: false,
      free_rpm: 0,
      free_rpd: 0,
      context_window_k: 200
    },
    {
      model_id: "gpt-4o",
      name: "GPT-4o",
      provider: "OpenAI",
      prompt_per_1m: 2.50,
      completion_per_1m: 10.00,
      free_tier_available: false,
      free_rpm: 0,
      free_rpd: 0,
      context_window_k: 128
    },
    {
      model_id: "gpt-4o-mini",
      name: "GPT-4o Mini",
      provider: "OpenAI",
      prompt_per_1m: 0.15,
      completion_per_1m: 0.60,
      free_tier_available: false,
      free_rpm: 0,
      free_rpd: 0,
      context_window_k: 128
    }
  ];
  await batchInsert("ai_model_pricing", pricingCatalog);

  // 10. AI Token Logs (183 days of realistic prompt token usage)
  const tokenLogs: any[] = [];
  const dates = Object.keys(diet.waterLogs); // 183 calendar days
  for (let i = 0; i < dates.length; i++) {
    const d = dates[i];
    const isHeavy = i >= 30 && i <= 60; // July crunch
    const requestsCount = isHeavy ? 6 : (i % 3 === 0 ? 3 : 1);
    for (let r = 0; r < requestsCount; r++) {
      const prompt = 600 + Math.floor(rng.next() * 500);
      const candidates = 150 + Math.floor(rng.next() * 200);
      tokenLogs.push({
        date: d,
        model: "gemini-3.5-flash-lite",
        prompt_tokens: prompt,
        candidates_tokens: candidates,
        total_tokens: prompt + candidates,
        duration_ms: 450 + Math.floor(rng.next() * 400),
        action_summary: r === 0 ? "Daily journal entry parsing" : "Expense categorisation & habit check",
        modules: ["finance", "habits"],
        status: "success"
      });
    }
  }
  await batchInsert("ai_token_logs", tokenLogs, 300);

  // Update manifest.json
  const manifestPath = path.resolve(process.cwd(), "seed/manifest.json");
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
    manifest.table_counts["diet_targets"] = 1;
    manifest.table_counts["diet_food_library"] = diet.foodLibrary.length;
    manifest.table_counts["diet_combos"] = comboRows.length;
    manifest.table_counts["diet_logs"] = diet.logs.length;
    manifest.table_counts["diet_water_logs"] = waterRows.length;
    manifest.table_counts["biometrics_targets"] = bioTargets.length;
    manifest.table_counts["biometrics_logs"] = bioLogs.length;
    manifest.table_counts["tamil_relationship_master"] = INITIAL_RELATIONSHIP_MASTER.length;
    manifest.table_counts["ai_model_pricing"] = pricingCatalog.length;
    manifest.table_counts["ai_token_logs"] = tokenLogs.length;

    manifest.total_rows_inserted = Object.values(manifest.table_counts).reduce(
      (a: any, b: any) => a + b,
      0
    );
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");
  }

  console.log("\n================================================================================");
  console.log("  ALL MISSING TABLES POPULATED IN DATABASE SUCCESSFULLY!");
  console.log("================================================================================");
}

run().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
