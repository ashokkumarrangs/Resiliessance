"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { BottomSheet, Pill, Popover, RowButton } from "@/components/v2/ui";
import { useV2Shell } from "./ShellContext";

function AlertsList({ onNavigate }: { onNavigate: (href: string) => void }) {
  const { alerts } = useV2Shell();

  if (alerts.length === 0) {
    return <p className="rs-sm text-subtle py-4 text-center">All clear.</p>;
  }

  return (
    <div className="flex flex-col">
      {alerts.map((a) => (
        <RowButton
          key={a.id}
          tight
          singleLineMobile
          onClick={() => onNavigate(a.href)}
        >
          <Pill variant={a.severity === "err" ? "err" : "warn"}>{a.badge}</Pill>
          <span className="flex-1 min-w-0 rs-sm text-ink truncate">
            <strong className="font-semibold">{a.subject}</strong> {a.text}
          </span>
          <ChevronRight className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
        </RowButton>
      ))}
    </div>
  );
}

/** Desktop alerts popover anchored to the top bar Bell button. */
export function AlertsPopover({
  anchorRef,
}: {
  anchorRef: React.RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const { alerts, alertsOpen, setAlertsOpen } = useV2Shell();

  return (
    <Popover
      open={alertsOpen}
      onClose={() => setAlertsOpen(false)}
      anchorRef={anchorRef}
      width={380}
    >
      <div className="flex items-center justify-between py-2 border-b border-line">
        <span className="rs-h3 text-ink">Alerts</span>
        <Pill>{alerts.length}</Pill>
      </div>
      <AlertsList
        onNavigate={(href) => {
          setAlertsOpen(false);
          router.push(href);
        }}
      />
    </Popover>
  );
}

/** Mobile alerts bottom sheet. */
export function AlertsMobileSheet() {
  const router = useRouter();
  const { alerts, alertsOpen, setAlertsOpen } = useV2Shell();

  return (
    <BottomSheet
      open={alertsOpen}
      onClose={() => setAlertsOpen(false)}
      title={
        <span className="flex items-center gap-2">
          <span>Alerts</span>
          <Pill>{alerts.length}</Pill>
        </span>
      }
      zIndex={70}
    >
      <AlertsList
        onNavigate={(href) => {
          setAlertsOpen(false);
          router.push(href);
        }}
      />
    </BottomSheet>
  );
}
