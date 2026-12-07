"use client";

import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "md" | "sm";
  flat?: boolean;
  clickable?: boolean;
  padding?: "default" | "none";
}

export function Card({
  size = "md",
  flat = false,
  clickable = false,
  padding = "default",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "min-w-0",
        flat
          ? "bg-surface-2 border border-line rounded-[var(--rs-r-2xl)] shadow-none"
          : "bg-surface shadow-card dark:border dark:border-[rgba(255,255,255,0.04)]",
        !flat && (size === "sm" ? "rounded-[var(--rs-r-xl)]" : "rounded-[var(--rs-r-2xl)]"),
        padding === "default" && (size === "sm" ? "p-3.5 sm:p-4" : "p-4 sm:p-5"),
        clickable &&
          "cursor-pointer transition-[box-shadow,transform] duration-[120ms] hover:shadow-lift hover:-translate-y-px",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  title: React.ReactNode;
  overline?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeader({ title, overline, action, className }: CardHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between gap-3 mb-3.5", className)}>
      <div className="min-w-0">
        {overline && <div className="rs-cap mb-0.5">{overline}</div>}
        <h3 className="rs-h3 text-ink truncate">{title}</h3>
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Tile({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-surface-2 rounded-[var(--rs-r-lg)] px-3.5 py-3 min-w-0",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface KpiTileProps {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  valueTone?: "default" | "success" | "danger" | "brand";
  className?: string;
  onClick?: () => void;
}

export function KpiTile({
  label,
  value,
  sub,
  valueTone = "default",
  className,
  onClick,
}: KpiTileProps) {
  const toneClass =
    valueTone === "success"
      ? "text-rs-success"
      : valueTone === "danger"
      ? "text-rs-danger"
      : valueTone === "brand"
      ? "text-brand-ink"
      : "text-ink";

  const content = (
    <>
      <span className="rs-cap">{label}</span>
      <span className={cn("rs-num-lg text-[24px] leading-[30px] sm:leading-[28px]", toneClass)}>
        {value}
      </span>
      {sub && <div className="rs-xs text-subtle">{sub}</div>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "bg-surface-2 rounded-[var(--rs-r-lg)] px-3.5 py-3 min-w-0 flex flex-col gap-1.5 text-left border-0 cursor-pointer transition-colors hover:bg-track/50",
          className
        )}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "bg-surface-2 rounded-[var(--rs-r-lg)] px-3.5 py-3 min-w-0 flex flex-col gap-1.5",
        className
      )}
    >
      {content}
    </div>
  );
}

export interface StatCellProps {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  valueTone?: "default" | "success" | "danger";
  expanded?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Clickable KPI cell inside a horizontal strip (Money overview Liquidity / Assets / etc.). */
export function StatCell({
  label,
  value,
  sub,
  valueTone = "default",
  expanded = false,
  onClick,
  className,
}: StatCellProps) {
  const toneClass =
    valueTone === "success"
      ? "text-rs-success"
      : valueTone === "danger"
      ? "text-rs-danger"
      : "text-ink";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={expanded}
      className={cn(
        "w-full p-4 sm:p-5 border-0 border-r border-line text-left flex flex-col gap-1 cursor-pointer transition-colors duration-[120ms] last:border-r-0",
        expanded ? "bg-brand-soft" : "bg-transparent hover:bg-surface-2",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 w-full">
        <span className="rs-cap">{label}</span>
        {onClick &&
          (expanded ? (
            <ChevronUp className="w-4 h-4 text-brand-ink shrink-0" strokeWidth={1.75} />
          ) : (
            <ChevronDown className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
          ))}
      </div>
      <span className={cn("rs-num-lg", toneClass)}>{value}</span>
      {sub && <span className="rs-xs text-subtle">{sub}</span>}
    </button>
  );
}

/** Recessed container (`sunk`) for previews. */
export function Sunk({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("bg-sunk rounded-[var(--rs-r-lg)] p-3.5 min-w-0", className)}
      {...props}
    >
      {children}
    </div>
  );
}
