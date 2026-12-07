"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const REPORTS_ROUTE_TABS = [
  { href: "/v2/reports/all", label: "Overview", matchExact: true },
  { href: "/v2/reports/finance", label: "Finance", matchExact: true },
  { href: "/v2/reports/habits", label: "Habits", matchExact: true },
  { href: "/v2/reports/workout", label: "Workout", matchExact: true },
  { href: "/v2/reports/vehicles", label: "Vehicles", matchExact: true },
  { href: "/v2/reports/pets", label: "Pets", matchExact: true },
  { href: "/v2/reports/skills", label: "Skills", matchExact: true },
  { href: "/v2/reports/tasks", label: "Tasks", matchExact: true },
  { href: "/v2/reports/nutrition", label: "Nutrition", matchExact: true },
  {
    href: "/v2/reports/summary/weekly",
    label: "Summaries",
    matchPrefixes: ["/v2/reports/summary"],
  },
  { href: "/v2/reports/correlations", label: "Correlations", matchExact: true },
];

export const SUMMARY_SUBTABS = [
  { href: "/v2/reports/summary/weekly", label: "Weekly", matchExact: true },
  { href: "/v2/reports/summary/monthly", label: "Monthly", matchExact: true },
  { href: "/v2/reports/summary/yearly", label: "Yearly", matchExact: true },
];

export function ReportsRouteTabs() {
  return <RouteTabs items={REPORTS_ROUTE_TABS} aria-label="Reports & insights" />;
}
