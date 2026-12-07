"use client";

import React, { useEffect, useMemo, useState } from "react";
import { calculateNextOccurrence, RecurrenceType } from "@/lib/task-recurrence";
import { formatDate, formatTime12h, todayISO, toISODate } from "@/lib/v2/format";
import { Button, DateInput, ResponsiveModal, TimeInput } from "@/components/v2/ui";
import { cn } from "@/lib/utils";

export interface TaskCompletionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (completedAtISO: string) => void | Promise<void>;
  taskTitle: string;
  recurrenceType?: RecurrenceType | string | null;
  recurrenceInterval?: number;
  recurrenceDays?: number[] | null;
  recurrenceAnchor?: string | null;
  dueDate?: string | null;
}

type TimeChoice = "now" | "15m" | "1h" | "custom";

export function TaskCompletionModal({
  open,
  onClose,
  onConfirm,
  taskTitle,
  recurrenceType,
  recurrenceInterval,
  recurrenceDays,
  recurrenceAnchor,
  dueDate,
}: TaskCompletionModalProps) {
  const [choice, setChoice] = useState<TimeChoice>("now");
  const [customDate, setCustomDate] = useState(todayISO());
  const [customTime, setCustomTime] = useState("12:00");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const now = new Date();
      setChoice("now");
      setCustomDate(toISODate(now));
      setCustomTime(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      );
      setSubmitting(false);
    }
  }, [open]);

  const times = useMemo(() => {
    const now = new Date();
    const m15 = new Date(now.getTime() - 15 * 60_000);
    const h1 = new Date(now.getTime() - 60 * 60_000);
    return {
      nowIso: now.toISOString(),
      nowLabel: formatTime12h(now.toISOString()),
      m15Iso: m15.toISOString(),
      m15Label: formatTime12h(m15.toISOString()),
      h1Iso: h1.toISOString(),
      h1Label: formatTime12h(h1.toISOString()),
    };
  }, [open]);

  const nextDueLabel = useMemo(() => {
    if (!recurrenceType || recurrenceType === "none") return null;
    const nextDate = calculateNextOccurrence(dueDate, {
      recurrenceType: recurrenceType as RecurrenceType,
      recurrenceInterval,
      recurrenceDays,
      recurrenceAnchor,
    });
    if (!nextDate) return null;
    return formatDate(toISODate(nextDate));
  }, [recurrenceType, recurrenceInterval, recurrenceDays, recurrenceAnchor, dueDate]);

  async function handleSubmit() {
    if (submitting) return;
    let completedAtISO = times.nowIso;
    if (choice === "15m") completedAtISO = times.m15Iso;
    else if (choice === "1h") completedAtISO = times.h1Iso;
    else if (choice === "custom") {
      const parsed = new Date(`${customDate}T${customTime || "00:00"}:00`);
      if (!Number.isNaN(parsed.getTime())) {
        completedAtISO = parsed.toISOString();
      }
    }
    setSubmitting(true);
    try {
      await onConfirm(completedAtISO);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  const options: Array<{ id: TimeChoice; label: string; time?: string }> = [
    { id: "now", label: "Now", time: times.nowLabel },
    { id: "15m", label: "15 min ago", time: times.m15Label },
    { id: "1h", label: "1 hour ago", time: times.h1Label },
    { id: "custom", label: "Custom date & time" },
  ];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Mark complete"
      maxWidth={440}
      zIndex={70}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" loading={submitting} onClick={handleSubmit}>
            Mark complete
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="rs-sm text-ink-2 font-medium line-clamp-2">{taskTitle}</p>

        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Completion time">
          {options.map((opt) => {
            const active = choice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setChoice(opt.id)}
                className={cn(
                  "w-full min-h-[44px] px-3.5 py-2.5 rounded-[var(--rs-r-md)] border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors",
                  active
                    ? "bg-brand-soft border-brand text-brand-ink font-semibold"
                    : "bg-surface border-line text-ink hover:bg-surface-2"
                )}
              >
                <span className="flex items-center gap-2.5 text-[14px]">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "w-4 h-4 rounded-full border-2 grid place-items-center shrink-0",
                      active ? "border-brand" : "border-line-strong"
                    )}
                  >
                    {active && <span className="w-2 h-2 rounded-full bg-brand" />}
                  </span>
                  <span>{opt.label}</span>
                </span>
                {opt.time && (
                  <span className="rs-num rs-xs text-subtle">{opt.time}</span>
                )}
              </button>
            );
          })}
        </div>

        {choice === "custom" && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <DateInput
              aria-label="Completion date"
              value={customDate}
              maxToday
              onChange={(e) => setCustomDate(e.target.value)}
            />
            <TimeInput
              aria-label="Completion time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
            />
          </div>
        )}

        {nextDueLabel && (
          <p className="rs-xs text-subtle">
            Next one will be created for {nextDueLabel}
          </p>
        )}
      </div>
    </ResponsiveModal>
  );
}
