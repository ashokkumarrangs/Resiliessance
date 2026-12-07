"use client";

import React, { useCallback, useEffect, useState } from "react";
import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { supabase } from "@/lib/supabase";
import {
  Card,
  CardHeader,
  DeltaPill,
  HBar,
  KpiTile,
  RouteTabs,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { ReportsRouteTabs, SUMMARY_SUBTABS } from "@/components/v2/rs/ReportsNav";
import { formatINR } from "@/lib/v2/format";

function calcDelta(curr: number, prev: number): number {
  if (prev === 0 && curr === 0) return 0;
  if (prev === 0) return 100;
  return Math.round(((curr - prev) / prev) * 100);
}

export default function V2MonthlySummaryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [data, setData] = useState<{
    thisLabel: string;
    lastLabel: string;
    curr: { spend: number; income: number; savings: number; habitPct: number; wktDays: number; tasks: number };
    prev: { spend: number; income: number; savings: number; habitPct: number; wktDays: number; tasks: number };
    categories: Array<{ label: string; value: number }>;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const now = new Date();
      const thisStart = format(startOfMonth(now), "yyyy-MM-dd");
      const thisEnd = format(endOfMonth(now), "yyyy-MM-dd");
      const lastStart = format(startOfMonth(subMonths(now, 1)), "yyyy-MM-dd");
      const lastEnd = format(endOfMonth(subMonths(now, 1)), "yyyy-MM-dd");

      const [
        { data: thisExp },
        { data: lastExp },
        { data: thisInc },
        { data: lastInc },
        { data: thisHab },
        { data: lastHab },
        { data: habCfg },
        { data: thisWkt },
        { data: lastWkt },
        { data: thisTsk },
        { data: lastTsk },
      ] = await Promise.all([
        supabase
          .from("history_expenses")
          .select("amount, category")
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
          .select("amount")
          .eq("type", "Income")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("history_expenses")
          .select("amount")
          .eq("type", "Income")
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
          .select("date")
          .gte("date", thisStart)
          .lte("date", thisEnd),
        supabase
          .from("workout_log")
          .select("date")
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
      ]);

      const sum = (arr: any[]) =>
        arr.reduce((s, x) => s + (parseFloat(String(x.amount)) || 0), 0);
      const totalH = (habCfg || []).length;
      const elapsedDays = now.getDate();
      const prevDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
      const habitPct = (hd: any[], days: number) => {
        if (!totalH || !days) return 0;
        const done = hd.filter(
          (h) => h.status === "Success" || h.status === "Joker" || (h.value && h.value !== "0" && h.value !== "false")
        ).length;
        return Math.min(100, Math.round((done / (totalH * days)) * 100));
      };

      const catMap = new Map<string, number>();
      (thisExp || []).forEach((e: any) => {
        const c = e.category || "Other";
        catMap.set(c, (catMap.get(c) || 0) + (parseFloat(String(e.amount)) || 0));
      });
      const categories = Array.from(catMap.entries())
        .sort(([, a], [, b]) => b - a)
        .slice(0, 8)
        .map(([label, value]) => ({ label, value: Math.round(value) }));

      const cSpend = Math.round(sum(thisExp || []));
      const pSpend = Math.round(sum(lastExp || []));
      const cInc = Math.round(sum(thisInc || []));
      const pInc = Math.round(sum(lastInc || []));

      setData({
        thisLabel: format(now, "MMMM yyyy"),
        lastLabel: format(subMonths(now, 1), "MMMM yyyy"),
        curr: {
          spend: cSpend,
          income: cInc,
          savings: cInc - cSpend,
          habitPct: habitPct(thisHab || [], elapsedDays),
          wktDays: new Set((thisWkt || []).map((w: any) => w.date)).size,
          tasks: (thisTsk || []).length,
        },
        prev: {
          spend: pSpend,
          income: pInc,
          savings: pInc - pSpend,
          habitPct: habitPct(lastHab || [], prevDays),
          wktDays: new Set((lastWkt || []).map((w: any) => w.date)).size,
          tasks: (lastTsk || []).length,
        },
        categories,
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
      title="Monthly Summary"
      breadcrumb="Insights"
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
                label="Monthly spend"
                value={formatINR(data.curr.spend)}
                sub={`${data.lastLabel}: ${formatINR(data.prev.spend)}`}
              />
              <KpiTile
                label="Monthly income"
                value={formatINR(data.curr.income)}
                valueTone="success"
                sub={`${data.lastLabel}: ${formatINR(data.prev.income)}`}
              />
              <KpiTile
                label="Net savings"
                value={formatINR(data.curr.savings)}
                valueTone={data.curr.savings >= 0 ? "success" : "danger"}
              />
              <KpiTile
                label="Habit consistency"
                value={`${data.curr.habitPct}%`}
                sub={`${data.lastLabel}: ${data.prev.habitPct}%`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              <Card>
                <CardHeader
                  title="Month-over-month deltas"
                  overline={`${data.thisLabel} vs ${data.lastLabel}`}
                />
                <div className="space-y-3 text-[13px]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">Spend</span>
                    <DeltaPill value={calcDelta(data.curr.spend, data.prev.spend)} invert />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">Income</span>
                    <DeltaPill value={calcDelta(data.curr.income, data.prev.income)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">Habit consistency</span>
                    <DeltaPill value={calcDelta(data.curr.habitPct, data.prev.habitPct)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">Workout days</span>
                    <DeltaPill value={calcDelta(data.curr.wktDays, data.prev.wktDays)} />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-ink">Tasks completed</span>
                    <DeltaPill value={calcDelta(data.curr.tasks, data.prev.tasks)} />
                  </div>
                </div>
              </Card>

              <Card>
                <CardHeader title="Top spending categories" overline={data.thisLabel} />
                {data.categories.length === 0 ? (
                  <p className="text-[13px] text-subtle">No expenses logged this month.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.categories.map((c) => (
                      <HBar
                        key={c.label}
                        label={c.label}
                        percent={Math.round((c.value / Math.max(1, data.categories[0].value)) * 100)}
                        valueLabel={formatINR(c.value)}
                      />
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </V2Page>
  );
}
