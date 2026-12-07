"use client";

import React from "react";
import { ArrowDown, ArrowUp, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "./Toggle";

export interface RowProps extends React.HTMLAttributes<HTMLDivElement> {
  tight?: boolean;
  wrapMobile?: boolean;
}

export function Row({
  tight = false,
  wrapMobile = true,
  className,
  children,
  ...props
}: RowProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-b border-line last:border-b-0",
        tight ? "min-h-[44px] py-2" : "min-h-[52px] py-2.5",
        wrapMobile && "flex-wrap sm:flex-nowrap",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface RowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tight?: boolean;
  selected?: boolean;
  singleLineMobile?: boolean;
}

export function RowButton({
  tight = false,
  selected = false,
  singleLineMobile = false,
  className,
  children,
  type = "button",
  ...props
}: RowButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "w-full flex items-center gap-3 border-0 border-b border-line last:border-b-0 text-left cursor-pointer transition-colors duration-[120ms]",
        tight ? "min-h-[44px] py-2 px-2" : "min-h-[52px] py-2.5 px-2",
        singleLineMobile ? "flex-nowrap" : "flex-wrap sm:flex-nowrap",
        selected ? "bg-brand-soft" : "bg-transparent hover:bg-surface-2",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export interface LeadProps {
  variant?: "default" | "acc";
  size?: "md" | "sm";
  emoji?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Lead({
  variant = "default",
  size = "md",
  emoji = false,
  children,
  className,
}: LeadProps) {
  return (
    <span
      className={cn(
        "shrink-0 grid place-items-center",
        size === "sm"
          ? "w-7 h-7 rounded-[var(--rs-r-sm)]"
          : "w-9 h-9 rounded-[var(--rs-r-md)]",
        variant === "acc" ? "bg-brand-soft text-brand-ink" : "bg-canvas text-ink-2",
        emoji && "text-[16px] leading-none",
        className
      )}
    >
      {children}
    </span>
  );
}

const AVATAR_PAIRS = [
  { bg: "var(--rs-success-soft)", fg: "var(--rs-success)" },
  { bg: "var(--rs-brand-soft)", fg: "var(--rs-brand-ink)" },
  { bg: "var(--rs-tolerance-soft)", fg: "var(--rs-tolerance)" },
  { bg: "var(--rs-critical-soft)", fg: "var(--rs-critical)" },
  { bg: "var(--rs-joker-soft)", fg: "var(--rs-joker)" },
  { bg: "var(--rs-unlogged-soft)", fg: "var(--rs-ink-2)" },
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface AvatarProps {
  name: string;
  colorIndex?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Avatar({ name, colorIndex, size = "md", className }: AvatarProps) {
  const idx = colorIndex !== undefined ? Math.abs(colorIndex) % AVATAR_PAIRS.length : hashName(name) % AVATAR_PAIRS.length;
  const pair = AVATAR_PAIRS[idx];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "rounded-full grid place-items-center font-semibold shrink-0 select-none",
        size === "sm" ? "w-7 h-7 text-[11px]" : size === "lg" ? "w-11 h-11 text-[15px]" : "w-9 h-9 text-[13px]",
        className
      )}
      style={{ backgroundColor: pair.bg, color: pair.fg }}
    >
      {getInitials(name)}
    </span>
  );
}

/** Table wrapped in horizontal scroller — never shrinks columns below content. */
export function Table({
  className,
  children,
  ...props
}: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto min-w-0">
      <table
        className={cn(
          "w-full border-collapse text-[13px] sm:text-[14px] [&_th]:text-[12px] [&_th]:leading-[16px] [&_th]:font-semibold [&_th]:tracking-[0.04em] [&_th]:uppercase [&_th]:text-subtle [&_th]:text-left [&_th]:px-3 [&_th]:py-2.5 [&_th]:border-b [&_th]:border-line [&_th]:whitespace-nowrap [&_td]:px-3 [&_td]:py-3 [&_td]:border-b [&_td]:border-line [&_td]:align-middle [&_tr:last-child_td]:border-b-0",
          className
        )}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

export interface SortableHeaderProps {
  label: React.ReactNode;
  active: boolean;
  direction: "asc" | "desc";
  onClick: () => void;
  align?: "left" | "right";
}

export function SortableHeader({
  label,
  active,
  direction,
  onClick,
  align = "left",
}: SortableHeaderProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 bg-transparent border-0 p-0 font-inherit text-inherit uppercase tracking-inherit cursor-pointer hover:text-ink",
        align === "right" && "ml-auto"
      )}
    >
      <span>{label}</span>
      {active &&
        (direction === "asc" ? (
          <ArrowUp className="w-3.5 h-3.5" strokeWidth={2} />
        ) : (
          <ArrowDown className="w-3.5 h-3.5" strokeWidth={2} />
        ))}
    </button>
  );
}

export interface BulkBarProps {
  count: number;
  summary?: React.ReactNode;
  actions: React.ReactNode;
  className?: string;
}

export function BulkBar({ count, summary, actions, className }: BulkBarProps) {
  if (count <= 0) return null;
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-3 bg-brand text-on-brand rounded-[var(--rs-r-lg)]",
        className
      )}
    >
      <div className="flex items-center gap-2 text-[14px]">
        <strong className="font-semibold">{count} selected</strong>
        {summary && (
          <>
            <span aria-hidden="true">·</span>
            <span className="rs-num">{summary}</span>
          </>
        )}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </div>
  );
}

export interface TreeRowProps {
  depth?: number;
  hasChildren?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
  selected?: boolean;
  onSelect?: () => void;
  leading?: React.ReactNode;
  title: React.ReactNode;
  trailing?: React.ReactNode;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  className?: string;
}

export function TreeRow({
  depth = 0,
  hasChildren = false,
  expanded = false,
  onToggleExpand,
  selected = false,
  onSelect,
  leading,
  title,
  trailing,
  checked,
  onCheckedChange,
  className,
}: TreeRowProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 min-h-[42px] py-1.5 pr-2 rounded-[var(--rs-r-sm)] transition-colors",
        selected ? "bg-brand-soft text-brand-ink" : "hover:bg-surface-2",
        className
      )}
      style={{ paddingLeft: `${8 + depth * 24}px` }}
    >
      {depth > 0 && (
        <span aria-hidden="true" className="w-px h-5 bg-line -ml-3 mr-1 shrink-0" />
      )}
      {hasChildren ? (
        <button
          type="button"
          onClick={onToggleExpand}
          aria-label={expanded ? "Collapse" : "Expand"}
          className="w-6 h-6 grid place-items-center rounded-[var(--rs-r-xs)] bg-transparent border-0 text-subtle hover:text-ink hover:bg-track cursor-pointer shrink-0"
        >
          <ChevronRight
            className={cn("w-4 h-4 transition-transform duration-[120ms]", expanded && "rotate-90")}
            strokeWidth={1.75}
          />
        </button>
      ) : (
        <span className="w-6 shrink-0" />
      )}
      {onCheckedChange !== undefined && checked !== undefined && (
        <Checkbox checked={checked} onCheckedChange={onCheckedChange} round />
      )}
      {leading && <span className="shrink-0">{leading}</span>}
      <button
        type="button"
        onClick={onSelect}
        className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 text-[14px] font-medium text-inherit truncate cursor-pointer"
      >
        {title}
      </button>
      {trailing && <div className="shrink-0 flex items-center gap-1.5">{trailing}</div>}
    </div>
  );
}
