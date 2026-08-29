import { supabase } from "@/lib/supabase";
import { ModuleIntent } from "./intents";

export interface Question {
  id: string; // unique field key, e.g. "amount", "category"
  label: string; // human-readable question, e.g. "How much?"
  type: "chips" | "text" | "number" | "textarea" | "date-chips";
  required: boolean;
  suggestion?: string; // NLP-extracted suggestion — pre-highlights this chip/input
  options?: QuestionOption[]; // for chip-type questions; populated async
  loadOptions?: () => Promise<QuestionOption[]>; // async loader for Supabase-backed options
  skippable?: boolean; // shows a "Skip" button for optional fields
  placeholder?: string;
}

export interface QuestionOption {
  label: string;
  value: string;
}

// Standard date options — always asked, never defaulted
const DATE_OPTIONS: QuestionOption[] = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "Pick a date", value: "pick" },
];

// ─── Loaders ─────────────────────────────────────────────────────────────────

async function loadAccounts(): Promise<QuestionOption[]> {
  const { data } = await supabase
    .from("liquidity")
    .select("account_name")
    .order("account_name");
  return (data ?? []).map((r) => ({ label: r.account_name, value: r.account_name }));
}

async function loadExpenseCategories(): Promise<QuestionOption[]> {
  const { data } = await supabase
    .from("history_expenses")
    .select("category")
    .eq("type", "Expense");
  const unique = [...new Set((data ?? []).map((r) => r.category).filter(Boolean))];
  return unique.map((c) => ({ label: c, value: c }));
}

async function loadSubcategories(category: string): Promise<QuestionOption[]> {
  const { data } = await supabase
    .from("history_expenses")
    .select("subcategory")
    .eq("category", category)
    .not("subcategory", "is", null);
  const unique = [
    ...new Set((data ?? []).map((r) => r.subcategory).filter(Boolean)),
  ];
  return unique.map((s) => ({ label: s, value: s }));
}

async function loadHabits(): Promise<QuestionOption[]> {
  const { data } = await supabase
    .from("habit_config")
    .select("habit_name, input_type")
    .order("habit_name");
  return (data ?? []).map((r) => ({
    label: r.habit_name,
    value: r.habit_name,
    // Embed input_type in value so QuickAddPanel can read it
  }));
}

async function loadPets(): Promise<QuestionOption[]> {
  const { data } = await supabase.from("pet_profile").select("id, name");
  return (data ?? []).map((r) => ({ label: r.name, value: r.id }));
}

async function loadVehicles(): Promise<QuestionOption[]> {
  const { data } = await supabase
    .from("vehicle_config")
    .select("id, vehicle_name");
  return (data ?? []).map((r) => ({ label: r.vehicle_name, value: r.id }));
}

// ─── Question Queue Builders ─────────────────────────────────────────────────

/**
 * Returns the full ordered question queue for the given module.
 * suggestions = NLP-extracted hints (pre-highlight only).
 * answeredFields = previously answered fields (for dynamic questions like subcategory).
 */
export function buildQuestionQueue(
  module: ModuleIntent,
  suggestions: Record<string, string>,
  answeredFields: Record<string, string> = {}
): Question[] {
  switch (module) {
    case "unknown":
      return [
        {
          id: "module",
          label: "What are you adding?",
          type: "chips",
          required: true,
          options: [
            { label: "💰 Finance Expense", value: "finance.expense" },
            { label: "💵 Finance Income", value: "finance.income" },
            { label: "🔄 Finance Transfer", value: "finance.transfer" },
            { label: "✅ Habit", value: "habit.log" },
            { label: "📝 Task", value: "task.add" },
            { label: "💪 Workout", value: "workout.log" },
            { label: "🍎 Nutrition", value: "nutrition.log" },
            { label: "💡 Note / Brain", value: "brain.add" },
            { label: "⛽ Vehicle Fuel", value: "vehicle.fuel" },
            { label: "🐾 Pet Log", value: "pet.log" },
          ],
        },
      ];

    case "finance.expense":
      return [
        {
          id: "amount",
          label: "How much?",
          type: "number",
          required: true,
          suggestion: suggestions.amount,
          placeholder: "e.g. 400",
        },
        {
          id: "description",
          label: "What's this for?",
          type: "text",
          required: true,
          suggestion: suggestions.description,
          placeholder: "e.g. Onions, Coffee, Petrol",
        },
        {
          id: "category",
          label: "Which category?",
          type: "chips",
          required: true,
          loadOptions: loadExpenseCategories,
        },
        {
          id: "subcategory",
          label: "Which subcategory?",
          type: "chips",
          required: false,
          skippable: true,
          loadOptions: () => loadSubcategories(answeredFields.category ?? ""),
        },
        {
          id: "account",
          label: "Which account?",
          type: "chips",
          required: true,
          loadOptions: loadAccounts,
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "finance.income":
      return [
        {
          id: "amount",
          label: "How much did you receive?",
          type: "number",
          required: true,
          suggestion: suggestions.amount,
          placeholder: "e.g. 5000",
        },
        {
          id: "description",
          label: "What's the source?",
          type: "text",
          required: true,
          suggestion: suggestions.description,
          placeholder: "e.g. Salary, Freelance, Rent",
        },
        {
          id: "account",
          label: "Which account to credit?",
          type: "chips",
          required: true,
          loadOptions: loadAccounts,
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "finance.transfer":
      return [
        {
          id: "amount",
          label: "How much to transfer?",
          type: "number",
          required: true,
          suggestion: suggestions.amount,
          placeholder: "e.g. 2000",
        },
        {
          id: "account",
          label: "Transfer from which account?",
          type: "chips",
          required: true,
          loadOptions: loadAccounts,
        },
        {
          id: "to_account",
          label: "Transfer to which account?",
          type: "chips",
          required: true,
          suggestion: suggestions.to_account,
          loadOptions: loadAccounts,
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "habit.log":
      return [
        {
          id: "habit_name",
          label: "Which habit?",
          type: "chips",
          required: true,
          suggestion: suggestions.habit_name,
          loadOptions: loadHabits,
        },
        {
          id: "value",
          label: "Mark as done or enter a value?",
          type: "chips",
          required: true,
          options: [
            { label: "✅ Done / Completed", value: "1" },
            { label: "Enter a value…", value: "__custom__" },
          ],
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "task.add":
      return [
        {
          id: "task_name",
          label: "What's the task?",
          type: "text",
          required: true,
          suggestion: suggestions.task_name,
          placeholder: "e.g. Call dentist, Buy groceries",
        },
        {
          id: "task_type",
          label: "General task or SquareShift?",
          type: "chips",
          required: true,
          options: [
            { label: "📋 General Task", value: "general" },
            { label: "🔷 SquareShift", value: "squareshift" },
          ],
        },
        {
          id: "is_today",
          label: "Is this for today?",
          type: "chips",
          required: true,
          options: [
            { label: "Yes", value: "true" },
            { label: "No", value: "false" },
          ],
        },
        {
          id: "due_date",
          label: "Any due date?",
          type: "date-chips",
          required: false,
          skippable: true,
          options: [
            { label: "Today", value: "today" },
            { label: "Tomorrow", value: "tomorrow" },
            { label: "Pick a date", value: "pick" },
            { label: "No due date", value: "none" },
          ],
        },
        {
          id: "is_high_priority",
          label: "High priority?",
          type: "chips",
          required: true,
          options: [
            { label: "🔥 Yes", value: "true" },
            { label: "No", value: "false" },
          ],
        },
      ];

    case "workout.log":
      return [
        {
          id: "workout_name",
          label: "What workout / exercise?",
          type: "text",
          required: true,
          suggestion: suggestions.workout_name,
          placeholder: "e.g. Bench Press, Push-ups, Running",
        },
        {
          id: "reps",
          label: "How many reps?",
          type: "number",
          required: false,
          skippable: true,
          suggestion: suggestions.reps,
          placeholder: "e.g. 10",
        },
        {
          id: "weight",
          label: "Weight used? (kg)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 60",
        },
        {
          id: "duration_minutes",
          label: "Duration? (minutes)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 45",
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "nutrition.log":
      return [
        {
          id: "food_name",
          label: "What did you eat / drink?",
          type: "text",
          required: true,
          suggestion: suggestions.food_name,
          placeholder: "e.g. Banana, Chicken Rice, Coffee",
        },
        {
          id: "calories",
          label: "How many calories?",
          type: "number",
          required: false,
          skippable: true,
          suggestion: suggestions.calories,
          placeholder: "e.g. 250",
        },
        {
          id: "protein_g",
          label: "Protein? (grams)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 30",
        },
        {
          id: "carbs_g",
          label: "Carbs? (grams)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 50",
        },
        {
          id: "fat_g",
          label: "Fat? (grams)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 10",
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "brain.add":
      return [
        {
          id: "content",
          label: "What do you want to note?",
          type: "textarea",
          required: true,
          suggestion: suggestions.content,
          placeholder: "Your thought, idea, quote, or insight…",
        },
        {
          id: "title",
          label: "Give it a title? (optional)",
          type: "text",
          required: false,
          skippable: true,
          placeholder: "e.g. Key insight on habits",
        },
        {
          id: "note_type",
          label: "What type is this?",
          type: "chips",
          required: true,
          options: [
            { label: "💡 Idea", value: "idea" },
            { label: "✍️ Fleeting Note", value: "fleeting" },
            { label: "📖 Book Note", value: "book_note" },
            { label: "💬 Quote", value: "quote" },
            { label: "🔍 Insight", value: "insight" },
            { label: "🧩 Concept", value: "concept" },
          ],
        },
      ];

    case "vehicle.fuel":
      return [
        {
          id: "vehicle_id",
          label: "Which vehicle?",
          type: "chips",
          required: true,
          loadOptions: loadVehicles,
        },
        {
          id: "liters",
          label: "How many litres?",
          type: "number",
          required: true,
          suggestion: suggestions.liters,
          placeholder: "e.g. 10.5",
        },
        {
          id: "total_cost",
          label: "Total cost? (₹)",
          type: "number",
          required: true,
          suggestion: suggestions.total_cost,
          placeholder: "e.g. 1050",
        },
        {
          id: "odometer",
          label: "Current odometer reading?",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 45230",
        },
        {
          id: "full_tank",
          label: "Full tank?",
          type: "chips",
          required: true,
          options: [
            { label: "Yes", value: "true" },
            { label: "No", value: "false" },
          ],
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    case "pet.log":
      return [
        {
          id: "pet_id",
          label: "Which pet?",
          type: "chips",
          required: true,
          suggestion: suggestions.pet_name,
          loadOptions: loadPets,
        },
        {
          id: "log_type",
          label: "What type of event?",
          type: "chips",
          required: true,
          suggestion: suggestions.log_type,
          options: [
            { label: "🏥 Vet Visit", value: "Vet" },
            { label: "🍽️ Feeding", value: "Feeding" },
            { label: "🚶 Walk", value: "Walk" },
            { label: "💊 Medication", value: "Medication" },
            { label: "✂️ Grooming", value: "Grooming" },
            { label: "📝 Other", value: "Other" },
          ],
        },
        {
          id: "notes",
          label: "Any notes?",
          type: "text",
          required: false,
          skippable: true,
          placeholder: "e.g. Vet said all good, Next due in 3 months",
        },
        {
          id: "cost",
          label: "Any cost? (₹)",
          type: "number",
          required: false,
          skippable: true,
          placeholder: "e.g. 500",
        },
        {
          id: "date",
          label: "For which date?",
          type: "date-chips",
          required: true,
          options: DATE_OPTIONS,
        },
      ];

    default:
      return [];
  }
}
