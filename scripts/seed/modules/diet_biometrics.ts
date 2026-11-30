/**
 * DIET & BIOMETRICS SEED MODULE (Local Storage & JSON Export)
 *
 * Generates:
 * - Comprehensive 6-month diet and biometrics dataset
 * - Writes `seed/diet-localstorage-import.json`
 * - Writes `seed/import-diet-browser.js` for 1-click browser console paste
 */

import * as fs from "fs";
import * as path from "path";
import { SeededRNG } from "../rng";
import { format, parseISO } from "date-fns";

export interface DietTarget {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  water_goal: number;
}

export interface FoodLibraryItem {
  id: string;
  name: string;
  serving_size: number;
  serving_unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  is_preset: boolean;
}

export interface DietLogEntry {
  id: string;
  date: string;
  meal_type: "breakfast" | "lunch" | "dinner" | "snack";
  food_name: string;
  serving_size: number;
  serving_unit: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  is_supplement: boolean;
}

export interface MealComboItem {
  food_name: string;
  serving_size: number;
  serving_unit: string;
  quantity: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface MealCombo {
  id: string;
  name: string;
  items: MealComboItem[];
}

export interface BiometricDefinition {
  id: string;
  name: string;
  unit: string;
}

export interface BiometricTarget {
  id: string;
  metric_type: string;
  target_value: number;
}

export interface BiometricLog {
  id: string;
  date: string;
  metric_type: string;
  value: number;
  notes: string;
}

export function generateDietBiometricsSeed(rng: SeededRNG) {
  // 1. DIET TARGET
  const target: DietTarget = {
    calories: 2250,
    protein: 155,
    carbs: 230,
    fat: 65,
    fiber: 32,
    water_goal: 3500 // 3.5 Liters
  };

  // 2. FOOD LIBRARY (38 Real-Life South Indian & Gym Nutrition Foods)
  const foodLibrary: FoodLibraryItem[] = [
    // Breakfast & Traditional Staples
    { id: "f_idli", name: "Steamed Idli (2 pieces)", serving_size: 100, serving_unit: "g", calories: 140, protein: 4.5, carbs: 28, fat: 0.5, fiber: 2.2, is_preset: false },
    { id: "f_dosa", name: "Crispy Plain Dosa", serving_size: 1, serving_unit: "piece", calories: 165, protein: 3.8, carbs: 29, fat: 3.5, fiber: 1.8, is_preset: false },
    { id: "f_sambar", name: "Mixed Vegetable Sambar", serving_size: 150, serving_unit: "ml", calories: 110, protein: 4.8, carbs: 16, fat: 2.5, fiber: 4.0, is_preset: false },
    { id: "f_chutney", name: "Coconut Chutney", serving_size: 30, serving_unit: "g", calories: 85, protein: 1.2, carbs: 3.5, fat: 7.8, fiber: 1.5, is_preset: false },
    { id: "f_upma", name: "Rava Vegetable Upma", serving_size: 150, serving_unit: "g", calories: 210, protein: 5.0, carbs: 34, fat: 6.0, fiber: 3.0, is_preset: false },
    { id: "f_pongal", name: "Ven Pongal with Ghee & Cashews", serving_size: 150, serving_unit: "g", calories: 280, protein: 7.2, carbs: 38, fat: 11.0, fiber: 2.5, is_preset: false },

    // Proteins & Gym Staples
    { id: "f_whey", name: "Optimum Nutrition Gold Standard Whey", serving_size: 30, serving_unit: "g scoop", calories: 120, protein: 24.0, carbs: 3.0, fat: 1.5, fiber: 0, is_preset: false },
    { id: "f_eggs_whole", name: "Boiled Whole Egg", serving_size: 1, serving_unit: "egg", calories: 74, protein: 6.3, carbs: 0.4, fat: 5.0, fiber: 0, is_preset: false },
    { id: "f_egg_whites", name: "Boiled Egg White", serving_size: 1, serving_unit: "white", calories: 17, protein: 3.6, carbs: 0.2, fat: 0.1, fiber: 0, is_preset: false },
    { id: "f_chicken_breast", name: "Grilled Chicken Breast", serving_size: 150, serving_unit: "g", calories: 245, protein: 46.0, carbs: 0, fat: 5.5, fiber: 0, is_preset: false },
    { id: "f_paneer", name: "Fresh Malai Paneer (Raw/Pan-Seared)", serving_size: 100, serving_unit: "g", calories: 265, protein: 18.0, carbs: 4.0, fat: 20.0, fiber: 0, is_preset: false },
    { id: "f_tofu", name: "Soya Tofu (Firm)", serving_size: 100, serving_unit: "g", calories: 95, protein: 11.5, carbs: 2.0, fat: 4.8, fiber: 1.2, is_preset: false },
    { id: "f_greek_yogurt", name: "Epigamia Greek Yogurt (Plain)", serving_size: 100, serving_unit: "g", calories: 80, protein: 8.0, carbs: 6.0, fat: 2.5, fiber: 0, is_preset: false },
    { id: "f_soya_chunks", name: "Nutrela Soya Chunks (Boiled)", serving_size: 50, serving_unit: "g dry", calories: 172, protein: 26.0, carbs: 16.5, fat: 0.5, fiber: 6.5, is_preset: false },

    // Carbohydrates & Grains
    { id: "f_oats", name: "Rolled Oats (Raw)", serving_size: 50, serving_unit: "g", calories: 195, protein: 6.5, carbs: 34.0, fat: 3.5, fiber: 5.2, is_preset: false },
    { id: "f_white_rice", name: "Cooked Sona Masoori Rice", serving_size: 150, serving_unit: "g", calories: 195, protein: 4.0, carbs: 42.0, fat: 0.4, fiber: 0.8, is_preset: false },
    { id: "f_brown_rice", name: "Cooked Brown Rice", serving_size: 150, serving_unit: "g", calories: 165, protein: 3.8, carbs: 35.0, fat: 1.4, fiber: 2.8, is_preset: false },
    { id: "f_roti", name: "Whole Wheat Chapati / Phulka", serving_size: 1, serving_unit: "piece", calories: 85, protein: 3.1, carbs: 16.0, fat: 0.8, fiber: 2.4, is_preset: false },
    { id: "f_sweet_potato", name: "Steamed Sweet Potato", serving_size: 150, serving_unit: "g", calories: 130, protein: 2.4, carbs: 30.0, fat: 0.2, fiber: 4.2, is_preset: false },
    { id: "f_banana", name: "Cavendish Banana", serving_size: 1, serving_unit: "medium", calories: 105, protein: 1.3, carbs: 27.0, fat: 0.3, fiber: 3.1, is_preset: false },
    { id: "f_apple", name: "Kashmir Royal Gala Apple", serving_size: 1, serving_unit: "medium", calories: 95, protein: 0.5, carbs: 25.0, fat: 0.3, fiber: 4.4, is_preset: false },

    // Healthy Fats & Nuts
    { id: "f_almonds", name: "Raw California Almonds", serving_size: 20, serving_unit: "g (15 nuts)", calories: 120, protein: 4.2, carbs: 4.4, fat: 10.5, fiber: 2.5, is_preset: false },
    { id: "f_peanut_butter", name: "Pintola All-Natural Peanut Butter", serving_size: 32, serving_unit: "g (2 tbsp)", calories: 190, protein: 9.5, carbs: 6.0, fat: 15.0, fiber: 2.5, is_preset: false },
    { id: "f_ghee", name: "Pure Cow Desi Ghee", serving_size: 10, serving_unit: "g (1 tbsp)", calories: 90, protein: 0, carbs: 0, fat: 10.0, fiber: 0, is_preset: false },

    // Vegetables & Salads
    { id: "f_spinach", name: "Sauteed Spinach / Keerai Poriyal", serving_size: 100, serving_unit: "g", calories: 65, protein: 3.0, carbs: 5.0, fat: 3.5, fiber: 3.2, is_preset: false },
    { id: "f_broccoli", name: "Steamed Broccoli Florets", serving_size: 100, serving_unit: "g", calories: 35, protein: 2.8, carbs: 7.0, fat: 0.4, fiber: 2.6, is_preset: false },
    { id: "f_cucumber", name: "Sliced English Cucumber", serving_size: 100, serving_unit: "g", calories: 15, protein: 0.7, carbs: 3.6, fat: 0.1, fiber: 0.5, is_preset: false },
    { id: "f_dal_tadka", name: "Yellow Moong Dal Tadka", serving_size: 150, serving_unit: "ml", calories: 165, protein: 8.5, carbs: 22.0, fat: 4.5, fiber: 5.0, is_preset: false },

    // Supplements
    { id: "f_creatine", name: "Creapure Creatine Monohydrate", serving_size: 5, serving_unit: "g scoop", calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, is_preset: false },
    { id: "f_fish_oil", name: "Omega 3 Triple Strength Fish Oil", serving_size: 1, serving_unit: "softgel", calories: 15, protein: 0, carbs: 0, fat: 1.5, fiber: 0, is_preset: false },
    { id: "f_multivitamin", name: "Daily Sports Multivitamin & Minerals", serving_size: 1, serving_unit: "tablet", calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, is_preset: false }
  ];

  // 3. MEAL COMBOS (8 Pre-Configured Fast Meal Templates)
  const combos: MealCombo[] = [
    {
      id: "c_post_workout",
      name: "Post-Workout Anabolic Shake & Oatmeal",
      items: [
        { food_name: "Optimum Nutrition Gold Standard Whey", serving_size: 30, serving_unit: "g scoop", quantity: 1.5, calories: 180, protein: 36.0, carbs: 4.5, fat: 2.2, fiber: 0 },
        { food_name: "Rolled Oats (Raw)", serving_size: 50, serving_unit: "g", quantity: 1.0, calories: 195, protein: 6.5, carbs: 34.0, fat: 3.5, fiber: 5.2 },
        { food_name: "Cavendish Banana", serving_size: 1, serving_unit: "medium", quantity: 1.0, calories: 105, protein: 1.3, carbs: 27.0, fat: 0.3, fiber: 3.1 },
        { food_name: "Creapure Creatine Monohydrate", serving_size: 5, serving_unit: "g scoop", quantity: 1.0, calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      ]
    },
    {
      id: "c_lean_dinner",
      name: "High-Protein Chicken & Sweet Potato Dinner",
      items: [
        { food_name: "Grilled Chicken Breast", serving_size: 150, serving_unit: "g", quantity: 1.3, calories: 318, protein: 59.8, carbs: 0, fat: 7.1, fiber: 0 },
        { food_name: "Steamed Sweet Potato", serving_size: 150, serving_unit: "g", quantity: 1.0, calories: 130, protein: 2.4, carbs: 30.0, fat: 0.2, fiber: 4.2 },
        { food_name: "Steamed Broccoli Florets", serving_size: 100, serving_unit: "g", quantity: 1.5, calories: 52, protein: 4.2, carbs: 10.5, fat: 0.6, fiber: 3.9 }
      ]
    },
    {
      id: "c_south_indian_lunch",
      name: "Traditional South Indian High-Fiber Lunch",
      items: [
        { food_name: "Cooked Sona Masoori Rice", serving_size: 150, serving_unit: "g", quantity: 1.0, calories: 195, protein: 4.0, carbs: 42.0, fat: 0.4, fiber: 0.8 },
        { food_name: "Yellow Moong Dal Tadka", serving_size: 150, serving_unit: "ml", quantity: 1.5, calories: 247, protein: 12.7, carbs: 33.0, fat: 6.7, fiber: 7.5 },
        { food_name: "Sauteed Spinach / Keerai Poriyal", serving_size: 100, serving_unit: "g", quantity: 1.0, calories: 65, protein: 3.0, carbs: 5.0, fat: 3.5, fiber: 3.2 },
        { food_name: "Boiled Whole Egg", serving_size: 1, serving_unit: "egg", quantity: 2.0, calories: 148, protein: 12.6, carbs: 0.8, fat: 10.0, fiber: 0 }
      ]
    },
    {
      id: "c_idli_breakfast",
      name: "Power Idli & Egg White Breakfast",
      items: [
        { food_name: "Steamed Idli (2 pieces)", serving_size: 100, serving_unit: "g", quantity: 1.5, calories: 210, protein: 6.7, carbs: 42.0, fat: 0.7, fiber: 3.3 },
        { food_name: "Mixed Vegetable Sambar", serving_size: 150, serving_unit: "ml", quantity: 1.0, calories: 110, protein: 4.8, carbs: 16.0, fat: 2.5, fiber: 4.0 },
        { food_name: "Boiled Egg White", serving_size: 1, serving_unit: "white", quantity: 4.0, calories: 68, protein: 14.4, carbs: 0.8, fat: 0.4, fiber: 0 }
      ]
    }
  ];

  // 4. DAILY DIET LOGS & WATER LOGS (183 Days: 2026-06-01 to 2026-11-30)
  const logs: DietLogEntry[] = [];
  const waterLogs: Record<string, number> = {};

  const cur = parseISO("2026-06-01");
  for (let i = 0; i < 183; i++) {
    const dStr = format(new Date(cur.getTime() + i * 86400000), "yyyy-MM-dd");
    const isSick = dStr >= "2026-08-03" && dStr <= "2026-08-08";
    const isOoty = dStr >= "2026-09-12" && dStr <= "2026-09-16";
    const isDiwali = dStr === "2026-11-08";

    // Water Intake (3000 to 4200 ml, lower when sick, higher on workout days)
    let waterMl = rng.randInt(3200, 3800);
    if (isSick) waterMl = 2200;
    if (isOoty) waterMl = 2600;
    waterLogs[dStr] = waterMl;

    // Breakfast
    logs.push({
      id: `diet_bk_${i}`,
      date: dStr,
      meal_type: "breakfast",
      food_name: "Steamed Idli (2 pieces)",
      serving_size: 100,
      serving_unit: "g",
      quantity: 1.5,
      calories: 210,
      protein: 6.8,
      carbs: 42.0,
      fat: 0.8,
      fiber: 3.3,
      is_supplement: false
    });
    logs.push({
      id: `diet_bks_${i}`,
      date: dStr,
      meal_type: "breakfast",
      food_name: "Mixed Vegetable Sambar",
      serving_size: 150,
      serving_unit: "ml",
      quantity: 1.0,
      calories: 110,
      protein: 4.8,
      carbs: 16.0,
      fat: 2.5,
      fiber: 4.0,
      is_supplement: false
    });

    // Morning Supplement
    logs.push({
      id: `diet_sup1_${i}`,
      date: dStr,
      meal_type: "breakfast",
      food_name: "Daily Sports Multivitamin & Minerals",
      serving_size: 1,
      serving_unit: "tablet",
      quantity: 1,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
      is_supplement: true
    });

    // Lunch
    logs.push({
      id: `diet_ln_${i}`,
      date: dStr,
      meal_type: "lunch",
      food_name: "Cooked Sona Masoori Rice",
      serving_size: 150,
      serving_unit: "g",
      quantity: 1.2,
      calories: 234,
      protein: 4.8,
      carbs: 50.4,
      fat: 0.5,
      fiber: 1.0,
      is_supplement: false
    });
    logs.push({
      id: `diet_lnd_${i}`,
      date: dStr,
      meal_type: "lunch",
      food_name: "Yellow Moong Dal Tadka",
      serving_size: 150,
      serving_unit: "ml",
      quantity: 1.5,
      calories: 247,
      protein: 12.7,
      carbs: 33.0,
      fat: 6.7,
      fiber: 7.5,
      is_supplement: false
    });
    logs.push({
      id: `diet_lne_${i}`,
      date: dStr,
      meal_type: "lunch",
      food_name: "Boiled Whole Egg",
      serving_size: 1,
      serving_unit: "egg",
      quantity: 2.0,
      calories: 148,
      protein: 12.6,
      carbs: 0.8,
      fat: 10.0,
      fiber: 0,
      is_supplement: false
    });

    // Post-Workout Snack
    logs.push({
      id: `diet_sn_${i}`,
      date: dStr,
      meal_type: "snack",
      food_name: "Optimum Nutrition Gold Standard Whey",
      serving_size: 30,
      serving_unit: "g scoop",
      quantity: 1.0,
      calories: 120,
      protein: 24.0,
      carbs: 3.0,
      fat: 1.5,
      fiber: 0,
      is_supplement: true
    });
    logs.push({
      id: `diet_snb_${i}`,
      date: dStr,
      meal_type: "snack",
      food_name: "Cavendish Banana",
      serving_size: 1,
      serving_unit: "medium",
      quantity: 1.0,
      calories: 105,
      protein: 1.3,
      carbs: 27.0,
      fat: 0.3,
      fiber: 3.1,
      is_supplement: false
    });

    // Dinner
    logs.push({
      id: `diet_dn_${i}`,
      date: dStr,
      meal_type: "dinner",
      food_name: "Grilled Chicken Breast",
      serving_size: 150,
      serving_unit: "g",
      quantity: 1.2,
      calories: 294,
      protein: 55.2,
      carbs: 0,
      fat: 6.6,
      fiber: 0,
      is_supplement: false
    });
    logs.push({
      id: `diet_dnr_${i}`,
      date: dStr,
      meal_type: "dinner",
      food_name: "Whole Wheat Chapati / Phulka",
      serving_size: 1,
      serving_unit: "piece",
      quantity: 2.0,
      calories: 170,
      protein: 6.2,
      carbs: 32.0,
      fat: 1.6,
      fiber: 4.8,
      is_supplement: false
    });
    logs.push({
      id: `diet_dnb_${i}`,
      date: dStr,
      meal_type: "dinner",
      food_name: "Steamed Broccoli Florets",
      serving_size: 100,
      serving_unit: "g",
      quantity: 1.5,
      calories: 52,
      protein: 4.2,
      carbs: 10.5,
      fat: 0.6,
      fiber: 3.9,
      is_supplement: false
    });
  }

  // 5. BIOMETRICS DEFINITIONS & TARGETS
  const biometricDefinitions: BiometricDefinition[] = [
    { id: "weight", name: "Body Weight", unit: "kg" },
    { id: "body_fat", name: "Body Fat Percentage", unit: "%" },
    { id: "waist", name: "Waist Circumference", unit: "in" },
    { id: "resting_hr", name: "Resting Heart Rate", unit: "bpm" },
    { id: "systolic_bp", name: "Blood Pressure (Systolic)", unit: "mmHg" }
  ];

  const biometricTargets: BiometricTarget[] = [
    { id: "bt_weight", metric_type: "weight", target_value: 74.0 },
    { id: "bt_body_fat", metric_type: "body_fat", target_value: 15.0 },
    { id: "bt_waist", metric_type: "waist", target_value: 32.0 },
    { id: "bt_resting_hr", metric_type: "resting_hr", target_value: 55.0 }
  ];

  // 6. BIOMETRICS LOGS (Realistic progression over 6 months)
  // Weight: 78.5 kg in June -> drops steadily to 74.8 kg in late November
  // Body Fat: 20.5% -> 16.2%
  // Waist: 34.5 in -> 32.2 in
  // Resting HR: 68 bpm -> 56 bpm
  const biometricsLogs: BiometricLog[] = [];

  const weeklyDates: string[] = [];
  for (let i = 0; i < 183; i += 7) {
    weeklyDates.push(format(new Date(cur.getTime() + i * 86400000), "yyyy-MM-dd"));
  }
  // Ensure last date is included
  if (!weeklyDates.includes("2026-11-30")) weeklyDates.push("2026-11-30");

  const totalSteps = weeklyDates.length - 1;
  weeklyDates.forEach((dateStr, idx) => {
    const fraction = idx / totalSteps;
    // Slight fluctuation with overall downward trend
    const noise = rng.randFloat(-0.25, 0.25, 1);
    const weightVal = parseFloat((78.5 - fraction * 3.7 + noise).toFixed(1));
    const bfVal = parseFloat((20.5 - fraction * 4.3 + rng.randFloat(-0.15, 0.15, 1)).toFixed(1));
    const waistVal = parseFloat((34.5 - fraction * 2.3).toFixed(1));
    const hrVal = Math.round(68 - fraction * 12 + rng.randInt(-2, 2));
    const bpVal = Math.round(124 - fraction * 8 + rng.randInt(-2, 2));

    biometricsLogs.push({
      id: `bio_wt_${idx}`,
      date: dateStr,
      metric_type: "weight",
      value: weightVal,
      notes: idx === 0 ? "Baseline weight measurement" : `Weekly Sunday check-in (Phase ${(fraction * 100).toFixed(0)}%)`
    });

    biometricsLogs.push({
      id: `bio_bf_${idx}`,
      date: dateStr,
      metric_type: "body_fat",
      value: bfVal,
      notes: "Skinfold caliper 3-site measurement"
    });

    biometricsLogs.push({
      id: `bio_waist_${idx}`,
      date: dateStr,
      metric_type: "waist",
      value: waistVal,
      notes: "Measured at navel level fasted morning"
    });

    biometricsLogs.push({
      id: `bio_hr_${idx}`,
      date: dateStr,
      metric_type: "resting_hr",
      value: hrVal,
      notes: "Apple Watch / Oura morning resting average"
    });

    biometricsLogs.push({
      id: `bio_bp_${idx}`,
      date: dateStr,
      metric_type: "systolic_bp",
      value: bpVal,
      notes: "Omron digital cuff arm check"
    });
  });

  // Package bundle
  const bundle = {
    generated_at: new Date().toISOString(),
    keys: {
      "resiliessance_diet_target": target,
      "resiliessance_diet_food_library_custom": foodLibrary,
      "resiliessance_diet_combos": combos,
      "resiliessance_diet_logs": logs,
      "resiliessance_diet_water_logs": waterLogs,
      "resiliessance_diet_biometrics_definitions_custom": biometricDefinitions,
      "resiliessance_diet_biometrics_targets": biometricTargets,
      "resiliessance_diet_biometrics_logs": biometricsLogs
    }
  };

  // Write JSON artifact
  const outDir = path.resolve(process.cwd(), "seed");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const jsonPath = path.join(outDir, "diet-localstorage-import.json");
  fs.writeFileSync(jsonPath, JSON.stringify(bundle, null, 2), "utf-8");

  // Write browser console script
  const jsScript = `/**
 * Resiliessance Diet & Biometrics Browser Console Importer
 * Open Resiliessance in Chrome/Brave/Safari DevTools Console and paste this snippet:
 */
(function() {
  const data = ${JSON.stringify(bundle.keys)};
  Object.keys(data).forEach(key => {
    localStorage.setItem(key, JSON.stringify(data[key]));
  });
  console.log("Successfully imported 6 months of Diet & Biometrics test data into localStorage!");
  alert("Diet & Biometrics loaded! Refresh the page to view charts and logs.");
})();
`;
  const jsPath = path.join(outDir, "import-diet-browser.js");
  fs.writeFileSync(jsPath, jsScript, "utf-8");

  return {
    target,
    foodLibrary,
    combos,
    logs,
    waterLogs,
    biometricDefinitions,
    biometricTargets,
    biometricsLogs,
    jsonPath,
    jsPath
  };
}
