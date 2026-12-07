"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PieChart,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  KpiTile,
  Pill,
  ProgressBar,
  RouteTabs,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatINR, formatMonthYear } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

const INCOME_CATEGORIES = new Set([
  "Income",
  "Salary",
  "Business",
  "Investments",
  "Other Income",
  "Bonus",
  "Dividend",
  "Interest",
]);

interface SubcatEntry {
  planned: number;
  actual: number;
}

interface CatEntry {
  planned: number;
  actual: number;
  subcategories: Record<string, SubcatEntry>;
}

function monthKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const d = new Date(`${monthKey}T00:00:00`);
  d.setMonth(d.getMonth() + delta);
  return monthKeyFromDate(d);
}

export const BUDGET_TABS = [
  { href: "/v2/finance/current-budget", label: "Monitor", matchExact: true },
  { href: "/v2/finance/budget-plan", label: "Planner", matchExact: true },
];

export function BudgetMonitorScreen() {
  const router = useRouter();
  const nowMonthKey = useMemo(() => monthKeyFromDate(new Date()), []);
  const [currentMonth, setCurrentMonth] = useState(nowMonthKey);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [budgetTree, setBudgetTree] = useState<Record<string, CatEntry>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const nextMonthKey = shiftMonthKey(currentMonth, 1);
      const [{ data: plans, error: planErr }, { data: actuals, error: actErr }] =
        await Promise.all([
          supabase.from("budget_plans").select("*").eq("month", currentMonth),
          supabase
            .from("history_expenses")
            .select("*")
            .eq("type", "Expense")
            .gte("date", currentMonth)
            .lt("date", nextMonthKey),
        ]);
      if (planErr) throw planErr;
      if (actErr) throw actErr;

      const tree: Record<string, CatEntry> = {};

      (plans || []).forEach((p: any) => {
        if (INCOME_CATEGORIES.has(p.category)) return;
        if (!tree[p.category]) {
          tree[p.category] = { planned: 0, actual: 0, subcategories: {} };
        }
        const amt = parseFloat(p.planned_amount) || 0;
        tree[p.category].planned += amt;
        const sub = p.subcategory || "General";
        if (!tree[p.category].subcategories[sub]) {
          tree[p.category].subcategories[sub] = { planned: 0, actual: 0 };
        }
        tree[p.category].subcategories[sub].planned += amt;
      });

      (actuals || []).forEach((a: any) => {
        if (INCOME_CATEGORIES.has(a.category)) return;
        if (!tree[a.category]) {
          tree[a.category] = { planned: 0, actual: 0, subcategories: {} };
        }
        const amt = parseFloat(a.amount) || 0;
        tree[a.category].actual += amt;
        const sub = a.subcategory || "General";
        if (!tree[a.category].subcategories[sub]) {
          tree[a.category].subcategories[sub] = { planned: 0, actual: 0 };
        }
        tree[a.category].subcategories[sub].actual += amt;
      });

      setBudgetTree(tree);
    } catch {
      setError(true);
      v2Toast.error("Could not load budget data");
    } finally {
      setLoading(false);
    }
  }, [currentMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const categories = useMemo(
    () =>
      Object.entries(budgetTree).sort(
        ([, a], [, b]) => Math.max(b.planned, b.actual) - Math.max(a.planned, a.actual)
      ),
    [budgetTree]
  );

  const totals = useMemo(() => {
    let planned = 0;
    let actual = 0;
    Object.values(budgetTree).forEach((cat) => {
      planned += cat.planned;
      actual += cat.actual;
    });
    return { planned, actual, remaining: planned - actual };
  }, [budgetTree]);

  const pacePercent = useMemo(() => {
    if (currentMonth !== nowMonthKey) return undefined;
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Math.round((now.getDate() / daysInMonth) * 100);
  }, [currentMonth, nowMonthKey]);

  const spentPct = totals.planned > 0 ? Math.round((totals.actual / totals.planned) * 100) : 0;

  const paceLabel = useMemo(() => {
    if (currentMonth > nowMonthKey) return "Upcoming month";
    if (currentMonth < nowMonthKey) {
      return totals.remaining >= 0 ? "Finished on budget" : "Finished over budget";
    }
    if (totals.planned <= 0) return "No budget set";
    const diff = spentPct - (pacePercent ?? 0);
    if (diff > 10) return "Ahead of pace";
    if (diff < -10) return "Under pace";
    return "On track";
  }, [currentMonth, nowMonthKey, pacePercent, spentPct, totals.planned, totals.remaining]);

  const viewState = loading
    ? "loading"
    : error
    ? "error"
    : categories.length === 0
    ? "empty"
    : "normal";

  const toggleExpand = (cat: string) => {
    setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <V2Page
      title="Budget"
      breadcrumb="Money"
      actions={
        <Button variant="secondary" size="sm" onClick={() => router.push("/v2/finance/budget-plan")}>
          Edit plan
        </Button>
      }
      viewState={viewState}
      emptyIcon={<PieChart className="w-6 h-6" />}
      emptyTitle="No budget or expenses for this month"
      emptyBody={`No planned budget or expense transactions found for ${formatMonthYear(currentMonth)}.`}
      emptyActionLabel="Plan this month"
      onEmptyAction={() => router.push("/v2/finance/budget-plan")}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        {/* Route tabs + Month switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RouteTabs items={BUDGET_TABS} aria-label="Budget sections" />

          <div className="inline-flex items-center gap-1.5 bg-surface rounded-[var(--rs-r-lg)] p-1 shadow-card">
            <Button
              variant="ghost"
              size="sm"
              icon
              aria-label="Previous month"
              onClick={() => setCurrentMonth((m) => shiftMonthKey(m, -1))}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="px-2 text-[13px] font-semibold text-ink min-w-[116px] text-center tabular-nums">
              {formatMonthYear(currentMonth)}
            </span>
            <Button
              variant="ghost"
              size="sm"
              icon
              aria-label="Next month"
              onClick={() => setCurrentMonth((m) => shiftMonthKey(m, 1))}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* 4 KPI tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Total budgeted"
            value={formatINR(totals.planned)}
            sub={`${categories.length} categories`}
          />
          <KpiTile
            label="Spent so far"
            value={formatINR(totals.actual)}
            sub={totals.planned > 0 ? `${spentPct}% of budget` : "No budget planned"}
            valueTone={totals.planned > 0 && totals.actual > totals.planned ? "danger" : "default"}
          />
          <KpiTile
            label={totals.remaining >= 0 ? "Remaining" : "Overspent"}
            value={formatINR(Math.abs(totals.remaining))}
            sub={totals.remaining >= 0 ? "Available to spend" : "Above monthly plan"}
            valueTone={totals.remaining >= 0 ? "success" : "danger"}
          />
          <KpiTile
            label="Monthly pace"
            value={paceLabel}
            sub={
              pacePercent !== undefined
                ? `Day pace ${pacePercent}% · Spend ${spentPct}%`
                : formatMonthYear(currentMonth)
            }
          />
        </div>

        {/* Overall progress */}
        {totals.planned > 0 && (
          <Card size="sm">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[13px] font-medium text-ink-2">Overall spend vs budget</span>
              <span className="text-[13px] font-semibold text-ink tabular-nums">
                {formatINR(totals.actual)} / {formatINR(totals.planned)}
              </span>
            </div>
            <ProgressBar
              value={Math.min(100, spentPct)}
              size="lg"
              pace={pacePercent}
              variant={
                spentPct > 100
                  ? "bad"
                  : pacePercent !== undefined && spentPct > pacePercent + 10
                  ? "tol"
                  : "ok"
              }
              aria-label="Overall budget progress"
            />
          </Card>
        )}

        {/* Expandable Category -> Subcategory breakdown */}
        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader
              title="Category breakdown"
              overline={formatMonthYear(currentMonth)}
              action={
                <span className="text-[12px] text-subtle">
                  Click a category to inspect subcategories
                </span>
              }
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-line text-[12px] font-semibold text-subtle uppercase tracking-[0.04em]">
                  <th className="py-2.5 pl-4 sm:pl-5 pr-2">Category</th>
                  <th className="py-2.5 px-2 text-right">Planned</th>
                  <th className="py-2.5 px-2 text-right">Actual</th>
                  <th className="py-2.5 px-3 min-w-[140px]">Progress</th>
                  <th className="py-2.5 px-2 text-right">Variance</th>
                  <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {categories.map(([cat, entry]) => {
                  const isOpen = !!expanded[cat];
                  const pct =
                    entry.planned > 0 ? Math.round((entry.actual / entry.planned) * 100) : 0;
                  const variance = entry.planned - entry.actual;
                  const unbudgeted = entry.planned === 0 && entry.actual > 0;
                  const subs = Object.entries(entry.subcategories).sort(
                    ([, a], [, b]) =>
                      Math.max(b.planned, b.actual) - Math.max(a.planned, a.actual)
                  );

                  return (
                    <React.Fragment key={cat}>
                      <tr
                        onClick={() => toggleExpand(cat)}
                        className="border-b border-line-soft hover:bg-surface-2 cursor-pointer transition-colors"
                      >
                        <td className="py-3 pl-4 sm:pl-5 pr-2">
                          <div className="flex items-center gap-2 font-semibold text-[14px] text-ink">
                            <ChevronDown
                              className={cn(
                                "w-4 h-4 text-subtle transition-transform shrink-0",
                                !isOpen && "-rotate-90"
                              )}
                            />
                            <span>{cat}</span>
                            <span className="text-[12px] font-normal text-subtle">
                              ({subs.length})
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right text-[13px] tabular-nums text-ink-2">
                          {formatINR(entry.planned)}
                        </td>
                        <td className="py-3 px-2 text-right text-[13px] font-semibold tabular-nums text-ink">
                          {formatINR(entry.actual)}
                        </td>
                        <td className="py-3 px-3">
                          {unbudgeted ? (
                            <span className="text-[12px] text-subtle">—</span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <ProgressBar
                                value={Math.min(100, pct)}
                                pace={pacePercent}
                                variant={pct > 100 ? "bad" : pct >= 85 ? "tol" : "ok"}
                                aria-label={`${cat} budget progress`}
                              />
                              <span className="text-[11px] font-semibold tabular-nums text-subtle w-9 text-right">
                                {pct}%
                              </span>
                            </div>
                          )}
                        </td>
                        <td
                          className={cn(
                            "py-3 px-2 text-right text-[13px] font-semibold tabular-nums",
                            variance < 0 ? "text-rs-danger" : "text-rs-success"
                          )}
                        >
                          {formatINR(variance)}
                        </td>
                        <td className="py-3 pl-2 pr-4 sm:pr-5 text-right">
                          {unbudgeted ? (
                            <Pill variant="warn">Unbudgeted</Pill>
                          ) : entry.actual > entry.planned ? (
                            <Pill variant="err">Over</Pill>
                          ) : pct >= 85 ? (
                            <Pill variant="warn">Near</Pill>
                          ) : (
                            <Pill variant="ok">Under</Pill>
                          )}
                        </td>
                      </tr>

                      {isOpen &&
                        subs.map(([sub, subEntry]) => {
                          const subPct =
                            subEntry.planned > 0
                              ? Math.round((subEntry.actual / subEntry.planned) * 100)
                              : 0;
                          const subVar = subEntry.planned - subEntry.actual;
                          const subUnbudgeted = subEntry.planned === 0 && subEntry.actual > 0;
                          return (
                            <tr
                              key={`${cat}::${sub}`}
                              className="border-b border-line-soft bg-surface-2/60 text-[13px]"
                            >
                              <td className="py-2.5 pl-10 sm:pl-11 pr-2 text-ink-2">{sub}</td>
                              <td className="py-2.5 px-2 text-right tabular-nums text-subtle">
                                {formatINR(subEntry.planned)}
                              </td>
                              <td className="py-2.5 px-2 text-right tabular-nums font-medium text-ink">
                                {formatINR(subEntry.actual)}
                              </td>
                              <td className="py-2.5 px-3">
                                {subUnbudgeted ? (
                                  <span className="text-[11px] text-subtle">No plan</span>
                                ) : (
                                  <div className="flex items-center gap-2">
                                    <ProgressBar
                                      value={Math.min(100, subPct)}
                                      variant={
                                        subPct > 100 ? "bad" : subPct >= 85 ? "tol" : "brand"
                                      }
                                      aria-label={`${sub} progress`}
                                    />
                                    <span className="text-[11px] tabular-nums text-subtle w-9 text-right">
                                      {subPct}%
                                    </span>
                                  </div>
                                )}
                              </td>
                              <td
                                className={cn(
                                  "py-2.5 px-2 text-right tabular-nums font-medium",
                                  subVar < 0 ? "text-rs-danger" : "text-ink-2"
                                )}
                              >
                                {formatINR(subVar)}
                              </td>
                              <td className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">
                                {subUnbudgeted ? (
                                  <Pill variant="warn">Unbudgeted</Pill>
                                ) : subEntry.actual > subEntry.planned ? (
                                  <Pill variant="err">Over</Pill>
                                ) : (
                                  <Pill variant="neutral">Tracked</Pill>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </V2Page>
  );
}
