"use client";

import React, { useState } from "react";
import {
  BarsChart,
  Card,
  CardHeader,
  HBar,
  HeatMap,
  KpiTile,
  Pill,
  SegmentedControl,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { ReportsRouteTabs } from "@/components/v2/rs/ReportsNav";
import { ReportDomain, useReportsV2 } from "@/hooks/v2/useReportsV2";
import { formatDurationHuman, formatINR } from "@/lib/v2/format";

export function ReportsScreen({ domain }: { domain: ReportDomain }) {
  const [days, setDays] = useState<15 | 30 | 90>(30);
  const { data, loading, error, reload } = useReportsV2(domain, days);

  const show = (key: ReportDomain) => domain === "all" || domain === key;

  return (
    <V2Page
      title="Reports"
      breadcrumb="Insights"
      actions={
        <SegmentedControl
          value={String(days)}
          onChange={(v) => setDays(Number(v) as 15 | 30 | 90)}
          options={[
            { value: "15", label: "15d" },
            { value: "30", label: "30d" },
            { value: "90", label: "90d" },
          ]}
        />
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={reload}
    >
      <div className="space-y-4">
        <ReportsRouteTabs />

        {data && (
          <>
            {domain === "all" && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiTile
                  label={`Spend (${days}d)`}
                  value={formatINR(data.totalSpend)}
                  sub={`Income ${formatINR(data.totalIncome)}`}
                />
                <KpiTile
                  label="Habit consistency"
                  value={`${data.habitSuccessPct}%`}
                  sub={`${data.habitActiveCount} active habits`}
                  valueTone={data.habitSuccessPct >= 75 ? "success" : "default"}
                />
                <KpiTile
                  label="Workouts"
                  value={data.workoutSessions}
                  sub={`${data.workoutVolume.toLocaleString("en-IN")} kg vol`}
                />
                <KpiTile
                  label="Tasks done"
                  value={data.tasksCompletedInRange}
                  sub={`${data.tasksPending} open`}
                />
              </div>
            )}

            {show("finance") && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <KpiTile label="Total spend" value={formatINR(data.totalSpend)} />
                  <KpiTile
                    label="Total income"
                    value={formatINR(data.totalIncome)}
                    valueTone="success"
                  />
                  <KpiTile
                    label="Savings rate"
                    value={`${data.savingsRate}%`}
                    valueTone={data.savingsRate >= 20 ? "brand" : "default"}
                  />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  <Card>
                    <CardHeader title="Daily expenses" overline="Last 14 days" />
                    <BarsChart
                      data={data.dailySpendBars}
                      height={190}
                      formatValue={(v) => formatINR(v)}
                    />
                  </Card>
                  <Card>
                    <CardHeader title="Top categories" overline={`${days}d spend`} />
                    {data.topCategories.length === 0 ? (
                      <p className="text-[13px] text-subtle">No expenses in period.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {data.topCategories.map((c) => (
                          <HBar
                            key={c.label}
                            label={c.label}
                            percent={Math.round((c.value / Math.max(1, data.topCategories[0].value)) * 100)}
                            valueLabel={formatINR(c.value)}
                          />
                        ))}
                      </div>
                    )}
                  </Card>
                </div>
              </div>
            )}

            {show("habits") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <Card>
                  <CardHeader
                    title="Habit consistency"
                    overline={`${days}d heatmap · ${data.habitSuccessPct}%`}
                  />
                  <HeatMap cells={data.habitCells} />
                </Card>
                <Card>
                  <CardHeader title="Success rate by habit" overline="Top habits" />
                  {data.habitPerItem.length === 0 ? (
                    <p className="text-[13px] text-subtle">No habit logs in period.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.habitPerItem.map((h) => (
                        <HBar
                          key={h.label}
                          label={h.label}
                          percent={h.value}
                          valueLabel={`${h.value}%`}
                          variant={h.value >= 80 ? "ok" : h.value >= 50 ? "tol" : "bad"}
                        />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {show("workout") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <Card>
                  <CardHeader
                    title="Training volume"
                    overline={`${data.workoutSessions} sessions · ${data.workoutTotalSets} sets`}
                  />
                  <BarsChart
                    data={data.workoutBars}
                    height={190}
                    formatValue={(v) => `${v.toLocaleString("en-IN")} kg`}
                  />
                </Card>
                <Card>
                  <CardHeader title="Exercise personal records" overline="Period peak" />
                  {data.workoutPrs.length === 0 ? (
                    <p className="text-[13px] text-subtle">No workouts logged in period.</p>
                  ) : (
                    <div className="space-y-2">
                      {data.workoutPrs.map((pr) => (
                        <div
                          key={pr.name}
                          className="flex items-center justify-between text-[13px]"
                        >
                          <span className="font-medium text-ink">{pr.name}</span>
                          <Pill variant="ok">{pr.weight} kg</Pill>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {show("tasks") && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <KpiTile label="Completed in period" value={data.tasksCompletedInRange} />
                  <KpiTile label="All-time completed" value={data.tasksCompleted} />
                  <KpiTile label="Open backlog" value={data.tasksPending} />
                  <KpiTile
                    label="Completion ratio"
                    value={
                      data.tasksTotal > 0
                        ? `${Math.round((data.tasksCompleted / data.tasksTotal) * 100)}%`
                        : "0%"
                    }
                  />
                </div>
                <Card>
                  <CardHeader title="Daily task completions" overline="Personal + Work" />
                  <BarsChart data={data.tasksBars} height={180} />
                </Card>
              </div>
            )}

            {show("vehicles") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="grid grid-cols-3 gap-3">
                  <KpiTile label="Fleet spend" value={formatINR(data.vehicleSpend)} />
                  <KpiTile label="Fuel volume" value={`${data.vehicleLiters} L`} />
                  <KpiTile label="Avg efficiency" value={`${data.vehicleAvgKmL} km/L`} />
                </div>
                <Card>
                  <CardHeader title="Spend by vehicle" overline={`${days}d total`} />
                  {data.vehicleNames.length === 0 ? (
                    <p className="text-[13px] text-subtle">No vehicle expenses logged.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.vehicleNames.map((v) => (
                        <HBar
                          key={v.label}
                          label={v.label}
                          percent={Math.round((v.value / Math.max(...data.vehicleNames.map((x) => x.value), 1)) * 100)}
                          valueLabel={formatINR(v.value)}
                        />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {show("pets") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="grid grid-cols-3 gap-3">
                  <KpiTile label="Pets" value={data.petCount} />
                  <KpiTile label="Care logs" value={data.petLogCount} />
                  <KpiTile label="Pet spend" value={formatINR(data.petSpend)} />
                </div>
                <Card>
                  <CardHeader title="Care logs by category" overline={`${days}d activity`} />
                  {data.petCategories.length === 0 ? (
                    <p className="text-[13px] text-subtle">No pet care logs in period.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.petCategories.map((c) => (
                        <HBar
                          key={c.label}
                          label={c.label}
                          percent={Math.round((c.value / Math.max(...data.petCategories.map((x) => x.value), 1)) * 100)}
                          valueLabel={`${c.value}`}
                        />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {show("skills") && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <KpiTile label="Practice sessions" value={data.skillSessions} />
                  <KpiTile
                    label="Time invested"
                    value={formatDurationHuman(data.skillMinutes)}
                  />
                </div>
                <Card>
                  <CardHeader title="Time by skill" overline={`${days}d practice`} />
                  {data.skillBreakdown.length === 0 ? (
                    <p className="text-[13px] text-subtle">No practice logged.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.skillBreakdown.map((s) => (
                        <HBar
                          key={s.label}
                          label={s.label}
                          percent={Math.round((s.value / Math.max(...data.skillBreakdown.map((x) => x.value), 1)) * 100)}
                          valueLabel={formatDurationHuman(s.value)}
                        />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {show("nutrition") && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  <KpiTile
                    label="Avg daily calories"
                    value={`${data.nutritionAvgCal.toLocaleString("en-IN")} kcal`}
                    sub={
                      data.nutritionTarget
                        ? `Goal ${data.nutritionTarget.calories} kcal`
                        : undefined
                    }
                  />
                  <KpiTile
                    label="Avg daily protein"
                    value={`${data.nutritionAvgProtein} g`}
                    sub={
                      data.nutritionTarget
                        ? `Goal ${data.nutritionTarget.protein} g`
                        : undefined
                    }
                  />
                  <KpiTile
                    label="Hydration goal"
                    value={
                      data.nutritionTarget
                        ? `${data.nutritionTarget.water_goal} ml`
                        : "3000 ml"
                    }
                  />
                </div>
                <Card>
                  <CardHeader title="Daily calorie intake" overline="Last 14 days" />
                  <BarsChart
                    data={data.nutritionBars}
                    height={190}
                    formatValue={(v) => `${Math.round(v)} kcal`}
                  />
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </V2Page>
  );
}
