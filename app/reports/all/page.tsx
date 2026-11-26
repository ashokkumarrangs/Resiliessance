"use client";

import { UnifiedReportEngine } from "@/components/reports/UnifiedReportEngine";

export default function AllReportsPage() {
  return <UnifiedReportEngine initialTab="ALL" activePath="/reports/all" />;
}
