"use client";

import React, { useCallback, useEffect, useState } from "react";
import { endOfWeek, format, startOfWeek, subDays } from "date-fns";
import { Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DeltaPill,
  KpiTile,
  ProgressBar,
  RouteTabs,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { ReportsRouteTabs, SUMMARY_SUBTABS } from "@/components/v2/rs/ReportsNav";
import { formatINR } from "@/lib/v2/format";

function calcDelta(curr: number, prev: number): number {
  if (prev === 0 && curr === 0) return 0;
  if (prev === 0) return 100;
  return Math.round(((curr - prev) / prev) * 100);
}

export default function V2WeeklySummaryPage() {
  const { setWeeklyReviewOpen } = useV2Shell();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<{
    thisLabel: string;
    lastLabel: string;
    curr: { spend: number; habitPct: number; wktDays: number; wktVol: number; tasks: number };
    prev: { spend: number; habitPct: number; wktDays: number; wktVol: number; tasks: number };
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const now = new Date();
      const thisStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const thisEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const lastStart = format(startOfWeek(subDays(now, 7), { weekStartsOn: 1 }), "yyyy-MM-dd");
      const lastEnd = format(endOfWeek(subDays(now, 7), { weekStartsOn: 1 }), "yyyy-MM-dd");

      const [
        { data: thisExp },
        { data: lastExp },
        { data: thisHab },
        { data: lastHab },
        { data: habCfg },
        { data: thisWkt },
        { data: lastWkt },
        { data: thisTsk },
        { data: lastTsk },
        { data: thisWork },
        { data: lastWork },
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
          .select("status, value")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("habit_data")
          .select("status, value")
          .gte("date", lastStart)
          .lte("date", lastEnd),
        supabase
          .from("habit_config")
          .select("id")
          .eq("is_paused", false)
          .eq("is_archived", false)
          .eq("is_deleted", false),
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
          .gte("completed_at", `${thisStart}T00:00:00`),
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
          .gte("completed_at", `${thisStart}T00:00:00`),
        supabase
          .from("action_tasks")
          .select("id")
          .eq("completed", true)
          .gte("completed_at", `${lastStart}T00:00:00`)
          .lte("completed_at", `${lastEnd}T23:59:59`),
      ]);

      const totalH = (habCfg || []).length;
      const habitPct = (hd: any[]) => {
        if (!totalH) return 0;
        const done = hd.filter(
          (h) => h.status === "Success" || h.status === "Joker" || (h.value && h.value !== "0" && h.value !== "false")
        ).length;
        return Math.min(100, Math.round((done / (totalH * 7)) * 100));
      };
      const wktVol = (wd: any[]) =>
        Math.round(
          wd.reduce(
            (s, w) =>
              s + (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps)) || 0),
            0
          )
        );
      const spend = (ed: any[]) =>
        ed.reduce((s, e) => s + (parseFloat(String(e.amount)) || 0), 0);

      setData({
        thisLabel: `${thisStart} → ${thisEnd}`,
        lastLabel: `${lastStart} → ${lastEnd}`,
        curr: {
          spend: Math.round(spend(thisExp || [])),
          habitPct: habitPct(thisHab || []),
          wktDays: new Set((thisWkt || []).map((w: any) => w.date)).size,
          wktVol: wktVol(thisWkt || []),
          tasks: (thisTsk || []).length + (thisWork || []).length,
        },
        prev: {
          spend: Math.round(spend(lastExp || [])),
          habitPct: habitPct(lastHab || []),
          wktDays: new Set((lastWkt || []).map((w: any) => w.date)).size,
          wktVol: wktVol(lastWkt || []),
          tasks: (lastTsk || []).length + (lastWork || []).length,
        },
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = data
    ? [
        {
          label: "Weekly spend",
          currVal: formatINR(data.curr.spend),
          prevVal: formatINR(data.prev.spend),
          delta: calcDelta(data.curr.spend, data.prev.spend),
          invert: true,
          pctBar: Math.min(
            100,
            Math.round((data.curr.spend / Math.max(data.curr.spend, data.prev.spend, 1)) * 100)
          ),
        },
        {
          label: "Habit consistency",
          currVal: `${data.curr.habitPct}%`,
          prevVal: `${data.prev.habitPct}%`,
          delta: calcDelta(data.curr.habitPct, data.prev.habitPct),
          invert: false,
          pctBar: data.curr.habitPct,
        },
        {
          label: "Workout days",
          currVal: `${data.curr.wktDays} days`,
          prevVal: `${data.prev.wktDays} days`,
          delta: calcDelta(data.curr.wktDays, data.prev.wktDays),
          invert: false,
          pctBar: Math.round((data.curr.wktDays / 7) * 100),
        },
        {
          label: "Workout volume",
          currVal: `${data.curr.wktVol.toLocaleString("en-IN")} kg`,
          prevVal: `${data.prev.wktVol.toLocaleString("en-IN")} kg`,
          delta: calcDelta(data.curr.wktVol, data.prev.wktVol),
          invert: false,
          pctBar: Math.min(
            100,
            Math.round((data.curr.wktVol / Math.max(data.curr.wktVol, data.prev.wktVol, 1)) * 100)
          ),
        },
        {
          label: "Tasks completed",
          currVal: `${data.curr.tasks}`,
          prevVal: `${data.prev.tasks}`,
          delta: calcDelta(data.curr.tasks, data.prev.tasks),
          invert: false,
          pctBar: Math.min(
            100,
            Math.round((data.curr.tasks / Math.max(data.curr.tasks, data.prev.tasks, 1)) * 100)
          ),
        },
      ]
    : [];

  return (
    <V2Page
      title="Weekly Summary"
      breadcrumb="Insights"
      actions={
        <Button size="sm" variant="primary" onClick={() => setWeeklyReviewOpen(true)}>
          <Sparkles className="w-3.5 h-3.5" />
          Executive review
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={load}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ReportsRouteTabs />
          <RouteTabs items={SUMMARY_SUBTABS} aria-label="Summary period" />
        </div>

        {data && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiTile
                label="Weekly spend"
                value={formatINR(data.curr.spend)}
                sub={`Last wk ${formatINR(data.prev.spend)}`}
              />
              <KpiTile
                label="Habit score"
                value={`${data.curr.habitPct}%`}
                sub={`Last wk ${data.prev.habitPct}%`}
              />
              <KpiTile
                label="Workouts"
                value={`${data.curr.wktDays}d`}
                sub={`${data.curr.wktVol.toLocaleString("en-IN")} kg`}
              />
              <KpiTile
                label="Tasks closed"
                value={data.curr.tasks}
                sub={`Last wk ${data.prev.tasks}`}
              />
            </div>

            <Card>
              <CardHeader
                title="Week-over-week comparison"
                overline={`${data.thisLabel} vs ${data.lastLabel}`}
              />
              <div className="space-y-4">
                {rows.map((r) => (
                  <div key={r.label} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-ink">{r.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-subtle tabular-nums">
                          {r.prevVal} →{" "}
                          <strong className="text-ink">{r.currVal}</strong>
                        </span>
                        <DeltaPill value={r.delta} invert={r.invert} />
                      </div>
                    </div>
                    <ProgressBar value={r.pctBar} variant="brand" />
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}
      </div>
    </V2Page>
  );
}
