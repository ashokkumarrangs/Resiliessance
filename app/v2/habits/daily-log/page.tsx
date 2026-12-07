"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { endOfMonth, format, startOfMonth } from "date-fns";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Save,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  calculateHabitStatus,
  getFlexiblePeriodBounds,
  HabitConfig as ScoringConfig,
  HabitStatus,
  isHabitActiveOnDate,
  sumDurations,
} from "@/lib/habit-scoring";
import {
  Button,
  Card,
  CardHeader,
  Checkbox,
  DateInput,
  Input,
  KpiTile,
  Pill,
  ProgressBar,
  RouteTabs,
  SegmentedControl,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { HabitStatusPill } from "@/components/v2/rs/HabitStatusPill";
import { addDaysISO, formatWeekdayDate, todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

export const HABIT_ROUTE_TABS = [
  { href: "/v2/habits/daily-log", label: "Daily log" },
  { href: "/v2/habits/event-log", label: "Event log" },
  { href: "/v2/habits/manage", label: "Library" },
];

interface HabitConfigRow extends ScoringConfig {
  id: string;
  group_name: string;
  frequency: string;
  emoji: string;
  unit: string;
  group_order: number;
  daily_habit_order: number;
  group_display_order?: number;
}

function parseDurationParts(val: string) {
  if (!val || !val.includes(":")) return { hrs: "", mins: "" };
  const [h, m] = val.split(":");
  return { hrs: h || "", mins: m || "" };
}

function formatDurationParts(hrs: string, mins: string) {
  if (hrs.trim() === "" && mins.trim() === "") return "";
  const h = hrs.trim() === "" ? "0" : hrs.trim();
  const m = mins.trim() === "" ? "0" : mins.trim();
  return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`;
}

function describeCondition(c: HabitConfigRow): string {
  const unit = c.unit ? ` ${c.unit}` : "";
  if (c.input_type === "boolean") return "Yes / No";
  if (c.condition_type === "between") {
    return `${c.suc_min ?? 0} – ${c.suc_max ?? 0}${unit}`;
  }
  if (c.condition_type === "at_most_n") return `At most ${c.target_value ?? 0}${unit}`;
  if (c.condition_type === "exactly_n") return `Exactly ${c.target_value ?? 0}${unit}`;
  if (c.condition_type === "above_below") {
    return `${c.direction === "less" ? "Under" : "Over"} ${c.target_value ?? 0}${unit}`;
  }
  return `Target ${c.target_value ?? 1}${unit}`;
}

export default function V2HabitDailyLogPage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [configs, setConfigs] = useState<HabitConfigRow[]>([]);
  const [allMonthLogs, setAllMonthLogs] = useState<any[]>([]);
  const [dailyData, setDailyData] = useState<Record<string, string>>({});
  const [statusMap, setStatusMap] = useState<Record<string, HabitStatus>>({});
  const [eventAggs, setEventAggs] = useState<
    Record<string, { count: number; valueDisplay: string; status: HabitStatus }>
  >({});

  const [activeTab, setActiveTab] = useState<"daily" | "off_days">("daily");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [jokerSelectMode, setJokerSelectMode] = useState(false);
  const [selectedForJoker, setSelectedForJoker] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.get("tab") === "off-day") setActiveTab("off_days");
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data: configData, error: cErr } = await supabase
        .from("habit_config")
        .select("*")
        .eq("is_paused", false)
        .eq("is_archived", false)
        .eq("is_deleted", false)
        .order("group_display_order", { ascending: true, nullsFirst: false })
        .order("group_order")
        .order("daily_habit_order");
      if (cErr) throw cErr;

      const fetchedConfigs: HabitConfigRow[] = configData || [];
      setConfigs(fetchedConfigs);

      const dateObj = new Date(`${selectedDate}T00:00:00`);
      const monthStart = format(startOfMonth(dateObj), "yyyy-MM-dd");
      const monthEnd = format(endOfMonth(dateObj), "yyyy-MM-dd");

      const [{ data: logData, error: lErr }, { data: eventData }] = await Promise.all([
        supabase
          .from("habit_data")
          .select("*")
          .gte("date", monthStart)
          .lte("date", monthEnd),
        supabase
          .from("event_log")
          .select("*")
          .eq("date", selectedDate)
          .order("created_at", { ascending: true }),
      ]);
      if (lErr) throw lErr;

      const monthLogs = logData || [];
      setAllMonthLogs(monthLogs);

      const dailyLogs = monthLogs.filter((l: any) => l.date === selectedDate);
      const valMap: Record<string, string> = {};
      const stMap: Record<string, HabitStatus> = {};
      dailyLogs.forEach((d: any) => {
        valMap[d.habit] = d.value ?? "";
        stMap[d.habit] = d.status as HabitStatus;
      });

      fetchedConfigs.forEach((c) => {
        const activeToday = isHabitActiveOnDate(c, selectedDate);
        const isFlexible =
          c.frequency_type === "flexible_weekly" ||
          c.frequency_type === "flexible_monthly";
        if (activeToday && !isFlexible && c.unlogged_is_success && !valMap[c.habit_name]) {
          stMap[c.habit_name] = "Success";
        }
      });

      setDailyData(valMap);
      setStatusMap(stMap);

      const aggs: Record<
        string,
        { count: number; valueDisplay: string; status: HabitStatus }
      > = {};
      (eventData || []).forEach((e: any) => {
        if (!aggs[e.event]) {
          aggs[e.event] = { count: 0, valueDisplay: "", status: "Not Entered" };
        }
        aggs[e.event].count++;
        const cfg = fetchedConfigs.find((c) => c.habit_name === e.event);
        if (cfg) {
          if (cfg.input_type === "duration") {
            aggs[e.event].valueDisplay = sumDurations(
              aggs[e.event].valueDisplay,
              e.value
            );
          } else if (cfg.input_type === "number") {
            const cur = parseFloat(aggs[e.event].valueDisplay) || 0;
            aggs[e.event].valueDisplay = String(cur + (parseFloat(e.value) || 0));
          } else if (e.value && e.value !== "1") {
            aggs[e.event].valueDisplay = e.value;
          } else if (!aggs[e.event].valueDisplay) {
            aggs[e.event].valueDisplay = e.value || "";
          }
        }
      });

      Object.keys(aggs).forEach((hName) => {
        const cfg = fetchedConfigs.find((c) => c.habit_name === hName);
        if (cfg) {
          let scoreVal = aggs[hName].valueDisplay;
          if (cfg.input_type === "text" || cfg.condition_type?.endsWith("_count")) {
            scoreVal = String(aggs[hName].count);
          }
          const scoringCfg = cfg.condition_type?.endsWith("_count")
            ? { ...cfg, input_type: "number" }
            : cfg;
          aggs[hName].status = calculateHabitStatus(scoringCfg, scoreVal);
        }
      });
      setEventAggs(aggs);
      setDirty(false);
    } catch {
      setError(true);
      v2Toast.error("Could not load habit log");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const today = todayISO();
  const yesterday = addDaysISO(today, -1);
  const canUseJoker = selectedDate === today || selectedDate === yesterday;

  const getRemainingJokers = useCallback(
    (habitName: string, limit: number) => {
      if (!limit) return 0;
      const used = allMonthLogs.filter(
        (l) => l.habit === habitName && l.status === "Joker" && l.date !== selectedDate
      ).length;
      return Math.max(0, limit - used);
    },
    [allMonthLogs, selectedDate]
  );

  const handleInputChange = (habitName: string, val: string) => {
    setDailyData((prev) => ({ ...prev, [habitName]: val }));
    const cfg = configs.find((c) => c.habit_name === habitName);
    if (cfg) {
      setStatusMap((prev) => ({
        ...prev,
        [habitName]: calculateHabitStatus(cfg, val),
      }));
    }
    setDirty(true);
  };

  const toggleJoker = (cfg: HabitConfigRow) => {
    if (statusMap[cfg.habit_name] === "Joker") {
      setDailyData((prev) => ({ ...prev, [cfg.habit_name]: "" }));
      setStatusMap((prev) => ({
        ...prev,
        [cfg.habit_name]: cfg.unlogged_is_success ? "Success" : "Not Entered",
      }));
      setDirty(true);
      v2Toast.success(`Reclaimed Joker for ${cfg.habit_name}`);
      return;
    }

    const remaining = getRemainingJokers(cfg.habit_name, cfg.joker_days_limit || 0);
    if (remaining <= 0) {
      v2Toast.error("No Joker cards remaining this month for this habit");
      return;
    }
    setDailyData((prev) => ({ ...prev, [cfg.habit_name]: "" }));
    setStatusMap((prev) => ({ ...prev, [cfg.habit_name]: "Joker" }));
    setDirty(true);
    v2Toast.success(`Joker applied to ${cfg.habit_name}. Save to confirm.`);
  };

  const applyBatchJokers = () => {
    let applied = 0;
    const nextData = { ...dailyData };
    const nextStatus = { ...statusMap };

    selectedForJoker.forEach((hName) => {
      const cfg = configs.find((c) => c.habit_name === hName);
      if (!cfg) return;
      const rem = getRemainingJokers(hName, cfg.joker_days_limit || 0);
      if (rem > 0) {
        nextData[hName] = "";
        nextStatus[hName] = "Joker";
        applied++;
      }
    });

    if (applied === 0) {
      v2Toast.error("None of the selected habits have Joker cards left");
      return;
    }
    setDailyData(nextData);
    setStatusMap(nextStatus);
    setSelectedForJoker([]);
    setJokerSelectMode(false);
    setDirty(true);
    v2Toast.success(`Applied Joker to ${applied} habits. Save to confirm.`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saveable = configs.filter((c) => c.frequency !== "event");
      const records = saveable.map((c) => {
        const val = dailyData[c.habit_name] || "";
        const isJoker = statusMap[c.habit_name] === "Joker";
        return {
          date: selectedDate,
          group_name: c.group_name,
          habit: c.habit_name,
          value: isJoker ? "Joker" : String(val),
          unit: c.unit || "",
          source: "daily",
          status: isJoker ? "Joker" : calculateHabitStatus(c, val),
        };
      });

      const inserts = records.filter((r) => r.value !== "" || r.status === "Joker");
      const deletes = records.filter((r) => r.value === "" && r.status !== "Joker");

      if (inserts.length > 0) {
        const { error: upErr } = await supabase
          .from("habit_data")
          .upsert(inserts, { onConflict: "date,habit" });
        if (upErr) throw upErr;
      }

      if (deletes.length > 0) {
        const { error: delErr } = await supabase
          .from("habit_data")
          .delete()
          .eq("date", selectedDate)
          .in(
            "habit",
            deletes.map((d) => d.habit)
          );
        if (delErr) throw delErr;
      }

      v2Toast.success("Daily habit log saved");
      setDirty(false);
      await fetchData();
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save daily log");
    } finally {
      setSaving(false);
    }
  };

  const getFlexibleProgress = (habit: HabitConfigRow) => {
    const bounds = getFlexiblePeriodBounds(habit, selectedDate);
    const logs = allMonthLogs.filter(
      (l) => l.habit === habit.habit_name && l.date >= bounds.start && l.date <= bounds.end
    );
    const days = new Set<string>();
    logs.forEach((l) => {
      if (l.status === "Success" && l.date !== selectedDate) days.add(l.date);
    });
    const todayStatus = calculateHabitStatus(habit, dailyData[habit.habit_name] || "");
    if (todayStatus === "Success") days.add(selectedDate);

    const target =
      habit.flexible_target_count ||
      (habit.frequency_type === "flexible_monthly" ? 4 : 3);
    const count = days.size;
    return {
      count,
      target,
      pct: Math.min(100, Math.round((count / Math.max(1, target)) * 100)),
    };
  };

  const filteredConfigs = useMemo(() => {
    return configs.filter((h) => {
      const isFlexible =
        h.frequency_type === "flexible_weekly" ||
        h.frequency_type === "flexible_monthly";
      if (isFlexible) return activeTab === "off_days";
      const activeToday = isHabitActiveOnDate(h, selectedDate);
      return activeTab === "daily" ? activeToday : !activeToday;
    });
  }, [configs, activeTab, selectedDate]);

  const groupedConfigs = useMemo(() => {
    const map = new Map<string, HabitConfigRow[]>();
    filteredConfigs.forEach((h) => {
      const g = h.group_name || "Core";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(h);
    });
    return Array.from(map.entries());
  }, [filteredConfigs]);

  const summary = useMemo(() => {
    const activeHabits = configs.filter(
      (c) =>
        c.frequency_type !== "flexible_weekly" &&
        c.frequency_type !== "flexible_monthly" &&
        isHabitActiveOnDate(c, selectedDate)
    );
    let success = 0;
    let tolerance = 0;
    let failed = 0;
    let pending = 0;
    activeHabits.forEach((c) => {
      const st =
        c.frequency === "event"
          ? eventAggs[c.habit_name]?.status || "Not Entered"
          : statusMap[c.habit_name] || "Not Entered";
      if (st === "Success" || st === "Joker") success++;
      else if (st === "Tolerance") tolerance++;
      else if (st === "Failure" || st === "Critical") failed++;
      else pending++;
    });
    return {
      total: activeHabits.length,
      success,
      tolerance,
      failed,
      pending,
    };
  }, [configs, eventAggs, selectedDate, statusMap]);

  return (
    <V2Page
      title="Habits"
      breadcrumb="Routines"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => router.push("/v2/habits/add")}
          >
            <Plus className="w-3.5 h-3.5" />
            New habit
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={handleSave}
            loading={saving}
            disabled={loading}
          >
            <Save className="w-3.5 h-3.5" />
            {dirty ? "Save log *" : "Save log"}
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        {/* Route tabs + Date controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RouteTabs items={HABIT_ROUTE_TABS} aria-label="Habit sections" />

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
                disabled={selectedDate >= today}
                onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="w-[144px]">
              <DateInput
                value={selectedDate}
                max={today}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                aria-label="Select log date"
              />
            </div>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Active today"
            value={summary.total}
            sub={`${summary.pending} pending`}
          />
          <KpiTile
            label="On target"
            value={summary.success}
            sub={
              summary.total > 0
                ? `${Math.round((summary.success / summary.total) * 100)}% completion`
                : "No habits"
            }
            valueTone="success"
          />
          <KpiTile
            label="Tolerance"
            value={summary.tolerance}
            sub="Within grace band"
          />
          <KpiTile
            label="Missed / Critical"
            value={summary.failed}
            valueTone={summary.failed > 0 ? "danger" : "default"}
          />
        </div>

        {/* Filter segment & Batch Joker */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            aria-label="Habit schedule view"
            options={[
              { value: "daily", label: "Scheduled today", count: configs.filter((h) => h.frequency_type !== "flexible_weekly" && h.frequency_type !== "flexible_monthly" && isHabitActiveOnDate(h, selectedDate)).length },
              { value: "off_days", label: "Flexible & Off-days" },
            ]}
          />

          {canUseJoker && (
            <div className="flex items-center gap-2">
              {jokerSelectMode && selectedForJoker.length > 0 && (
                <Button size="sm" variant="joker" onClick={applyBatchJokers}>
                  <Sparkles className="w-3.5 h-3.5" />
                  Apply Joker ({selectedForJoker.length})
                </Button>
              )}
              <Button
                size="sm"
                variant={jokerSelectMode ? "secondary" : "ghost"}
                onClick={() => {
                  setJokerSelectMode((v) => !v);
                  setSelectedForJoker([]);
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {jokerSelectMode ? "Cancel batch" : "Batch Joker"}
              </Button>
            </div>
          )}
        </div>

        {/* Habit Groups */}
        {groupedConfigs.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Flame className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">
              {configs.length === 0
                ? "No active habits yet"
                : activeTab === "daily"
                ? "Nothing scheduled for this day"
                : "No off-day or flexible habits"}
            </p>
            <p className="text-[13px] text-subtle mt-1">
              Create your first habit or adjust schedule settings in Habit Library.
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => router.push("/v2/habits/add")}>
                Create habit
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {groupedConfigs.map(([groupName, habits]) => {
              const collapsed = !!collapsedGroups[groupName];
              return (
                <Card key={groupName} padding="none">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((p) => ({ ...p, [groupName]: !p[groupName] }))
                    }
                    className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-2 bg-transparent border-0 cursor-pointer text-left hover:bg-surface-2/60 transition-colors rounded-t-[var(--rs-r-2xl)]"
                  >
                    <div className="flex items-center gap-2">
                      <ChevronDown
                        className={cn(
                          "w-4 h-4 text-subtle transition-transform",
                          collapsed && "-rotate-90"
                        )}
                      />
                      <span className="text-[14px] font-semibold text-ink">
                        {groupName}
                      </span>
                      <Pill variant="neutral">{habits.length}</Pill>
                    </div>
                  </button>

                  {!collapsed && (
                    <div className="divide-y divide-line-soft border-t border-line-soft">
                      {habits.map((h) => {
                        const isEvent = h.frequency === "event";
                        const agg = eventAggs[h.habit_name];
                        const status: HabitStatus = isEvent
                          ? agg?.status || "Not Entered"
                          : statusMap[h.habit_name] || "Not Entered";
                        const val = dailyData[h.habit_name] || "";
                        const isJoker = status === "Joker";
                        const jokerLimit = h.joker_days_limit || 0;
                        const remainingJokers = getRemainingJokers(h.habit_name, jokerLimit);
                        const isFlex =
                          h.frequency_type === "flexible_weekly" ||
                          h.frequency_type === "flexible_monthly";
                        const flex = isFlex ? getFlexibleProgress(h) : null;
                        const isBatchChecked = selectedForJoker.includes(h.habit_name);

                        return (
                          <div
                            key={h.id}
                            className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              {jokerSelectMode && !isEvent && jokerLimit > 0 && (
                                <Checkbox
                                  checked={isBatchChecked}
                                  onCheckedChange={(chk) =>
                                    setSelectedForJoker((prev) =>
                                      chk
                                        ? [...prev, h.habit_name]
                                        : prev.filter((x) => x !== h.habit_name)
                                    )
                                  }
                                  aria-label={`Select ${h.habit_name} for Joker`}
                                />
                              )}
                              <span className="text-[18px] leading-none pt-0.5 shrink-0">
                                {h.emoji || "✨"}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[14px] font-semibold text-ink">
                                    {h.habit_name}
                                  </span>
                                  <HabitStatusPill status={status} />
                                  {isEvent && <Pill variant="acc">Event</Pill>}
                                </div>
                                <div className="text-[12px] text-subtle mt-0.5 flex flex-wrap items-center gap-2">
                                  <span>{describeCondition(h)}</span>
                                  {jokerLimit > 0 && (
                                    <span>· {remainingJokers}/{jokerLimit} Jokers left</span>
                                  )}
                                </div>
                                {flex && (
                                  <div className="mt-2 max-w-[260px]">
                                    <div className="flex justify-between text-[11px] text-subtle mb-1">
                                      <span>Period progress</span>
                                      <span className="tabular-nums font-medium">
                                        {flex.count}/{flex.target} days
                                      </span>
                                    </div>
                                    <ProgressBar
                                      value={flex.pct}
                                      variant={flex.count >= flex.target ? "ok" : "brand"}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Input & Joker control */}
                            <div className="flex items-center gap-2 shrink-0 flex-wrap">
                              {isEvent ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-[12px] text-subtle tabular-nums">
                                    {agg
                                      ? `${agg.count} log${agg.count === 1 ? "" : "s"}${
                                          agg.valueDisplay ? ` (${agg.valueDisplay})` : ""
                                        }`
                                      : "No events today"}
                                  </span>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => router.push("/v2/habits/event-log")}
                                  >
                                    Log event
                                  </Button>
                                </div>
                              ) : isJoker ? (
                                canUseJoker ? (
                                  <Button
                                    size="sm"
                                    variant="joker"
                                    onClick={() => toggleJoker(h)}
                                  >
                                    Reclaim Joker
                                  </Button>
                                ) : (
                                  <Pill variant="joker">Joker day</Pill>
                                )
                              ) : (
                                <>
                                  {h.input_type === "boolean" && (
                                    <div className="inline-flex items-center gap-1">
                                      <Button
                                        size="sm"
                                        variant={
                                          val === "true" || val === "1"
                                            ? "primary"
                                            : "secondary"
                                        }
                                        onClick={() =>
                                          handleInputChange(
                                            h.habit_name,
                                            val === "true" || val === "1" ? "" : "true"
                                          )
                                        }
                                      >
                                        Done
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant={
                                          val === "false" || val === "0"
                                            ? "danger-soft"
                                            : "ghost"
                                        }
                                        onClick={() =>
                                          handleInputChange(
                                            h.habit_name,
                                            val === "false" || val === "0" ? "" : "false"
                                          )
                                        }
                                      >
                                        No
                                      </Button>
                                    </div>
                                  )}

                                  {h.input_type === "number" && (
                                    <div className="w-[110px]">
                                      <Input
                                        type="number"
                                        step="any"
                                        value={val}
                                        onChange={(e) =>
                                          handleInputChange(h.habit_name, e.target.value)
                                        }
                                        placeholder={h.unit || "0"}
                                        aria-label={h.habit_name}
                                      />
                                    </div>
                                  )}

                                  {h.input_type === "time" && (
                                    <div className="w-[126px]">
                                      <TimeInput
                                        value={val}
                                        onChange={(e) =>
                                          handleInputChange(h.habit_name, e.target.value)
                                        }
                                        aria-label={h.habit_name}
                                      />
                                    </div>
                                  )}

                                  {h.input_type === "duration" && (
                                    <div className="flex items-center gap-1">
                                      <div className="w-[62px]">
                                        <Input
                                          type="number"
                                          min={0}
                                          max={23}
                                          value={parseDurationParts(val).hrs}
                                          onChange={(e) => {
                                            const parts = parseDurationParts(val);
                                            handleInputChange(
                                              h.habit_name,
                                              formatDurationParts(e.target.value, parts.mins)
                                            );
                                          }}
                                          placeholder="hh"
                                          aria-label={`${h.habit_name} hours`}
                                        />
                                      </div>
                                      <span className="text-subtle font-semibold">:</span>
                                      <div className="w-[62px]">
                                        <Input
                                          type="number"
                                          min={0}
                                          max={59}
                                          value={parseDurationParts(val).mins}
                                          onChange={(e) => {
                                            const parts = parseDurationParts(val);
                                            handleInputChange(
                                              h.habit_name,
                                              formatDurationParts(parts.hrs, e.target.value)
                                            );
                                          }}
                                          placeholder="mm"
                                          aria-label={`${h.habit_name} minutes`}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {h.input_type === "text" && (
                                    <div className="w-[160px]">
                                      <Input
                                        value={val}
                                        onChange={(e) =>
                                          handleInputChange(h.habit_name, e.target.value)
                                        }
                                        placeholder="Note..."
                                        aria-label={h.habit_name}
                                      />
                                    </div>
                                  )}

                                  {canUseJoker && jokerLimit > 0 && (
                                    <Button
                                      size="sm"
                                      icon
                                      variant="ghost"
                                      title={`Play Joker (${remainingJokers} left)`}
                                      aria-label={`Play Joker for ${h.habit_name}`}
                                      onClick={() => toggleJoker(h)}
                                    >
                                      <Sparkles className="w-3.5 h-3.5 text-joker" />
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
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
