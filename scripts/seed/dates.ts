import { format, parseISO, addDays, differenceInDays, isWeekend, getDay } from "date-fns";

export const START_DATE = "2026-06-01";
export const TODAY = "2026-11-30";

export function getAllDates(start: string = START_DATE, end: string = TODAY): string[] {
  const dates: string[] = [];
  let cur = parseISO(start);
  const endObj = parseISO(end);
  while (cur <= endObj) {
    dates.push(format(cur, "yyyy-MM-dd"));
    cur = addDays(cur, 1);
  }
  return dates;
}

export function isDateWeekend(dateStr: string): boolean {
  return isWeekend(parseISO(dateStr));
}

export function getDayOfWeek(dateStr: string): number {
  return getDay(parseISO(dateStr)); // 0=Sun, 6=Sat
}

export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
