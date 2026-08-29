// Intent pattern definitions for all modules.
// Each intent has a list of regex patterns to match user input.
// Capture groups are named and extracted as suggestion fields.

export type ModuleIntent =
  | "finance.expense"
  | "finance.income"
  | "finance.transfer"
  | "habit.log"
  | "task.add"
  | "workout.log"
  | "nutrition.log"
  | "brain.add"
  | "vehicle.fuel"
  | "pet.log"
  | "unknown";

export interface IntentPattern {
  module: ModuleIntent;
  patterns: RegExp[];
  // Field extractor — given a regex match, returns partial fields as suggestions
  extract: (match: RegExpMatchArray) => Record<string, string>;
}

// Helper: extract amount from a string like "400", "₹400", "rs 400", "400 rupees"
export function extractAmount(raw: string): string {
  const cleaned = raw.replace(/[₹rs.\s]/gi, "").trim();
  return cleaned;
}

export const INTENT_PATTERNS: IntentPattern[] = [
  // ─── Finance: Expense ─────────────────────────────────────────────────────
  {
    module: "finance.expense",
    patterns: [
      /(?:spent|paid|spend|pay)\s+([\d₹,.\s]+(?:rs|rupees|k)?)\s+(?:on|for)\s+(.+)/i,
      /(?:bought|purchased)\s+(.+?)\s+(?:for|at)\s+([\d₹,.\s]+(?:rs|rupees|k)?)/i,
      /(?:expense|expensed)\s+([\d₹,.\s]+)\s+(?:on|for)?\s*(.*)/i,
    ],
    extract: (match) => {
      const full = match[0].toLowerCase();
      // Determine which capture group is amount vs description
      const isReversed =
        full.startsWith("bought") || full.startsWith("purchased");
      if (isReversed) {
        return {
          description: match[1]?.trim() ?? "",
          amount: extractAmount(match[2] ?? ""),
        };
      }
      return {
        amount: extractAmount(match[1] ?? ""),
        description: match[2]?.trim() ?? "",
      };
    },
  },

  // ─── Finance: Income ──────────────────────────────────────────────────────
  {
    module: "finance.income",
    patterns: [
      /(?:received|got|earned|income)\s+([\d₹,.\s]+(?:rs|rupees|k)?)\s*(?:from)?\s*(.*)/i,
      /(?:salary|freelance|payment received)\s*([\d₹,.\s]+)?/i,
    ],
    extract: (match) => ({
      amount: extractAmount(match[1] ?? ""),
      description: match[2]?.trim() ?? "",
    }),
  },

  // ─── Finance: Transfer ────────────────────────────────────────────────────
  {
    module: "finance.transfer",
    patterns: [
      /(?:transferred|transfer|moved|move|sent)\s+([\d₹,.\s]+)\s+(?:to|from)\s+(.+)/i,
    ],
    extract: (match) => ({
      amount: extractAmount(match[1] ?? ""),
      to_account: match[2]?.trim() ?? "",
    }),
  },

  // ─── Habit: Log ───────────────────────────────────────────────────────────
  {
    module: "habit.log",
    patterns: [
      /(?:completed|did|tracked|finished|logged)\s+(?:my\s+)?(.+?)(?:\s+habit)?$/i,
      /(?:habit|track)\s*[:\-]?\s*(.+)/i,
    ],
    extract: (match) => ({
      habit_name: match[1]?.trim() ?? "",
    }),
  },

  // ─── Task: Add ────────────────────────────────────────────────────────────
  {
    module: "task.add",
    patterns: [
      /(?:add\s+task|task\s*:?|remind me to|todo\s*:?|create task)\s*[:\-]?\s*(.+)/i,
    ],
    extract: (match) => ({
      task_name: match[1]?.trim() ?? "",
    }),
  },

  // ─── Workout: Log ─────────────────────────────────────────────────────────
  {
    module: "workout.log",
    patterns: [
      /(?:did|logged|completed|finished)\s+(.+?)\s+(?:workout|exercise|sets?|reps?)/i,
      /(?:workout|exercise|gym|training)\s*[:\-]?\s*(.+)/i,
      /(\d+)\s+(?:reps?|sets?)\s+(?:of\s+)?(.+)/i,
    ],
    extract: (match) => {
      const full = match[0].toLowerCase();
      if (/^\d+\s+reps?/.test(full)) {
        return { reps: match[1] ?? "", workout_name: match[2]?.trim() ?? "" };
      }
      return { reps: "", workout_name: match[1]?.trim() ?? "" };
    },
  },

  // ─── Nutrition: Log ───────────────────────────────────────────────────────
  {
    module: "nutrition.log",
    patterns: [
      /(?:ate|eaten|had|consumed|drank|drink)\s+(.+)/i,
      /(?:food|meal|nutrition|diet)\s*[:\-]?\s*(.+)/i,
      /(\d+)\s+(?:calories?|kcal)\s+(?:of\s+)?(.+)?/i,
      /(\d+)\s*g(?:rams?)?\s+(?:protein|carbs?|fat)\s+(?:from\s+)?(.+)?/i,
    ],
    extract: (match) => {
      const full = match[0].toLowerCase();
      if (/^\d+\s+(?:calories?|kcal)/.test(full)) {
        return { calories: match[1] ?? "", food_name: match[2]?.trim() ?? "" };
      }
      return { calories: "", food_name: match[1]?.trim() ?? "" };
    },
  },

  // ─── Second Brain: Add ────────────────────────────────────────────────────
  {
    module: "brain.add",
    patterns: [
      /(?:note|notes?)\s*[:\-]\s*(.+)/i,
      /(?:remember|save|store|capture|log thought|brain)\s+(.+)/i,
      /(?:idea|insight|quote|thought)\s*[:\-]?\s*(.+)/i,
    ],
    extract: (match) => ({
      content: match[1]?.trim() ?? "",
    }),
  },

  // ─── Vehicle: Fuel ────────────────────────────────────────────────────────
  {
    module: "vehicle.fuel",
    patterns: [
      /(?:filled|fueled|petrol|diesel|fuel|gas)\s*(?:tank|up)?\s*(?:for|at)?\s*([\d.]+)\s*(?:litres?|liters?|l)?/i,
      /(?:petrol|diesel|fuel|gas)\s+([\d.]+)\s*(?:litres?|l)?\s*(?:for|at|cost)?\s*([\d₹,.\s]+)?/i,
    ],
    extract: (match) => ({
      liters: match[1]?.trim() ?? "",
      total_cost: extractAmount(match[2] ?? ""),
    }),
  },

  // ─── Pet: Log ─────────────────────────────────────────────────────────────
  {
    module: "pet.log",
    patterns: [
      /(?:vet|veterinary|doctor)\s+(?:visit\s+)?(?:for\s+)?(.+)/i,
      /(?:fed|walk|walked|bathed|groomed|medication|medicine)\s+(.+)/i,
      /(.+?)\s+(?:had|went to|visited)\s+(?:vet|doctor)/i,
    ],
    extract: (match) => {
      const full = match[0].toLowerCase();
      let log_type = "";
      if (/vet|doctor|veterinary/.test(full)) log_type = "Vet";
      else if (/fed|feed|food/.test(full)) log_type = "Feeding";
      else if (/walk/.test(full)) log_type = "Walk";
      else if (/groom|bath/.test(full)) log_type = "Grooming";
      else if (/medic/.test(full)) log_type = "Medication";
      return {
        pet_name: match[1]?.trim() ?? "",
        log_type,
      };
    },
  },
];
