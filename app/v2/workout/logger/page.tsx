"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Dumbbell,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  SkipForward,
  Timer,
  Trash2,
  Trophy,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  KpiTile,
  Pill,
  ProgressBar,
  Select,
  Textarea,
  TimeInput,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { formatTimerMMSS, todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

interface WorkoutSet {
  weight: string;
  reps: string;
}

interface ExerciseEntry {
  id: string;
  name: string;
  notes: string;
  sets: WorkoutSet[];
}

function playRestBeep() {
  try {
    const AudioCtx =
      window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // ignore WebAudio errors
  }
}

function LoggerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [date, setDate] = useState(todayISO());
  const [workoutDay, setWorkoutDay] = useState("");
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [duration, setDuration] = useState("45");
  const [exercises, setExercises] = useState<ExerciseEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const [templates, setTemplates] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [scheduleId, setScheduleId] = useState<string | null>(null);
  const [dayHistory, setDayHistory] = useState<string[]>([]);
  const [exerciseStats, setExerciseStats] = useState<
    Record<string, { maxWeight: number; lastSessionStr: string }>
  >({});

  // Set completion + Rest timer
  const [completedSets, setCompletedSets] = useState<Record<string, boolean>>({});
  const [restSeconds, setRestSeconds] = useState(60);
  const [restTimer, setRestTimer] = useState<{
    active: boolean;
    paused: boolean;
    left: number;
    total: number;
    label: string;
  }>({ active: false, paused: false, left: 0, total: 60, label: "" });

  const endAtRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadTemplate = useCallback(async (templateId: string, tplList?: Array<{ id: string; name: string }>) => {
    if (!templateId) return;
    try {
      const { data, error: err } = await supabase
        .from("workout_template_exercise")
        .select("*, workout_template_set(*)")
        .eq("template_id", templateId)
        .order("sort_order", { ascending: true });
      if (err) throw err;

      const mapped: ExerciseEntry[] = (data || []).map((ex: any) => ({
        id: crypto.randomUUID(),
        name: ex.exercise_name,
        notes: ex.notes || "",
        sets: (ex.workout_template_set || [])
          .sort((a: any, b: any) => a.set_no - b.set_no)
          .map((s: any) => ({
            weight: s.target_weight != null ? String(s.target_weight) : "",
            reps: s.target_reps != null ? String(s.target_reps) : "",
          })),
      }));
      setExercises(mapped);

      const match = (tplList || templates).find((t) => t.id === templateId);
      if (match) setWorkoutDay(match.name);
      v2Toast.success("Template loaded");
    } catch {
      v2Toast.error("Could not load template");
    }
  }, [templates]);

  const loadDayWorkout = useCallback(async (dateStr: string) => {
    const { data } = await supabase
      .from("workout_log")
      .select("*")
      .eq("date", dateStr)
      .order("set_no", { ascending: true });

    if (data && data.length > 0 && !searchParams.get("template")) {
      setWorkoutDay(data[0].workout_day || "");
      if (data[0].time) setTime(data[0].time);
      if (data[0].duration_minutes) setDuration(String(data[0].duration_minutes));

      const grouped = new Map<string, ExerciseEntry>();
      data.forEach((row: any) => {
        if (!grouped.has(row.workout_name)) {
          grouped.set(row.workout_name, {
            id: crypto.randomUUID(),
            name: row.workout_name,
            notes: row.notes || "",
            sets: [],
          });
        }
        grouped.get(row.workout_name)!.sets.push({
          weight: row.weight != null ? String(row.weight) : "",
          reps: row.reps != null ? String(row.reps) : "",
        });
      });
      setExercises(Array.from(grouped.values()));
    }
  }, [searchParams]);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: tplData, error: tplErr }, { data: histData, error: histErr }] =
        await Promise.all([
          supabase.from("workout_template").select("id, name").order("name"),
          supabase
            .from("workout_log")
            .select("date, workout_day, workout_name, weight, reps, set_no")
            .order("date", { ascending: false })
            .order("set_no", { ascending: true })
            .limit(2000),
        ]);
      if (tplErr) throw tplErr;
      if (histErr) throw histErr;

      const tList = tplData || [];
      setTemplates(tList);

      const days = Array.from(
        new Set((histData || []).map((d: any) => d.workout_day).filter(Boolean))
      ) as string[];
      setDayHistory(days);

      const stats: Record<
        string,
        { maxWeight: number; lastDate: string; lastSets: string[] }
      > = {};
      (histData || []).forEach((row: any) => {
        if (!row.workout_name) return;
        if (!stats[row.workout_name]) {
          stats[row.workout_name] = {
            maxWeight: 0,
            lastDate: row.date,
            lastSets: [],
          };
        }
        const w = parseFloat(String(row.weight).replace(",", ".")) || 0;
        if (w > stats[row.workout_name].maxWeight) {
          stats[row.workout_name].maxWeight = w;
        }
        if (stats[row.workout_name].lastDate === row.date) {
          stats[row.workout_name].lastSets.push(`${w}kg × ${row.reps}`);
        }
      });

      const finalStats: Record<
        string,
        { maxWeight: number; lastSessionStr: string }
      > = {};
      Object.entries(stats).forEach(([k, v]) => {
        finalStats[k] = {
          maxWeight: v.maxWeight,
          lastSessionStr: v.lastSets.slice(0, 4).join(", "),
        };
      });
      setExerciseStats(finalStats);

      const tId = searchParams.get("template");
      const sId = searchParams.get("schedule_id");
      if (sId) setScheduleId(sId);
      if (tId) {
        setSelectedTemplateId(tId);
        await loadTemplate(tId, tList);
      } else {
        await loadDayWorkout(date);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load workout logger");
    } finally {
      setLoading(false);
    }
  }, [date, loadDayWorkout, loadTemplate, searchParams]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  // Rest timer countdown
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (!restTimer.active || restTimer.paused) return;

    intervalRef.current = setInterval(() => {
      if (!endAtRef.current) return;
      const rem = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRestTimer((prev) => ({ ...prev, left: rem }));
      if (rem <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        playRestBeep();
        v2Toast.info("Rest complete — next set ready");
        setRestTimer((prev) => ({ ...prev, active: false, left: 0 }));
      }
    }, 250);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [restTimer.active, restTimer.paused]);

  const startRest = (label: string, sec = restSeconds) => {
    endAtRef.current = Date.now() + sec * 1000;
    setRestTimer({
      active: true,
      paused: false,
      left: sec,
      total: sec,
      label,
    });
  };

  const toggleSetDone = (exIdx: number, setIdx: number, exName: string) => {
    const key = `${exIdx}-${setIdx}`;
    const next = !completedSets[key];
    setCompletedSets((prev) => ({ ...prev, [key]: next }));
    if (next) {
      startRest(`${exName || "Exercise"} · Set ${setIdx + 1}`);
    }
  };

  const addExercise = () => {
    setExercises((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name: "", notes: "", sets: [{ weight: "", reps: "" }] },
    ]);
  };

  const removeExercise = (idx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateExercise = (idx: number, patch: Partial<ExerciseEntry>) => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex))
    );
  };

  const addSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [...ex.sets, { weight: last?.weight || "", reps: last?.reps || "" }],
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) }
          : ex
      )
    );
  };

  const updateSet = (
    exIdx: number,
    setIdx: number,
    field: keyof WorkoutSet,
    val: string
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i === exIdx
          ? {
              ...ex,
              sets: ex.sets.map((s, si) =>
                si === setIdx ? { ...s, [field]: val } : s
              ),
            }
          : ex
      )
    );
  };

  const summary = useMemo(() => {
    let sets = 0;
    let volume = 0;
    exercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        sets++;
        const w = parseFloat(String(s.weight).replace(",", ".")) || 0;
        const r = parseInt(s.reps) || 0;
        volume += w * r;
      });
    });
    return { exercises: exercises.length, sets, volume: Math.round(volume) };
  }, [exercises]);

  const handleSave = async () => {
    if (!date || !workoutDay.trim()) {
      v2Toast.error("Enter date and routine / workout day name");
      return;
    }
    if (exercises.length === 0) {
      v2Toast.error("Add at least one exercise");
      return;
    }

    for (const ex of exercises) {
      if (!ex.name.trim()) {
        v2Toast.error("Every exercise must have a name");
        return;
      }
      if (ex.sets.length === 0) {
        v2Toast.error(`Add at least one set for ${ex.name}`);
        return;
      }
      for (const s of ex.sets) {
        const w =
          !s.weight || s.weight.trim().toLowerCase() === "bw"
            ? 0
            : parseFloat(s.weight.replace(",", "."));
        const r = parseInt(s.reps);
        if (Number.isNaN(w) || w < 0) {
          v2Toast.error(`Invalid weight for ${ex.name}`);
          return;
        }
        if (Number.isNaN(r) || r <= 0) {
          v2Toast.error(`Reps must be at least 1 for ${ex.name}`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const payload = exercises.flatMap((ex) =>
        ex.sets.map((set, idx) => ({
          date,
          workout_day: workoutDay.trim(),
          workout_name: ex.name.trim(),
          set_no: idx + 1,
          weight:
            !set.weight || set.weight.trim().toLowerCase() === "bw"
              ? 0
              : parseFloat(String(set.weight).replace(",", ".")) || 0,
          reps: parseInt(set.reps) || 0,
          notes: ex.notes.trim() || null,
          time,
          duration_minutes: parseInt(duration) || 30,
        }))
      );

      const { error: delErr } = await supabase
        .from("workout_log")
        .delete()
        .eq("date", date)
        .eq("workout_day", workoutDay.trim());
      if (delErr) throw delErr;

      const { error: insErr } = await supabase.from("workout_log").insert(payload);
      if (insErr) throw insErr;

      if (scheduleId) {
        await supabase
          .from("scheduled_workout")
          .update({ status: "completed" })
          .eq("id", scheduleId);
      }

      try {
        await supabase.from("activity_logs").insert({
          activity_name: `Workout: ${workoutDay.trim()}`,
          category: "Workout",
          date,
          time,
          duration: `${parseInt(duration) || 30}m`,
          notes: `${exercises.length} exercises · ${summary.sets} sets · ${summary.volume} kg vol`,
        });
      } catch {
        // best-effort timeline log
      }

      v2Toast.success("Workout saved");
      router.push("/v2/workout/history/day");
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save workout");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="Workouts"
      breadcrumb="Body"
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={addExercise}>
            <Plus className="w-3.5 h-3.5" />
            Add exercise
          </Button>
          <Button size="sm" variant="primary" loading={saving} onClick={handleSave}>
            <Save className="w-3.5 h-3.5" />
            Save workout
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadBootstrap}
    >
      <div className="space-y-4">
        <WorkoutRouteTabs />

        {/* Live Rest Timer Banner */}
        {restTimer.active && (
          <Card size="sm" className="border-2 border-brand">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-brand-soft text-brand-ink flex items-center justify-center shrink-0">
                  <Timer className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-subtle truncate">
                    Rest after {restTimer.label}
                  </div>
                  <div className="text-[22px] font-display font-bold text-ink tabular-nums">
                    {formatTimerMMSS(restTimer.left)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (restTimer.paused) {
                      endAtRef.current = Date.now() + restTimer.left * 1000;
                      setRestTimer((p) => ({ ...p, paused: false }));
                    } else {
                      setRestTimer((p) => ({ ...p, paused: true }));
                    }
                  }}
                >
                  {restTimer.paused ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => startRest(restTimer.label, restSeconds)}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setRestTimer((p) => ({ ...p, active: false }))}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Skip
                </Button>
              </div>
            </div>
            <div className="mt-2.5">
              <ProgressBar
                value={
                  restTimer.total > 0
                    ? Math.round(((restTimer.total - restTimer.left) / restTimer.total) * 100)
                    : 100
                }
                variant="brand"
              />
            </div>
          </Card>
        )}

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-3">
          <KpiTile label="Exercises" value={summary.exercises} />
          <KpiTile label="Total sets" value={summary.sets} />
          <KpiTile label="Total volume" value={`${summary.volume.toLocaleString("en-IN")} kg`} />
        </div>

        {/* Session metadata & template selector */}
        <Card>
          <CardHeader title="Session setup" overline="Metadata & Template" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {templates.length > 0 && (
              <Field label="Load template">
                <Select
                  value={selectedTemplateId}
                  onChange={(e) => {
                    setSelectedTemplateId(e.target.value);
                    loadTemplate(e.target.value);
                  }}
                >
                  <option value="">Choose template...</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Routine / Day" required>
              <Input
                list="v2-workout-days"
                value={workoutDay}
                onChange={(e) => setWorkoutDay(e.target.value)}
                placeholder="e.g. Push Day, Legs"
              />
              <datalist id="v2-workout-days">
                {dayHistory.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </Field>
            <Field label="Date" required>
              <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Start time">
              <TimeInput value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
            <Field label="Rest timer preset">
              <Select
                value={String(restSeconds)}
                onChange={(e) => setRestSeconds(Number(e.target.value))}
              >
                <option value="30">30 sec</option>
                <option value="45">45 sec</option>
                <option value="60">60 sec</option>
                <option value="90">90 sec</option>
                <option value="120">2 min</option>
              </Select>
            </Field>
          </div>
          <div className="mt-3 max-w-[180px]">
            <Field label="Duration (min)">
              <Input
                type="number"
                min={1}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {/* Exercise list */}
        {exercises.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Dumbbell className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No exercises yet</p>
            <p className="text-[13px] text-subtle mt-1">
              Load a saved template above or add an exercise to begin logging sets.
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={addExercise}>
                Add first exercise
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {exercises.map((ex, exIdx) => {
              const stat = ex.name ? exerciseStats[ex.name] : null;
              return (
                <Card key={ex.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div className="flex-1 min-w-[200px] space-y-1.5">
                      <Input
                        list="v2-exercise-names"
                        value={ex.name}
                        onChange={(e) =>
                          updateExercise(exIdx, { name: e.target.value })
                        }
                        placeholder={`Exercise ${exIdx + 1} (e.g. Bench Press)`}
                      />
                      <datalist id="v2-exercise-names">
                        {Object.keys(exerciseStats).map((n) => (
                          <option key={n} value={n} />
                        ))}
                      </datalist>

                      {stat && (
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-subtle">
                          {stat.maxWeight > 0 && (
                            <Pill variant="acc" icon={<Trophy className="w-3 h-3" />}>
                              PR {stat.maxWeight} kg
                            </Pill>
                          )}
                          {stat.lastSessionStr && (
                            <span>Last: {stat.lastSessionStr}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => addSet(exIdx)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Set
                      </Button>
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label="Remove exercise"
                        onClick={() => removeExercise(exIdx)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {ex.sets.map((s, sIdx) => {
                      const done = !!completedSets[`${exIdx}-${sIdx}`];
                      return (
                        <Tile
                          key={sIdx}
                          className={cn(
                            "flex items-center gap-2 py-2",
                            done && "ring-1 ring-[var(--rs-success)]"
                          )}
                        >
                          <span className="w-7 text-[12px] font-semibold text-subtle tabular-nums">
                            #{sIdx + 1}
                          </span>
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <Input
                              value={s.weight}
                              onChange={(e) =>
                                updateSet(exIdx, sIdx, "weight", e.target.value)
                              }
                              placeholder="Weight (kg or bw)"
                              aria-label={`Set ${sIdx + 1} weight`}
                            />
                            <Input
                              type="number"
                              min={1}
                              value={s.reps}
                              onChange={(e) =>
                                updateSet(exIdx, sIdx, "reps", e.target.value)
                              }
                              placeholder="Reps"
                              aria-label={`Set ${sIdx + 1} reps`}
                            />
                          </div>
                          <Button
                            size="sm"
                            icon
                            variant={done ? "primary" : "secondary"}
                            title="Mark set done & start rest timer"
                            aria-label="Complete set"
                            onClick={() => toggleSetDone(exIdx, sIdx, ex.name)}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            icon
                            variant="ghost"
                            disabled={ex.sets.length <= 1}
                            aria-label="Remove set"
                            onClick={() => removeSet(exIdx, sIdx)}
                          >
                            <Trash2 className="w-3.5 h-3.5 text-subtle" />
                          </Button>
                        </Tile>
                      );
                    })}
                  </div>

                  <div className="mt-3">
                    <Textarea
                      value={ex.notes}
                      onChange={(e) =>
                        updateExercise(exIdx, { notes: e.target.value })
                      }
                      placeholder="Exercise cues or RPE notes..."
                      rows={1}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </V2Page>
  );
}

export default function V2WorkoutLoggerPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading workout logger...</div>}>
      <LoggerInner />
    </Suspense>
  );
}
