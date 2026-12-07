"use client";

import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CalendarDays,
  CalendarRange,
  Plus,
  Sparkles,
} from "lucide-react";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { Button, Card, CardHeader, Pill, SegmentedControl } from "@/components/v2/ui";

export type CadenceKey = "daily" | "weekly" | "monthly";

interface QuickAddItem {
  title: string;
  description: string;
  href: string;
  prefill: string;
  tag: string;
}

const CADENCE_META: Record<
  CadenceKey,
  {
    title: string;
    subtitle: string;
    items: QuickAddItem[];
  }
> = {
  daily: {
    title: "Daily cadence",
    subtitle: "High-frequency logs: expenses, habits, tasks, workouts, and meals.",
    items: [
      {
        title: "Log an expense",
        description: "Quick debit or UPI payment with automatic balance deduction.",
        href: "/v2/finance",
        prefill: "Spent ",
        tag: "Money",
      },
      {
        title: "Update daily habits",
        description: "Record completions, numeric targets, or skips for today.",
        href: "/v2/habits/daily-log",
        prefill: "Logged habit ",
        tag: "Routines",
      },
      {
        title: "Add personal or work task",
        description: "Send a task to Inbox, Today, or SquareShift.",
        href: "/v2/tasks",
        prefill: "Task ",
        tag: "Tasks",
      },
      {
        title: "Log meal or macro entry",
        description: "Capture breakfast, lunch, dinner, snack, or supplements.",
        href: "/v2/nutrition",
        prefill: "Ate ",
        tag: "Body",
      },
      {
        title: "Log workout set",
        description: "Record sets, reps, weight, and rest timer intervals.",
        href: "/v2/workout/logger",
        prefill: "Workout ",
        tag: "Body",
      },
      {
        title: "Capture Second Brain thought",
        description: "Save a fleeting note or insight straight to the vault inbox.",
        href: "/v2/second-brain/inbox",
        prefill: "Note ",
        tag: "Life",
      },
    ],
  },
  weekly: {
    title: "Weekly cadence",
    subtitle: "Checkpoints, spaced repetition reviews, training history, and life maintenance.",
    items: [
      {
        title: "Open Weekly Life Review",
        description: "Review habits, spend vs pace, workouts, and pending tasks in one modal.",
        href: "/v2/reports/summary/weekly",
        prefill: "Weekly reflection: ",
        tag: "Insights",
      },
      {
        title: "Review Second Brain cards",
        description: "Clear scheduled spaced-repetition items with recall ratings.",
        href: "/v2/second-brain/review",
        prefill: "Flashcard note ",
        tag: "Life",
      },
      {
        title: "Check workout week",
        description: "Inspect sets, PR progressions, and volume across the week.",
        href: "/v2/workout/history",
        prefill: "Workout ",
        tag: "Body",
      },
      {
        title: "Check upcoming birthdays & people",
        description: "Log meaningful catch-ups and review upcoming milestones.",
        href: "/v2/people/birthdays",
        prefill: "Met ",
        tag: "Life",
      },
    ],
  },
  monthly: {
    title: "Monthly cadence",
    subtitle: "Budgets, recurring bills, savings goals, vehicle refills, and pet care.",
    items: [
      {
        title: "Review budget planner",
        description: "Adjust category envelopes against projected monthly burn.",
        href: "/v2/finance/budget",
        prefill: "Budget ",
        tag: "Money",
      },
      {
        title: "Check recurring expenses",
        description: "Audit upcoming SIPs, EMIs, subscriptions, and bills.",
        href: "/v2/finance/recurring",
        prefill: "Spent ",
        tag: "Money",
      },
      {
        title: "Log vehicle fuel or service",
        description: "Track odometer, mileage, and cost per litre in ₹.",
        href: "/v2/vehicles/fuel",
        prefill: "Fuel ",
        tag: "Life",
      },
      {
        title: "Monthly performance summary",
        description: "Roll up category trends, habits, and cross-domain correlations.",
        href: "/v2/reports/summary/monthly",
        prefill: "Monthly note: ",
        tag: "Insights",
      },
    ],
  },
};

export function QuickAddCadenceScreen({ cadence }: { cadence: CadenceKey }) {
  const { openCapture, setWeeklyReviewOpen } = useV2Shell();
  const meta = CADENCE_META[cadence];

  return (
    <V2Page
      title="Quick add"
      breadcrumb="Capture"
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={() => openCapture({ tab: "type", cadence })}
        >
          <Sparkles size={14} />
          Open capture
        </Button>
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl<CadenceKey>
          value={cadence}
          aria-label="Quick add cadence"
          options={[
            {
              value: "daily",
              href: "/v2/quick-add/daily",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={14} />
                  Daily
                </span>
              ),
            },
            {
              value: "weekly",
              href: "/v2/quick-add/weekly",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={14} />
                  Weekly
                </span>
              ),
            },
            {
              value: "monthly",
              href: "/v2/quick-add/monthly",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarRange size={14} />
                  Monthly
                </span>
              ),
            },
          ]}
        />

        {cadence === "weekly" && (
          <Button variant="secondary" size="sm" onClick={() => setWeeklyReviewOpen(true)}>
            Launch review modal
          </Button>
        )}
      </div>

      <Card>
        <CardHeader overline="Cadence hub" title={meta.title} />
        <p className="mt-1 rs-sm text-ink-2">{meta.subtitle}</p>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {meta.items.map((item) => (
            <div
              key={item.title}
              className="flex flex-col justify-between gap-3 rounded-[var(--rs-r-lg)] border border-line bg-sunk p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="rs-sm font-semibold text-ink">{item.title}</h3>
                  <Pill variant="neutral">{item.tag}</Pill>
                </div>
                <p className="mt-1 rs-xs text-ink-2">{item.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openCapture({ tab: "type", cadence, prefill: item.prefill })}
                >
                  <Plus size={14} />
                  Capture
                </Button>
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 rs-xs font-medium text-brand hover:underline"
                >
                  Open screen
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </V2Page>
  );
}
