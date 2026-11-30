import { RNG } from "../rng";
import { getAllDates, getDayOfWeek, formatTime } from "../dates";
import { getLifePeriodForDate } from "../config";
import { addDays, format, parseISO } from "date-fns";

export interface WorkoutTemplateRow {
  id: string;
  name: string;
  description: string;
}

export interface WorkoutTemplateExerciseRow {
  id: string;
  template_id: string;
  exercise_name: string;
  sort_order: number;
  notes: string;
}

export interface WorkoutTemplateSetRow {
  id: string;
  template_exercise_id: string;
  set_no: number;
  target_weight: number;
  target_reps: number;
}

export interface ScheduledWorkoutRow {
  id: string;
  template_id: string;
  scheduled_date: string;
  status: "planned" | "completed";
}

export interface WorkoutLogRow {
  date: string;
  workout_day: string;
  workout_name: string;
  set_no: number;
  weight: number;
  reps: number;
  notes: string | null;
  time: string;
  duration_minutes: number;
}

export function generateWorkoutData(rng: RNG) {
  const dates = getAllDates();

  // 1. TEMPLATES (6 templates)
  const templates: WorkoutTemplateRow[] = [
    {
      id: "a9000000-0000-0000-0000-000000000001",
      name: "Push Day (Chest, Shoulders, Triceps)",
      description: "Hypertrophy and strength pressing session targeting pecs and delts"
    },
    {
      id: "a9000000-0000-0000-0000-000000000002",
      name: "Pull Day (Back, Biceps, Rear Delts)",
      description: "Vertical and horizontal pulling session focusing on lats and upper back"
    },
    {
      id: "a9000000-0000-0000-0000-000000000003",
      name: "Legs Day (Quads, Hamstrings, Calves)",
      description: "Lower body barbell strength and hypertrophy volume"
    },
    {
      id: "a9000000-0000-0000-0000-000000000004",
      name: "Upper Body Power",
      description: "Compound upper body movements with heavy compound lifts"
    },
    {
      id: "a9000000-0000-0000-0000-000000000005",
      name: "Full Body Conditioning",
      description: "High-density total body circuit with kettlebells and barbell"
    },
    {
      id: "a9000000-0000-0000-0000-000000000006",
      name: "Mobility & Core Recovery",
      description: "Active recovery, thoracic spine mobility, and core stabilization"
    }
  ];

  // Exercises per template
  const templateExercises: WorkoutTemplateExerciseRow[] = [
    // Push Day
    { id: "aa000000-0000-0000-0000-000000000001", template_id: templates[0].id, exercise_name: "Barbell Bench Press", sort_order: 1, notes: "Pause at chest, explosive press" },
    { id: "aa000000-0000-0000-0000-000000000002", template_id: templates[0].id, exercise_name: "Incline Dumbbell Press", sort_order: 2, notes: "30-degree incline, deep stretch" },
    { id: "aa000000-0000-0000-0000-000000000003", template_id: templates[0].id, exercise_name: "Overhead Barbell Press", sort_order: 3, notes: "Strict standing form, core braced" },
    { id: "aa000000-0000-0000-0000-000000000004", template_id: templates[0].id, exercise_name: "Bodyweight Dips", sort_order: 4, notes: "Bodyweight chest focus dips" },

    // Pull Day
    { id: "aa000000-0000-0000-0000-000000000005", template_id: templates[1].id, exercise_name: "Conventional Deadlift", sort_order: 1, notes: "Reset every rep, flat back" },
    { id: "aa000000-0000-0000-0000-000000000006", template_id: templates[1].id, exercise_name: "Wide Grip Pull-ups", sort_order: 2, notes: "Bodyweight full hang to chin over bar" },
    { id: "aa000000-0000-0000-0000-000000000007", template_id: templates[1].id, exercise_name: "Barbell Bent-Over Row", sort_order: 3, notes: "Pull to lower sternum" },

    // Legs Day
    { id: "aa000000-0000-0000-0000-000000000008", template_id: templates[2].id, exercise_name: "Barbell Back Squat", sort_order: 1, notes: "Below parallel depth" },
    { id: "aa000000-0000-0000-0000-000000000009", template_id: templates[2].id, exercise_name: "Romanian Deadlift", sort_order: 2, notes: "Hinge hips back, feel hamstring stretch" },
    { id: "aa000000-0000-0000-0000-000000000010", template_id: templates[2].id, exercise_name: "Standing Calf Raises", sort_order: 3, notes: "Full 2-second pause at bottom" }
  ];

  // Target sets per exercise (including bodyweight 0 kg)
  const templateSets: WorkoutTemplateSetRow[] = [
    // Bench press sets
    { id: "ab000000-0000-0000-0000-000000000001", template_exercise_id: templateExercises[0].id, set_no: 1, target_weight: 80, target_reps: 8 },
    { id: "ab000000-0000-0000-0000-000000000002", template_exercise_id: templateExercises[0].id, set_no: 2, target_weight: 85, target_reps: 6 },
    { id: "ab000000-0000-0000-0000-000000000003", template_exercise_id: templateExercises[0].id, set_no: 3, target_weight: 90, target_reps: 5 },
    // Dips (Bodyweight)
    { id: "ab000000-0000-0000-0000-000000000004", template_exercise_id: templateExercises[3].id, set_no: 1, target_weight: 0, target_reps: 12 },
    { id: "ab000000-0000-0000-0000-000000000005", template_exercise_id: templateExercises[3].id, set_no: 2, target_weight: 0, target_reps: 10 },
    // Pull-ups (Bodyweight)
    { id: "ab000000-0000-0000-0000-000000000006", template_exercise_id: templateExercises[5].id, set_no: 1, target_weight: 0, target_reps: 10 },
    { id: "ab000000-0000-0000-0000-000000000007", template_exercise_id: templateExercises[5].id, set_no: 2, target_weight: 0, target_reps: 8 },
    // Squat sets
    { id: "ab000000-0000-0000-0000-000000000008", template_exercise_id: templateExercises[7].id, set_no: 1, target_weight: 100, target_reps: 8 },
    { id: "ab000000-0000-0000-0000-000000000009", template_exercise_id: templateExercises[7].id, set_no: 2, target_weight: 110, target_reps: 6 }
  ];

  // 2. SCHEDULED WORKOUTS (Past completed, past missed, today, next 2 weeks)
  const scheduledWorkouts: ScheduledWorkoutRow[] = [];

  // Past schedule samples
  scheduledWorkouts.push({
    id: "ac000000-0000-0000-0000-000000000001",
    template_id: templates[0].id,
    scheduled_date: "2026-11-23",
    status: "completed"
  });
  scheduledWorkouts.push({
    id: "ac000000-0000-0000-0000-000000000002",
    template_id: templates[1].id,
    scheduled_date: "2026-11-25",
    status: "completed"
  });
  scheduledWorkouts.push({
    id: "ac000000-0000-0000-0000-000000000003",
    template_id: templates[2].id,
    scheduled_date: "2026-11-27",
    status: "planned" // Missed-planned in past!
  });
  // Today's scheduled workout
  scheduledWorkouts.push({
    id: "ac000000-0000-0000-0000-000000000004",
    template_id: templates[0].id,
    scheduled_date: "2026-11-30",
    status: "planned"
  });
  // Future planned workouts (next 2 weeks)
  for (let d = 2; d <= 14; d += 2) {
    const futureDate = format(addDays(parseISO("2026-11-30"), d), "yyyy-MM-dd");
    scheduledWorkouts.push({
      id: `ac000000-0000-0000-0000-${String(100 + d).padStart(12, "0")}`,
      template_id: templates[d % templates.length].id,
      scheduled_date: futureDate,
      status: "planned"
    });
  }

  // 3. WORKOUT LOGS (~4-5 sessions/week with progressive overload, deload, illness gap, PRs)
  const workoutLogs: WorkoutLogRow[] = [];

  // Exercise library with base starting weights and progression
  const routine = [
    {
      day: "Push Day",
      exercises: [
        { name: "Barbell Bench Press", baseWeight: 75, sets: 4, reps: [8, 8, 6, 5] },
        { name: "Incline Dumbbell Press", baseWeight: 26, sets: 3, reps: [10, 8, 8] },
        { name: "Overhead Barbell Press", baseWeight: 45, sets: 3, reps: [8, 6, 5] },
        { name: "Bodyweight Dips", baseWeight: 0, sets: 3, reps: [12, 10, 8] } // Bodyweight!
      ]
    },
    {
      day: "Pull Day",
      exercises: [
        { name: "Conventional Deadlift", baseWeight: 120, sets: 4, reps: [6, 5, 5, 3] },
        { name: "Wide Grip Pull-ups", baseWeight: 0, sets: 3, reps: [10, 8, 7] }, // Bodyweight!
        { name: "Barbell Bent-Over Row", baseWeight: 65, sets: 3, reps: [10, 8, 8] },
        { name: "Dumbbell Bicep Curls", baseWeight: 14, sets: 3, reps: [12, 10, 10] }
      ]
    },
    {
      day: "Legs Day",
      exercises: [
        { name: "Barbell Back Squat", baseWeight: 95, sets: 4, reps: [8, 8, 6, 5] },
        { name: "Romanian Deadlift", baseWeight: 85, sets: 3, reps: [10, 8, 8] },
        { name: "Leg Press", baseWeight: 160, sets: 3, reps: [12, 10, 10] },
        { name: "Standing Calf Raises", baseWeight: 40, sets: 3, reps: [15, 12, 12] }
      ]
    },
    {
      day: "Upper Body",
      exercises: [
        { name: "Close Grip Bench Press", baseWeight: 65, sets: 3, reps: [10, 8, 8] },
        { name: "Lat Pulldown", baseWeight: 60, sets: 3, reps: [10, 10, 8] },
        { name: "Lateral Dumbbell Raises", baseWeight: 10, sets: 4, reps: [15, 12, 12, 10] },
        { name: "Face Pulls", baseWeight: 25, sets: 3, reps: [15, 15, 12] }
      ]
    }
  ];

  let sessionCount = 0;

  for (const dateStr of dates) {
    const period = getLifePeriodForDate(dateStr);
    const dow = getDayOfWeek(dateStr);

    // Illness gap (Aug 10 - Aug 24: ~14 day gap)
    if (dateStr >= "2026-08-10" && dateStr <= "2026-08-24") {
      continue;
    }
    // Festival road trip gap (Sept 11 - Sept 17)
    if (dateStr >= "2026-09-11" && dateStr <= "2026-09-17") {
      continue;
    }
    // Diwali gap (Nov 01 - Nov 05)
    if (dateStr >= "2026-11-01" && dateStr <= "2026-11-05") {
      continue;
    }

    // Schedule on Mon(1), Wed(3), Fri(5), Sat(6)
    if (dow === 1 || dow === 3 || dow === 5 || dow === 6) {
      sessionCount++;
      const routineIndex = (sessionCount - 1) % routine.length;
      const currentRoutine = routine[routineIndex];

      // Progressive overload increment: every 3 weeks (~12 sessions), +2.5 kg to compound lifts
      const overloadCycle = Math.floor(sessionCount / 12);
      const overloadWeight = overloadCycle * 2.5;

      // Deload week (every 8th week: around session 32-35)
      const isDeload = sessionCount >= 30 && sessionCount <= 33;

      const duration = isDeload ? rng.randInt(35, 45) : rng.randInt(50, 75);
      const workoutTime = formatTime(rng.randInt(18, 19), rng.randInt(0, 50));

      for (const ex of currentRoutine.exercises) {
        let weight = ex.baseWeight > 0 ? ex.baseWeight + (ex.baseWeight > 20 ? overloadWeight : overloadWeight * 0.4) : 0;
        if (isDeload && weight > 0) weight = Math.round(weight * 0.7);

        for (let s = 1; s <= ex.sets; s++) {
          let reps = ex.reps[s - 1] || 8;
          let note: string | null = null;

          // Personal Records (PRs) in October
          if (period?.name === "october_recovery" && s === ex.sets && rng.boolean(0.2)) {
            weight += 5;
            reps = Math.max(3, reps - 1);
            note = `PR! Felt solid and locked out with good speed`;
          }
          // Failed reps on last set occasionally
          else if (s === ex.sets && rng.boolean(0.15)) {
            reps = Math.max(3, reps - 2);
            note = `Failed on rep ${reps + 1}, hit technical failure`;
          }

          workoutLogs.push({
            date: dateStr,
            workout_day: currentRoutine.day,
            workout_name: ex.name,
            set_no: s,
            weight: Math.round(weight * 10) / 10,
            reps,
            notes: note,
            time: workoutTime,
            duration_minutes: duration
          });
        }
      }
    }
  }

  return {
    templates,
    templateExercises,
    templateSets,
    scheduledWorkouts,
    workoutLogs
  };
}
