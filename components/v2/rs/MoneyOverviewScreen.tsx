"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Wallet,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  BarsChart,
  Button,
  Card,
  CardHeader,
  HBar,
  Pill,
  ProgressBar,
  Row,
  RowButton,
  SegmentedControl,
  StatCell,
  Table,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { TransactionDrawer } from "@/components/v2/rs/TransactionDrawer";
import { TxnRow, TxnType } from "@/hooks/v2/useTransactions";
import {
  formatDate,
  formatINR,
  formatMonthYear,
  formatRelativeDay,
  formatTime12h,
  todayISO,
} from "@/lib/v2/format";

const INCOME_CATEGORIES = new Set([
  "income",
  "salary",
  "business",
  "investments",
  "other income",
  "bonus",
  "dividend",
  "interest",
]);

type StatGroup = "liquidity" | "assets" | "receivables" | "liabilities" | null;

export function MoneyOverviewScreen({
  initialExpandedStat = null,
  initialDrawerType = null,
}: {
  initialExpandedStat?: StatGroup;
  initialDrawerType?: TxnType | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [liquidity, setLiquidity] = useState<
    Array<{ account_name: string; type: string; balance: number; tags: string[] | null }>
  >([]);
  const [assets, setAssets] = useState<
    Array<{ id: string; asset_name: string; category: string; current_value: number }>
  >([]);
  const [receivables, setReceivables] = useState<
    Array<{ id: string; party: string; party_type: string; remaining: number }>
  >([]);
  const [liabilities, setLiabilities] = useState<
    Array<{ id: string; party: string; party_type: string; remaining: number }>
  >([]);
  const [txns, setTxns] = useState<TxnRow[]>([]);
  const [fuelExpIds, setFuelExpIds] = useState<Set<string>>(new Set());
  const [petExpIds, setPetExpIds] = useState<Set<string>>(new Set());
  const [budgetPlanned, setBudgetPlanned] = useState(0);
  const [subs, setSubs] = useState<
    Array<{
      id: string;
      name: string;
      amount: number;
      frequency: string;
      next_due_date: string;
      status: string;
    }>
  >([]);
  const [allocationsTotal, setAllocationsTotal] = useState(0);

  const [expandedStat, setExpandedStat] = useState<StatGroup>(initialExpandedStat);
  const [txnFilter, setTxnFilter] = useState<"All" | TxnType>("All");
  const [limit, setLimit] = useState(25);
  const [drawerOpen, setDrawerOpen] = useState(Boolean(initialDrawerType));
  const [drawerType, setDrawerType] = useState<TxnType>(initialDrawerType || "Expense");
  const [editingRow, setEditingRow] = useState<TxnRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    const today = todayISO();
    const monthKey = today.slice(0, 7);

    try {
      const [
        liqRes,
        astRes,
        recRes,
        libRes,
        txnRes,
        fuelRes,
        petRes,
        budgetRes,
        subsRes,
        allocRes,
      ] = await Promise.all([
        supabase
          .from("liquidity")
          .select("account_name, type, balance, tags")
          .order("balance", { ascending: false }),
        supabase
          .from("assets")
          .select("id, asset_name, category, current_value")
          .gt("current_value", 0),
        supabase
          .from("receivables")
          .select("id, party, party_type, remaining")
          .gt("remaining", 0),
        supabase
          .from("liabilities")
          .select("id, party, party_type, remaining")
          .gt("remaining", 0),
        supabase
          .from("history_expenses")
          .select("*")
          .order("date", { ascending: false })
          .order("id", { ascending: false })
          .limit(400),
        supabase.from("vehicle_fuel_logs").select("expense_id").not("expense_id", "is", null),
        supabase.from("pet_logs").select("expense_id").not("expense_id", "is", null),
        supabase
          .from("budget_plans")
          .select("category, planned_amount")
          .in("month", [monthKey, `${monthKey}-01`]),
        supabase
          .from("subscriptions")
          .select("id, name, amount, frequency, next_due_date, status")
          .eq("status", "active")
          .order("next_due_date"),
        supabase.from("savings_allocations").select("allocated_amount"),
      ]);

      if (liqRes.error) throw liqRes.error;

      setLiquidity(
        (liqRes.data || []).map((a) => ({
          ...a,
          balance: parseFloat(String(a.balance)) || 0,
        }))
      );
      setAssets(
        (astRes.data || []).map((a) => ({
          ...a,
          current_value: parseFloat(String(a.current_value)) || 0,
        }))
      );
      setReceivables(
        (recRes.data || []).map((r) => ({
          ...r,
          remaining: parseFloat(String(r.remaining)) || 0,
        }))
      );
      setLiabilities(
        (libRes.data || []).map((l) => ({
          ...l,
          remaining: parseFloat(String(l.remaining)) || 0,
        }))
      );
      setTxns(
        (txnRes.data || []).map((t) => ({
          ...t,
          amount: parseFloat(String(t.amount)) || 0,
        }))
      );
      setFuelExpIds(new Set((fuelRes.data || []).map((f) => String(f.expense_id))));
      setPetExpIds(new Set((petRes.data || []).map((p) => String(p.expense_id))));

      const planned = (budgetRes.data || [])
        .filter((b) => !INCOME_CATEGORIES.has(String(b.category || "").toLowerCase()))
        .reduce((s, b) => s + (parseFloat(String(b.planned_amount)) || 0), 0);
      setBudgetPlanned(planned);

      setSubs(
        (subsRes.data || []).map((s) => ({
          ...s,
          amount: parseFloat(String(s.amount)) || 0,
        }))
      );
      setAllocationsTotal(
        (allocRes.data || []).reduce(
          (s, a) => s + (parseFloat(String(a.allocated_amount)) || 0),
          0
        )
      );
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("app-refresh", onRefresh);
    window.addEventListener("v2-data-changed", onRefresh);
    return () => {
      window.removeEventListener("app-refresh", onRefresh);
      window.removeEventListener("v2-data-changed", onRefresh);
    };
  }, [load]);

  const totals = useMemo(() => {
    const liq = liquidity.reduce((s, a) => s + a.balance, 0);
    const ast = assets.reduce((s, a) => s + a.current_value, 0);
    const rec = receivables.reduce((s, r) => s + r.remaining, 0);
    const lib = liabilities.reduce((s, l) => s + l.remaining, 0);
    const netWorth = liq + ast + rec - lib;
    return { liq, ast, rec, lib, netWorth };
  }, [liquidity, assets, receivables, liabilities]);

  // 12-month back-calculated net worth bars
  const netWorthSeries = useMemo(() => {
    const now = new Date();
    const months: string[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const netFlowByMonth: Record<string, number> = {};
    for (const t of txns) {
      const mk = t.date.slice(0, 7);
      if (t.type === "Income") netFlowByMonth[mk] = (netFlowByMonth[mk] || 0) + t.amount;
      else if (t.type === "Expense") netFlowByMonth[mk] = (netFlowByMonth[mk] || 0) - t.amount;
    }

    let running = totals.netWorth;
    const rev = [...months].reverse().map((mk) => {
      const val = running;
      running -= netFlowByMonth[mk] || 0;
      const [, m] = mk.split("-");
      const monNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return { label: monNames[Number(m) - 1], value: Math.round(val) };
    });
    return rev.reverse();
  }, [totals.netWorth, txns]);

  const today = todayISO();
  const monthKey = today.slice(0, 7);
  const monthTxns = useMemo(
    () => txns.filter((t) => t.date.startsWith(monthKey)),
    [txns, monthKey]
  );

  const monthStats = useMemo(() => {
    let spent = 0;
    let earned = 0;
    const byCat: Record<string, number> = {};
    for (const t of monthTxns) {
      if (t.type === "Expense" && !INCOME_CATEGORIES.has((t.category || "").toLowerCase())) {
        spent += t.amount;
        byCat[t.category] = (byCat[t.category] || 0) + t.amount;
      } else if (t.type === "Income") {
        earned += t.amount;
      }
    }
    const topCats = Object.entries(byCat)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const elapsedPct = Math.round((now.getDate() / daysInMonth) * 100);
    const usedPct = budgetPlanned > 0 ? Math.round((spent / budgetPlanned) * 100) : 0;
    let paceLabel = "Frugal & under pace";
    let paceTone: "ok" | "acc" | "err" = "ok";
    if (usedPct > elapsedPct + 10) {
      paceLabel = "Burn over pace";
      paceTone = "err";
    } else if (usedPct > elapsedPct) {
      paceLabel = "Moderately pacing";
      paceTone = "acc";
    }
    return {
      spent,
      deltaMonth: earned - spent,
      topCats,
      elapsedPct,
      usedPct,
      paceLabel,
      paceTone,
    };
  }, [monthTxns, budgetPlanned]);

  const recurringForecast = useMemo(() => {
    const monthly = subs.reduce((sum, s) => {
      if (s.frequency === "weekly") return sum + s.amount * 4.33;
      if (s.frequency === "bi-weekly") return sum + s.amount * 2.16;
      if (s.frequency === "bi-monthly") return sum + s.amount / 2;
      if (s.frequency === "quarterly") return sum + s.amount / 3;
      if (s.frequency === "yearly") return sum + s.amount / 12;
      return sum + s.amount;
    }, 0);
    return { monthly: Math.round(monthly), next: subs[0] || null };
  }, [subs]);

  const savingsAccounts = useMemo(
    () =>
      liquidity.filter(
        (a) => Array.isArray(a.tags) && a.tags.some((t) => t.toLowerCase() === "savings")
      ),
    [liquidity]
  );
  const savingsPool = useMemo(
    () => savingsAccounts.reduce((s, a) => s + a.balance, 0),
    [savingsAccounts]
  );

  const filteredTxns = useMemo(() => {
    if (txnFilter === "All") return txns;
    return txns.filter((t) => t.type === txnFilter);
  }, [txns, txnFilter]);

  const groupedMobileTxns = useMemo(() => {
    const slice = filteredTxns.slice(0, limit);
    const groups: Array<{ label: string; rows: TxnRow[] }> = [];
    for (const r of slice) {
      const label = formatRelativeDay(r.date);
      const last = groups[groups.length - 1];
      if (!last || last.label !== label) groups.push({ label, rows: [r] });
      else last.rows.push(r);
    }
    return groups;
  }, [filteredTxns, limit]);

  function openNewTxn(t: TxnType) {
    setEditingRow(null);
    setDrawerType(t);
    setDrawerOpen(true);
  }

  const isEmpty = !loading && !error && liquidity.length === 0 && txns.length === 0;

  return (
    <V2Page
      title="Money"
      viewState={loading ? "loading" : error ? "error" : isEmpty ? "empty" : "normal"}
      onRetry={load}
      emptyIcon={<Wallet className="w-6 h-6" strokeWidth={1.75} />}
      emptyTitle="No money data yet"
      emptyBody="Add an account, then log your first expense or income."
      emptyActionLabel="New account"
      onEmptyAction={() => router.push("/v2/finance/accounts")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => openNewTxn("Expense")}>
            <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
            Expense
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openNewTxn("Income")}>
            <ArrowDownLeft className="w-4 h-4" strokeWidth={1.75} />
            Income
          </Button>
          <Button variant="secondary" size="sm" onClick={() => openNewTxn("Transfer")}>
            <ArrowLeftRight className="w-4 h-4" strokeWidth={1.75} />
            Transfer
          </Button>
        </>
      }
    >
      {/* Net worth card */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="flex flex-col gap-1.5">
            <span className="rs-cap">Net worth · live</span>
            <div className="rs-disp text-ink">{formatINR(totals.netWorth)}</div>
            <span
              className={`rs-sm font-medium ${
                monthStats.deltaMonth >= 0 ? "text-rs-success" : "text-rs-danger"
              }`}
            >
              {monthStats.deltaMonth >= 0 ? "↑" : "↓"}{" "}
              {formatINR(Math.abs(monthStats.deltaMonth))} since {formatDate(`${monthKey}-01`)}
            </span>
          </div>
          <BarsChart
            height={140}
            data={netWorthSeries}
            labelInterval={2}
            formatValue={(v) => formatINR(v)}
          />
        </div>

        <div className="border-t border-line grid grid-cols-2 sm:grid-cols-4">
          <StatCell
            label="Liquidity"
            value={formatINR(totals.liq)}
            sub={`${liquidity.length} accounts`}
            expanded={expandedStat === "liquidity"}
            onClick={() => setExpandedStat(expandedStat === "liquidity" ? null : "liquidity")}
          />
          <StatCell
            label="Assets"
            value={formatINR(totals.ast)}
            sub={`${assets.length} holdings`}
            expanded={expandedStat === "assets"}
            onClick={() => setExpandedStat(expandedStat === "assets" ? null : "assets")}
          />
          <StatCell
            label="Receivables"
            value={formatINR(totals.rec, { sign: true })}
            sub={`${receivables.length} people owe you`}
            valueTone="success"
            expanded={expandedStat === "receivables"}
            onClick={() => setExpandedStat(expandedStat === "receivables" ? null : "receivables")}
          />
          <StatCell
            label="Liabilities"
            value={formatINR(-totals.lib)}
            sub={`${liabilities.length} lenders`}
            valueTone="danger"
            expanded={expandedStat === "liabilities"}
            onClick={() => setExpandedStat(expandedStat === "liabilities" ? null : "liabilities")}
          />
        </div>

        {expandedStat && (
          <div className="border-t border-line bg-surface-2 px-5 py-3 flex flex-col">
            {expandedStat === "liquidity" && (
              <>
                {liquidity.map((a) => (
                  <Row key={a.account_name} tight>
                    <span className="font-medium text-ink">{a.account_name}</span>
                    <Pill variant="neutral">{a.type}</Pill>
                    <span className="ml-auto rs-num text-ink">{formatINR(a.balance)}</span>
                  </Row>
                ))}
                <Row tight className="font-semibold">
                  <span>Total liquidity</span>
                  <span className="ml-auto rs-num">{formatINR(totals.liq)}</span>
                </Row>
              </>
            )}
            {expandedStat === "assets" && (
              <>
                {assets.map((a) => (
                  <Row key={a.id} tight>
                    <span className="font-medium text-ink">{a.asset_name}</span>
                    {a.category && <Pill variant="neutral">{a.category}</Pill>}
                    <span className="ml-auto rs-num text-ink">{formatINR(a.current_value)}</span>
                  </Row>
                ))}
                <Row tight className="font-semibold">
                  <span>Total assets</span>
                  <span className="ml-auto rs-num">{formatINR(totals.ast)}</span>
                </Row>
              </>
            )}
            {expandedStat === "receivables" && (
              <>
                {receivables.map((r) => (
                  <Row key={r.id} tight>
                    <span className="font-medium text-ink">{r.party}</span>
                    {r.party_type && <Pill variant="neutral">{r.party_type}</Pill>}
                    <span className="ml-auto rs-num text-rs-success">
                      {formatINR(r.remaining, { sign: true })}
                    </span>
                  </Row>
                ))}
                <Row tight className="font-semibold">
                  <span>Total receivables</span>
                  <span className="ml-auto rs-num text-rs-success">
                    {formatINR(totals.rec, { sign: true })}
                  </span>
                </Row>
              </>
            )}
            {expandedStat === "liabilities" && (
              <>
                {liabilities.map((l) => (
                  <Row key={l.id} tight>
                    <span className="font-medium text-ink">{l.party}</span>
                    {l.party_type && <Pill variant="neutral">{l.party_type}</Pill>}
                    <span className="ml-auto rs-num text-rs-danger">
                      {formatINR(-l.remaining)}
                    </span>
                  </Row>
                ))}
                <Row tight className="font-semibold">
                  <span>Total liabilities</span>
                  <span className="ml-auto rs-num text-rs-danger">
                    {formatINR(-totals.lib)}
                  </span>
                </Row>
              </>
            )}
          </div>
        )}
      </Card>

      {/* Three summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader
            title={`${formatMonthYear(monthKey).split(" ")[0]} budget`}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/v2/finance/current-budget")}
              >
                Open
              </Button>
            }
          />
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="rs-num-xl text-ink">{formatINR(monthStats.spent)}</span>
              <span className="rs-sm text-subtle">of {formatINR(budgetPlanned)}</span>
            </div>
            <ProgressBar
              value={monthStats.usedPct}
              pace={monthStats.elapsedPct}
              size="lg"
              variant={monthStats.paceTone === "err" ? "bad" : monthStats.paceTone === "ok" ? "ok" : "brand"}
            />
            <div>
              <Pill variant={monthStats.paceTone}>{monthStats.paceLabel}</Pill>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              {monthStats.topCats.map(([cat, amt]) => (
                <HBar
                  key={cat}
                  label={cat}
                  valueLabel={formatINR(amt)}
                  percent={monthStats.spent > 0 ? (amt / monthStats.spent) * 100 : 0}
                />
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recurring"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/v2/finance/subscriptions")}
              >
                Open
              </Button>
            }
          />
          <div className="flex flex-col gap-2.5">
            <span className="rs-cap">Monthly forecast</span>
            <span className="rs-num-lg text-ink">{formatINR(recurringForecast.monthly)}</span>
            <span className="rs-xs text-subtle">{subs.length} active</span>
            {recurringForecast.next && (
              <div className="pt-2 mt-1 border-t border-line flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="rs-sm font-semibold text-ink truncate">
                    {recurringForecast.next.name}
                  </div>
                  <div className="mt-0.5">
                    <Pill
                      variant={
                        recurringForecast.next.next_due_date < today ? "err" : "neutral"
                      }
                    >
                      {formatRelativeDay(recurringForecast.next.next_due_date, "due")}
                    </Pill>
                  </div>
                </div>
                <span className="rs-num text-ink shrink-0">
                  {formatINR(recurringForecast.next.amount)}
                </span>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Savings pool"
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/v2/finance/savings")}
              >
                Open
              </Button>
            }
          />
          <div className="flex flex-col gap-2.5">
            <span className="rs-num-xl text-ink">{formatINR(savingsPool)}</span>
            <span className="rs-xs text-subtle">
              {savingsAccounts.length} accounts tagged savings
            </span>
            <ProgressBar
              value={savingsPool > 0 ? (allocationsTotal / savingsPool) * 100 : 0}
              size="lg"
              variant={allocationsTotal > savingsPool ? "bad" : "ok"}
            />
            <div className="flex items-center justify-between rs-xs text-subtle">
              <span>Allocated {formatINR(allocationsTotal)}</span>
              <span>Unallocated {formatINR(savingsPool - allocationsTotal)}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Transactions card */}
      <Card>
        <CardHeader
          title="Transactions"
          action={
            <SegmentedControl
              value={txnFilter}
              onChange={(v) => {
                setTxnFilter(v);
                setLimit(25);
              }}
              options={[
                { value: "All", label: "All" },
                { value: "Expense", label: "Expense" },
                { value: "Income", label: "Income" },
                { value: "Transfer", label: "Transfer" },
              ]}
            />
          }
        />

        {filteredTxns.length === 0 ? (
          <p className="rs-sm text-subtle py-4">No transactions for this filter.</p>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden sm:block">
              <Table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Particular</th>
                    <th>Category</th>
                    <th>Account</th>
                    <th>Vendor</th>
                    <th>Place</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTxns.slice(0, limit).map((t) => {
                    const isFuel = fuelExpIds.has(String(t.id));
                    const isPet = petExpIds.has(String(t.id));
                    return (
                      <tr
                        key={t.id}
                        onClick={() => {
                          setEditingRow(t);
                          setDrawerType(t.type);
                          setDrawerOpen(true);
                        }}
                        className="cursor-pointer hover:bg-surface-2 transition-colors"
                      >
                        <td className="whitespace-nowrap">
                          <div className="rs-sm text-ink">{formatDate(t.date)}</div>
                          {t.time && (
                            <div className="rs-xs text-subtle">{formatTime12h(t.time)}</div>
                          )}
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-ink">
                              {t.particular || t.category || "—"}
                            </span>
                            {isFuel && <Pill variant="acc">Fuel log</Pill>}
                            {isPet && <Pill variant="joker">Pet log</Pill>}
                          </div>
                        </td>
                        <td className="text-ink-2">
                          {t.category}
                          {t.subcategory ? ` › ${t.subcategory}` : ""}
                        </td>
                        <td className="text-ink-2">{t.account}</td>
                        <td className="text-subtle">{t.vendor || "—"}</td>
                        <td className="text-subtle">{t.place || "—"}</td>
                        <td
                          className={`text-right rs-num whitespace-nowrap ${
                            t.type === "Income" ? "text-rs-success" : "text-ink"
                          }`}
                        >
                          {t.type === "Transfer" && (
                            <ArrowLeftRight
                              className="inline w-3.5 h-3.5 mr-1 text-subtle"
                              strokeWidth={1.75}
                            />
                          )}
                          {t.type === "Expense"
                            ? formatINR(-t.amount)
                            : t.type === "Income"
                            ? formatINR(t.amount, { sign: true })
                            : formatINR(t.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>

            {/* Mobile grouped list */}
            <div className="flex sm:hidden flex-col gap-3">
              {groupedMobileTxns.map((g) => (
                <div key={g.label} className="flex flex-col">
                  <div className="rs-cap py-1.5">{g.label}</div>
                  {g.rows.map((t) => (
                    <RowButton
                      key={t.id}
                      tight
                      singleLineMobile
                      onClick={() => {
                        setEditingRow(t);
                        setDrawerType(t.type);
                        setDrawerOpen(true);
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-ink truncate">
                          {t.particular || t.category || "Transaction"}
                        </div>
                        <div className="rs-xs text-subtle truncate">
                          {t.category}
                          {t.subcategory ? ` › ${t.subcategory}` : ""} · {t.account}
                        </div>
                      </div>
                      <span
                        className={`rs-num shrink-0 ${
                          t.type === "Income" ? "text-rs-success" : "text-ink"
                        }`}
                      >
                        {t.type === "Expense"
                          ? formatINR(-t.amount)
                          : t.type === "Income"
                          ? formatINR(t.amount, { sign: true })
                          : formatINR(t.amount)}
                      </span>
                    </RowButton>
                  ))}
                </div>
              ))}
            </div>

            {filteredTxns.length > limit && (
              <div className="pt-3 flex justify-center">
                <Button variant="secondary" size="sm" onClick={() => setLimit((l) => l + 25)}>
                  Show more
                </Button>
              </div>
            )}
          </>
        )}
      </Card>

      <TransactionDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
          setEditingRow(null);
        }}
        initialType={drawerType}
        editingRow={editingRow}
        onSaved={load}
      />
    </V2Page>
  );
}
