"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, Copy, Plus, Save } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  Dot,
  Field,
  Input,
  KpiTile,
  MoneyInput,
  Pill,
  RouteTabs,
  Select,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { BUDGET_TABS } from "@/components/v2/rs/BudgetMonitorScreen";
import { formatINR, formatMonthYear } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

const INCOME_CATEGORIES = [
  "Income",
  "Salary",
  "Business",
  "Investments",
  "Other Income",
  "Bonus",
  "Dividend",
  "Interest",
];

interface SubPlanItem {
  prevBudget: number;
  prevActual: number;
  currentPlan: number;
}

type BudgetStructure = Record<string, Record<string, SubPlanItem>>;

function shiftMonth(offset: number): string {
  const base = new Date();
  const d = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function nextMonthKey(monthStr: string): string {
  const d = new Date(`${monthStr}T00:00:00`);
  d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

export default function V2BudgetPlannerPage() {
  const targetOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const value = shiftMonth(i);
        return { value, label: formatMonthYear(value) };
      }),
    []
  );

  const compOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const value = shiftMonth(-i);
        return { value, label: formatMonthYear(value) };
      }),
    []
  );

  const [targetMonth, setTargetMonth] = useState(() => shiftMonth(0));
  const [planCompMonth, setPlanCompMonth] = useState(() => shiftMonth(-1));
  const [actualCompMonth, setActualCompMonth] = useState(() => shiftMonth(-1));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [budgetData, setBudgetData] = useState<BudgetStructure>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [addingSubFor, setAddingSubFor] = useState<string | null>(null);
  const [newSubName, setNewSubName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySub, setNewCategorySub] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: allTx, error: txErr }, { data: allPlans, error: allPlanErr }] =
        await Promise.all([
          supabase.from("history_expenses").select("category, subcategory"),
          supabase.from("budget_plans").select("category, subcategory"),
        ]);
      if (txErr) throw txErr;
      if (allPlanErr) throw allPlanErr;

      const uniqueCats: Record<string, Set<string>> = {};
      (allTx || []).forEach((t: any) => {
        if (!t.category) return;
        if (!uniqueCats[t.category]) uniqueCats[t.category] = new Set();
        if (t.subcategory) uniqueCats[t.category].add(t.subcategory);
      });
      (allPlans || []).forEach((p: any) => {
        if (!p.category) return;
        if (!uniqueCats[p.category]) uniqueCats[p.category] = new Set();
        if (p.subcategory) uniqueCats[p.category].add(p.subcategory);
      });

      const actualCompNext = nextMonthKey(actualCompMonth);
      const [
        { data: currentPlans, error: curErr },
        { data: prevPlans, error: prevErr },
        { data: prevActuals, error: actErr },
      ] = await Promise.all([
        supabase.from("budget_plans").select("*").eq("month", targetMonth),
        supabase.from("budget_plans").select("*").eq("month", planCompMonth),
        supabase
          .from("history_expenses")
          .select("category, subcategory, amount")
          .gte("date", actualCompMonth)
          .lt("date", actualCompNext),
      ]);
      if (curErr) throw curErr;
      if (prevErr) throw prevErr;
      if (actErr) throw actErr;

      const map: BudgetStructure = {};
      Object.keys(uniqueCats).forEach((cat) => {
        map[cat] = {};
        if (uniqueCats[cat].size === 0) {
          map[cat]["General"] = { prevBudget: 0, prevActual: 0, currentPlan: 0 };
        } else {
          uniqueCats[cat].forEach((sub) => {
            map[cat][sub] = { prevBudget: 0, prevActual: 0, currentPlan: 0 };
          });
        }
      });

      (prevPlans || []).forEach((p: any) => {
        const sub = p.subcategory || "General";
        if (!map[p.category]) map[p.category] = {};
        if (!map[p.category][sub]) {
          map[p.category][sub] = { prevBudget: 0, prevActual: 0, currentPlan: 0 };
        }
        map[p.category][sub].prevBudget = parseFloat(p.planned_amount) || 0;
      });

      (prevActuals || []).forEach((a: any) => {
        const sub = a.subcategory || "General";
        if (!map[a.category]) map[a.category] = {};
        if (!map[a.category][sub]) {
          map[a.category][sub] = { prevBudget: 0, prevActual: 0, currentPlan: 0 };
        }
        map[a.category][sub].prevActual += parseFloat(a.amount) || 0;
      });

      (currentPlans || []).forEach((c: any) => {
        const sub = c.subcategory || "General";
        if (!map[c.category]) map[c.category] = {};
        if (!map[c.category][sub]) {
          map[c.category][sub] = { prevBudget: 0, prevActual: 0, currentPlan: 0 };
        }
        map[c.category][sub].currentPlan = parseFloat(c.planned_amount) || 0;
      });

      setBudgetData(map);
      setDirty(false);
    } catch {
      setError(true);
      v2Toast.error("Could not load budget planner");
    } finally {
      setLoading(false);
    }
  }, [targetMonth, planCompMonth, actualCompMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updatePlan = (cat: string, sub: string, val: number | "") => {
    const nextVal = typeof val === "number" ? Math.max(0, val) : 0;
    setBudgetData((prev) => ({
      ...prev,
      [cat]: {
        ...(prev[cat] || {}),
        [sub]: {
          ...(prev[cat]?.[sub] || { prevBudget: 0, prevActual: 0, currentPlan: 0 }),
          currentPlan: nextVal,
        },
      },
    }));
    setDirty(true);
  };

  const handleCopyRefPlan = () => {
    setBudgetData((prev) => {
      const next: BudgetStructure = {};
      Object.entries(prev).forEach(([cat, subs]) => {
        next[cat] = {};
        Object.entries(subs).forEach(([sub, item]) => {
          next[cat][sub] = { ...item, currentPlan: item.prevBudget };
        });
      });
      return next;
    });
    setDirty(true);
    v2Toast.success(`Copied reference plan from ${formatMonthYear(planCompMonth)}`);
  };

  const handleSavePlan = async () => {
    setSaving(true);
    try {
      const payloads: Array<{
        category: string;
        subcategory: string;
        month: string;
        planned_amount: number;
      }> = [];

      Object.entries(budgetData).forEach(([cat, subs]) => {
        Object.entries(subs).forEach(([sub, item]) => {
          payloads.push({
            category: cat,
            subcategory: sub,
            month: targetMonth,
            planned_amount: item.currentPlan || 0,
          });
        });
      });

      if (payloads.length === 0) {
        v2Toast.error("Add at least one category before saving");
        setSaving(false);
        return;
      }

      const { error: upsertErr } = await supabase
        .from("budget_plans")
        .upsert(payloads, { onConflict: "category, subcategory, month" });
      if (upsertErr) throw upsertErr;

      setDirty(false);
      v2Toast.success(`Saved ${formatMonthYear(targetMonth)} budget plan`);
    } catch {
      v2Toast.error("Failed to save budget plan");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubcategory = (cat: string) => {
    const clean = newSubName.trim();
    if (!clean) return;
    setBudgetData((prev) => {
      if (prev[cat]?.[clean]) {
        v2Toast.error("Subcategory already exists");
        return prev;
      }
      return {
        ...prev,
        [cat]: {
          ...(prev[cat] || {}),
          [clean]: { prevBudget: 0, prevActual: 0, currentPlan: 0 },
        },
      };
    });
    setNewSubName("");
    setAddingSubFor(null);
    setDirty(true);
  };

  const handleAddCategory = () => {
    const cat = newCategoryName.trim();
    const sub = newCategorySub.trim() || "General";
    if (!cat) return;
    setBudgetData((prev) => ({
      ...prev,
      [cat]: {
        ...(prev[cat] || {}),
        [sub]: prev[cat]?.[sub] || { prevBudget: 0, prevActual: 0, currentPlan: 0 },
      },
    }));
    setExpanded((prev) => ({ ...prev, [cat]: true }));
    setNewCategoryName("");
    setNewCategorySub("");
    setShowNewCat(false);
    setDirty(true);
  };

  const { incomeCats, expenseCats, totals } = useMemo(() => {
    const inc: string[] = [];
    const exp: string[] = [];
    let plannedIncome = 0;
    let plannedExpense = 0;

    Object.entries(budgetData).forEach(([cat, subs]) => {
      const catSum = Object.values(subs).reduce((s, x) => s + (x.currentPlan || 0), 0);
      if (INCOME_CATEGORIES.includes(cat)) {
        inc.push(cat);
        plannedIncome += catSum;
      } else {
        exp.push(cat);
        plannedExpense += catSum;
      }
    });

    inc.sort((a, b) => a.localeCompare(b));
    exp.sort((a, b) => a.localeCompare(b));

    const netSavings = plannedIncome - plannedExpense;
    const savingsRate =
      plannedIncome > 0 ? Math.round((netSavings / plannedIncome) * 100) : 0;

    return {
      incomeCats: inc,
      expenseCats: exp,
      totals: { plannedIncome, plannedExpense, netSavings, savingsRate },
    };
  }, [budgetData]);

  const targetMonthLabel = formatMonthYear(targetMonth);

  const renderSection = (title: string, catNames: string[], sectionTotal: number) => (
    <Card padding="none">
      <div className="p-4 sm:p-5 pb-0">
        <CardHeader
          title={title}
          overline={`${catNames.length} categories`}
          action={
            <span className="text-[14px] font-bold text-ink tabular-nums">
              {formatINR(sectionTotal)}
            </span>
          }
        />
      </div>

      {catNames.length === 0 ? (
        <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle">
          No categories in this section yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-[12px] font-semibold text-subtle uppercase tracking-[0.04em]">
                <th className="py-2.5 pl-4 sm:pl-5 pr-2">Category / Subcategory</th>
                <th className="py-2.5 px-2 text-right">Ref plan</th>
                <th className="py-2.5 px-2 text-right">Ref actual</th>
                <th className="py-2.5 px-3 text-right min-w-[160px]">Target plan</th>
                <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">Share</th>
              </tr>
            </thead>
            <tbody>
              {catNames.map((cat) => {
                const subs = Object.entries(budgetData[cat] || {}).sort(([a], [b]) =>
                  a.localeCompare(b)
                );
                const catPlan = subs.reduce((s, [, x]) => s + x.currentPlan, 0);
                const catPrevBudget = subs.reduce((s, [, x]) => s + x.prevBudget, 0);
                const catPrevActual = subs.reduce((s, [, x]) => s + x.prevActual, 0);
                const catShare =
                  sectionTotal > 0 ? Math.round((catPlan / sectionTotal) * 100) : 0;
                const isOpen = !!expanded[cat];

                return (
                  <React.Fragment key={cat}>
                    <tr
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }))
                      }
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
                      <td className="py-3 px-2 text-right text-[13px] tabular-nums text-subtle">
                        {formatINR(catPrevBudget)}
                      </td>
                      <td className="py-3 px-2 text-right text-[13px] tabular-nums text-subtle">
                        {formatINR(catPrevActual)}
                      </td>
                      <td className="py-3 px-3 text-right text-[14px] font-bold tabular-nums text-ink">
                        {formatINR(catPlan)}
                      </td>
                      <td className="py-3 pl-2 pr-4 sm:pr-5 text-right text-[12px] tabular-nums text-subtle">
                        {catShare}%
                      </td>
                    </tr>

                    {isOpen && (
                      <>
                        {subs.map(([sub, item]) => {
                          const share =
                            sectionTotal > 0
                              ? Math.round((item.currentPlan / sectionTotal) * 100)
                              : 0;
                          return (
                            <tr
                              key={`${cat}::${sub}`}
                              className="border-b border-line-soft bg-surface-2/60 text-[13px]"
                            >
                              <td className="py-2 pl-10 sm:pl-11 pr-2 text-ink-2 font-medium">
                                {sub}
                              </td>
                              <td className="py-2 px-2 text-right tabular-nums text-subtle">
                                {formatINR(item.prevBudget)}
                              </td>
                              <td className="py-2 px-2 text-right tabular-nums text-subtle">
                                {formatINR(item.prevActual)}
                              </td>
                              <td className="py-2 px-3">
                                <div className="max-w-[160px] ml-auto">
                                  <MoneyInput
                                    value={item.currentPlan || ""}
                                    onValueChange={(val) => updatePlan(cat, sub, val)}
                                    placeholder="0"
                                    aria-label={`${cat} ${sub} plan`}
                                  />
                                </div>
                              </td>
                              <td className="py-2 pl-2 pr-4 sm:pr-5 text-right tabular-nums text-subtle">
                                {share}%
                              </td>
                            </tr>
                          );
                        })}

                        <tr className="border-b border-line-soft bg-surface-2/40">
                          <td colSpan={5} className="py-2 pl-10 sm:pl-11 pr-4">
                            {addingSubFor === cat ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="w-[220px]">
                                  <Input
                                    value={newSubName}
                                    onChange={(e) => setNewSubName(e.target.value)}
                                    placeholder="Subcategory name"
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") handleAddSubcategory(cat);
                                    }}
                                  />
                                </div>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => handleAddSubcategory(cat)}
                                >
                                  Add
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setAddingSubFor(null);
                                    setNewSubName("");
                                  }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingSubFor(cat);
                                  setNewSubName("");
                                }}
                                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-brand-ink hover:underline cursor-pointer bg-transparent border-0 p-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add subcategory
                              </button>
                            )}
                          </td>
                        </tr>
                      </>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );

  return (
    <V2Page
      title="Budget"
      breadcrumb="Money"
      actions={
        <div className="flex items-center gap-2">
          {dirty && (
            <Pill variant="warn" icon={<Dot color="tolerance" />}>
              Unsaved changes
            </Pill>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={handleSavePlan}
            disabled={saving}
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : `Save ${targetMonthLabel} plan`}
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RouteTabs items={BUDGET_TABS} aria-label="Budget sections" />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyRefPlan}
            >
              <Copy className="w-3.5 h-3.5" />
              Copy reference plan
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowNewCat((v) => !v)}
            >
              <Plus className="w-3.5 h-3.5" />
              New category
            </Button>
          </div>
        </div>

        {/* Month selectors */}
        <Card size="sm">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Target month">
              <Select value={targetMonth} onChange={(e) => setTargetMonth(e.target.value)}>
                {targetOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference plan">
              <Select
                value={planCompMonth}
                onChange={(e) => setPlanCompMonth(e.target.value)}
              >
                {compOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Reference actuals">
              <Select
                value={actualCompMonth}
                onChange={(e) => setActualCompMonth(e.target.value)}
              >
                {compOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {showNewCat && (
            <div className="mt-3 pt-3 border-t border-line-soft flex flex-wrap items-end gap-2">
              <Field label="Category name" className="min-w-[180px]">
                <Input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="e.g. Dining Out"
                />
              </Field>
              <Field label="First subcategory" className="min-w-[180px]">
                <Input
                  value={newCategorySub}
                  onChange={(e) => setNewCategorySub(e.target.value)}
                  placeholder="e.g. Cafes"
                />
              </Field>
              <Button variant="primary" size="sm" onClick={handleAddCategory}>
                Add category
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowNewCat(false)}>
                Cancel
              </Button>
            </div>
          )}
        </Card>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Planned income"
            value={formatINR(totals.plannedIncome)}
            valueTone="success"
          />
          <KpiTile label="Planned expenses" value={formatINR(totals.plannedExpense)} />
          <KpiTile
            label="Projected net savings"
            value={formatINR(totals.netSavings)}
            valueTone={totals.netSavings >= 0 ? "success" : "danger"}
          />
          <KpiTile
            label="Savings rate"
            value={`${totals.savingsRate}%`}
            sub={targetMonthLabel}
            valueTone={totals.savingsRate >= 20 ? "brand" : "default"}
          />
        </div>

        {renderSection("Expenses", expenseCats, totals.plannedExpense)}
        {renderSection("Income", incomeCats, totals.plannedIncome)}
      </div>
    </V2Page>
  );
}
