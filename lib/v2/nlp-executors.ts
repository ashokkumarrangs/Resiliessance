/**
 * Copied & fixed from components/fab/nlp/executors.ts for V2 isolation & schema correctness.
 *
 * Fixes vs V1 executors.ts:
 * 1. IMPLEMENTATION_MAP §6.5 #4: nutrition.log inserts into `diet_logs` via `dietService.addLogEntry`
 *    instead of the nonexistent `diet_log` table.
 * 2. Tasks: `action_tasks` uses `text` column; `tasks` uses `task` + `status`.
 * 3. Finance: `history_expenses` uses `account` (+ `subcategory` for transfers) & updates `liquidity`.
 * 4. Vehicle fuel: `vehicle_fuel_logs` uses `amount` & `station`.
 */

import { format, subDays } from "date-fns";
import { supabase } from "@/lib/supabase";
import { dietService } from "@/lib/services/diet";
import type { ModuleIntent } from "@/components/fab/nlp/intents";
import { formatINR } from "@/lib/v2/format";

function resolveDate(value: string | undefined): string {
  const today = new Date();
  if (!value || value === "today") return format(today, "yyyy-MM-dd");
  if (value === "yesterday") return format(subDays(today, 1), "yyyy-MM-dd");
  return value;
}

export type ExecuteResult =
  | { ok: true; message: string; undo?: () => Promise<void> }
  | { ok: false; error: string };

async function adjustLiquidity(accountName: string, delta: number): Promise<void> {
  if (!accountName || !Number.isFinite(delta) || delta === 0) return;
  const { data } = await supabase
    .from("liquidity")
    .select("balance")
    .eq("account_name", accountName)
    .maybeSingle();
  if (data) {
    const nextBal = (parseFloat(String(data.balance)) || 0) + delta;
    await supabase.from("liquidity").update({ balance: nextBal }).eq("account_name", accountName);
  }
}

export async function executeFinanceExpense(fields: Record<string, string>): Promise<ExecuteResult> {
  const amount = parseFloat(fields.amount) || 0;
  const account = fields.account || "Cash Wallet";
  const date = resolveDate(fields.date);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const { data, error } = await supabase
    .from("history_expenses")
    .insert([
      {
        date,
        time: nowTime,
        amount,
        type: "Expense",
        category: fields.category || "Others",
        subcategory: fields.subcategory || null,
        particular: fields.description || fields.category || "Expense",
        notes: fields.description || null,
        account,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  await adjustLiquidity(account, -amount).catch(() => undefined);
  return {
    ok: true,
    message: `Expense of ${formatINR(amount)} saved`,
    undo: data?.id
      ? async () => {
          await supabase.from("history_expenses").delete().eq("id", data.id);
          await adjustLiquidity(account, amount).catch(() => undefined);
        }
      : undefined,
  };
}

export async function executeFinanceIncome(fields: Record<string, string>): Promise<ExecuteResult> {
  const amount = parseFloat(fields.amount) || 0;
  const account = fields.account || "Cash Wallet";
  const date = resolveDate(fields.date);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const { data, error } = await supabase
    .from("history_expenses")
    .insert([
      {
        date,
        time: nowTime,
        amount,
        type: "Income",
        category: fields.category || "Income",
        particular: fields.description || "Income",
        notes: fields.description || null,
        account,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  await adjustLiquidity(account, amount).catch(() => undefined);
  return {
    ok: true,
    message: `Income of ${formatINR(amount)} saved`,
    undo: data?.id
      ? async () => {
          await supabase.from("history_expenses").delete().eq("id", data.id);
          await adjustLiquidity(account, -amount).catch(() => undefined);
        }
      : undefined,
  };
}

export async function executeFinanceTransfer(fields: Record<string, string>): Promise<ExecuteResult> {
  const amount = parseFloat(fields.amount) || 0;
  const fromAccount = fields.account || "Cash Wallet";
  const toAccount = fields.to_account || "";
  const date = resolveDate(fields.date);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const { data, error } = await supabase
    .from("history_expenses")
    .insert([
      {
        date,
        time: nowTime,
        amount,
        type: "Transfer",
        category: "Transfer",
        subcategory: toAccount ? `To: ${toAccount}` : "",
        particular: toAccount ? `Transfer to ${toAccount}` : "Transfer",
        account: fromAccount,
        notes: fields.description || null,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  await adjustLiquidity(fromAccount, -amount).catch(() => undefined);
  if (toAccount) await adjustLiquidity(toAccount, amount).catch(() => undefined);
  return {
    ok: true,
    message: `Transfer of ${formatINR(amount)} saved`,
    undo: data?.id
      ? async () => {
          await supabase.from("history_expenses").delete().eq("id", data.id);
          await adjustLiquidity(fromAccount, amount).catch(() => undefined);
          if (toAccount) await adjustLiquidity(toAccount, -amount).catch(() => undefined);
        }
      : undefined,
  };
}

export async function executeHabitLog(fields: Record<string, string>): Promise<ExecuteResult> {
  const value = fields.value === "__custom__" ? fields.custom_value ?? "1" : fields.value || "1";
  const date = resolveDate(fields.date);
  const status = value === "0" ? "Skipped" : "Success";
  const { error } = await supabase.from("habit_data").upsert(
    [
      {
        date,
        habit: fields.habit_name,
        value: value.toString(),
        status,
      },
    ],
    { onConflict: "date,habit" }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Habit "${fields.habit_name}" logged` };
}

export async function executeTask(fields: Record<string, string>): Promise<ExecuteResult> {
  const isSquareShift = fields.task_type === "squareshift";
  const dueDate = fields.due_date && fields.due_date !== "none" ? resolveDate(fields.due_date) : null;

  if (isSquareShift) {
    const { data, error } = await supabase
      .from("action_tasks")
      .insert([
        {
          text: fields.task_name,
          completed: false,
          is_today: fields.is_today === "true",
          is_high_priority: fields.is_high_priority === "true",
          due_date: dueDate,
        },
      ])
      .select("id")
      .single();
    if (error) return { ok: false, error: error.message };
    return {
      ok: true,
      message: `Work task "${fields.task_name}" added`,
      undo: data?.id
        ? async () => {
            await supabase.from("action_tasks").delete().eq("id", data.id);
          }
        : undefined,
    };
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert([
      {
        task: fields.task_name,
        status: "Pending",
        is_today: fields.is_today === "true",
        is_high_priority: fields.is_high_priority === "true",
        due_date: dueDate,
        is_inbox: false,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: `Task "${fields.task_name}" added`,
    undo: data?.id
      ? async () => {
          await supabase.from("tasks").delete().eq("id", data.id);
        }
      : undefined,
  };
}

export async function executeWorkout(fields: Record<string, string>): Promise<ExecuteResult> {
  const { data, error } = await supabase
    .from("workout_log")
    .insert([
      {
        date: resolveDate(fields.date),
        time: new Date().toTimeString().slice(0, 5),
        workout_name: fields.workout_name,
        reps: fields.reps ? parseInt(fields.reps, 10) : null,
        weight: fields.weight ? parseFloat(fields.weight) : null,
        duration_minutes: fields.duration_minutes ? parseInt(fields.duration_minutes, 10) : null,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: `Workout "${fields.workout_name}" logged`,
    undo: data?.id
      ? async () => {
          await supabase.from("workout_log").delete().eq("id", data.id);
        }
      : undefined,
  };
}

export async function executeNutritionLog(fields: Record<string, string>): Promise<ExecuteResult> {
  const date = resolveDate(fields.date);
  try {
    const entry = await dietService.addLogEntry({
      date,
      food_name: fields.food_name,
      meal_type: (fields.meal_type as "breakfast" | "lunch" | "dinner" | "snack") || "lunch",
      serving_size: 1,
      serving_unit: "serving",
      quantity: 1,
      calories: fields.calories ? parseFloat(fields.calories) : 0,
      protein: fields.protein_g ? parseFloat(fields.protein_g) : fields.protein ? parseFloat(fields.protein) : 0,
      carbs: fields.carbs_g ? parseFloat(fields.carbs_g) : fields.carbs ? parseFloat(fields.carbs) : 0,
      fat: fields.fat_g ? parseFloat(fields.fat_g) : fields.fat ? parseFloat(fields.fat) : 0,
      fiber: 0,
      is_supplement: false,
    });
    return {
      ok: true,
      message: `"${fields.food_name}" logged to nutrition`,
      undo: entry?.id
        ? async () => {
            await supabase.from("diet_logs").delete().eq("id", entry.id);
          }
        : undefined,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Could not save food log" };
  }
}

export async function executeBrainCard(fields: Record<string, string>): Promise<ExecuteResult> {
  const { data, error } = await supabase
    .from("brain_cards")
    .insert([
      {
        title: fields.title || (fields.content || "Note").slice(0, 60),
        body: fields.content || "",
        type: fields.note_type ?? "fleeting",
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: "Note saved to Second Brain",
    undo: data?.id
      ? async () => {
          await supabase.from("brain_cards").delete().eq("id", data.id);
        }
      : undefined,
  };
}

export async function executeVehicleFuel(fields: Record<string, string>): Promise<ExecuteResult> {
  const liters = parseFloat(fields.liters) || 0;
  const totalCost = parseFloat(fields.total_cost || fields.amount) || 0;
  const { data, error } = await supabase
    .from("vehicle_fuel_logs")
    .insert([
      {
        vehicle_id: fields.vehicle_id || null,
        date: resolveDate(fields.date),
        time: new Date().toTimeString().slice(0, 5),
        liters,
        amount: totalCost,
        station: fields.station || "",
        odometer: fields.odometer ? parseInt(fields.odometer, 10) : null,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: `Fuel log saved (${liters} L for ${formatINR(totalCost)})`,
    undo: data?.id
      ? async () => {
          await supabase.from("vehicle_fuel_logs").delete().eq("id", data.id);
        }
      : undefined,
  };
}

export async function executePetLog(fields: Record<string, string>): Promise<ExecuteResult> {
  const { data, error } = await supabase
    .from("pet_logs")
    .insert([
      {
        pet_id: fields.pet_id || null,
        date: resolveDate(fields.date),
        time: new Date().toTimeString().slice(0, 5),
        log_type: fields.log_type || "General",
        notes: fields.notes || null,
        cost: fields.cost ? parseFloat(fields.cost) : null,
      },
    ])
    .select("id")
    .single();
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: `Pet log (${fields.log_type || "Care"}) saved`,
    undo: data?.id
      ? async () => {
          await supabase.from("pet_logs").delete().eq("id", data.id);
        }
      : undefined,
  };
}

export async function executeIntent(
  module: ModuleIntent,
  fields: Record<string, string>
): Promise<ExecuteResult> {
  switch (module) {
    case "finance.expense":
      return executeFinanceExpense(fields);
    case "finance.income":
      return executeFinanceIncome(fields);
    case "finance.transfer":
      return executeFinanceTransfer(fields);
    case "habit.log":
      return executeHabitLog(fields);
    case "task.add":
      return executeTask(fields);
    case "workout.log":
      return executeWorkout(fields);
    case "nutrition.log":
      return executeNutritionLog(fields);
    case "brain.add":
      return executeBrainCard(fields);
    case "vehicle.fuel":
      return executeVehicleFuel(fields);
    case "pet.log":
      return executePetLog(fields);
    default:
      return { ok: false, error: "Unknown intent — nothing was saved." };
  }
}
