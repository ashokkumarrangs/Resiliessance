import { supabase } from "@/lib/supabase";

export interface DatabaseNamesContext {
  accounts: string[];
  categories: { category: string; subcategories: string[] }[];
  categoryNames: string[];
  particulars: string[];
  vendors: string[];
  habits: string[];
  people: string[];
  vehicles: { id: string; name: string }[];
  pets: { id: string; name: string }[];
  skills: { id: string; name: string }[];
  foods: string[];
  workouts: string[];
}

/**
 * Common synonyms/aliases to help match user natural speech to existing app categories
 */
const CATEGORY_ALIASES: Record<string, string[]> = {
  Fuel: ["petrol", "diesel", "gas", "cng", "fuel", "gasoline"],
  Food: ["biryani", "lunch", "dinner", "breakfast", "groceries", "snacks", "restaurant", "swiggy", "zomato", "cafe", "coffee", "tea"],
  Healthcare: ["doctor", "medicine", "pharmacy", "hospital", "clinic", "vaccination", "tablets", "medical"],
  Pets: ["pet", "vet", "veterinary", "dog food", "cat food", "vaccination", "grooming"],
  Automobile: ["service", "car wash", "bike service", "mechanic", "puncture", "repair"],
  Utilities: ["electricity", "water", "wifi", "internet", "eb bill", "recharge", "mobile"],
};

/**
 * Fetches SHORT, NAME-ONLY lists from database.
 * STRICT PRIVACY: NEVER fetches or passes amounts, private notes, balances, or transactions.
 */
export async function fetchDatabaseNames(): Promise<DatabaseNamesContext> {
  try {
    const [
      accountsRes,
      expensesRes,
      habitsRes,
      peopleRes,
      vehiclesRes,
      petsRes,
      skillsRes,
      foodsRes,
      workoutsRes,
      templatesRes,
    ] = await Promise.all([
      supabase.from("liquidity").select("account_name").order("account_name"),
      supabase.from("history_expenses").select("category, subcategory, particular, vendor").limit(500),
      supabase.from("habit_config").select("habit_name").eq("is_deleted", false).limit(100),
      supabase.from("people").select("name").limit(200),
      supabase.from("vehicle_config").select("id, vehicle_name").limit(50),
      supabase.from("pet_profile").select("id, name").limit(50),
      supabase.from("skill_items").select("id, name").limit(50),
      supabase.from("diet_food_library").select("name").limit(100),
      supabase.from("workout_log").select("workout_name").limit(100),
      supabase.from("workout_template").select("name").limit(50),
    ]);

    // 1. Accounts
    const accounts = Array.from(
      new Set((accountsRes.data || []).map((a) => a.account_name).filter(Boolean))
    );

    // 2. Categories & Subcategories, Particulars, Vendors
    const catMap = new Map<string, Set<string>>();
    const particularsSet = new Set<string>();
    const vendorsSet = new Set<string>();

    (expensesRes.data || []).forEach((row) => {
      if (row.category) {
        if (!catMap.has(row.category)) catMap.set(row.category, new Set());
        if (row.subcategory) catMap.get(row.category)!.add(row.subcategory);
      }
      if (row.particular) particularsSet.add(row.particular);
      if (row.vendor) vendorsSet.add(row.vendor);
    });

    // Provide default fallback categories if history is empty
    if (catMap.size === 0) {
      catMap.set("Food & Dining", new Set(["Lunch", "Dinner", "Snacks", "Groceries"]));
      catMap.set("Transportation", new Set(["Fuel", "Maintenance", "Taxi"]));
      catMap.set("Personal Care", new Set(["Health", "Medical", "Gym"]));
      catMap.set("Utilities", new Set(["Electricity", "Mobile", "Internet"]));
      catMap.set("Pets", new Set(["Food", "Veterinary", "Accessories"]));
    }

    const categories = Array.from(catMap.entries()).map(([category, subSet]) => ({
      category,
      subcategories: Array.from(subSet),
    }));
    const categoryNames = categories.map((c) => c.category);
    const particulars = Array.from(particularsSet).slice(0, 50);
    const vendors = Array.from(vendorsSet).slice(0, 50);

    // 3. Habits
    const habits = Array.from(
      new Set((habitsRes.data || []).map((h) => h.habit_name).filter(Boolean))
    );

    // 4. People
    const people = Array.from(
      new Set((peopleRes.data || []).map((p) => p.name).filter(Boolean))
    );

    // 5. Vehicles
    const vehicles = (vehiclesRes.data || []).map((v) => ({
      id: v.id,
      name: v.vehicle_name,
    }));

    // 6. Pets
    const pets = (petsRes.data || []).map((p) => ({
      id: p.id,
      name: p.name,
    }));

    // 7. Skills
    const skills = (skillsRes.data || []).map((s) => ({
      id: s.id,
      name: s.name,
    }));

    // 8. Foods
    const foods = Array.from(
      new Set((foodsRes.data || []).map((f) => f.name).filter(Boolean))
    );

    // 9. Workouts
    const workouts = Array.from(
      new Set([
        ...(workoutsRes.data || []).map((w) => w.workout_name),
        ...(templatesRes.data || []).map((t) => t.name),
      ].filter(Boolean))
    );

    return {
      accounts,
      categories,
      categoryNames,
      particulars,
      vendors,
      habits,
      people,
      vehicles,
      pets,
      skills,
      foods,
      workouts,
    };
  } catch (err) {
    console.error("Error fetching database names context:", err);
    return {
      accounts: ["Cash", "Primary Bank"],
      categories: [
        { category: "Food & Dining", subcategories: ["Lunch", "Dinner"] },
        { category: "Fuel", subcategories: ["Petrol", "Diesel"] },
        { category: "Pets", subcategories: ["Veterinary", "Food"] },
      ],
      categoryNames: ["Food & Dining", "Fuel", "Pets"],
      particulars: ["Petrol", "Lunch", "Groceries", "Coffee", "Medicine"],
      vendors: ["Shell", "HP", "Swiggy", "Zomato", "Apollo"],
      habits: ["Gym", "Read", "Meditation", "Walk"],
      people: [],
      vehicles: [],
      pets: [],
      skills: [],
      foods: [],
      workouts: ["Bench Press", "Squat", "Running"],
    };
  }
}

/**
 * Calculates string similarity (Levenshtein distance ratio: 0.0 - 1.0)
 */
export function stringSimilarity(str1: string, str2: string): number {
  const s1 = str1.trim().toLowerCase();
  const s2 = str2.trim().toLowerCase();
  if (s1 === s2) return 1.0;
  if (!s1 || !s2) return 0.0;

  const len1 = s1.length;
  const len2 = s2.length;
  const matrix: number[][] = [];

  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  const distance = matrix[len1][len2];
  const maxLen = Math.max(len1, len2);
  return 1 - distance / maxLen;
}

/**
 * Finds best match in a list of candidate names.
 * Checks for:
 * 1. Exact match (case insensitive)
 * 2. Prefix / substring match (e.g. "Rahul" vs "Rahul K")
 * 3. Levenshtein similarity >= 0.82
 * 4. Alias / synonym matching (e.g. "petrol" -> "Fuel")
 */
export function findBestNameMatch(
  query: string,
  candidates: string[],
  categoryAliases: boolean = false
): { match: string | null; isNew: boolean; confidence: number } {
  if (!query || !query.trim()) {
    return { match: null, isNew: true, confidence: 0 };
  }

  const q = query.trim().toLowerCase();

  // 1. Exact match
  const exact = candidates.find((c) => c.toLowerCase() === q);
  if (exact) {
    return { match: exact, isNew: false, confidence: 1.0 };
  }

  // 2. Near-duplicate / partial prefix (e.g. "Rahul" vs "Rahul K" or "Gym Workout" vs "Gym")
  const partial = candidates.find((c) => {
    const cl = c.toLowerCase();
    return cl.startsWith(q) || q.startsWith(cl) || cl.includes(q) || q.includes(cl);
  });
  if (partial) {
    return { match: partial, isNew: false, confidence: 0.9 };
  }

  // 3. High similarity (typos)
  let bestSim = 0;
  let bestCandidate: string | null = null;
  for (const c of candidates) {
    const sim = stringSimilarity(q, c);
    if (sim > bestSim) {
      bestSim = sim;
      bestCandidate = c;
    }
  }

  if (bestSim >= 0.82 && bestCandidate) {
    return { match: bestCandidate, isNew: false, confidence: bestSim };
  }

  // 4. Alias lookup (for category / subcategory)
  if (categoryAliases) {
    for (const [targetCat, keywords] of Object.entries(CATEGORY_ALIASES)) {
      if (keywords.some((k) => q.includes(k) || k.includes(q))) {
        const found = candidates.find((c) => c.toLowerCase() === targetCat.toLowerCase());
        if (found) {
          return { match: found, isNew: false, confidence: 0.85 };
        }
      }
    }
  }

  // If no match above threshold, it is a proposed NEW item
  return { match: null, isNew: true, confidence: 0.3 };
}
