"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { format, subDays } from "date-fns";
import { BrainCircuit, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  Field,
  KpiTile,
  LineChart,
  Pill,
  ScatterPlot,
  SegmentedControl,
  Select,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { ReportsRouteTabs } from "@/components/v2/rs/ReportsNav";
import { MarkdownPreview } from "@/components/v2/rs/MarkdownPreview";

interface DataPoint {
  x: number;
  y: number;
  date: string;
  dow: number;
}

interface MetricOption {
  key: string;
  label: string;
  group: string;
}

const BASE_METRICS: MetricOption[] = [
  { key: "workout_volume", label: "Workout Volume (kg)", group: "Body" },
  { key: "daily_expense", label: "Daily Spend (₹)", group: "Money" },
  { key: "tasks_done", label: "Tasks Completed", group: "Routines" },
];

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

function rollingAvg(pts: DataPoint[], window = 7) {
  const sorted = [...pts].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map((p, i) => {
    const slice = sorted.slice(Math.max(0, i - window + 1), i + 1);
    const avg = slice.reduce((s, pt) => s + pt.y, 0) / slice.length;
    return { label: p.date.slice(5), value: Math.round(avg * 100) / 100 };
  });
}

export default function V2CorrelationsPage() {
  const [days, setDays] = useState<30 | 60 | 90>(60);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [habitsList, setHabitsList] = useState<Array<{ id: string; name: string; unit?: string }>>([]);
  const [rawData, setRawData] = useState<{
    habits: any[];
    workouts: any[];
    expenses: any[];
    tasks: any[];
  }>({ habits: [], workouts: [], expenses: [], tasks: [] });

  const [xKey, setXKey] = useState("workout_volume");
  const [yKey, setYKey] = useState("tasks_done");

  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const minDate = format(subDays(new Date(), days), "yyyy-MM-dd");
      const [
        { data: hCfg },
        { data: habits },
        { data: workouts },
        { data: expenses },
        { data: tasks },
        { data: actionTasks },
      ] = await Promise.all([
        supabase
          .from("habit_config")
          .select("id, habit_name, unit")
          .eq("is_paused", false)
          .eq("is_archived", false)
          .eq("is_deleted", false)
          .order("habit_name"),
        supabase.from("habit_data").select("date, habit, value, status").gte("date", minDate),
        supabase.from("workout_log").select("date, weight, reps").gte("date", minDate),
        supabase
          .from("history_expenses")
          .select("date, amount")
          .eq("type", "Expense")
          .gte("date", minDate),
        supabase
          .from("tasks")
          .select("completed_at")
          .eq("status", "Completed")
          .gte("completed_at", `${minDate}T00:00:00`),
        supabase
          .from("action_tasks")
          .select("completed_at")
          .eq("completed", true)
          .gte("completed_at", `${minDate}T00:00:00`),
      ]);

      const hList = (hCfg || []).map((h: any) => ({
        id: h.id,
        name: h.habit_name,
        unit: h.unit,
      }));
      setHabitsList(hList);
      if (hList.length > 0 && xKey === "workout_volume") {
        setXKey(`habit_${hList[0].name}`);
      }

      setRawData({
        habits: habits || [],
        workouts: workouts || [],
        expenses: expenses || [],
        tasks: [...(tasks || []), ...(actionTasks || [])],
      });
    } catch {
      setError(true);
      v2Toast.error("Could not load correlation series");
    } finally {
      setLoading(false);
    }
  }, [days, xKey]);

  useEffect(() => {
    load();
  }, [load]);

  const metricOptions: MetricOption[] = useMemo(
    () => [
      ...BASE_METRICS,
      ...habitsList.map((h) => ({
        key: `habit_${h.name}`,
        label: `Habit: ${h.name}${h.unit ? ` (${h.unit})` : ""}`,
        group: "Habits",
      })),
    ],
    [habitsList]
  );

  const dataPoints = useMemo<DataPoint[]>(() => {
    const today = new Date();
    const dates = Array.from({ length: days }, (_, i) =>
      format(subDays(today, days - 1 - i), "yyyy-MM-dd")
    );

    const wktByDate = new Map<string, number>();
    rawData.workouts.forEach((w) => {
      const vol =
        (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps)) || 0);
      wktByDate.set(w.date, (wktByDate.get(w.date) || 0) + vol);
    });

    const expByDate = new Map<string, number>();
    rawData.expenses.forEach((e) => {
      expByDate.set(
        e.date,
        (expByDate.get(e.date) || 0) + (parseFloat(String(e.amount)) || 0)
      );
    });

    const tskByDate = new Map<string, number>();
    rawData.tasks.forEach((t) => {
      if (!t.completed_at) return;
      const d = t.completed_at.slice(0, 10);
      tskByDate.set(d, (tskByDate.get(d) || 0) + 1);
    });

    const getVal = (key: string, dateStr: string): number | null => {
      if (key === "workout_volume") return wktByDate.get(dateStr) ?? 0;
      if (key === "daily_expense") return expByDate.get(dateStr) ?? 0;
      if (key === "tasks_done") return tskByDate.get(dateStr) ?? 0;
      if (key.startsWith("habit_")) {
        const hName = key.replace(/^habit_/, "");
        const row = rawData.habits.find(
          (h) => h.date === dateStr && h.habit === hName
        );
        if (!row) return null;
        if (row.value === "true" || row.status === "Success") {
          const parsed = parseFloat(row.value);
          return Number.isNaN(parsed) ? 1 : parsed;
        }
        if (row.value === "false" || row.status === "Failure") return 0;
        const num = parseFloat(row.value);
        return Number.isNaN(num) ? (row.status === "Success" ? 1 : 0) : num;
      }
      return null;
    };

    const pts: DataPoint[] = [];
    dates.forEach((d) => {
      const xv = getVal(xKey, d);
      const yv = getVal(yKey, d);
      if (xv !== null && yv !== null) {
        pts.push({
          x: xv,
          y: yv,
          date: d,
          dow: new Date(`${d}T00:00:00`).getDay(),
        });
      }
    });
    return pts;
  }, [days, rawData, xKey, yKey]);

  const r = useMemo(() => pearson(dataPoints), [dataPoints]);
  const rollingY = useMemo(() => rollingAvg(dataPoints), [dataPoints]);

  const xLabel = metricOptions.find((m) => m.key === xKey)?.label || xKey;
  const yLabel = metricOptions.find((m) => m.key === yKey)?.label || yKey;

  const strengthLabel = useMemo(() => {
    if (r === null) return { text: "Insufficient paired days", variant: "neutral" as const };
    const abs = Math.abs(r);
    const dir = r >= 0 ? "Positive" : "Negative";
    if (abs >= 0.6) return { text: `Strong ${dir} (r = ${r.toFixed(2)})`, variant: "ok" as const };
    if (abs >= 0.3) return { text: `Moderate ${dir} (r = ${r.toFixed(2)})`, variant: "warn" as const };
    return { text: `Weak (r = ${r.toFixed(2)})`, variant: "neutral" as const };
  }, [r]);

  const handleAiAnalyze = async () => {
    if (dataPoints.length < 3 || analyzing) return;
    setAnalyzing(true);
    setAiAnalysis(null);
    try {
      const res = await fetch("/api/ai/correlations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          xLabel,
          yLabel,
          r,
          dataPoints,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setAiAnalysis(json.analysis);
      } else {
        setAiAnalysis(`Could not generate analysis: ${json.error || "Unavailable"}`);
      }
    } catch {
      setAiAnalysis("Network error reaching correlation analyzer.");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <V2Page
      title="Correlations"
      breadcrumb="Insights"
      actions={
        <SegmentedControl
          value={String(days)}
          onChange={(v) => setDays(Number(v) as 30 | 60 | 90)}
          options={[
            { value: "30", label: "30d" },
            { value: "60", label: "60d" },
            { value: "90", label: "90d" },
          ]}
        />
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={load}
    >
      <div className="space-y-4">
        <ReportsRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <KpiTile
            label="Pearson correlation"
            value={r !== null ? r.toFixed(2) : "—"}
            sub={strengthLabel.text}
          />
          <KpiTile label="Paired days" value={dataPoints.length} sub={`Last ${days}d window`} />
          <KpiTile label="Tracked habits" value={habitsList.length} />
        </div>

        <Card size="sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Field label="X Axis metric">
              <Select
                value={xKey}
                onChange={(e) => {
                  setXKey(e.target.value);
                  setAiAnalysis(null);
                }}
              >
                {metricOptions.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Y Axis metric">
              <Select
                value={yKey}
                onChange={(e) => {
                  setYKey(e.target.value);
                  setAiAnalysis(null);
                }}
              >
                {metricOptions.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Button
              variant="primary"
              size="sm"
              loading={analyzing}
              disabled={dataPoints.length < 3}
              onClick={handleAiAnalyze}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Interpret with AI
            </Button>
          </div>
        </Card>

        {aiAnalysis && (
          <Card>
            <CardHeader
              title="AI correlation insight"
              overline="Gemini interpreter"
              action={<BrainCircuit className="w-4 h-4 text-brand" />}
            />
            <MarkdownPreview content={aiAnalysis} />
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <Card>
            <CardHeader
              title="Scatter plot"
              overline={`${xLabel} vs ${yLabel}`}
              action={<Pill variant={strengthLabel.variant}>{strengthLabel.text}</Pill>}
            />
            {dataPoints.length < 2 ? (
              <p className="text-[13px] text-subtle py-8 text-center">
                Need at least 2 paired days to plot.
              </p>
            ) : (
              <ScatterPlot
                points={dataPoints.map((p) => ({ x: p.x, y: p.y, label: p.date }))}
                xLabel={xLabel}
                yLabel={yLabel}
                height={240}
              />
            )}
          </Card>

          <Card>
            <CardHeader title="7-day rolling trend" overline={yLabel} />
            {rollingY.length < 2 ? (
              <p className="text-[13px] text-subtle py-8 text-center">
                Need more data points for rolling trend.
              </p>
            ) : (
              <LineChart data={rollingY} height={240} />
            )}
          </Card>
        </div>
      </div>
    </V2Page>
  );
}
