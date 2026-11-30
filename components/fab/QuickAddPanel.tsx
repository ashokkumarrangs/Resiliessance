"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  X,
  Mic,
  ChevronLeft,
  Check,
  Loader2,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { format, addDays } from "date-fns";
import { parseIntent } from "./nlp/parseIntent";
import {
  buildQuestionQueue,
  Question,
  QuestionOption,
} from "./nlp/clarifyEngine";
import { executeIntent } from "./nlp/executors";
import { ModuleIntent } from "./nlp/intents";
import { PasscodeModal, getStoredPasscode } from "@/components/ai/PasscodeModal";
import { AiReviewModal } from "@/components/ai/AiReviewModal";
import { ParsedEventItem } from "@/lib/ai/gemini";
import { getClientActiveModel } from "@/lib/ai/model-preference";

// ─── Types ────────────────────────────────────────────────────────────────────

type FlowState =
  | "input"      // user typing
  | "asking"     // Q&A one question at a time
  | "confirming" // full summary card before save
  | "saving"     // saving spinner
  | "done";      // auto-closes

interface QuickAddPanelProps {
  isOpen: boolean;
  onClose: () => void;
  initialText?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function resolveDateLabel(value: string): string {
  const today = new Date();
  if (value === "today") return `Today, ${format(today, "d MMM")}`;
  if (value === "yesterday")
    return `Yesterday, ${format(addDays(today, -1), "d MMM")}`;
  if (value === "tomorrow")
    return `Tomorrow, ${format(addDays(today, 1), "d MMM")}`;
  if (value === "none") return "No due date";
  if (value === "pick") return "Pick a date";
  return value;
}

function getFieldLabel(q: Question, value: string): string {
  if (q.type === "date-chips") return resolveDateLabel(value);
  if (q.options) {
    return q.options.find((o) => o.value === value)?.label ?? value;
  }
  return value;
}

// Module display names & icons
const MODULE_META: Record<
  string,
  { label: string; icon: string }
> = {
  "finance.expense":  { label: "Finance — Expense",  icon: "💰" },
  "finance.income":   { label: "Finance — Income",   icon: "💵" },
  "finance.transfer": { label: "Finance — Transfer", icon: "🔄" },
  "habit.log":        { label: "Habit Log",          icon: "✅" },
  "task.add":         { label: "Task",               icon: "📝" },
  "workout.log":      { label: "Workout Log",        icon: "💪" },
  "nutrition.log":    { label: "Nutrition Log",      icon: "🍎" },
  "brain.add":        { label: "Second Brain Note",  icon: "💡" },
  "vehicle.fuel":     { label: "Vehicle Fuel Log",   icon: "⛽" },
  "pet.log":          { label: "Pet Log",            icon: "🐾" },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function ChipOption({
  option,
  isSelected,
  isSuggested,
  onClick,
}: {
  option: QuestionOption;
  isSelected: boolean;
  isSuggested: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer active:scale-95 ${
        isSelected
          ? "bg-primary text-primary-foreground border-primary shadow-sm"
          : isSuggested
          ? "bg-primary/10 text-primary border-primary/30"
          : "bg-background text-foreground border-border hover:bg-muted"
      }`}
    >
      {isSuggested && !isSelected && (
        <span className="mr-1 text-xs opacity-70">✦</span>
      )}
      {option.label}
    </button>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function QuickAddPanel({
  isOpen,
  onClose,
  initialText = "",
}: QuickAddPanelProps) {
  const [flowState, setFlowState] = useState<FlowState>("input");
  const [inputText, setInputText] = useState("");
  const [module, setModule] = useState<ModuleIntent>("unknown");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loadedOptions, setLoadedOptions] = useState<Record<string, QuestionOption[]>>({});
  const [textInputValue, setTextInputValue] = useState("");
  const [customDateValue, setCustomDateValue] = useState("");
  const [suggestions, setSuggestions] = useState<Record<string, string>>({});
  const [autoDetectedFields, setAutoDetectedFields] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // AI Agent states
  const [isPasscodeModalOpen, setIsPasscodeModalOpen] = useState(false);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [aiData, setAiData] = useState<{
    summary: string;
    events: ParsedEventItem[];
    clarificationQuestion?: string;
    batchId: string;
    modelUsed?: string;
  } | null>(null);

  // ── Sync initialText (from Voice panel) ───────────────────────
  useEffect(() => {
    if (isOpen) {
      setInputText(initialText);
      setFlowState("input");
      setAnswers({});
      setQuestionIndex(0);
      setModule("unknown");
      setQuestions([]);
      setSuggestions({});
      setAutoDetectedFields({});
      setLoadedOptions({});
      setTextInputValue("");
      setCustomDateValue("");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, initialText]);

  // ── Load async options for current question ───────────────────
  const currentQuestion = questions[questionIndex] ?? null;

  useEffect(() => {
    if (!currentQuestion?.loadOptions) return;
    if (loadedOptions[currentQuestion.id]) return; // already loaded

    currentQuestion.loadOptions().then((opts) => {
      setLoadedOptions((prev) => ({
        ...prev,
        [currentQuestion.id]: opts,
      }));
    });
  }, [currentQuestion, loadedOptions]);

  // ── Start Q&A ────────────────────────────────────────────────
  const startQA = useCallback(
    (detectedModule: ModuleIntent, detectedSuggestions: Record<string, string>) => {
      const fullQueue = buildQuestionQueue(detectedModule, detectedSuggestions, {});

      // Pre-answer fields the user already stated explicitly in their input text.
      // Rules:
      //   - Only text/number/textarea questions can be pre-answered (chip questions
      //     require the user to pick from a list they haven't seen yet).
      //   - The extracted value must be non-empty.
      // Everything else goes into the remaining question queue to be asked.
      const preAnswered: Record<string, string> = {};
      const remainingQueue: Question[] = [];

      for (const q of fullQueue) {
        const extracted = detectedSuggestions[q.id];
        const canAutoAnswer =
          extracted &&
          extracted.trim() !== "" &&
          (q.type === "text" || q.type === "number" || q.type === "textarea");

        if (canAutoAnswer) {
          preAnswered[q.id] = extracted.trim();
        } else {
          remainingQueue.push(q);
        }
      }

      setModule(detectedModule);
      setSuggestions(detectedSuggestions);
      setQuestions(remainingQueue);
      setQuestionIndex(0);
      setAnswers(preAnswered);
      setAutoDetectedFields(preAnswered);
      setTextInputValue(detectedSuggestions[remainingQueue[0]?.id] ?? "");

      if (remainingQueue.length === 0) {
        // All fields extracted from input — skip Q&A, go to confirmation
        setFlowState("confirming");
      } else {
        setFlowState("asking");
      }
    },
    []
  );

  const handleAddClick = () => {
    const parsed = parseIntent(inputText);
    if (parsed.module === "unknown" || parsed.confidence < 0.5) {
      // Unknown module — first question will be "What are you adding?"
      startQA("unknown", {});
    } else {
      startQA(parsed.module, parsed.suggestions);
    }
  };

  const runAiAgent = async (passcodeToUse?: string) => {
    if (!inputText.trim()) return;
    const passcode = passcodeToUse || getStoredPasscode();

    setIsAnalyzingAi(true);
    try {
      const res = await fetch("/api/ai/process", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": passcode,
          "x-gemini-model": getClientActiveModel(),
        },
        body: JSON.stringify({
          text: inputText.trim(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
          date: new Date().toISOString().split("T")[0],
        }),
      });

      if (res.status === 401) {
        setIsPasscodeModalOpen(true);
        setIsAnalyzingAi(false);
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to analyze text with AI agent.");
      }

      setAiData({
        summary: data.summary,
        events: data.events || [],
        clarificationQuestion: data.clarificationQuestion,
        batchId: data.batchId,
        modelUsed: data.modelUsed,
      });

      setIsReviewOpen(true);
    } catch (err: any) {
      toast.error(err?.message || "AI Agent error. You can retry or use Step-by-step Add.", {
        action: {
          label: "Step-by-step",
          onClick: handleAddClick,
        },
      });
    } finally {
      setIsAnalyzingAi(false);
    }
  };

  const handleAskAgentClick = () => {
    const passcode = getStoredPasscode();
    if (!passcode) {
      setIsPasscodeModalOpen(true);
    } else {
      runAiAgent(passcode);
    }
  };

  // ── Answer a question ────────────────────────────────────────
  const answerQuestion = useCallback(
    (questionId: string, value: string) => {
      const newAnswers = { ...answers, [questionId]: value };
      setAnswers(newAnswers);

      const nextIndex = questionIndex + 1;

      // Special case: if module question answered, rebuild queue
      if (questionId === "module") {
        const newModule = value as ModuleIntent;
        const newQueue = buildQuestionQueue(newModule, suggestions, newAnswers);
        setModule(newModule);
        setQuestions(newQueue);
        setQuestionIndex(0);
        setTextInputValue(suggestions[newQueue[0]?.id] ?? "");
        return;
      }

      // Special case: habit value = custom → show a text input next (handled via textInputValue)
      // We stay on same question, just switch to custom input mode — handled in render.

      if (nextIndex >= questions.length) {
        // All questions done → go to confirmation
        setFlowState("confirming");
      } else {
        setQuestionIndex(nextIndex);
        const nextQ = questions[nextIndex];
        setTextInputValue(suggestions[nextQ.id] ?? "");
        setCustomDateValue("");
      }
    },
    [answers, questionIndex, questions, suggestions]
  );

  const handleTextSubmit = () => {
    const val = textInputValue.trim();
    if (!val && currentQuestion?.required) return;
    answerQuestion(currentQuestion.id, val || "__skipped__");
  };

  const handleSkip = () => {
    answerQuestion(currentQuestion.id, "");
  };

  const handleDateSubmit = () => {
    const val = customDateValue || format(new Date(), "yyyy-MM-dd");
    answerQuestion(currentQuestion.id, val);
  };

  // ── Back & Edit ───────────────────────────────────────────────
  const handleBackToEdit = () => {
    setQuestionIndex(0);
    setTextInputValue(suggestions[questions[0]?.id] ?? answers[questions[0]?.id] ?? "");
    setFlowState("asking");
  };

  // ── Save ─────────────────────────────────────────────────────
  const handleSave = async () => {
    setIsSaving(true);
    setFlowState("saving");
    const result = await executeIntent(module, answers);
    setIsSaving(false);
    if (result.ok) {
      toast.success(result.message);
      onClose();
    } else {
      toast.error(`Failed to save: ${result.error}`);
      setFlowState("confirming");
    }
  };

  // ── Current question options (merged static + loaded) ────────
  const currentOptions: QuestionOption[] = currentQuestion
    ? (currentQuestion.options ?? loadedOptions[currentQuestion.id] ?? [])
    : [];

  const isLoadingOptions =
    currentQuestion?.loadOptions && !loadedOptions[currentQuestion.id];

  // ── Render ───────────────────────────────────────────────────

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[210] bg-background/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-[220] bg-card border-t border-border rounded-t-3xl shadow-zenith animate-in slide-in-from-bottom duration-300 sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl sm:mx-auto flex flex-col max-h-[88vh]">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {/* ─── INPUT STATE ───────────────────────────────────── */}
        {flowState === "input" && (
          <div className="px-5 pt-2 pb-8 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-black tracking-tight">Quick Add</h2>
                <p className="text-xs text-muted-foreground font-medium mt-0.5">
                  Describe what you want to add
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="e.g. spent 400 on onions, completed workout, add task call dentist…"
              rows={3}
              className="w-full bg-muted rounded-2xl px-4 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground/50 outline-none resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (inputText.trim()) handleAddClick();
                }
              }}
            />

            <div className="space-y-2.5">
              <button
                onClick={handleAskAgentClick}
                disabled={!inputText.trim() || isAnalyzingAi}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground text-sm font-black disabled:opacity-40 hover:bg-primary/90 transition-all cursor-pointer active:scale-[0.98] flex items-center justify-center gap-2 shadow-md"
              >
                {isAnalyzingAi ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Analyzing with AI Agent...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} />
                    Process with AI Agent →
                  </>
                )}
              </button>

              <div className="flex gap-2.5">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddClick}
                  disabled={!inputText.trim()}
                  className="flex-1 py-2.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted disabled:opacity-40 transition-all cursor-pointer"
                >
                  Step-by-step Add
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── ASKING STATE ──────────────────────────────────── */}
        {flowState === "asking" && currentQuestion && (
          <div className="px-5 pt-2 pb-8 flex flex-col gap-4 overflow-y-auto flex-1">
            {/* Header */}
            <div className="flex items-center justify-between shrink-0">
              <button
                onClick={() => {
                  if (questionIndex === 0) {
                    setFlowState("input");
                  } else {
                    setQuestionIndex((i) => i - 1);
                    const prevQ = questions[questionIndex - 1];
                    setTextInputValue(answers[prevQ.id] ?? suggestions[prevQ.id] ?? "");
                  }
                }}
                className="flex items-center gap-1 text-xs font-bold text-muted-foreground cursor-pointer"
              >
                <ChevronLeft size={14} /> Back
              </button>

              {/* Progress dots */}
              <div className="flex items-center gap-1">
                {questions.map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-full transition-all ${
                      i === questionIndex
                        ? "w-4 h-2 bg-primary"
                        : i < questionIndex
                        ? "w-2 h-2 bg-primary/50"
                        : "w-2 h-2 bg-border"
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Module badge */}
            {module !== "unknown" && MODULE_META[module] && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-base">{MODULE_META[module].icon}</span>
                <span className="text-xs font-bold text-muted-foreground">
                  {MODULE_META[module].label}
                </span>
              </div>
            )}

            {/* Detected fields summary — shows what NLP already picked up */}
            {Object.keys(autoDetectedFields).length > 0 && (
              <div className="bg-primary/8 border border-primary/20 rounded-xl px-3 py-2.5 shrink-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-primary/70 mb-1.5">
                  Detected from your input
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(autoDetectedFields).map(([fieldId, value]) => (
                    <span
                      key={fieldId}
                      className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-lg"
                    >
                      <Check size={10} />
                      {value}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => setFlowState("input")}
                  className="text-[10px] font-bold text-primary/60 mt-1.5 cursor-pointer hover:text-primary"
                >
                  ← Edit input
                </button>
              </div>
            )}

            {/* Question */}
            <div className="shrink-0">
              <h3 className="text-xl font-black tracking-tight text-foreground">
                {currentQuestion.label}
              </h3>
              {currentQuestion.skippable && (
                <p className="text-xs text-muted-foreground/60 font-medium mt-0.5">
                  Optional — tap Skip to leave blank
                </p>
              )}
            </div>

            {/* Answer UI */}
            <div className="flex-1">
              {/* Chips */}
              {(currentQuestion.type === "chips" || currentQuestion.type === "date-chips") && (
                <>
                  {isLoadingOptions ? (
                    <div className="flex justify-center py-4">
                      <Loader2 size={20} className="animate-spin text-muted-foreground" />
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {currentOptions.map((opt) => {
                        const isSuggested =
                          currentQuestion.suggestion !== undefined &&
                          (opt.value === currentQuestion.suggestion ||
                            opt.label
                              .toLowerCase()
                              .includes(
                                (currentQuestion.suggestion ?? "").toLowerCase()
                              ));
                        return (
                          <ChipOption
                            key={opt.value}
                            option={opt}
                            isSelected={answers[currentQuestion.id] === opt.value}
                            isSuggested={isSuggested}
                            onClick={() => {
                              if (currentQuestion.type === "date-chips" && opt.value === "pick") {
                                // Stay on question, show date input
                                setCustomDateValue(format(new Date(), "yyyy-MM-dd"));
                              } else {
                                answerQuestion(currentQuestion.id, opt.value);
                              }
                            }}
                          />
                        );
                      })}
                      {/* Custom date input */}
                      {currentQuestion.type === "date-chips" && customDateValue && (
                        <div className="w-full mt-2 flex gap-2 items-center">
                          <input
                            type="date"
                            value={customDateValue}
                            onChange={(e) => setCustomDateValue(e.target.value)}
                            className="flex-1 bg-muted rounded-xl px-3 py-2.5 text-sm font-medium text-foreground outline-none border border-border"
                          />
                          <button
                            onClick={handleDateSubmit}
                            className="px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold cursor-pointer"
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Text / Number input */}
              {(currentQuestion.type === "text" ||
                currentQuestion.type === "number" ||
                currentQuestion.type === "textarea") && (
                <div className="space-y-2">
                  {/* Suggestion chip (if NLP extracted something) */}
                  {currentQuestion.suggestion && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      <ChipOption
                        option={{
                          label: currentQuestion.suggestion,
                          value: currentQuestion.suggestion,
                        }}
                        isSelected={false}
                        isSuggested={true}
                        onClick={() =>
                          setTextInputValue(currentQuestion.suggestion!)
                        }
                      />
                    </div>
                  )}

                  {currentQuestion.type === "textarea" ? (
                    <textarea
                      value={textInputValue}
                      onChange={(e) => setTextInputValue(e.target.value)}
                      placeholder={currentQuestion.placeholder ?? ""}
                      rows={4}
                      className="w-full bg-muted rounded-2xl px-4 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground/50 outline-none resize-none"
                      autoFocus
                    />
                  ) : (
                    <input
                      type={currentQuestion.type === "number" ? "number" : "text"}
                      value={textInputValue}
                      onChange={(e) => setTextInputValue(e.target.value)}
                      placeholder={currentQuestion.placeholder ?? ""}
                      className="w-full bg-muted rounded-2xl px-4 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground/50 outline-none"
                      autoFocus
                      inputMode={currentQuestion.type === "number" ? "decimal" : "text"}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleTextSubmit();
                      }}
                    />
                  )}

                  <div className="flex gap-2">
                    {currentQuestion.skippable && (
                      <button
                        onClick={handleSkip}
                        className="flex-1 py-2.5 rounded-xl border border-border text-sm font-bold text-muted-foreground cursor-pointer hover:bg-muted"
                      >
                        Skip
                      </button>
                    )}
                    <button
                      onClick={handleTextSubmit}
                      disabled={!textInputValue.trim() && currentQuestion.required}
                      className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold disabled:opacity-40 cursor-pointer active:scale-[0.98]"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── CONFIRMING STATE ──────────────────────────────── */}
        {flowState === "confirming" && (
          <div className="px-5 pt-2 pb-8 flex flex-col gap-4 overflow-y-auto flex-1">
            <div className="flex items-center justify-between shrink-0">
              <h2 className="text-base font-black tracking-tight">
                Confirm & Save
              </h2>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {MODULE_META[module] && (
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-2xl">{MODULE_META[module].icon}</span>
                <div>
                  <p className="text-base font-black text-foreground">
                    {MODULE_META[module].label}
                  </p>
                  <p className="text-xs text-muted-foreground font-medium">
                    Here's what I'll save:
                  </p>
                </div>
              </div>
            )}

            {/* Summary card — shows ALL fields: auto-detected + Q&A answered */}
            <div className="bg-muted rounded-2xl divide-y divide-border overflow-hidden">
              {/* Auto-detected fields from NLP */}
              {Object.entries(autoDetectedFields).map(([fieldId, value]) => (
                <div
                  key={`auto-${fieldId}`}
                  className="flex items-start justify-between px-4 py-3 gap-3"
                >
                  <span className="text-xs font-bold text-muted-foreground capitalize shrink-0">
                    {fieldId.replace(/_/g, " ")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-primary/60 bg-primary/10 px-1.5 py-0.5 rounded">
                      from input
                    </span>
                    <span className="text-sm font-bold text-foreground text-right">
                      {value}
                    </span>
                  </div>
                </div>
              ))}
              {/* Q&A answered fields */}
              {questions
                .filter((q) => q.id !== "module" && answers[q.id] && answers[q.id] !== "__skipped__")
                .map((q) => (
                  <div
                    key={q.id}
                    className="flex items-start justify-between px-4 py-3 gap-3"
                  >
                    <span className="text-xs font-bold text-muted-foreground capitalize shrink-0">
                      {q.label.replace("?", "")}
                    </span>
                    <span className="text-sm font-bold text-foreground text-right">
                      {getFieldLabel(q, answers[q.id])}
                    </span>
                  </div>
                ))}
            </div>

            <div className="flex gap-3 shrink-0">
              <button
                onClick={handleBackToEdit}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl border border-border text-sm font-bold text-muted-foreground hover:bg-muted transition-all cursor-pointer"
              >
                <ChevronLeft size={15} /> Back & Edit
              </button>
              <button
                onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Check size={15} /> Save
              </button>
            </div>
          </div>
        )}

        {/* ─── SAVING STATE ──────────────────────────────────── */}
        {flowState === "saving" && (
          <div className="px-5 py-16 flex flex-col items-center gap-4">
            <Loader2 size={32} className="animate-spin text-primary" />
            <p className="text-sm font-bold text-muted-foreground">Saving…</p>
          </div>
        )}
      </div>

      {/* Passcode Modal */}
      <PasscodeModal
        isOpen={isPasscodeModalOpen}
        onClose={() => setIsPasscodeModalOpen(false)}
        onSuccess={(code) => {
          setIsPasscodeModalOpen(false);
          runAiAgent(code);
        }}
      />

      {/* AI Review Screen */}
      {aiData && (
        <AiReviewModal
          isOpen={isReviewOpen}
          onClose={() => {
            setIsReviewOpen(false);
            onClose();
          }}
          rawInput={inputText}
          summary={aiData.summary}
          initialEvents={aiData.events}
          clarificationQuestion={aiData.clarificationQuestion}
          batchId={aiData.batchId}
          modelUsed={aiData.modelUsed}
          onUndoSuccess={() => {
            toast.info("Batch rolled back.");
          }}
        />
      )}
    </>
  );
}
