"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, HandCoins, Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  KpiTile,
  MoneyInput,
  Pill,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { CapitalTabsLayout } from "@/components/v2/rs/CapitalTabsLayout";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";

interface ReceivableRow {
  id: string;
  party: string;
  party_type: string | null;
  total_amount: number;
  remaining: number;
  interest_received: number;
  notes: string | null;
  updated_at: string | null;
}

interface ReceivableHistoryRow {
  id: string;
  date: string;
  amount: number;
  type: "Pay" | "Receive";
  account: "Principal" | "Interest";
  party: string;
  party_type: string | null;
  notes: string | null;
}

export default function V2CapitalReceivablesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [rows, setRows] = useState<ReceivableRow[]>([]);
  const [history, setHistory] = useState<ReceivableHistoryRow[]>([]);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [counts, setCounts] = useState<{ assets?: number; liabilities?: number }>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [party, setParty] = useState("");
  const [partyType, setPartyType] = useState("Person");
  const [txnType, setTxnType] = useState<"Pay" | "Receive">("Pay");
  const [bucket, setBucket] = useState<"Principal" | "Interest">("Principal");
  const [amount, setAmount] = useState<number | "">("");
  const [date, setDate] = useState(todayISO());
  const [account, setAccount] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [
        { data: recData, error: rErr },
        { data: histData, error: hErr },
        { data: accData, error: aErr },
        { count: assetCount },
        { count: liabCount },
      ] = await Promise.all([
        supabase.from("receivables").select("*").order("remaining", { ascending: false }),
        supabase
          .from("history_receivables")
          .select("*")
          .order("date", { ascending: false })
          .limit(30),
        supabase.from("liquidity").select("account_name").order("account_name"),
        supabase.from("assets").select("id", { count: "exact", head: true }).gt("current_value", 0),
        supabase.from("liabilities").select("id", { count: "exact", head: true }),
      ]);
      if (rErr) throw rErr;
      if (hErr) throw hErr;
      if (aErr) throw aErr;

      setRows(
        (recData || []).map((r: any) => ({
          ...r,
          total_amount: Number(r.total_amount) || 0,
          remaining: Number(r.remaining) || 0,
          interest_received: Number(r.interest_received) || 0,
        }))
      );
      setHistory(
        (histData || []).map((h: any) => ({
          ...h,
          amount: Number(h.amount) || 0,
        }))
      );
      const accNames = (accData || []).map((x: any) => x.account_name);
      setAccounts(accNames);
      if (accNames.length > 0 && !account) setAccount(accNames[0]);
      setCounts({
        assets: assetCount ?? undefined,
        liabilities: liabCount ?? undefined,
      });
    } catch {
      setError(true);
      v2Toast.error("Could not load receivables");
    } finally {
      setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const summary = useMemo(() => {
    const remaining = rows.reduce((s, r) => s + r.remaining, 0);
    const lent = rows.reduce((s, r) => s + r.total_amount, 0);
    const interest = rows.reduce((s, r) => s + r.interest_received, 0);
    const activeCount = rows.filter((r) => r.remaining > 0).length;
    return { remaining, lent, interest, activeCount };
  }, [rows]);

  const openModal = (prefill?: {
    party?: string;
    partyType?: string;
    type?: "Pay" | "Receive";
  }) => {
    setParty(prefill?.party || "");
    setPartyType(prefill?.partyType || "Person");
    setTxnType(prefill?.type || (prefill?.party ? "Receive" : "Pay"));
    setBucket("Principal");
    setAmount("");
    setDate(todayISO());
    setNotes("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanParty = party.trim();
    if (!cleanParty) {
      v2Toast.error("Party name is required");
      return;
    }
    if (typeof amount !== "number" || amount <= 0) {
      v2Toast.error("Enter a positive amount");
      return;
    }
    if (!account) {
      v2Toast.error("Select a liquidity account");
      return;
    }

    setSubmitting(true);
    try {
      const existing = rows.find(
        (r) => r.party.toLowerCase() === cleanParty.toLowerCase()
      );
      let newTotal = existing ? existing.total_amount : 0;
      let newRemaining = existing ? existing.remaining : 0;
      let newInterest = existing ? existing.interest_received : 0;

      if (txnType === "Pay" && bucket === "Principal") {
        newTotal += amount;
        newRemaining += amount;
      } else if (txnType === "Receive" && bucket === "Principal") {
        newRemaining = Math.max(0, newRemaining - amount);
      } else if (txnType === "Receive" && bucket === "Interest") {
        newInterest += amount;
      }

      if (existing) {
        const { error: upErr } = await supabase
          .from("receivables")
          .update({
            total_amount: newTotal,
            remaining: newRemaining,
            interest_received: newInterest,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
        if (upErr) throw upErr;
      } else {
        const { error: inErr } = await supabase.from("receivables").insert([
          {
            party: cleanParty,
            party_type: partyType,
            total_amount: newTotal,
            remaining: newRemaining,
            interest_received: newInterest,
            notes: notes.trim() || null,
          },
        ]);
        if (inErr) throw inErr;
      }

      const { error: histErr } = await supabase.from("history_receivables").insert({
        date,
        amount,
        type: txnType,
        account: bucket,
        party: cleanParty,
        party_type: partyType,
        notes: notes.trim() || null,
      });
      if (histErr) throw histErr;

      const { data: acc } = await supabase
        .from("liquidity")
        .select("balance")
        .eq("account_name", account)
        .single();
      if (acc) {
        const delta = txnType === "Receive" ? amount : -amount;
        await supabase
          .from("liquidity")
          .update({ balance: (Number(acc.balance) || 0) + delta })
          .eq("account_name", account);
      }

      try {
        await supabase.from("activity_logs").insert({
          activity_name:
            txnType === "Pay"
              ? `Lent to ${cleanParty}`
              : `Collected receivable from ${cleanParty}`,
          category: "Finance",
          date,
          time: new Date().toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          notes: `${txnType} ${bucket} · ${formatINR(amount)}`,
        });
      } catch {
        // best-effort
      }

      v2Toast.success("Receivable updated");
      setModalOpen(false);
      await fetchData();
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save receivable transaction");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <V2Page
      title="Capital"
      breadcrumb="Money"
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={() => openModal({ type: "Pay" })}
        >
          <Plus className="w-3.5 h-3.5" />
          Log receivable
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        <CapitalTabsLayout
          counts={{
            assets: counts.assets,
            liabilities: counts.liabilities,
            receivables: rows.length,
          }}
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Owed to you"
            value={formatINR(summary.remaining)}
            valueTone={summary.remaining > 0 ? "success" : "default"}
          />
          <KpiTile label="Total lent" value={formatINR(summary.lent)} />
          <KpiTile label="Interest earned" value={formatINR(summary.interest)} />
          <KpiTile label="Active debtors" value={summary.activeCount} />
        </div>

        {rows.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <HandCoins className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No receivables recorded</p>
            <p className="text-[13px] text-subtle mt-1">
              Track money lent out or reimbursements owed to you.
            </p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Receivables by party" overline={`${rows.length} parties`} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[12px] font-semibold text-subtle uppercase tracking-[0.04em]">
                    <th className="py-2.5 pl-4 sm:pl-5 pr-2">Party</th>
                    <th className="py-2.5 px-2 text-right">Total lent</th>
                    <th className="py-2.5 px-2 text-right">Interest</th>
                    <th className="py-2.5 px-2 text-right">Owed</th>
                    <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-line-soft hover:bg-surface-2 transition-colors text-[13px]"
                    >
                      <td className="py-3 pl-4 sm:pl-5 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink">{r.party}</span>
                          {r.party_type && <Pill variant="neutral">{r.party_type}</Pill>}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums text-subtle">
                        {formatINR(r.total_amount)}
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums text-subtle">
                        {formatINR(r.interest_received)}
                      </td>
                      <td className="py-3 px-2 text-right tabular-nums font-semibold text-rs-success">
                        {r.remaining <= 0 ? (
                          <Pill variant="ok">Settled</Pill>
                        ) : (
                          formatINR(r.remaining)
                        )}
                      </td>
                      <td className="py-3 pl-2 pr-4 sm:pr-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              openModal({
                                party: r.party,
                                partyType: r.party_type || "Person",
                                type: "Receive",
                              })
                            }
                          >
                            Collect
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              openModal({
                                party: r.party,
                                partyType: r.party_type || "Person",
                                type: "Pay",
                              })
                            }
                          >
                            Lend more
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {history.length > 0 && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Recent receivable ledger" overline="Last 30 entries" />
            </div>
            <div className="divide-y divide-line-soft">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {h.type === "Receive" ? (
                      <ArrowDownLeft className="w-4 h-4 text-rs-success shrink-0" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4 text-rs-danger shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-ink truncate">
                        {h.party} · {h.type} {h.account}
                      </div>
                      <div className="text-[11px] text-subtle">
                        {formatDate(h.date, { includeYear: true })}
                        {h.notes ? ` · ${h.notes}` : ""}
                      </div>
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums text-ink shrink-0">
                    {formatINR(h.amount)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log receivable entry"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <SegmentedControl
            full
            value={txnType}
            onChange={(v) => setTxnType(v)}
            options={[
              { value: "Receive", label: "Collect payment" },
              { value: "Pay", label: "Lend money" },
            ]}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Party" required>
              <Input
                value={party}
                onChange={(e) => setParty(e.target.value)}
                placeholder="Borrower name"
                required
              />
            </Field>
            <Field label="Party type">
              <Select value={partyType} onChange={(e) => setPartyType(e.target.value)}>
                <option value="Person">Person</option>
                <option value="Client">Client</option>
                <option value="Employer">Employer</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Bucket">
              <Select
                value={bucket}
                onChange={(e) => setBucket(e.target.value as "Principal" | "Interest")}
              >
                <option value="Principal">Principal</option>
                <option value="Interest">Interest</option>
              </Select>
            </Field>
            <Field label="Amount" required>
              <MoneyInput value={amount} onValueChange={setAmount} placeholder="0" />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Date" required>
              <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Liquidity account" required>
              <Select value={account} onChange={(e) => setAccount(e.target.value)}>
                {accounts.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <Field label="Notes">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Optional note"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save entry"}
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}
