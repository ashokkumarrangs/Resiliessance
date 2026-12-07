"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const HABIT_ROUTE_TABS = [
  { href: "/v2/habits/daily-log", label: "Daily log" },
  { href: "/v2/habits/event-log", label: "Event log" },
  { href: "/v2/habits/manage", label: "Library" },
];

export const HABIT_MANAGE_SUBTABS = [
  { href: "/v2/habits/manage", label: "Active", matchExact: true },
  { href: "/v2/habits/manage/groups", label: "Groups", matchExact: true },
  { href: "/v2/habits/manage/inactive", label: "Inactive", matchExact: true },
];

export function HabitLibrarySubNav() {
  return (
    <RouteTabs
      items={HABIT_MANAGE_SUBTABS}
      aria-label="Habit library sections"
    />
  );
}
