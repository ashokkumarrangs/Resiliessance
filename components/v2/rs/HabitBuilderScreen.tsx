"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { calculateHabitStatus } from "@/lib/habit-scoring";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Pill,
  SegmentedControl,
  Select,
  Stepper,
  Switch,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { HabitStatusPill } from "@/components/v2/rs/HabitStatusPill";
import { todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 0, label: "1. Basics" },
  { id: 1, label: "2. Schedule & Input" },
  { id: 2, label: "3. Thresholds & Streaks" },
  { id: 3, label: "4. Preview & Save" },
];

const EMOJIS = ["✨", "🏃", "💧", "🏋️", "🧘", "📚", "💊", "🚴", "🥗", "☕", "📱", "🖋️", "💤", "🥬", "🚶"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const COLOR_PRESETS = [
  { id: "brand", label: "Accent", bgClass: "bg-brand" },
  { id: "success", label: "Emerald", bgClass: "bg-[var(--rs-success)]" },
  { id: "tol", label: "Amber", bgClass: "bg-tolerance-fill" },
  { id: "danger", label: "Coral", bgClass: "bg-[var(--rs-danger)]" },
  { id: "joker", label: "Violet", bgClass: "bg-[var(--rs-joker)]" },
];

function timeToDecimal(timeStr: string): number {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) + (m || 0) / 60;
}

export function HabitBuilderScreen({ habitId }: { habitId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(habitId);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);

  const [existingGroups, setExistingGroups] = useState<string[]>([]);
  const [isNewGroup, setIsNewGroup] = useState(false);
  const [originalName, setOriginalName] = useState("");
  const [eventScoringMethod, setEventScoringMethod] = useState<"sum" | "count">("sum");
  const [testSample, setTestSample] = useState("");

  // Form state
  const [habitName, setHabitName] = useState("");
  const [groupName, setGroupName] = useState("Core");
  const [emoji, setEmoji] = useState("✨");
  const [colorPreset, setColorPreset] = useState("brand");

  const [frequency, setFrequency] = useState<"daily" | "weekly" | "custom" | "event">("daily");
  const [frequencyType, setFrequencyType] = useState<string>("fixed");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 2, 3, 4, 5]);
  const [intervalCount, setIntervalCount] = useState(2);
  const [intervalUnit, setIntervalUnit] = useState<"days" | "weeks" | "months">("days");
  const [intervalAnchor, setIntervalAnchor] = useState(todayISO());
  const [flexibleTarget, setFlexibleTarget] = useState(3);

  const [inputType, setInputType] = useState<"boolean" | "number" | "duration" | "time" | "text">("boolean");
  const [unit, setUnit] = useState("");
  const [conditionType, setConditionType] = useState("boolean");
  const [direction, setDirection] = useState<"more" | "less">("more");
  const [targetValue, setTargetValue] = useState("1");
  const [sucMin, setSucMin] = useState("");
  const [sucMax, setSucMax] = useState("");
  const [enableTol, setEnableTol] = useState(false);
  const [tolMin, setTolMin] = useState("");
  const [tolMax, setTolMax] = useState("");
  const [enableCrit, setEnableCrit] = useState(false);
  const [critMin, setCritMin] = useState("");
  const [critMax, setCritMax] = useState("");
  const [unloggedIsSuccess, setUnloggedIsSuccess] = useState(false);

  const [graceDays, setGraceDays] = useState(0);
  const [softGraceDays, setSoftGraceDays] = useState(0);
  const [escalationDays, setEscalationDays] = useState(0);
  const [jokerLimit, setJokerLimit] = useState(0);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data: gData } = await supabase.from("habit_config").select("group_name");
      const groups = Array.from(
        new Set((gData || []).map((g: any) => g.group_name).filter(Boolean))
      ) as string[];
      if (groups.length === 0) groups.push("Core");
      setExistingGroups(groups);

      if (habitId) {
        const { data: cfg, error: cErr } = await supabase
          .from("habit_config")
          .select("*")
          .eq("id", habitId)
          .single();
        if (cErr) throw cErr;
        if (cfg) {
          setOriginalName(cfg.habit_name || "");
          setHabitName(cfg.habit_name || "");
          setGroupName(cfg.group_name || "Core");
          setEmoji(cfg.emoji || "✨");
          setFrequency(cfg.frequency || "daily");
          setFrequencyType(cfg.frequency_type || "fixed");
          setDaysOfWeek(cfg.days_of_week || [1, 2, 3, 4, 5]);
          setIntervalCount(cfg.interval_count || 2);
          setIntervalUnit(cfg.interval_unit || "days");
          setIntervalAnchor(cfg.interval_anchor || todayISO());
          setFlexibleTarget(cfg.flexible_target_count || 3);
          setInputType(cfg.input_type || "boolean");
          setUnit(cfg.unit || "");

          const rawCond: string = cfg.condition_type || "boolean";
          if (rawCond.endsWith("_count")) {
            setEventScoringMethod("count");
            setConditionType(rawCond.replace(/_count$/, ""));
          } else {
            setConditionType(rawCond);
          }

          setDirection(cfg.direction || "more");
          setTargetValue(cfg.target_value != null ? String(cfg.target_value) : "1");
          setSucMin(cfg.suc_min != null ? String(cfg.suc_min) : "");
          setSucMax(cfg.suc_max != null ? String(cfg.suc_max) : "");
          setEnableTol(cfg.tol_min != null || cfg.tol_max != null);
          setTolMin(cfg.tol_min != null ? String(cfg.tol_min) : "");
          setTolMax(cfg.tol_max != null ? String(cfg.tol_max) : "");
          setEnableCrit(cfg.crit_min != null || cfg.crit_max != null);
          setCritMin(cfg.crit_min != null ? String(cfg.crit_min) : "");
          setCritMax(cfg.crit_max != null ? String(cfg.crit_max) : "");
          setUnloggedIsSuccess(Boolean(cfg.unlogged_is_success));
          setGraceDays(cfg.grace_days || 0);
          setSoftGraceDays(cfg.soft_grace_days || 0);
          setEscalationDays(cfg.escalation_days || 0);
          setJokerLimit(cfg.joker_days_limit || 0);
        }
      } else {
        setGroupName(groups[0] || "Core");
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load habit builder");
    } finally {
      setLoading(false);
    }
  }, [habitId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep condition_type sensible when inputType switches
  const handleInputTypeChange = (next: typeof inputType) => {
    setInputType(next);
    if (next === "boolean") {
      setConditionType("boolean");
    } else if (conditionType === "boolean") {
      setConditionType("at_least_n");
    }
  };

  const handleFrequencyChange = (next: typeof frequency) => {
    setFrequency(next);
    if (next === "daily" || next === "event") {
      setFrequencyType("fixed");
    } else if (next === "weekly") {
      setFrequencyType("specific_days");
    } else if (next === "custom") {
      setFrequencyType("interval");
    }
  };

  const buildPayload = () => {
    const numOrUndef = (s: string) => {
      if (s.trim() === "") return undefined;
      if (inputType === "time" && s.includes(":")) return timeToDecimal(s);
      const n = parseFloat(s);
      return Number.isNaN(n) ? undefined : n;
    };

    let finalCond = conditionType;
    if (frequency === "event" && (inputType === "boolean" || eventScoringMethod === "count")) {
      if (!finalCond.endsWith("_count")) finalCond += "_count";
    }

    const payload: Record<string, any> = {
      habit_name: habitName.trim(),
      group_name: groupName.trim() || "Core",
      emoji: emoji || "✨",
      frequency,
      frequency_type: frequencyType,
      days_of_week: frequency === "weekly" && frequencyType === "specific_days" ? daysOfWeek : null,
      interval_count: frequency === "custom" && frequencyType === "interval" ? intervalCount : null,
      interval_unit: frequency === "custom" && frequencyType === "interval" ? intervalUnit : null,
      interval_anchor: frequency === "custom" && frequencyType === "interval" ? intervalAnchor : null,
      flexible_target_count:
        frequencyType === "flexible_weekly" || frequencyType === "flexible_monthly"
          ? flexibleTarget
          : null,
      input_type: inputType,
      unit: unit.trim(),
      condition_type: finalCond,
      direction,
      target_value: numOrUndef(targetValue) ?? 1,
      suc_min: numOrUndef(sucMin) ?? null,
      suc_max: numOrUndef(sucMax) ?? null,
      tol_min: enableTol ? numOrUndef(tolMin) ?? null : null,
      tol_max: enableTol ? numOrUndef(tolMax) ?? null : null,
      crit_min: enableCrit ? numOrUndef(critMin) ?? null : null,
      crit_max: enableCrit ? numOrUndef(critMax) ?? null : null,
      unlogged_is_success: unloggedIsSuccess,
      grace_days: graceDays,
      soft_grace_days: softGraceDays,
      escalation_days: escalationDays,
      joker_days_limit: jokerLimit,
      habit_color: `var(--rs-${colorPreset === "tol" ? "tolerance-fill" : colorPreset})`,
    };
    return payload;
  };

  const previewStatus = calculateHabitStatus(buildPayload() as any, testSample);

  const handleSave = async () => {
    if (!habitName.trim()) {
      v2Toast.error("Habit name is required");
      setStep(0);
      return;
    }
    const payload = buildPayload();
    if (
      payload.condition_type === "between" &&
      payload.suc_min != null &&
      payload.suc_max != null &&
      payload.suc_min > payload.suc_max
    ) {
      v2Toast.error("Success minimum cannot exceed maximum");
      setStep(2);
      return;
    }

    setSaving(true);
    try {
      if (isEdit && habitId) {
        const { error: upErr } = await supabase
          .from("habit_config")
          .update(payload)
          .eq("id", habitId);
        if (upErr) throw upErr;

        if (originalName && originalName !== payload.habit_name) {
          await Promise.all([
            supabase
              .from("habit_data")
              .update({ habit: payload.habit_name })
              .eq("habit", originalName),
            supabase
              .from("event_log")
              .update({ event: payload.habit_name })
              .eq("event", originalName),
          ]);
        }
        v2Toast.success(`Updated "${payload.habit_name}"`);
      } else {
        const { error: inErr } = await supabase.from("habit_config").insert([
          {
            ...payload,
            is_paused: false,
            is_archived: false,
            is_deleted: false,
          },
        ]);
        if (inErr) throw inErr;
        v2Toast.success(`Created "${payload.habit_name}"`);
      }

      router.push("/v2/habits/manage");
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save habit");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title={isEdit ? "Edit habit" : "New habit"}
      breadcrumb="Habits"
      actions={
        <Button size="sm" variant="ghost" onClick={() => router.push("/v2/habits/manage")}>
          Cancel
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        {/* Stepper nav */}
        <div className="flex flex-wrap gap-2">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={cn(
                "px-3 py-1.5 rounded-full text-[13px] font-medium border-0 cursor-pointer transition-colors",
                step === s.id
                  ? "bg-brand text-on-brand shadow-card"
                  : "bg-surface text-ink-2 shadow-card hover:text-ink"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>

        <Card>
          {step === 0 && (
            <div className="space-y-4">
              <CardHeader title="Basics & Identity" overline="Step 1 of 4" />
              <Field label="Habit name" required>
                <Input
                  value={habitName}
                  onChange={(e) => setHabitName(e.target.value)}
                  placeholder="e.g. Morning Walk, Read 20 pages, Drink Water"
                />
              </Field>

              <Field label="Group">
                <div className="space-y-2">
                  <SegmentedControl
                    value={isNewGroup ? "new" : "existing"}
                    onChange={(v) => setIsNewGroup(v === "new")}
                    options={[
                      { value: "existing", label: "Existing group" },
                      { value: "new", label: "Create new group" },
                    ]}
                  />
                  {isNewGroup ? (
                    <Input
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="New group name"
                    />
                  ) : (
                    <Select value={groupName} onChange={(e) => setGroupName(e.target.value)}>
                      {existingGroups.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
              </Field>

              <Field label="Emoji">
                <div className="flex flex-wrap gap-1.5">
                  {EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmoji(em)}
                      className={cn(
                        "w-9 h-9 rounded-[var(--rs-r-md)] border text-[18px] cursor-pointer transition-all",
                        emoji === em
                          ? "border-brand bg-brand-soft scale-105"
                          : "border-line bg-surface-2 hover:bg-track"
                      )}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Accent tone">
                <div className="flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorPreset(c.id)}
                      className={cn(
                        "inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px] font-medium cursor-pointer",
                        colorPreset === c.id
                          ? "border-brand bg-brand-soft text-ink"
                          : "border-line bg-surface text-subtle"
                      )}
                    >
                      <span className={cn("w-3 h-3 rounded-full", c.bgClass)} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <CardHeader title="Schedule & Input Type" overline="Step 2 of 4" />
              <Field label="Frequency">
                <SegmentedControl
                  value={frequency}
                  onChange={handleFrequencyChange}
                  options={[
                    { value: "daily", label: "Daily" },
                    { value: "weekly", label: "Weekly" },
                    { value: "custom", label: "Custom" },
                    { value: "event", label: "Multi-event" },
                  ]}
                />
              </Field>

              {frequency === "weekly" && (
                <div className="space-y-3">
                  <SegmentedControl
                    value={frequencyType}
                    onChange={setFrequencyType}
                    options={[
                      { value: "specific_days", label: "Specific weekdays" },
                      { value: "flexible_weekly", label: "Flexible days / week" },
                    ]}
                  />
                  {frequencyType === "specific_days" ? (
                    <div className="flex flex-wrap gap-1.5">
                      {DAYS.map((d, idx) => {
                        const active = daysOfWeek.includes(idx);
                        return (
                          <Button
                            key={d}
                            size="sm"
                            variant={active ? "primary" : "secondary"}
                            onClick={() =>
                              setDaysOfWeek((prev) =>
                                active ? prev.filter((x) => x !== idx) : [...prev, idx]
                              )
                            }
                          >
                            {d}
                          </Button>
                        );
                      })}
                    </div>
                  ) : (
                    <Field label="Target days per week">
                      <Stepper
                        value={flexibleTarget}
                        onChange={setFlexibleTarget}
                        min={1}
                        max={7}
                      />
                    </Field>
                  )}
                </div>
              )}

              {frequency === "custom" && (
                <div className="space-y-3">
                  <SegmentedControl
                    value={frequencyType}
                    onChange={setFrequencyType}
                    options={[
                      { value: "interval", label: "Every N interval" },
                      { value: "flexible_monthly", label: "Flexible days / month" },
                    ]}
                  />
                  {frequencyType === "interval" ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Field label="Repeat every">
                        <Stepper
                          value={intervalCount}
                          onChange={setIntervalCount}
                          min={1}
                          max={90}
                        />
                      </Field>
                      <Field label="Unit">
                        <Select
                          value={intervalUnit}
                          onChange={(e) => setIntervalUnit(e.target.value as any)}
                        >
                          <option value="days">Days</option>
                          <option value="weeks">Weeks</option>
                          <option value="months">Months</option>
                        </Select>
                      </Field>
                      <Field label="Anchor date">
                        <Input
                          type="date"
                          value={intervalAnchor}
                          onChange={(e) => setIntervalAnchor(e.target.value)}
                        />
                      </Field>
                    </div>
                  ) : (
                    <Field label="Target days per month">
                      <Stepper
                        value={flexibleTarget}
                        onChange={setFlexibleTarget}
                        min={1}
                        max={31}
                      />
                    </Field>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Input type">
                  <Select
                    value={inputType}
                    onChange={(e) => handleInputTypeChange(e.target.value as any)}
                  >
                    <option value="boolean">Yes / No checkbox</option>
                    <option value="number">Numeric value</option>
                    <option value="duration">Duration (HH:MM)</option>
                    <option value="time">Clock time (HH:MM)</option>
                    <option value="text">Text note</option>
                  </Select>
                </Field>
                <Field label="Unit label (optional)">
                  <Input
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="e.g. L, min, pages, km"
                  />
                </Field>
              </div>

              {frequency === "event" && inputType !== "boolean" && (
                <Field label="Daily event rollup method">
                  <SegmentedControl
                    value={eventScoringMethod}
                    onChange={(v) => setEventScoringMethod(v as "sum" | "count")}
                    options={[
                      { value: "sum", label: "Sum logged values" },
                      { value: "count", label: "Count occurrences" },
                    ]}
                  />
                </Field>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <CardHeader title="Scoring Thresholds & Streaks" overline="Step 3 of 4" />
              {inputType !== "boolean" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Scoring condition">
                      <Select
                        value={conditionType}
                        onChange={(e) => setConditionType(e.target.value)}
                      >
                        <option value="at_least_n">At least (≥ target)</option>
                        <option value="at_most_n">At most (≤ target)</option>
                        <option value="exactly_n">Exactly (= target)</option>
                        <option value="between">Between (min – max)</option>
                        <option value="above_below">Above / Below cutoff</option>
                      </Select>
                    </Field>
                    {conditionType === "above_below" && (
                      <Field label="Success direction">
                        <Select
                          value={direction}
                          onChange={(e) => setDirection(e.target.value as "more" | "less")}
                        >
                          <option value="more">More than target</option>
                          <option value="less">Less than target</option>
                        </Select>
                      </Field>
                    )}
                  </div>

                  {conditionType === "between" ? (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Success minimum">
                        <Input
                          value={sucMin}
                          onChange={(e) => setSucMin(e.target.value)}
                          placeholder="e.g. 7"
                        />
                      </Field>
                      <Field label="Success maximum">
                        <Input
                          value={sucMax}
                          onChange={(e) => setSucMax(e.target.value)}
                          placeholder="e.g. 9"
                        />
                      </Field>
                    </div>
                  ) : (
                    <Field
                      label={
                        inputType === "time"
                          ? "Target time (HH:MM)"
                          : `Target value${unit ? ` (${unit})` : ""}`
                      }
                    >
                      <Input
                        value={targetValue}
                        onChange={(e) => setTargetValue(e.target.value)}
                        placeholder={inputType === "time" ? "07:00" : "10"}
                      />
                    </Field>
                  )}

                  <Switch
                    checked={enableTol}
                    onCheckedChange={setEnableTol}
                    label="Enable Tolerance grace band"
                  />
                  {enableTol && (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Tolerance min">
                        <Input
                          value={tolMin}
                          onChange={(e) => setTolMin(e.target.value)}
                        />
                      </Field>
                      <Field label="Tolerance max">
                        <Input
                          value={tolMax}
                          onChange={(e) => setTolMax(e.target.value)}
                        />
                      </Field>
                    </div>
                  )}

                  <Switch
                    checked={enableCrit}
                    onCheckedChange={setEnableCrit}
                    label="Enable Critical threshold"
                  />
                  {enableCrit && (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Critical min">
                        <Input
                          value={critMin}
                          onChange={(e) => setCritMin(e.target.value)}
                        />
                      </Field>
                      <Field label="Critical max">
                        <Input
                          value={critMax}
                          onChange={(e) => setCritMax(e.target.value)}
                        />
                      </Field>
                    </div>
                  )}
                </>
              )}

              <Switch
                checked={unloggedIsSuccess}
                onCheckedChange={setUnloggedIsSuccess}
                label="Treat unlogged days as Success (abstinence habits)"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <Field label="Grace days">
                  <Stepper value={graceDays} onChange={setGraceDays} min={0} max={14} />
                </Field>
                <Field label="Soft grace">
                  <Stepper
                    value={softGraceDays}
                    onChange={setSoftGraceDays}
                    min={0}
                    max={14}
                  />
                </Field>
                <Field label="Escalation">
                  <Stepper
                    value={escalationDays}
                    onChange={setEscalationDays}
                    min={0}
                    max={14}
                  />
                </Field>
                <Field label="Monthly Jokers">
                  <Stepper value={jokerLimit} onChange={setJokerLimit} min={0} max={10} />
                </Field>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <CardHeader title="Preview & Save" overline="Step 4 of 4" />
              <Tile className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[20px]">{emoji}</span>
                    <div>
                      <div className="text-[15px] font-semibold text-ink">
                        {habitName || "Untitled habit"}
                      </div>
                      <div className="text-[12px] text-subtle">
                        {groupName} · {frequency} · {inputType}
                        {unit ? ` (${unit})` : ""}
                      </div>
                    </div>
                  </div>
                  {jokerLimit > 0 && <Pill variant="joker">{jokerLimit} Jokers/mo</Pill>}
                </div>
              </Tile>

              <Field label="Live scoring tester" hint="Type a sample value to test your rule">
                <div className="flex items-center gap-3">
                  <div className="max-w-[200px] flex-1">
                    <Input
                      value={testSample}
                      onChange={(e) => setTestSample(e.target.value)}
                      placeholder={
                        inputType === "boolean"
                          ? "true / false"
                          : inputType === "duration"
                          ? "00:45"
                          : "Enter value..."
                      }
                    />
                  </div>
                  <HabitStatusPill status={previewStatus} />
                </div>
              </Field>
            </div>
          )}

          {/* Footer wizard controls */}
          <div className="flex items-center justify-between gap-2 mt-6 pt-4 border-t border-line-soft">
            <Button
              variant="ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </Button>

            {step < 3 ? (
              <Button variant="primary" onClick={() => setStep((s) => Math.min(3, s + 1))}>
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            ) : (
              <Button variant="primary" loading={saving} onClick={handleSave}>
                {isEdit ? <Save className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                {isEdit ? "Save changes" : "Create habit"}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </V2Page>
  );
}
