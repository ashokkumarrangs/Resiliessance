"use client";

import { UnifiedReportEngine } from "@/components/reports/UnifiedReportEngine";

export default function FinanceReportsPage() {
  return <UnifiedReportEngine initialTab="FINANCE" activePath="/reports/finance" />;
}
