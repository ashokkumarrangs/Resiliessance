"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export function SecondBrainRouteTabs({
  inboxCount,
  reviewCount,
}: {
  inboxCount?: number;
  reviewCount?: number;
}) {
  return (
    <RouteTabs
      aria-label="Second Brain sections"
      items={[
        { href: "/v2/second-brain/cards", label: "Vault", matchExact: true },
        {
          href: "/v2/second-brain/inbox",
          label: "Inbox",
          count: inboxCount,
          matchExact: true,
        },
        {
          href: "/v2/second-brain/review",
          label: "Review queue",
          count: reviewCount,
          matchExact: true,
        },
      ]}
    />
  );
}
