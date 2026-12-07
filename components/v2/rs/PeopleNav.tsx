"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const PEOPLE_ROUTE_TABS = [
  { href: "/v2/people/directory", label: "Directory", matchExact: true },
  { href: "/v2/people/birthdays", label: "Birthdays", matchExact: true },
  { href: "/v2/people/heritage", label: "Heritage tree", matchExact: true },
  { href: "/v2/people/relationships", label: "Kinship master", matchExact: true },
];

export function PeopleRouteTabs() {
  return <RouteTabs items={PEOPLE_ROUTE_TABS} aria-label="People sections" />;
}
