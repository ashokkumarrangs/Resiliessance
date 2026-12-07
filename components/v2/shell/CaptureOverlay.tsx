"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/lib/supabase";
import { dietService } from "@/lib/services/diet";
import { getClientActiveModel } from "@/lib/ai/model-preference";
import { parseIntent } from "@/components/fab/nlp/parseIntent";
import {
  buildQuestionQueue,
  type Question,
  type QuestionOption,
} from "@/components/fab/nlp/clarifyEngine";
import type { ModuleIntent } from "@/components/fab/nlp/intents";
import { executeIntent } from "@/lib/v2/nlp-executors";
import { useV2Shell, type CaptureTab } from "@/components/v2/shell/ShellContext";
import {
  AppPasscodeModal,
  getStoredAiPasscode,
} from "@/components/v2/rs/AppPasscodeModal";
import {
  Banner,
  Button,
  Card,
  Chip,
  DateInput,
  Field,
  Input,
  Pill,
  SegmentedControl,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";

interface ParsedAiEvent {
  id: string;
  module: string;
  title: string;
  confidence: number;
  fields: Record<string, string>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const MODULE_LABELS: Record<string, string> = {
  "finance.expense": "Expense",
  "finance.income": "Income",
  "finance.transfer": "Transfer",
  "habit.log": "Habit",
  "task.add": "Task",
  "workout.log": "Workout",
  "nutrition.log": "Nutrition",
  "brain.add": "Second Brain",
  "vehicle.fuel": "Vehicle fuel",
  "pet.log": "Pet care",
  "people.interaction": "People",
};

const QUICK_LAUNCH_LINKS: Record<
  "daily" | "weekly" | "monthly",
  Array<{ label: string; href: string; prefill?: string }>
> = {
  daily: [
    { label: "Log expense", href: "/v2/finance", prefill: "Spent " },
    { label: "Log habit", href: "/v2/habits/daily-log", prefill: "Logged habit " },
    { label: "Add task", href: "/v2/tasks", prefill: "Task " },
    { label: "Log food", href: "/v2/nutrition", prefill: "Ate " },
    { label: "Log workout", href: "/v2/workout/logger", prefill: "Workout " },
  ],
  weekly: [
    { label: "Weekly life review", href: "/v2/reports/summary/weekly" },
    { label: "Workout history", href: "/v2/workout/history" },
    { label: "Second Brain review", href: "/v2/second-brain/review" },
    { label: "Upcoming birthdays", href: "/v2/people/birthdays" },
  ],
  monthly: [
    { label: "Budget planner", href: "/v2/finance/budget" },
    { label: "Savings goals", href: "/v2/finance/savings" },
    { label: "Monthly summary", href: "/v2/reports/summary/monthly" },
    { label: "Vehicle log", href: "/v2/vehicles" },
  ],
};

async function saveAiEvent(ev: ParsedAiEvent, fallbackDate: string): Promise<{ table: string; id: string | number } | null> {
  const f = ev.fields || {};
  const date = f.date || fallbackDate;
  const nowTime = new Date().toTimeString().slice(0, 5);

  switch (ev.module) {
    case "finance.expense": {
      const amount = parseFloat(f.amount) || 0;
      const account = f.account || "Cash Wallet";
      const { data, error } = await supabase
        .from("history_expenses")
        .insert([
          {
            date,
            time: nowTime,
            amount,
            type: "Expense",
            category: f.category || "Others",
            subcategory: f.subcategory || null,
            particular: f.particular || f.description || ev.title,
            vendor: f.vendor || null,
            notes: f.description || ev.title,
            account,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      const { data: acc } = await supabase
        .from("liquidity")
        .select("balance")
        .eq("account_name", account)
        .maybeSingle();
      if (acc) {
        await supabase
          .from("liquidity")
          .update({ balance: (parseFloat(String(acc.balance)) || 0) - amount })
          .eq("account_name", account);
      }
      return data ? { table: "history_expenses", id: data.id } : null;
    }
    case "finance.income": {
      const amount = parseFloat(f.amount) || 0;
      const account = f.account || f.to_account || "Cash Wallet";
      const { data, error } = await supabase
        .from("history_expenses")
        .insert([
          {
            date,
            time: nowTime,
            amount,
            type: "Income",
            category: f.category || "Income",
            subcategory: f.subcategory || null,
            particular: f.particular || f.description || "Income",
            vendor: f.vendor || null,
            notes: f.description || ev.title,
            account,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      const { data: acc } = await supabase
        .from("liquidity")
        .select("balance")
        .eq("account_name", account)
        .maybeSingle();
      if (acc) {
        await supabase
          .from("liquidity")
          .update({ balance: (parseFloat(String(acc.balance)) || 0) + amount })
          .eq("account_name", account);
      }
      return data ? { table: "history_expenses", id: data.id } : null;
    }
    case "finance.transfer": {
      const amount = parseFloat(f.amount) || 0;
      const fromAccount = f.account || "Cash Wallet";
      const toAccount = f.to_account || "";
      const { data, error } = await supabase
        .from("history_expenses")
        .insert([
          {
            date,
            time: nowTime,
            amount,
            type: "Transfer",
            category: "Transfer",
            subcategory: toAccount ? `To: ${toAccount}` : "",
            particular: toAccount ? `Transfer to ${toAccount}` : "Transfer",
            notes: f.description || ev.title,
            account: fromAccount,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "history_expenses", id: data.id } : null;
    }
    case "habit.log": {
      const habitName = f.habit_name || ev.title;
      const val = f.habit_value ?? (f.habit_status === "Skipped" ? "0" : "1");
      const status = f.habit_status || (val === "0" ? "Skipped" : "Success");
      const { data, error } = await supabase
        .from("habit_data")
        .upsert([{ date, habit: habitName, value: String(val), status }], { onConflict: "date,habit" })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "habit_data", id: data.id } : null;
    }
    case "workout.log": {
      const { data, error } = await supabase
        .from("workout_log")
        .insert([
          {
            date,
            time: nowTime,
            workout_name: f.workout_name || ev.title,
            reps: f.reps ? parseInt(f.reps, 10) : null,
            weight: f.weight ? parseFloat(f.weight) : null,
            duration_minutes: f.duration_minutes ? parseInt(f.duration_minutes, 10) : null,
            notes: f.notes || null,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "workout_log", id: data.id } : null;
    }
    case "nutrition.log": {
      const entry = await dietService.addLogEntry({
        date,
        food_name: f.food_name || ev.title,
        meal_type: (f.meal_type as "breakfast" | "lunch" | "dinner" | "snack") || "lunch",
        serving_size: 1,
        serving_unit: "serving",
        quantity: 1,
        calories: f.calories ? parseFloat(f.calories) : 0,
        protein: f.protein ? parseFloat(f.protein) : 0,
        carbs: f.carbs ? parseFloat(f.carbs) : 0,
        fat: f.fat ? parseFloat(f.fat) : 0,
        fiber: 0,
        is_supplement: false,
      });
      return entry?.id ? { table: "diet_logs", id: entry.id } : null;
    }
    case "people.interaction": {
      const personName = f.person_name || "Friend";
      const interactionType = f.interaction_type || "Met";
      const { data, error } = await supabase
        .from("activity_logs")
        .insert([
          {
            date,
            activity: `${interactionType} ${personName}`,
            notes: f.interaction_notes || f.notes || ev.title,
            people: personName,
            time: nowTime,
            created_at: new Date().toISOString(),
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "activity_logs", id: data.id } : null;
    }
    case "task.add": {
      const isSquareShift = f.task_type === "squareshift";
      const targetTable = isSquareShift ? "action_tasks" : "tasks";
      const payload = isSquareShift
        ? {
            text: f.task_name || ev.title,
            completed: false,
            is_today: Boolean(f.is_today),
            is_high_priority: Boolean(f.is_high_priority),
            due_date: date,
          }
        : {
            task: f.task_name || ev.title,
            status: "Pending",
            is_today: Boolean(f.is_today),
            is_high_priority: Boolean(f.is_high_priority),
            due_date: date,
            is_inbox: false,
          };
      const { data, error } = await supabase.from(targetTable).insert([payload]).select("id").single();
      if (error) throw new Error(error.message);
      return data ? { table: targetTable, id: data.id } : null;
    }
    case "vehicle.fuel": {
      const liters = parseFloat(f.liters) || 0;
      const totalCost = parseFloat(f.amount || f.total_cost) || 0;
      const { data, error } = await supabase
        .from("vehicle_fuel_logs")
        .insert([
          {
            vehicle_id: f.vehicle_id || null,
            date,
            time: nowTime,
            liters,
            amount: totalCost,
            station: f.vendor || f.station || "",
            odometer: f.odometer ? parseInt(f.odometer, 10) : null,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "vehicle_fuel_logs", id: data.id } : null;
    }
    case "pet.log": {
      const cost = parseFloat(f.amount || f.cost) || null;
      const { data, error } = await supabase
        .from("pet_logs")
        .insert([
          {
            pet_id: f.pet_id || null,
            date,
            time: nowTime,
            log_type: f.pet_log_type || "General",
            cost,
            notes: f.notes || ev.title,
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "pet_logs", id: data.id } : null;
    }
    case "brain.add": {
      const { data, error } = await supabase
        .from("brain_cards")
        .insert([
          {
            title: f.note_title || ev.title,
            body: f.note_body || f.notes || "",
            type: f.note_type || "fleeting",
          },
        ])
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return data ? { table: "brain_cards", id: data.id } : null;
    }
    default:
      return null;
  }
}

export function CaptureOverlay() {
  const {
    captureOptions,
    closeCapture,
    setAgentOpen,
    reloadShellData,
  } = useV2Shell();

  const [tab, setTab] = useState<CaptureTab>(captureOptions.tab || "type");
  const [rawText, setRawText] = useState(captureOptions.prefill || "");
  const [cadence, setCadence] = useState<"daily" | "weekly" | "monthly">(
    captureOptions.cadence || "daily"
  );

  // Guided NLP Q&A state
  const [activeModule, setActiveModule] = useState<ModuleIntent>("unknown");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [dynamicOptions, setDynamicOptions] = useState<QuestionOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [draftValue, setDraftValue] = useState("");
  const [savingNlp, setSavingNlp] = useState(false);

  // AI multi-intent parse & review state
  const [aiBusy, setAiBusy] = useState(false);
  const [aiEvents, setAiEvents] = useState<ParsedAiEvent[]>([]);
  const [aiSummary, setAiSummary] = useState("");
  const [aiBatchId, setAiBatchId] = useState("");
  const [aiSavedBatchId, setAiSavedBatchId] = useState<string | null>(null);
  const [passcodeOpen, setPasscodeOpen] = useState(false);
  const pendingAiRetryRef = useRef<string | null>(null);

  // Voice recording state
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setTab(captureOptions.tab || "type");
    if (captureOptions.prefill !== undefined) setRawText(captureOptions.prefill);
    if (captureOptions.cadence) setCadence(captureOptions.cadence);
  }, [captureOptions]);

  const currentQuestion = questions[questionIdx] || null;

  const loadQuestionOptions = useCallback(async (q: Question | null) => {
    if (!q) {
      setDynamicOptions([]);
      return;
    }
    if (q.loadOptions) {
      setLoadingOptions(true);
      try {
        const opts = await q.loadOptions();
        setDynamicOptions(opts);
      } catch {
        setDynamicOptions([]);
      } finally {
        setLoadingOptions(false);
      }
    } else {
      setDynamicOptions(q.options || []);
    }
    setDraftValue(q.suggestion || "");
  }, []);

  useEffect(() => {
    loadQuestionOptions(currentQuestion);
  }, [currentQuestion, loadQuestionOptions]);

  const startGuidedNlp = () => {
    if (!rawText.trim()) {
      v2Toast.error("Type something to log first");
      return;
    }
    const parsed = parseIntent(rawText);
    const queue = buildQuestionQueue(parsed.module, parsed.suggestions, {});
    setActiveModule(parsed.module);
    setQuestions(queue);
    setQuestionIdx(0);
    setAnswers({});
    setAiEvents([]);
    setAiSavedBatchId(null);
  };

  const resetCaptureFlow = () => {
    setQuestions([]);
    setQuestionIdx(0);
    setAnswers({});
    setAiEvents([]);
    setAiSavedBatchId(null);
    setActiveModule("unknown");
  };

  const commitQuestionAnswer = async (val: string) => {
    if (!currentQuestion) return;
    const nextAnswers = { ...answers, [currentQuestion.id]: val };

    // When unknown module selects what they're adding, switch to that module's queue
    if (currentQuestion.id === "module" && val) {
      const nextMod = val as ModuleIntent;
      const queue = buildQuestionQueue(nextMod, {}, {});
      setActiveModule(nextMod);
      setQuestions(queue);
      setQuestionIdx(0);
      setAnswers({});
      return;
    }

    const rebuilt = buildQuestionQueue(activeModule, {}, nextAnswers);
    setAnswers(nextAnswers);
    setQuestions(rebuilt);

    if (questionIdx + 1 < rebuilt.length) {
      setQuestionIdx(questionIdx + 1);
      return;
    }

    // Completed queue -> execute insert
    setSavingNlp(true);
    try {
      const result = await executeIntent(activeModule, nextAnswers);
      if (!result.ok) {
        v2Toast.error(result.error);
        return;
      }
      reloadShellData();
      v2Toast.success(
        result.message,
        result.undo
          ? () => {
              result.undo?.().then(() => {
                reloadShellData();
                v2Toast.info("Entry undone");
              });
            }
          : undefined
      );
      resetCaptureFlow();
      setRawText("");
      closeCapture();
    } finally {
      setSavingNlp(false);
    }
  };

  const runAiAnalyze = async (textToParse: string, overridePasscode?: string) => {
    const trimmed = textToParse.trim();
    if (!trimmed) {
      v2Toast.error("Enter a note or transcript for AI capture");
      return;
    }

    const passcode = overridePasscode ?? getStoredAiPasscode();
    setAiBusy(true);
    setAiEvents([]);
    setAiSavedBatchId(null);
    setQuestions([]);

    try {
      const res = await fetch("/api/ai/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": passcode,
          "x-gemini-model": getClientActiveModel(),
        },
        body: JSON.stringify({
          text: trimmed,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          date: format(new Date(), "yyyy-MM-dd"),
        }),
      });

      if (res.status === 401) {
        pendingAiRetryRef.current = trimmed;
        setPasscodeOpen(true);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "AI processing failed");
      }

      const parsedEvents: ParsedAiEvent[] = Array.isArray(data.events) ? data.events : [];
      if (parsedEvents.length === 0) {
        v2Toast.info("No actionable entries detected in that text");
        return;
      }
      setAiEvents(parsedEvents);
      setAiSummary(data.summary || `${parsedEvents.length} entries ready`);
      setAiBatchId(data.batchId || crypto.randomUUID());
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Could not process text with AI");
    } finally {
      setAiBusy(false);
    }
  };

  const handleConfirmAiEvents = async () => {
    if (aiEvents.length === 0) return;
    setAiBusy(true);
    const todayIso = format(new Date(), "yyyy-MM-dd");
    const createdItems: Array<{ table: string; id: string | number }> = [];

    try {
      for (const ev of aiEvents) {
        const created = await saveAiEvent(ev, todayIso);
        if (created) createdItems.push(created);
      }

      await fetch("/api/ai/batch-record", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": getStoredAiPasscode(),
        },
        body: JSON.stringify({
          batchId: aiBatchId,
          rawInput: rawText,
          summary: aiSummary,
          createdItems,
        }),
      }).catch(() => undefined);

      setAiSavedBatchId(aiBatchId);
      reloadShellData();
      v2Toast.success(`Saved ${aiEvents.length} AI entries`);
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Failed saving AI batch");
    } finally {
      setAiBusy(false);
    }
  };

  const handleUndoAiBatch = async () => {
    if (!aiSavedBatchId) return;
    setAiBusy(true);
    try {
      const res = await fetch("/api/ai/undo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": getStoredAiPasscode(),
        },
        body: JSON.stringify({ batchId: aiSavedBatchId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "Undo failed");
      reloadShellData();
      v2Toast.info("AI batch undone");
      resetCaptureFlow();
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Could not undo batch");
    } finally {
      setAiBusy(false);
    }
  };

  const toggleVoiceRecording = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      v2Toast.error("Speech recognition is not supported in this browser");
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    rec.onresult = (ev) => {
      let transcript = "";
      for (let i = 0; i < ev.results.length; i += 1) {
        transcript += ev.results[i][0].transcript;
      }
      setRawText(transcript.trim());
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const quickChips = useMemo(() => QUICK_LAUNCH_LINKS[cadence], [cadence]);

  return (
    <div className="space-y-4">
      <SegmentedControl<CaptureTab>
        full
        value={tab}
        onChange={(next) => {
          setTab(next);
          if (next === "ask") {
            closeCapture();
            setAgentOpen(true);
          }
        }}
        aria-label="Capture mode"
        options={[
          { value: "type", label: "Type" },
          { value: "speak", label: "Speak" },
          { value: "ask", label: "Ask AI agent" },
        ]}
      />

      {tab === "speak" && (
        <Card className="flex flex-col items-center gap-3 py-5 text-center">
          <Button
            variant={listening ? "danger" : "primary"}
            size="lg"
            onClick={toggleVoiceRecording}
          >
            {listening ? <MicOff size={18} /> : <Mic size={18} />}
            {listening ? "Stop recording" : "Start voice capture"}
          </Button>
          <p className="rs-xs text-ink-2">
            {listening
              ? "Listening… speak naturally across expenses, habits, tasks, or meals."
              : "Tap to dictate a note in English (India), then parse with AI or guided steps."}
          </p>
        </Card>
      )}

      {/* Text / transcript input */}
      <Field
        label={tab === "speak" ? "Transcript" : "Quick note"}
        htmlFor="v2-capture-input"
      >
        <Textarea
          id="v2-capture-input"
          rows={3}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="e.g. Spent 450 on coffee at Third Wave with HDFC card, logged 30m run"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              runAiAnalyze(rawText);
            }
          }}
        />
      </Field>

      {/* Action buttons when neither Q&A nor AI review is open */}
      {questions.length === 0 && aiEvents.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="secondary" size="sm" onClick={startGuidedNlp}>
            Guided log
            <ArrowRight size={14} />
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => runAiAnalyze(rawText)}
            loading={aiBusy}
          >
            <Sparkles size={14} />
            Analyze with AI
          </Button>
        </div>
      )}

      {/* Guided NLP Q&A card */}
      {currentQuestion && (
        <Card className="space-y-3 border-brand/40 bg-sunk">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {questionIdx > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon
                  aria-label="Previous question"
                  onClick={() => setQuestionIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft size={15} />
                </Button>
              )}
              <Pill variant="acc">{MODULE_LABELS[activeModule] || "Capture"}</Pill>
              <span className="rs-xs text-subtle">
                Step {questionIdx + 1} of {questions.length}
              </span>
            </div>
            <Button variant="ghost" size="sm" onClick={resetCaptureFlow}>
              Reset
            </Button>
          </div>

          <p className="rs-h3 text-ink">{currentQuestion.label}</p>

          {(currentQuestion.type === "chips" || currentQuestion.type === "date-chips") && (
            <div className="space-y-2">
              {loadingOptions ? (
                <p className="rs-xs text-subtle">Loading options…</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {dynamicOptions.map((opt) => (
                    <Chip
                      key={opt.value}
                      selected={draftValue === opt.value}
                      onClick={() => {
                        if (currentQuestion.type === "date-chips" && opt.value === "pick") {
                          setDraftValue("pick");
                          return;
                        }
                        commitQuestionAnswer(opt.value);
                      }}
                    >
                      {opt.label}
                    </Chip>
                  ))}
                </div>
              )}

              {currentQuestion.type === "date-chips" && draftValue === "pick" && (
                <div className="flex items-center gap-2 pt-1">
                  <DateInput
                    onChange={(e) => {
                      if (e.target.value) commitQuestionAnswer(e.target.value);
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {(currentQuestion.type === "text" || currentQuestion.type === "number") && (
            <div className="flex items-center gap-2">
              <Input
                type={currentQuestion.type === "number" ? "number" : "text"}
                value={draftValue}
                onChange={(e) => setDraftValue(e.target.value)}
                placeholder={currentQuestion.placeholder || "Type a value"}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (draftValue.trim()) commitQuestionAnswer(draftValue.trim());
                  }
                }}
              />
              <Button
                variant="primary"
                size="sm"
                loading={savingNlp}
                onClick={() => {
                  if (draftValue.trim()) commitQuestionAnswer(draftValue.trim());
                }}
              >
                Next
              </Button>
              {currentQuestion.skippable && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => commitQuestionAnswer("")}
                >
                  Skip
                </Button>
              )}
            </div>
          )}
        </Card>
      )}

      {/* AI multi-intent review queue */}
      {aiEvents.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="rs-sm font-semibold text-ink">AI parsed entries</p>
              <p className="rs-xs text-ink-2">{aiSummary}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={resetCaptureFlow}>
              Clear
            </Button>
          </div>

          {aiSavedBatchId ? (
            <Banner
              variant="ok"
              action={
                <Button variant="secondary" size="sm" onClick={handleUndoAiBatch} loading={aiBusy}>
                  <RotateCcw size={14} />
                  Undo batch
                </Button>
              }
            >
              Saved {aiEvents.length} entries to Supabase.
            </Banner>
          ) : (
            <>
              <div className="space-y-2">
                {aiEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-[var(--rs-r-md)] border border-line bg-sunk p-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Pill variant="acc">{MODULE_LABELS[ev.module] || ev.module}</Pill>
                        <span className="rs-sm font-medium text-ink truncate">{ev.title}</span>
                      </div>
                      <p className="mt-1 rs-xs text-subtle truncate">
                        {Object.entries(ev.fields || {})
                          .filter(([, v]) => Boolean(v))
                          .slice(0, 4)
                          .map(([k, v]) => `${k}: ${v}`)
                          .join(" · ")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon
                      aria-label="Remove parsed entry"
                      onClick={() => setAiEvents((prev) => prev.filter((item) => item.id !== ev.id))}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={resetCaptureFlow}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleConfirmAiEvents}
                  loading={aiBusy}
                >
                  <Check size={14} />
                  Confirm &amp; save ({aiEvents.length})
                </Button>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Cadence Quick Launch Strip (S35 hub tie-in) */}
      <div className="space-y-2 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rs-cap text-subtle">Quick launch</span>
          <SegmentedControl<"daily" | "weekly" | "monthly">
            value={cadence}
            onChange={setCadence}
            aria-label="Quick add cadence"
            options={[
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
            ]}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickChips.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => closeCapture()}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-line bg-surface px-3 rs-xs font-medium text-ink-2 hover:text-ink hover:border-line-strong transition-colors"
            >
              {item.label}
              <ArrowRight size={12} />
            </Link>
          ))}
        </div>
      </div>

      <AppPasscodeModal
        open={passcodeOpen}
        onClose={() => setPasscodeOpen(false)}
        onSuccess={(code) => {
          const text = pendingAiRetryRef.current;
          pendingAiRetryRef.current = null;
          if (text) runAiAnalyze(text, code);
        }}
      />
    </div>
  );
}
