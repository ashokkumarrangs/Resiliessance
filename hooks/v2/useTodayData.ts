"use client";

/**
 * Today dashboard (S1) data & mutation hook.
 * Copied/adapted from app/page.tsx and components/dashboard/MorningBriefingCard.tsx.
 * Reuses V1 services/hooks from IMPLEMENTATION_MAP §7.2 unchanged.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { differenceInDays, format, subDays } from "date-fns";
import { supabase } from "@/lib/supabase";
import { useHabits } from "@/hooks/use-habits";
import { isHabitActiveOnDate } from "@/lib/habit-scoring";
import { useVehicles } from "@/hooks/useVehicles";
import { usePets } from "@/hooks/usePets";
import { dietService } from "@/lib/services/diet";
import { calculateNextOccurrence, RecurrenceType } from "@/lib/task-recurrence";
import { todayISO, toISODate } from "@/lib/v2/format";

export interface TodayAgendaItem {
  id: string;
  title: string;
  source: "personal" | "work";
  projectName?: string;
  priority: "high" | "normal";
  completed: boolean;
  dueDate: string | null;
  recurrenceType?: RecurrenceType | string | null;
  recurrenceInterval?: number;
  recurrenceDays?: number[] | null;
  recurrenceAnchor?: string | null;
  raw?: Record<string, unknown>;
}

export interface TodayWorkProject {
  id: string;
  name: string;
  openCount: number;
}

export interface TodayWorkoutDay {
  dateStr: string;
  dayShort: string;
  sets: number;
  volume: number;
}

export interface TodayFocusSkill {
  id: string;
  name: string;
  target: number;
  sessions: number;
  streak: number;
}

export interface TodayPetSummary {
  id: string;
  name: string;
  species: string | null;
  breed: string | null;
  dob: string | null;
  lastActivity: string | null;
  lastGrooming: string | null;
  wellnessDue: Array<{ id: string; title: string; dueDate: string; daysUntil: number }>;
}

export interface TodayVehicleSummary {
  id: string;
  name: string;
  reg: string | null;
  odometer: number;
  lifetimeMileage: number | null;
  costPerKm: number | null;
  insuranceDays: number | null;
  insuranceExpiry: string | null;
  serviceDays: number | null;
  serviceDate: string | null;
}

export interface TodayDashboardData {
  liquidity: number;
  assetsTotal: number;
  receivablesTotal: number;
  liabilitiesTotal: number;
  netWorth: number;
  netSinceMonthStart: number;
  budgetPlanned: number;
  budgetActual: number;
  budgetSpentPct: number;
  monthElapsedPct: number;
  paceLabel: "Frugal & under pace" | "Moderately pacing" | "Burn over pace";
  paceTone: "ok" | "acc" | "err";
  habitsDone: number;
  habitsTotal: number;
  habitGroups: Array<{ name: string; done: number; total: number }>;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    targetCalories: number;
    targetProtein: number;
    targetCarbs: number;
    targetFat: number;
    targetFiber: number;
  };
  agenda: TodayAgendaItem[];
  workProjects: TodayWorkProject[];
  workout7Days: TodayWorkoutDay[];
  totalSets7d: number;
  totalVolume7d: number;
  focusSkill: TodayFocusSkill | null;
  pets: TodayPetSummary[];
  vehicles: TodayVehicleSummary[];
  hasAnyData: boolean;
}

const INCOME_CATEGORIES = new Set([
  "income",
  "salary",
  "business",
  "investments",
  "other income",
  "bonus",
  "dividend",
  "interest",
]);

export function useTodayData() {
  const { getActiveConfigs, getLogsForDate } = useHabits();
  const { getVehicles, getFuelLogs, getServiceLogs } = useVehicles();
  const { getProfiles, getActivityLogs } = usePets();

  const loadersRef = useRef({
    getActiveConfigs,
    getLogsForDate,
    getVehicles,
    getFuelLogs,
    getServiceLogs,
    getProfiles,
    getActivityLogs,
  });

  useEffect(() => {
    loadersRef.current = {
      getActiveConfigs,
      getLogsForDate,
      getVehicles,
      getFuelLogs,
      getServiceLogs,
      getProfiles,
      getActivityLogs,
    };
  }, [getActiveConfigs, getLogsForDate, getVehicles, getFuelLogs, getServiceLogs, getProfiles, getActivityLogs]);

  const hasLoadedRef = useRef(false);
  const loadSeqRef = useRef(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<TodayDashboardData | null>(null);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;

    const {
      getActiveConfigs: fetchHabitConfigs,
      getLogsForDate: fetchHabitLogsForDate,
      getVehicles: fetchVehicles,
      getFuelLogs: fetchFuelLogs,
      getServiceLogs: fetchServiceLogs,
      getProfiles: fetchPetProfiles,
      getActivityLogs: fetchPetActivityLogs,
    } = loadersRef.current;

    const today = todayISO();
    const now = new Date();
    const monthKey = today.slice(0, 7);
    const startOfMonth = `${monthKey}-01`;
    const sevenDaysAgo = format(subDays(now, 6), "yyyy-MM-dd");

    try {
      const [
        { data: liquidityData, error: liqErr },
        { data: assetsData },
        { data: receivablesData },
        { data: liabilitiesData },
        habitsData,
        habitConfigs,
        { data: workoutData },
        { data: tasksData },
        vehiclesData,
        { data: budgetPlansData },
        { data: historyExpensesData },
        { data: actionTasksData },
        { data: actionProjectsData },
        petProfilesData,
        petAllLogsData,
        { data: skillFocusRow },
      ] = await Promise.all([
        supabase.from("liquidity").select("balance"),
        supabase.from("assets").select("current_value"),
        supabase.from("receivables").select("remaining"),
        supabase.from("liabilities").select("remaining"),
        fetchHabitLogsForDate(today),
        fetchHabitConfigs(),
        supabase
          .from("workout_log")
          .select("date, workout_day, weight, reps")
          .gte("date", sevenDaysAgo),
        supabase.from("tasks").select("*"),
        fetchVehicles(),
        supabase
          .from("budget_plans")
          .select("category, subcategory, planned_amount")
          .in("month", [monthKey, `${monthKey}-01`]),
        supabase
          .from("history_expenses")
          .select("amount, type, category, subcategory, date")
          .gte("date", startOfMonth),
        supabase.from("action_tasks").select("*"),
        supabase.from("action_projects").select("id, name, sort_order"),
        fetchPetProfiles(),
        fetchPetActivityLogs(),
        supabase.from("skill_items").select("*").eq("status", "focus").maybeSingle(),
      ]);

      if (liqErr) throw liqErr;

      // Diet & nutrition
      let dietTarget = { calories: 2000, protein: 130, carbs: 220, fat: 65, fiber: 25 };
      let dietLogs: Array<{
        quantity: number;
        calories: number;
        protein: number;
        carbs: number;
        fat: number;
        fiber: number;
      }> = [];
      try {
        dietTarget = await dietService.getTarget();
        dietLogs = await dietService.getLogsForDate(today);
      } catch {
        // fallback gracefully
      }

      const dTotals = dietLogs.reduce(
        (acc, log) => {
          const mult = log.quantity || 1;
          acc.calories += Math.round((log.calories || 0) * mult);
          acc.protein += (log.protein || 0) * mult;
          acc.carbs += (log.carbs || 0) * mult;
          acc.fat += (log.fat || 0) * mult;
          acc.fiber += (log.fiber || 0) * mult;
          return acc;
        },
        { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
      );

      // Financials
      const liquidity = (liquidityData || []).reduce(
        (s, a) => s + (parseFloat(String(a.balance)) || 0),
        0
      );
      const assetsTotal = (assetsData || []).reduce(
        (s, a) => s + (parseFloat(String(a.current_value)) || 0),
        0
      );
      const receivablesTotal = (receivablesData || []).reduce(
        (s, l) => s + (parseFloat(String(l.remaining)) || 0),
        0
      );
      const liabilitiesTotal = (liabilitiesData || []).reduce(
        (s, l) => s + (parseFloat(String(l.remaining)) || 0),
        0
      );
      const netWorth = liquidity + assetsTotal + receivablesTotal - liabilitiesTotal;

      // Budget pace
      const budgetPlanned = (budgetPlansData || [])
        .filter((b) => !INCOME_CATEGORIES.has(String(b.category || "").toLowerCase()))
        .reduce((sum, b) => sum + (parseFloat(String(b.planned_amount)) || 0), 0);

      const budgetActual = (historyExpensesData || [])
        .filter(
          (e) =>
            e.type === "Expense" &&
            !INCOME_CATEGORIES.has(String(e.category || "").toLowerCase())
        )
        .reduce((sum, e) => sum + (parseFloat(String(e.amount)) || 0), 0);

      const incomeMonth = (historyExpensesData || [])
        .filter((e) => e.type === "Income")
        .reduce((sum, e) => sum + (parseFloat(String(e.amount)) || 0), 0);
      const netSinceMonthStart = Math.round(incomeMonth - budgetActual);

      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const monthElapsedPct = Math.round((now.getDate() / daysInMonth) * 100);
      const budgetSpentPct =
        budgetPlanned > 0 ? Math.round((budgetActual / budgetPlanned) * 100) : 0;

      let paceLabel: TodayDashboardData["paceLabel"] = "Frugal & under pace";
      let paceTone: TodayDashboardData["paceTone"] = "ok";
      if (budgetSpentPct > monthElapsedPct + 10) {
        paceLabel = "Burn over pace";
        paceTone = "err";
      } else if (budgetSpentPct > monthElapsedPct) {
        paceLabel = "Moderately pacing";
        paceTone = "acc";
      }

      // Habits scheduled today (excluding flexible quotas)
      const activeTodayConfigs = (habitConfigs || []).filter((c) => {
        if (c.frequency === "event") return true;
        const isActive = isHabitActiveOnDate(c as never, today);
        const isFlex =
          c.frequency_type === "flexible_weekly" || c.frequency_type === "flexible_monthly";
        return isActive && !isFlex;
      });

      const loggedNames = new Set((habitsData || []).map((h) => h.habit));
      const habitsDone = activeTodayConfigs.filter(
        (c) => loggedNames.has(c.habit_name) || c.unlogged_is_success
      ).length;
      const habitsTotal = activeTodayConfigs.length;

      const groupMap: Record<string, { done: number; total: number; order: number }> = {};
      for (const cfg of activeTodayConfigs) {
        const g = cfg.group_name || "Core";
        if (!groupMap[g]) {
          groupMap[g] = { done: 0, total: 0, order: cfg.group_display_order ?? 999 };
        }
        groupMap[g].total += 1;
        if (loggedNames.has(cfg.habit_name) || cfg.unlogged_is_success) {
          groupMap[g].done += 1;
        }
      }
      const habitGroups = Object.entries(groupMap)
        .map(([name, s]) => ({ name, done: s.done, total: s.total, order: s.order }))
        .sort((a, b) => a.order - b.order || b.total - a.total)
        .map(({ name, done, total }) => ({ name, done, total }));

      // Agenda (pending items prioritized, matching V1)
      const agenda: TodayAgendaItem[] = [];
      for (const t of tasksData || []) {
        if (
          t.status !== "Completed" &&
          (t.is_today || t.is_high_priority || t.is_week)
        ) {
          agenda.push({
            id: t.id,
            title: t.task,
            source: "personal",
            priority: t.is_high_priority ? "high" : "normal",
            completed: false,
            dueDate: t.due_date || null,
            recurrenceType: t.recurrence_type,
            recurrenceInterval: t.recurrence_interval,
            recurrenceDays: t.recurrence_days,
            recurrenceAnchor: t.recurrence_anchor,
            raw: t,
          });
        }
      }

      const projNameMap = new Map(
        (actionProjectsData || []).map((p) => [p.id, p.name])
      );
      for (const w of actionTasksData || []) {
        if (!w.completed && (w.is_today || w.is_high_priority || (w.due_date && w.due_date <= today))) {
          agenda.push({
            id: w.id,
            title: w.text,
            source: "work",
            projectName: w.project_id ? projNameMap.get(w.project_id) || "SquareShift" : "Notes",
            priority: w.is_high_priority ? "high" : "normal",
            completed: false,
            dueDate: w.due_date || w.due || null,
            recurrenceType: w.recurrence_type,
            recurrenceInterval: w.recurrence_interval,
            recurrenceDays: w.recurrence_days,
            recurrenceAnchor: w.recurrence_anchor,
            raw: w,
          });
        }
      }

      agenda.sort((a, b) => {
        if (a.priority !== b.priority) return a.priority === "high" ? -1 : 1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
      });

      // Work projects
      const workProjects: TodayWorkProject[] = (actionProjectsData || [])
        .map((p) => ({
          id: p.id,
          name: p.name,
          openCount: (actionTasksData || []).filter(
            (t) => t.project_id === p.id && !t.completed
          ).length,
        }))
        .sort((a, b) => b.openCount - a.openCount);

      // Workout 7 days
      const wData = workoutData || [];
      const workout7Days: TodayWorkoutDay[] = [];
      let totalSets7d = 0;
      let totalVolume7d = 0;
      for (let i = 6; i >= 0; i--) {
        const dObj = subDays(now, i);
        const dStr = format(dObj, "yyyy-MM-dd");
        const dayRows = wData.filter((w) => w.date === dStr);
        const sets = dayRows.length;
        const volume = Math.round(
          dayRows.reduce(
            (sum, w) =>
              sum + (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps), 10) || 0),
            0
          )
        );
        totalSets7d += sets;
        totalVolume7d += volume;
        workout7Days.push({
          dateStr: dStr,
          dayShort: format(dObj, "EEE"),
          sets,
          volume,
        });
      }

      // Focus skill
      let focusSkill: TodayFocusSkill | null = null;
      if (skillFocusRow) {
        const monthEnd = format(
          new Date(now.getFullYear(), now.getMonth() + 1, 0),
          "yyyy-MM-dd"
        );
        const [{ data: sfLogs }, { data: allLogs }] = await Promise.all([
          supabase
            .from("skill_logs")
            .select("id")
            .eq("skill_id", skillFocusRow.id)
            .gte("date", startOfMonth)
            .lte("date", monthEnd),
          supabase
            .from("skill_logs")
            .select("date")
            .eq("skill_id", skillFocusRow.id)
            .order("date", { ascending: false }),
        ]);

        const logDates = new Set((allLogs || []).map((l) => l.date));
        let streak = 0;
        let checkDate = logDates.has(today) ? now : subDays(now, 1);
        while (logDates.has(format(checkDate, "yyyy-MM-dd"))) {
          streak += 1;
          checkDate = subDays(checkDate, 1);
        }

        focusSkill = {
          id: skillFocusRow.id,
          name: skillFocusRow.name,
          target: skillFocusRow.target_sessions_per_month || 20,
          sessions: (sfLogs || []).length,
          streak,
        };
      }

      // Pets
      const pets: TodayPetSummary[] = (petProfilesData || []).map((p) => {
        const logs = (petAllLogsData || []).filter((l) => l.pet_id === p.id);
        const lastAct = logs.find((l) => l.category === "Activities");
        const lastGroom = logs.find((l) => l.category === "Grooming");
        const wellnessDue = logs
          .filter((l) => l.category === "Wellness" && l.next_due_date)
          .map((l) => ({
            id: l.id,
            title: l.log_type,
            dueDate: l.next_due_date as string,
            daysUntil: differenceInDays(new Date(l.next_due_date as string), now),
          }))
          .filter((w) => w.daysUntil <= 30)
          .sort((a, b) => a.daysUntil - b.daysUntil);

        return {
          id: p.id,
          name: p.name,
          species: p.species || null,
          breed: p.breed || null,
          dob: p.dob || null,
          lastActivity: lastAct ? `${lastAct.log_type} (${lastAct.date})` : null,
          lastGrooming: lastGroom ? `${lastGroom.log_type} (${lastGroom.date})` : null,
          wellnessDue,
        };
      });

      // Vehicles
      const vehicles: TodayVehicleSummary[] = [];
      if (vehiclesData && vehiclesData.length > 0) {
        const ids = vehiclesData.map((v) => v.id);
        const [allFuel, allSvc] = await Promise.all([
          fetchFuelLogs(ids),
          fetchServiceLogs(ids),
        ]);
        for (const v of vehiclesData) {
          const fl = (allFuel || []).filter((l) => l.vehicle_id === v.id);
          const sl = (allSvc || []).filter((l) => l.vehicle_id === v.id);
          const totalLiters = fl.reduce((s, r) => s + (r.liters || 0), 0);
          const maxOdo = Math.max(...fl.map((l) => l.odometer || 0), v.initial_odometer || 0);
          const dist = maxOdo - (v.initial_odometer || 0);
          const lifetimeMileage =
            dist > 0 && totalLiters > 0 ? Number((dist / totalLiters).toFixed(1)) : null;
          const totalFuel = fl.reduce((s, r) => s + (r.amount || 0), 0);
          const totalSvc = sl.reduce((s, r) => s + (r.amount || 0), 0);
          const costPerKm =
            dist > 0 ? Number(((totalFuel + totalSvc) / dist).toFixed(2)) : null;
          const insuranceDays = v.insurance_expiry
            ? differenceInDays(new Date(v.insurance_expiry), now)
            : null;
          const serviceDays = v.next_service_date
            ? differenceInDays(new Date(v.next_service_date), now)
            : null;

          const vRec = v as unknown as Record<string, string | null>;
          vehicles.push({
            id: v.id,
            name: v.vehicle_name,
            reg: vRec.license_plate || vRec.registration_number || null,
            odometer: maxOdo,
            lifetimeMileage,
            costPerKm,
            insuranceDays,
            insuranceExpiry: v.insurance_expiry || null,
            serviceDays,
            serviceDate: v.next_service_date || null,
          });
        }
      }

      const hasAnyData =
        (liquidityData || []).length > 0 ||
        habitsTotal > 0 ||
        agenda.length > 0 ||
        dietLogs.length > 0 ||
        totalSets7d > 0 ||
        vehicles.length > 0 ||
        pets.length > 0;

      if (seq !== loadSeqRef.current) return;

      hasLoadedRef.current = true;
      setError(false);
      setData({
        liquidity,
        assetsTotal,
        receivablesTotal,
        liabilitiesTotal,
        netWorth,
        netSinceMonthStart,
        budgetPlanned,
        budgetActual,
        budgetSpentPct,
        monthElapsedPct,
        paceLabel,
        paceTone,
        habitsDone,
        habitsTotal,
        habitGroups,
        nutrition: {
          calories: dTotals.calories,
          protein: Math.round(dTotals.protein),
          carbs: Math.round(dTotals.carbs),
          fat: Math.round(dTotals.fat),
          fiber: Math.round(dTotals.fiber),
          targetCalories: dietTarget.calories,
          targetProtein: dietTarget.protein,
          targetCarbs: dietTarget.carbs,
          targetFat: dietTarget.fat,
          targetFiber: dietTarget.fiber,
        },
        agenda,
        workProjects,
        workout7Days,
        totalSets7d,
        totalVolume7d,
        focusSkill,
        pets,
        vehicles,
        hasAnyData,
      });
    } catch {
      if (seq !== loadSeqRef.current) return;
      if (!hasLoadedRef.current) {
        setError(true);
      }
    } finally {
      if (seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  const reload = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setError(false);
    await load();
  }, [load]);

  useEffect(() => {
    void load();
    const onRefresh = () => {
      void load();
    };
    window.addEventListener("app-refresh", onRefresh);
    window.addEventListener("v2-data-changed", onRefresh);
    return () => {
      window.removeEventListener("app-refresh", onRefresh);
      window.removeEventListener("v2-data-changed", onRefresh);
    };
  }, [load]);

  const completeAgendaItem = useCallback(
    async (item: TodayAgendaItem, completedAtISO: string): Promise<{
      nextDueISO: string | null;
      undo: () => Promise<void>;
    }> => {
      const table = item.source === "personal" ? "tasks" : "action_tasks";
      const prevRecurrence = item.recurrenceType || "none";
      const prevRow = item.raw || {};

      // Mark completed & strip recurrence on the completed row
      const updatePayload =
        item.source === "personal"
          ? {
              status: "Completed",
              completed_at: completedAtISO,
              recurrence_type: "none",
            }
          : {
              completed: true,
              completed_at: completedAtISO,
              recurrence_type: "none",
            };

      const { error: updErr } = await supabase
        .from(table)
        .update(updatePayload)
        .eq("id", item.id);
      if (updErr) throw updErr;

      let createdNextId: string | null = null;
      const clonedSubtaskIds: string[] = [];
      let nextDueISO: string | null = null;

      if (prevRecurrence && prevRecurrence !== "none") {
        const nextDate = calculateNextOccurrence(item.dueDate, {
          recurrenceType: prevRecurrence as RecurrenceType,
          recurrenceInterval: item.recurrenceInterval,
          recurrenceDays: item.recurrenceDays,
          recurrenceAnchor: item.recurrenceAnchor,
        });

        if (nextDate) {
          nextDueISO = toISODate(nextDate);
          const today = todayISO();
          const isDueToday = nextDueISO <= today;

          if (item.source === "personal") {
            const { data: inserted } = await supabase
              .from("tasks")
              .insert({
                task: item.title,
                status: "Pending",
                parent_id: (prevRow.parent_id as string | null) ?? null,
                is_inbox: Boolean(prevRow.is_inbox),
                is_today: isDueToday,
                is_week: true,
                is_high_priority: Boolean(prevRow.is_high_priority),
                notes: (prevRow.notes as string | null) ?? null,
                sort_order: Number(prevRow.sort_order || 0),
                due_date: nextDueISO,
                recurrence_type: prevRecurrence,
                recurrence_interval: item.recurrenceInterval || 1,
                recurrence_days: item.recurrenceDays || null,
                recurrence_anchor: item.recurrenceAnchor || null,
              })
              .select("id")
              .single();

            if (inserted?.id) {
              createdNextId = inserted.id;
              // Clone direct child subtasks for personal recurring tasks
              const { data: children } = await supabase
                .from("tasks")
                .select("*")
                .eq("parent_id", item.id);
              for (const child of children || []) {
                const { data: cloned } = await supabase
                  .from("tasks")
                  .insert({
                    task: child.task,
                    status: "Pending",
                    parent_id: inserted.id,
                    is_inbox: false,
                    is_today: isDueToday,
                    is_week: true,
                    is_high_priority: child.is_high_priority,
                    notes: child.notes,
                    sort_order: child.sort_order,
                    due_date: nextDueISO,
                  })
                  .select("id")
                  .single();
                if (cloned?.id) clonedSubtaskIds.push(cloned.id);
              }
            }
          } else {
            const { data: inserted } = await supabase
              .from("action_tasks")
              .insert({
                text: item.title,
                project_id: (prevRow.project_id as string | null) ?? null,
                completed: false,
                sort_order: Number(prevRow.sort_order || 0),
                is_today: isDueToday,
                is_high_priority: Boolean(prevRow.is_high_priority),
                due_date: nextDueISO,
                recurrence_type: prevRecurrence,
                recurrence_interval: item.recurrenceInterval || 1,
                recurrence_days: item.recurrenceDays || null,
                recurrence_anchor: item.recurrenceAnchor || null,
              })
              .select("id")
              .single();
            if (inserted?.id) createdNextId = inserted.id;
          }
        }
      }

      window.dispatchEvent(new CustomEvent("v2-data-changed"));

      const undo = async () => {
        if (clonedSubtaskIds.length > 0) {
          await supabase.from("tasks").delete().in("id", clonedSubtaskIds);
        }
        if (createdNextId) {
          await supabase.from(table).delete().eq("id", createdNextId);
        }
        const revertPayload =
          item.source === "personal"
            ? {
                status: "Pending",
                completed_at: null,
                recurrence_type: prevRecurrence,
              }
            : {
                completed: false,
                completed_at: null,
                recurrence_type: prevRecurrence,
              };
        await supabase.from(table).update(revertPayload).eq("id", item.id);
        window.dispatchEvent(new CustomEvent("v2-data-changed"));
      };

      return { nextDueISO, undo };
    },
    []
  );

  return { loading, error, data, reload, completeAgendaItem };
}
