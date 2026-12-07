"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Kbd } from "./Kbd";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "danger-soft"
  | "joker";

export type ButtonSize = "sm" | "md" | "lg" | "xl";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: boolean;
  block?: boolean;
  loading?: boolean;
  selected?: boolean;
  kbd?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-on-brand shadow-brand hover:bg-brand-hover border-0",
  secondary:
    "bg-surface text-ink shadow-card hover:bg-surface-2 border-0",
  ghost:
    "bg-transparent text-ink-2 hover:bg-track border-0 shadow-none",
  danger:
    "bg-[var(--rs-danger)] text-white hover:brightness-[0.92] border-0",
  "danger-soft":
    "bg-danger-soft text-[var(--rs-danger)] hover:brightness-[0.97] border-0",
  joker:
    "bg-surface text-joker shadow-card hover:bg-surface-2 border-0",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-[var(--rs-r-sm)] gap-1.5",
  md: "h-10 px-4 text-[14px] rounded-[var(--rs-r-md)] gap-2",
  lg: "h-12 px-5 text-[15px] rounded-[var(--rs-r-lg)] gap-2",
  xl: "h-14 px-6 text-[16px] rounded-[var(--rs-r-xl)] gap-2",
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "w-8 px-0",
  md: "w-10 px-0",
  lg: "w-12 px-0",
  xl: "w-14 px-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "secondary",
      size = "md",
      icon = false,
      block = false,
      loading = false,
      selected = false,
      disabled = false,
      kbd,
      className,
      children,
      type = "button",
      ...props
    },
    ref
  ) {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "relative inline-flex items-center justify-center font-semibold leading-none whitespace-nowrap select-none cursor-pointer transition-[background-color,filter,transform,box-shadow] duration-[120ms] active:scale-[0.98]",
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          icon && ICON_SIZE_CLASSES[size],
          block && "w-full",
          selected && "border border-brand shadow-[var(--rs-ring)]",
          isDisabled && "opacity-[0.42] pointer-events-none",
          loading && "!text-transparent",
          className
        )}
        {...props}
      >
        {loading && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute w-4 h-4 rounded-full border-2 border-r-transparent animate-[rs-spin_0.7s_linear_infinite]",
              variant === "primary"
                ? "border-[var(--rs-on-brand)] border-r-transparent"
                : variant === "danger"
                ? "border-white border-r-transparent"
                : variant === "danger-soft"
                ? "border-[var(--rs-danger)] border-r-transparent"
                : variant === "joker"
                ? "border-[var(--rs-joker)] border-r-transparent"
                : "border-[var(--rs-ink)] border-r-transparent"
            )}
          />
        )}
        {children}
        {kbd && !loading && <Kbd className="ml-1">{kbd}</Kbd>}
      </button>
    );
  }
);
