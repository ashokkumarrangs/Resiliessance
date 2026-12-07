"use client";

import React from "react";
import { CheckCircle2, Info, TriangleAlert, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { Lead } from "./List";

export type BannerVariant = "info" | "ok" | "warn" | "err";

const BANNER_STYLES: Record<BannerVariant, string> = {
  info: "bg-brand-soft text-brand-ink",
  ok: "bg-success-soft text-rs-success",
  warn: "bg-tolerance-soft text-tolerance",
  err: "bg-danger-soft text-rs-danger",
};

const BANNER_ICONS: Record<BannerVariant, React.ReactNode> = {
  info: <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />,
  ok: <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />,
  warn: <TriangleAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />,
  err: <OctagonAlert className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />,
};

export interface BannerProps {
  variant?: BannerVariant;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function Banner({ variant = "info", children, action, className }: BannerProps) {
  return (
    <div
      role={variant === "err" ? "alert" : "status"}
      className={cn(
        "flex items-start justify-between gap-3 px-3.5 py-3 rounded-[var(--rs-r-lg)] text-[13px] leading-[18px]",
        BANNER_STYLES[variant],
        className
      )}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {BANNER_ICONS[variant]}
        <div className="min-w-0">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rs-skeleton rounded-[var(--rs-r-sm)]", className)} />;
}

/** Standard screen-shaped loading skeleton per UI_SPEC §3.7. */
export function ScreenSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-7 w-[40%]" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Skeleton className="h-24 rounded-[var(--rs-r-lg)]" />
        <Skeleton className="h-24 rounded-[var(--rs-r-lg)]" />
        <Skeleton className="h-24 rounded-[var(--rs-r-lg)]" />
        <Skeleton className="h-24 rounded-[var(--rs-r-lg)]" />
      </div>
      <Skeleton className="h-[220px] rounded-[var(--rs-r-2xl)]" />
      <Skeleton className="h-[220px] rounded-[var(--rs-r-2xl)]" />
    </div>
  );
}

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border-[1.5px] border-dashed border-line-strong rounded-[var(--rs-r-2xl)] px-5 py-7 flex flex-col items-center text-center gap-2.5",
        className
      )}
    >
      <Lead variant="acc" className="w-11 h-11 rounded-[var(--rs-r-lg)]">
        <span className="w-6 h-6 flex items-center justify-center">{icon}</span>
      </Lead>
      <h3 className="rs-h3 text-ink">{title}</h3>
      <p className="rs-sm text-subtle max-w-[380px]">{body}</p>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export interface ErrorStateProps {
  onRetry: () => void;
  retrying?: boolean;
  title?: string;
  body?: string;
  className?: string;
}

export function ErrorState({
  onRetry,
  retrying = false,
  title = "Couldn’t load this page",
  body = "Check your connection and try again. Nothing you logged was lost.",
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "border-[1.5px] border-dashed border-line-strong rounded-[var(--rs-r-2xl)] px-5 py-7 flex flex-col items-center text-center gap-2.5",
        className
      )}
    >
      <span className="w-11 h-11 rounded-[var(--rs-r-lg)] bg-danger-soft text-rs-danger grid place-items-center">
        <TriangleAlert className="w-6 h-6" strokeWidth={1.75} />
      </span>
      <h3 className="rs-h3 text-ink">{title}</h3>
      <p className="rs-sm text-subtle max-w-[380px]">{body}</p>
      <Button variant="primary" size="sm" loading={retrying} onClick={onRetry} className="mt-1">
        Try again
      </Button>
    </div>
  );
}
