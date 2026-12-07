"use client";

/**
 * Activity Timeline (S2) data & manual logging hook.
 * Copied/adapted from app/activity-timeline/{timeline,day,add-activity}/page.tsx
 * and lib/services/activity.ts. Fixes IMPLEMENTATION_MAP §6.5 #5 by persisting
 * every manual activity field (location, people, occasion, mood, time, duration, notes).
 */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { activityService } from "@/lib/services/activity";
import { TimelineDomain } from "@/components/v2/rs/TimelineItem";
import { formatDurationHuman, formatINR, formatTime12h, todayISO } from "@/lib/v2/format";

export const ACTIVITY_MOODS = [
  { emoji: "🤩", label: "Excited" },
  { emoji: "😄", label: "Great" },
  { emoji: "🙂", label: "Good" },
  { emoji: "😐", label: "Okay" },
  { emoji: "😔", label: "Low" },
  { emoji: "😤", label: "Frustrated" },
  { emoji: "😴", label: "Tired" },
  { emoji: "🥰", label: "Loved" },
] as const;

export interface TimelineEvent {
  id: string;
  domain: TimelineDomain;
  sortMs: number;
  timeLabel: string | null;
  title: string;
  meta: string | null;
  amountLabel?: string | null;
  amountTone?: "default" | "success" | "danger";
  moodEmoji?: string | null;
  moodLabel?: string | null;
  location?: string | null;
  people?: string[];
}

export interface DayGlanceStats {
  tasksDone: number;
  habitsDone: number;
  workoutSets: number;
  spent: number;
  earned: number;
  net: number;
  skillSessions: number;
  skillMinutes: number;
}

export interface ManualActivityInput {
  activity: string;
  date: string;
  time: string;
  duration: string;
  location: string;
  people: string[];
  occasion: string;
  mood: string;
  notes: string;
}

function getSortMs(dateStr: string, timeStr?: string | null, fallbackIso?: string | null): number {
  if (timeStr) {
    const cleanTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
    const d = new Date(`${dateStr}T${cleanTime}`);
    if (!Number.isNaN(d.getTime())) return d.getTime();
  }
  if (fallbackIso) {
    const d = new Date(fallbackIso);
    if (!Number.isNaN(d.getTime())) return d.getTime();
  }
  return new Date(`${dateStr}T00:00:00`).getTime();
}

export function useActivityTimelineV2(dateStr: string) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [glance, setGlance] = useState<DayGlanceStats>({
    tasksDone: 0,
    habitsDone: 0,
    workoutSets: 0,
    spent: 0,
    earned: 0,
    net: 0,
    skillSessions: 0,
    skillMinutes: 0,
  });
  const [pastActivities, setPastActivities] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [summary, habitCfgRes, vehicleRes, allLogs] = await Promise.all([
        activityService.getFullDaySummary(dateStr),
        supabase.from("habit_config").select("habit_name, input_type"),
        supabase.from("vehicle_config").select("id, vehicle_name"),
        activityService.getActivityLogs(),
      ]);

      const uniqueActs = Array.from(
        new Set((allLogs || []).map((a) => a.activity).filter(Boolean))
      ) as string[];
      setPastActivities(uniqueActs);

      const habitTypeMap = new Map(
        (habitCfgRes.data || []).map((h) => [h.habit_name, h.input_type])
      );
      const vehicleMap = new Map(
        (vehicleRes.data || []).map((v) => [v.id, v.vehicle_name])
      );
      const skillMap = new Map(
        (summary.skillItems || []).map((s: { id: string; name: string }) => [s.id, s.name])
      );

      const items: TimelineEvent[] = [];

      // 1. Money (history_expenses)
      let spent = 0;
      let earned = 0;
      for (const e of summary.expenses) {
        const amt = parseFloat(String(e.amount)) || 0;
        if (e.type === "Expense") spent += amt;
        if (e.type === "Income") earned += amt;
        items.push({
          id: `exp-${e.id}`,
          domain: "money",
          sortMs: getSortMs(dateStr, e.time, e.created_at),
          timeLabel: e.time ? formatTime12h(e.time) : formatTime12h(e.created_at),
          title: e.particular || e.category || "Transaction",
          meta: [e.category, e.subcategory, e.source_account || e.account].filter(Boolean).join(" › "),
          amountLabel:
            e.type === "Expense"
              ? formatINR(-amt)
              : e.type === "Income"
              ? formatINR(amt, { sign: true })
              : formatINR(amt),
          amountTone: e.type === "Income" ? "success" : "default",
        });
      }

      // 2. Habits (habit_data + event_log)
      let habitsDone = 0;
      for (const h of summary.habits) {
        if (h.value && h.value !== "0" && h.value !== "false" && h.value !== "No") {
          habitsDone += 1;
        }
        const inputType = habitTypeMap.get(h.habit);
        if (inputType === "time" && h.value) {
          items.push({
            id: `hab-${h.id}`,
            domain: "habits",
            sortMs: getSortMs(dateStr, h.value, h.created_at),
            timeLabel: formatTime12h(h.value),
            title: h.habit,
            meta: "Habit logged",
          });
        }
      }

      for (const ev of summary.events) {
        const cleanTime = ev.time ? String(ev.time).slice(0, 5) : null;
        items.push({
          id: `evt-${ev.id}`,
          domain: "habits",
          sortMs: getSortMs(dateStr, cleanTime, ev.created_at),
          timeLabel: cleanTime ? formatTime12h(cleanTime) : formatTime12h(ev.created_at),
          title: ev.event,
          meta: ev.note ? `${ev.value || 1} · ${ev.note}` : `${ev.value || 1} logged`,
        });
      }

      // 3. Skills
      let skillSessions = 0;
      let skillMinutes = 0;
      for (const s of summary.skillLogs) {
        skillSessions += 1;
        const mins = parseInt(String(s.duration_minutes), 10) || 0;
        skillMinutes += mins;
        const name = skillMap.get(s.skill_id) || "Skill practice";
        items.push({
          id: `sk-${s.id}`,
          domain: "skills",
          sortMs: getSortMs(dateStr, s.time, s.created_at),
          timeLabel: s.time ? formatTime12h(s.time) : formatTime12h(s.created_at),
          title: name,
          meta: `${formatDurationHuman(mins)}${s.mood ? ` · ${s.mood}` : ""}`,
        });
      }

      // 4. Workouts (grouped by workout_day)
      const wktMap: Record<
        string,
        { day: string; sets: number; vol: number; time: string | null; duration: number | null }
      > = {};
      for (const w of summary.workouts) {
        const key = w.workout_day || "Workout";
        if (!wktMap[key]) {
          wktMap[key] = {
            day: key,
            sets: 0,
            vol: 0,
            time: w.time || null,
            duration: w.duration_minutes || 30,
          };
        }
        wktMap[key].sets += 1;
        wktMap[key].vol +=
          (parseFloat(String(w.weight)) || 0) * (parseInt(String(w.reps), 10) || 0);
      }
      Object.values(wktMap).forEach((w, idx) => {
        items.push({
          id: `wkt-${idx}-${w.day}`,
          domain: "workouts",
          sortMs: getSortMs(dateStr, w.time, null),
          timeLabel: w.time ? formatTime12h(w.time) : null,
          title: w.day,
          meta: `${w.sets} sets · ${Math.round(w.vol).toLocaleString("en-IN")} kg`,
        });
      });

      // 5. Vehicles (fuel & service)
      for (const f of summary.fuelLogs) {
        const vName = vehicleMap.get(f.vehicle_id) || "Vehicle";
        const amt = parseFloat(String(f.amount || f.total_cost || 0)) || 0;
        items.push({
          id: `fuel-${f.id}`,
          domain: "vehicles",
          sortMs: getSortMs(dateStr, f.time, f.created_at),
          timeLabel: f.time ? formatTime12h(f.time) : formatTime12h(f.created_at),
          title: `${vName} · Fuel fill-up`,
          meta: `${f.liters || f.quantity_litres || 0} L · ${f.odometer || 0} km`,
          amountLabel: amt > 0 ? formatINR(-amt) : null,
        });
      }
      for (const sv of summary.serviceLogs) {
        const vName = vehicleMap.get(sv.vehicle_id) || "Vehicle";
        const amt = parseFloat(String(sv.amount || sv.cost || 0)) || 0;
        items.push({
          id: `svc-${sv.id}`,
          domain: "vehicles",
          sortMs: getSortMs(dateStr, sv.time, sv.created_at),
          timeLabel: sv.time ? formatTime12h(sv.time) : formatTime12h(sv.created_at),
          title: `${vName} · Service`,
          meta: sv.service_center || sv.details || "Maintenance",
          amountLabel: amt > 0 ? formatINR(-amt) : null,
        });
      }

      // 6 & 7. Completed personal & work tasks
      for (const t of summary.tasks) {
        items.push({
          id: `tsk-${t.id}`,
          domain: "tasks",
          sortMs: getSortMs(dateStr, null, t.completed_at),
          timeLabel: formatTime12h(t.completed_at),
          title: t.task,
          meta: "Personal task completed",
        });
      }
      for (const w of summary.actionTasks) {
        items.push({
          id: `wrk-${w.id}`,
          domain: "tasks",
          sortMs: getSortMs(dateStr, null, w.completed_at),
          timeLabel: formatTime12h(w.completed_at),
          title: w.text,
          meta: "Work action completed",
        });
      }

      // 8. Manual activity logs (persist & display all fields)
      for (const a of summary.activityLogs) {
        const moodObj = ACTIVITY_MOODS.find(
          (m) => m.label.toLowerCase() === String(a.mood || "").toLowerCase()
        );
        const peopleList = a.people
          ? String(a.people)
              .split(",")
              .map((p) => p.trim())
              .filter(Boolean)
          : [];
        items.push({
          id: `act-${a.id}`,
          domain: "manual",
          sortMs: getSortMs(dateStr, a.time, a.created_at),
          timeLabel: a.time ? formatTime12h(a.time) : formatTime12h(a.created_at),
          title: a.activity || "Activity",
          meta: [a.duration, a.occasion, a.notes].filter(Boolean).join(" · ") || null,
          moodEmoji: moodObj?.emoji || null,
          moodLabel: a.mood || null,
          location: a.location || null,
          people: peopleList,
        });
      }

      items.sort((a, b) => a.sortMs - b.sortMs);
      setEvents(items);

      setGlance({
        tasksDone: summary.tasks.length + summary.actionTasks.length,
        habitsDone,
        workoutSets: summary.workouts.length,
        spent: Math.round(spent),
        earned: Math.round(earned),
        net: Math.round(earned - spent),
        skillSessions,
        skillMinutes,
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [dateStr]);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("app-refresh", onRefresh);
    window.addEventListener("v2-data-changed", onRefresh);
    return () => {
      window.removeEventListener("app-refresh", onRefresh);
      window.removeEventListener("v2-data-changed", onRefresh);
    };
  }, [load]);

  const addManualActivity = useCallback(async (input: ManualActivityInput) => {
    const payload = {
      activity: input.activity.trim(),
      date: input.date || todayISO(),
      time: input.time || null,
      duration: input.duration.trim() || null,
      location: input.location.trim() || null,
      people: input.people.length > 0 ? input.people.join(", ") : null,
      occasion: input.occasion.trim() || null,
      mood: input.mood || null,
      notes: input.notes.trim() || null,
      created_at: new Date().toISOString(),
    };

    const { data, error: insErr } = await supabase
      .from("activity_logs")
      .insert([payload])
      .select()
      .single();

    if (insErr || !data) {
      throw new Error(insErr?.message || "Failed to save activity");
    }

    window.dispatchEvent(new CustomEvent("v2-data-changed"));
    return data;
  }, []);

  return {
    loading,
    error,
    events,
    glance,
    pastActivities,
    reload: load,
    addManualActivity,
  };
}
