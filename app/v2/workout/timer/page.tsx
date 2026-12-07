"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  KpiTile,
  Pill,
  ProgressBar,
  Select,
  Stepper,
  Switch,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { formatTimerMMSS } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

interface ActionPhase {
  id: string;
  label: string;
  duration: number; // seconds
}

interface SequenceTemplate {
  id: string;
  name: string;
  phases: ActionPhase[];
}

const STORAGE_KEY = "resiliessance_sequence_templates";

function playChime(freq = 660, durationSec = 0.25) {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // ignore WebAudio failures
  }
}

export default function V2WorkoutTimerPage() {
  const [templates, setTemplates] = useState<SequenceTemplate[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [editorName, setEditorName] = useState("HIIT Circuit");
  const [editorPhases, setEditorPhases] = useState<ActionPhase[]>([
    { id: "p1", label: "Warmup", duration: 45 },
    { id: "p2", label: "Work", duration: 40 },
    { id: "p3", label: "Rest", duration: 20 },
  ]);

  const [mode, setMode] = useState<"setup" | "play" | "completed">("setup");
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(true);
  const [vibrate, setVibrate] = useState(true);

  const endAtRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastBeepRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: SequenceTemplate[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTemplates(parsed);
          setSelectedId(parsed[0].id);
          setEditorName(parsed[0].name);
          setEditorPhases(parsed[0].phases.map((p) => ({ ...p })));
        }
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  const persistTemplates = (list: SequenceTemplate[]) => {
    setTemplates(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const handleSaveTemplate = () => {
    if (!editorName.trim()) {
      v2Toast.error("Enter a sequence name");
      return;
    }
    if (editorPhases.length === 0 || editorPhases.some((p) => !p.label.trim())) {
      v2Toast.error("Every phase must have a label");
      return;
    }
    const existing = templates.find((t) => t.id === selectedId);
    const id = existing ? existing.id : crypto.randomUUID();
    const updatedTpl: SequenceTemplate = {
      id,
      name: editorName.trim(),
      phases: editorPhases.map((p) => ({
        ...p,
        duration: Math.max(1, Number(p.duration) || 10),
      })),
    };
    const nextList = existing
      ? templates.map((t) => (t.id === id ? updatedTpl : t))
      : [...templates, updatedTpl];
    persistTemplates(nextList);
    setSelectedId(id);
    v2Toast.success(`Saved sequence "${updatedTpl.name}"`);
  };

  const handleDeleteTemplate = () => {
    if (!selectedId) return;
    const next = templates.filter((t) => t.id !== selectedId);
    persistTemplates(next);
    if (next.length > 0) {
      setSelectedId(next[0].id);
      setEditorName(next[0].name);
      setEditorPhases(next[0].phases.map((p) => ({ ...p })));
    } else {
      setSelectedId("");
    }
    v2Toast.success("Sequence deleted");
  };

  const startPhase = useCallback(
    (idx: number) => {
      if (idx >= editorPhases.length) {
        setMode("completed");
        if (sound) playChime(880, 0.5);
        if (vibrate && navigator.vibrate) navigator.vibrate([120, 80, 120]);
        return;
      }
      const p = editorPhases[idx];
      setPhaseIdx(idx);
      setTimeLeft(p.duration);
      endAtRef.current = Date.now() + p.duration * 1000;
      lastBeepRef.current = null;
      setPaused(false);
      setMode("play");
      if (sound) playChime(587, 0.2);
      if (vibrate && navigator.vibrate) navigator.vibrate(80);
    },
    [editorPhases, sound, vibrate]
  );

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (mode !== "play" || paused) return;

    intervalRef.current = setInterval(() => {
      if (!endAtRef.current) return;
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setTimeLeft(left);

      if (left <= 3 && left >= 1 && lastBeepRef.current !== left) {
        lastBeepRef.current = left;
        if (sound) playChime(440, 0.12);
      }

      if (left <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        startPhase(phaseIdx + 1);
      }
    }, 200);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [mode, paused, phaseIdx, sound, startPhase]);

  const totalSec = useMemo(
    () => editorPhases.reduce((s, p) => s + (Number(p.duration) || 0), 0),
    [editorPhases]
  );

  const currentPhase = editorPhases[phaseIdx];
  const nextPhase = editorPhases[phaseIdx + 1];

  return (
    <V2Page title="Sequence Timer" breadcrumb="Workouts">
      <div className="space-y-4">
        <WorkoutRouteTabs />

        {mode === "setup" && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <KpiTile label="Saved sequences" value={templates.length} />
              <KpiTile label="Phases" value={editorPhases.length} />
              <KpiTile label="Total duration" value={formatTimerMMSS(totalSec)} />
            </div>

            <Card className="space-y-4">
              <CardHeader
                title="Sequence builder"
                overline="Saved locally across V1 & V2"
                action={
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={editorPhases.length === 0}
                    onClick={() => startPhase(0)}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Start sequence
                  </Button>
                }
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {templates.length > 0 && (
                  <Field label="Saved presets">
                    <Select
                      value={selectedId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedId(id);
                        const found = templates.find((t) => t.id === id);
                        if (found) {
                          setEditorName(found.name);
                          setEditorPhases(found.phases.map((p) => ({ ...p })));
                        }
                      }}
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                      <option value="__new__">+ New blank sequence</option>
                    </Select>
                  </Field>
                )}
                <Field label="Sequence name">
                  <Input
                    value={editorName}
                    onChange={(e) => setEditorName(e.target.value)}
                    placeholder="e.g. Tabata Round"
                  />
                </Field>
              </div>

              <div className="space-y-2">
                {editorPhases.map((p, idx) => (
                  <Tile key={p.id} className="flex flex-wrap items-center gap-2">
                    <Pill variant="neutral">#{idx + 1}</Pill>
                    <div className="flex-1 min-w-[160px]">
                      <Input
                        value={p.label}
                        onChange={(e) =>
                          setEditorPhases((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, label: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Phase label"
                      />
                    </div>
                    <Stepper
                      value={p.duration}
                      onChange={(v) =>
                        setEditorPhases((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, duration: v } : x))
                        )
                      }
                      min={1}
                      max={3600}
                      step={5}
                    />
                    <span className="text-[12px] text-subtle">sec</span>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={editorPhases.length <= 1}
                      onClick={() =>
                        setEditorPhases((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove phase"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </Tile>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      setEditorPhases((prev) => [
                        ...prev,
                        { id: crypto.randomUUID(), label: "Work", duration: 30 },
                      ])
                    }
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add phase
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleSaveTemplate}>
                    <Save className="w-3.5 h-3.5" />
                    Save preset
                  </Button>
                  {selectedId && selectedId !== "__new__" && (
                    <Button size="sm" variant="ghost" onClick={handleDeleteTemplate}>
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      Delete preset
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <Switch checked={sound} onCheckedChange={setSound} label="Audio cues" />
                  <Switch checked={vibrate} onCheckedChange={setVibrate} label="Haptics" />
                </div>
              </div>
            </Card>
          </>
        )}

        {mode === "play" && currentPhase && (
          <Card className="py-8 text-center space-y-5">
            <div className="flex items-center justify-center gap-2">
              <Pill variant="acc">
                Phase {phaseIdx + 1} of {editorPhases.length}
              </Pill>
              {nextPhase && (
                <Pill variant="neutral">
                  Up next: {nextPhase.label} ({nextPhase.duration}s)
                </Pill>
              )}
            </div>

            <h2 className="rs-h1 text-ink">{currentPhase.label}</h2>
            <div className="font-display font-bold text-[60px] leading-none tracking-[-0.03em] text-brand tabular-nums">
              {formatTimerMMSS(timeLeft)}
            </div>

            <div className="max-w-[360px] mx-auto">
              <ProgressBar
                size="lg"
                variant="brand"
                value={
                  currentPhase.duration > 0
                    ? Math.round(
                        ((currentPhase.duration - timeLeft) / currentPhase.duration) * 100
                      )
                    : 100
                }
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button
                size="lg"
                variant="primary"
                onClick={() => {
                  if (paused) {
                    endAtRef.current = Date.now() + timeLeft * 1000;
                    setPaused(false);
                  } else {
                    setPaused(true);
                  }
                }}
              >
                {paused ? (
                  <>
                    <Play className="w-4 h-4" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                )}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => startPhase(phaseIdx + 1)}
              >
                Next phase
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="ghost"
                onClick={() => setMode("setup")}
              >
                <RotateCcw className="w-4 h-4" />
                Stop
              </Button>
            </div>
          </Card>
        )}

        {mode === "completed" && (
          <Card className="py-10 text-center space-y-4">
            <Pill variant="ok">Sequence complete</Pill>
            <h2 className="rs-h1 text-ink">{editorName} finished</h2>
            <p className="text-[13px] text-subtle">
              Completed {editorPhases.length} phases ({formatTimerMMSS(totalSec)} total).
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Button variant="primary" onClick={() => startPhase(0)}>
                <RotateCcw className="w-4 h-4" />
                Run again
              </Button>
              <Button variant="secondary" onClick={() => setMode("setup")}>
                Back to builder
              </Button>
            </div>
          </Card>
        )}
      </div>
    </V2Page>
  );
}
