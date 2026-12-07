"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Count } from "./Status";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  size?: "sm" | "md";
  count?: number;
  icon?: React.ReactNode;
}

export function Chip({
  selected = false,
  size = "md",
  count,
  icon,
  children,
  className,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap cursor-pointer border-0 transition-[background-color,color,box-shadow] duration-[120ms] shrink-0",
        size === "sm" ? "h-[26px] px-2.5 text-[12px]" : "h-8 px-3 text-[13px]",
        selected
          ? "bg-brand text-on-brand shadow-card"
          : "bg-surface text-ink-2 shadow-card hover:text-ink",
        className
      )}
      {...props}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      <span>{children}</span>
      {count !== undefined && <Count active={selected}>{count}</Count>}
    </button>
  );
}

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  count?: number;
  href?: string;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange?: (value: T) => void;
  full?: boolean;
  className?: string;
  "aria-label"?: string;
}

/** Track bg `track`, radius 12, padding 3, gap 2. Selected item: bg `surface`, shadow-card, `brand-ink` 600. */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  full = false,
  className,
  "aria-label": ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "p-[3px] gap-0.5 bg-track rounded-[var(--rs-r-lg)] max-w-full overflow-x-auto rs-no-scrollbar",
        full ? "flex w-full" : "inline-flex",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const itemClass = cn(
          "h-[30px] px-3 rounded-[var(--rs-r-xs)] border-0 inline-flex items-center justify-center gap-1.5 text-[13px] whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow] duration-[120ms] cursor-pointer",
          full && "flex-1",
          active
            ? "bg-surface text-brand-ink font-semibold shadow-card"
            : "bg-transparent text-subtle font-medium hover:text-ink"
        );

        if (opt.href) {
          return (
            <Link key={opt.value} href={opt.href} role="tab" aria-selected={active} className={itemClass}>
              <span>{opt.label}</span>
              {opt.count !== undefined && <Count active={active}>{opt.count}</Count>}
            </Link>
          );
        }

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(opt.value)}
            className={itemClass}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && <Count active={active}>{opt.count}</Count>}
          </button>
        );
      })}
    </div>
  );
}

export interface TabItem<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  count?: number;
  href?: string;
  matchPrefixes?: string[];
}

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  value: T;
  onChange?: (value: T) => void;
  className?: string;
  "aria-label"?: string;
}

export function Tabs<T extends string = string>({
  items,
  value,
  onChange,
  className,
  "aria-label": ariaLabel,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 p-1 bg-track rounded-[var(--rs-r-lg)] self-start max-w-full overflow-x-auto rs-no-scrollbar",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(item.value)}
            className={cn(
              "h-[34px] px-3.5 rounded-[9px] border-0 inline-flex items-center gap-1.5 text-[14px] whitespace-nowrap shrink-0 cursor-pointer transition-[background-color,color,box-shadow] duration-[120ms]",
              active
                ? "bg-surface text-brand-ink font-semibold shadow-card"
                : "bg-transparent text-subtle font-medium hover:text-ink"
            )}
          >
            {item.icon && <span className="w-4 h-4 shrink-0 flex items-center">{item.icon}</span>}
            <span>{item.label}</span>
            {item.count !== undefined && <Count active={active}>{item.count}</Count>}
          </button>
        );
      })}
    </div>
  );
}

export interface RouteTabsProps {
  items: Array<{
    href: string;
    label: React.ReactNode;
    icon?: React.ReactNode;
    count?: number;
    matchExact?: boolean;
    matchPrefixes?: string[];
  }>;
  className?: string;
  "aria-label"?: string;
}

/** Route-driven Tabs: each tab is a Next.js Link; selected state comes from pathname. */
export function RouteTabs({ items, className, "aria-label": ariaLabel }: RouteTabsProps) {
  const pathname = usePathname() || "";

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 p-1 bg-track rounded-[var(--rs-r-lg)] self-start max-w-full overflow-x-auto rs-no-scrollbar",
        className
      )}
    >
      {items.map((item) => {
        const active = item.matchExact
          ? pathname === item.href
          : item.matchPrefixes
          ? item.matchPrefixes.some((p) => pathname.startsWith(p))
          : pathname === item.href || pathname.startsWith(item.href + "/");

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "h-[34px] px-3.5 rounded-[9px] inline-flex items-center gap-1.5 text-[14px] whitespace-nowrap shrink-0 no-underline transition-[background-color,color,box-shadow] duration-[120ms]",
              active
                ? "bg-surface text-brand-ink font-semibold shadow-card"
                : "bg-transparent text-subtle font-medium hover:text-ink"
            )}
          >
            {item.icon && <span className="w-4 h-4 shrink-0 flex items-center">{item.icon}</span>}
            <span>{item.label}</span>
            {item.count !== undefined && <Count active={active}>{item.count}</Count>}
          </Link>
        );
      })}
    </nav>
  );
}
