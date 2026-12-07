"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { eachDayOfInterval, endOfWeek, format, parseISO, startOfWeek } from "date-fns";
import { ChevronDown, ChevronLeft, ChevronRight, Dumbbell } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  BarsChart,
  Button,
  Card,
  CardHeader,
  KpiTile,
  Pill,
  RouteTabs,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { WORKOUT_HISTORY_SUBTABS } from "@/app/v2/workout/history/day/page";
import { addDaysISO, formatDate } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

interface WorkoutLogRow {
  id: string;
  date: string;
  workout_day: string;
  workout_name: string;
  set_no: number;
  weight: number;
  reps: number;
}

export default function V2WorkoutHistoryWeekPage() {
  const [weekStart, setWeekStart] = useState(() =>
    format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd")
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [logs, setLogs] = useState<WorkoutLogRow[]>([]);
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const weekEnd = useMemo(
    () =>
      format(
        endOfWeek(parseISO(weekStart), { weekStartsOn: 1 }),
        "yyyy-MM-dd"
      ),
    [weekStart]
  );

  const fetchWeek = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("workout_log")
        .select("*")
        .gte("date", weekStart)
        .lte("date", weekEnd)
        .order("date")
        .order("workout_name")
        .order("set_no");
      if (err) throw err;

      setLogs(
        (data || []).map((r: any) => ({
          ...r,
          weight: parseFloat(String(r.weight).replace(",", ".")) || 0,
          reps: Number(r.reps) || 0,
        }))
      );
    } catch {
      setError(true);
      v2Toast.error("Could not load weekly workout logs");
    } finally {
      setLoading(false);
    }
  }, [weekStart, weekEnd]);

  useEffect(() => {
    fetchWeek();
  }, [fetchWeek]);

  const daysData = useMemo(() => {
    const start = parseISO(weekStart);
    const end = endOfWeek(start, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end }).map((d) => {
      const dateStr = format(d, "yyyy-MM-dd");
      const dayLogs = logs.filter((l) => l.date === dateStr);
      const routine = dayLogs[0]?.workout_day || "Rest";
      const totalSets = dayLogs.length;
      const totalVolume = Math.round(
        dayLogs.reduce((s, l) => s + l.weight * l.reps, 0)
      );

      const exGroups = new Map<string, WorkoutLogRow[]>();
      dayLogs.forEach((l) => {
        if (!exGroups.has(l.workout_name)) exGroups.set(l.workout_name, []);
        exGroups.get(l.workout_name)!.push(l);
      });

      return {
        dateStr,
        shortLabel: format(d, "eee"),
        displayDate: formatDate(dateStr, { weekday: true }),
        routine,
        totalSets,
        totalVolume,
        exercises: Array.from(exGroups.entries()),
      };
    });
  }, [weekStart, logs]);

  const chartData = useMemo(
    () =>
      daysData.map((d) => ({
        label: d.shortLabel,
        value: d.totalVolume,
      })),
    [daysData]
  );

  const summary = useMemo(() => {
    const activeDays = daysData.filter((d) => d.totalSets > 0).length;
    const totalSets = daysData.reduce((s, d) => s + d.totalSets, 0);
    const totalVolume = daysData.reduce((s, d) => s + d.totalVolume, 0);
    return { activeDays, totalSets, totalVolume };
  }, [daysData]);

  return (
    <V2Page
      title="Workouts"
      breadcrumb="Body"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchWeek}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <WorkoutRouteTabs />
          <RouteTabs items={WORKOUT_HISTORY_SUBTABS} aria-label="History view" />
        </div>

        <div className="inline-flex items-center gap-1 bg-surface rounded-[var(--rs-r-lg)] p-1 shadow-card">
          <Button
            size="sm"
            icon
            variant="ghost"
            aria-label="Previous week"
            onClick={() => setWeekStart((w) => addDaysISO(w, -7))}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="px-3 text-[13px] font-semibold text-ink tabular-nums">
            {formatDate(weekStart)} – {formatDate(weekEnd)}
          </span>
          <Button
            size="sm"
            icon
            variant="ghost"
            aria-label="Next week"
            onClick={() => setWeekStart((w) => addDaysISO(w, 7))}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <KpiTile label="Training days" value={`${summary.activeDays}/7`} />
          <KpiTile label="Weekly sets" value={summary.totalSets} />
          <KpiTile
            label="Weekly volume"
            value={`${summary.totalVolume.toLocaleString("en-IN")} kg`}
          />
        </div>

        <Card>
          <CardHeader title="Daily training volume" overline="kg lifted" />
          <BarsChart
            data={chartData}
            height={180}
            formatValue={(v) => `${Math.round(v).toLocaleString("en-IN")} kg`}
          />
        </Card>

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Day-by-day breakdown" overline="Click a day to inspect sets" />
          </div>
          <div className="divide-y divide-line-soft">
            {daysData.map((d) => {
              const isOpen = expandedDay === d.dateStr;
              return (
                <div key={d.dateStr}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDay((p) => (p === d.dateStr ? null : d.dateStr))
                    }
                    className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left bg-transparent border-0 cursor-pointer hover:bg-surface-2 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-subtle transition-transform shrink-0",
                          !isOpen && "-rotate-90"
                        )}
                      />
                      <span className="text-[14px] font-semibold text-ink">
                        {d.displayDate}
                      </span>
                      <Pill variant={d.totalSets > 0 ? "acc" : "neutral"}>
                        {d.routine}
                      </Pill>
                    </div>
                    <div className="text-[13px] tabular-nums text-subtle shrink-0">
                      {d.totalSets > 0
                        ? `${d.totalSets} sets · ${d.totalVolume.toLocaleString("en-IN")} kg`
                        : "Rest"}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-3 pl-11 space-y-2">
                      {d.exercises.length === 0 ? (
                        <div className="text-[12px] text-subtle flex items-center gap-1.5 py-1">
                          <Dumbbell className="w-3.5 h-3.5" />
                          No exercises logged on this day.
                        </div>
                      ) : (
                        d.exercises.map(([exName, sets]) => (
                          <Tile key={exName} className="space-y-1">
                            <div className="text-[13px] font-semibold text-ink">
                              {exName}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {sets.map((s) => (
                                <Pill key={s.id} variant="neutral">
                                  #{s.set_no}: {s.weight > 0 ? `${s.weight}kg` : "BW"} ×{" "}
                                  {s.reps}
                                </Pill>
                              ))}
                            </div>
                          </Tile>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </V2Page>
  );
}
