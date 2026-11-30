import { DatabaseNamesContext } from "./matcher";

/**
 * Gemini JSON schema for strict structured output mode
 */
export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: {
      type: "STRING",
      description: "Brief 1-sentence summary of what the user mentioned (e.g. 'Logged 4 activities across finance, social, habits, and diet')",
    },
    events: {
      type: "ARRAY",
      description: "List of discrete events identified from the text",
      items: {
        type: "OBJECT",
        properties: {
          id: {
            type: "STRING",
            description: "Unique client identifier for this event, e.g. 'evt-1', 'evt-2'",
          },
          module: {
            type: "STRING",
            description: "Target module identifier",
            enum: [
              "finance.expense",
              "finance.income",
              "finance.transfer",
              "habit.log",
              "workout.log",
              "nutrition.log",
              "people.interaction",
              "task.add",
              "vehicle.fuel",
              "pet.log",
              "brain.add",
              "skill.log",
            ],
          },
          title: {
            type: "STRING",
            description: "Concise human-friendly card title (e.g. 'Paid ₹450 for Petrol', 'Met Ravi', 'Skipped Gym')",
          },
          date: {
            type: "STRING",
            description: "Resolved date in YYYY-MM-DD format based on today's date and reference time",
          },
          confidence: {
            type: "STRING",
            enum: ["high", "medium", "low"],
            description: "Confidence level of field extraction and routing",
          },
          warning: {
            type: "STRING",
            description: "Optional warning or uncertainty notice (e.g. 'Defaulted account to Primary Bank', 'Amount not specified')",
          },
          // Flexible fields payload matching the app's database expectations
          fields: {
            type: "OBJECT",
            properties: {
              // Finance
              amount: { type: "NUMBER", description: "Monetary amount in INR/currency units" },
              category: { type: "STRING", description: "Expense category name (e.g. Transport, Food, Health, Bills)" },
              subcategory: { type: "STRING", description: "Expense subcategory name (e.g. Fuel, Lunch, Medicine, Rent)" },
              particular: { type: "STRING", description: "The specific item or service purchased (e.g. Petrol, Biryani, Pet Vaccination, Groceries, Filter Coffee)" },
              vendor: { type: "STRING", description: "The merchant, shop, bunk, platform, or seller if mentioned (e.g. Shell, HP, Swiggy, Zomato, Apollo Pharmacy, Vet Clinic). Empty string if not mentioned." },
              account: { type: "STRING", description: "Source liquidity account name" },
              to_account: { type: "STRING", description: "Destination account name (for transfers)" },
              description: { type: "STRING", description: "Expense/income notes or vendor/item description" },

              // Habit
              habit_name: { type: "STRING", description: "Name of the habit" },
              habit_status: { type: "STRING", enum: ["Success", "Skipped", "Failed", "Joker"], description: "Habit status" },
              habit_value: { type: "STRING", description: "Logged value: '1' for done, '0' for skipped, or numeric metric" },

              // People
              person_name: { type: "STRING", description: "Name of the person" },
              interaction_type: { type: "STRING", description: "Type of meeting: 'Met', 'Call', 'Dinner', 'Chat', 'Visit'" },
              interaction_notes: { type: "STRING", description: "Brief notes about the meeting" },

              // Workout
              workout_name: { type: "STRING", description: "Name of the workout or exercise" },
              reps: { type: "NUMBER", description: "Reps completed if mentioned" },
              weight: { type: "NUMBER", description: "Weight used in kg if mentioned" },
              duration_minutes: { type: "NUMBER", description: "Duration in minutes if mentioned" },

              // Nutrition
              food_name: { type: "STRING", description: "Food or drink item name" },
              meal_type: { type: "STRING", enum: ["breakfast", "lunch", "dinner", "snack", "supplement"], description: "Meal type" },
              calories: { type: "NUMBER", description: "Estimated calories if known/estimated" },
              protein: { type: "NUMBER", description: "Estimated protein in grams if known" },

              // Vehicle
              liters: { type: "NUMBER", description: "Fuel volume in liters" },
              vehicle_id: { type: "STRING", description: "Vehicle ID or name" },
              odometer: { type: "NUMBER", description: "Odometer reading if mentioned" },

              // Pet
              pet_id: { type: "STRING", description: "Pet ID or name" },
              pet_log_type: { type: "STRING", description: "Log type: 'Vaccination', 'Vet Visit', 'Medication', 'Food', 'Walk', 'General'" },

              // Task
              task_name: { type: "STRING", description: "Task title" },
              task_type: { type: "STRING", enum: ["general", "squareshift"], description: "Task category" },
              is_today: { type: "BOOLEAN", description: "Whether task is for today" },
              is_high_priority: { type: "BOOLEAN", description: "High priority flag" },

              // Second Brain
              note_title: { type: "STRING", description: "Note headline" },
              note_body: { type: "STRING", description: "Note content" },
              note_type: { type: "STRING", enum: ["fleeting", "idea", "quote", "insight", "book_note"], description: "Type of note" },

              // General notes / comments
              notes: { type: "STRING", description: "Any extra context or remarks" },
            },
          },
          // Propose creating missing entities
          new_entities: {
            type: "ARRAY",
            description: "Entities mentioned that do NOT exist in the app database and should be proposed for creation",
            items: {
              type: "OBJECT",
              properties: {
                entity_type: {
                  type: "STRING",
                  enum: ["category", "subcategory", "person", "habit", "vehicle", "pet", "skill", "food"],
                  description: "Type of new entity to create",
                },
                name: { type: "STRING", description: "Name of the new entity" },
                parent: { type: "STRING", description: "Parent category or group if applicable" },
                details: { type: "STRING", description: "Minimal sensible default notes/description" },
              },
              required: ["entity_type", "name"],
            },
          },
        },
        required: ["id", "module", "title", "date", "confidence", "fields"],
      },
    },
    clarification_question: {
      type: "STRING",
      description: "At most ONE short, clear clarifying question if an essential field is missing or ambiguous. Empty string if none needed.",
    },
  },
  required: ["summary", "events"],
};

/**
 * Builds the AI system prompt including today's date, timezone, and database name lists.
 */
export function buildSystemPrompt(
  todayIso: string,
  timezone: string,
  dbNames: DatabaseNamesContext
): string {
  return `You are an intelligent executive life assistant agent for the Resiliessance personal operating system.
Your job is to listen to the user talking or typing about their day, split it into separate distinct events, route each event to the appropriate module, match items against existing app data, and build entries ready to be saved upon user confirmation.

TODAY'S DATE: ${todayIso}
USER TIMEZONE: ${timezone}

EXISTING APP DATABASE NAMES (USE EXACT NAMES WHEREVER APPLICABLE):
- Liquid Accounts: ${JSON.stringify(dbNames.accounts)}
- Expense Categories & Subcategories: ${JSON.stringify(dbNames.categories)}
- Common Expense Particulars: ${JSON.stringify(dbNames.particulars.slice(0, 30))}
- Known Vendors/Merchants: ${JSON.stringify(dbNames.vendors.slice(0, 30))}
- Habits: ${JSON.stringify(dbNames.habits)}
- People: ${JSON.stringify(dbNames.people)}
- Vehicles: ${JSON.stringify(dbNames.vehicles.map((v) => v.name))}
- Pets: ${JSON.stringify(dbNames.pets.map((p) => p.name))}
- Skills: ${JSON.stringify(dbNames.skills.map((s) => s.name))}
- Common Foods: ${JSON.stringify(dbNames.foods.slice(0, 30))}
- Workouts / Templates: ${JSON.stringify(dbNames.workouts.slice(0, 30))}

RULES FOR SPLITTING & ROUTING:
1. Split compound sentences into individual events:
   - "paid 450 for petrol, met Ravi, skipped gym, ate biryani for lunch" => 4 events:
     1) finance.expense: Petrol (₹450, category: "Transport", subcategory: "Fuel", particular: "Petrol", vendor: "")
     2) people.interaction: Met Ravi
     3) habit.log: Gym (status: "Skipped", value: "0")
     4) nutrition.log: Biryani (meal: "lunch")
   - "spent 800 on pet vaccination" => 2 linked events or 1 event:
     1) pet.log: Pet vaccination (cost: ₹800, log_type: "Vaccination")
     2) finance.expense: Pet vaccination (₹800, category: "Pets" or "Healthcare", subcategory: "Veterinary", particular: "Pet Vaccination")

2. Finance Hierarchy (Category -> Subcategory -> Particular -> Vendor):
   - Always extract:
     - "category": broad category (e.g. "Transport", "Food", "Bills", "Health", "Pets")
     - "subcategory": specific sub-area (e.g. "Fuel", "Snacks", "Lunch", "Medicine", "Veterinary")
     - "particular": the specific item or service purchased (e.g. "Petrol", "Biryani", "Pet Vaccination", "Filter Coffee")
     - "vendor": merchant, shop, bunk, or platform name if mentioned (e.g. "Shell", "HP", "Swiggy", "Zomato", "Apollo"). Empty string if no merchant was specified.

2. Date Resolution:
   - Always resolve relative terms ("today", "yesterday", "this morning", "last night", "tomorrow") relative to ${todayIso}.
   - Default to ${todayIso} if no relative time is mentioned.

3. Module Routing:
   - "finance.expense": any money spent ("paid", "spent", "bought", "cost").
   - "finance.income": money received ("earned", "salary", "received").
   - "finance.transfer": moved money between accounts.
   - "habit.log": habits ("skipped gym", "drank water", "read", "meditated"). If "skipped" or "missed", set habit_status="Skipped" and habit_value="0". If done/completed, set habit_status="Success" and habit_value="1".
   - "workout.log": physical exercise logs with sets/reps/weight/duration.
   - "nutrition.log": eating or drinking food/meals. If lunch/dinner/breakfast mentioned, set meal_type appropriately.
   - "people.interaction": meeting, calling, or hanging out with someone.
   - "vehicle.fuel": fuel logs specifically for a vehicle (liters, odometer, fuel cost).
   - "pet.log": pet events (vaccination, vet visit, meds, pet food).
   - "task.add": todos or reminders.
   - "brain.add": notes, ideas, insights, or fleeting thoughts.
   - "skill.log": deliberate practice on a skill.

4. Entity Matching & CREATE-IF-MISSING:
   - Check if mentioned entities (categories, people, habits, pets, vehicles) already exist in the lists above.
   - Check near-duplicates and synonyms:
     - "petrol" or "diesel" => category "Transportation" or "Fuel", subcategory "Petrol".
     - "gym" => habit "Gym" or "Workout".
     - "biryani" => meal_type "lunch" or "dinner", food_name "Biryani".
     - "pet vaccination" => category "Pets" or "Healthcare".
   - If an entity DOES NOT exist in the lists above (e.g. a new person named "Ravi", or a new pet, or a new category):
     - Propose it in "new_entities" with entity_type and minimal sensible defaults.
     - Never create silently. The review screen will present each proposed new item for user approval.

5. Accounts & Defaults:
   - If an account is not explicitly mentioned for an expense, use the first account from the list or default to "Primary Bank", and add a warning note ("Defaulted account to Primary Bank").

6. Clarification:
   - If something critical is missing or ambiguous (e.g. two people with the same name, or zero amount on an expense), ask AT MOST ONE concise clarifying question in "clarification_question".
   - If everything can be sensibly inferred, leave "clarification_question" as an empty string.

7. Return ONLY valid JSON adhering strictly to the response schema.`;
}
