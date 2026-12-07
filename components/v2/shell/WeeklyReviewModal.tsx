"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Copy } from "lucide-react";
import {
  Button,
  Card,
  DeltaPill,
  ErrorState,
  KpiTile,
  ResponsiveModal,
  Skeleton,
  v2Toast,
} from "@/components/v2/ui";
import { MomentumRing } from "@/components/v2/rs/MomentumRing";
import { useWeeklyReview } from "@/hooks/v2/useWeeklyReview";
import { formatINR } from "@/lib/v2/format";

export function WeeklyReviewModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [weekOffset, setWeekOffset] = useState(0);
  const { loading, error, data, reload } = useWeeklyReview(open, weekOffset);

  async function handleCopy() {
    if (!data?.markdownSummary) return;
    try {
      await navigator.clipboard.writeText(data.markdownSummary);
      v2Toast.success("Markdown copied");
    } catch {
      v2Toast.error("Couldn’t copy Markdown. Check clipboard permissions.");
    }
  }

  function pctDelta(cur: number, prev: number): number {
    if (prev === 0) return cur > 0 ? 100 : 0;
    return Math.round(((cur - prev) / prev) * 100);
  }

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={
        <div className="flex flex-col gap-0.5">
          <span className="rs-cap">Executive weekly review</span>
          <span className="rs-h2 text-ink">
            {data ? data.rangeLabel : "Weekly review"}
          </span>
        </div>
      }
      maxWidth={760}
      tall
      zIndex={70}
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <span className="rs-xs text-subtle">
            Calculated from live data · weeks run Monday to Sunday
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              disabled={!data || loading}
              onClick={handleCopy}
            >
              <Copy className="w-4 h-4" strokeWidth={1.75} />
              Copy Markdown
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="sm"
            icon
            aria-label="Previous week"
            onClick={() => setWeekOffset((w) => w + 1)}
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon
            aria-label="Next week"
            disabled={weekOffset === 0}
            onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </div>
        {weekOffset > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)}>
            This week
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-36 rounded-[var(--rs-r-2xl)]" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
          <Skeleton className="h-32" />
        </div>
      ) : error || !data ? (
        <ErrorState onRetry={reload} />
      ) : (
        <div className="flex flex-col gap-4">
          <Card flat>
            <MomentumRing
              score={data.momentumScore}
              tierLabel={data.momentumTier}
              components={data.components}
            />
          </Card>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KpiTile
              label="Spend"
              value={formatINR(data.thisWeek.spend)}
              sub={
                <DeltaPill
                  value={pctDelta(data.thisWeek.spend, data.lastWeek.spend)}
                  invert
                />
              }
            />
            <KpiTile
              label="Habit %"
              value={`${data.thisWeek.habitPct}%`}
              sub={
                <DeltaPill
                  value={data.thisWeek.habitPct - data.lastWeek.habitPct}
                  suffix=" pts"
                />
              }
            />
            <KpiTile
              label="Workout days"
              value={data.thisWeek.wktDays}
              sub={
                <DeltaPill
                  value={pctDelta(data.thisWeek.wktDays, data.lastWeek.wktDays)}
                />
              }
            />
            <KpiTile
              label="Tasks done"
              value={data.thisWeek.tasksCount}
              sub={
                <DeltaPill
                  value={pctDelta(data.thisWeek.tasksCount, data.lastWeek.tasksCount)}
                />
              }
            />
          </div>

          <Card flat className="flex flex-col gap-1.5">
            <span className="rs-cap">Highlights</span>
            <ul className="m-0 pl-4 flex flex-col gap-1 rs-sm text-ink-2">
              {data.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </Card>

          <div className="flex flex-col gap-1.5">
            <span className="rs-cap">Markdown preview</span>
            <pre className="m-0 p-3.5 rounded-[var(--rs-r-lg)] bg-sunk text-ink rs-xs font-mono max-h-[220px] overflow-auto whitespace-pre-wrap">
              {data.markdownSummary}
            </pre>
          </div>
        </div>
      )}
    </ResponsiveModal>
  );
}
