"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock, X } from "lucide-react";
import {
  Button,
  Card,
  CardHeader,
  Chip,
  Combobox,
  DateInput,
  Field,
  Input,
  KpiTile,
  Sunk,
  Textarea,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { TimelineItem } from "@/components/v2/rs/TimelineItem";
import {
  ACTIVITY_MOODS,
  useActivityTimelineV2,
} from "@/hooks/v2/useActivityTimelineV2";
import {
  addDaysISO,
  formatDurationHuman,
  formatINR,
  formatTime12h,
  formatWeekdayDate,
  todayISO,
} from "@/lib/v2/format";

type FilterGroup = "all" | "money" | "body" | "tasks";

export function ActivityTimelineScreen({
  initialSection,
}: {
  initialSection?: "day" | "add";
}) {
  const today = todayISO();
  const [dateStr, setDateStr] = useState(today);
  const [filter, setFilter] = useState<FilterGroup>("all");
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Manual activity form state
  const [activity, setActivity] = useState("");
  const [formDate, setFormDate] = useState(today);
  const [time, setTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  const [duration, setDuration] = useState("");
  const [location, setLocation] = useState("");
  const [peopleInput, setPeopleInput] = useState("");
  const [people, setPeople] = useState<string[]>([]);
  const [occasion, setOccasion] = useState("");
  const [mood, setMood] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [activityError, setActivityError] = useState("");

  const glanceRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const {
    loading,
    error,
    events,
    glance,
    pastActivities,
    reload,
    addManualActivity,
  } = useActivityTimelineV2(dateStr);

  useEffect(() => {
    if (initialSection === "day" && glanceRef.current) {
      glanceRef.current.scrollIntoView({ behavior: "smooth" });
    } else if (initialSection === "add" && formRef.current) {
      formRef.current.scrollIntoView({ behavior: "smooth" });
      const inp = formRef.current.querySelector<HTMLInputElement>("input");
      inp?.focus();
    }
  }, [initialSection]);

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events;
    if (filter === "money") return events.filter((e) => e.domain === "money");
    if (filter === "body") {
      return events.filter((e) => e.domain === "habits" || e.domain === "workouts");
    }
    return events.filter(
      (e) =>
        e.domain === "tasks" ||
        e.domain === "manual" ||
        e.domain === "skills" ||
        e.domain === "vehicles"
    );
  }, [events, filter]);

  function addPersonChip() {
    const trimmed = peopleInput.trim();
    if (trimmed && !people.includes(trimmed)) {
      setPeople([...people, trimmed]);
    }
    setPeopleInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activity.trim()) {
      setActivityError("Enter an activity name.");
      return;
    }
    setSubmitting(true);
    try {
      await addManualActivity({
        activity,
        date: formDate,
        time,
        duration,
        location,
        people,
        occasion,
        mood,
        notes,
      });
      v2Toast.success("Added to timeline");
      setActivity("");
      setDuration("");
      setLocation("");
      setPeople([]);
      setOccasion("");
      setMood("");
      setNotes("");
      setActivityError("");
      if (formDate !== dateStr) {
        setDateStr(formDate);
      } else {
        await reload();
      }
    } catch {
      v2Toast.error("Couldn’t save activity. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const moodObj = ACTIVITY_MOODS.find((m) => m.label === mood);
  const previewMeta = [
    duration,
    location,
    people.length > 0 ? `with ${people.join(", ")}` : "",
    occasion,
    moodObj ? `${moodObj.emoji} ${moodObj.label}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const dateNavActions = (
    <div className="flex items-center gap-1 relative">
      <Button
        variant="ghost"
        size="sm"
        icon
        aria-label="Previous day"
        onClick={() => setDateStr((d) => addDaysISO(d, -1))}
      >
        <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
      </Button>
      {datePickerOpen ? (
        <DateInput
          inputSize="compact"
          value={dateStr}
          maxToday
          onChange={(e) => {
            if (e.target.value) setDateStr(e.target.value);
            setDatePickerOpen(false);
          }}
          onBlur={() => setDatePickerOpen(false)}
          wrapperClassName="w-[148px]"
        />
      ) : (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setDatePickerOpen(true)}
        >
          {formatWeekdayDate(dateStr)}
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        icon
        aria-label="Next day"
        disabled={dateStr >= today}
        onClick={() => setDateStr((d) => addDaysISO(d, 1))}
      >
        <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
      </Button>
      {dateStr !== today && (
        <Button variant="ghost" size="sm" onClick={() => setDateStr(today)}>
          Today
        </Button>
      )}
    </div>
  );

  return (
    <V2Page
      title="Activity timeline"
      actions={dateNavActions}
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={reload}
    >
      {/* Day at a glance */}
      <div ref={glanceRef} id="day-at-a-glance">
        <Card>
          <CardHeader title="Day at a glance" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <KpiTile label="Tasks done" value={glance.tasksDone} />
            <KpiTile label="Habits done" value={glance.habitsDone} />
            <KpiTile label="Workout sets" value={glance.workoutSets} />
            <KpiTile label="Spent" value={formatINR(-glance.spent)} />
            <KpiTile
              label="Earned"
              value={formatINR(glance.earned, { sign: true })}
              valueTone={glance.earned > 0 ? "success" : "default"}
            />
            <KpiTile label="Net" value={formatINR(glance.net)} />
            <KpiTile
              label="Skills"
              value={glance.skillSessions}
              sub={
                glance.skillMinutes > 0
                  ? formatDurationHuman(glance.skillMinutes)
                  : "0 min"
              }
            />
          </div>
        </Card>
      </div>

      {/* Two-column layout: Timeline (flex 2) + Log an activity (flex 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Timeline"
            action={
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    ["all", "All"],
                    ["money", "Money"],
                    ["body", "Body & habits"],
                    ["tasks", "Tasks & manual"],
                  ] as Array<[FilterGroup, string]>
                ).map(([id, label]) => (
                  <Chip
                    key={id}
                    size="sm"
                    selected={filter === id}
                    onClick={() => setFilter(id)}
                  >
                    {label}
                  </Chip>
                ))}
              </div>
            }
          />

          {filteredEvents.length === 0 ? (
            <div className="border-[1.5px] border-dashed border-line-strong rounded-[var(--rs-r-2xl)] px-5 py-7 flex flex-col items-center text-center gap-2.5">
              <span className="w-11 h-11 rounded-[var(--rs-r-lg)] bg-brand-soft text-brand-ink grid place-items-center">
                <Clock className="w-6 h-6" strokeWidth={1.75} />
              </span>
              <h3 className="rs-h3 text-ink">Nothing logged yet</h3>
              <p className="rs-sm text-subtle max-w-[360px]">
                Everything you log — money, habits, workouts, tasks — shows up here by time.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const inp = formRef.current?.querySelector<HTMLInputElement>("input");
                  inp?.focus();
                  formRef.current?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Log an activity
              </Button>
            </div>
          ) : (
            <div className="flex flex-col">
              {filteredEvents.map((ev) => (
                <TimelineItem
                  key={ev.id}
                  timeLabel={ev.timeLabel}
                  domain={ev.domain}
                  title={ev.title}
                  meta={ev.meta}
                  amountLabel={ev.amountLabel}
                  amountTone={ev.amountTone}
                  moodEmoji={ev.moodEmoji}
                  moodLabel={ev.moodLabel}
                  location={ev.location}
                  people={ev.people}
                />
              ))}
            </div>
          )}
        </Card>

        {/* Log an activity form */}
        <div ref={formRef}>
          <Card>
            <CardHeader title="Log an activity" />
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              <Field label="Activity" required error={activityError}>
                <Combobox
                  id="activity-input"
                  value={activity}
                  onChange={(v) => {
                    setActivity(v);
                    if (activityError) setActivityError("");
                  }}
                  options={pastActivities}
                  placeholder="Coffee with friends, commute…"
                />
              </Field>

              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Date" required>
                  <DateInput
                    value={formDate}
                    maxToday
                    onChange={(e) => setFormDate(e.target.value)}
                  />
                </Field>
                <Field label="Time">
                  <TimeInput
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Duration">
                  <Input
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="1h 30m"
                  />
                </Field>
                <Field label="Location">
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Indiranagar"
                  />
                </Field>
              </div>

              <Field label="People" hint="Press Enter to add a person.">
                <Input
                  value={peopleInput}
                  onChange={(e) => setPeopleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addPersonChip();
                    }
                  }}
                  placeholder="Add person…"
                />
                {people.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {people.map((p) => (
                      <Chip
                        key={p}
                        size="sm"
                        selected
                        onClick={() => setPeople(people.filter((x) => x !== p))}
                      >
                        <span>{p}</span>
                        <X className="w-3 h-3" strokeWidth={2} />
                      </Chip>
                    ))}
                  </div>
                )}
              </Field>

              <Field label="Occasion">
                <Input
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="Catch-up, milestone…"
                />
              </Field>

              <Field label="Mood">
                <div className="flex flex-wrap gap-1.5">
                  {ACTIVITY_MOODS.map((m) => (
                    <Chip
                      key={m.label}
                      size="sm"
                      selected={mood === m.label}
                      onClick={() => setMood(mood === m.label ? "" : m.label)}
                    >
                      <span>{m.emoji}</span>
                      <span>{m.label}</span>
                    </Chip>
                  ))}
                </div>
              </Field>

              <Field label="Notes">
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Details…"
                  className="min-h-[68px]"
                />
              </Field>

              {(activity || previewMeta) && (
                <Sunk className="rs-xs text-ink-2">
                  <strong className="font-semibold text-ink">
                    {time ? `${formatTime12h(time)} · ` : ""}
                    {activity || "Activity"}
                  </strong>
                  {previewMeta ? ` · ${previewMeta}` : ""}
                </Sunk>
              )}

              <Button type="submit" variant="primary" block loading={submitting}>
                Add to timeline
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </V2Page>
  );
}
