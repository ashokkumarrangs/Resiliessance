"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export function CapitalTabsLayout({
  counts,
}: {
  counts?: { assets?: number; liabilities?: number; receivables?: number };
}) {
  return (
    <RouteTabs
      aria-label="Capital sections"
      items={[
        {
          href: "/v2/finance/capital/assets",
          label: "Assets",
          count: counts?.assets,
        },
        {
          href: "/v2/finance/capital/liabilities",
          label: "Liabilities",
          count: counts?.liabilities,
        },
        {
          href: "/v2/finance/capital/receivables",
          label: "Receivables",
          count: counts?.receivables,
        },
      ]}
    />
  );
}
