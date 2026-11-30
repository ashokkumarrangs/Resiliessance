"use client";

import { PageWrapper } from "@/components/PageWrapper";
import { REPORT_TABS } from "@/lib/navigation";
import React, { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { format, subDays } from "date-fns";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Sparkles, BrainCircuit, RefreshCw, Layers, ArrowRight, CheckCircle2, ChevronRight, Zap } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
type DataPoint = { x: number; y: number; date: string; dow: number };

interface HabitOption {
  id: string;
  name: string;
  group?: string;
  unit?: string;
}

interface CorrelationPair {
  id: string;
  group: string;
  xKey: string;
  yKey: string;
  xLabel: string;
  yLabel: string;
}

const BASE_METRICS = [
  { key: "workout_volume", label: "Workout Volume (kg·reps)", group: "Fitness" },
  { key: "daily_expense", label: "Daily Spend (₹)", group: "Finance" },
  { key: "tasks_done", label: "Tasks Completed", group: "Productivity" },
];

const DOW_COLORS: Record<number, string> = {
  0: "#ef4444",
  1: "#6366f1",
  2: "#8b5cf6",
  3: "#10b981",
  4: "#f59e0b",
  5: "#0ea5e9",
  6: "#f43f5e",
};
const DOW_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ─── Pearson r ────────────────────────────────────────────────────────────────
function pearson(pts: DataPoint[]): number | null {
  if (pts.length < 4) return null;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  const num = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const dx = Math.sqrt(pts.reduce((s, p) => s + (p.x - mx) ** 2, 0));
  const dy = Math.sqrt(pts.reduce((s, p) => s + (p.y - my) ** 2, 0));
  if (dx === 0 || dy === 0) return null;
  return num / (dx * dy);
}

function rBadge(r: number | null) {
  if (r === null) return { label: "Insufficient data", cls: "bg-muted text-muted-foreground border-border" };
  const abs = Math.abs(r);
  const dir = r > 0 ? "positive" : "negative";
  if (abs >= 0.6) return { label: `Strong ${dir} (r = ${r.toFixed(2)})`, cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" };
  if (abs >= 0.3) return { label: `Moderate ${dir} (r = ${r.toFixed(2)})`, cls: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" };
  return { label: `Weak correlation (r = ${r.toFixed(2)})`, cls: "bg-muted text-muted-foreground border-border" };
}

function rollingAvg(pts: DataPoint[], key: "x" | "y", window = 7): { date: string; avg: number }[] {
  const sorted = [...pts].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((p, i) => {
    const slice = sorted.slice(Math.max(0, i - window + 1), i + 1);
    const avg = slice.reduce((s, pt) => s + pt[key], 0) / slice.length;
    return { date: p.date, avg: Math.round(avg * 100) / 100 };
  });
}

export default function CorrelationsPage() {
  const [days, setDays] = useState<30 | 60 | 90>(60);
  const [showDow, setShowDow] = useState(false);
  const [activeGroup, setActiveGroup] = useState("All");

  // Dynamic Habits & Custom Pair State
  const [habitsList, setHabitsList] = useState<HabitOption[]>([]);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customXKey, setCustomXKey] = useState<string>("");
  const [customYKey, setCustomYKey] = useState<string>("workout_volume");

  // AI Insights State
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isScanningAll, setIsScanningAll] = useState(false);
  const [scanResult, setScanResult] = useState<string | null>(null);

  // Raw Database Data
  const [rawData, setRawData] = useState<{
    habits: Record<string, any>[];
    workouts: Record<string, any>[];
    expenses: Record<string, any>[];
    tasks: Record<string, any>[];
  }>({ habits: [], workouts: [], expenses: [], tasks: [] });
  const [loading, setLoading] = useState(false);

  // 1. Fetch dynamic habit configs & raw data
  useEffect(() => {
    async function load() {
      setLoading(true);
      const minDate = format(subDays(new Date(), days), "yyyy-MM-dd");

      const [
        { data: habitConfigs },
        { data: habits },
        { data: workouts },
        { data: expenses },
        { data: tasks },
        { data: actionTasks },
      ] = await Promise.all([
        supabase
          .from("habit_config")
          .select("id, habit_name, group_name, unit")
          .eq("is_paused", false)
          .eq("is_archived", false)
          .eq("is_deleted", false)
          .order("habit_name"),
        supabase.from("habit_data").select("date, habit, value, status").gte("date", minDate),
        supabase.from("workout_log").select("date, weight, reps").gte("date", minDate),
        supabase.from("history_expenses").select("date, amount").eq("type", "Expense").gte("date", minDate),
        supabase.from("tasks").select("completed_at").eq("status", "Completed").gte("completed_at", minDate + "T00:00:00"),
        supabase.from("action_tasks").select("completed_at").eq("completed", true).gte("completed_at", minDate + "T00:00:00"),
      ]);

      const formattedHabits: HabitOption[] = (habitConfigs || []).map((h) => ({
        id: h.id,
        name: h.habit_name,
        group: h.group_name || "Habits",
        unit: h.unit,
      }));

      setHabitsList(formattedHabits);
      if (formattedHabits.length > 0 && !customXKey) {
        setCustomXKey(`habit_${formattedHabits[0].name}`);
      }

      const combinedTasks = [...(tasks || []), ...(actionTasks || [])];
      setRawData({
        habits: habits || [],
        workouts: workouts || [],
        expenses: expenses || [],
        tasks: combinedTasks,
      });
      setLoading(false);
    }
    load();
  }, [days]);

  // 2. Build Curated Pairs incorporating actual habits
  const curatedPairs = useMemo<CorrelationPair[]>(() => {
    const list: CorrelationPair[] = [];

    // Helper to check if a habit exists
    const hasHabit = (name: string) => habitsList.some((h) => h.name.toLowerCase() === name.toLowerCase());

    // Dynamic additions based on what the user tracks:
    habitsList.forEach((h) => {
      list.push({
        id: `habit_${h.name}_wktVol`,
        group: "Habits → Performance",
        xKey: `habit_${h.name}`,
        yKey: "workout_volume",
        xLabel: h.name + (h.unit ? ` (${h.unit})` : ""),
        yLabel: "Workout Volume (kg·reps)",
      });
      list.push({
        id: `habit_${h.name}_spend`,
        group: "Habits ↔ Finance",
        xKey: `habit_${h.name}`,
        yKey: "daily_expense",
        xLabel: h.name,
        yLabel: "Daily Spend (₹)",
      });
      list.push({
        id: `habit_${h.name}_tasks`,
        group: "Habits → Productivity",
        xKey: `habit_${h.name}`,
        yKey: "tasks_done",
        xLabel: h.name,
        yLabel: "Tasks Completed",
      });
    });

    // Base cross-domain pairs
    list.push(
      {
        id: "spend_wktVol",
        group: "Finance ↔ Fitness",
        xKey: "daily_expense",
        yKey: "workout_volume",
        xLabel: "Daily Spend (₹)",
        yLabel: "Workout Volume (kg·reps)",
      },
      {
        id: "spend_tasks",
        group: "Finance ↔ Productivity",
        xKey: "daily_expense",
        yKey: "tasks_done",
        xLabel: "Daily Spend (₹)",
        yLabel: "Tasks Completed",
      }
    );

    return list;
  }, [habitsList]);

  const [activePairId, setActivePairId] = useState<string>("spend_wktVol");

  // Keep activePairId valid when pairs change
  useEffect(() => {
    if (curatedPairs.length > 0 && !curatedPairs.find((p) => p.id === activePairId)) {
      setActivePairId(curatedPairs[0].id);
    }
  }, [curatedPairs, activePairId]);

  // Determine current active pair (Curated or Custom)
  const currentPair = useMemo<CorrelationPair>(() => {
    if (isCustomMode) {
      const getLabel = (key: string) => {
        if (key.startsWith("habit_")) {
          const hName = key.replace("habit_", "");
          const hObj = habitsList.find((h) => h.name === hName);
          return hName + (hObj?.unit ? ` (${hObj.unit})` : "");
        }
        const b = BASE_METRICS.find((m) => m.key === key);
        return b ? b.label : key;
      };

      return {
        id: "custom_pair",
        group: "Custom Dynamic Comparison",
        xKey: customXKey || "workout_volume",
        yKey: customYKey || "daily_expense",
        xLabel: getLabel(customXKey),
        yLabel: getLabel(customYKey),
      };
    }
    return curatedPairs.find((p) => p.id === activePairId) || curatedPairs[0] || {
      id: "fallback",
      group: "All",
      xKey: "daily_expense",
      yKey: "workout_volume",
      xLabel: "Daily Spend (₹)",
      yLabel: "Workout Volume",
    };
  }, [isCustomMode, customXKey, customYKey, activePairId, curatedPairs, habitsList]);

  // 3. Extract time-series DataPoints
  const dataPoints = useMemo<DataPoint[]>(() => {
    const dateList = Array.from({ length: days }, (_, i) => format(subDays(new Date(), i), "yyyy-MM-dd"));

    const getHabitValue = (date: string, habitName: string): number | null => {
      const row = rawData.habits.find(
        (h) => h.date === date && h.habit?.toLowerCase() === habitName.toLowerCase()
      );
      if (!row) return null;
      if (row.value === undefined || row.value === null || row.value === "") {
        if (row.status === "Success" || row.status === "completed") return 1;
        return null;
      }
      const parsed = parseFloat(row.value);
      if (!isNaN(parsed)) return parsed;
      if (row.value === "true" || row.value === "yes" || row.status === "Success") return 1;
      if (row.value === "false" || row.value === "no" || row.status === "Failure") return 0;
      return null;
    };

    const getWorkoutVol = (date: string): number =>
      rawData.workouts
        .filter((w) => w.date === date)
        .reduce((s: number, w) => s + (parseFloat(w.weight) || 0) * (parseInt(w.reps) || 0), 0);

    const getDailyExpense = (date: string): number =>
      rawData.expenses
        .filter((e) => e.date === date)
        .reduce((s: number, e) => s + (parseFloat(e.amount) || 0), 0);

    const getTasksDone = (date: string): number =>
      rawData.tasks.filter((t) => t.completed_at?.startsWith(date)).length;

    const getValue = (key: string, date: string): number | null => {
      if (key.startsWith("habit_")) {
        const hName = key.replace("habit_", "");
        return getHabitValue(date, hName);
      }
      if (key === "workout_volume") return getWorkoutVol(date);
      if (key === "daily_expense") return getDailyExpense(date);
      if (key === "tasks_done") return getTasksDone(date);
      return null;
    };

    const points: DataPoint[] = [];
    for (const date of dateList) {
      const xVal = getValue(currentPair.xKey, date);
      const yVal = getValue(currentPair.yKey, date);
      if (xVal !== null && yVal !== null) {
        const d = new Date(date + "T00:00:00");
        points.push({ x: xVal, y: yVal, date, dow: d.getDay() });
      }
    }
    return points;
  }, [currentPair, rawData, days]);

  const r = pearson(dataPoints);
  const badge = rBadge(r);
  const rollingY = rollingAvg(dataPoints, "y");

  const GROUPS = useMemo(() => Array.from(new Set(curatedPairs.map((p) => p.group))), [curatedPairs]);
  const filteredPairs = activeGroup === "All" ? curatedPairs : curatedPairs.filter((p) => p.group === activeGroup);

  // Clear AI analysis when changing pair
  useEffect(() => {
    setAiAnalysis(null);
  }, [currentPair.id, currentPair.xKey, currentPair.yKey]);

  // 4. Request AI Analysis for current pair
  const handleAnalyzeWithAI = async () => {
    if (isAnalyzing || dataPoints.length < 3) return;
    setIsAnalyzing(true);
    try {
      const res = await fetch("/api/ai/correlations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          xLabel: currentPair.xLabel,
          yLabel: currentPair.yLabel,
          r,
          dataPoints,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setAiAnalysis(data.analysis);
      } else {
        setAiAnalysis(`⚠️ Could not generate analysis: ${data.error || "Unknown error"}`);
      }
    } catch (e: any) {
      setAiAnalysis(`⚠️ Network error: ${e?.message || "Failed to reach AI service"}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // 5. Run Full Life Correlation Scan across candidate pairs
  const handleScanAll = async () => {
    if (isScanningAll) return;
    setIsScanningAll(true);
    setScanResult(null);

    try {
      // Build candidate list of non-zero correlations
      const candidates: Array<{ pairId: string; xLabel: string; yLabel: string; r: number; sampleSize: number }> = [];

      for (const p of curatedPairs.slice(0, 15)) {
        // compute r for this pair
        const pts: DataPoint[] = [];
        const dateList = Array.from({ length: days }, (_, i) => format(subDays(new Date(), i), "yyyy-MM-dd"));
        for (const date of dateList) {
          // simple inline lookup
          const xVal = p.xKey.startsWith("habit_")
            ? rawData.habits.find((h) => h.date === date && h.habit?.toLowerCase() === p.xKey.replace("habit_", "").toLowerCase())?.value
            : p.xKey === "daily_expense"
            ? rawData.expenses.filter((e) => e.date === date).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0)
            : null;
          const yVal = p.yKey === "workout_volume"
            ? rawData.workouts.filter((w) => w.date === date).reduce((s, w) => s + (parseFloat(w.weight) || 0) * (parseInt(w.reps) || 0), 0)
            : p.yKey === "daily_expense"
            ? rawData.expenses.filter((e) => e.date === date).reduce((s, e) => s + (parseFloat(e.amount) || 0), 0)
            : p.yKey === "tasks_done"
            ? rawData.tasks.filter((t) => t.completed_at?.startsWith(date)).length
            : null;

          if (xVal !== null && yVal !== null && !isNaN(Number(xVal)) && !isNaN(Number(yVal))) {
            pts.push({ x: Number(xVal), y: Number(yVal), date, dow: 0 });
          }
        }

        const calculatedR = pearson(pts);
        if (calculatedR !== null && pts.length >= 4) {
          candidates.push({
            pairId: p.id,
            xLabel: p.xLabel,
            yLabel: p.yLabel,
            r: calculatedR,
            sampleSize: pts.length,
          });
        }
      }

      const res = await fetch("/api/ai/correlations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "scan",
          scanCandidates: candidates.sort((a, b) => Math.abs(b.r) - Math.abs(a.r)),
        }),
      });

      const data = await res.json();
      if (data.ok) {
        setScanResult(data.analysis);
      } else {
        setScanResult("⚠️ Scan failed: " + (data.error || "Unknown error"));
      }
    } catch (e: any) {
      setScanResult("⚠️ Scan error: " + (e?.message || "Failed"));
    } finally {
      setIsScanningAll(false);
    }
  };

  const ScatterTooltip = ({ active, payload }: { active?: boolean; payload?: Record<string, any>[] }) => {
    if (active && payload?.length) {
      const d = payload[0]?.payload as DataPoint;
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-md text-xs font-bold">
          <div className="text-muted-foreground mb-1">
            {d.date} ({DOW_LABELS[d.dow]})
          </div>
          <div className="text-foreground">
            {currentPair.xLabel}: <b>{d.x}</b>
          </div>
          <div className="text-foreground">
            {currentPair.yLabel}: <b>{Math.round(d.y)}</b>
          </div>
        </div>
      );
    }
    return null;
  };

  const TrendTooltip = ({ active, payload, label }: { active?: boolean; payload?: Record<string, any>[]; label?: any }) => {
    if (active && payload?.length)
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-md text-xs font-bold">
          <div className="text-muted-foreground mb-1">{label}</div>
          <div className="text-foreground">
            7-day avg: <b>{payload[0]?.value}</b>
          </div>
        </div>
      );
    return null;
  };

  return (
    <PageWrapper
      title="Intelligence"
      sectionTabs={REPORT_TABS}
      headerActions={
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
            {loading ? "Loading…" : `${dataPoints.length} pts`}
          </span>
        </div>
      }
    >
      <div className="max-w-xl mx-auto space-y-4">
        {/* ── Mode Toggle: Presets vs Custom Dynamic Comparison ── */}
        <div className="bg-card border border-border rounded-2xl p-4 shadow-zenith space-y-4">
          <div className="flex items-center justify-between border-b border-border/50 pb-3">
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-foreground">Correlation Matrix</h2>
              <p className="text-[11px] text-muted-foreground">Compare any habit, workout, expense, or task</p>
            </div>
            <div className="flex items-center gap-1.5 bg-muted p-1 rounded-xl">
              <button
                onClick={() => setIsCustomMode(false)}
                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  !isCustomMode ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Curated
              </button>
              <button
                onClick={() => setIsCustomMode(true)}
                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                  isCustomMode ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Layers size={11} />
                Custom Pair
              </button>
            </div>
          </div>

          {/* Timeframe selector */}
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {([30, 60, 90] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDays(d)}
                  className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                    days === d ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border hover:border-primary/40"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowDow((v) => !v)}
              className={`text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border transition-all cursor-pointer ${
                showDow ? "bg-primary/10 text-primary border-primary" : "bg-muted text-muted-foreground border-border hover:border-primary/40"
              }`}
            >
              Day of Week
            </button>
          </div>

          {/* ── Custom Pair Builder (Supports all existing & future habits) ── */}
          {isCustomMode ? (
            <div className="p-3.5 rounded-xl bg-muted/40 border border-border/80 space-y-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Zap size={12} />
                Dynamic Variable Matcher
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Variable X */}
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                    Variable X (Cause / Input)
                  </label>
                  <select
                    value={customXKey}
                    onChange={(e) => setCustomXKey(e.target.value)}
                    className="w-full text-xs font-semibold bg-card border border-border rounded-xl px-3 py-2 outline-hidden focus:border-primary text-foreground cursor-pointer"
                  >
                    <optgroup label="Core Metrics">
                      {BASE_METRICS.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Your Habits (All Active & Future)">
                      {habitsList.map((h) => (
                        <option key={h.id} value={`habit_${h.name}`}>
                          {h.name} {h.unit ? `(${h.unit})` : ""}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {/* Variable Y */}
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">
                    Variable Y (Outcome / Effect)
                  </label>
                  <select
                    value={customYKey}
                    onChange={(e) => setCustomYKey(e.target.value)}
                    className="w-full text-xs font-semibold bg-card border border-border rounded-xl px-3 py-2 outline-hidden focus:border-primary text-foreground cursor-pointer"
                  >
                    <optgroup label="Core Metrics">
                      {BASE_METRICS.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Your Habits (All Active & Future)">
                      {habitsList.map((h) => (
                        <option key={h.id} value={`habit_${h.name}`}>
                          {h.name} {h.unit ? `(${h.unit})` : ""}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            /* ── Curated Preset Selector ── */
            <div className="space-y-3">
              <div>
                <div className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1.5">Category</div>
                <div className="flex flex-wrap gap-1.5">
                  {["All", ...GROUPS].map((g) => (
                    <button
                      key={g}
                      onClick={() => setActiveGroup(g)}
                      className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                        activeGroup === g ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[9px] font-black text-muted-foreground uppercase tracking-widest mb-1.5">Selected Pair</div>
                <div className="grid grid-cols-1 gap-1 max-h-40 overflow-y-auto no-scrollbar">
                  {filteredPairs.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setActivePairId(p.id)}
                      className={`text-left px-3 py-2 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-between ${
                        activePairId === p.id ? "bg-primary/10 text-primary border-primary shadow-xs" : "bg-muted/30 text-muted-foreground border-border hover:border-primary/40"
                      }`}
                    >
                      <span className="truncate pr-2">{p.xLabel} <span className="text-muted-foreground font-normal">→</span> {p.yLabel}</span>
                      <ChevronRight size={13} className={activePairId === p.id ? "text-primary" : "text-muted-foreground/50"} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── AI Life Intelligence Section (Directly Inside) ── */}
        <div className="bg-card border border-border rounded-2xl p-4 shadow-zenith overflow-hidden relative">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <BrainCircuit size={15} />
              </div>
              <div>
                <h3 className="text-xs font-black text-foreground">AI Life Intelligence Analysis</h3>
                <p className="text-[10px] text-muted-foreground">Deep behavioral explanation, sweet spots, and lag effects</p>
              </div>
            </div>

            <button
              onClick={handleAnalyzeWithAI}
              disabled={isAnalyzing || dataPoints.length < 3}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold transition-all cursor-pointer hover:opacity-90 active:scale-95 disabled:opacity-50 shadow-xs"
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw size={12} className="animate-spin" />
                  <span>Analyzing…</span>
                </>
              ) : (
                <>
                  <Sparkles size={12} />
                  <span>{aiAnalysis ? "Re-Analyze" : "Analyze with AI"}</span>
                </>
              )}
            </button>
          </div>

          {/* Analysis Content or Prompt */}
          {isAnalyzing ? (
            <div className="p-4 rounded-xl bg-muted/40 border border-border/80 flex items-center gap-3 animate-pulse">
              <div className="w-2 h-2 rounded-full bg-primary animate-ping" />
              <span className="text-xs text-muted-foreground font-medium">
                Gemini is correlating {currentPair.xLabel} with {currentPair.yLabel}...
              </span>
            </div>
          ) : aiAnalysis ? (
            <div className="p-4 rounded-xl bg-muted/30 border border-border/80 text-xs text-foreground leading-relaxed space-y-2.5">
              <div className="prose prose-sm dark:prose-invert max-w-none [&_h3]:text-xs [&_h3]:font-black [&_h3]:text-foreground [&_h3]:mt-2 [&_h3]:mb-1 [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:pl-4 [&_li]:mb-1">
                {aiAnalysis.split("\n").map((line, i) => {
                  const trimmed = line.trim();
                  if (!trimmed) return <div key={i} className="h-1" />;
                  if (trimmed.startsWith("### ") || trimmed.startsWith("**1.") || trimmed.startsWith("**2.") || trimmed.startsWith("**3.") || trimmed.startsWith("**4.")) {
                    return (
                      <h4 key={i} className="font-extrabold text-xs uppercase tracking-wider text-primary mt-2">
                        {trimmed.replace(/^[#*\d.]+\s*/, "").replace(/\*\*/g, "")}
                      </h4>
                    );
                  }
                  if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
                    return (
                      <li key={i} className="ml-3 list-disc text-foreground">
                        {trimmed.slice(2)}
                      </li>
                    );
                  }
                  return <p key={i} className="text-foreground">{trimmed}</p>;
                })}
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-muted/30 border border-border/60 flex items-center justify-between text-xs text-muted-foreground">
              <span>Click <b>Analyze with AI</b> to uncover why these two move together, detect sweet spots, and see hidden time lags.</span>
            </div>
          )}

          {/* Full Life Scan Button Strip */}
          <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground font-medium">Want a scan across all your tracked habits?</span>
            <button
              onClick={handleScanAll}
              disabled={isScanningAll}
              className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-foreground transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
            >
              {isScanningAll ? <RefreshCw size={10} className="animate-spin" /> : <Zap size={10} className="text-amber-500" />}
              <span>{isScanningAll ? "Scanning..." : "✨ Scan All Habits"}</span>
            </button>
          </div>

          {/* Full Scan Results Modal/Drawer */}
          {scanResult && (
            <div className="mt-3 p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-[11px] text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles size={12} /> Top Life Discoveries
                </span>
                <button
                  onClick={() => setScanResult(null)}
                  className="text-muted-foreground hover:text-foreground text-[10px] font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="text-foreground text-[11px] leading-relaxed whitespace-pre-wrap">
                {scanResult}
              </div>
            </div>
          )}
        </div>

        {/* ── Correlation Math Badge ── */}
        <div className={`rounded-xl px-4 py-3 border text-[11px] font-bold ${badge.cls} flex items-center justify-between`}>
          <div>
            <span className="font-black">{badge.label}</span>
            <span className="text-muted-foreground font-normal"> · {currentPair.xLabel} vs {currentPair.yLabel}</span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-background/60 border border-border/40">
            n = {dataPoints.length}
          </span>
        </div>

        {/* ── Scatter Chart ── */}
        <div className="bg-card border border-border rounded-2xl p-5 shadow-zenith">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xs font-black text-foreground">
                {currentPair.xLabel} vs {currentPair.yLabel}
              </h3>
              <p className="text-[10px] text-muted-foreground">Each dot represents 1 calendar day</p>
            </div>
            {showDow && (
              <div className="flex flex-wrap gap-1.5">
                {DOW_LABELS.map((l, i) => (
                  <div key={i} className="flex items-center gap-1 text-[9px] font-bold text-muted-foreground">
                    <div className="w-2 h-2 rounded-full" style={{ background: DOW_COLORS[i] }} /> {l}
                  </div>
                ))}
              </div>
            )}
          </div>

          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 8, right: 8, bottom: 16, left: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeOpacity={0.4} />
              <XAxis
                dataKey="x"
                name={currentPair.xLabel}
                tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                label={{
                  value: currentPair.xLabel,
                  position: "insideBottom",
                  offset: -10,
                  fill: "var(--muted-foreground)",
                  fontSize: 10,
                }}
              />
              <YAxis dataKey="y" name={currentPair.yLabel} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} />
              <Tooltip content={<ScatterTooltip />} />
              {showDow
                ? [0, 1, 2, 3, 4, 5, 6].map((dow) => (
                    <Scatter key={dow} data={dataPoints.filter((p) => p.dow === dow)} fill={DOW_COLORS[dow]} fillOpacity={0.75} r={5} />
                  ))
                : <Scatter data={dataPoints} fill="var(--primary)" fillOpacity={0.7} r={5} />}
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        {/* ── 7-Day Rolling Trend ── */}
        {rollingY.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-5 shadow-zenith">
            <h3 className="text-xs font-black text-foreground mb-0.5">7-Day Smoothed Momentum</h3>
            <p className="text-[10px] text-muted-foreground mb-4">{currentPair.yLabel} smoothed over time</p>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={rollingY}>
                <CartesianGrid stroke="var(--border)" strokeOpacity={0.4} />
                <XAxis dataKey="date" tick={false} />
                <YAxis tick={{fill: "var(--muted-foreground)", fontSize: 10}} />
                <Tooltip content={<TrendTooltip />} />
                <Line
                  type="monotone"
                  dataKey="avg"
                  name="7-day avg"
                  stroke="var(--primary)"
                  dot={false}
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
