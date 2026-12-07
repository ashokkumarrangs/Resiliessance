"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus, Trash2, Zap } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  calculateHabitStatus,
  HabitStatus,
  sumDurations,
} from "@/lib/habit-scoring";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  Pill,
  RouteTabs,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { HABIT_ROUTE_TABS } from "@/components/v2/rs/HabitLibraryNav";
import { HabitStatusPill } from "@/components/v2/rs/HabitStatusPill";
import { addDaysISO, formatTime12h, formatWeekdayDate, todayISO } from "@/lib/v2/format";

interface EventConfig {
  id: string;
  habit_name: string;
  group_name: string;
  input_type: string;
  unit: string;
  frequency: string;
  emoji: string;
  condition_type?: string;
  direction?: "more" | "less";
  suc_min?: number;
  suc_max?: number;
  target_value?: number;
}

interface EventAggregate {
  count: number;
  valueDisplay: string;
  status: HabitStatus;
}

export default function V2HabitEventLogPage() {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [eventConfigs, setEventConfigs] = useState<EventConfig[]>([]);
  const [aggregates, setAggregates] = useState<Record<string, EventAggregate>>({});
  const [rawEvents, setRawEvents] = useState<any[]>([]);
  const [submittingFor, setSubmittingFor] = useState<string | null>(null);

  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [formTimes, setFormTimes] = useState<Record<string, string>>({});
  const [formNotes, setFormNotes] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: cfgData, error: cErr }, { data: evData, error: eErr }] =
        await Promise.all([
          supabase
            .from("habit_config")
            .select("*")
            .eq("is_paused", false)
            .eq("is_archived", false)
            .eq("is_deleted", false)
            .eq("frequency", "event")
            .order("daily_habit_order"),
          supabase
            .from("event_log")
            .select("*")
            .eq("date", selectedDate)
            .order("created_at", { ascending: false }),
        ]);
      if (cErr) throw cErr;
      if (eErr) throw eErr;

      const cfgs: EventConfig[] = cfgData || [];
      setEventConfigs(cfgs);
      setRawEvents(evData || []);

      const aggs: Record<string, EventAggregate> = {};
      (evData || []).forEach((e: any) => {
        if (!aggs[e.event]) {
          aggs[e.event] = { count: 0, valueDisplay: "", status: "Not Entered" };
        }
        aggs[e.event].count++;
        const cfg = cfgs.find((c) => c.habit_name === e.event);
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

      Object.keys(aggs).forEach((name) => {
        const cfg = cfgs.find((c) => c.habit_name === name);
        if (cfg) {
          const isCount =
            cfg.condition_type?.endsWith("_count") || cfg.input_type === "text";
          const scoreVal = isCount
            ? String(aggs[name].count)
            : aggs[name].valueDisplay;
          const scoringCfg = isCount ? { ...cfg, input_type: "number" } : cfg;
          aggs[name].status = calculateHabitStatus(scoringCfg as any, scoreVal);
        }
      });
      setAggregates(aggs);
    } catch {
      setError(true);
      v2Toast.error("Could not load event habits");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const syncToHabitData = async (habitName: string, dateStr: string) => {
    const { data: cfg } = await supabase
      .from("habit_config")
      .select("*")
      .eq("habit_name", habitName)
      .single();
    if (!cfg) return;

    const { data: events } = await supabase
      .from("event_log")
      .select("*")
      .eq("event", habitName)
      .eq("date", dateStr);

    if (!events || events.length === 0) {
      await supabase
        .from("habit_data")
        .delete()
        .eq("habit", habitName)
        .eq("date", dateStr);
      return;
    }

    const isCount =
      cfg.condition_type?.endsWith("_count") ||
      ["text", "time", "boolean"].includes(cfg.input_type);
    let aggVal = "0";
    if (isCount) {
      aggVal = String(events.length);
    } else if (cfg.input_type === "number") {
      aggVal = String(
        events.reduce((acc: number, e: any) => acc + (parseFloat(e.value) || 0), 0)
      );
    } else if (cfg.input_type === "duration") {
      aggVal = events.reduce(
        (acc: string, e: any) => sumDurations(acc, e.value || "00:00"),
        "00:00"
      );
    }

    const scoringCfg = isCount ? { ...cfg, input_type: "number" } : cfg;
    const status = calculateHabitStatus(scoringCfg, aggVal);

    await supabase.from("habit_data").upsert(
      {
        date: dateStr,
        group_name: cfg.group_name,
        habit: habitName,
        value: aggVal,
        unit: cfg.unit || "",
        source: "event",
        status,
        notes: "Aggregated from events",
      },
      { onConflict: "date,habit" }
    );
  };

  const handleLogEvent = async (cfg: EventConfig) => {
    const rawVal = (formValues[cfg.habit_name] || "").trim();
    const val =
      cfg.input_type === "boolean"
        ? "1"
        : cfg.input_type === "time"
        ? formTimes[cfg.habit_name] || new Date().toTimeString().slice(0, 5)
        : rawVal || "1";
    const time =
      formTimes[cfg.habit_name] || new Date().toTimeString().slice(0, 5);
    const notes = (formNotes[cfg.habit_name] || "").trim();

    setSubmittingFor(cfg.habit_name);
    try {
      const { error: insErr } = await supabase.from("event_log").insert({
        date: selectedDate,
        event: cfg.habit_name,
        value: val,
        time,
        notes: notes || null,
      });
      if (insErr) throw insErr;

      await syncToHabitData(cfg.habit_name, selectedDate);
      setFormValues((p) => ({ ...p, [cfg.habit_name]: "" }));
      setFormNotes((p) => ({ ...p, [cfg.habit_name]: "" }));
      v2Toast.success(`Logged ${cfg.habit_name}`);
      await fetchData();
    } catch {
      v2Toast.error("Could not log event");
    } finally {
      setSubmittingFor(null);
    }
  };

  const handleDeleteEvent = async (ev: any) => {
    try {
      const { error: delErr } = await supabase
        .from("event_log")
        .delete()
        .eq("id", ev.id);
      if (delErr) throw delErr;
      await syncToHabitData(ev.event, selectedDate);
      v2Toast.success("Event entry removed");
      await fetchData();
    } catch {
      v2Toast.error("Failed to remove event entry");
    }
  };

  const today = todayISO();

  return (
    <V2Page
      title="Habits"
      breadcrumb="Routines"
      actions={
        <Button
          size="sm"
          variant="primary"
          onClick={() => router.push("/v2/habits/add")}
        >
          <Plus className="w-3.5 h-3.5" />
          New event habit
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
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
                aria-label="Select date"
              />
            </div>
          </div>
        </div>

        {eventConfigs.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Zap className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No event habits configured</p>
            <p className="text-[13px] text-subtle mt-1">
              Create an event-based habit (water, caffeine, stretching breaks) to log multiple occurrences per day.
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => router.push("/v2/habits/add")}>
                Create event habit
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {eventConfigs.map((cfg) => {
              const agg = aggregates[cfg.habit_name];
              return (
                <Card key={cfg.id}>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[20px] leading-none">{cfg.emoji || "⚡"}</span>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-semibold text-ink truncate">
                          {cfg.habit_name}
                        </h3>
                        <p className="text-[12px] text-subtle">
                          {agg
                            ? `${agg.count} today${agg.valueDisplay ? ` · Total ${agg.valueDisplay} ${cfg.unit || ""}` : ""}`
                            : "No entries yet today"}
                        </p>
                      </div>
                    </div>
                    <HabitStatusPill status={agg?.status || "Not Entered"} />
                  </div>

                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      {cfg.input_type !== "boolean" && cfg.input_type !== "time" && (
                        <Field label={cfg.input_type === "duration" ? "Duration (HH:MM)" : `Value${cfg.unit ? ` (${cfg.unit})` : ""}`}>
                          <Input
                            type={cfg.input_type === "number" ? "number" : "text"}
                            value={formValues[cfg.habit_name] || ""}
                            onChange={(e) =>
                              setFormValues((p) => ({ ...p, [cfg.habit_name]: e.target.value }))
                            }
                            placeholder={cfg.input_type === "duration" ? "00:30" : "1"}
                          />
                        </Field>
                      )}
                      <Field label="Time">
                        <TimeInput
                          value={formTimes[cfg.habit_name] || ""}
                          onChange={(e) =>
                            setFormTimes((p) => ({ ...p, [cfg.habit_name]: e.target.value }))
                          }
                        />
                      </Field>
                    </div>
                    <Field label="Notes">
                      <Input
                        value={formNotes[cfg.habit_name] || ""}
                        onChange={(e) =>
                          setFormNotes((p) => ({ ...p, [cfg.habit_name]: e.target.value }))
                        }
                        placeholder="Optional context..."
                      />
                    </Field>
                    <Button
                      block
                      size="sm"
                      variant="primary"
                      loading={submittingFor === cfg.habit_name}
                      onClick={() => handleLogEvent(cfg)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Log occurrence
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Today's raw event stream */}
        {rawEvents.length > 0 && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader
                title="Events logged"
                overline={`${rawEvents.length} entries on ${formatWeekdayDate(selectedDate)}`}
              />
            </div>
            <div className="divide-y divide-line-soft">
              {rawEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-ink">{ev.event}</span>
                      {ev.value && <Pill variant="neutral">{ev.value}</Pill>}
                      {ev.time && (
                        <span className="text-[12px] text-subtle">
                          {formatTime12h(ev.time)}
                        </span>
                      )}
                    </div>
                    {ev.notes && (
                      <p className="text-[12px] text-subtle truncate mt-0.5">{ev.notes}</p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label="Delete event entry"
                    onClick={() => handleDeleteEvent(ev)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </V2Page>
  );
}
