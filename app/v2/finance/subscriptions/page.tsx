"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { addDays, addMonths, addYears, format } from "date-fns";
import { Ellipsis, Plus, Repeat } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Banner,
  BulkBar,
  Button,
  Card,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  KpiTile,
  MoneyInput,
  Pill,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Table,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatDate, formatINR, formatRelativeDay, todayISO } from "@/lib/v2/format";

type SubFreq = "weekly" | "bi-weekly" | "monthly" | "bi-monthly" | "quarterly" | "yearly";
type SubType = "Subscription" | "Loan" | "Payment";

interface SubscriptionRow {
  id: string;
  name: string;
  type: SubType;
  amount: number;
  frequency: SubFreq;
  next_due_date: string;
  account: string;
  category: string;
  subcategory: string | null;
  vendor: string | null;
  notes: string | null;
  status: "active" | "paused";
}

function calcNextDate(currentDateStr: string, frequency: SubFreq): string {
  const cur = new Date(`${currentDateStr}T00:00:00`);
  let next = cur;
  if (frequency === "weekly") next = addDays(cur, 7);
  else if (frequency === "bi-weekly") next = addDays(cur, 14);
  else if (frequency === "monthly") next = addMonths(cur, 1);
  else if (frequency === "bi-monthly") next = addMonths(cur, 2);
  else if (frequency === "quarterly") next = addMonths(cur, 3);
  else if (frequency === "yearly") next = addYears(cur, 1);
  return format(next, "yyyy-MM-dd");
}

export default function V2SubscriptionsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [subs, setSubs] = useState<SubscriptionRow[]>([]);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SubscriptionRow | null>(null);

  // Form state (used both in side card and edit drawer)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<SubscriptionRow | null>(null);
  const [subType, setSubType] = useState<SubType>("Subscription");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [frequency, setFrequency] = useState<SubFreq>("monthly");
  const [nextDue, setNextDue] = useState(todayISO());
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState("Subscriptions");
  const [subcategory, setSubcategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [notes, setNotes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [subRes, accRes] = await Promise.all([
        supabase.from("subscriptions").select("*").order("next_due_date"),
        supabase.from("liquidity").select("account_name").order("account_name"),
      ]);
      if (subRes.error) throw subRes.error;
      const list: SubscriptionRow[] = (subRes.data || []).map((s) => ({
        ...s,
        amount: parseFloat(String(s.amount)) || 0,
        status: s.status === "paused" ? "paused" : "active",
        type: (s.type as SubType) || "Subscription",
      }));
      // Active first, then by next_due_date
      list.sort((a, b) => {
        if (a.status !== b.status) return a.status === "active" ? -1 : 1;
        return a.next_due_date.localeCompare(b.next_due_date);
      });
      setSubs(list);
      const accNames = (accRes.data || []).map((a) => a.account_name);
      setAccounts(accNames);
      if (!account && accNames.length > 0) setAccount(accNames[0]);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [account]);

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

  const activeSubs = useMemo(() => subs.filter((s) => s.status === "active"), [subs]);

  const monthlyForecast = useMemo(() => {
    return Math.round(
      activeSubs.reduce((sum, s) => {
        if (s.frequency === "weekly") return sum + s.amount * 4.33;
        if (s.frequency === "bi-weekly") return sum + s.amount * 2.16;
        if (s.frequency === "bi-monthly") return sum + s.amount / 2;
        if (s.frequency === "quarterly") return sum + s.amount / 3;
        if (s.frequency === "yearly") return sum + s.amount / 12;
        return sum + s.amount;
      }, 0)
    );
  }, [activeSubs]);

  const today = todayISO();
  const nextUp = activeSubs[0] || null;

  function resetForm() {
    setEditingSub(null);
    setSubType("Subscription");
    setName("");
    setAmount("");
    setFrequency("monthly");
    setNextDue(todayISO());
    setAccount(accounts[0] || "");
    setCategory("Subscriptions");
    setSubcategory("");
    setVendor("");
    setNotes("");
  }

  function openCreate() {
    resetForm();
    setDrawerOpen(true);
  }

  function openEdit(sub: SubscriptionRow) {
    setEditingSub(sub);
    setSubType(sub.type);
    setName(sub.name);
    setAmount(sub.amount);
    setFrequency(sub.frequency);
    setNextDue(sub.next_due_date);
    setAccount(sub.account);
    setCategory(sub.category || "Subscriptions");
    setSubcategory(sub.subcategory || "");
    setVendor(sub.vendor || "");
    setNotes(sub.notes || "");
    setMenuOpenId(null);
    setDrawerOpen(true);
  }

  async function saveSubscription(e: React.FormEvent) {
    e.preventDefault();
    const numAmt = typeof amount === "number" ? amount : Number(amount);
    if (!name.trim() || !numAmt || numAmt <= 0 || !nextDue || !account) {
      v2Toast.error("Fill in name, amount, due date, and account.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        type: subType,
        amount: numAmt,
        frequency,
        next_due_date: nextDue,
        account,
        category: category.trim() || "Subscriptions",
        subcategory: subcategory.trim() || null,
        vendor: vendor.trim() || null,
        notes: notes.trim() || null,
      };
      if (editingSub) {
        const { error: err } = await supabase
          .from("subscriptions")
          .update(payload)
          .eq("id", editingSub.id);
        if (err) throw err;
        v2Toast.success("Recurring payment updated");
      } else {
        const { error: err } = await supabase
          .from("subscriptions")
          .insert([{ ...payload, status: "active" }]);
        if (err) throw err;
        v2Toast.success("Recurring payment created");
      }
      resetForm();
      setDrawerOpen(false);
      await load();
      window.dispatchEvent(new CustomEvent("v2-data-changed"));
    } catch {
      v2Toast.error("Couldn’t save. Nothing was changed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function processSinglePayment(sub: SubscriptionRow) {
    const dateStr = format(new Date(), "yyyy-MM-dd");
    const timeStr = format(new Date(), "HH:mm");
    const nextDueAfter = calcNextDate(sub.next_due_date, sub.frequency);
    const prevDue = sub.next_due_date;

    let insertedExpId: string | null = null;
    let insertedLogId: string | null = null;
    let prevBal: number | null = null;

    try {
      const { data: expRow, error: expErr } = await supabase
        .from("history_expenses")
        .insert([
          {
            date: dateStr,
            time: timeStr,
            amount: sub.amount,
            type: "Expense",
            account: sub.account,
            category: sub.category || "Subscriptions",
            subcategory: sub.subcategory || "",
            particular: `${sub.type} Renewal: ${sub.name}`,
            vendor: sub.vendor || sub.name,
            place: "",
            tags: [sub.type.toLowerCase(), "recurring"],
            notes: sub.notes
              ? `${sub.type} renewal payment. | ${sub.notes}`
              : `${sub.type} renewal payment.`,
          },
        ])
        .select("id")
        .single();
      if (expErr || !expRow) throw expErr || new Error("Expense insert failed");
      insertedExpId = expRow.id;

      const { data: logRow, error: logErr } = await supabase
        .from("activity_logs")
        .insert([
          {
            activity: `Paid ${sub.type.toLowerCase()} for ${sub.name} (Amount: ₹${sub.amount})`,
            date: dateStr,
            time: timeStr,
            occasion: "Recurring Bill Payment",
            notes: `Logged from Recurring. Paid via ${sub.account}.`,
            created_at: new Date().toISOString(),
          },
        ])
        .select("id")
        .single();
      if (logErr || !logRow) throw logErr || new Error("Timeline insert failed");
      insertedLogId = logRow.id;

      const { data: acc, error: accErr } = await supabase
        .from("liquidity")
        .select("balance")
        .eq("account_name", sub.account)
        .single();
      if (accErr || !acc) throw accErr || new Error("Account not found");
      prevBal = parseFloat(String(acc.balance)) || 0;

      const { error: balErr } = await supabase
        .from("liquidity")
        .update({ balance: Number((prevBal - sub.amount).toFixed(2)) })
        .eq("account_name", sub.account);
      if (balErr) throw balErr;

      const { error: subErr } = await supabase
        .from("subscriptions")
        .update({ next_due_date: nextDueAfter })
        .eq("id", sub.id);
      if (subErr) throw subErr;

      return {
        nextDueAfter,
        undo: async () => {
          if (insertedExpId) await supabase.from("history_expenses").delete().eq("id", insertedExpId);
          if (insertedLogId) await supabase.from("activity_logs").delete().eq("id", insertedLogId);
          const { data: cur } = await supabase
            .from("liquidity")
            .select("balance")
            .eq("account_name", sub.account)
            .single();
          if (cur) {
            await supabase
              .from("liquidity")
              .update({ balance: (parseFloat(String(cur.balance)) || 0) + sub.amount })
              .eq("account_name", sub.account);
          }
          await supabase
            .from("subscriptions")
            .update({ next_due_date: prevDue })
            .eq("id", sub.id);
        },
      };
    } catch (err) {
      if (insertedExpId) await supabase.from("history_expenses").delete().eq("id", insertedExpId);
      if (insertedLogId) await supabase.from("activity_logs").delete().eq("id", insertedLogId);
      if (prevBal !== null) {
        await supabase
          .from("liquidity")
          .update({ balance: prevBal })
          .eq("account_name", sub.account);
      }
      throw err;
    }
  }

  async function handleLogSingle(sub: SubscriptionRow) {
    setSubmitting(true);
    try {
      const { nextDueAfter, undo } = await processSinglePayment(sub);
      await load();
      window.dispatchEvent(new CustomEvent("v2-data-changed"));
      v2Toast.success(
        `Logged · ${sub.name} ${formatINR(sub.amount)} · next due ${formatDate(nextDueAfter)}`,
        async () => {
          await undo();
          await load();
          window.dispatchEvent(new CustomEvent("v2-data-changed"));
          v2Toast.info("Payment reverted");
        }
      );
    } catch {
      v2Toast.error("Couldn’t log payment. Nothing was changed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBulkLog() {
    if (selectedIds.length === 0) return;
    setSubmitting(true);
    const undos: Array<() => Promise<void>> = [];
    let totalAmt = 0;
    let count = 0;
    try {
      for (const id of selectedIds) {
        const sub = subs.find((s) => s.id === id);
        if (!sub) continue;
        const { undo } = await processSinglePayment(sub);
        undos.push(undo);
        totalAmt += sub.amount;
        count += 1;
      }
      setSelectedIds([]);
      await load();
      window.dispatchEvent(new CustomEvent("v2-data-changed"));
      v2Toast.success(
        `Logged ${count} payments · ${formatINR(totalAmt)}`,
        async () => {
          for (const u of undos.reverse()) await u();
          await load();
          window.dispatchEvent(new CustomEvent("v2-data-changed"));
          v2Toast.info("Bulk payments reverted");
        }
      );
    } catch {
      for (const u of undos.reverse()) await u();
      v2Toast.error("Couldn’t log all payments. Nothing was changed.");
    } finally {
      setSubmitting(false);
    }
  }

  async function togglePause(sub: SubscriptionRow) {
    const nextStatus = sub.status === "active" ? "paused" : "active";
    setMenuOpenId(null);
    const { error: err } = await supabase
      .from("subscriptions")
      .update({ status: nextStatus })
      .eq("id", sub.id);
    if (err) {
      v2Toast.error("Couldn’t update status.");
      return;
    }
    await load();
    v2Toast.success(nextStatus === "paused" ? "Paused" : "Resumed");
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const { error: err } = await supabase
      .from("subscriptions")
      .delete()
      .eq("id", deleteTarget.id);
    setDeleteTarget(null);
    if (err) {
      v2Toast.error("Couldn’t delete.");
      return;
    }
    await load();
    v2Toast.success("Deleted");
  }

  const bulkTotal = useMemo(
    () =>
      subs
        .filter((s) => selectedIds.includes(s.id))
        .reduce((sum, s) => sum + s.amount, 0),
    [subs, selectedIds]
  );

  const formFields = (
    <form onSubmit={saveSubscription} className="flex flex-col gap-3">
      <SegmentedControl
        full
        value={subType}
        onChange={setSubType}
        options={[
          { value: "Subscription", label: "Subscription" },
          { value: "Loan", label: "Loan" },
          { value: "Payment", label: "Payment" },
        ]}
      />
      <Field label="Name" required>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Netflix, Home loan…" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount" required>
          <MoneyInput value={amount} onValueChange={setAmount} />
        </Field>
        <Field label="Frequency" required>
          <Select value={frequency} onChange={(e) => setFrequency(e.target.value as SubFreq)}>
            <option value="weekly">Weekly</option>
            <option value="bi-weekly">Bi-weekly</option>
            <option value="monthly">Monthly</option>
            <option value="bi-monthly">Bi-monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Next due" required>
          <DateInput value={nextDue} onChange={(e) => setNextDue(e.target.value)} />
        </Field>
        <Field label="Pay from" required>
          <Select value={account} onChange={(e) => setAccount(e.target.value)}>
            <option value="">Choose account…</option>
            {accounts.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category">
          <Input value={category} onChange={(e) => setCategory(e.target.value)} />
        </Field>
        <Field label="Subcategory">
          <Input value={subcategory} onChange={(e) => setSubcategory(e.target.value)} />
        </Field>
      </div>
      <Field label="Vendor">
        <Input value={vendor} onChange={(e) => setVendor(e.target.value)} />
      </Field>
      <Field label="Notes">
        <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[60px]" />
      </Field>
      <Button type="submit" variant="primary" block loading={submitting}>
        {editingSub ? "Save changes" : "Create"}
      </Button>
    </form>
  );

  return (
    <V2Page
      title="Recurring payments"
      viewState={loading ? "loading" : error ? "error" : subs.length === 0 ? "empty" : "normal"}
      onRetry={load}
      emptyIcon={<Repeat className="w-6 h-6" strokeWidth={1.75} />}
      emptyTitle="No recurring payments"
      emptyBody="Add subscriptions, EMIs and bills to forecast your month and log them in one tap."
      emptyActionLabel="New recurring"
      onEmptyAction={openCreate}
      actions={
        <Button variant="primary" size="sm" onClick={openCreate}>
          <Plus className="w-4 h-4" strokeWidth={2} />
          New recurring
        </Button>
      }
    >
      {/* KPI tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiTile
          label="Monthly forecast"
          value={formatINR(monthlyForecast)}
          className="col-span-2 sm:col-span-1"
        />
        <KpiTile label="Active" value={activeSubs.length} />
        <KpiTile
          label="Next up"
          value={nextUp ? nextUp.name : "—"}
          sub={
            nextUp ? (
              <span className="inline-flex items-center gap-1.5 mt-0.5">
                <span>{formatDate(nextUp.next_due_date)}</span>
                {nextUp.next_due_date < today && (
                  <Pill variant="err">{formatRelativeDay(nextUp.next_due_date, "due")}</Pill>
                )}
              </span>
            ) : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="lg:col-span-2 flex flex-col gap-3">
          {selectedIds.length > 0 && (
            <BulkBar
              count={selectedIds.length}
              summary={formatINR(bulkTotal)}
              actions={
                <>
                  <Button size="sm" variant="ghost" className="!text-on-brand" onClick={() => setSelectedIds([])}>
                    Clear
                  </Button>
                  <Button size="sm" variant="secondary" loading={submitting} onClick={handleBulkLog}>
                    Log payments
                  </Button>
                </>
              }
            />
          )}

          <Table>
            <thead>
              <tr>
                <th className="w-10">Pick</th>
                <th>Name</th>
                <th>Frequency</th>
                <th>Next due</th>
                <th>Account</th>
                <th>Category</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((s) => {
                const isOverdue = s.status === "active" && s.next_due_date < today;
                const isPaused = s.status === "paused";
                return (
                  <tr key={s.id} className={isPaused ? "text-subtle" : ""}>
                    <td>
                      <Checkbox
                        disabled={isPaused}
                        checked={selectedIds.includes(s.id)}
                        onCheckedChange={(chk) =>
                          setSelectedIds((prev) =>
                            chk ? [...prev, s.id] : prev.filter((x) => x !== s.id)
                          )
                        }
                      />
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{s.name}</span>
                        <Pill variant="neutral">{s.type}</Pill>
                        {isPaused && <Pill variant="warn">Paused</Pill>}
                      </div>
                    </td>
                    <td className="capitalize">{s.frequency}</td>
                    <td>
                      {isOverdue ? (
                        <Pill variant="err">
                          {formatDate(s.next_due_date)} · {formatRelativeDay(s.next_due_date, "due")}
                        </Pill>
                      ) : (
                        formatDate(s.next_due_date)
                      )}
                    </td>
                    <td>{s.account}</td>
                    <td>{s.category}</td>
                    <td className="text-right rs-num">{formatINR(s.amount)}</td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1 relative">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isPaused || submitting}
                          onClick={() => handleLogSingle(s)}
                        >
                          Log payment
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          icon
                          aria-label={`More actions for ${s.name}`}
                          onClick={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                        >
                          <Ellipsis className="w-4 h-4" />
                        </Button>
                        {menuOpenId === s.id && (
                          <div className="absolute right-0 top-9 z-40 w-40 bg-surface rounded-[var(--rs-r-lg)] shadow-overlay border border-line p-1 flex flex-col">
                            <button
                              type="button"
                              onClick={() => openEdit(s)}
                              className="px-3 py-1.5 text-left rs-sm text-ink hover:bg-surface-2 rounded-[var(--rs-r-sm)] border-0 bg-transparent cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePause(s)}
                              className="px-3 py-1.5 text-left rs-sm text-ink hover:bg-surface-2 rounded-[var(--rs-r-sm)] border-0 bg-transparent cursor-pointer"
                            >
                              {isPaused ? "Resume" : "Pause"}
                            </button>
                            {isPaused && (
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuOpenId(null);
                                  setDeleteTarget(s);
                                }}
                                className="px-3 py-1.5 text-left rs-sm text-rs-danger hover:bg-danger-soft rounded-[var(--rs-r-sm)] border-0 bg-transparent cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>

        {/* Side column: New recurring + Explainer */}
        <div className="flex flex-col gap-4">
          <Card className="hidden lg:block">
            <CardHeader title="New recurring" />
            {formFields}
          </Card>

          <Card flat className="flex flex-col gap-2.5">
            <h3 className="rs-h3 text-ink">What logging a payment does</h3>
            <ol className="m-0 pl-4 flex flex-col gap-1 rs-sm text-ink-2">
              <li>Creates an Expense transaction</li>
              <li>Logs a Recurring Bill Payment entry on your timeline</li>
              <li>Deducts the amount from the source account</li>
              <li>Advances the next due date by the configured frequency</li>
            </ol>
            <Banner variant="info">
              If any step fails, everything is rolled back and nothing changes.
            </Banner>
          </Card>
        </div>
      </div>

      <ResponsiveModal
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        variant="drawer"
        tall
        title={editingSub ? "Edit recurring" : "New recurring"}
      >
        {formFields}
      </ResponsiveModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        destructive
        title={`Delete “${deleteTarget?.name}”?`}
        body="This removes the paused recurring schedule. Past transactions stay intact."
        confirmLabel="Delete"
      />
    </V2Page>
  );
}
