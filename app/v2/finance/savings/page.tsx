"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { differenceInDays, differenceInMonths, parseISO } from "date-fns";
import { CheckCircle2, PauseCircle, PiggyBank, Plus, Trash2, Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  KpiTile,
  MoneyInput,
  Pill,
  ProgressBar,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Textarea,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";

type GoalStatus = "active" | "completed" | "paused";

interface SavingsGoal {
  id: string;
  created_at: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  category: string;
  status: GoalStatus;
  notes: string | null;
}

interface SavingsAccount {
  account_name: string;
  type: string;
  balance: number;
  tags: string[] | null;
}

interface SavingsAllocation {
  id: string;
  goal_id: string;
  account_name: string;
  allocated_amount: number;
}

const GOAL_CATEGORIES = [
  "Emergency Fund",
  "Vehicle",
  "Home / Property",
  "Travel",
  "Education",
  "Gadgets",
  "Investments",
  "Wedding / Events",
  "Other",
];

function computePaceText(goal: SavingsGoal, allocated: number): string {
  const remaining = goal.target_amount - allocated;
  if (remaining <= 0) return "Target reached";
  if (!goal.target_date) return "No target date";
  const target = parseISO(goal.target_date);
  const now = new Date();
  const days = differenceInDays(target, now);
  if (days <= 0) return "Target date passed";
  const months = Math.max(1, differenceInMonths(target, now));
  return `${formatINR(Math.ceil(remaining / months))}/mo needed · ${days}d left`;
}

export default function V2SavingsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [accounts, setAccounts] = useState<SavingsAccount[]>([]);
  const [allocations, setAllocations] = useState<SavingsAllocation[]>([]);
  const [statusFilter, setStatusFilter] = useState<GoalStatus>("active");

  // Create / Edit Goal modal
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState<number | "">("");
  const [goalDate, setGoalDate] = useState("");
  const [goalCategory, setGoalCategory] = useState(GOAL_CATEGORIES[0]);
  const [goalNotes, setGoalNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Allocation modal
  const [allocGoal, setAllocGoal] = useState<SavingsGoal | null>(null);
  const [allocInputs, setAllocInputs] = useState<Record<string, number | "">>({});

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: goalData, error: gErr }, { data: accData, error: aErr }, { data: alData, error: alErr }] =
        await Promise.all([
          supabase.from("savings_goals").select("*").order("created_at", { ascending: false }),
          supabase.from("liquidity").select("account_name, type, balance, tags"),
          supabase.from("savings_allocations").select("*"),
        ]);
      if (gErr) throw gErr;
      if (aErr) throw aErr;
      if (alErr) throw alErr;

      setGoals(
        (goalData || []).map((g: any) => ({
          ...g,
          target_amount: Number(g.target_amount) || 0,
        }))
      );
      setAccounts(
        (accData || [])
          .filter((a: any) =>
            Array.isArray(a.tags)
              ? a.tags.some((t: string) => t.toLowerCase().includes("savings"))
              : false
          )
          .map((a: any) => ({
            ...a,
            balance: Number(a.balance) || 0,
          }))
      );
      setAllocations(
        (alData || []).map((al: any) => ({
          ...al,
          allocated_amount: Number(al.allocated_amount) || 0,
        }))
      );
    } catch {
      setError(true);
      v2Toast.error("Could not load savings goals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const poolSummary = useMemo(() => {
    const totalPool = accounts.reduce((s, a) => s + a.balance, 0);
    const totalAllocated = allocations.reduce((s, a) => s + a.allocated_amount, 0);
    return {
      totalPool,
      totalAllocated,
      unallocated: totalPool - totalAllocated,
    };
  }, [accounts, allocations]);

  const allocByGoal = useMemo(() => {
    const map: Record<string, number> = {};
    allocations.forEach((a) => {
      map[a.goal_id] = (map[a.goal_id] || 0) + a.allocated_amount;
    });
    return map;
  }, [allocations]);

  const allocByAccount = useMemo(() => {
    const map: Record<string, number> = {};
    allocations.forEach((a) => {
      map[a.account_name] = (map[a.account_name] || 0) + a.allocated_amount;
    });
    return map;
  }, [allocations]);

  const counts = useMemo(
    () => ({
      active: goals.filter((g) => g.status === "active").length,
      completed: goals.filter((g) => g.status === "completed").length,
      paused: goals.filter((g) => g.status === "paused").length,
    }),
    [goals]
  );

  const visibleGoals = useMemo(
    () => goals.filter((g) => g.status === statusFilter),
    [goals, statusFilter]
  );

  const openCreateModal = () => {
    setEditingGoal(null);
    setGoalName("");
    setGoalTarget("");
    setGoalDate("");
    setGoalCategory(GOAL_CATEGORIES[0]);
    setGoalNotes("");
    setGoalModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(goal.target_amount);
    setGoalDate(goal.target_date || "");
    setGoalCategory(goal.category || GOAL_CATEGORIES[0]);
    setGoalNotes(goal.notes || "");
    setGoalModalOpen(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim() || typeof goalTarget !== "number" || goalTarget <= 0) {
      v2Toast.error("Enter a goal name and positive target amount");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        name: goalName.trim(),
        target_amount: goalTarget,
        target_date: goalDate || null,
        category: goalCategory,
        notes: goalNotes.trim() || null,
      };
      if (editingGoal) {
        const { error: upErr } = await supabase
          .from("savings_goals")
          .update(payload)
          .eq("id", editingGoal.id);
        if (upErr) throw upErr;
        v2Toast.success("Goal updated");
      } else {
        const { error: inErr } = await supabase
          .from("savings_goals")
          .insert([{ ...payload, status: "active" }]);
        if (inErr) throw inErr;
        v2Toast.success("Goal created");
      }
      setGoalModalOpen(false);
      await fetchData();
    } catch {
      v2Toast.error("Could not save goal");
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (goal: SavingsGoal, status: GoalStatus) => {
    try {
      const { error: err } = await supabase
        .from("savings_goals")
        .update({ status })
        .eq("id", goal.id);
      if (err) throw err;
      v2Toast.success(`Marked "${goal.name}" as ${status}`);
      await fetchData();
    } catch {
      v2Toast.error("Could not update status");
    }
  };

  const handleDeleteGoal = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const { error: err } = await supabase
        .from("savings_goals")
        .delete()
        .eq("id", deleteTarget.id);
      if (err) throw err;
      v2Toast.success("Goal deleted");
      setDeleteTarget(null);
      await fetchData();
    } catch {
      v2Toast.error("Could not delete goal");
    } finally {
      setSubmitting(false);
    }
  };

  const openAllocModal = (goal: SavingsGoal) => {
    const init: Record<string, number | ""> = {};
    accounts.forEach((acc) => {
      const existing = allocations.find(
        (a) => a.goal_id === goal.id && a.account_name === acc.account_name
      );
      init[acc.account_name] = existing ? existing.allocated_amount : "";
    });
    setAllocInputs(init);
    setAllocGoal(goal);
  };

  const handleSaveAllocations = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocGoal) return;
    setSubmitting(true);
    try {
      const updates: Array<{
        id?: string;
        goal_id: string;
        account_name: string;
        allocated_amount: number;
      }> = [];
      const deletes: string[] = [];

      for (const acc of accounts) {
        const raw = allocInputs[acc.account_name];
        const amount = typeof raw === "number" ? raw : 0;
        if (amount < 0 || Number.isNaN(amount)) {
          throw new Error(`Invalid amount for ${acc.account_name}`);
        }
        const otherGoalsSum = allocations
          .filter((a) => a.account_name === acc.account_name && a.goal_id !== allocGoal.id)
          .reduce((s, a) => s + a.allocated_amount, 0);
        const maxAvail = acc.balance - otherGoalsSum;
        if (amount > maxAvail) {
          throw new Error(
            `${acc.account_name} only has ${formatINR(Math.max(0, maxAvail))} available`
          );
        }
        const existing = allocations.find(
          (a) => a.goal_id === allocGoal.id && a.account_name === acc.account_name
        );
        if (amount === 0) {
          if (existing) deletes.push(existing.id);
        } else if (existing) {
          updates.push({
            id: existing.id,
            goal_id: allocGoal.id,
            account_name: acc.account_name,
            allocated_amount: amount,
          });
        } else {
          updates.push({
            goal_id: allocGoal.id,
            account_name: acc.account_name,
            allocated_amount: amount,
          });
        }
      }

      if (deletes.length > 0) {
        const { error: delErr } = await supabase
          .from("savings_allocations")
          .delete()
          .in("id", deletes);
        if (delErr) throw delErr;
      }
      if (updates.length > 0) {
        const { error: upErr } = await supabase.from("savings_allocations").upsert(updates);
        if (upErr) throw upErr;
      }

      v2Toast.success("Allocations updated");
      setAllocGoal(null);
      await fetchData();
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save allocations");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <V2Page
      title="Savings"
      breadcrumb="Money"
      actions={
        <Button
          variant="primary"
          size="sm"
          onClick={openCreateModal}
        >
          <Plus className="w-3.5 h-3.5" />
          New goal
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        {/* Pool summary KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <KpiTile
            label="Savings pool"
            value={formatINR(poolSummary.totalPool)}
            sub={`${accounts.length} tagged savings accounts`}
          />
          <KpiTile
            label="Allocated to goals"
            value={formatINR(poolSummary.totalAllocated)}
            sub={
              poolSummary.totalPool > 0
                ? `${Math.round((poolSummary.totalAllocated / poolSummary.totalPool) * 100)}% committed`
                : "No pool funds"
            }
            valueTone="brand"
          />
          <KpiTile
            label="Unallocated buffer"
            value={formatINR(poolSummary.unallocated)}
            sub="Available to assign"
            valueTone={poolSummary.unallocated >= 0 ? "success" : "danger"}
          />
        </div>

        {/* Pool accounts strip */}
        {accounts.length > 0 && (
          <Card size="sm">
            <CardHeader
              title="Savings pool accounts"
              overline="Envelope sources"
              action={
                <span className="text-[12px] text-subtle">
                  Tag accounts with &ldquo;savings&rdquo; in Accounts &amp; Vault
                </span>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {accounts.map((acc) => {
                const used = allocByAccount[acc.account_name] || 0;
                const avail = acc.balance - used;
                const pct = acc.balance > 0 ? Math.min(100, Math.round((used / acc.balance) * 100)) : 0;
                return (
                  <Tile key={acc.account_name}>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[13px] font-semibold text-ink truncate">
                        {acc.account_name}
                      </span>
                      <span className="text-[13px] font-bold text-ink tabular-nums">
                        {formatINR(acc.balance)}
                      </span>
                    </div>
                    <ProgressBar value={pct} variant="brand" aria-label={acc.account_name} />
                    <div className="flex items-center justify-between text-[11px] text-subtle mt-1.5 tabular-nums">
                      <span>Allocated: {formatINR(used)}</span>
                      <span>Free: {formatINR(avail)}</span>
                    </div>
                  </Tile>
                );
              })}
            </div>
          </Card>
        )}

        {/* Status tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={statusFilter}
            onChange={setStatusFilter}
            aria-label="Goal status filter"
            options={[
              { value: "active", label: "Active", count: counts.active },
              { value: "completed", label: "Completed", count: counts.completed },
              { value: "paused", label: "Paused", count: counts.paused },
            ]}
          />
        </div>

        {/* Goals grid */}
        {visibleGoals.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <PiggyBank className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">
              No {statusFilter} savings goals
            </p>
            <p className="text-[13px] text-subtle mt-1">
              {statusFilter === "active"
                ? "Create a goal and allocate funds from your savings pool."
                : `You have no ${statusFilter} goals right now.`}
            </p>
            {statusFilter === "active" && (
              <div className="mt-4">
                <Button variant="primary" size="sm" onClick={openCreateModal}>
                  Create first goal
                </Button>
              </div>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleGoals.map((goal) => {
              const allocated = allocByGoal[goal.id] || 0;
              const pct =
                goal.target_amount > 0
                  ? Math.min(100, Math.round((allocated / goal.target_amount) * 100))
                  : 0;
              const remaining = Math.max(0, goal.target_amount - allocated);
              const pace = computePaceText(goal, allocated);

              return (
                <Card key={goal.id}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-[15px] font-semibold text-ink truncate">
                          {goal.name}
                        </h3>
                        <Pill variant="neutral">{goal.category}</Pill>
                      </div>
                      <p className="text-[12px] text-subtle mt-0.5">
                        {goal.target_date
                          ? `Target ${formatDate(goal.target_date, { includeYear: true })} · ${pace}`
                          : pace}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[15px] font-bold text-ink tabular-nums">
                        {formatINR(allocated)}
                      </div>
                      <div className="text-[12px] text-subtle tabular-nums">
                        of {formatINR(goal.target_amount)}
                      </div>
                    </div>
                  </div>

                  <ProgressBar
                    value={pct}
                    size="lg"
                    variant={pct >= 100 ? "ok" : "brand"}
                    aria-label={`${goal.name} progress`}
                  />

                  <div className="flex items-center justify-between text-[12px] text-subtle mt-2 tabular-nums">
                    <span className="font-semibold text-ink-2">{pct}% funded</span>
                    <span>
                      {remaining > 0 ? `${formatINR(remaining)} to go` : "Fully funded"}
                    </span>
                  </div>

                  {goal.notes && (
                    <p className="text-[12px] text-subtle mt-2 line-clamp-2">{goal.notes}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-line-soft">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openAllocModal(goal)}
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        Allocate
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEditModal(goal)}>
                        Edit
                      </Button>
                    </div>

                    <div className="flex items-center gap-1">
                      {goal.status !== "completed" && (
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          title="Mark completed"
                          aria-label="Mark completed"
                          onClick={() => handleStatusChange(goal, "completed")}
                        >
                          <CheckCircle2 className="w-4 h-4 text-rs-success" />
                        </Button>
                      )}
                      {goal.status === "active" && (
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          title="Pause goal"
                          aria-label="Pause goal"
                          onClick={() => handleStatusChange(goal, "paused")}
                        >
                          <PauseCircle className="w-4 h-4" />
                        </Button>
                      )}
                      {goal.status !== "active" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStatusChange(goal, "active")}
                        >
                          Resume
                        </Button>
                      )}
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label="Delete goal"
                        onClick={() => setDeleteTarget(goal)}
                      >
                        <Trash2 className="w-4 h-4 text-rs-danger" />
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Goal modal */}
      <ResponsiveModal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? "Edit savings goal" : "New savings goal"}
      >
        <form onSubmit={handleSaveGoal} className="space-y-3.5">
          <Field label="Goal name" required>
            <Input
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="e.g. Emergency buffer"
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Target amount" required>
              <MoneyInput
                value={goalTarget}
                onValueChange={setGoalTarget}
                placeholder="100000"
              />
            </Field>
            <Field label="Target date">
              <DateInput
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                min={todayISO()}
              />
            </Field>
          </div>
          <Field label="Category">
            <Select value={goalCategory} onChange={(e) => setGoalCategory(e.target.value)}>
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Notes">
            <Textarea
              value={goalNotes}
              onChange={(e) => setGoalNotes(e.target.value)}
              placeholder="Optional milestones or reminders"
              rows={2}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Saving..." : editingGoal ? "Save changes" : "Create goal"}
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Allocate funds modal */}
      <ResponsiveModal
        open={!!allocGoal}
        onClose={() => setAllocGoal(null)}
        title={allocGoal ? `Allocate to ${allocGoal.name}` : "Allocate funds"}
      >
        {allocGoal && (
          <form onSubmit={handleSaveAllocations} className="space-y-3.5">
            {accounts.length === 0 ? (
              <p className="text-[13px] text-subtle">
                No liquidity accounts have the &ldquo;savings&rdquo; tag yet. Tag an account in
                Accounts &amp; Vault to allocate funds here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {accounts.map((acc) => {
                  const otherUsed = allocations
                    .filter(
                      (a) => a.account_name === acc.account_name && a.goal_id !== allocGoal.id
                    )
                    .reduce((s, a) => s + a.allocated_amount, 0);
                  const maxAvail = Math.max(0, acc.balance - otherUsed);
                  return (
                    <Tile key={acc.account_name} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-semibold text-ink">{acc.account_name}</span>
                        <span className="text-subtle tabular-nums">
                          Max available: {formatINR(maxAvail)}
                        </span>
                      </div>
                      <MoneyInput
                        value={allocInputs[acc.account_name] ?? ""}
                        onValueChange={(v) =>
                          setAllocInputs((prev) => ({ ...prev, [acc.account_name]: v }))
                        }
                        placeholder="0"
                        aria-label={`Allocate from ${acc.account_name}`}
                      />
                    </Tile>
                  );
                })}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setAllocGoal(null)}>
                Cancel
              </Button>
              {accounts.length > 0 && (
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? "Saving..." : "Save allocations"}
                </Button>
              )}
            </div>
          </form>
        )}
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteGoal}
        title="Delete savings goal"
        body={
          deleteTarget
            ? `Delete "${deleteTarget.name}"? All envelope allocations to this goal will be released.`
            : ""
        }
        confirmLabel="Delete goal"
        destructive
        loading={submitting}
      />
    </V2Page>
  );
}
