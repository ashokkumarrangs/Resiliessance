"use client";

import React from "react";
import { ProgressBar, Ring } from "@/components/v2/ui";

export interface MomentumComponents {
  habits: number; // /30
  tasks: number; // /25
  workouts: number; // /20
  budget: number; // /15
  skills: number; // /10
}

export interface MomentumRingProps {
  score: number;
  tierLabel?: string;
  components: MomentumComponents;
  className?: string;
}

export function MomentumRing({
  score,
  tierLabel,
  components,
  className,
}: MomentumRingProps) {
  const color: "ok" | "brand" | "tol" | "bad" =
    score >= 85 ? "ok" : score >= 70 ? "brand" : score >= 50 ? "tol" : "bad";

  const rows: Array<{ label: string; value: number; max: number }> = [
    { label: "Habits", value: components.habits, max: 30 },
    { label: "Tasks", value: components.tasks, max: 25 },
    { label: "Workouts", value: components.workouts, max: 20 },
    { label: "Budget", value: components.budget, max: 15 },
    { label: "Skills", value: components.skills, max: 10 },
  ];

  return (
    <div className={`flex flex-col sm:flex-row items-center gap-5 ${className || ""}`}>
      <div className="flex flex-col items-center gap-2 shrink-0">
        <Ring percent={score} size="lg" color={color}>
          <div className="flex flex-col items-center">
            <span className="rs-num-lg text-ink">{score}</span>
            <span className="rs-xs text-subtle">of 100</span>
          </div>
        </Ring>
        {tierLabel && <span className="rs-xs font-semibold text-ink-2">{tierLabel}</span>}
      </div>

      <div className="flex-1 w-full min-w-0 flex flex-col gap-2.5">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-[12px] leading-[16px]">
              <span className="font-medium text-ink-2">{r.label}</span>
              <span className="rs-num text-subtle">
                {r.value}/{r.max}
              </span>
            </div>
            <ProgressBar
              value={(r.value / r.max) * 100}
              size="sm"
              variant={color === "ok" ? "ok" : color === "bad" ? "bad" : color === "tol" ? "tol" : "brand"}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
