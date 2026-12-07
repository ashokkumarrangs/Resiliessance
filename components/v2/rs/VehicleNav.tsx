"use client";

import React from "react";
import { RouteTabs } from "@/components/v2/ui";

export const VEHICLE_ROUTE_TABS = [
  { href: "/v2/vehicles/fuel", label: "Fuel", matchExact: true },
  { href: "/v2/vehicles/service", label: "Service", matchExact: true },
  { href: "/v2/vehicles/mileage", label: "Mileage", matchExact: true },
  { href: "/v2/vehicles/components", label: "Components", matchExact: true },
  { href: "/v2/vehicles/master", label: "Vehicles", matchExact: true },
];

export function VehicleRouteTabs() {
  return <RouteTabs items={VEHICLE_ROUTE_TABS} aria-label="Vehicle sections" />;
}
