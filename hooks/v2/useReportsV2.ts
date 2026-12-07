"use client";

// Copied & adapted for V2 from components/reports/UnifiedReportEngine.tsx & app/reports/nutrition/page.tsx.
// Fixes IMPLEMENTATION_MAP §6.5 #1: explicitly loads tasks & action_tasks on TASKS and ALL tabs.

import { useCallback, useEffect, useState } from "react";
import { eachDayOfInterval, format, parseISO, subDays } from "date-fns";
import { supabase } from "@/lib/supabase";
import { dietService, DietLogEntry, DietTarget } from "@/lib/services/diet";
import type { HeatMapCell } from "@/components/v2/ui";

export type ReportDomain =
  | "all"
  | "finance"
  | "habits"
  | "workout"
  | "vehicles"
  | "pets"
  | "skills"
  | "tasks"
  | "nutrition";

export interface ReportsBundle {
  // Finance
  totalSpend: number;
  totalIncome: number;
  savingsRate: number;
  dailySpendBars: Array<{ label: string; value: number }>;
  topCategories: Array<{ label: string; value: number }>;
  // Habits
  habitSuccessPct: number;
  habitActiveCount: number;
  habitCells: HeatMapCell[];
  habitPerItem: Array<{ label: string; value: number }>;
  // Workout
  workoutSessions: number;
  workoutTotalSets: number;
  workoutVolume: number;
  workoutBars: Array<{ label: string; value: number }>;
  workoutPrs: Array<{ name: string; weight: number }>;
  // Tasks (§6.5 #1 fix)
  tasksTotal: number;
  tasksCompleted: number;
  tasksPending: number;
  tasksCompletedInRange: number;
  tasksBars: Array<{ label: string; value: number }>;
  // Vehicles
  vehicleSpend: number;
  vehicleLiters: number;
  vehicleAvgKmL: number;
  vehicleNames: Array<{ label: string; value: number }>;
  // Pets
  petCount: number;
  petLogCount: number;
  petSpend: number;
  petCategories: Array<{ label: string; value: number }>;
  // Skills
  skillSessions: number;
  skillMinutes: number;
  skillBreakdown: Array<{ label: string; value: number }>;
  // Nutrition
  nutritionAvgCal: number;
  nutritionAvgProtein: number;
  nutritionTarget: DietTarget | null;
  nutritionBars: Array<{ label: string; value: number }>;
}

export function useReportsV2(domain: ReportDomain, daysRange: number) {
  const [data, setData] = useState<ReportsBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const now = new Date();
      const startDate = format(subDays(now, daysRange - 1), "yyyy-MM-dd");
      const endDate = format(now, "yyyy-MM-dd");
      const intervalDays = eachDayOfInterval({
        start: parseISO(startDate),
        end: parseISO(endDate),
      });

      const needAll = domain === "all";
      const needFin = needAll || domain === "finance";
      const needHab = needAll || domain === "habits";
      const needWkt = needAll || domain === "workout";
      const needTsk = needAll || domain === "tasks";
      const needVeh = needAll || domain === "vehicles";
      const needPet = needAll || domain === "pets";
      const needSkl = needAll || domain === "skills";
      const needNut = needAll || domain === "nutrition";

      const [
        expRes,
        habCfgRes,
        habDataRes,
        wktRes,
        tskRes,
        actTskRes,
        vehCfgRes,
        vehFuelRes,
        vehSrvRes,
        petProfRes,
        petLogsRes,
        sklItemsRes,
        sklLogsRes,
        nutLogs,
        nutTarget,
      ] = await Promise.all([
        needFin
          ? supabase
              .from("history_expenses")
              .select("date, amount, type, category")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needHab
          ? supabase
              .from("habit_config")
              .select("habit_name, is_paused, is_archived, is_deleted")
          : Promise.resolve({ data: [] as any[] }),
        needHab
          ? supabase
              .from("habit_data")
              .select("date, habit, status, value")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needWkt
          ? supabase
              .from("workout_log")
              .select("date, workout_name, weight, reps")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needTsk
          ? supabase.from("tasks").select("id, status, completed_at")
          : Promise.resolve({ data: [] as any[] }),
        needTsk
          ? supabase.from("action_tasks").select("id, completed, completed_at")
          : Promise.resolve({ data: [] as any[] }),
        needVeh
          ? supabase.from("vehicle_config").select("id, vehicle_name")
          : Promise.resolve({ data: [] as any[] }),
        needVeh
          ? supabase
              .from("vehicle_fuel_logs")
              .select("vehicle_id, date, liters, amount, mileage, full_tank_mileage")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needVeh
          ? supabase
              .from("vehicle_service_logs")
              .select("vehicle_id, date, amount")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needPet
          ? supabase.from("pet_profile").select("id, name")
          : Promise.resolve({ data: [] as any[] }),
        needPet
          ? supabase
              .from("pet_logs")
              .select("pet_id, category, cost, date")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needSkl
          ? supabase.from("skill_items").select("id, name")
          : Promise.resolve({ data: [] as any[] }),
        needSkl
          ? supabase
              .from("skill_logs")
              .select("skill_id, date, duration_minutes")
              .gte("date", startDate)
              .lte("date", endDate)
          : Promise.resolve({ data: [] as any[] }),
        needNut
          ? dietService.getLogsForDateRange(startDate, endDate)
          : Promise.resolve([] as DietLogEntry[]),
        needNut ? dietService.getTarget() : Promise.resolve(null),
      ]);

      // Finance compute
      const exps = (expRes.data || []) as any[];
      let totalSpend = 0;
      let totalIncome = 0;
      const spendByDay = new Map<string, number>();
      const catSpend = new Map<string, number>();
      exps.forEach((e) => {
        const amt = Number(e.amount) || 0;
        if (e.type === "Expense") {
          totalSpend += amt;
          spendByDay.set(e.date, (spendByDay.get(e.date) || 0) + amt);
          const cat = e.category || "Other";
          catSpend.set(cat, (catSpend.get(cat) || 0) + amt);
        } else if (e.type === "Income") {
          totalIncome += amt;
        }
      });
      const savingsRate =
        totalIncome > 0
          ? Math.round(((totalIncome - totalSpend) / totalIncome) * 100)
          : 0;
      const dailySpendBars = intervalDays.slice(-14).map((d) => {
        const key = format(d, "yyyy-MM-dd");
        return { label: format(d, "d MMM"), value: Math.round(spendByDay.get(key) || 0) };
      });
      const topCategories = Array.from(catSpend.entries())
        .sort(([, a], [, b]) => b - a)
        .slice(0, 7)
        .map(([label, value]) => ({ label, value: Math.round(value) }));

      // Habits compute
      const activeCfgs = ((habCfgRes.data || []) as any[]).filter(
        (c) => !c.is_paused && !c.is_archived && !c.is_deleted
      );
      const hLogs = (habDataRes.data || []) as any[];
      const hByDay = new Map<string, { ok: number; total: number; joker: boolean }>();
      const hByName = new Map<string, { ok: number; total: number }>();
      let okLogs = 0;
      hLogs.forEach((l) => {
        const isOk = l.status === "Success" || l.status === "Joker";
        if (isOk) okLogs++;
        const dayEntry = hByDay.get(l.date) || { ok: 0, total: 0, joker: false };
        dayEntry.total++;
        if (isOk) dayEntry.ok++;
        if (l.status === "Joker") dayEntry.joker = true;
        hByDay.set(l.date, dayEntry);

        const nameEntry = hByName.get(l.habit) || { ok: 0, total: 0 };
        nameEntry.total++;
        if (isOk) nameEntry.ok++;
        hByName.set(l.habit, nameEntry);
      });
      const habitSuccessPct =
        hLogs.length > 0 ? Math.round((okLogs / hLogs.length) * 100) : 0;
      const habitCells: HeatMapCell[] = intervalDays.map((d) => {
        const key = format(d, "yyyy-MM-dd");
        const entry = hByDay.get(key);
        if (!entry || entry.total === 0) return { date: key, level: 0 };
        const ratio = entry.ok / entry.total;
        const level: 0 | 1 | 2 | 3 | 4 =
          ratio >= 0.85 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : ratio > 0 ? 1 : 0;
        return { date: key, level, joker: entry.joker, title: `${key}: ${entry.ok}/${entry.total}` };
      });
      const habitPerItem = Array.from(hByName.entries())
        .map(([label, st]) => ({
          label,
          value: st.total > 0 ? Math.round((st.ok / st.total) * 100) : 0,
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);

      // Workout compute
      const wLogs = (wktRes.data || []) as any[];
      const wDates = new Set<string>();
      const wByDay = new Map<string, number>();
      const prMap = new Map<string, number>();
      let workoutVolume = 0;
      wLogs.forEach((w) => {
        wDates.add(w.date);
        const vol =
          (parseFloat(String(w.weight).replace(",", ".")) || 0) *
          (parseInt(String(w.reps)) || 0);
        workoutVolume += vol;
        wByDay.set(w.date, (wByDay.get(w.date) || 0) + vol);
        const wt = parseFloat(String(w.weight).replace(",", ".")) || 0;
        if (wt > (prMap.get(w.workout_name) || 0)) prMap.set(w.workout_name, wt);
      });
      const workoutBars = intervalDays.slice(-14).map((d) => {
        const key = format(d, "yyyy-MM-dd");
        return { label: format(d, "d MMM"), value: Math.round(wByDay.get(key) || 0) };
      });
      const workoutPrs = Array.from(prMap.entries())
        .map(([name, weight]) => ({ name, weight }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 8);

      // Tasks compute (§6.5 #1 fix)
      const pTasks = (tskRes.data || []) as any[];
      const wTasks = (actTskRes.data || []) as any[];
      const allCombinedTasks = [
        ...pTasks.map((t) => ({
          done: t.status === "Completed",
          completedAt: t.completed_at as string | null,
        })),
        ...wTasks.map((t) => ({
          done: Boolean(t.completed),
          completedAt: t.completed_at as string | null,
        })),
      ];
      const tasksCompleted = allCombinedTasks.filter((t) => t.done).length;
      const tasksPending = allCombinedTasks.length - tasksCompleted;
      const tasksByDay = new Map<string, number>();
      let tasksCompletedInRange = 0;
      allCombinedTasks.forEach((t) => {
        if (!t.done || !t.completedAt) return;
        const dKey = t.completedAt.slice(0, 10);
        if (dKey >= startDate && dKey <= endDate) {
          tasksCompletedInRange++;
          tasksByDay.set(dKey, (tasksByDay.get(dKey) || 0) + 1);
        }
      });
      const tasksBars = intervalDays.slice(-14).map((d) => {
        const key = format(d, "yyyy-MM-dd");
        return { label: format(d, "d MMM"), value: tasksByDay.get(key) || 0 };
      });

      // Vehicles compute
      const vehNamesMap = new Map(
        ((vehCfgRes.data || []) as any[]).map((v) => [v.id, v.vehicle_name])
      );
      const fLogs = (vehFuelRes.data || []) as any[];
      const sLogs = (vehSrvRes.data || []) as any[];
      const vehSpendMap = new Map<string, number>();
      let vehicleLiters = 0;
      const effList: number[] = [];
      let vehicleSpend = 0;
      fLogs.forEach((f) => {
        const amt = Number(f.amount) || 0;
        vehicleSpend += amt;
        vehicleLiters += Number(f.liters) || 0;
        const eff = Number(f.full_tank_mileage || f.mileage) || 0;
        if (eff > 0) effList.push(eff);
        const vName = vehNamesMap.get(f.vehicle_id) || "Vehicle";
        vehSpendMap.set(vName, (vehSpendMap.get(vName) || 0) + amt);
      });
      sLogs.forEach((s) => {
        const amt = Number(s.amount) || 0;
        vehicleSpend += amt;
        const vName = vehNamesMap.get(s.vehicle_id) || "Vehicle";
        vehSpendMap.set(vName, (vehSpendMap.get(vName) || 0) + amt);
      });
      const vehicleAvgKmL =
        effList.length > 0
          ? Number(
              (effList.reduce((a, b) => a + b, 0) / effList.length).toFixed(1)
            )
          : 0;
      const vehicleNames = Array.from(vehSpendMap.entries()).map(([label, value]) => ({
        label,
        value: Math.round(value),
      }));

      // Pets compute
      const pLogs = (petLogsRes.data || []) as any[];
      const petCatMap = new Map<string, number>();
      let petSpend = 0;
      pLogs.forEach((p) => {
        petSpend += Number(p.cost) || 0;
        const c = p.category || "Other";
        petCatMap.set(c, (petCatMap.get(c) || 0) + 1);
      });
      const petCategories = Array.from(petCatMap.entries()).map(([label, value]) => ({
        label,
        value,
      }));

      // Skills compute
      const sklMap = new Map(
        ((sklItemsRes.data || []) as any[]).map((s) => [s.id, s.name])
      );
      const sklLogs = (sklLogsRes.data || []) as any[];
      const sklMinMap = new Map<string, number>();
      let skillMinutes = 0;
      sklLogs.forEach((l) => {
        const m = Number(l.duration_minutes) || 0;
        skillMinutes += m;
        const nm = sklMap.get(l.skill_id) || "Skill";
        sklMinMap.set(nm, (sklMinMap.get(nm) || 0) + m);
      });
      const skillBreakdown = Array.from(sklMinMap.entries()).map(([label, value]) => ({
        label,
        value,
      }));

      // Nutrition compute
      const nutByDay = new Map<string, { cal: number; prot: number }>();
      (nutLogs || []).forEach((l) => {
        const q = l.quantity || 1;
        const prev = nutByDay.get(l.date) || { cal: 0, prot: 0 };
        prev.cal += (l.calories || 0) * q;
        prev.prot += (l.protein || 0) * q;
        nutByDay.set(l.date, prev);
      });
      const nutDayCount = Math.max(1, nutByDay.size);
      const nutCalSum = Array.from(nutByDay.values()).reduce((s, d) => s + d.cal, 0);
      const nutProtSum = Array.from(nutByDay.values()).reduce((s, d) => s + d.prot, 0);
      const nutritionBars = intervalDays.slice(-14).map((d) => {
        const key = format(d, "yyyy-MM-dd");
        return { label: format(d, "d MMM"), value: Math.round(nutByDay.get(key)?.cal || 0) };
      });

      setData({
        totalSpend: Math.round(totalSpend),
        totalIncome: Math.round(totalIncome),
        savingsRate,
        dailySpendBars,
        topCategories,
        habitSuccessPct,
        habitActiveCount: activeCfgs.length,
        habitCells,
        habitPerItem,
        workoutSessions: wDates.size,
        workoutTotalSets: wLogs.length,
        workoutVolume: Math.round(workoutVolume),
        workoutBars,
        workoutPrs,
        tasksTotal: allCombinedTasks.length,
        tasksCompleted,
        tasksPending,
        tasksCompletedInRange,
        tasksBars,
        vehicleSpend: Math.round(vehicleSpend),
        vehicleLiters: Number(vehicleLiters.toFixed(1)),
        vehicleAvgKmL,
        vehicleNames,
        petCount: (petProfRes.data || []).length,
        petLogCount: pLogs.length,
        petSpend: Math.round(petSpend),
        petCategories,
        skillSessions: sklLogs.length,
        skillMinutes,
        skillBreakdown,
        nutritionAvgCal: nutByDay.size > 0 ? Math.round(nutCalSum / nutDayCount) : 0,
        nutritionAvgProtein: nutByDay.size > 0 ? Math.round(nutProtSum / nutDayCount) : 0,
        nutritionTarget: nutTarget || null,
        nutritionBars,
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [domain, daysRange]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
