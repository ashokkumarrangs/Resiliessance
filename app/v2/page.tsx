"use client";

import React from "react";
import { Star } from "lucide-react";
import { Button, Card, CardHeader, KpiTile, Pill } from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { formatFullDateHeader, getGreeting } from "@/lib/v2/format";

/**
 * Temporary Phase 2 landing page at /v2.
 * Phase 3 replaces this with full S1 Today (Morning Briefing, Needs Attention,
 * Agenda, Review Due, Work Projects, Training, Focus Skill, Pets, Fleet).
 */
export default function V2TodayPlaceholderPage() {
  const { userFirstName, counts, alerts, setWeeklyReviewOpen, openCapture } = useV2Shell();

  return (
    <V2Page
      title="Today"
      actions={
        <Button variant="secondary" size="sm" onClick={() => setWeeklyReviewOpen(true)}>
          <Star className="w-4 h-4" strokeWidth={1.75} />
          Weekly Life Review
        </Button>
      }
    >
      <div className="flex flex-col gap-1">
        <div className="rs-cap">{formatFullDateHeader()} · V3.0</div>
        <h1 className="rs-h1 text-ink">
          {getGreeting()}, {userFirstName}
        </h1>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiTile label="Today’s tasks" value={counts.tasks} sub="pending top-level" />
        <KpiTile label="Open work" value={counts.work} sub="SquareShift items" />
        <KpiTile label="Review due" value={counts.brain} sub="Second Brain cards" />
        <KpiTile
          label="Alerts"
          value={alerts.length}
          valueTone={alerts.length > 0 ? "danger" : "default"}
          sub="live thresholds"
        />
      </div>

      <Card>
        <CardHeader
          title="Shell & overlays ready"
          action={<Pill variant="acc">Phase 2</Pill>}
        />
        <p className="rs-sm text-ink-2 mb-3">
          Desktop sidebar, tablet rail, mobile tab bar, Command Palette (⌘K), Alerts, and
          Spaces launcher are active. Phase 3 builds the full Today dashboard, Activity
          timeline, Weekly Life Review, and Task completion.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => openCapture({ tab: "type" })}>
            Open Capture
          </Button>
        </div>
      </Card>
    </V2Page>
  );
}
