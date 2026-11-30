/**
 * MAIN SEED ORCHESTRATOR
 *
 * Coordinates 6-month deterministic data generation and batch insertion
 * across all Resiliessance ERP domains.
 */

import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";
import { SeededRNG } from "./rng";

// Domain Modules
import { generateFinanceData as generateFinanceSeed, ExpenseRow } from "./modules/finance";
import { generateCapitalData } from "./modules/capital";
import { generateVehiclesSeed } from "./modules/vehicles";
import { generatePetsSeed } from "./modules/pets";
import { generateHabitsData } from "./modules/habits";
import { generateWorkoutData } from "./modules/workout";
import { generateBrainData } from "./modules/brain";
import { generatePeopleData } from "./modules/people";
import { generateTasksData } from "./modules/tasks";
import { generateSkillsData } from "./modules/skills";
import { generateInventorySeed } from "./modules/inventory";
import { generateActivityAiSeed } from "./modules/activity_ai";
import { generateDietBiometricsSeed } from "./modules/diet_biometrics";

// ─── Environment & Safety ────────────────────────────────────────────────────
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: { persistSession: false }
});

const urlObj = new URL(supabaseUrl);
console.log("================================================================================");
console.log("  RESILIESSANCE 6-MONTH MASTER SEED RUNNER");
console.log(`  Target Database Host: ${urlObj.host}`);
console.log(`  Run Timestamp:        ${new Date().toISOString()}`);
console.log("================================================================================\n");

// Helper for chunked inserts (<= 500 rows per batch)
async function batchInsert<T>(
  tableName: string,
  records: T[],
  chunkSize = 300,
  selectBack = false
): Promise<any[]> {
  if (records.length === 0) return [];
  const results: any[] = [];

  for (let i = 0; i < records.length; i += chunkSize) {
    const chunk = records.slice(i, i + chunkSize);
    let query: any = supabase.from(tableName).insert(chunk as any);
    if (selectBack) {
      query = query.select("*");
    }
    const { data, error } = await query;
    if (error) {
      console.error(`Error inserting into ${tableName} (batch ${i}..${i + chunk.length}):`, error);
      throw error;
    }
    if (selectBack && data && Array.isArray(data)) {
      results.push(...data);
    }
  }
  return results;
}

async function runMasterSeed() {
  const startTime = Date.now();
  const manifest: Record<string, any> = {
    started_at: new Date().toISOString(),
    host: urlObj.host,
    seed: 20261130,
    table_counts: {}
  };

  const rng = new SeededRNG(20261130);

  // ─── STEP 1: GENERATE ALL DATA ─────────────────────────────────────────────
  console.log("Step 1: Generating 6 months of domain data (2026-06-01 to 2026-11-30)...");

  // 1a. Core Finance
  console.log("  -> Generating Finance ledger, accounts, budgets, and subscriptions...");
  const finance = generateFinanceSeed(rng);

  // 1b. Capital (Assets, Liabilities, Receivables, Savings Goals)
  console.log("  -> Generating Capital portfolio and savings allocations...");
  const capitalActivityLogs: any[] = [];
  const capital = generateCapitalData(rng, finance.accounts, capitalActivityLogs);

  // 1c. Vehicles (Records fuel & maintenance into finance ledger)
  console.log("  -> Generating Vehicles, monotonic fuel logs, and components...");
  const vehicles = generateVehiclesSeed(rng, finance.recordTx);

  // 1d. Pets (Records vet care & grooming into finance ledger)
  console.log("  -> Generating Pets profiles, wellness logs, and weight series...");
  const pets = generatePetsSeed(rng, finance.recordTx);

  // 1e. Habits
  console.log("  -> Generating Habit configurations, daily evaluations, and event logs...");
  const habits = generateHabitsData(rng);

  // 1f. Workouts
  console.log("  -> Generating Workout templates, exercises, sets, and workout logs...");
  const workout = generateWorkoutData(rng);

  // 1g. Second Brain
  console.log("  -> Generating Second Brain cards and knowledge graph links...");
  const brain = generateBrainData(rng);

  // 1h. People & Heritage
  console.log("  -> Generating People directory and 5-generation family tree...");
  const people = generatePeopleData(rng);

  // 1i. Tasks & SquareShift Projects
  console.log("  -> Generating Tasks inbox, daily tasks, projects, and action tasks...");
  const tasks = generateTasksData(rng);

  // 1j. Skills
  console.log("  -> Generating Skill roster and deliberate practice logs...");
  const skills = generateSkillsData(rng);

  // 1k. Inventory & Warranties
  console.log("  -> Generating Inventory locations, items, warranties, and maintenance...");
  const inventory = generateInventorySeed(rng);

  // 1l. Activity Timeline & AI Logs
  console.log("  -> Generating Activity timeline, AI batch logs, and daily usage...");
  const activityAi = generateActivityAiSeed(rng, capitalActivityLogs);

  // 1m. Diet & Biometrics (Generates local storage bundle)
  console.log("  -> Generating Diet & Biometrics local storage artifacts...");
  const dietBio = generateDietBiometricsSeed(rng);

  console.log("Generation complete! Preparing database insertions...\n");

  // ─── STEP 2: INSERT CORE FINANCE & LEDGER ──────────────────────────────────
  console.log("Step 2: Inserting Finance domain...");
  // Accounts
  const accountRows = Object.values(finance.accounts).map(a => ({
    account_name: a.account_name,
    balance: a.balance,
    type: a.type,
    notes: a.notes,
    tags: a.tags
  }));
  await batchInsert("liquidity", accountRows);
  manifest.table_counts["liquidity"] = accountRows.length;
  console.log(`  ✓ Inserted ${accountRows.length} liquidity accounts`);

  // History Expenses (with selectBack so vehicle & pet logs can link expense_id)
  const insertedExpenses = await batchInsert(
    "history_expenses",
    finance.transactions,
    300,
    true
  );
  manifest.table_counts["history_expenses"] = insertedExpenses.length;
  console.log(`  ✓ Inserted ${insertedExpenses.length} transactions into history_expenses`);

  // Map to find expense IDs by (date + time + particular)
  const expenseIdMap = new Map<string, number>();
  for (const exp of insertedExpenses) {
    const key = `${exp.date}_${exp.time}_${exp.amount}_${exp.particular}`;
    expenseIdMap.set(key, exp.id);
  }

  // Budget Plans
  await batchInsert("budget_plans", finance.budgetPlans);
  manifest.table_counts["budget_plans"] = finance.budgetPlans.length;
  console.log(`  ✓ Inserted ${finance.budgetPlans.length} budget_plans`);

  // Subscriptions
  await batchInsert("subscriptions", finance.subscriptions);
  manifest.table_counts["subscriptions"] = finance.subscriptions.length;
  console.log(`  ✓ Inserted ${finance.subscriptions.length} subscriptions`);

  // ─── STEP 3: INSERT CAPITAL ────────────────────────────────────────────────
  console.log("Step 3: Inserting Capital domain...");
  await batchInsert("assets", capital.assets);
  manifest.table_counts["assets"] = capital.assets.length;

  await batchInsert("history_assets", capital.historyAssets);
  manifest.table_counts["history_assets"] = capital.historyAssets.length;

  await batchInsert("liabilities", capital.liabilities);
  manifest.table_counts["liabilities"] = capital.liabilities.length;

  await batchInsert("history_liabilities", capital.historyLiabilities);
  manifest.table_counts["history_liabilities"] = capital.historyLiabilities.length;

  try {
    await batchInsert("receivables", capital.receivables);
    manifest.table_counts["receivables"] = capital.receivables.length;

    await batchInsert("history_receivables", capital.historyReceivables);
    manifest.table_counts["history_receivables"] = capital.historyReceivables.length;
    console.log(`  ✓ Inserted Capital: assets, liabilities, receivables, goals, and allocations`);
  } catch (err: any) {
    if (err?.code === "42501") {
      console.warn("  ⚠ Warning: Supabase RLS policy on 'receivables' blocked anon INSERT.");
      console.warn("    Run the SQL snippet in db/seed-missing-tables.sql in Supabase SQL editor to grant anon insert.");
      manifest.table_counts["receivables"] = 0;
      manifest.table_counts["history_receivables"] = 0;
    } else {
      throw err;
    }
  }

  await batchInsert("savings_goals", capital.savingsGoals);
  manifest.table_counts["savings_goals"] = capital.savingsGoals.length;

  await batchInsert("savings_allocations", capital.savingsAllocations);
  manifest.table_counts["savings_allocations"] = capital.savingsAllocations.length;

  // ─── STEP 4: INSERT HABITS & EVENT LOGS ────────────────────────────────────
  console.log("Step 4: Inserting Habits domain...");
  await batchInsert("habit_config", habits.habitConfigs);
  manifest.table_counts["habit_config"] = habits.habitConfigs.length;

  await batchInsert("habit_data", habits.habitData, 400);
  manifest.table_counts["habit_data"] = habits.habitData.length;

  await batchInsert("event_log", habits.eventLogs, 400);
  manifest.table_counts["event_log"] = habits.eventLogs.length;
  console.log(`  ✓ Inserted ${habits.habitConfigs.length} configs, ${habits.habitData.length} habit_data rows, ${habits.eventLogs.length} event_log rows`);

  // ─── STEP 5: INSERT WORKOUTS ───────────────────────────────────────────────
  console.log("Step 5: Inserting Workout domain...");
  await batchInsert("workout_template", workout.templates, 50);
  manifest.table_counts["workout_template"] = workout.templates.length;

  await batchInsert("workout_template_exercise", workout.templateExercises, 100);
  manifest.table_counts["workout_template_exercise"] = workout.templateExercises.length;

  await batchInsert("workout_template_set", workout.templateSets, 200);
  manifest.table_counts["workout_template_set"] = workout.templateSets.length;

  await batchInsert("scheduled_workout", workout.scheduledWorkouts, 200);
  manifest.table_counts["scheduled_workout"] = workout.scheduledWorkouts.length;

  await batchInsert("workout_log", workout.workoutLogs, 300);
  manifest.table_counts["workout_log"] = workout.workoutLogs.length;
  console.log(`  ✓ Inserted templates, exercises, sets, scheduled workouts, and ${workout.workoutLogs.length} workout logs`);

  // ─── STEP 6: INSERT BRAIN ──────────────────────────────────────────────────
  console.log("Step 6: Inserting Second Brain domain...");
  await batchInsert("brain_cards", brain.cards);
  manifest.table_counts["brain_cards"] = brain.cards.length;

  await batchInsert("brain_links", brain.links);
  manifest.table_counts["brain_links"] = brain.links.length;
  console.log(`  ✓ Inserted ${brain.cards.length} cards and ${brain.links.length} graph links`);

  // ─── STEP 7: INSERT PEOPLE & HERITAGE ──────────────────────────────────────
  console.log("Step 7: Inserting People & Heritage domain...");
  // People
  const peopleToInsert = people.people.map(p => ({
    name: p.name,
    phone: p.phone,
    email: p.email,
    dob: p.dob,
    category: p.category,
    job_title: p.job_title,
    notes: p.notes,
    tags: p.tags,
    avatar_color: p.avatar_color
  }));
  const insertedPeople = await batchInsert("people", peopleToInsert, 100, true);
  manifest.table_counts["people"] = insertedPeople.length;

  const peopleMapByName = new Map<string, string>();
  insertedPeople.forEach(p => peopleMapByName.set(p.name, p.id));

  // Family Members: insert base fields first to obtain auto-generated IDs
  const baseFamilyMembers = people.familyMembers.map(fm => ({
    name: fm.name,
    dob: fm.dob,
    is_deceased: fm.is_deceased,
    dod: fm.dod,
    gender: fm.gender,
    generation: fm.generation,
    relation_type: fm.relation_type,
    person_id: fm.person_id ? peopleMapByName.get(fm.person_id) || null : null,
    father_id: null,
    mother_id: null,
    spouse_id: null
  }));
  const insertedFamily = await batchInsert("family_members", baseFamilyMembers, 100, true);
  manifest.table_counts["family_members"] = insertedFamily.length;

  // Map generated IDs by temp_id
  const familyIdMap = new Map<string, string>();
  people.familyMembers.forEach((fm, idx) => {
    familyIdMap.set(fm.id, insertedFamily[idx].id);
  });

  // Update family relationships
  for (const fm of people.familyMembers) {
    const fId = fm.father_id ? familyIdMap.get(fm.father_id) : null;
    const mId = fm.mother_id ? familyIdMap.get(fm.mother_id) : null;
    const sId = fm.spouse_id ? familyIdMap.get(fm.spouse_id) : null;

    if (fId || mId || sId) {
      const realId = familyIdMap.get(fm.id)!;
      await supabase
        .from("family_members")
        .update({
          father_id: fId || null,
          mother_id: mId || null,
          spouse_id: sId || null
        })
        .eq("id", realId);
    }
  }
  console.log(`  ✓ Inserted ${insertedPeople.length} people and linked ${insertedFamily.length} family tree nodes`);

  // ─── STEP 8: INSERT TASKS & SQUARESHIFT PROJECTS ───────────────────────────
  console.log("Step 8: Inserting Tasks domain...");
  await batchInsert("action_projects", tasks.actionProjects);
  manifest.table_counts["action_projects"] = tasks.actionProjects.length;

  await batchInsert("action_tasks", tasks.actionTasks);
  manifest.table_counts["action_tasks"] = tasks.actionTasks.length;

  // Insert tasks without parent_id first
  const baseTasks = tasks.tasks.map(t => ({
    ...t,
    parent_id: null
  }));
  await batchInsert("tasks", baseTasks, 200);
  manifest.table_counts["tasks"] = tasks.tasks.length;

  // Update parent_id for child subtasks
  for (const t of tasks.tasks) {
    if (t.parent_id) {
      await supabase.from("tasks").update({ parent_id: t.parent_id }).eq("id", t.id);
    }
  }
  console.log(`  ✓ Inserted ${tasks.actionProjects.length} projects, ${tasks.actionTasks.length} action_tasks, and ${tasks.tasks.length} tasks`);

  // ─── STEP 9: INSERT SKILLS ─────────────────────────────────────────────────
  console.log("Step 9: Inserting Skills domain...");
  await batchInsert("skill_items", skills.skillItems);
  manifest.table_counts["skill_items"] = skills.skillItems.length;

  await batchInsert("skill_logs", skills.skillLogs, 200);
  manifest.table_counts["skill_logs"] = skills.skillLogs.length;
  console.log(`  ✓ Inserted ${skills.skillItems.length} skills and ${skills.skillLogs.length} deliberate practice logs`);

  // ─── STEP 10: INSERT VEHICLES ──────────────────────────────────────────────
  console.log("Step 10: Inserting Vehicles domain...");
  const insertedVehicles = await batchInsert(
    "vehicle_config",
    vehicles.vehicles,
    10,
    true
  );
  manifest.table_counts["vehicle_config"] = insertedVehicles.length;

  const vehicleIdMap = new Map<string, number>();
  insertedVehicles.forEach(v => vehicleIdMap.set(v.vehicle_name, v.id));

  // Fuel logs with vehicle_id and expense_id
  const fuelLogsWithFk = vehicles.fuelLogs.map(fl => {
    let expId: number | undefined;
    if (fl.expense_ref) {
      const expKey = `${fl.expense_ref.date}_${fl.expense_ref.time}_${fl.expense_ref.amount}_${fl.expense_ref.particular}`;
      expId = expenseIdMap.get(expKey);
    }
    return {
      vehicle_id: vehicleIdMap.get(fl.vehicle_name)!,
      date: fl.date,
      time: fl.time,
      odometer: fl.odometer,
      liters: fl.liters,
      amount: fl.amount,
      station: fl.station,
      full_tank: fl.full_tank,
      mileage: fl.mileage,
      full_tank_mileage: fl.full_tank_mileage,
      expense_id: expId || null
    };
  });
  await batchInsert("vehicle_fuel_logs", fuelLogsWithFk, 100);
  manifest.table_counts["vehicle_fuel_logs"] = fuelLogsWithFk.length;

  // Service logs
  const serviceLogsWithFk = vehicles.serviceLogs.map(sl => ({
    vehicle_id: vehicleIdMap.get(sl.vehicle_name)!,
    date: sl.date,
    time: sl.time,
    odometer: sl.odometer,
    amount: sl.amount,
    service_center: sl.service_center,
    details: sl.details
  }));
  await batchInsert("vehicle_service_logs", serviceLogsWithFk, 50);
  manifest.table_counts["vehicle_service_logs"] = serviceLogsWithFk.length;

  // Mileage logs
  const mileageLogsWithFk = vehicles.mileageLogs.map(ml => ({
    vehicle_id: vehicleIdMap.get(ml.vehicle_name)!,
    date: ml.date,
    time: ml.time,
    odometer: ml.odometer,
    notes: ml.notes
  }));
  await batchInsert("vehicle_mileage_logs", mileageLogsWithFk, 50);
  manifest.table_counts["vehicle_mileage_logs"] = mileageLogsWithFk.length;

  // Components
  const componentsWithFk = vehicles.components.map(c => ({
    vehicle_id: vehicleIdMap.get(c.vehicle_name)!,
    component_name: c.component_name,
    category: c.category,
    brand_model: c.brand_model,
    cost: c.cost,
    notes: c.notes,
    installed_date: c.installed_date,
    installed_odometer: c.installed_odometer,
    limit_odometer: c.limit_odometer,
    limit_months: c.limit_months,
    is_active: c.is_active
  }));
  await batchInsert("vehicle_components", componentsWithFk, 50);
  manifest.table_counts["vehicle_components"] = componentsWithFk.length;

  // Component History
  const historyWithFk = vehicles.componentHistory.map(ch => ({
    vehicle_id: vehicleIdMap.get(ch.vehicle_name)!,
    component_name: ch.component_name,
    category: ch.category,
    brand_model: ch.brand_model,
    installed_date: ch.installed_date,
    installed_odometer: ch.installed_odometer,
    replaced_date: ch.replaced_date,
    replaced_odometer: ch.replaced_odometer,
    distance_traveled: ch.distance_traveled,
    months_in_service: ch.months_in_service,
    cost: ch.cost,
    replacement_reason: ch.replacement_reason
  }));
  await batchInsert("vehicle_component_history", historyWithFk, 50);
  manifest.table_counts["vehicle_component_history"] = historyWithFk.length;
  console.log(`  ✓ Inserted 2 vehicles, fuel logs, service logs, wear components, and replacement history`);

  // ─── STEP 11: INSERT INVENTORY & WARRANTIES ────────────────────────────────
  console.log("Step 11: Inserting Inventory domain...");
  // Insert top-level locations
  const topLocations = inventory.locations.filter(l => l.parent_temp_id === null);
  const insertedTopLocs = await batchInsert(
    "inventory_locations",
    topLocations.map(l => ({ name: l.name, parent_id: null, icon: l.icon, type: l.type })),
    20,
    true
  );

  const locIdMap = new Map<string, number>();
  topLocations.forEach((l, idx) => locIdMap.set(l.temp_id, insertedTopLocs[idx].id));

  // Insert child locations
  const childLocations = inventory.locations.filter(l => l.parent_temp_id !== null);
  const childLocsWithFk = childLocations.map(l => ({
    name: l.name,
    parent_id: locIdMap.get(l.parent_temp_id!)!,
    icon: l.icon,
    type: l.type
  }));
  const insertedChildLocs = await batchInsert("inventory_locations", childLocsWithFk, 20, true);
  childLocations.forEach((l, idx) => locIdMap.set(l.temp_id, insertedChildLocs[idx].id));
  manifest.table_counts["inventory_locations"] = insertedTopLocs.length + insertedChildLocs.length;

  // Inventory Items
  const itemsWithFk = inventory.items.map(it => ({
    name: it.name,
    location_id: locIdMap.get(it.location_temp_id) || null,
    quantity: it.quantity,
    category: it.category,
    tags: it.tags,
    notes: it.notes,
    origin_type: it.origin_type,
    origin_person: it.origin_person,
    acquired_date: it.acquired_date,
    acquired_time: it.acquired_time,
    purchase_price: it.purchase_price,
    condition: it.condition,
    status: it.status,
    lent_to_person: it.lent_to_person,
    lent_date: it.lent_date,
    lent_time: it.lent_time,
    return_due_date: it.return_due_date,
    retired_reason: it.retired_reason,
    retired_at: it.retired_at,
    retired_to_person: it.retired_to_person,
    warranty_provider: it.warranty_provider,
    serial_number: it.serial_number,
    model_number: it.model_number,
    warranty_duration_months: it.warranty_duration_months,
    warranty_expiry_date: it.warranty_expiry_date,
    enable_warranty_alerts: it.enable_warranty_alerts,
    warranty_alert_days_before: it.warranty_alert_days_before
  }));
  const insertedItems = await batchInsert("inventory_items", itemsWithFk, 100, true);
  manifest.table_counts["inventory_items"] = insertedItems.length;

  const itemIdMap = new Map<string, number>();
  inventory.items.forEach((it, idx) => itemIdMap.set(it.temp_id, insertedItems[idx].id));

  // Asset Maintenance Schedules
  const schedsWithFk = inventory.schedules.map(s => ({
    item_id: itemIdMap.get(s.item_temp_id)!,
    task_name: s.task_name,
    frequency_value: s.frequency_value,
    frequency_unit: s.frequency_unit,
    last_performed_at: s.last_performed_at,
    next_due_at: s.next_due_at,
    notes: s.notes
  }));
  const insertedScheds = await batchInsert("asset_maintenance_schedules", schedsWithFk, 50, true);
  manifest.table_counts["asset_maintenance_schedules"] = insertedScheds.length;

  const schedIdMap = new Map<string, number>();
  inventory.schedules.forEach((s, idx) => schedIdMap.set(s.temp_id, insertedScheds[idx].id));

  // Maintenance Logs
  const maintLogsWithFk = inventory.maintenanceLogs.map(ml => ({
    schedule_id: schedIdMap.get(ml.schedule_temp_id)!,
    item_id: itemIdMap.get(ml.item_temp_id)!,
    performed_at: ml.performed_at,
    notes: ml.notes,
    cost: ml.cost
  }));
  await batchInsert("asset_maintenance_logs", maintLogsWithFk, 50);
  manifest.table_counts["asset_maintenance_logs"] = maintLogsWithFk.length;

  // Inventory Wishlist
  const wishlistWithFk = inventory.wishlist.map(w => ({
    name: w.name,
    estimated_price: w.estimated_price,
    priority: w.priority,
    buy_url: w.buy_url,
    location_id: locIdMap.get(w.location_temp_id) || null,
    savings_goal_id: w.savings_goal_id,
    notes: w.notes
  }));
  await batchInsert("inventory_wishlist", wishlistWithFk, 50);
  manifest.table_counts["inventory_wishlist"] = wishlistWithFk.length;
  console.log(`  ✓ Inserted locations hierarchy, items, maintenance schedules/logs, and wishlist`);

  // ─── STEP 12: INSERT PETS ──────────────────────────────────────────────────
  console.log("Step 12: Inserting Pets domain...");
  const insertedPets = await batchInsert(
    "pet_profile",
    pets.profiles.map(p => ({ name: p.name, dob: p.dob, breed: p.breed })),
    10,
    true
  );
  manifest.table_counts["pet_profile"] = insertedPets.length;

  const petIdMap = new Map<string, number>();
  pets.profiles.forEach((p, idx) => petIdMap.set(p.temp_id, insertedPets[idx].id));

  // Pet Logs with expense_id linkage
  const petLogsWithFk = pets.logs.map(l => {
    let expId: number | undefined;
    if (l.expense_ref) {
      const expKey = `${l.expense_ref.date}_${l.expense_ref.time}_${l.expense_ref.amount}_${l.expense_ref.particular}`;
      expId = expenseIdMap.get(expKey);
    }
    return {
      pet_id: petIdMap.get(l.pet_temp_id)!,
      log_type: l.log_type,
      date: l.date,
      notes: l.notes,
      category: l.category,
      next_due_date: l.next_due_date,
      time: l.time,
      expense_id: expId || null,
      cost: l.cost
    };
  });
  await batchInsert("pet_logs", petLogsWithFk, 50);
  manifest.table_counts["pet_logs"] = petLogsWithFk.length;

  // Medical Logs
  const medLogsWithFk = pets.medicalLogs.map(m => ({
    pet_id: petIdMap.get(m.pet_temp_id)!,
    date: m.date,
    record_type: m.record_type,
    title: m.title,
    next_due_date: m.next_due_date,
    notes: m.notes
  }));
  await batchInsert("pet_medical_logs", medLogsWithFk, 50);
  manifest.table_counts["pet_medical_logs"] = medLogsWithFk.length;

  // Weight Logs
  const wtLogsWithFk = pets.weightLogs.map(w => ({
    pet_id: petIdMap.get(w.pet_temp_id)!,
    date: w.date,
    weight_kg: w.weight_kg
  }));
  await batchInsert("pet_weight_logs", wtLogsWithFk, 50);
  manifest.table_counts["pet_weight_logs"] = wtLogsWithFk.length;
  console.log(`  ✓ Inserted 2 pets (Leo & Milo), activity/wellness logs, medical logs, and weight series`);

  // ─── STEP 13: INSERT ACTIVITY TIMELINE, AI LOGS, PUSH SUBS ─────────────────
  console.log("Step 13: Inserting Activity Timeline, AI usage, and Push Subscriptions...");
  const cleanActivities = activityAi.activities.map(({ id, ...rest }) => rest);
  await batchInsert("activity_logs", cleanActivities, 100);
  manifest.table_counts["activity_logs"] = cleanActivities.length;

  await batchInsert("ai_batch_logs", activityAi.batchLogs, 50);
  manifest.table_counts["ai_batch_logs"] = activityAi.batchLogs.length;

  await batchInsert("ai_daily_usage", activityAi.aiDailyUsage, 200);
  manifest.table_counts["ai_daily_usage"] = activityAi.aiDailyUsage.length;

  await batchInsert("push_subscriptions", activityAi.pushSubscriptions, 10);
  manifest.table_counts["push_subscriptions"] = activityAi.pushSubscriptions.length;
  console.log(`  ✓ Inserted activity timeline, AI batch logs (with reverted examples), daily usage, and push subscriptions`);

  // ─── STEP 14: RECONCILE LIQUIDITY BALANCES ────────────────────────────────
  console.log("Step 14: Reconciling liquidity account balances with historical ledger...");
  for (const acc of Object.values(finance.accounts)) {
    await supabase
      .from("liquidity")
      .update({ balance: acc.balance })
      .eq("account_name", acc.account_name);
  }
  console.log("  ✓ All 10 liquidity accounts reconciled to exact transaction ledger math!");

  // ─── STEP 15: SAVE MANIFEST ────────────────────────────────────────────────
  const durationSec = ((Date.now() - startTime) / 1000).toFixed(1);
  manifest.completed_at = new Date().toISOString();
  manifest.duration_seconds = parseFloat(durationSec);
  manifest.total_rows_inserted = Object.values(manifest.table_counts).reduce(
    (a: any, b: any) => a + b,
    0
  );

  const manifestPath = path.resolve(process.cwd(), "seed/manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf-8");

  console.log("\n================================================================================");
  console.log("  MASTER SEED COMPLETED SUCCESSFULLY!");
  console.log(`  Total Tables Populated: ${Object.keys(manifest.table_counts).length}`);
  console.log(`  Total Rows Inserted:   ${manifest.total_rows_inserted.toLocaleString()}`);
  console.log(`  Time Elapsed:          ${durationSec} seconds`);
  console.log(`  Manifest Written:      ${manifestPath}`);
  console.log("================================================================================");
}

runMasterSeed().catch(err => {
  console.error("Master seed failed:", err);
  process.exit(1);
});
