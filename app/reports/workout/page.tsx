"use client";

import { UnifiedReportEngine } from "@/components/reports/UnifiedReportEngine";

export default function WorkoutReportsPage() {
  return <UnifiedReportEngine initialTab="WORKOUT" activePath="/reports/workout" />;
}
