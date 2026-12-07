"use client";

import React from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FieldProps {
  label?: React.ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Form field wrapper: vertical stack, 6 px gap, label + hint + error. */
export function Field({
  label,
  htmlFor,
  required = false,
  hint,
  error,
  className,
  children,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-[13px] leading-[18px] font-medium text-ink-2"
        >
          {label}
          {required && (
            <span className="text-[var(--rs-danger)] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <div
          role="alert"
          className="text-[12px] leading-[16px] text-[var(--rs-danger)] flex items-center gap-1"
        >
          <TriangleAlert className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      ) : hint ? (
        <p className="text-[12px] leading-[16px] text-subtle m-0">{hint}</p>
      ) : null}
    </div>
  );
}
