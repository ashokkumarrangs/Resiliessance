"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const WORKOUT_ROUTE_TABS = [
  { href: "/v2/workout/logger", label: "Logger" },
  { href: "/v2/workout/templates", label: "Templates" },
  {
    href: "/v2/workout/history/day",
    label: "History",
    matchPrefixes: ["/v2/workout/history"],
  },
  { href: "/v2/workout/timer", label: "Timer" },
  { href: "/v2/workout/stopwatch", label: "Stopwatch" },
];

export function WorkoutRouteTabs() {
  return <RouteTabs items={WORKOUT_ROUTE_TABS} aria-label="Workout sections" />;
}
