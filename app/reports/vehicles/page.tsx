"use client";

import { UnifiedReportEngine } from "@/components/reports/UnifiedReportEngine";

export default function VehiclesReportsPage() {
  return <UnifiedReportEngine initialTab="VEHICLES" activePath="/reports/vehicles" />;
}
