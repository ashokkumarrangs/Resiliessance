"use client";

/**
 * Executive Weekly Life Review hook for V2 (O5).
 * Copied/adapted from components/reports/WeeklyLifeReviewModal.tsx with identical
 * Momentum Score math and Markdown export, plus week-offset navigation.
 */

import { useCallback, useEffect, useState } from "react";
import { endOfWeek, format, startOfWeek, subDays } from "date-fns";
import { supabase } from "@/lib/supabase";
import { formatDate, formatDurationHuman, formatINR } from "@/lib/v2/format";
import { MomentumComponents } from "@/components/v2/rs/MomentumRing";

export interface WeeklyMetrics {
  spend: number;
  habitPct: number;
  wktDays: number;
  wktVol: number;
  tasksCount: number;
  skillMinutes: number;
}

export interface WeeklyReviewData {
  startDate: string;
  endDate: string;
  rangeLabel: string;
  thisWeek: WeeklyMetrics;
  lastWeek: WeeklyMetrics;
  momentumScore: number;
  momentumTier: string;
  components: MomentumComponents;
  highlights: string[];
  markdownSummary: string;
}

export function useWeeklyReview(open: boolean, weekOffset = 0) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<WeeklyReviewData | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const anchor = subDays(new Date(), weekOffset * 7);
      const thisStartDate = startOfWeek(anchor, { weekStartsOn: 1 });
      const thisEndDate = endOfWeek(anchor, { weekStartsOn: 1 });
      const lastStartDate = startOfWeek(subDays(anchor, 7), { weekStartsOn: 1 });
      const lastEndDate = endOfWeek(subDays(anchor, 7), { weekStartsOn: 1 });

      const thisStart = format(thisStartDate, "yyyy-MM-dd");
      const thisEnd = format(thisEndDate, "yyyy-MM-dd");
      const lastStart = format(lastStartDate, "yyyy-MM-dd");
      const lastEnd = format(lastEndDate, "yyyy-MM-dd");

      const [
        { data: thisExp },
        { data: lastExp },
        { data: thisHab },
        { data: lastHab },
        { data: habCfg },
        { data: thisWkt },
        { data: lastWkt },
        { data: thisTasks },
        { data: lastTasks },
        { data: thisActionTasks },
        { data: lastActionTasks },
        { data: thisSkills },
        { data: lastSkills },
      ] = await Promise.all([
        supabase
          .from("history_expenses")
          .select("amount")
          .eq("type", "Expense")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("history_expenses")
          .select("amount")
          .eq("type", "Expense")
          .gte("date", lastStart)
          .lte("date", lastEnd),
        supabase
          .from("habit_data")
          .select("habit, value")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("habit_data")
          .select("habit, value")
          .gte("date", lastStart)
          .lte("date", lastEnd),
        supabase.from("habit_config").select("habit_name").eq("is_active", true),
        supabase
          .from("workout_log")
          .select("date, weight, reps")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("workout_log")
          .select("date, weight, reps")
          .gte("date", lastStart)
          .lte("date", lastEnd),
        supabase
          .from("tasks")
          .select("id")
          .eq("status", "Completed")
          .gte("completed_at", `${thisStart}T00:00:00`)
          .lte("completed_at", `${thisEnd}T23:59:59`),
        supabase
          .from("tasks")
          .select("id")
          .eq("status", "Completed")
          .gte("completed_at", `${lastStart}T00:00:00`)
          .lte("completed_at", `${lastEnd}T23:59:59`),
        supabase
          .from("action_tasks")
          .select("id")
          .eq("completed", true)
          .gte("completed_at", `${thisStart}T00:00:00`)
          .lte("completed_at", `${thisEnd}T23:59:59`),
        supabase
          .from("action_tasks")
          .select("id")
          .eq("completed", true)
          .gte("completed_at", `${lastStart}T00:00:00`)
          .lte("completed_at", `${lastEnd}T23:59:59`),
        supabase
          .from("skill_logs")
          .select("duration_minutes")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("skill_logs")
          .select("duration_minutes")
          .gte("date", lastStart)
          .lte("date", lastEnd),
      ]);

      const totalH = (habCfg || []).length;
      const habitPct = (hd: Array<{ value: string | null }>) => {
        if (!totalH) return 0;
        const done = (hd || []).filter(
          (h) => h.value && h.value !== "0" && h.value !== "false"
        ).length;
        return Math.min(100, Math.round((done / (totalH * 7)) * 100));
      };

      const wktVol = (wd: Array<{ weight: unknown; reps: unknown }>) =>
        Math.round(
          (wd || []).reduce(
            (s, w) => s + (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps), 10) || 0),
            0
          )
        );
      const wktDays = (wd: Array<{ date: string }>) =>
        new Set((wd || []).map((w) => w.date)).size;
      const spend = (ed: Array<{ amount: unknown }>) =>
        (ed || []).reduce((s, e) => s + (parseFloat(String(e.amount)) || 0), 0);
      const skillMins = (sd: Array<{ duration_minutes: unknown }>) =>
        (sd || []).reduce((s, l) => s + (parseInt(String(l.duration_minutes), 10) || 0), 0);

      const thisMetrics: WeeklyMetrics = {
        spend: Math.round(spend(thisExp || [])),
        habitPct: habitPct(thisHab || []),
        wktDays: wktDays(thisWkt || []),
        wktVol: wktVol(thisWkt || []),
        tasksCount: (thisTasks || []).length + (thisActionTasks || []).length,
        skillMinutes: skillMins(thisSkills || []),
      };

      const lastMetrics: WeeklyMetrics = {
        spend: Math.round(spend(lastExp || [])),
        habitPct: habitPct(lastHab || []),
        wktDays: wktDays(lastWkt || []),
        wktVol: wktVol(lastWkt || []),
        tasksCount: (lastTasks || []).length + (lastActionTasks || []).length,
        skillMinutes: skillMins(lastSkills || []),
      };

      // Exact Momentum Score calculation from WeeklyLifeReviewModal.tsx
      const habitScore = Math.min(30, Math.round((thisMetrics.habitPct / 100) * 30));
      const taskScore = Math.min(25, Math.round((thisMetrics.tasksCount / 8) * 25));
      const workoutScore = Math.min(20, Math.round((thisMetrics.wktDays / 4) * 20));
      let budgetScore = 15;
      if (lastMetrics.spend > 0) {
        const ratio = thisMetrics.spend / lastMetrics.spend;
        if (ratio > 1.25) budgetScore = 5;
        else if (ratio > 1.05) budgetScore = 10;
      }
      const skillScore = Math.min(10, Math.round((thisMetrics.skillMinutes / 120) * 10));

      const momentumScore = Math.min(
        100,
        habitScore + taskScore + workoutScore + budgetScore + skillScore
      );

      let momentumTier = "Steady progress";
      if (momentumScore >= 85) momentumTier = "Peak flow state";
      else if (momentumScore >= 70) momentumTier = "Strong momentum";
      else if (momentumScore < 50) momentumTier = "Reset & re-align";

      const highlights: string[] = [
        `Habit consistency: ${thisMetrics.habitPct}% (${thisMetrics.habitPct >= lastMetrics.habitPct ? "+" : ""}${thisMetrics.habitPct - lastMetrics.habitPct} pts vs last week)`,
        `${thisMetrics.tasksCount} tasks completed (${thisMetrics.tasksCount >= lastMetrics.tasksCount ? "+" : ""}${thisMetrics.tasksCount - lastMetrics.tasksCount} vs last week)`,
        `Training: ${thisMetrics.wktDays} days · ${thisMetrics.wktVol.toLocaleString("en-IN")} kg volume`,
        `Skill practice: ${formatDurationHuman(thisMetrics.skillMinutes)}`,
        `Spending: ${formatINR(thisMetrics.spend)} vs ${formatINR(lastMetrics.spend)} last week`,
      ];

      const markdownSummary = `# Resiliessance Weekly Life Review
**Period**: ${thisStart} to ${thisEnd}
**Momentum Score**: **${momentumScore}/100** — *${momentumTier}*

### Performance Summary
- **Habit Discipline**: ${thisMetrics.habitPct}% consistency (vs last week: ${lastMetrics.habitPct}%)
- **Tasks Executed**: ${thisMetrics.tasksCount} completed tasks
- **Physical Fitness**: ${thisMetrics.wktDays} workout days | ${thisMetrics.wktVol.toLocaleString("en-IN")} kg·reps volume
- **Skill Practice**: ${formatDurationHuman(thisMetrics.skillMinutes)} deliberate practice
- **Financial Burn**: ${formatINR(thisMetrics.spend)} total expenses (${thisMetrics.spend <= lastMetrics.spend ? "Lower spend" : "Higher spend"} vs ${formatINR(lastMetrics.spend)} last week)
`;

      setData({
        startDate: thisStart,
        endDate: thisEnd,
        rangeLabel: `Week of ${formatDate(thisStart)} – ${formatDate(thisEnd)}`,
        thisWeek: thisMetrics,
        lastWeek: lastMetrics,
        momentumScore,
        momentumTier,
        components: {
          habits: habitScore,
          tasks: taskScore,
          workouts: workoutScore,
          budget: budgetScore,
          skills: skillScore,
        },
        highlights,
        markdownSummary,
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [weekOffset]);

  useEffect(() => {
    if (open) {
      load();
    }
  }, [open, load]);

  return { loading, error, data, reload: load };
}
