"use client";

import React, { useCallback, useEffect, useState } from "react";
import { eachMonthOfInterval, endOfMonth, endOfYear, format, startOfMonth, startOfYear, subYears } from "date-fns";
import { supabase } from "@/lib/supabase";
import {
  BarsChart,
  Card,
  CardHeader,
  DeltaPill,
  KpiTile,
  LineChart,
  RouteTabs,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { ReportsRouteTabs, SUMMARY_SUBTABS } from "@/components/v2/rs/ReportsNav";
import { formatINR } from "@/lib/v2/format";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function calcDelta(curr: number, prev: number): number {
  if (prev === 0 && curr === 0) return 0;
  if (prev === 0) return 100;
  return Math.round(((curr - prev) / prev) * 100);
}

export default function V2YearlySummaryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [chartRows, setChartRows] = useState<
    Array<{ month: string; spend: number; income: number; habitPct: number }>
  >([]);
  const [stats, setStats] = useState<{
    year: string;
    prevYear: string;
    spend: number;
    prevSpend: number;
    income: number;
    wktDays: number;
    wktVol: number;
    prevWktVol: number;
    tasks: number;
    prevTasks: number;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const now = new Date();
      const thisStart = format(startOfYear(now), "yyyy-MM-dd");
      const thisEnd = format(endOfYear(now), "yyyy-MM-dd");
      const lastStart = format(startOfYear(subYears(now, 1)), "yyyy-MM-dd");
      const lastEnd = format(endOfYear(subYears(now, 1)), "yyyy-MM-dd");

      const [
        { data: thisExp },
        { data: lastExp },
        { data: thisInc },
        { data: thisWkt },
        { data: lastWkt },
        { data: thisHab },
        { data: habCfg },
        { data: thisTsk },
        { data: lastTsk },
      ] = await Promise.all([
        supabase
          .from("history_expenses")
          .select("date, amount")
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
          .from("history_expenses")
          .select("date, amount")
          .eq("type", "Income")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("workout_log")
          .select("date, weight, reps")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("workout_log")
          .select("weight, reps")
          .gte("date", lastStart)
          .lte("date", lastEnd),
        supabase
          .from("habit_data")
          .select("date, status, value")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("habit_config")
          .select("id")
          .eq("is_paused", false)
          .eq("is_archived", false)
          .eq("is_deleted", false),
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
      ]);

      const sum = (arr: any[]) =>
        arr.reduce((s, e) => s + (parseFloat(String(e.amount)) || 0), 0);
      const wktVol = (arr: any[]) =>
        Math.round(
          arr.reduce(
            (s, w) =>
              s + (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps)) || 0),
            0
          )
        );
      const totalH = (habCfg || []).length;

      const months = eachMonthOfInterval({ start: startOfYear(now), end: now });
      const rows = months.map((m) => {
        const mStart = format(startOfMonth(m), "yyyy-MM-dd");
        const mEnd = format(endOfMonth(m), "yyyy-MM-dd");
        const mExp = (thisExp || []).filter((e: any) => e.date >= mStart && e.date <= mEnd);
        const mInc = (thisInc || []).filter((i: any) => i.date >= mStart && i.date <= mEnd);
        const mHab = (thisHab || []).filter((h: any) => h.date >= mStart && h.date <= mEnd);
        const daysInM = endOfMonth(m).getDate();
        const doneHab = mHab.filter(
          (h: any) => h.status === "Success" || h.status === "Joker" || (h.value && h.value !== "0")
        ).length;
        const habitPct =
          totalH > 0 ? Math.min(100, Math.round((doneHab / (totalH * daysInM)) * 100)) : 0;
        return {
          month: MONTHS_SHORT[m.getMonth()],
          spend: Math.round(sum(mExp)),
          income: Math.round(sum(mInc)),
          habitPct,
        };
      });
      setChartRows(rows);

      setStats({
        year: String(now.getFullYear()),
        prevYear: String(now.getFullYear() - 1),
        spend: Math.round(sum(thisExp || [])),
        prevSpend: Math.round(sum(lastExp || [])),
        income: Math.round(sum(thisInc || [])),
        wktDays: new Set((thisWkt || []).map((w: any) => w.date)).size,
        wktVol: wktVol(thisWkt || []),
        prevWktVol: wktVol(lastWkt || []),
        tasks: (thisTsk || []).length,
        prevTasks: (lastTsk || []).length,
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

  return (
    <V2Page
      title="Yearly Summary"
      breadcrumb="Insights"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={load}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ReportsRouteTabs />
          <RouteTabs items={SUMMARY_SUBTABS} aria-label="Summary period" />
        </div>

        {stats && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiTile
                label={`${stats.year} spend`}
                value={formatINR(stats.spend)}
                sub={`${stats.prevYear}: ${formatINR(stats.prevSpend)}`}
              />
              <KpiTile
                label={`${stats.year} income`}
                value={formatINR(stats.income)}
                valueTone="success"
              />
              <KpiTile
                label="Workouts logged"
                value={`${stats.wktDays} days`}
                sub={`${stats.wktVol.toLocaleString("en-IN")} kg vol`}
              />
              <KpiTile
                label="Tasks closed"
                value={stats.tasks}
                sub={`${stats.prevYear}: ${stats.prevTasks}`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Card>
                <CardHeader title="Monthly spend vs income" overline={stats.year} />
                <BarsChart
                  data={chartRows.map((r) => ({
                    label: r.month,
                    value: r.spend,
                    secondaryValue: r.income,
                  }))}
                  secondaryKey="secondaryValue"
                  secondaryColor="var(--rs-success)"
                  height={200}
                  formatValue={(v) => formatINR(v)}
                />
              </Card>

              <Card>
                <CardHeader title="Monthly habit consistency" overline="%" />
                <LineChart
                  data={chartRows.map((r) => ({ label: r.month, value: r.habitPct }))}
                  height={200}
                  formatValue={(v) => `${v}%`}
                />
              </Card>
            </div>

            <Card size="sm">
              <div className="flex flex-wrap items-center gap-6 text-[13px]">
                <div className="flex items-center gap-2">
                  <span className="text-ink-2">Annual spend YoY</span>
                  <DeltaPill value={calcDelta(stats.spend, stats.prevSpend)} invert />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-ink-2">Training volume YoY</span>
                  <DeltaPill value={calcDelta(stats.wktVol, stats.prevWktVol)} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-ink-2">Tasks completed YoY</span>
                  <DeltaPill value={calcDelta(stats.tasks, stats.prevTasks)} />
                </div>
              </div>
            </Card>
          </>
        )}
      </div>
    </V2Page>
  );
}
