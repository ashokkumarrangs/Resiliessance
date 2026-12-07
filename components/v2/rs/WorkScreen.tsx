"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format, isToday, parseISO, startOfDay } from "date-fns";
import {
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  FolderPlus,
  Notebook,
  Plus,
  Repeat,
  Star,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  calculateNextOccurrence,
  processTaskDeadlines,
} from "@/lib/task-recurrence";
import {
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  KpiTile,
  Pill,
  ResponsiveModal,
  RouteTabs,
  Select,
  Stepper,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { TaskCompletionModal } from "@/components/v2/rs/TaskCompletionModal";
import { formatDate, todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

export type WorkViewMode = "today" | "notes" | "project";

interface ActionProject {
  id: string;
  name: string;
  sort_order?: number;
}

interface ActionTask {
  id: string;
  text: string;
  project_id: string | null;
  completed: boolean;
  completed_at?: string | null;
  is_today?: boolean;
  is_high_priority?: boolean;
  due_date?: string | null;
  due?: string | null;
  notes?: string | null;
  sort_order?: number;
  recurrence_type?: string | null;
  recurrence_interval?: number | null;
  recurrence_days?: number[] | null;
  recurrence_anchor?: string | null;
}

const NOTES_KEY = "__notes__";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WorkScreen({
  mode,
  projectId,
}: {
  mode: WorkViewMode;
  projectId?: string;
}) {
  const router = useRouter();
  const [projects, setProjects] = useState<ActionProject[]>([]);
  const [allTasks, setAllTasks] = useState<ActionTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [showDone, setShowDone] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");
  const [completingTask, setCompletingTask] = useState<ActionTask | null>(null);

  // Project create/delete
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [deleteProjectConfirm, setDeleteProjectConfirm] = useState(false);

  // Task edit modal
  const [editingTask, setEditingTask] = useState<ActionTask | null>(null);
  const [editText, setEditText] = useState("");
  const [editProjectId, setEditProjectId] = useState<string>("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editRecurrence, setEditRecurrence] = useState("none");
  const [editInterval, setEditInterval] = useState(1);
  const [editDays, setEditDays] = useState<number[]>([]);
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ActionTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: projData, error: pErr }, { data: taskData, error: tErr }] =
        await Promise.all([
          supabase.from("action_projects").select("*").order("sort_order"),
          supabase.from("action_tasks").select("*").order("sort_order"),
        ]);
      if (pErr) throw pErr;
      if (tErr) throw tErr;

      const processed = await processTaskDeadlines(
        taskData || [],
        true,
        async (id, updates) => {
          await supabase.from("action_tasks").update(updates).eq("id", id);
        }
      );

      setProjects(projData || []);
      setAllTasks(processed as ActionTask[]);
    } catch {
      setError(true);
      v2Toast.error("Could not load work projects");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { __today__: 0, [NOTES_KEY]: 0 };
    allTasks.forEach((t) => {
      if (t.completed) return;
      if (t.is_today) map.__today__++;
      const pid = t.project_id || NOTES_KEY;
      map[pid] = (map[pid] || 0) + 1;
    });
    return map;
  }, [allTasks]);

  const currentProject = useMemo(
    () => projects.find((p) => p.id === projectId) || null,
    [projects, projectId]
  );

  const visibleTasks = useMemo(() => {
    return allTasks
      .filter((t) => {
        if (!showDone && t.completed) return false;
        if (mode === "today") return Boolean(t.is_today);
        if (mode === "notes") return t.project_id === null;
        return t.project_id === projectId;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (!!a.is_high_priority !== !!b.is_high_priority) {
          return a.is_high_priority ? -1 : 1;
        }
        return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      });
  }, [allTasks, mode, projectId, showDone]);

  const routeTabs = useMemo(
    () => [
      {
        href: "/v2/squareshift/today",
        label: "Today",
        count: counts.__today__,
        matchExact: true,
      },
      {
        href: "/v2/squareshift/notes",
        label: "Notes",
        count: counts[NOTES_KEY] || 0,
        matchExact: true,
      },
      ...projects.map((p) => ({
        href: `/v2/squareshift/${p.id}`,
        label: p.name,
        count: counts[p.id] || 0,
        matchExact: true,
      })),
    ],
    [projects, counts]
  );

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean) return;
    try {
      const payload = {
        id: crypto.randomUUID(),
        text: clean,
        project_id: mode === "project" ? projectId || null : null,
        completed: false,
        is_today: mode === "today",
        is_high_priority: false,
        sort_order: visibleTasks.length,
      };
      const { error: insErr } = await supabase.from("action_tasks").insert(payload);
      if (insErr) throw insErr;
      setNewTaskText("");
      v2Toast.success("Work item added");
      await loadData();
    } catch {
      v2Toast.error("Could not add work item");
    }
  };

  const executeStatusChange = async (
    task: ActionTask,
    completed: boolean,
    completedAt: string | null
  ) => {
    try {
      let clonedId: string | null = null;
      if (completed && task.recurrence_type && task.recurrence_type !== "none") {
        const nextDate = calculateNextOccurrence(task.due_date || task.due, {
          recurrenceType: task.recurrence_type as any,
          recurrenceInterval: task.recurrence_interval || 1,
          recurrenceDays: task.recurrence_days,
          recurrenceAnchor: task.recurrence_anchor,
        });
        if (nextDate) {
          const nextDue = format(nextDate, "yyyy-MM-dd");
          clonedId = crypto.randomUUID();
          await supabase.from("action_tasks").insert({
            id: clonedId,
            text: task.text,
            project_id: task.project_id,
            completed: false,
            sort_order: (task.sort_order ?? 0) + 1,
            is_today: nextDue === todayISO(),
            is_high_priority: task.is_high_priority || false,
            due_date: nextDue,
            due: nextDue,
            notes: task.notes || null,
            recurrence_type: task.recurrence_type,
            recurrence_interval: task.recurrence_interval,
            recurrence_days: task.recurrence_days,
            recurrence_anchor: task.recurrence_anchor,
          });
        }
        await supabase
          .from("action_tasks")
          .update({
            completed: true,
            completed_at: completedAt,
            recurrence_type: "none",
            recurrence_interval: null,
            recurrence_days: null,
            recurrence_anchor: null,
          })
          .eq("id", task.id);
      } else {
        const { error: upErr } = await supabase
          .from("action_tasks")
          .update({ completed, completed_at: completedAt })
          .eq("id", task.id);
        if (upErr) throw upErr;
      }

      if (completed && completedAt) {
        try {
          const dt = new Date(completedAt);
          await supabase.from("activity_logs").insert({
            activity_name: `Work completed: ${task.text}`,
            category: "Work",
            date: format(dt, "yyyy-MM-dd"),
            time: format(dt, "HH:mm"),
            notes: task.notes || null,
          });
        } catch {
          // best-effort
        }
      }

      await loadData();
      if (completed) {
        v2Toast.success(`Completed "${task.text}"`, async () => {
          await supabase
            .from("action_tasks")
            .update({ completed: false, completed_at: null })
            .eq("id", task.id);
          if (clonedId) {
            await supabase.from("action_tasks").delete().eq("id", clonedId);
          }
          await loadData();
        });
      }
    } catch {
      v2Toast.error("Could not update work item");
    }
  };

  const toggleFlag = async (
    task: ActionTask,
    field: "is_today" | "is_high_priority",
    val: boolean
  ) => {
    const { error: err } = await supabase
      .from("action_tasks")
      .update({ [field]: val })
      .eq("id", task.id);
    if (!err) {
      setAllTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, [field]: val } : t))
      );
    }
  };

  const moveTask = async (task: ActionTask, dir: -1 | 1) => {
    const idx = visibleTasks.findIndex((t) => t.id === task.id);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= visibleTasks.length) return;
    const other = visibleTasks[swapIdx];
    const orderA = task.sort_order ?? idx;
    const orderB = other.sort_order ?? swapIdx;
    await Promise.all([
      supabase.from("action_tasks").update({ sort_order: orderB }).eq("id", task.id),
      supabase.from("action_tasks").update({ sort_order: orderA }).eq("id", other.id),
    ]);
    await loadData();
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newProjectName.trim();
    if (!clean) return;
    setSavingProject(true);
    try {
      const id = crypto.randomUUID();
      const { error: pErr } = await supabase.from("action_projects").insert({
        id,
        name: clean,
        sort_order: projects.length,
      });
      if (pErr) throw pErr;
      setNewProjectName("");
      setProjectModalOpen(false);
      v2Toast.success(`Created project "${clean}"`);
      router.push(`/v2/squareshift/${id}`);
    } catch {
      v2Toast.error("Could not create project");
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!currentProject) return;
    setSavingProject(true);
    try {
      await supabase
        .from("action_tasks")
        .update({ project_id: null })
        .eq("project_id", currentProject.id);
      const { error: dErr } = await supabase
        .from("action_projects")
        .delete()
        .eq("id", currentProject.id);
      if (dErr) throw dErr;
      v2Toast.success(`Deleted "${currentProject.name}". Tasks moved to Notes.`);
      setDeleteProjectConfirm(false);
      router.push("/v2/squareshift/today");
    } catch {
      v2Toast.error("Failed to delete project");
    } finally {
      setSavingProject(false);
    }
  };

  const openEditTask = (t: ActionTask) => {
    setEditingTask(t);
    setEditText(t.text);
    setEditProjectId(t.project_id || "");
    setEditDueDate(t.due_date || t.due || "");
    setEditRecurrence(t.recurrence_type || "none");
    setEditInterval(t.recurrence_interval || 1);
    setEditDays(t.recurrence_days || []);
    setEditNotes(t.notes || "");
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editText.trim()) return;
    setSavingEdit(true);
    try {
      const updates: Record<string, any> = {
        text: editText.trim(),
        project_id: editProjectId || null,
        due_date: editDueDate || null,
        due: editDueDate || null,
        recurrence_type: editRecurrence === "none" ? null : editRecurrence,
        recurrence_interval: editRecurrence === "interval" ? editInterval : null,
        recurrence_days:
          editRecurrence === "weekly" || editRecurrence === "custom_days"
            ? editDays
            : null,
        notes: editNotes.trim() || null,
      };
      if (editDueDate && isToday(parseISO(editDueDate))) {
        updates.is_today = true;
      }
      const { error: uErr } = await supabase
        .from("action_tasks")
        .update(updates)
        .eq("id", editingTask.id);
      if (uErr) throw uErr;
      v2Toast.success("Work item updated");
      setEditingTask(null);
      await loadData();
    } catch {
      v2Toast.error("Failed to save changes");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error: dErr } = await supabase
        .from("action_tasks")
        .delete()
        .eq("id", deleteTarget.id);
      if (dErr) throw dErr;
      v2Toast.success("Work item deleted");
      setDeleteTarget(null);
      await loadData();
    } catch {
      v2Toast.error("Could not delete item");
    } finally {
      setDeleting(false);
    }
  };

  const pageTitle =
    mode === "today"
      ? "Work · Today"
      : mode === "notes"
      ? "Work · Notes"
      : `Work · ${currentProject?.name || "Project"}`;

  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects]
  );

  return (
    <V2Page
      title={pageTitle}
      breadcrumb="Routines"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={showDone ? "secondary" : "ghost"}
            onClick={() => setShowDone((v) => !v)}
          >
            {showDone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showDone ? "Hide done" : "Show done"}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setProjectModalOpen(true)}
          >
            <FolderPlus className="w-3.5 h-3.5" />
            New project
          </Button>
          {mode === "project" && currentProject && (
            <Button
              size="sm"
              variant="danger-soft"
              onClick={() => setDeleteProjectConfirm(true)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <RouteTabs items={routeTabs} aria-label="Work streams" />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Today" value={counts.__today__} />
          <KpiTile label="Unfiled notes" value={counts[NOTES_KEY] || 0} />
          <KpiTile label="Projects" value={projects.length} />
          <KpiTile
            label="Total open"
            value={allTasks.filter((t) => !t.completed).length}
          />
        </div>

        <Card size="sm">
          <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[200px]">
              <Input
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                placeholder={
                  mode === "today"
                    ? "Add work focus for Today..."
                    : mode === "notes"
                    ? "Jot quick work note or task..."
                    : `Add task to ${currentProject?.name || "project"}...`
                }
              />
            </div>
            <Button type="submit" variant="primary" size="sm">
              <Plus className="w-3.5 h-3.5" />
              Add item
            </Button>
          </form>
        </Card>

        {visibleTasks.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              {mode === "notes" ? (
                <Notebook className="w-5 h-5" />
              ) : (
                <Briefcase className="w-5 h-5" />
              )}
            </div>
            <p className="text-[15px] font-semibold text-ink">No work items here</p>
            <p className="text-[13px] text-subtle mt-1">
              Add a task above or toggle &ldquo;Show done&rdquo;.
            </p>
          </Card>
        ) : (
          <Card size="sm" className="divide-y divide-line-soft">
            {visibleTasks.map((t, idx) => {
              const dueStr = t.due_date || t.due;
              const isOverdue =
                !t.completed && dueStr && parseISO(dueStr) < startOfDay(new Date());
              const projName = t.project_id ? projectMap.get(t.project_id) : null;

              return (
                <div
                  key={t.id}
                  className={cn(
                    "px-3.5 py-2.5 flex items-start justify-between gap-2.5",
                    t.completed && "opacity-65"
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="pt-0.5">
                      <Checkbox
                        round
                        checked={t.completed}
                        onCheckedChange={() => {
                          if (t.completed) {
                            executeStatusChange(t, false, null);
                          } else {
                            setCompletingTask(t);
                          }
                        }}
                        aria-label={`Complete ${t.text}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={cn(
                            "text-[14px] font-medium text-ink",
                            t.completed && "line-through text-subtle"
                          )}
                        >
                          {t.text}
                        </span>
                        {projName && mode !== "project" && (
                          <Pill variant="acc">{projName}</Pill>
                        )}
                        {t.is_high_priority && (
                          <Pill variant="err" icon={<Flame className="w-3 h-3" />}>
                            Priority
                          </Pill>
                        )}
                        {dueStr && (
                          <Pill
                            variant={isOverdue ? "err" : "neutral"}
                            icon={<Calendar className="w-3 h-3" />}
                          >
                            {formatDate(dueStr)}
                          </Pill>
                        )}
                        {t.recurrence_type && t.recurrence_type !== "none" && (
                          <Pill variant="neutral" icon={<Repeat className="w-3 h-3" />}>
                            {t.recurrence_type}
                          </Pill>
                        )}
                      </div>
                      {t.notes && (
                        <p className="text-[12px] text-subtle mt-0.5 line-clamp-2">
                          {t.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      title="Toggle Today"
                      aria-label="Toggle Today"
                      onClick={() => toggleFlag(t, "is_today", !t.is_today)}
                    >
                      <Star
                        className={cn(
                          "w-3.5 h-3.5",
                          t.is_today ? "text-brand fill-brand" : "text-subtle"
                        )}
                      />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      title="Toggle Priority"
                      aria-label="Toggle Priority"
                      onClick={() =>
                        toggleFlag(t, "is_high_priority", !t.is_high_priority)
                      }
                    >
                      <Flame
                        className={cn(
                          "w-3.5 h-3.5",
                          t.is_high_priority ? "text-rs-danger" : "text-subtle"
                        )}
                      />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={idx === 0}
                      aria-label="Move up"
                      onClick={() => moveTask(t, -1)}
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={idx === visibleTasks.length - 1}
                      aria-label="Move down"
                      onClick={() => moveTask(t, 1)}
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label="Edit item"
                      onClick={() => openEditTask(t)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label="Delete item"
                      onClick={() => setDeleteTarget(t)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </Card>
        )}
      </div>

      {completingTask && (
        <TaskCompletionModal
          open={!!completingTask}
          onClose={() => setCompletingTask(null)}
          taskTitle={completingTask.text}
          dueDate={completingTask.due_date || completingTask.due}
          recurrenceType={completingTask.recurrence_type}
          recurrenceInterval={completingTask.recurrence_interval || 1}
          recurrenceDays={completingTask.recurrence_days}
          recurrenceAnchor={completingTask.recurrence_anchor}
          onConfirm={async (iso) => {
            const target = completingTask;
            setCompletingTask(null);
            await executeStatusChange(target, true, iso);
          }}
        />
      )}

      {/* New project modal */}
      <ResponsiveModal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title="New work project"
      >
        <form onSubmit={handleCreateProject} className="space-y-3.5">
          <Field label="Project name" required>
            <Input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g. Client Portal Launch"
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setProjectModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingProject}>
              Create project
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Edit item modal */}
      <ResponsiveModal
        open={!!editingTask}
        onClose={() => setEditingTask(null)}
        title="Edit work item"
      >
        <form onSubmit={handleSaveTask} className="space-y-3.5">
          <Field label="Title" required>
            <Input
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Project">
              <Select
                value={editProjectId}
                onChange={(e) => setEditProjectId(e.target.value)}
              >
                <option value="">Notes (unassigned)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Due date">
              <DateInput
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Recurrence">
            <Select
              value={editRecurrence}
              onChange={(e) => setEditRecurrence(e.target.value)}
            >
              <option value="none">Does not repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="interval">Every N days</option>
            </Select>
          </Field>
          {editRecurrence === "interval" && (
            <Field label="Repeat every (days)">
              <Stepper value={editInterval} onChange={setEditInterval} min={1} max={365} />
            </Field>
          )}
          {editRecurrence === "weekly" && (
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((w, idx) => {
                const active = editDays.includes(idx);
                return (
                  <Button
                    key={w}
                    size="sm"
                    variant={active ? "primary" : "secondary"}
                    onClick={() =>
                      setEditDays((p) =>
                        active ? p.filter((x) => x !== idx) : [...p, idx]
                      )
                    }
                  >
                    {w}
                  </Button>
                );
              })}
            </div>
          )}
          <Field label="Notes">
            <Textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={3}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditingTask(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingEdit}>
              Save
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete work item"
        body={deleteTarget ? `Delete "${deleteTarget.text}"?` : ""}
        confirmLabel="Delete"
        destructive
        loading={deleting}
      />

      <ConfirmDialog
        open={deleteProjectConfirm}
        onClose={() => setDeleteProjectConfirm(false)}
        onConfirm={handleDeleteProject}
        title="Delete project"
        body={
          currentProject
            ? `Delete project "${currentProject.name}"? Existing tasks will be moved to Work Notes.`
            : ""
        }
        confirmLabel="Delete project"
        destructive
        loading={savingProject}
      />
    </V2Page>
  );
}
