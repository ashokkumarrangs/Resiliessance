"use client";

import React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  label?: React.ReactNode;
  "aria-label"?: string;
  className?: string;
}

/** 40×24 pill switch; knob slides 3px -> 19px in 150ms. */
export function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  id,
  label,
  className,
  ...rest
}: SwitchProps) {
  const control = (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onCheckedChange(!checked)}
      className={cn(
        "relative w-10 h-6 rounded-full border-0 p-0 shrink-0 cursor-pointer transition-colors duration-[150ms]",
        checked ? "bg-brand" : "bg-line-strong",
        disabled && "opacity-[0.42] pointer-events-none",
        !label && className
      )}
      {...rest}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-[3px] w-[18px] h-[18px] rounded-full bg-white shadow-card transition-[left] duration-[150ms]",
          checked ? "left-[19px]" : "left-[3px]"
        )}
      />
    </button>
  );

  if (!label) return control;

  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex items-center justify-between gap-3 cursor-pointer select-none",
        disabled && "opacity-[0.42] pointer-events-none",
        className
      )}
    >
      <span className="text-[14px] leading-[20px] text-ink-2 font-medium">{label}</span>
      {control}
    </label>
  );
}

export interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  round?: boolean;
  disabled?: boolean;
  id?: string;
  label?: React.ReactNode;
  "aria-label"?: string;
  className?: string;
}

/** 22×22 checkbox (radius 7, or 50% for round task-completion variant). */
export function Checkbox({
  checked,
  onCheckedChange,
  round = false,
  disabled = false,
  id,
  label,
  className,
  ...rest
}: CheckboxProps) {
  const box = (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => !disabled && onCheckedChange(!checked)}
      className={cn(
        "w-[22px] h-[22px] shrink-0 grid place-items-center p-0 cursor-pointer transition-[transform,background-color,border-color] duration-[120ms] active:scale-[0.88]",
        round ? "rounded-full" : "rounded-[var(--rs-r-xs)]",
        checked
          ? "bg-brand border-[1.5px] border-brand text-on-brand"
          : "bg-surface border-[1.5px] border-line-strong text-transparent",
        disabled && "opacity-[0.42] pointer-events-none",
        !label && className
      )}
      {...rest}
    >
      {checked && <Check className="w-3.5 h-3.5" strokeWidth={2.75} />}
    </button>
  );

  if (!label) return box;

  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex items-center gap-2.5 cursor-pointer select-none",
        disabled && "opacity-[0.42] pointer-events-none",
        className
      )}
    >
      {box}
      <span className="text-[14px] leading-[20px] text-ink">{label}</span>
    </label>
  );
}
