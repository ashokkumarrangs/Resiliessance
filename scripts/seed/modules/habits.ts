import { RNG } from "../rng";
import { getAllDates, getDayOfWeek, isDateWeekend, formatTime } from "../dates";
import { getLifePeriodForDate } from "../config";
import { calculateHabitStatus, isHabitActiveOnDate, HabitConfig as ScoredHabitConfig } from "../../../lib/habit-scoring";

export interface HabitConfigRow {
  id: string;
  habit_name: string;
  group_name: string;
  input_type: "number" | "duration" | "time" | "boolean" | "text";
  unit: string | null;
  frequency: "daily" | "weekly" | "custom" | "event";
  emoji: string;
  group_order: number;
  daily_habit_order: number;
  habit_color: string;
  unlogged_is_success: boolean;
  condition_type: string;
  direction?: "more" | "less";
  target_value?: number;
  suc_min?: number;
  suc_max?: number;
  tol_min?: number;
  tol_max?: number;
  crit_min?: number;
  crit_max?: number;
  grace_days?: number;
  soft_grace_days?: number;
  escalation_days?: number;
  tol_cap_days?: number;
  group_display_order: number;
  is_paused: boolean;
  is_deleted: boolean;
  is_archived: boolean;
  frequency_type: "fixed" | "specific_days" | "flexible_weekly" | "interval" | "flexible_monthly";
  days_of_week?: number[] | null; // 0=Sun
  interval_count?: number | null;
  interval_unit?: string | null;
  interval_anchor?: string | null;
  flexible_target_count?: number | null;
  joker_days_limit: number;
}

export interface HabitDataRow {
  date: string;
  habit: string;
  value: string;
  status: string;
  group_name: string;
  unit: string;
  source: string;
}

export interface EventLogRow {
  date: string;
  time: string;
  event: string;
  value: string;
  note: string;
}

export function generateHabitsData(rng: RNG) {
  const dates = getAllDates();

  // 1. 38 HABIT CONFIGURATIONS ACROSS 9 GROUPS
  const habitConfigs: HabitConfigRow[] = [
    // ─── Group 1: Sleep (Group Order: 1) ────────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000001",
      habit_name: "Wake-up Time",
      group_name: "Sleep",
      input_type: "time",
      unit: "HH:MM",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "⏰",
      group_order: 1,
      daily_habit_order: 1,
      habit_color: "#3b82f6",
      unlogged_is_success: false,
      condition_type: "between",
      suc_min: 5.5,  // 05:30
      suc_max: 6.5,  // 06:30
      tol_min: 6.5,
      tol_max: 7.5,  // up to 07:30
      crit_min: 8.5, // >= 08:30 is critical
      group_display_order: 1,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000002",
      habit_name: "sleep_hours", // Named for correlation engine matching!
      group_name: "Sleep",
      input_type: "duration",
      unit: "hours",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🛌",
      group_order: 1,
      daily_habit_order: 2,
      habit_color: "#6366f1",
      unlogged_is_success: false,
      condition_type: "between",
      suc_min: 7.0,  // 7h00m
      suc_max: 8.5,  // 8h30m
      tol_min: 6.0,
      tol_max: 9.5,
      crit_min: 5.0, // <= 5.0h is critical
      group_display_order: 1,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000003",
      habit_name: "Bedtime",
      group_name: "Sleep",
      input_type: "time",
      unit: "HH:MM",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🌙",
      group_order: 1,
      daily_habit_order: 3,
      habit_color: "#8b5cf6",
      unlogged_is_success: false,
      condition_type: "between",
      suc_min: 22.0, // 22:00
      suc_max: 23.5, // 23:30
      tol_min: 21.5,
      tol_max: 23.9,
      group_display_order: 1,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000004",
      habit_name: "No Phone in Bed",
      group_name: "Sleep",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "📵",
      group_order: 1,
      daily_habit_order: 4,
      habit_color: "#10b981",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1, // Target: Yes
      group_display_order: 1,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },

    // ─── Group 2: Health (Group Order: 2) ───────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000005",
      habit_name: "water_liters", // For correlation matching!
      group_name: "Health",
      input_type: "number",
      unit: "litres",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "💧",
      group_order: 2,
      daily_habit_order: 1,
      habit_color: "#06b6d4",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 3.0,
      tol_min: 2.5,
      crit_min: 1.5,
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000006",
      habit_name: "steps", // For correlation matching!
      group_name: "Health",
      input_type: "number",
      unit: "steps",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "👟",
      group_order: 2,
      daily_habit_order: 2,
      habit_color: "#10b981",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 8000,
      tol_min: 6000,
      crit_min: 3000,
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000007",
      habit_name: "Vitamins & Omega-3",
      group_name: "Health",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "💊",
      group_order: 2,
      daily_habit_order: 3,
      habit_color: "#f59e0b",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1, // Target: Yes
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000008",
      habit_name: "Smoking/Vaping",
      group_name: "Health",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🚭",
      group_order: 2,
      daily_habit_order: 4,
      habit_color: "#ef4444",
      unlogged_is_success: false,
      condition_type: "at_most_n",
      target_value: 0, // Target: No! (target_value = 0)
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000009",
      habit_name: "Phone Screen Time",
      group_name: "Health",
      input_type: "duration",
      unit: "HH:MM",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "📱",
      group_order: 2,
      daily_habit_order: 5,
      habit_color: "#f97316",
      unlogged_is_success: false,
      condition_type: "above_below",
      direction: "less",
      target_value: 4.0, // <= 4h is success
      tol_max: 5.5,
      crit_max: 8.0,
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000010",
      habit_name: "Skincare AM/PM",
      group_name: "Health",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🧴",
      group_order: 2,
      daily_habit_order: 6,
      habit_color: "#ec4899",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000011",
      habit_name: "Doctor Check-in",
      group_name: "Health",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "interval",
      interval_count: 3,
      interval_unit: "months",
      interval_anchor: "2026-06-01",
      emoji: "🩺",
      group_order: 2,
      daily_habit_order: 7,
      habit_color: "#0284c7",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 2,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },

    // ─── Group 3: Fitness (Group Order: 3) ──────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000012",
      habit_name: "Gym Strength Training",
      group_name: "Fitness",
      input_type: "boolean",
      unit: "sessions",
      frequency: "weekly",
      frequency_type: "specific_days",
      days_of_week: [1, 3, 5, 6], // Mon, Wed, Fri, Sat
      emoji: "🏋️‍♂️",
      group_order: 3,
      daily_habit_order: 1,
      habit_color: "#e11d48",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 3,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000013",
      habit_name: "Cardio Session",
      group_name: "Fitness",
      input_type: "number",
      unit: "sessions",
      frequency: "weekly",
      frequency_type: "flexible_weekly",
      flexible_target_count: 3, // 3x weekly
      emoji: "🏃‍♂️",
      group_order: 3,
      daily_habit_order: 2,
      habit_color: "#f59e0b",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 3,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000014",
      habit_name: "Sunday Long Run",
      group_name: "Fitness",
      input_type: "duration",
      unit: "HH:MM",
      frequency: "weekly",
      frequency_type: "specific_days",
      days_of_week: [0], // Sunday only!
      emoji: "🎽",
      group_order: 3,
      daily_habit_order: 3,
      habit_color: "#14b8a6",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1.0, // >= 1:00 hour
      tol_min: 0.75, // 45 mins
      group_display_order: 3,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000015",
      habit_name: "Post-Workout Stretching",
      group_name: "Fitness",
      input_type: "number",
      unit: "minutes",
      frequency: "event", // Event habit!
      frequency_type: "fixed",
      emoji: "🧘‍♂️",
      group_order: 3,
      daily_habit_order: 4,
      habit_color: "#8b5cf6",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 10,
      group_display_order: 3,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000016",
      habit_name: "Workout Duration",
      group_name: "Fitness",
      input_type: "number",
      unit: "minutes",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "⏱️",
      group_order: 3,
      daily_habit_order: 5,
      habit_color: "#f43f5e",
      unlogged_is_success: true, // Unlogged on rest days is success!
      condition_type: "between",
      suc_min: 45,
      suc_max: 90,
      tol_min: 30,
      tol_max: 105,
      group_display_order: 3,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },

    // ─── Group 4: Nutrition (Group Order: 4) ────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000017",
      habit_name: "Daily Protein",
      group_name: "Nutrition",
      input_type: "number",
      unit: "g",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🥩",
      group_order: 4,
      daily_habit_order: 1,
      habit_color: "#dc2626",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 130,
      tol_min: 110,
      crit_min: 70,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000018",
      habit_name: "Calorie Intake",
      group_name: "Nutrition",
      input_type: "number",
      unit: "kcal",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🥗",
      group_order: 4,
      daily_habit_order: 2,
      habit_color: "#16a34a",
      unlogged_is_success: false,
      condition_type: "between",
      suc_min: 1900,
      suc_max: 2200,
      tol_min: 1750,
      tol_max: 2400,
      crit_max: 3000,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000019",
      habit_name: "Cheat Meals",
      group_name: "Nutrition",
      input_type: "text",
      unit: "count",
      frequency: "event",
      frequency_type: "fixed",
      emoji: "🍕",
      group_order: 4,
      daily_habit_order: 3,
      habit_color: "#f59e0b",
      unlogged_is_success: false,
      condition_type: "at_most_n",
      target_value: 1,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000020",
      habit_name: "Coffee Cups",
      group_name: "Nutrition",
      input_type: "number",
      unit: "cups",
      frequency: "event",
      frequency_type: "fixed",
      emoji: "☕",
      group_order: 4,
      daily_habit_order: 4,
      habit_color: "#78350f",
      unlogged_is_success: false,
      condition_type: "at_most_n",
      target_value: 3,
      tol_max: 4,
      crit_max: 6,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000021",
      habit_name: "Alcohol Drinks",
      group_name: "Nutrition",
      input_type: "number",
      unit: "drinks",
      frequency: "event",
      frequency_type: "fixed",
      emoji: "🍺",
      group_order: 4,
      daily_habit_order: 5,
      habit_color: "#b45309",
      unlogged_is_success: false,
      condition_type: "at_most_n",
      target_value: 0, // 0 drinks is success
      tol_max: 2,
      crit_max: 4,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000022",
      habit_name: "Weekly Meal Prep",
      group_name: "Nutrition",
      input_type: "boolean",
      unit: null,
      frequency: "weekly",
      frequency_type: "specific_days",
      days_of_week: [0], // Sunday only
      emoji: "🍱",
      group_order: 4,
      daily_habit_order: 6,
      habit_color: "#059669",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000023",
      habit_name: "No Refined Sugar",
      group_name: "Nutrition",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🍬",
      group_order: 4,
      daily_habit_order: 7,
      habit_color: "#10b981",
      unlogged_is_success: true, // unlogged_is_success = true test!
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 4,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },

    // ─── Group 5: Deep Work (Group Order: 5) ────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000024",
      habit_name: "Deep Work Blocks",
      group_name: "Deep Work",
      input_type: "duration",
      unit: "HH:MM",
      frequency: "event", // Event habit with duration sum
      frequency_type: "fixed",
      emoji: "⚡",
      group_order: 5,
      daily_habit_order: 1,
      habit_color: "#4f46e5",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 4.0, // >= 4:00 hours sum
      tol_min: 3.0,
      group_display_order: 5,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000025",
      habit_name: "Skill Practice",
      group_name: "Deep Work",
      input_type: "number",
      unit: "minutes",
      frequency: "weekly",
      frequency_type: "flexible_weekly",
      flexible_target_count: 4, // 4x weekly
      emoji: "🎯",
      group_order: 5,
      daily_habit_order: 2,
      habit_color: "#06b6d4",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 45,
      group_display_order: 5,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000026",
      habit_name: "Book Reading",
      group_name: "Deep Work",
      input_type: "number",
      unit: "pages",
      frequency: "event",
      frequency_type: "fixed",
      emoji: "📖",
      group_order: 5,
      daily_habit_order: 3,
      habit_color: "#d97706",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 20, // >= 20 pages sum
      tol_min: 10,
      group_display_order: 5,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000027",
      habit_name: "Tamil Literary Practice",
      group_name: "Deep Work",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "interval",
      interval_count: 2, // Every 2 days
      interval_unit: "days",
      interval_anchor: "2026-06-01",
      emoji: "✍️",
      group_order: 5,
      daily_habit_order: 4,
      habit_color: "#9333ea",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 5,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },

    // ─── Group 6: Mindset (Group Order: 6) ──────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000028",
      habit_name: "meditation_minutes", // For correlation matching!
      group_name: "Mindset",
      input_type: "number",
      unit: "minutes",
      frequency: "event", // Event habit!
      frequency_type: "fixed",
      emoji: "🧘",
      group_order: 6,
      daily_habit_order: 1,
      habit_color: "#14b8a6",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 15,
      tol_min: 10,
      group_display_order: 6,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000029",
      habit_name: "Nightly Journaling",
      group_name: "Mindset",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "📝",
      group_order: 6,
      daily_habit_order: 2,
      habit_color: "#6366f1",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 6,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000030",
      habit_name: "Gratitude Reflection",
      group_name: "Mindset",
      input_type: "text", // Text input!
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🙏",
      group_order: 6,
      daily_habit_order: 3,
      habit_color: "#eab308",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      group_display_order: 6,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000031",
      habit_name: "Digital Detox Half-Day",
      group_name: "Mindset",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "flexible_monthly",
      flexible_target_count: 2, // 2x per month
      emoji: "🌿",
      group_order: 6,
      daily_habit_order: 4,
      habit_color: "#15803d",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 6,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },

    // ─── Group 7: Household (Group Order: 7) ────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000032",
      habit_name: "Make Bed Upon Waking",
      group_name: "Household",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🛏️",
      group_order: 7,
      daily_habit_order: 1,
      habit_color: "#0ea5e9",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 7,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000033",
      habit_name: "Water Balcony Plants",
      group_name: "Household",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "interval",
      interval_count: 3, // Every 3 days
      interval_unit: "days",
      interval_anchor: "2026-06-01",
      emoji: "🪴",
      group_order: 7,
      daily_habit_order: 2,
      habit_color: "#22c55e",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 7,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000034",
      habit_name: "Weekend Laundry Batch",
      group_name: "Household",
      input_type: "boolean",
      unit: null,
      frequency: "weekly",
      frequency_type: "specific_days",
      days_of_week: [6], // Saturday only
      emoji: "🧺",
      group_order: 7,
      daily_habit_order: 3,
      habit_color: "#38bdf8",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 7,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000035",
      habit_name: "Change Bedsheets",
      group_name: "Household",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "interval",
      interval_count: 2, // Every 2 weeks
      interval_unit: "weeks",
      interval_anchor: "2026-06-06",
      emoji: "✨",
      group_order: 7,
      daily_habit_order: 4,
      habit_color: "#a855f7",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 7,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000036",
      habit_name: "Dog Walk & Exercise",
      group_name: "Household",
      input_type: "duration",
      unit: "HH:MM",
      frequency: "event", // Event habit with duration sum
      frequency_type: "fixed",
      emoji: "🐕",
      group_order: 7,
      daily_habit_order: 5,
      habit_color: "#eab308",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 0.75, // >= 0:45 min sum
      group_display_order: 7,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },

    // ─── Group 8: Finance (Group Order: 8) ──────────────────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000037",
      habit_name: "Log Daily Expenses",
      group_name: "Finance",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "💳",
      group_order: 8,
      daily_habit_order: 1,
      habit_color: "#10b981",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 8,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 2
    },
    {
      id: "a7000000-0000-0000-0000-000000000038",
      habit_name: "Month-End Money Review",
      group_name: "Finance",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "interval",
      interval_count: 1,
      interval_unit: "months",
      interval_anchor: "2026-05-31", // Anchored on the 31st to test short month clamping!
      emoji: "📊",
      group_order: 8,
      daily_habit_order: 2,
      habit_color: "#059669",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 8,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },

    // ─── Group 9: Social (Lifecycle & Edge Test Habits) ──────────────────────
    {
      id: "a7000000-0000-0000-0000-000000000039",
      habit_name: "Call Parents",
      group_name: "Social",
      input_type: "boolean",
      unit: null,
      frequency: "weekly",
      frequency_type: "specific_days",
      days_of_week: [0, 3], // Wed + Sun
      emoji: "📞",
      group_order: 9,
      daily_habit_order: 1,
      habit_color: "#3b82f6",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 9,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000040",
      habit_name: "Family Home Visit",
      group_name: "Social",
      input_type: "boolean",
      unit: null,
      frequency: "custom",
      frequency_type: "flexible_monthly",
      flexible_target_count: 2, // 2x monthly
      emoji: "🏡",
      group_order: 9,
      daily_habit_order: 2,
      habit_color: "#f59e0b",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 9,
      is_paused: false,
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    },
    {
      id: "a7000000-0000-0000-0000-000000000041",
      habit_name: "Archived Habit: Duolingo French",
      group_name: "Social",
      input_type: "number",
      unit: "minutes",
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🇫🇷",
      group_order: 9,
      daily_habit_order: 3,
      habit_color: "#6b7280",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 15,
      group_display_order: 9,
      is_paused: false,
      is_deleted: false,
      is_archived: true, // ARCHIVED! Abandoned after 3 months
      joker_days_limit: 1
    },
    {
      id: "a7000000-0000-0000-0000-000000000042",
      habit_name: "Paused Habit: Evening Flossing",
      group_name: "Health",
      input_type: "boolean",
      unit: null,
      frequency: "daily",
      frequency_type: "fixed",
      emoji: "🦷",
      group_order: 2,
      daily_habit_order: 8,
      habit_color: "#9ca3af",
      unlogged_is_success: false,
      condition_type: "at_least_n",
      target_value: 1,
      group_display_order: 2,
      is_paused: true, // PAUSED!
      is_deleted: false,
      is_archived: false,
      joker_days_limit: 0
    }
  ];

  // 2. DAILY LOG GENERATION (183 Days × Active Habits)
  const habitData: HabitDataRow[] = [];
  const eventLogs: EventLogRow[] = [];

  // Monthly Joker card tracker: Record<`${year}-${month}`, Record<habit_name, count>>
  const monthlyJokerCounts: Record<string, Record<string, number>> = {};

  for (const dateStr of dates) {
    const period = getLifePeriodForDate(dateStr);
    const isWknd = isDateWeekend(dateStr);
    const dow = getDayOfWeek(dateStr);
    const monthKey = dateStr.slice(0, 7); // YYYY-MM
    if (!monthlyJokerCounts[monthKey]) monthlyJokerCounts[monthKey] = {};

    // 2 blank travel days (Ooty trip: Sept 13, Sept 14)
    if (dateStr === "2026-09-13" || dateStr === "2026-09-14") {
      continue;
    }

    const adherenceMod = period ? period.habitModifier : 1.0;

    for (const h of habitConfigs) {
      if (h.is_paused) continue;
      // Archived habit abandonment curve: only logged June - August, then abandoned
      if (h.is_archived && dateStr > "2026-08-31") continue;

      // Check if habit is active on this date per schedule
      const active = isHabitActiveOnDate(h as ScoredHabitConfig, dateStr);
      if (!active) {
        // Rarely log deliberate bonus entry on off-days (e.g. 5% chance)
        if (!rng.boolean(0.04)) continue;
      }

      // ─── EVENT HABITS ───────────────────────────────────────────────────
      if (h.frequency === "event") {
        let eventsForToday: { val: number; note: string; time: string }[] = [];

        if (h.habit_name === "meditation_minutes") {
          // 0 to 2 meditation sessions/day
          const sessionCount = rng.boolean(0.75 * adherenceMod) ? rng.randInt(1, 2) : 0;
          for (let i = 0; i < sessionCount; i++) {
            const mins = rng.randInt(10, 20);
            const time = i === 0 ? "06:45:00" : "21:15:00";
            const note = i === 0 ? "Morning breathwork & mindfulness" : "Evening unwinding meditation";
            eventsForToday.push({ val: mins, note, time });
            eventLogs.push({ date: dateStr, time, event: "meditation_minutes", value: String(mins), note });
          }
        } else if (h.habit_name === "Post-Workout Stretching") {
          if (period?.workoutActive !== false && rng.boolean(0.7 * adherenceMod)) {
            const mins = rng.randInt(10, 15);
            const time = "19:15:00";
            const note = "Hamstring, hip flexor, and shoulder mobility stretch";
            eventsForToday.push({ val: mins, note, time });
            eventLogs.push({ date: dateStr, time, event: "Post-Workout Stretching", value: String(mins), note });
          }
        } else if (h.habit_name === "Coffee Cups") {
          // More coffee during work stress!
          const cupLimit = period?.name === "work_stress_july" ? rng.randInt(3, 5) : rng.randInt(1, 3);
          for (let i = 0; i < cupLimit; i++) {
            const time = i === 0 ? "08:30:00" : i === 1 ? "14:15:00" : "17:00:00";
            const note = i === 0 ? "Morning black coffee" : "Afternoon espresso";
            eventsForToday.push({ val: 1, note, time });
            eventLogs.push({ date: dateStr, time, event: "Coffee Cups", value: "1", note });
          }
        } else if (h.habit_name === "Book Reading") {
          if (rng.boolean(0.65 * adherenceMod)) {
            const pages = rng.randInt(15, 35);
            const time = "22:15:00";
            const note = "Read Atomic Habits / System Architecture chapters";
            eventsForToday.push({ val: pages, note, time });
            eventLogs.push({ date: dateStr, time, event: "Book Reading", value: String(pages), note });
          }
        } else if (h.habit_name === "Dog Walk & Exercise") {
          // 1-2 walks daily
          const walkCount = rng.boolean(0.85 * adherenceMod) ? (isWknd ? 2 : 1) : 0;
          for (let i = 0; i < walkCount; i++) {
            const time = i === 0 ? "07:00:00" : "18:30:00";
            const note = i === 0 ? "Morning park walk with Leo" : "Evening neighborhood stroll";
            const mins = rng.randInt(25, 45);
            eventsForToday.push({ val: mins, note, time });
            eventLogs.push({ date: dateStr, time, event: "Dog Walk & Exercise", value: formatTime(0, mins), note });
          }
        } else if (h.habit_name === "Deep Work Blocks") {
          if (!isWknd && rng.boolean(0.7 * adherenceMod)) {
            const blocks = rng.randInt(1, 2);
            for (let i = 0; i < blocks; i++) {
              const time = i === 0 ? "10:00:00" : "15:00:00";
              const note = i === 0 ? "Deep Work: Core algorithmic pipeline design" : "Deep Work: Async Postgres optimization";
              const hours = 2;
              eventsForToday.push({ val: hours, note, time });
              eventLogs.push({ date: dateStr, time, event: "Deep Work Blocks", value: "02:00", note });
            }
          }
        }

        // Aggregate event day row into habit_data (mirroring syncEventDayToHabitData)
        if (eventsForToday.length > 0) {
          let aggValStr = "";
          if (h.input_type === "duration") {
            const totalMins = eventsForToday.reduce((s, e) => s + (e.val < 10 ? e.val * 60 : e.val), 0);
            const hPart = Math.floor(totalMins / 60);
            const mPart = totalMins % 60;
            aggValStr = `${String(hPart).padStart(2, "0")}:${String(mPart).padStart(2, "0")}`;
          } else {
            const sumVal = eventsForToday.reduce((s, e) => s + e.val, 0);
            aggValStr = String(sumVal);
          }

          const status = calculateHabitStatus(h as ScoredHabitConfig, aggValStr);
          habitData.push({
            date: dateStr,
            habit: h.habit_name,
            value: aggValStr,
            status,
            group_name: h.group_name,
            unit: h.unit || "",
            source: "daily"
          });
        }
        continue;
      }

      // ─── STANDARD INPUT HABITS (number, duration, time, boolean, text) ───
      let rawVal = "";

      if (h.input_type === "boolean") {
        if (h.condition_type === "at_most_n" && h.target_value === 0) {
          // Smoking/Vaping (target: No!)
          const smoked = rng.boolean(0.08 / adherenceMod); // mostly No
          rawVal = smoked ? "Yes" : "No";
        } else {
          // Regular boolean habit (target: Yes)
          const didSuccess = rng.boolean(0.78 * adherenceMod);
          rawVal = didSuccess ? "Yes" : "No";
        }
      } else if (h.input_type === "text") {
        if (rng.boolean(0.75 * adherenceMod)) {
          rawVal = rng.pick([
            "Grateful for good health, family support, and calm morning coffee.",
            "Grateful for smooth project deployment and bug fixes.",
            "Grateful for a solid heavy leg day session at the gym.",
            "Grateful for evening walk with Leo and peaceful weather.",
            "நன்றியுணர்வு: குடும்பத்தின் அன்பு மற்றும் அமைதியான நாள்."
          ]);
        } else {
          rawVal = "";
        }
      } else if (h.input_type === "time") {
        if (h.habit_name === "Wake-up Time") {
          // 05:45 to 07:45
          const isLate = rng.boolean(0.25 / adherenceMod);
          const hour = isLate ? rng.randInt(7, 8) : rng.randInt(5, 6);
          const min = rng.randInt(15, 55);
          rawVal = formatTime(hour, min);
        } else if (h.habit_name === "Bedtime") {
          // Normal 22:30 to 23:30, stress week includes post-midnight 00:30 or 01:15!
          if (period?.name === "work_stress_july" && rng.boolean(0.5)) {
            rawVal = rng.pick(["00:30", "01:15", "00:45"]); // Triggers midnight-wrap report bug!
          } else {
            const hour = rng.boolean(0.8) ? 22 : 23;
            const min = rng.randInt(10, 50);
            rawVal = formatTime(hour, min);
          }
        }
      } else if (h.input_type === "duration") {
        if (h.habit_name === "sleep_hours") {
          // Stress week sleep dips to 4.5h - 5.5h (Critical)
          if (period?.name === "work_stress_july") {
            rawVal = String(rng.randFloat(4.5, 5.8, 1));
          } else if (period?.name === "illness_august") {
            rawVal = String(rng.randFloat(8.5, 10.5, 1)); // extra sleep during fever
          } else {
            rawVal = String(rng.randFloat(6.8, 8.4, 1));
          }
        } else if (h.habit_name === "Phone Screen Time") {
          // Stress week higher screen time
          const hMins = period?.name === "work_stress_july" ? rng.randFloat(6.0, 8.5, 1) : rng.randFloat(2.5, 4.8, 1);
          const hh = Math.floor(hMins);
          const mm = Math.round((hMins - hh) * 60);
          rawVal = formatTime(hh, mm);
        } else if (h.habit_name === "Sunday Long Run") {
          rawVal = "01:10";
        }
      } else if (h.input_type === "number") {
        if (h.habit_name === "water_liters") {
          // Sickness dips to 1.4L (Critical)
          if (period?.name === "illness_august") {
            rawVal = String(rng.randFloat(1.2, 1.8, 1));
          } else {
            rawVal = String(rng.randFloat(2.4, 3.6, 1));
          }
        } else if (h.habit_name === "steps") {
          // Illness dips to 1800 steps; active days hit 8500-11000
          if (period?.name === "illness_august") {
            rawVal = String(rng.randInt(1200, 2800));
          } else if (period?.name === "work_stress_july") {
            rawVal = String(rng.randInt(3500, 5800));
          } else {
            rawVal = String(rng.randInt(7200, 11400));
          }
        } else if (h.habit_name === "Daily Protein") {
          if (period?.name === "illness_august") {
            rawVal = String(rng.randInt(50, 75)); // Critical
          } else {
            rawVal = String(rng.randInt(115, 148));
          }
        } else if (h.habit_name === "Calorie Intake") {
          if (period?.name === "diwali_festival") {
            rawVal = String(rng.randInt(2600, 3400)); // Festival feast
          } else if (period?.name === "illness_august") {
            rawVal = String(rng.randInt(1400, 1700));
          } else {
            rawVal = String(rng.randInt(1920, 2250));
          }
        } else if (h.habit_name === "Workout Duration") {
          rawVal = String(rng.randInt(50, 75));
        } else {
          rawVal = String(rng.randInt(1, 10));
        }
      }

      // Compute status using the REAL calculation engine
      let status = calculateHabitStatus(h as ScoredHabitConfig, rawVal);

      // JOKER CARD LOGIC:
      // If status is Failure or Critical, and this habit has jokers allowed,
      // and monthly limit is not exceeded, convert to Joker!
      if ((status === "Failure" || status === "Critical") && h.joker_days_limit > 0) {
        const used = monthlyJokerCounts[monthKey][h.habit_name] || 0;
        if (used < h.joker_days_limit && rng.boolean(0.6)) {
          status = "Joker";
          rawVal = "Joker";
          monthlyJokerCounts[monthKey][h.habit_name] = used + 1;
        }
      }

      // If status is 'Not Entered' and unlogged_is_success is false, skip adding a row
      // (per prompt rules: "Not Entered = no row (unless unlogged_is_success)")
      if (status === "Not Entered" && !h.unlogged_is_success) {
        continue;
      }

      habitData.push({
        date: dateStr,
        habit: h.habit_name,
        value: rawVal,
        status,
        group_name: h.group_name,
        unit: h.unit || "",
        source: "daily"
      });
    }
  }

  return {
    habitConfigs,
    habitData,
    eventLogs
  };
}
