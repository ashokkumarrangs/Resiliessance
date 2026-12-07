"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { todayISO } from "@/lib/v2/format";

export type InputSize = "default" | "lg" | "compact";

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  inputSize?: InputSize;
  error?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  wrapperClassName?: string;
}

function getBoxClasses(size: InputSize, error: boolean, disabled?: boolean) {
  return cn(
    "w-full flex items-center gap-2 rounded-[var(--rs-r-md)] border transition-[border-color,box-shadow] duration-[120ms]",
    size === "lg"
      ? "h-14 px-3.5 font-display text-[22px] leading-[28px] font-semibold"
      : size === "compact"
      ? "h-9 px-2.5 text-[14px] leading-[20px]"
      : "h-11 px-3 text-[15px] leading-[20px]",
    disabled
      ? "bg-sunk text-subtle border-line cursor-not-allowed"
      : error
      ? "bg-surface text-ink border-[var(--rs-danger)] focus-within:border-[var(--rs-danger)] focus-within:shadow-[var(--rs-ring)]"
      : "bg-surface text-ink border-line focus-within:border-brand focus-within:shadow-[var(--rs-ring)]"
  );
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    inputSize = "default",
    error = false,
    disabled = false,
    leading,
    trailing,
    className,
    wrapperClassName,
    ...props
  },
  ref
) {
  return (
    <div className={cn(getBoxClasses(inputSize, error, disabled), wrapperClassName)}>
      {leading && <span className="text-subtle shrink-0 flex items-center">{leading}</span>}
      <input
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          "flex-1 min-w-0 h-full bg-transparent border-0 outline-none shadow-none text-inherit placeholder:text-subtle disabled:cursor-not-allowed",
          className
        )}
        {...props}
      />
      {trailing && <span className="text-subtle shrink-0 flex items-center">{trailing}</span>}
    </div>
  );
});

export interface MoneyInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size" | "type"> {
  value: number | "" | null | undefined;
  onValueChange: (val: number | "") => void;
  inputSize?: InputSize;
  error?: boolean;
  alignRight?: boolean;
  wrapperClassName?: string;
}

/** Money input with leading ₹ prefix, decimal inputmode, comma-tolerant numeric parsing. */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  function MoneyInput(
    {
      value,
      onValueChange,
      inputSize = "default",
      error = false,
      disabled = false,
      alignRight = false,
      placeholder = "0",
      className,
      wrapperClassName,
      onBlur,
      ...props
    },
    ref
  ) {
    const [text, setText] = useState<string>(() =>
      value === "" || value === null || value === undefined ? "" : String(value)
    );
    const isFocusedRef = useRef(false);

    useEffect(() => {
      if (!isFocusedRef.current) {
        setText(value === "" || value === null || value === undefined ? "" : String(value));
      }
    }, [value]);

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value;
      // Allow digits, commas, optional single decimal point
      const cleaned = raw.replace(/[^0-9.,]/g, "");
      setText(cleaned);
      const numericStr = cleaned.replace(/,/g, "");
      if (numericStr === "" || numericStr === ".") {
        onValueChange("");
        return;
      }
      const parsed = Number(numericStr);
      if (!Number.isNaN(parsed)) {
        onValueChange(parsed);
      }
    }

    return (
      <div className={cn(getBoxClasses(inputSize, error, disabled), wrapperClassName)}>
        <span className="text-subtle font-medium shrink-0 select-none">₹</span>
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          aria-invalid={error || undefined}
          onFocus={() => {
            isFocusedRef.current = true;
          }}
          onBlur={(e) => {
            isFocusedRef.current = false;
            if (typeof value === "number" && !Number.isNaN(value)) {
              setText(value.toLocaleString("en-IN", { maximumFractionDigits: 2 }));
            }
            onBlur?.(e);
          }}
          onChange={handleChange}
          className={cn(
            "flex-1 min-w-0 h-full bg-transparent border-0 outline-none shadow-none text-inherit font-display font-semibold placeholder:text-subtle placeholder:font-sans placeholder:font-normal disabled:cursor-not-allowed",
            alignRight && "text-right",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ error = false, disabled = false, className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          "w-full min-h-[88px] px-3 py-2.5 rounded-[var(--rs-r-md)] border text-[15px] leading-[22px] resize-y outline-none transition-[border-color,box-shadow] duration-[120ms]",
          disabled
            ? "bg-sunk text-subtle border-line cursor-not-allowed"
            : error
            ? "bg-surface text-ink border-[var(--rs-danger)] focus:border-[var(--rs-danger)] focus:shadow-[var(--rs-ring)]"
            : "bg-surface text-ink border-line focus:border-brand focus:shadow-[var(--rs-ring)]",
          "placeholder:text-subtle",
          className
        )}
        {...props}
      />
    );
  }
);

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  selectSize?: InputSize;
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { selectSize = "default", error = false, disabled = false, className, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      disabled={disabled}
      aria-invalid={error || undefined}
      className={cn(
        "rs-select-native w-full rounded-[var(--rs-r-md)] border outline-none cursor-pointer transition-[border-color,box-shadow] duration-[120ms]",
        selectSize === "lg"
          ? "h-14 pl-3.5 text-[16px]"
          : selectSize === "compact"
          ? "h-9 pl-2.5 text-[14px]"
          : "h-11 pl-3 text-[15px]",
        disabled
          ? "bg-sunk text-subtle border-line cursor-not-allowed"
          : error
          ? "bg-surface text-ink border-[var(--rs-danger)] focus:border-[var(--rs-danger)] focus:shadow-[var(--rs-ring)]"
          : "bg-surface text-ink border-line focus:border-brand focus:shadow-[var(--rs-ring)]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});

export interface ComboboxOption {
  value: string;
  label?: string;
  meta?: string;
}

export interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: (string | ComboboxOption)[];
  placeholder?: string;
  strict?: boolean;
  inputSize?: InputSize;
  error?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  "aria-label"?: string;
  className?: string;
}

/** SearchableSelect / Combobox with filtered popover, keyboard navigation, and optional free text. */
export function Combobox({
  value,
  onChange,
  options,
  placeholder,
  strict = false,
  inputSize = "default",
  error = false,
  disabled = false,
  id,
  name,
  "aria-label": ariaLabel,
  className,
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [query, setQuery] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const normalized: ComboboxOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const filtered = normalized.filter((opt) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const lbl = (opt.label || opt.value).toLowerCase();
    return lbl.includes(q) || opt.value.toLowerCase().includes(q);
  });

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        if (strict && query !== value) {
          const match = normalized.find(
            (o) => o.value === query || o.label?.toLowerCase() === query.toLowerCase()
          );
          if (match) {
            onChange(match.value);
          } else {
            setQuery(value);
          }
        }
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [normalized, onChange, query, strict, value]);

  function selectOption(opt: ComboboxOption) {
    setQuery(opt.label || opt.value);
    onChange(opt.value);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(filtered.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter" && filtered[highlight]) {
      e.preventDefault();
      selectOption(filtered[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={containerRef} className={cn("relative min-w-0", className)}>
      <Input
        id={id}
        name={name}
        aria-label={ariaLabel}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        inputSize={inputSize}
        error={error}
        disabled={disabled}
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => {
          setOpen(true);
          setHighlight(0);
        }}
        onChange={(e) => {
          const v = e.target.value;
          setQuery(v);
          setOpen(true);
          setHighlight(0);
          if (!strict) onChange(v);
        }}
        onKeyDown={handleKeyDown}
      />
      {open && filtered.length > 0 && !disabled && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 max-h-[260px] overflow-y-auto rounded-[var(--rs-r-xl)] bg-surface shadow-overlay p-1 border border-line"
        >
          {filtered.map((opt, idx) => {
            const active = idx === highlight;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => selectOption(opt)}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--rs-r-md)] text-left text-[14px] leading-[20px] cursor-pointer border-0 transition-colors",
                  active ? "bg-brand-soft text-brand-ink font-medium" : "bg-transparent text-ink hover:bg-surface-2"
                )}
              >
                <span className="truncate">{opt.label || opt.value}</span>
                {opt.meta && <span className="text-[12px] text-subtle shrink-0">{opt.meta}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface DateInputProps extends Omit<InputProps, "type"> {
  maxToday?: boolean;
}

export const DateInput = React.forwardRef<HTMLInputElement, DateInputProps>(
  function DateInput({ maxToday = false, max, ...props }, ref) {
    return <Input ref={ref} type="date" max={maxToday ? todayISO() : max} {...props} />;
  }
);

export const TimeInput = React.forwardRef<HTMLInputElement, Omit<InputProps, "type">>(
  function TimeInput(props, ref) {
    return <Input ref={ref} type="time" {...props} />;
  }
);

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  step?: number;
  min?: number;
  max?: number;
  formatValue?: (val: number) => string;
  disabled?: boolean;
  "aria-label"?: string;
  className?: string;
}

/** − / value / + ghost-button stepper (workout sets, rest default, water). */
export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  formatValue,
  disabled = false,
  "aria-label": ariaLabel,
  className,
}: StepperProps) {
  const decDisabled = disabled || value - step < min;
  const incDisabled = disabled || value + step > max;

  return (
    <div
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-[var(--rs-r-md)] bg-surface-2 p-0.5",
        className
      )}
    >
      <button
        type="button"
        aria-label="Decrease"
        disabled={decDisabled}
        onClick={() => onChange(Math.max(min, Number((value - step).toFixed(4))))}
        className="w-7 h-7 rounded-[var(--rs-r-sm)] grid place-items-center text-ink-2 hover:bg-track disabled:opacity-[0.42] disabled:pointer-events-none cursor-pointer border-0 bg-transparent"
      >
        <Minus className="w-3.5 h-3.5" strokeWidth={2} />
      </button>
      <span className="min-w-[36px] px-1 text-center font-display text-[14px] font-semibold text-ink tabular-nums">
        {formatValue ? formatValue(value) : value}
      </span>
      <button
        type="button"
        aria-label="Increase"
        disabled={incDisabled}
        onClick={() => onChange(Math.min(max, Number((value + step).toFixed(4))))}
        className="w-7 h-7 rounded-[var(--rs-r-sm)] grid place-items-center text-ink-2 hover:bg-track disabled:opacity-[0.42] disabled:pointer-events-none cursor-pointer border-0 bg-transparent"
      >
        <Plus className="w-3.5 h-3.5" strokeWidth={2} />
      </button>
    </div>
  );
}
