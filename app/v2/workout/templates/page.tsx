"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Dumbbell,
  Edit2,
  Play,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  Pill,
  ResponsiveModal,
  Textarea,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { WorkoutRouteTabs } from "@/components/v2/rs/WorkoutNav";
import { formatDate, todayISO } from "@/lib/v2/format";

interface TemplateRow {
  id: string;
  name: string;
  description: string | null;
}

interface ScheduledRow {
  id: string;
  template_id: string;
  scheduled_date: string;
  status: string;
}

interface EditorExercise {
  id: string;
  name: string;
  notes: string;
  sets: Array<{ weight: string; reps: string }>;
}

export default function V2WorkoutTemplatesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [scheduled, setScheduled] = useState<ScheduledRow[]>([]);

  // Editor state
  const [view, setView] = useState<"list" | "editor">("list");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tplName, setTplName] = useState("");
  const [tplDesc, setTplDesc] = useState("");
  const [exercises, setExercises] = useState<EditorExercise[]>([]);
  const [saving, setSaving] = useState(false);

  // Schedule modal
  const [scheduleTpl, setScheduleTpl] = useState<TemplateRow | null>(null);
  const [scheduleDate, setScheduleDate] = useState(todayISO());

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<TemplateRow | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: tData, error: tErr }, { data: sData }] = await Promise.all([
        supabase
          .from("workout_template")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("scheduled_workout")
          .select("*")
          .eq("status", "planned")
          .gte("scheduled_date", todayISO())
          .order("scheduled_date", { ascending: true }),
      ]);
      if (tErr) throw tErr;
      setTemplates(tData || []);
      setScheduled(sData || []);
    } catch {
      setError(true);
      v2Toast.error("Could not load templates");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const startNewTemplate = () => {
    setEditingId(null);
    setTplName("");
    setTplDesc("");
    setExercises([
      { id: crypto.randomUUID(), name: "", notes: "", sets: [{ weight: "", reps: "" }] },
    ]);
    setView("editor");
  };

  const openEditor = async (tpl: TemplateRow) => {
    setLoading(true);
    try {
      const { data: exData, error: exErr } = await supabase
        .from("workout_template_exercise")
        .select("*, workout_template_set(*)")
        .eq("template_id", tpl.id)
        .order("sort_order", { ascending: true });
      if (exErr) throw exErr;

      setEditingId(tpl.id);
      setTplName(tpl.name);
      setTplDesc(tpl.description || "");
      setExercises(
        (exData || []).map((ex: any) => ({
          id: ex.id,
          name: ex.exercise_name,
          notes: ex.notes || "",
          sets: (ex.workout_template_set || [])
            .sort((a: any, b: any) => a.set_no - b.set_no)
            .map((s: any) => ({
              weight: s.target_weight != null ? String(s.target_weight) : "",
              reps: s.target_reps != null ? String(s.target_reps) : "",
            })),
        }))
      );
      setView("editor");
    } catch {
      v2Toast.error("Could not open template");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!tplName.trim()) {
      v2Toast.error("Template name is required");
      return;
    }
    if (exercises.length === 0 || exercises.some((e) => !e.name.trim())) {
      v2Toast.error("Add at least one exercise with a name");
      return;
    }
    setSaving(true);
    try {
      let tId = editingId;
      if (!tId) {
        const { data: newT, error: tErr } = await supabase
          .from("workout_template")
          .insert({ name: tplName.trim(), description: tplDesc.trim() || null })
          .select()
          .single();
        if (tErr) throw tErr;
        tId = newT.id;
      } else {
        const { error: uErr } = await supabase
          .from("workout_template")
          .update({ name: tplName.trim(), description: tplDesc.trim() || null })
          .eq("id", tId);
        if (uErr) throw uErr;
        await supabase.from("workout_template_exercise").delete().eq("template_id", tId);
      }

      for (let i = 0; i < exercises.length; i++) {
        const ex = exercises[i];
        const { data: newEx, error: exErr } = await supabase
          .from("workout_template_exercise")
          .insert({
            template_id: tId,
            exercise_name: ex.name.trim(),
            sort_order: i,
            notes: ex.notes.trim() || null,
          })
          .select()
          .single();
        if (exErr) throw exErr;

        const setsPayload = ex.sets.map((s, idx) => ({
          template_exercise_id: newEx.id,
          set_no: idx + 1,
          target_weight: parseFloat(s.weight) || null,
          target_reps: parseInt(s.reps) || null,
        }));
        const { error: sErr } = await supabase
          .from("workout_template_set")
          .insert(setsPayload);
        if (sErr) throw sErr;
      }

      v2Toast.success("Template saved");
      setView("list");
      await loadData();
    } catch {
      v2Toast.error("Failed to save template");
    } finally {
      setSaving(false);
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTpl || !scheduleDate) return;
    setSaving(true);
    try {
      const { error: err } = await supabase.from("scheduled_workout").insert({
        template_id: scheduleTpl.id,
        scheduled_date: scheduleDate,
        status: "planned",
      });
      if (err) throw err;
      v2Toast.success(`Scheduled "${scheduleTpl.name}"`);
      setScheduleTpl(null);
      await loadData();
    } catch {
      v2Toast.error("Could not schedule workout");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from("workout_template")
        .delete()
        .eq("id", deleteTarget.id);
      if (err) throw err;
      v2Toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await loadData();
    } catch {
      v2Toast.error("Could not delete template");
    } finally {
      setSaving(false);
    }
  };

  const templateMap = new Map(templates.map((t) => [t.id, t.name]));

  return (
    <V2Page
      title="Workouts"
      breadcrumb="Body"
      actions={
        view === "list" ? (
          <Button size="sm" variant="primary" onClick={startNewTemplate}>
            <Plus className="w-3.5 h-3.5" />
            New template
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setView("list")}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" loading={saving} onClick={handleSaveTemplate}>
              <Save className="w-3.5 h-3.5" />
              Save template
            </Button>
          </div>
        )
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <WorkoutRouteTabs />

        {view === "list" ? (
          <>
            {scheduled.length > 0 && (
              <Card>
                <CardHeader title="Upcoming schedule" overline={`${scheduled.length} planned`} />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {scheduled.map((s) => (
                    <Tile key={s.id} className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-ink truncate">
                          {templateMap.get(s.template_id) || "Workout"}
                        </div>
                        <div className="text-[12px] text-subtle">
                          {formatDate(s.scheduled_date, { weekday: true })}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          router.push(
                            `/v2/workout/logger?template=${s.template_id}&schedule_id=${s.id}`
                          )
                        }
                      >
                        <Play className="w-3 h-3" />
                        Start
                      </Button>
                    </Tile>
                  ))}
                </div>
              </Card>
            )}

            {templates.length === 0 ? (
              <Card className="py-10 text-center">
                <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <p className="text-[15px] font-semibold text-ink">No workout templates yet</p>
                <p className="text-[13px] text-subtle mt-1">
                  Build repeatable routines like Push, Pull, or Legs for one-tap logging.
                </p>
                <div className="mt-4">
                  <Button size="sm" variant="primary" onClick={startNewTemplate}>
                    Create template
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {templates.map((t) => (
                  <Card key={t.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-ink truncate">
                          {t.name}
                        </h3>
                        {t.description && (
                          <p className="text-[12px] text-subtle mt-0.5 line-clamp-2">
                            {t.description}
                          </p>
                        )}
                      </div>
                      <Pill variant="neutral">Template</Pill>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-line-soft">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => router.push(`/v2/workout/logger?template=${t.id}`)}
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start workout
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setScheduleTpl(t);
                          setScheduleDate(todayISO());
                        }}
                      >
                        <CalendarDays className="w-3.5 h-3.5" />
                        Schedule
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEditor(t)}>
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label={`Delete ${t.name}`}
                        onClick={() => setDeleteTarget(t)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <Card className="space-y-4">
            <CardHeader
              title={editingId ? "Edit template" : "New workout template"}
              overline="Routine builder"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Template name" required>
                <Input
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  placeholder="e.g. Upper Body Strength"
                />
              </Field>
              <Field label="Description">
                <Input
                  value={tplDesc}
                  onChange={(e) => setTplDesc(e.target.value)}
                  placeholder="Optional focus note"
                />
              </Field>
            </div>

            <div className="space-y-3">
              {exercises.map((ex, eIdx) => (
                <Tile key={ex.id} className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Input
                      value={ex.name}
                      onChange={(e) =>
                        setExercises((p) =>
                          p.map((x, i) => (i === eIdx ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder={`Exercise ${eIdx + 1}`}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        setExercises((p) =>
                          p.map((x, i) =>
                            i === eIdx
                              ? { ...x, sets: [...x.sets, { weight: "", reps: "" }] }
                              : x
                          )
                        )
                      }
                    >
                      + Set
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={exercises.length <= 1}
                      onClick={() =>
                        setExercises((p) => p.filter((_, i) => i !== eIdx))
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </div>

                  <div className="space-y-1.5">
                    {ex.sets.map((s, sIdx) => (
                      <div key={sIdx} className="flex items-center gap-2">
                        <span className="text-[12px] text-subtle w-6">#{sIdx + 1}</span>
                        <Input
                          value={s.weight}
                          onChange={(e) =>
                            setExercises((p) =>
                              p.map((x, i) =>
                                i === eIdx
                                  ? {
                                      ...x,
                                      sets: x.sets.map((st, si) =>
                                        si === sIdx
                                          ? { ...st, weight: e.target.value }
                                          : st
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                          placeholder="Target kg"
                        />
                        <Input
                          value={s.reps}
                          onChange={(e) =>
                            setExercises((p) =>
                              p.map((x, i) =>
                                i === eIdx
                                  ? {
                                      ...x,
                                      sets: x.sets.map((st, si) =>
                                        si === sIdx
                                          ? { ...st, reps: e.target.value }
                                          : st
                                      ),
                                    }
                                  : x
                              )
                            )
                          }
                          placeholder="Target reps"
                        />
                      </div>
                    ))}
                  </div>
                  <Textarea
                    value={ex.notes}
                    onChange={(e) =>
                      setExercises((p) =>
                        p.map((x, i) =>
                          i === eIdx ? { ...x, notes: e.target.value } : x
                        )
                      )
                    }
                    placeholder="Notes..."
                    rows={1}
                  />
                </Tile>
              ))}
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  setExercises((p) => [
                    ...p,
                    {
                      id: crypto.randomUUID(),
                      name: "",
                      notes: "",
                      sets: [{ weight: "", reps: "" }],
                    },
                  ])
                }
              >
                <Plus className="w-3.5 h-3.5" />
                Add exercise
              </Button>
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={!!scheduleTpl}
        onClose={() => setScheduleTpl(null)}
        title={scheduleTpl ? `Schedule · ${scheduleTpl.name}` : "Schedule workout"}
      >
        <form onSubmit={handleSchedule} className="space-y-3.5">
          <Field label="Target date" required>
            <DateInput
              value={scheduleDate}
              min={todayISO()}
              onChange={(e) => setScheduleDate(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setScheduleTpl(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Schedule workout
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTemplate}
        title="Delete template"
        body={deleteTarget ? `Delete template "${deleteTarget.name}"?` : ""}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
