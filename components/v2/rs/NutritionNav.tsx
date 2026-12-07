"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const NUTRITION_ROUTE_TABS = [
  { href: "/v2/nutrition/logs", label: "Daily log" },
  { href: "/v2/nutrition/library/foods", label: "Foods" },
  { href: "/v2/nutrition/library/combos", label: "Combos" },
  { href: "/v2/nutrition/biometrics", label: "Biometrics" },
  { href: "/v2/nutrition/targets", label: "Targets" },
];

export function NutritionRouteTabs() {
  return (
    <RouteTabs items={NUTRITION_ROUTE_TABS} aria-label="Nutrition sections" />
  );
}
