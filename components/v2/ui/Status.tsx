"use client";

import React from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type PillVariant =
  | "neutral"
  | "ok"
  | "tol"
  | "fail"
  | "crit"
  | "joker"
  | "warn"
  | "err"
  | "acc"
  | "ink";

const PILL_STYLES: Record<PillVariant, string> = {
  neutral: "bg-unlogged-soft text-unlogged",
  ok: "bg-success-soft text-rs-success",
  tol: "bg-tolerance-soft text-tolerance",
  fail: "bg-failure-soft text-failure",
  crit: "bg-critical-soft text-critical",
  joker: "bg-joker-soft text-joker",
  warn: "bg-tolerance-soft text-tolerance",
  err: "bg-danger-soft text-rs-danger",
  acc: "bg-brand-soft text-brand-ink",
  ink: "bg-ink text-canvas",
};

export interface PillProps {
  variant?: PillVariant;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function Pill({ variant = "neutral", icon, children, className }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 h-[22px] px-2 rounded-[var(--rs-r-pill)] text-[12px] leading-[16px] font-semibold whitespace-nowrap max-w-full overflow-hidden text-ellipsis shrink-0",
        PILL_STYLES[variant],
        className
      )}
    >
      {icon && <span className="w-3.5 h-3.5 shrink-0 flex items-center justify-center">{icon}</span>}
      <span className="truncate">{children}</span>
    </span>
  );
}

/** 8px status dot in currentColor (or specified variant). */
export function Dot({
  color = "currentColor",
  className,
}: {
  color?: "currentColor" | "brand" | "success" | "tolerance" | "failure" | "danger" | "subtle";
  className?: string;
}) {
  const colorClass =
    color === "brand"
      ? "text-brand"
      : color === "success"
      ? "text-rs-success"
      : color === "tolerance"
      ? "text-tolerance-fill"
      : color === "failure"
      ? "text-failure"
      : color === "danger"
      ? "text-rs-danger"
      : color === "subtle"
      ? "text-subtle"
      : "text-current";

  return (
    <span
      aria-hidden="true"
      className={cn("inline-block w-2 h-2 rounded-full bg-current shrink-0", colorClass, className)}
    />
  );
}

/** Numeric count badge for nav items, tabs, chips. */
export function Count({
  children,
  active = false,
  inActiveNav = false,
  className,
}: {
  children: React.ReactNode;
  active?: boolean;
  inActiveNav?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-grid place-items-center min-w-[20px] h-5 px-1.5 rounded-full text-[12px] leading-[16px] font-semibold tabular-nums",
        inActiveNav
          ? "bg-[color-mix(in_srgb,var(--rs-on-brand)_22%,transparent)] text-on-brand"
          : active
          ? "bg-brand text-on-brand"
          : "bg-canvas text-ink-2",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Alert count badge anchored to top-right of the Bell icon button. */
export function AlertBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} alerts`}
      className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-[9px] bg-[var(--rs-danger)] text-white text-[11px] leading-[18px] font-bold grid place-items-center pointer-events-none tabular-nums"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export type ProgressVariant = "brand" | "ok" | "tol" | "bad" | "ink";

const PROGRESS_FILLS: Record<ProgressVariant, string> = {
  brand: "bg-brand",
  ok: "bg-[var(--rs-success)]",
  tol: "bg-tolerance-fill",
  bad: "bg-[var(--rs-danger)]",
  ink: "bg-ink",
};

export interface ProgressBarProps {
  value: number; // 0..100
  variant?: ProgressVariant;
  size?: "sm" | "lg" | "xl";
  pace?: number; // 0..100 optional vertical pace marker
  className?: string;
  "aria-label"?: string;
}

export function ProgressBar({
  value,
  variant = "brand",
  size = "sm",
  pace,
  className,
  "aria-label": ariaLabel,
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const clampedPace = pace !== undefined ? Math.max(0, Math.min(100, pace)) : undefined;

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={cn(
        "relative w-full rounded-full bg-track overflow-visible",
        size === "xl" ? "h-3.5" : size === "lg" ? "h-2.5" : "h-1.5",
        className
      )}
    >
      <div className="w-full h-full rounded-full overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-out",
            PROGRESS_FILLS[variant]
          )}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {clampedPace !== undefined && (
        <span
          aria-hidden="true"
          title={`Pace: ${Math.round(clampedPace)}%`}
          className="absolute -top-[3px] -bottom-[3px] w-[2px] bg-ink rounded-[2px]"
          style={{ left: `calc(${clampedPace}% - 1px)` }}
        />
      )}
    </div>
  );
}

export interface RingProps {
  percent: number;
  size?: "sm" | "md" | "lg";
  color?: "brand" | "ok" | "tol" | "bad" | "joker";
  children?: React.ReactNode;
  className?: string;
}

const RING_COLORS = {
  brand: "var(--rs-brand)",
  ok: "var(--rs-success)",
  tol: "var(--rs-tolerance-fill)",
  bad: "var(--rs-danger)",
  joker: "var(--rs-joker)",
};

/** Conic progress ring: sm 40px (thickness 5), md 64px (thickness 6), lg 120px (thickness 8). */
export function Ring({
  percent,
  size = "md",
  color = "brand",
  children,
  className,
}: RingProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const dims =
    size === "lg"
      ? "w-[120px] h-[120px]"
      : size === "sm"
      ? "w-10 h-10"
      : "w-16 h-16";
  const innerInset =
    size === "lg" ? "inset-[8px]" : size === "sm" ? "inset-[5px]" : "inset-[6px]";

  return (
    <div
      className={cn("relative rounded-full grid place-items-center shrink-0", dims, className)}
      style={{
        background: `conic-gradient(${RING_COLORS[color]} ${clamped}%, var(--rs-track) 0)`,
      }}
    >
      <div className={cn("absolute rounded-full bg-surface", innerInset)} />
      <div className="relative z-10 font-display text-center leading-none">{children}</div>
    </div>
  );
}

export interface DeltaPillProps {
  value: number;
  suffix?: string;
  invert?: boolean; // true for spending deltas (lower = ok)
  decimals?: number;
  className?: string;
}

export function DeltaPill({
  value,
  suffix = "%",
  invert = false,
  decimals = 0,
  className,
}: DeltaPillProps) {
  const isPositive = value > 0;
  const isZero = Math.abs(value) < 0.001;
  const isGood = isZero ? true : invert ? value < 0 : value > 0;
  const variant: PillVariant = isZero ? "neutral" : isGood ? "ok" : "err";
  const formatted = `${isPositive ? "+" : value < 0 ? "\u2212" : ""}${Math.abs(value).toFixed(decimals)}${suffix}`;

  return (
    <Pill
      variant={variant}
      icon={
        isZero ? undefined : isPositive ? (
          <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
        ) : (
          <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
        )
      }
      className={className}
    >
      {formatted}
    </Pill>
  );
}

export interface LegendItem {
  label: string;
  color: string; // CSS color / var(--rs-*)
}

export function Legend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <div className={cn("flex items-center flex-wrap gap-3.5 text-[12px] leading-[16px] text-subtle", className)}>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-[3px] shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
