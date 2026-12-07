"use client";

import React from "react";
import {
  AlertTriangle,
  Check,
  CircleDashed,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { Pill, PillVariant } from "@/components/v2/ui";
import type { HabitStatus } from "@/lib/habit-scoring";

const STATUS_META: Record<
  HabitStatus,
  { variant: PillVariant; label: string; icon: React.ReactNode }
> = {
  Success: {
    variant: "ok",
    label: "Success",
    icon: <Check className="w-3 h-3" />,
  },
  Tolerance: {
    variant: "tol",
    label: "Tolerance",
    icon: <AlertTriangle className="w-3 h-3" />,
  },
  Critical: {
    variant: "crit",
    label: "Critical",
    icon: <ShieldAlert className="w-3 h-3" />,
  },
  Failure: {
    variant: "fail",
    label: "Missed",
    icon: <X className="w-3 h-3" />,
  },
  Joker: {
    variant: "joker",
    label: "Joker",
    icon: <Sparkles className="w-3 h-3" />,
  },
  "Not Entered": {
    variant: "neutral",
    label: "Pending",
    icon: <CircleDashed className="w-3 h-3" />,
  },
};

export function HabitStatusPill({ status }: { status: HabitStatus }) {
  const meta = STATUS_META[status] || STATUS_META["Not Entered"];
  return (
    <Pill variant={meta.variant} icon={meta.icon}>
      {meta.label}
    </Pill>
  );
}
