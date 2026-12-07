"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { differenceInDays, endOfMonth, format, startOfMonth } from "date-fns";
import {
  Archive,
  ArrowUpCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Link2,
  Plus,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { invalidateCache } from "@/lib/services/base";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  KpiTile,
  Pill,
  ResponsiveModal,
  Ring,
  RouteTabs,
  Select,
  Stepper,
  Switch,
  Textarea,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatDate, formatDurationHuman, formatMonthYear, formatTime12h, todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

export type SkillsTab = "Focus" | "Plan" | "Archive";

interface SkillItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string | null;
  status: "focus" | "archived" | "queued";
  focus_month: string | null;
  queue_order: number;
  target_sessions_per_month: number;
  created_at: string;
}

interface SkillLog {
  id: string;
  skill_id: string;
  date: string;
  time?: string | null;
  duration_minutes: number;
  notes: string | null;
  mood: "great" | "good" | "okay" | "hard";
  created_at: string;
}

const MOODS: Array<{ value: SkillLog["mood"]; label: string; emoji: string }> = [
  { value: "great", label: "Great", emoji: "🔥" },
  { value: "good", label: "Good", emoji: "💪" },
  { value: "okay", label: "Okay", emoji: "😐" },
  { value: "hard", label: "Hard", emoji: "😓" },
];

const PRESET_ICONS = ["🎯", "📚", "🥊", "🥋", "🎸", "🏊", "🇪🇸", "🎨", "💻", "🏃", "🧘", "🎹", "✍️", "📷", "🌱"];
const SKILL_LINKS_KEY = "resiliessance_skill_habit_links";

function calcStreak(logs: SkillLog[]): number {
  const dates = Array.from(new Set(logs.map((l) => l.date))).sort();
  let best = 0;
  let cur = 0;
  for (let i = 0; i < dates.length; i++) {
    if (
      i === 0 ||
      differenceInDays(new Date(`${dates[i]}T00:00:00`), new Date(`${dates[i - 1]}T00:00:00`)) === 1
    ) {
      cur++;
      best = Math.max(best, cur);
    } else {
      cur = 1;
    }
  }
  return best;
}

export function SkillsScreen({ tab }: { tab: SkillsTab }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [logs, setLogs] = useState<SkillLog[]>([]);
  const [habits, setHabits] = useState<Array<{ id: string; habit_name: string }>>([]);
  const [skillHabitLinks, setSkillHabitLinks] = useState<Record<string, string>>({});
  const [expandedArchive, setExpandedArchive] = useState<Set<string>>(new Set());

  // Log session modal
  const [logTarget, setLogTarget] = useState<SkillItem | null>(null);
  const [logDate, setLogDate] = useState(todayISO());
  const [logTime, setLogTime] = useState("18:00");
  const [logDuration, setLogDuration] = useState(45);
  const [logMood, setLogMood] = useState<SkillLog["mood"]>("good");
  const [logNotes, setLogNotes] = useState("");
  const [selectedHabitId, setSelectedHabitId] = useState("");
  const [creditHabit, setCreditHabit] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add skill modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIcon, setNewIcon] = useState("🎯");
  const [newDesc, setNewDesc] = useState("");
  const [newTarget, setNewTarget] = useState(20);

  // Promote & delete confirm
  const [promoteTarget, setPromoteTarget] = useState<SkillItem | null>(null);
  const [deleteSkillTarget, setDeleteSkillTarget] = useState<SkillItem | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: sData, error: sErr }, { data: lData, error: lErr }, { data: hData }] =
        await Promise.all([
          supabase.from("skill_items").select("*").order("queue_order"),
          supabase.from("skill_logs").select("*").order("date", { ascending: false }),
          supabase
            .from("habit_config")
            .select("id, habit_name")
            .eq("is_paused", false)
            .eq("is_archived", false)
            .eq("is_deleted", false),
        ]);
      if (sErr) throw sErr;
      if (lErr) throw lErr;

      setSkills(sData || []);
      setLogs(lData || []);
      setHabits(hData || []);

      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem(SKILL_LINKS_KEY);
          if (raw) setSkillHabitLinks(JSON.parse(raw));
        } catch {
          // ignore
        }
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load skills");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const focusSkill = useMemo(
    () => skills.find((s) => s.status === "focus") || null,
    [skills]
  );
  const queuedSkills = useMemo(
    () =>
      skills
        .filter((s) => s.status === "queued")
        .sort((a, b) => a.queue_order - b.queue_order),
    [skills]
  );
  const archivedSkills = useMemo(
    () => skills.filter((s) => s.status === "archived"),
    [skills]
  );

  const tabs = useMemo(
    () => [
      {
        href: "/v2/skills/focus",
        label: "Focus",
        count: focusSkill ? 1 : 0,
        matchExact: true,
      },
      {
        href: "/v2/skills/plan",
        label: "Up next",
        count: queuedSkills.length,
        matchExact: true,
      },
      {
        href: "/v2/skills/archive",
        label: "Archive",
        count: archivedSkills.length,
        matchExact: true,
      },
    ],
    [focusSkill, queuedSkills.length, archivedSkills.length]
  );

  const saveSkillLink = (skillId: string, habitId: string) => {
    setSkillHabitLinks((prev) => {
      const next = { ...prev };
      if (habitId) next[skillId] = habitId;
      else delete next[skillId];
      try {
        localStorage.setItem(SKILL_LINKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const openLogSession = (skill: SkillItem) => {
    const now = new Date();
    setLogTarget(skill);
    setLogDate(todayISO());
    setLogTime(format(now, "HH:mm"));
    setLogDuration(45);
    setLogMood("good");
    setLogNotes("");

    const linked =
      skillHabitLinks[skill.id] ||
      habits.find((h) => h.habit_name.toLowerCase().includes(skill.name.toLowerCase()))
        ?.id ||
      "";
    setSelectedHabitId(linked);
    setCreditHabit(Boolean(linked));
  };

  const handleSaveSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTarget) return;
    setSaving(true);
    try {
      const { error: insErr } = await supabase.from("skill_logs").insert({
        skill_id: logTarget.id,
        date: logDate,
        time: logTime,
        duration_minutes: Math.max(1, logDuration),
        notes: logNotes.trim() || null,
        mood: logMood,
      });
      if (insErr) throw insErr;

      if (creditHabit && selectedHabitId) {
        saveSkillLink(logTarget.id, selectedHabitId);
        const habitObj = habits.find((h) => h.id === selectedHabitId);
        try {
          if (habitObj) {
            await supabase.from("habit_data").upsert(
              {
                date: logDate,
                habit: habitObj.habit_name,
                value: String(logDuration),
                status: "Success",
                source: "skill",
                notes: `Auto-credited from ${logTarget.name} practice`,
              },
              { onConflict: "date,habit" }
            );
          }
          invalidateCache("habits");
          invalidateCache("habit_data");
        } catch {
          // best-effort credit
        }
      }

      v2Toast.success(`Logged ${logDuration}m on ${logTarget.name}`);
      setLogTarget(null);
      await fetchData();
    } catch {
      v2Toast.error("Could not save session");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSession = async (logId: string) => {
    try {
      const { error: delErr } = await supabase
        .from("skill_logs")
        .delete()
        .eq("id", logId);
      if (delErr) throw delErr;
      v2Toast.success("Session deleted");
      await fetchData();
    } catch {
      v2Toast.error("Could not delete session");
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const maxOrder =
        queuedSkills.length > 0
          ? Math.max(...queuedSkills.map((s) => s.queue_order)) + 1
          : 0;
      const { error: insErr } = await supabase.from("skill_items").insert({
        name: newName.trim(),
        icon: newIcon,
        color: "var(--rs-brand)",
        description: newDesc.trim() || null,
        status: "queued",
        queue_order: maxOrder,
        target_sessions_per_month: Math.max(1, newTarget),
      });
      if (insErr) throw insErr;
      v2Toast.success(`Added "${newName.trim()}" to Up next`);
      setNewName("");
      setNewDesc("");
      setNewTarget(20);
      setAddModalOpen(false);
      await fetchData();
    } catch {
      v2Toast.error("Could not create skill");
    } finally {
      setSaving(false);
    }
  };

  const handlePromoteToFocus = async () => {
    if (!promoteTarget) return;
    setSaving(true);
    try {
      const thisMonth = format(startOfMonth(new Date()), "yyyy-MM-dd");
      if (focusSkill && focusSkill.id !== promoteTarget.id) {
        await supabase
          .from("skill_items")
          .update({ status: "archived" })
          .eq("id", focusSkill.id);
      }
      const { error: upErr } = await supabase
        .from("skill_items")
        .update({ status: "focus", focus_month: thisMonth, queue_order: 0 })
        .eq("id", promoteTarget.id);
      if (upErr) throw upErr;

      v2Toast.success(`"${promoteTarget.name}" is now your Focus skill`);
      setPromoteTarget(null);
      router.push("/v2/skills/focus");
      await fetchData();
    } catch {
      v2Toast.error("Could not promote skill");
    } finally {
      setSaving(false);
    }
  };

  const moveQueue = async (skill: SkillItem, dir: -1 | 1) => {
    const idx = queuedSkills.findIndex((s) => s.id === skill.id);
    const swapIdx = idx + dir;
    if (idx === -1 || swapIdx < 0 || swapIdx >= queuedSkills.length) return;
    const swap = queuedSkills[swapIdx];
    await Promise.all([
      supabase
        .from("skill_items")
        .update({ queue_order: swap.queue_order })
        .eq("id", skill.id),
      supabase
        .from("skill_items")
        .update({ queue_order: skill.queue_order })
        .eq("id", swap.id),
    ]);
    await fetchData();
  };

  const handleRequeue = async (skill: SkillItem) => {
    const maxOrder =
      queuedSkills.length > 0
        ? Math.max(...queuedSkills.map((s) => s.queue_order)) + 1
        : 0;
    await supabase
      .from("skill_items")
      .update({ status: "queued", queue_order: maxOrder })
      .eq("id", skill.id);
    v2Toast.success(`Moved "${skill.name}" back to Up next`);
    await fetchData();
  };

  const handleDeleteSkill = async () => {
    if (!deleteSkillTarget) return;
    setSaving(true);
    try {
      const { error: dErr } = await supabase
        .from("skill_items")
        .delete()
        .eq("id", deleteSkillTarget.id);
      if (dErr) throw dErr;
      v2Toast.success(`Deleted "${deleteSkillTarget.name}"`);
      setDeleteSkillTarget(null);
      await fetchData();
    } catch {
      v2Toast.error("Could not delete skill");
    } finally {
      setSaving(false);
    }
  };

  const focusLogs = useMemo(() => {
    if (!focusSkill) return [];
    const all = logs.filter((l) => l.skill_id === focusSkill.id);
    if (!focusSkill.focus_month) return all;
    const mStart = format(startOfMonth(new Date(focusSkill.focus_month)), "yyyy-MM-dd");
    const mEnd = format(endOfMonth(new Date(focusSkill.focus_month)), "yyyy-MM-dd");
    return all.filter((l) => l.date >= mStart && l.date <= mEnd);
  }, [focusSkill, logs]);

  const focusAllLogs = useMemo(
    () => (focusSkill ? logs.filter((l) => l.skill_id === focusSkill.id) : []),
    [focusSkill, logs]
  );

  const focusStats = useMemo(() => {
    if (!focusSkill) return null;
    const count = focusLogs.length;
    const target = focusSkill.target_sessions_per_month || 20;
    const pct = Math.min(100, Math.round((count / Math.max(1, target)) * 100));
    const totalMinutes = focusLogs.reduce((s, l) => s + l.duration_minutes, 0);
    const bestStreak = calcStreak(focusAllLogs);
    const daysLeft = focusSkill.focus_month
      ? Math.max(0, differenceInDays(endOfMonth(new Date(focusSkill.focus_month)), new Date()))
      : null;
    return { count, target, pct, totalMinutes, bestStreak, daysLeft };
  }, [focusSkill, focusLogs, focusAllLogs]);

  return (
    <V2Page
      title="Skills"
      breadcrumb="Routines"
      actions={
        <div className="flex items-center gap-2">
          {focusSkill && (
            <Button size="sm" variant="primary" onClick={() => openLogSession(focusSkill)}>
              <Plus className="w-3.5 h-3.5" />
              Log session
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setAddModalOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            Add skill
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        <RouteTabs items={tabs} aria-label="Skills tabs" />

        {tab === "Focus" && (
          <>
            {!focusSkill || !focusStats ? (
              <Card className="py-10 text-center">
                <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
                  <Target className="w-5 h-5" />
                </div>
                <p className="text-[15px] font-semibold text-ink">No active focus skill</p>
                <p className="text-[13px] text-subtle mt-1">
                  Promote a skill from &ldquo;Up next&rdquo; or add a new skill to start this month&apos;s focus.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => router.push("/v2/skills/plan")}
                  >
                    Go to Up next
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => setAddModalOpen(true)}>
                    New skill
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex items-center gap-4 min-w-0">
                      <Ring
                        percent={focusStats.pct}
                        size="lg"
                        color={focusStats.pct >= 100 ? "ok" : "brand"}
                      >
                        <div className="text-[22px] font-bold text-ink tabular-nums">
                          {focusStats.count}
                        </div>
                        <div className="text-[11px] text-subtle tabular-nums mt-0.5">
                          / {focusStats.target}
                        </div>
                      </Ring>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[24px] leading-none">{focusSkill.icon}</span>
                          <h2 className="rs-h2 text-ink truncate">{focusSkill.name}</h2>
                          <Pill variant="acc">
                            {focusSkill.focus_month
                              ? formatMonthYear(focusSkill.focus_month)
                              : "Active focus"}
                          </Pill>
                        </div>
                        {focusSkill.description && (
                          <p className="text-[13px] text-ink-2 mt-1">
                            {focusSkill.description}
                          </p>
                        )}
                        {skillHabitLinks[focusSkill.id] && (
                          <div className="mt-2">
                            <Pill variant="ok" icon={<Link2 className="w-3 h-3" />}>
                              Linked habit:{" "}
                              {habits.find((h) => h.id === skillHabitLinks[focusSkill.id])
                                ?.habit_name || "Active"}
                            </Pill>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button
                        variant="primary"
                        onClick={() => openLogSession(focusSkill)}
                      >
                        <Plus className="w-4 h-4" />
                        Log session
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() =>
                          supabase
                            .from("skill_items")
                            .update({ status: "archived" })
                            .eq("id", focusSkill.id)
                            .then(() => {
                              v2Toast.success(`Archived "${focusSkill.name}"`);
                              fetchData();
                            })
                        }
                      >
                        <Archive className="w-4 h-4" />
                        Archive
                      </Button>
                    </div>
                  </div>
                </Card>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <KpiTile
                    label="Month progress"
                    value={`${focusStats.pct}%`}
                    sub={`${focusStats.count} / ${focusStats.target} sessions`}
                    valueTone={focusStats.pct >= 100 ? "success" : "brand"}
                  />
                  <KpiTile
                    label="Practice time"
                    value={formatDurationHuman(focusStats.totalMinutes)}
                    sub="This focus period"
                  />
                  <KpiTile
                    label="Best streak"
                    value={`${focusStats.bestStreak}d`}
                    sub={`${focusAllLogs.length} total sessions`}
                  />
                  <KpiTile
                    label="Days left"
                    value={focusStats.daysLeft ?? "—"}
                    sub="In focus month"
                  />
                </div>

                <Card padding="none">
                  <div className="p-4 sm:p-5 pb-0">
                    <CardHeader
                      title="Practice sessions"
                      overline={`${focusAllLogs.length} logged`}
                    />
                  </div>
                  {focusAllLogs.length === 0 ? (
                    <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle">
                      No sessions logged yet. Click &ldquo;Log session&rdquo; to record your first practice.
                    </div>
                  ) : (
                    <div className="divide-y divide-line-soft">
                      {focusAllLogs.slice(0, 25).map((l) => {
                        const m = MOODS.find((x) => x.value === l.mood);
                        return (
                          <div
                            key={l.id}
                            className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-ink">
                                  {formatDate(l.date)}
                                </span>
                                {l.time && (
                                  <span className="text-[12px] text-subtle">
                                    {formatTime12h(l.time)}
                                  </span>
                                )}
                                <Pill variant="neutral" icon={<Clock className="w-3 h-3" />}>
                                  {l.duration_minutes}m
                                </Pill>
                                {m && (
                                  <Pill variant="neutral">
                                    {m.emoji} {m.label}
                                  </Pill>
                                )}
                              </div>
                              {l.notes && (
                                <p className="text-[12px] text-subtle mt-0.5 line-clamp-2">
                                  {l.notes}
                                </p>
                              )}
                            </div>
                            <Button
                              size="sm"
                              icon
                              variant="ghost"
                              aria-label="Delete session"
                              onClick={() => handleDeleteSession(l.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </>
        )}

        {tab === "Plan" && (
          <>
            {queuedSkills.length === 0 ? (
              <Card className="py-10 text-center">
                <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
                  <Sparkles className="w-5 h-5" />
                </div>
                <p className="text-[15px] font-semibold text-ink">Skill queue is empty</p>
                <p className="text-[13px] text-subtle mt-1">
                  Queue up skills for upcoming months and promote one to Focus when ready.
                </p>
                <div className="mt-4">
                  <Button size="sm" variant="primary" onClick={() => setAddModalOpen(true)}>
                    Add to queue
                  </Button>
                </div>
              </Card>
            ) : (
              <Card padding="none">
                <div className="p-4 sm:p-5 pb-0">
                  <CardHeader
                    title="Up next queue"
                    overline={`${queuedSkills.length} planned`}
                  />
                </div>
                <div className="divide-y divide-line-soft">
                  {queuedSkills.map((s, idx) => (
                    <div
                      key={s.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[20px] leading-none">{s.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[14px] font-semibold text-ink">
                              {s.name}
                            </span>
                            <Pill variant="neutral">
                              {s.target_sessions_per_month} sessions/mo
                            </Pill>
                          </div>
                          {s.description && (
                            <p className="text-[12px] text-subtle truncate mt-0.5">
                              {s.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => setPromoteTarget(s)}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                          Set focus
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          disabled={idx === 0}
                          aria-label="Move up"
                          onClick={() => moveQueue(s, -1)}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          disabled={idx === queuedSkills.length - 1}
                          aria-label="Move down"
                          onClick={() => moveQueue(s, 1)}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          aria-label="Delete skill"
                          onClick={() => setDeleteSkillTarget(s)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>
        )}

        {tab === "Archive" && (
          <>
            {archivedSkills.length === 0 ? (
              <Card className="py-10 text-center">
                <p className="text-[14px] font-semibold text-ink">No archived skills</p>
                <p className="text-[13px] text-subtle mt-1">
                  Completed or paused focus skills appear here for quick reference or extra practice.
                </p>
              </Card>
            ) : (
              <div className="space-y-3">
                {archivedSkills.map((s) => {
                  const sLogs = logs.filter((l) => l.skill_id === s.id);
                  const totalMins = sLogs.reduce((sum, l) => sum + l.duration_minutes, 0);
                  const isExpanded = expandedArchive.has(s.id);
                  const bestStreak = calcStreak(sLogs);

                  return (
                    <Card key={s.id}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-[22px] leading-none">{s.icon}</span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[15px] font-semibold text-ink">
                                {s.name}
                              </span>
                              <Pill variant="neutral">{sLogs.length} sessions</Pill>
                              <Pill variant="neutral">{formatDurationHuman(totalMins)}</Pill>
                              {bestStreak > 1 && (
                                <Pill variant="ok" icon={<Flame className="w-3 h-3" />}>
                                  {bestStreak}d streak
                                </Pill>
                              )}
                            </div>
                            {sLogs[0] && (
                              <p className="text-[12px] text-subtle mt-0.5">
                                Last practiced {formatDate(sLogs[0].date)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openLogSession(s)}
                          >
                            Log session
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRequeue(s)}
                          >
                            Re-queue
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              setExpandedArchive((prev) => {
                                const n = new Set(prev);
                                if (n.has(s.id)) n.delete(s.id);
                                else n.add(s.id);
                                return n;
                              })
                            }
                          >
                            {isExpanded ? "Hide history" : "History"}
                          </Button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-line-soft space-y-1.5">
                          {sLogs.length === 0 ? (
                            <p className="text-[12px] text-subtle">No practice sessions.</p>
                          ) : (
                            sLogs.slice(0, 10).map((l) => (
                              <div
                                key={l.id}
                                className="flex items-center justify-between text-[12px]"
                              >
                                <span className="text-ink-2">
                                  {formatDate(l.date)} · {l.duration_minutes}m
                                  {l.notes ? ` — ${l.notes}` : ""}
                                </span>
                                <span className="text-subtle">{l.mood}</span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Log session modal */}
      <ResponsiveModal
        open={!!logTarget}
        onClose={() => setLogTarget(null)}
        title={logTarget ? `Log session · ${logTarget.name}` : "Log session"}
      >
        <form onSubmit={handleSaveSession} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Date" required>
              <DateInput value={logDate} onChange={(e) => setLogDate(e.target.value)} />
            </Field>
            <Field label="Time">
              <TimeInput value={logTime} onChange={(e) => setLogTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Duration (minutes)">
            <Stepper value={logDuration} onChange={setLogDuration} min={5} max={480} step={5} />
          </Field>
          <Field label="Session feel">
            <div className="grid grid-cols-4 gap-1.5">
              {MOODS.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setLogMood(m.value)}
                  className={cn(
                    "py-2 rounded-[var(--rs-r-md)] border text-[12px] font-medium cursor-pointer transition-colors",
                    logMood === m.value
                      ? "border-brand bg-brand-soft text-ink"
                      : "border-line bg-surface-2 text-subtle"
                  )}
                >
                  <div>{m.emoji}</div>
                  <div>{m.label}</div>
                </button>
              ))}
            </div>
          </Field>

          {habits.length > 0 && (
            <div className="space-y-2 pt-1">
              <Switch
                checked={creditHabit}
                onCheckedChange={setCreditHabit}
                label="Also credit a daily habit"
              />
              {creditHabit && (
                <Select
                  value={selectedHabitId}
                  onChange={(e) => setSelectedHabitId(e.target.value)}
                >
                  <option value="">Select habit...</option>
                  {habits.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.habit_name}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          )}

          <Field label="Practice notes">
            <Textarea
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              rows={2}
              placeholder="What did you focus on?"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setLogTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save session
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Add skill modal */}
      <ResponsiveModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add skill to queue"
      >
        <form onSubmit={handleAddSkill} className="space-y-3.5">
          <Field label="Skill name" required>
            <Input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Spanish, Boxing, Piano"
              required
            />
          </Field>
          <Field label="Icon">
            <div className="flex flex-wrap gap-1.5">
              {PRESET_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setNewIcon(ic)}
                  className={cn(
                    "w-9 h-9 rounded-[var(--rs-r-md)] border text-[18px] cursor-pointer",
                    newIcon === ic
                      ? "border-brand bg-brand-soft"
                      : "border-line bg-surface-2"
                  )}
                >
                  {ic}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Monthly target sessions">
            <Stepper value={newTarget} onChange={setNewTarget} min={1} max={60} />
          </Field>
          <Field label="Description">
            <Textarea
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              rows={2}
              placeholder="Goal for this focus cycle"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Add skill
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!promoteTarget}
        onClose={() => setPromoteTarget(null)}
        onConfirm={handlePromoteToFocus}
        title="Set active focus skill"
        body={
          promoteTarget
            ? focusSkill
              ? `Promote "${promoteTarget.name}" to Focus? Current focus skill "${focusSkill.name}" will be moved to Archive.`
              : `Promote "${promoteTarget.name}" as your Focus skill for this month?`
            : ""
        }
        confirmLabel="Set as Focus"
        loading={saving}
      />

      <ConfirmDialog
        open={!!deleteSkillTarget}
        onClose={() => setDeleteSkillTarget(null)}
        onConfirm={handleDeleteSkill}
        title="Delete skill"
        body={
          deleteSkillTarget
            ? `Delete "${deleteSkillTarget.name}" from queue?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
