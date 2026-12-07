/**
 * Formatting helpers for V2 (UI_SPEC §2.9).
 * Uses Indian digit grouping (en-IN), ₹ currency, real minus sign (−, U+2212),
 * and consistent date / time / duration formats across every V2 screen.
 */

const MINUS = "\u2212";
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export interface FormatINROptions {
  /** Number of decimal places (default 0). */
  decimals?: number;
  /** Prefix + on positive values (default false). */
  sign?: boolean;
  /** Use compact L / Cr notation (default false). */
  compact?: boolean;
}

/** Format a number in Indian Rupees (₹) with en-IN grouping and U+2212 minus. */
export function formatINR(value: number | null | undefined, options: FormatINROptions = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const { decimals = 0, sign = false, compact = false } = options;
  const isNeg = value < 0;
  const abs = Math.abs(value);

  if (compact) {
    return formatINRCompact(value, sign);
  }

  const formatted = abs.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  const prefix = isNeg ? MINUS : sign && value > 0 ? "+" : "";
  return `${prefix}₹${formatted}`;
}

/** Compact INR notation: ₹6.4L, ₹1.2Cr, or full en-IN below 1L. */
export function formatINRCompact(value: number | null | undefined, sign = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const prefix = isNeg ? MINUS : sign && value > 0 ? "+" : "";

  if (abs >= 1_00_00_000) {
    const cr = abs / 1_00_00_000;
    const str = cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
    return `${prefix}₹${str}Cr`;
  }
  if (abs >= 1_00_000) {
    const l = abs / 1_00_000;
    const str = l >= 10 ? l.toFixed(1) : l.toFixed(1);
    return `${prefix}₹${str.replace(/\.0$/, "")}L`;
  }
  return `${prefix}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

/** Format a plain integer/decimal with en-IN grouping and real minus sign. */
export function formatNumber(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return isNeg ? `${MINUS}${formatted}` : formatted;
}

/** Parse a YYYY-MM-DD date string into a local Date at midnight. */
export function parseISODate(isoDate: string): Date {
  const clean = isoDate.slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Convert a Date into local YYYY-MM-DD. */
export function toISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(isoDate: string, days: number): string {
  const d = parseISODate(isoDate);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** Difference in whole calendar days: a - b. */
export function diffDaysISO(a: string, b: string): number {
  const da = parseISODate(a);
  const db = parseISODate(b);
  return Math.round((da.getTime() - db.getTime()) / 86_400_000);
}

/**
 * Format date per §2.9:
 * "5 Dec" within current year, "5 Dec 2025" otherwise.
 */
export function formatDate(isoDate: string | null | undefined, options?: { includeYear?: boolean; weekday?: boolean }): string {
  if (!isoDate) return "—";
  const d = parseISODate(isoDate);
  if (Number.isNaN(d.getTime())) return "—";
  const currentYear = new Date().getFullYear();
  const showYear = options?.includeYear ?? d.getFullYear() !== currentYear;
  const base = `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}${showYear ? ` ${d.getFullYear()}` : ""}`;
  return options?.weekday ? `${DAYS_SHORT[d.getDay()]} ${base}` : base;
}

/** Format weekday header: "Mon 7 Dec". */
export function formatWeekdayDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const d = parseISODate(isoDate);
  if (Number.isNaN(d.getTime())) return "—";
  return `${DAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

/** Format full header date: "MONDAY, 7 DECEMBER". */
export function formatFullDateHeader(date: Date = new Date()): string {
  return `${DAYS_FULL[date.getDay()].toUpperCase()}, ${date.getDate()} ${MONTHS_FULL[date.getMonth()].toUpperCase()}`;
}

/** Format month key YYYY-MM into "December 2026". */
export function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  if (!y || !m) return monthKey;
  return `${MONTHS_FULL[m - 1]} ${y}`;
}

/** Relative day words: Today, Yesterday, Tomorrow, in 5d, 3d ago, or Overdue 2d. */
export function formatRelativeDay(isoDate: string | null | undefined, mode: "default" | "due" = "default"): string {
  if (!isoDate) return "—";
  const delta = diffDaysISO(isoDate, todayISO());
  if (delta === 0) return "Today";
  if (delta === -1) return mode === "due" ? "Overdue 1d" : "Yesterday";
  if (delta === 1) return "Tomorrow";
  if (delta < 0) {
    const abs = Math.abs(delta);
    return mode === "due" ? `Overdue ${abs}d` : `${abs}d ago`;
  }
  if (delta <= 14) return `in ${delta}d`;
  return formatDate(isoDate);
}

/** Format 24h "HH:MM" or ISO timestamp to 12-hour lowercase am/pm ("3:05 pm"). */
export function formatTime12h(timeOrIso: string | null | undefined): string {
  if (!timeOrIso) return "";
  let hours: number;
  let mins: number;
  if (timeOrIso.includes("T")) {
    const d = new Date(timeOrIso);
    if (Number.isNaN(d.getTime())) return "";
    hours = d.getHours();
    mins = d.getMinutes();
  } else {
    const [h, m] = timeOrIso.split(":").map(Number);
    if (Number.isNaN(h)) return "";
    hours = h;
    mins = m || 0;
  }
  const ap = hours >= 12 ? "pm" : "am";
  const h12 = hours % 12 || 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${ap}`;
}

/** Format minutes as HH:MM (for habit inputs). */
export function formatDurationHHMM(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Format minutes as "1h 20m" or "45m" (for summaries). */
export function formatDurationHuman(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Format seconds as MM:SS (for rest & sequence timers). */
export function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/** Format milliseconds as MM:SS.cs (centiseconds, for stopwatch). */
export function formatStopwatch(ms: number): string {
  const safe = Math.max(0, ms);
  const totalCs = Math.floor(safe / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const s = totalSec % 60;
  const m = Math.floor(totalSec / 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

/** Format percentages: whole numbers by default, or fixed decimals for r / mileage. */
export function formatPercent(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const str = abs.toFixed(decimals);
  return `${isNeg ? MINUS : ""}${str}%`;
}

/** Time-of-day greeting for Today header. */
export function getGreeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
