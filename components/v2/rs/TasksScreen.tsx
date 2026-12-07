"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { format, isThisWeek, isToday, parseISO, startOfDay } from "date-fns";
import {
  Bookmark,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Inbox,
  ListTree,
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

export type TaskViewMode = "today" | "week" | "inbox" | "workspace";

export interface PersonalTask {
  id: string;
  parent_id: string | null;
  task: string;
  status: string;
  is_today: boolean;
  is_week: boolean;
  is_high_priority?: boolean;
  is_inbox?: boolean;
  notes?: string | null;
  sort_order?: number;
  due_date?: string | null;
  completed_at?: string | null;
  recurrence_type?: string | null;
  recurrence_interval?: number | null;
  recurrence_days?: number[] | null;
  recurrence_anchor?: string | null;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function TasksScreen({ view }: { view: TaskViewMode }) {
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [showDone, setShowDone] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [addingSubtaskFor, setAddingSubtaskFor] = useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  // Completion modal
  const [completingTask, setCompletingTask] = useState<PersonalTask | null>(null);

  // Edit modal
  const [editingTask, setEditingTask] = useState<PersonalTask | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editRecurrence, setEditRecurrence] = useState("none");
  const [editInterval, setEditInterval] = useState(1);
  const [editDays, setEditDays] = useState<number[]>([]);
  const [editNotes, setEditNotes] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<PersonalTask | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: tErr } = await supabase
        .from("tasks")
        .select("*")
        .order("sort_order", { ascending: true });
      if (tErr) throw tErr;

      const processed = await processTaskDeadlines(
        data || [],
        false,
        async (id, updates) => {
          await supabase.from("tasks").update(updates).eq("id", id);
        }
      );
      setTasks(processed as PersonalTask[]);
    } catch {
      setError(true);
      v2Toast.error("Could not load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => {
    const pending = tasks.filter((t) => t.status !== "Completed");
    return {
      today: pending.filter((t) => t.is_today).length,
      week: pending.filter((t) => t.is_week || t.is_today).length,
      inbox: pending.filter((t) => t.is_inbox).length,
      workspace: pending.filter((t) => !t.parent_id && !t.is_inbox).length,
    };
  }, [tasks]);

  const tabs = useMemo(
    () => [
      { href: "/v2/tasks/today", label: "Today", count: counts.today, matchExact: true },
      { href: "/v2/tasks/week", label: "This week", count: counts.week, matchExact: true },
      { href: "/v2/tasks/inbox", label: "Inbox", count: counts.inbox, matchExact: true },
      {
        href: "/v2/tasks/workspace",
        label: "Workspace",
        count: counts.workspace,
        matchExact: true,
      },
    ],
    [counts]
  );

  const handleAddTask = async (parentId: string | null = null) => {
    const title = parentId ? subtaskTitle.trim() : newTitle.trim();
    if (!title) {
      if (parentId) setAddingSubtaskFor(null);
      return;
    }

    try {
      const siblings = tasks.filter((t) => t.parent_id === parentId);
      const nextSort =
        siblings.length > 0
          ? Math.max(...siblings.map((s) => s.sort_order ?? 0)) + 1
          : 0;

      // Fix IMPLEMENTATION_MAP §6.5 #3: Workspace tasks have is_inbox = false
      const payload: Record<string, any> = {
        id: crypto.randomUUID(),
        parent_id: parentId,
        task: title,
        status: "Pending",
        is_today: !parentId && view === "today",
        is_week: !parentId && (view === "today" || view === "week"),
        is_high_priority: false,
        is_inbox: !parentId && view === "inbox",
        sort_order: nextSort,
      };

      let { data, error: insErr } = await supabase
        .from("tasks")
        .insert(payload)
        .select()
        .single();
      if (insErr && insErr.message?.includes("sort_order")) {
        delete payload.sort_order;
        const retry = await supabase.from("tasks").insert(payload).select().single();
        data = retry.data;
        insErr = retry.error;
      }
      if (insErr) throw insErr;

      if (data) setTasks((prev) => [...prev, data]);
      if (parentId) {
        setSubtaskTitle("");
        setAddingSubtaskFor(null);
        setCollapsed((prev) => {
          const n = new Set(prev);
          n.delete(parentId);
          return n;
        });
      } else {
        setNewTitle("");
      }
      v2Toast.success(parentId ? "Subtask added" : "Task added");
    } catch {
      v2Toast.error("Could not add task");
    }
  };

  const executeStatusChange = async (
    task: PersonalTask,
    nextStatus: "Completed" | "Pending",
    completedAt: string | null
  ) => {
    const snapshot = [...tasks];
    try {
      const { error: upErr } = await supabase
        .from("tasks")
        .update({ status: nextStatus, completed_at: completedAt })
        .eq("id", task.id);
      if (upErr) throw upErr;

      let clonedId: string | null = null;
      if (
        nextStatus === "Completed" &&
        task.recurrence_type &&
        task.recurrence_type !== "none"
      ) {
        const nextDate = calculateNextOccurrence(task.due_date, {
          recurrenceType: task.recurrence_type as any,
          recurrenceInterval: task.recurrence_interval || 1,
          recurrenceDays: task.recurrence_days,
          recurrenceAnchor: task.recurrence_anchor,
        });
        if (nextDate) {
          const nextDueStr = format(nextDate, "yyyy-MM-dd");
          clonedId = crypto.randomUUID();
          await supabase.from("tasks").insert({
            id: clonedId,
            parent_id: task.parent_id,
            task: task.task,
            status: "Pending",
            is_today: nextDueStr === todayISO(),
            is_week: isThisWeek(nextDate, { weekStartsOn: 1 }) || nextDueStr === todayISO(),
            is_high_priority: task.is_high_priority || false,
            is_inbox: task.is_inbox || false,
            notes: task.notes || null,
            sort_order: (task.sort_order ?? 0) + 1,
            due_date: nextDueStr,
            recurrence_type: task.recurrence_type,
            recurrence_interval: task.recurrence_interval,
            recurrence_days: task.recurrence_days,
            recurrence_anchor: task.recurrence_anchor,
          });
        }
      }

      if (nextStatus === "Completed" && completedAt) {
        try {
          const dt = new Date(completedAt);
          await supabase.from("activity_logs").insert({
            activity_name: `Completed: ${task.task}`,
            category: "Tasks",
            date: format(dt, "yyyy-MM-dd"),
            time: format(dt, "HH:mm"),
            notes: task.notes || null,
          });
        } catch {
          // best-effort timeline log
        }
      }

      await loadTasks();

      if (nextStatus === "Completed") {
        v2Toast.success(`Completed "${task.task}"`, async () => {
          await supabase
            .from("tasks")
            .update({ status: "Pending", completed_at: null })
            .eq("id", task.id);
          if (clonedId) {
            await supabase.from("tasks").delete().eq("id", clonedId);
          }
          await loadTasks();
        });
      } else {
        v2Toast.success(`Reopened "${task.task}"`);
      }
    } catch {
      setTasks(snapshot);
      v2Toast.error("Could not update task status");
    }
  };

  const toggleFlag = async (
    task: PersonalTask,
    field: "is_today" | "is_week" | "is_high_priority" | "is_inbox",
    val: boolean
  ) => {
    try {
      const updates: Record<string, any> = { [field]: val };
      if (field === "is_today" && val) {
        updates.is_week = true;
        updates.is_inbox = false;
      }
      if (field === "is_week" && val) {
        updates.is_inbox = false;
      }
      const { error: err } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", task.id);
      if (err) throw err;
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, ...updates } : t)));
    } catch {
      v2Toast.error("Could not update task");
    }
  };

  const moveTask = async (task: PersonalTask, dir: -1 | 1, siblings: PersonalTask[]) => {
    const idx = siblings.findIndex((s) => s.id === task.id);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= siblings.length) return;
    const other = siblings[swapIdx];
    const orderA = task.sort_order ?? idx;
    const orderB = other.sort_order ?? swapIdx;
    await Promise.all([
      supabase.from("tasks").update({ sort_order: orderB }).eq("id", task.id),
      supabase.from("tasks").update({ sort_order: orderA }).eq("id", other.id),
    ]);
    await loadTasks();
  };

  const openEditModal = (t: PersonalTask) => {
    setEditingTask(t);
    setEditTitle(t.task || "");
    setEditDueDate(t.due_date || "");
    setEditRecurrence(t.recurrence_type || "none");
    setEditInterval(t.recurrence_interval || 1);
    setEditDays(t.recurrence_days || []);
    setEditNotes(t.notes || "");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask || !editTitle.trim()) return;
    setSavingEdit(true);
    try {
      const updates: Record<string, any> = {
        task: editTitle.trim(),
        due_date: editDueDate || null,
        recurrence_type: editRecurrence === "none" ? null : editRecurrence,
        recurrence_interval: editRecurrence === "interval" ? editInterval : null,
        recurrence_days: editRecurrence === "weekly" || editRecurrence === "custom_days" ? editDays : null,
        notes: editNotes.trim() || null,
      };
      if (editDueDate) {
        const parsed = parseISO(editDueDate);
        if (isToday(parsed)) {
          updates.is_today = true;
          updates.is_week = true;
        }
      }
      const { error: err } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", editingTask.id);
      if (err) throw err;
      v2Toast.success("Task updated");
      setEditingTask(null);
      await loadTasks();
    } catch {
      v2Toast.error("Failed to save task changes");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      // Collect target + descendants
      const ids = new Set<string>([deleteTarget.id]);
      let added = true;
      while (added) {
        added = false;
        tasks.forEach((t) => {
          if (t.parent_id && ids.has(t.parent_id) && !ids.has(t.id)) {
            ids.add(t.id);
            added = true;
          }
        });
      }
      const { error: delErr } = await supabase
        .from("tasks")
        .delete()
        .in("id", Array.from(ids));
      if (delErr) throw delErr;
      v2Toast.success("Task deleted");
      setDeleteTarget(null);
      await loadTasks();
    } catch {
      v2Toast.error("Could not delete task");
    } finally {
      setDeleting(false);
    }
  };

  // Filtered list for Today / Week / Inbox views
  const flatVisible = useMemo(() => {
    if (view === "workspace") return [];
    const base = tasks.filter((t) => {
      if (!showDone && t.status === "Completed") return false;
      if (view === "today") return t.is_today;
      if (view === "week") return t.is_week || t.is_today;
      if (view === "inbox") return t.is_inbox && !t.parent_id;
      return true;
    });
    return [...base].sort((a, b) => {
      const aDone = a.status === "Completed" ? 1 : 0;
      const bDone = b.status === "Completed" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      if (!!a.is_high_priority !== !!b.is_high_priority) {
        return a.is_high_priority ? -1 : 1;
      }
      return (a.sort_order ?? 0) - (b.sort_order ?? 0);
    });
  }, [tasks, view, showDone]);

  const getWorkspaceChildren = useCallback(
    (parentId: string | null) => {
      return tasks
        .filter((t) => {
          if (t.parent_id !== parentId) return false;
          if (!parentId && t.is_inbox) return false;
          if (!showDone && t.status === "Completed") return false;
          return true;
        })
        .sort((a, b) => {
          const aDone = a.status === "Completed" ? 1 : 0;
          const bDone = b.status === "Completed" ? 1 : 0;
          if (aDone !== bDone) return aDone - bDone;
          return (a.sort_order ?? 0) - (b.sort_order ?? 0);
        });
    },
    [tasks, showDone]
  );

  const renderTaskRow = (
    task: PersonalTask,
    siblings: PersonalTask[],
    idx: number,
    depth = 0
  ): React.ReactNode => {
    const isCompleted = task.status === "Completed";
    const children =
      view === "workspace" ? getWorkspaceChildren(task.id) : [];
    const hasChildren = children.length > 0;
    const isCollapsed = collapsed.has(task.id);
    const isOverdue =
      !isCompleted &&
      task.due_date &&
      parseISO(task.due_date) < startOfDay(new Date());

    return (
      <div key={task.id} className={cn(depth > 0 && "pl-5 border-l border-line-soft ml-3")}>
        <div
          className={cn(
            "px-3.5 py-2.5 flex items-start justify-between gap-2.5 rounded-[var(--rs-r-md)] hover:bg-surface-2 transition-colors",
            isCompleted && "opacity-65"
          )}
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {view === "workspace" && (
              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => {
                    const n = new Set(prev);
                    if (n.has(task.id)) n.delete(task.id);
                    else n.add(task.id);
                    return n;
                  })
                }
                className={cn(
                  "mt-0.5 w-5 h-5 flex items-center justify-center rounded bg-transparent border-0 text-subtle cursor-pointer",
                  !hasChildren && "invisible"
                )}
                aria-label={isCollapsed ? "Expand subtasks" : "Collapse subtasks"}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            <div className="pt-0.5">
              <Checkbox
                round
                checked={isCompleted}
                onCheckedChange={() => {
                  if (isCompleted) {
                    executeStatusChange(task, "Pending", null);
                  } else {
                    setCompletingTask(task);
                  }
                }}
                aria-label={`Complete ${task.task}`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className={cn(
                    "text-[14px] font-medium text-ink",
                    isCompleted && "line-through text-subtle"
                  )}
                >
                  {task.task}
                </span>
                {task.is_high_priority && (
                  <Pill variant="err" icon={<Flame className="w-3 h-3" />}>
                    Priority
                  </Pill>
                )}
                {task.due_date && (
                  <Pill
                    variant={isOverdue ? "err" : "neutral"}
                    icon={<Calendar className="w-3 h-3" />}
                  >
                    {formatDate(task.due_date)}
                  </Pill>
                )}
                {task.recurrence_type && task.recurrence_type !== "none" && (
                  <Pill variant="acc" icon={<Repeat className="w-3 h-3" />}>
                    {task.recurrence_type}
                  </Pill>
                )}
              </div>
              {task.notes && (
                <p className="text-[12px] text-subtle mt-0.5 line-clamp-2">{task.notes}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 flex-wrap">
            <Button
              size="sm"
              icon
              variant="ghost"
              title="Toggle Today"
              aria-label="Toggle Today"
              onClick={() => toggleFlag(task, "is_today", !task.is_today)}
            >
              <Star
                className={cn(
                  "w-3.5 h-3.5",
                  task.is_today ? "text-brand fill-brand" : "text-subtle"
                )}
              />
            </Button>
            <Button
              size="sm"
              icon
              variant="ghost"
              title="Toggle This week"
              aria-label="Toggle This week"
              onClick={() => toggleFlag(task, "is_week", !task.is_week)}
            >
              <Bookmark
                className={cn(
                  "w-3.5 h-3.5",
                  task.is_week ? "text-rs-success fill-[var(--rs-success)]" : "text-subtle"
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
                toggleFlag(task, "is_high_priority", !task.is_high_priority)
              }
            >
              <Flame
                className={cn(
                  "w-3.5 h-3.5",
                  task.is_high_priority ? "text-rs-danger" : "text-subtle"
                )}
              />
            </Button>
            {view === "workspace" && (
              <Button
                size="sm"
                icon
                variant="ghost"
                title="Add subtask"
                aria-label="Add subtask"
                onClick={() => {
                  setAddingSubtaskFor(task.id);
                  setSubtaskTitle("");
                }}
              >
                <Plus className="w-3.5 h-3.5" />
              </Button>
            )}
            <Button
              size="sm"
              icon
              variant="ghost"
              disabled={idx === 0}
              aria-label="Move up"
              onClick={() => moveTask(task, -1, siblings)}
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              icon
              variant="ghost"
              disabled={idx === siblings.length - 1}
              aria-label="Move down"
              onClick={() => moveTask(task, 1, siblings)}
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              icon
              variant="ghost"
              aria-label="Edit task"
              onClick={() => openEditModal(task)}
            >
              <Edit3 className="w-3.5 h-3.5" />
            </Button>
            <Button
              size="sm"
              icon
              variant="ghost"
              aria-label="Delete task"
              onClick={() => setDeleteTarget(task)}
            >
              <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
            </Button>
          </div>
        </div>

        {addingSubtaskFor === task.id && (
          <div className="pl-10 pr-3 py-2 flex items-center gap-2">
            <div className="flex-1 max-w-[320px]">
              <Input
                value={subtaskTitle}
                onChange={(e) => setSubtaskTitle(e.target.value)}
                placeholder="Subtask title..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddTask(task.id);
                }}
              />
            </div>
            <Button size="sm" variant="primary" onClick={() => handleAddTask(task.id)}>
              Add
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setAddingSubtaskFor(null)}
            >
              Cancel
            </Button>
          </div>
        )}

        {!isCollapsed &&
          hasChildren &&
          children.map((ch, cIdx) => renderTaskRow(ch, children, cIdx, depth + 1))}
      </div>
    );
  };

  const rootWorkspaceTasks = useMemo(
    () => (view === "workspace" ? getWorkspaceChildren(null) : []),
    [view, getWorkspaceChildren]
  );

  const visibleList = view === "workspace" ? rootWorkspaceTasks : flatVisible;

  return (
    <V2Page
      title="Tasks"
      breadcrumb="Routines"
      actions={
        <Button
          size="sm"
          variant={showDone ? "secondary" : "ghost"}
          onClick={() => setShowDone((v) => !v)}
        >
          {showDone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showDone ? "Hide completed" : "Show completed"}
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadTasks}
    >
      <div className="space-y-4">
        <RouteTabs items={tabs} aria-label="Task lists" />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Today" value={counts.today} />
          <KpiTile label="This week" value={counts.week} />
          <KpiTile label="Inbox" value={counts.inbox} />
          <KpiTile label="Workspace projects" value={counts.workspace} />
        </div>

        {/* Quick-add bar */}
        <Card size="sm">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddTask(null);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="flex-1 min-w-[200px]">
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={
                  view === "inbox"
                    ? "Capture task into Inbox..."
                    : view === "today"
                    ? "Add a task for Today..."
                    : view === "week"
                    ? "Add a task for This week..."
                    : "Add a Workspace task..."
                }
              />
            </div>
            <Button type="submit" variant="primary" size="sm">
              <Plus className="w-3.5 h-3.5" />
              Add task
            </Button>
          </form>
        </Card>

        {visibleList.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              {view === "inbox" ? (
                <Inbox className="w-5 h-5" />
              ) : view === "workspace" ? (
                <ListTree className="w-5 h-5" />
              ) : (
                <CheckSquare className="w-5 h-5" />
              )}
            </div>
            <p className="text-[15px] font-semibold text-ink">
              {showDone ? "No tasks in this view" : "Nothing pending here"}
            </p>
            <p className="text-[13px] text-subtle mt-1">
              Add a task above or toggle &ldquo;Show completed&rdquo; to inspect finished items.
            </p>
          </Card>
        ) : (
          <Card size="sm" className="divide-y divide-line-soft">
            {visibleList.map((t, idx) => renderTaskRow(t, visibleList, idx, 0))}
          </Card>
        )}
      </div>

      {completingTask && (
        <TaskCompletionModal
          open={!!completingTask}
          onClose={() => setCompletingTask(null)}
          taskTitle={completingTask.task}
          dueDate={completingTask.due_date}
          recurrenceType={completingTask.recurrence_type}
          recurrenceInterval={completingTask.recurrence_interval || 1}
          recurrenceDays={completingTask.recurrence_days}
          recurrenceAnchor={completingTask.recurrence_anchor}
          onConfirm={async (iso) => {
            const target = completingTask;
            setCompletingTask(null);
            await executeStatusChange(target, "Completed", iso);
          }}
        />
      )}

      <ResponsiveModal
        open={!!editingTask}
        onClose={() => setEditingTask(null)}
        title="Edit task"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5">
          <Field label="Task title" required>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Due date">
              <DateInput
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
              />
            </Field>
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
          </div>

          {editRecurrence === "interval" && (
            <Field label="Repeat every (days)">
              <Stepper value={editInterval} onChange={setEditInterval} min={1} max={365} />
            </Field>
          )}

          {editRecurrence === "weekly" && (
            <Field label="Weekdays">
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
            </Field>
          )}

          <Field label="Notes">
            <Textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              rows={3}
              placeholder="Optional notes or links"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditingTask(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={savingEdit}>
              Save changes
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteTask}
        title="Delete task"
        body={
          deleteTarget
            ? `Delete "${deleteTarget.task}" and any subtasks under it?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={deleting}
      />
    </V2Page>
  );
}
