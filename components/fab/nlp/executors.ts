import { supabase } from "@/lib/supabase";
import { format, subDays } from "date-fns";
import { ModuleIntent } from "./intents";

/** Resolve "today" / "yesterday" / "pick" (ISO string) to a yyyy-MM-dd string */
function resolveDate(value: string): string {
  const today = new Date();
  if (value === "today") return format(today, "yyyy-MM-dd");
  if (value === "yesterday") return format(subDays(today, 1), "yyyy-MM-dd");
  // Otherwise it's already an ISO date string from the date picker
  return value;
}

export type ExecuteResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

// ─── Finance: Expense ─────────────────────────────────────────────────────────
export async function executeFinanceExpense(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("history_expenses").insert([
    {
      date: resolveDate(fields.date),
      amount: parseFloat(fields.amount),
      type: "Expense",
      category: fields.category,
      subcategory: fields.subcategory || null,
      notes: fields.description || null,
      source_account: fields.account,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Expense of ₹${fields.amount} saved!` };
}

// ─── Finance: Income ──────────────────────────────────────────────────────────
export async function executeFinanceIncome(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("history_expenses").insert([
    {
      date: resolveDate(fields.date),
      amount: parseFloat(fields.amount),
      type: "Income",
      category: "Income",
      notes: fields.description || null,
      destination_account: fields.account,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Income of ₹${fields.amount} saved!` };
}

// ─── Finance: Transfer ────────────────────────────────────────────────────────
export async function executeFinanceTransfer(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("history_expenses").insert([
    {
      date: resolveDate(fields.date),
      amount: parseFloat(fields.amount),
      type: "Transfer",
      category: "Transfer",
      source_account: fields.account,
      destination_account: fields.to_account,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return {
    ok: true,
    message: `Transfer of ₹${fields.amount} from ${fields.account} → ${fields.to_account} saved!`,
  };
}

// ─── Habit: Log ───────────────────────────────────────────────────────────────
export async function executeHabitLog(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const value = fields.value === "__custom__" ? fields.custom_value ?? "1" : fields.value;
  const { error } = await supabase.from("habit_data").upsert(
    [
      {
        date: resolveDate(fields.date),
        habit: fields.habit_name,
        value: value.toString(),
      },
    ],
    { onConflict: "date, habit" }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Habit "${fields.habit_name}" logged!` };
}

// ─── Task: Add ────────────────────────────────────────────────────────────────
export async function executeTask(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const isSquareShift = fields.task_type === "squareshift";
  const dueDate =
    fields.due_date && fields.due_date !== "none"
      ? resolveDate(fields.due_date)
      : null;

  if (isSquareShift) {
    const { error } = await supabase.from("action_tasks").insert([
      {
        task_name: fields.task_name,
        completed: false,
        is_today: fields.is_today === "true",
        is_high_priority: fields.is_high_priority === "true",
        due_date: dueDate,
      },
    ]);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("tasks").insert([
      {
        task: fields.task_name,
        status: "Pending",
        is_today: fields.is_today === "true",
        is_high_priority: fields.is_high_priority === "true",
        due_date: dueDate,
      },
    ]);
    if (error) return { ok: false, error: error.message };
  }
  return { ok: true, message: `Task "${fields.task_name}" added!` };
}

// ─── Workout: Log ─────────────────────────────────────────────────────────────
export async function executeWorkout(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("workout_log").insert([
    {
      date: resolveDate(fields.date),
      workout_name: fields.workout_name,
      reps: fields.reps ? parseInt(fields.reps) : null,
      weight: fields.weight ? parseFloat(fields.weight) : null,
      duration_minutes: fields.duration_minutes
        ? parseInt(fields.duration_minutes)
        : null,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Workout "${fields.workout_name}" logged!` };
}

// ─── Nutrition: Log ───────────────────────────────────────────────────────────
export async function executeNutritionLog(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("diet_log").insert([
    {
      date: resolveDate(fields.date),
      food_name: fields.food_name,
      calories: fields.calories ? parseFloat(fields.calories) : null,
      protein_g: fields.protein_g ? parseFloat(fields.protein_g) : null,
      carbs_g: fields.carbs_g ? parseFloat(fields.carbs_g) : null,
      fat_g: fields.fat_g ? parseFloat(fields.fat_g) : null,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `"${fields.food_name}" logged to nutrition!` };
}

// ─── Second Brain: Add ────────────────────────────────────────────────────────
export async function executeBrainCard(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("brain_cards").insert([
    {
      title: fields.title || fields.content.substring(0, 60),
      body: fields.content,
      type: fields.note_type ?? "fleeting",
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: "Note saved to Second Brain!" };
}

// ─── Vehicle: Fuel ────────────────────────────────────────────────────────────
export async function executeVehicleFuel(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("vehicle_fuel_logs").insert([
    {
      vehicle_id: fields.vehicle_id,
      date: resolveDate(fields.date),
      liters: parseFloat(fields.liters),
      total_cost: parseFloat(fields.total_cost),
      price_per_liter: fields.liters && fields.total_cost
        ? parseFloat(fields.total_cost) / parseFloat(fields.liters)
        : null,
      odometer: fields.odometer ? parseInt(fields.odometer) : null,
      full_tank: fields.full_tank === "true",
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Fuel log saved — ${fields.liters}L for ₹${fields.total_cost}!` };
}

// ─── Pet: Log ─────────────────────────────────────────────────────────────────
export async function executePetLog(
  fields: Record<string, string>
): Promise<ExecuteResult> {
  const { error } = await supabase.from("pet_logs").insert([
    {
      pet_id: fields.pet_id,
      date: resolveDate(fields.date),
      log_type: fields.log_type,
      notes: fields.notes || null,
      cost: fields.cost ? parseFloat(fields.cost) : null,
    },
  ]);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: `Pet log (${fields.log_type}) saved!` };
}

// ─── Master dispatcher ────────────────────────────────────────────────────────
export async function executeIntent(
  module: ModuleIntent,
  fields: Record<string, string>
): Promise<ExecuteResult> {
  switch (module) {
    case "finance.expense":  return executeFinanceExpense(fields);
    case "finance.income":   return executeFinanceIncome(fields);
    case "finance.transfer": return executeFinanceTransfer(fields);
    case "habit.log":        return executeHabitLog(fields);
    case "task.add":         return executeTask(fields);
    case "workout.log":      return executeWorkout(fields);
    case "nutrition.log":    return executeNutritionLog(fields);
    case "brain.add":        return executeBrainCard(fields);
    case "vehicle.fuel":     return executeVehicleFuel(fields);
    case "pet.log":          return executePetLog(fields);
    default:
      return { ok: false, error: "Unknown module — nothing was saved." };
  }
}
