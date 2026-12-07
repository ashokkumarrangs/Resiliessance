"use client";

import React from "react";
import { Pill } from "@/components/v2/ui";

export type TimelineDomain =
  | "money"
  | "habits"
  | "workouts"
  | "skills"
  | "vehicles"
  | "tasks"
  | "manual";

const DOT_COLORS: Record<TimelineDomain, string> = {
  money: "var(--rs-chart-4)",
  habits: "var(--rs-success)",
  workouts: "var(--rs-chart-1)",
  skills: "var(--rs-chart-3)",
  vehicles: "var(--rs-chart-5)",
  tasks: "var(--rs-brand)",
  manual: "var(--rs-joker)",
};

export interface TimelineItemProps {
  timeLabel?: string | null;
  domain: TimelineDomain;
  title: string;
  meta?: string | null;
  amountLabel?: string | null;
  amountTone?: "default" | "success" | "danger";
  moodEmoji?: string | null;
  moodLabel?: string | null;
  location?: string | null;
  people?: string[];
  onClick?: () => void;
}

export function TimelineItem({
  timeLabel,
  domain,
  title,
  meta,
  amountLabel,
  amountTone = "default",
  moodEmoji,
  moodLabel,
  location,
  people = [],
  onClick,
}: TimelineItemProps) {
  const toneClass =
    amountTone === "success"
      ? "text-rs-success"
      : amountTone === "danger"
      ? "text-rs-danger"
      : "text-ink";

  return (
    <div
      onClick={onClick}
      className={`flex items-start gap-3 py-2.5 border-b border-line last:border-b-0 ${
        onClick ? "cursor-pointer hover:bg-surface-2 rounded-[var(--rs-r-sm)] px-1.5 -mx-1.5" : ""
      }`}
    >
      <span className="rs-xs text-subtle w-14 shrink-0 pt-0.5 tabular-nums">
        {timeLabel || "All day"}
      </span>
      <span
        aria-hidden="true"
        className="w-2.5 h-2.5 rounded-full shrink-0 mt-1.5"
        style={{ backgroundColor: DOT_COLORS[domain] }}
      />
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        <div className="text-[13px] leading-[18px] font-semibold text-ink truncate">
          {title}
        </div>
        {(meta || location || moodLabel || people.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {meta && <span className="rs-xs text-subtle">{meta}</span>}
            {location && <span className="rs-xs text-subtle">· {location}</span>}
            {moodLabel && (
              <Pill variant="joker">
                {moodEmoji ? `${moodEmoji} ` : ""}
                {moodLabel}
              </Pill>
            )}
            {people.map((p) => (
              <Pill key={p} variant="neutral">
                {p}
              </Pill>
            ))}
          </div>
        )}
      </div>
      {amountLabel && (
        <span className={`rs-num rs-sm shrink-0 ${toneClass}`}>{amountLabel}</span>
      )}
    </div>
  );
}
