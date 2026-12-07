"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Dumbbell, Plus, Trophy } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  KpiTile,
  Pill,
  RouteTabs,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { addDaysISO, formatWeekdayDate, todayISO } from "@/lib/v2/format";

interface WorkoutLogRow {
  id: string;
  date: string;
  workout_day: string;
  workout_name: string;
  set_no: number;
  weight: number;
  reps: number;
  notes?: string;
}

export const WORKOUT_HISTORY_SUBTABS = [
  { href: "/v2/workout/history/day", label: "Day", matchExact: true },
  { href: "/v2/workout/history/week", label: "Week", matchExact: true },
];

export default function V2WorkoutHistoryDayPage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dayLogs, setDayLogs] = useState<WorkoutLogRow[]>([]);
  const [prs, setPrs] = useState<Record<string, number>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: logs, error: lErr }, { data: prData }] = await Promise.all([
        supabase
          .from("workout_log")
          .select("*")
          .eq("date", selectedDate)
          .order("workout_name")
          .order("set_no"),
        supabase.from("workout_log").select("workout_name, weight"),
      ]);
      if (lErr) throw lErr;

      setDayLogs(
        (logs || []).map((r: any) => ({
          ...r,
          weight: parseFloat(String(r.weight).replace(",", ".")) || 0,
          reps: Number(r.reps) || 0,
        }))
      );

      const prMap: Record<string, number> = {};
      (prData || []).forEach((r: any) => {
        const w = parseFloat(String(r.weight).replace(",", ".")) || 0;
        if (w > (prMap[r.workout_name] || 0)) prMap[r.workout_name] = w;
      });
      setPrs(prMap);
    } catch {
      setError(true);
      v2Toast.error("Could not load workout history");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const exercises = useMemo(() => {
    const map = new Map<
      string,
      { name: string; notes: string; sets: WorkoutLogRow[] }
    >();
    dayLogs.forEach((l) => {
      if (!map.has(l.workout_name)) {
        map.set(l.workout_name, {
          name: l.workout_name,
          notes: l.notes || "",
          sets: [],
        });
      }
      map.get(l.workout_name)!.sets.push(l);
    });
    return Array.from(map.values());
  }, [dayLogs]);

  const summary = useMemo(() => {
    const volume = Math.round(
      dayLogs.reduce((s, l) => s + l.weight * l.reps, 0)
    );
    const routine = dayLogs[0]?.workout_day || "Rest day";
    return { routine, exercises: exercises.length, sets: dayLogs.length, volume };
  }, [dayLogs, exercises]);

  return (
    <V2Page
      title="Workouts"
      breadcrumb="Body"
      actions={
        <Button
          size="sm"
          variant="primary"
          onClick={() => router.push("/v2/workout/logger")}
        >
          <Plus className="w-3.5 h-3.5" />
          Log workout
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <WorkoutRouteTabs />
          <RouteTabs items={WORKOUT_HISTORY_SUBTABS} aria-label="History view" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-surface rounded-[var(--rs-r-lg)] p-1 shadow-card">
            <Button
              size="sm"
              icon
              variant="ghost"
              aria-label="Previous day"
              onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2 text-[13px] font-semibold text-ink min-w-[100px] text-center">
              {formatWeekdayDate(selectedDate)}
            </span>
            <Button
              size="sm"
              icon
              variant="ghost"
              aria-label="Next day"
              onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="w-[144px]">
            <DateInput
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Routine" value={summary.routine} />
          <KpiTile label="Exercises" value={summary.exercises} />
          <KpiTile label="Sets" value={summary.sets} />
          <KpiTile label="Total volume" value={`${summary.volume.toLocaleString("en-IN")} kg`} />
        </div>

        {exercises.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Dumbbell className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No workout logged</p>
            <p className="text-[13px] text-subtle mt-1">
              Rest day or nothing recorded on {formatWeekdayDate(selectedDate)}.
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {exercises.map((ex) => {
              const pr = prs[ex.name] || 0;
              const hitPr = pr > 0 && ex.sets.some((s) => s.weight >= pr);
              return (
                <Card key={ex.name}>
                  <CardHeader
                    title={ex.name}
                    overline={`${ex.sets.length} sets`}
                    action={
                      hitPr ? (
                        <Pill variant="ok" icon={<Trophy className="w-3 h-3" />}>
                          PR {pr} kg
                        </Pill>
                      ) : pr > 0 ? (
                        <Pill variant="neutral">Best {pr} kg</Pill>
                      ) : undefined
                    }
                  />
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ex.sets.map((s) => (
                      <Tile key={s.id} className="text-[13px] tabular-nums">
                        <span className="text-subtle mr-1.5">#{s.set_no}</span>
                        <span className="font-semibold text-ink">
                          {s.weight > 0 ? `${s.weight} kg` : "BW"} × {s.reps}
                        </span>
                      </Tile>
                    ))}
                  </div>
                  {ex.notes && (
                    <p className="text-[12px] text-subtle mt-2">{ex.notes}</p>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </V2Page>
  );
}
