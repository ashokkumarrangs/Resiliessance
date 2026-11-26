"use client";

import { UnifiedReportEngine } from "@/components/reports/UnifiedReportEngine";

export default function TasksReportsPage() {
  return <UnifiedReportEngine initialTab="TASKS" activePath="/reports/tasks" />;
}
