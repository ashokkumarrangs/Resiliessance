"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  Wallet,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  clearSessionPin,
  decryptValue,
  encryptValue,
  getSessionPin,
  isEncrypted,
} from "@/lib/vault";
import {
  Banner,
  Button,
  Card,
  CardHeader,
  Chip,
  ConfirmDialog,
  Field,
  Input,
  KpiTile,
  Lead,
  MoneyInput,
  ResponsiveModal,
  Row,
  RowButton,
  SegmentedControl,
  Select,
  Textarea,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { MasterPinModal } from "@/components/v2/rs/MasterPinModal";
import { VaultSecretRow } from "@/components/v2/rs/VaultSecretRow";
import { TransactionDrawer } from "@/components/v2/rs/TransactionDrawer";
import { formatDate, formatINR } from "@/lib/v2/format";

interface AccountRow {
  id: string;
  account_name: string;
  type: string;
  balance: number;
  account_no?: string | null;
  tags?: string[] | null;
  notes?: string | null;
  card_no?: string | null;
  card_pin?: string | null;
  card_cvv?: string | null;
  nb_user?: string | null;
  nb_pass?: string | null;
  nb_txn?: string | null;
  mb_pass?: string | null;
  mb_mpin?: string | null;
  mb_txn?: string | null;
}

const SECRET_KEYS: Array<{ key: keyof AccountRow; label: string }> = [
  { key: "card_no", label: "Card number" },
  { key: "card_pin", label: "Card PIN" },
  { key: "card_cvv", label: "CVV" },
  { key: "nb_user", label: "Net-banking user" },
  { key: "nb_pass", label: "Net-banking password" },
  { key: "nb_txn", label: "Net-banking txn password" },
  { key: "mb_pass", label: "Mobile-banking password" },
  { key: "mb_mpin", label: "mPIN" },
  { key: "mb_txn", label: "Mobile txn PIN" },
];

const ENCRYPTED_ON_SAVE_KEYS: Array<keyof AccountRow> = [
  "card_no",
  "card_pin",
  "card_cvv",
  "nb_user",
  "nb_pass",
  "nb_txn",
  "mb_pass",
  "mb_mpin",
  "mb_txn",
];

function maskAccountNo(val?: string | null): string {
  if (!val) return "Not set";
  const last4 = val.slice(-4);
  return `XXXX XXXX ${last4}`;
}

export function AccountsVaultScreen() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [filter, setFilter] = useState<"all" | "savings" | "cards">("all");
  const [recentTxns, setRecentTxns] = useState<
    Array<{ id: string; date: string; particular: string | null; category: string; amount: number; type: string }>
  >([]);

  // Vault unlock state
  const [unlockedSecrets, setUnlockedSecrets] = useState<Record<string, Record<string, string>>>({});
  const [sessionUnlocked, setSessionUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pendingPinAction, setPendingPinAction] = useState<((pin: string) => Promise<void>) | null>(
    null
  );

  // Form drawer
  const [formOpen, setFormOpen] = useState(false);
  const [editingAcc, setEditingAcc] = useState<AccountRow | null>(null);
  const [formName, setFormName] = useState("");
  const [formType, setFormType] = useState("Savings");
  const [formBalance, setFormBalance] = useState<number | "">(0);
  const [formAccNo, setFormAccNo] = useState("");
  const [formTags, setFormTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formSecrets, setFormSecrets] = useState<Record<string, string>>({});
  const [secretsExpanded, setSecretsExpanded] = useState(false);
  const [showInputSecrets, setShowInputSecrets] = useState<Record<string, boolean>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [txnDrawerOpen, setTxnDrawerOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("liquidity")
        .select("*")
        .order("account_name");
      if (err) throw err;
      const list: AccountRow[] = (data || []).map((a) => ({
        ...a,
        balance: parseFloat(String(a.balance)) || 0,
      }));
      setAccounts(list);
      if (list.length > 0) {
        setSelectedName((prev) =>
          prev && list.some((a) => a.account_name === prev) ? prev : list[0].account_name
        );
      }
      setSessionUnlocked(Boolean(getSessionPin()));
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

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.account_name === selectedName) || null,
    [accounts, selectedName]
  );

  // Fetch last 6 transactions for selected account
  useEffect(() => {
    if (!selectedAccount) {
      setRecentTxns([]);
      return;
    }
    supabase
      .from("history_expenses")
      .select("id, date, particular, category, amount, type")
      .eq("account", selectedAccount.account_name)
      .order("date", { ascending: false })
      .order("id", { ascending: false })
      .limit(6)
      .then(({ data }) => {
        setRecentTxns(
          (data || []).map((t) => ({
            ...t,
            amount: parseFloat(String(t.amount)) || 0,
          }))
        );
      });
  }, [selectedAccount]);

  const filteredAccounts = useMemo(() => {
    if (filter === "savings") {
      return accounts.filter(
        (a) => Array.isArray(a.tags) && a.tags.some((t) => t.toLowerCase() === "savings")
      );
    }
    if (filter === "cards") {
      return accounts.filter((a) => a.type.toLowerCase().includes("card"));
    }
    return accounts;
  }, [accounts, filter]);

  const totals = useMemo(() => {
    const total = accounts.reduce((s, a) => s + a.balance, 0);
    const avg = accounts.length > 0 ? total / accounts.length : 0;
    return { count: accounts.length, total, avg };
  }, [accounts]);

  async function decryptAccountWithPin(acc: AccountRow, pin: string): Promise<Record<string, string>> {
    const decrypted: Record<string, string> = {};
    for (const { key } of SECRET_KEYS) {
      const raw = acc[key];
      if (typeof raw === "string" && raw) {
        if (isEncrypted(raw)) {
          decrypted[key] = await decryptValue(raw, pin);
        } else {
          decrypted[key] = raw;
        }
      }
    }
    setUnlockedSecrets((prev) => ({ ...prev, [acc.account_name]: decrypted }));
    setSessionUnlocked(true);
    return decrypted;
  }

  function requestPin(action: (pin: string) => Promise<void>) {
    const cached = getSessionPin();
    if (cached) {
      action(cached).catch(() => {
        clearSessionPin();
        setSessionUnlocked(false);
        setPendingPinAction(() => action);
        setPinModalOpen(true);
      });
    } else {
      setPendingPinAction(() => action);
      setPinModalOpen(true);
    }
  }

  async function handleUnlockDetail() {
    if (!selectedAccount) return;
    requestPin(async (pin) => {
      await decryptAccountWithPin(selectedAccount, pin);
      v2Toast.success("Vault unlocked for this session");
    });
  }

  function handleLockVault() {
    clearSessionPin();
    setSessionUnlocked(false);
    setUnlockedSecrets({});
    v2Toast.info("Vault locked");
  }

  async function getSecretPlaintext(acc: AccountRow, key: keyof AccountRow): Promise<string | null> {
    const cachedMap = unlockedSecrets[acc.account_name];
    if (cachedMap?.[key]) return cachedMap[key];

    const raw = acc[key];
    if (typeof raw !== "string" || !raw) return null;
    if (!isEncrypted(raw)) return raw;

    return new Promise((resolve) => {
      requestPin(async (pin) => {
        const dec = await decryptAccountWithPin(acc, pin);
        resolve(dec[key] || null);
      });
    });
  }

  function openCreateAccount() {
    setEditingAcc(null);
    setFormName("");
    setFormType("Savings");
    setFormBalance(0);
    setFormAccNo("");
    setFormTags([]);
    setFormNotes("");
    setFormSecrets({});
    setSecretsExpanded(false);
    setFormError("");
    setFormOpen(true);
  }

  async function openEditAccount(acc: AccountRow) {
    setEditingAcc(acc);
    setFormName(acc.account_name);
    setFormType(acc.type || "Savings");
    setFormBalance(acc.balance);
    setFormAccNo(acc.account_no || "");
    setFormTags(acc.tags || []);
    setFormNotes(acc.notes || "");
    setFormError("");

    const hasEncrypted = SECRET_KEYS.some(
      ({ key }) => typeof acc[key] === "string" && isEncrypted(acc[key] as string)
    );
    const cachedPin = getSessionPin();
    const initialSecrets: Record<string, string> = {};

    if (hasEncrypted && !cachedPin) {
      requestPin(async (pin) => {
        const dec = await decryptAccountWithPin(acc, pin);
        setFormSecrets(dec);
        setSecretsExpanded(Object.keys(dec).length > 0);
        setFormOpen(true);
      });
      return;
    }

    if (hasEncrypted && cachedPin) {
      try {
        const dec = await decryptAccountWithPin(acc, cachedPin);
        Object.assign(initialSecrets, dec);
      } catch {
        clearSessionPin();
      }
    } else {
      for (const { key } of SECRET_KEYS) {
        const v = acc[key];
        if (typeof v === "string" && v) initialSecrets[key] = v;
      }
    }

    setFormSecrets(initialSecrets);
    setSecretsExpanded(Object.keys(initialSecrets).length > 0);
    setFormOpen(true);
  }

  async function saveAccountWithPin(pin: string | null) {
    setSaving(true);
    try {
      const encryptedSecrets: Record<string, string | null> = {};
      for (const key of ENCRYPTED_ON_SAVE_KEYS) {
        const val = (formSecrets[key] || "").trim();
        if (!val) {
          encryptedSecrets[key] = null;
        } else if (pin && !isEncrypted(val)) {
          encryptedSecrets[key] = await encryptValue(val, pin);
        } else {
          encryptedSecrets[key] = val;
        }
      }

      const payload = {
        account_name: formName.trim(),
        type: formType,
        balance: typeof formBalance === "number" ? formBalance : Number(formBalance) || 0,
        account_no: formAccNo.trim() || null,
        tags: formTags,
        notes: formNotes.trim() || null,
        ...encryptedSecrets,
      };

      if (editingAcc) {
        const { error: updErr } = await supabase
          .from("liquidity")
          .update(payload)
          .eq("account_name", editingAcc.account_name);
        if (updErr) throw updErr;
        v2Toast.success("Account updated");
      } else {
        const { error: insErr } = await supabase.from("liquidity").insert([payload]);
        if (insErr) throw insErr;
        v2Toast.success("Account created");
      }

      setFormOpen(false);
      setSelectedName(payload.account_name);
      await load();
      window.dispatchEvent(new CustomEvent("v2-data-changed"));
    } catch {
      v2Toast.error("Couldn’t save account. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleSubmitAccount() {
    const trimmed = formName.trim();
    if (!trimmed) {
      setFormError("Enter an account name.");
      return;
    }
    const duplicate = accounts.some(
      (a) =>
        a.account_name.toLowerCase() === trimmed.toLowerCase() &&
        a.account_name !== editingAcc?.account_name
    );
    if (duplicate) {
      setFormError("An account with this name already exists");
      return;
    }

    const hasAnySecret = Object.values(formSecrets).some((v) => v && v.trim().length > 0);
    if (hasAnySecret) {
      const cached = getSessionPin();
      if (cached) {
        saveAccountWithPin(cached);
      } else {
        setPendingPinAction(() => async (pin: string) => {
          await saveAccountWithPin(pin);
        });
        setPinModalOpen(true);
      }
    } else {
      saveAccountWithPin(null);
    }
  }

  async function handleDeleteAccount() {
    if (!selectedAccount) return;
    setSaving(true);
    try {
      const { error: delErr } = await supabase
        .from("liquidity")
        .delete()
        .eq("account_name", selectedAccount.account_name);
      if (delErr) throw delErr;
      setConfirmDeleteOpen(false);
      setMobileShowDetail(false);
      setSelectedName(null);
      await load();
      window.dispatchEvent(new CustomEvent("v2-data-changed"));
      v2Toast.success("Account deleted");
    } catch {
      v2Toast.error("Couldn’t delete account.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <V2Page
      title="Accounts & Vault"
      viewState={loading ? "loading" : error ? "error" : accounts.length === 0 ? "empty" : "normal"}
      onRetry={load}
      emptyIcon={<Wallet className="w-6 h-6" strokeWidth={1.75} />}
      emptyTitle="No accounts yet"
      emptyBody="Add a bank account, card, wallet or cash to start tracking balances."
      emptyActionLabel="New account"
      onEmptyAction={openCreateAccount}
      actions={
        <Button variant="primary" size="sm" onClick={openCreateAccount}>
          <Plus className="w-4 h-4" strokeWidth={2} />
          New account
        </Button>
      }
    >
      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <KpiTile
          label="Accounts"
          value={totals.count}
          className="col-span-2 sm:col-span-1"
        />
        <KpiTile label="Total liquid balance" value={formatINR(totals.total)} />
        <KpiTile label="Average balance" value={formatINR(Math.round(totals.avg))} />
      </div>

      {/* Two columns: list 400 / detail flex */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        {/* Account List */}
        <Card className={`lg:col-span-1 ${mobileShowDetail ? "hidden lg:block" : "block"}`}>
          <CardHeader
            title="Accounts"
            action={
              <SegmentedControl
                value={filter}
                onChange={setFilter}
                options={[
                  { value: "all", label: "All" },
                  { value: "savings", label: "Savings" },
                  { value: "cards", label: "Cards" },
                ]}
              />
            }
          />
          <div className="flex flex-col">
            {filteredAccounts.map((acc) => {
              const secretCount = SECRET_KEYS.filter(({ key }) => Boolean(acc[key])).length;
              const isSelected = acc.account_name === selectedAccount?.account_name;
              const last4 = acc.account_no ? acc.account_no.slice(-4) : null;
              return (
                <RowButton
                  key={acc.account_name}
                  selected={isSelected}
                  singleLineMobile
                  onClick={() => {
                    setSelectedName(acc.account_name);
                    setMobileShowDetail(true);
                  }}
                >
                  <Lead variant={secretCount > 0 ? "acc" : "default"}>
                    {secretCount > 0 ? (
                      <KeyRound className="w-5 h-5" strokeWidth={1.75} />
                    ) : (
                      <Wallet className="w-5 h-5" strokeWidth={1.75} />
                    )}
                  </Lead>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-ink truncate">{acc.account_name}</div>
                    <div className="rs-xs text-subtle truncate">
                      {[
                        acc.type,
                        last4 ? `••${last4}` : null,
                        acc.tags?.join(", ") || null,
                        secretCount > 0 ? `${secretCount} secrets` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <span
                    className={`rs-num rs-sm shrink-0 ${
                      acc.balance < 0 ? "text-rs-danger" : "text-ink"
                    }`}
                  >
                    {formatINR(acc.balance)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-subtle lg:hidden shrink-0" />
                </RowButton>
              );
            })}
          </div>
        </Card>

        {/* Detail Card */}
        {selectedAccount && (
          <Card
            className={`lg:col-span-2 flex flex-col gap-5 ${
              !mobileShowDetail ? "hidden lg:flex" : "flex"
            }`}
          >
            <div className="lg:hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileShowDetail(false)}
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                All accounts
              </Button>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="rs-h2 text-ink">{selectedAccount.account_name}</h2>
                <p className="rs-sm text-subtle mt-0.5">
                  {selectedAccount.type} · balance{" "}
                  <span
                    className={`rs-num font-semibold ${
                      selectedAccount.balance < 0 ? "text-rs-danger" : "text-ink"
                    }`}
                  >
                    {formatINR(selectedAccount.balance)}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="danger-soft"
                  size="sm"
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  Delete
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTxnDrawerOpen(true)}
                >
                  Log expense
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openEditAccount(selectedAccount)}
                >
                  Edit
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Tile>
                <div className="rs-cap">Account no.</div>
                <div className="rs-sm font-medium text-ink mt-1">
                  {maskAccountNo(selectedAccount.account_no)}
                </div>
              </Tile>
              <Tile>
                <div className="rs-cap">Tags</div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {selectedAccount.tags && selectedAccount.tags.length > 0 ? (
                    selectedAccount.tags.map((t) => (
                      <Chip key={t} size="sm">
                        {t}
                      </Chip>
                    ))
                  ) : (
                    <span className="rs-xs text-subtle">None</span>
                  )}
                </div>
              </Tile>
              <Tile>
                <div className="rs-cap">Notes</div>
                <div className="rs-sm text-ink-2 mt-1">
                  {selectedAccount.notes || "—"}
                </div>
              </Tile>
            </div>

            {/* Credential vault */}
            <Card flat className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Lead variant="acc" size="sm">
                    <Lock className="w-4 h-4" strokeWidth={1.75} />
                  </Lead>
                  <div>
                    <div className="font-semibold text-ink">Credential vault</div>
                    <div className="rs-xs text-subtle">
                      AES-256 on this device · Master PIN kept for this browser session only
                    </div>
                  </div>
                </div>
                {sessionUnlocked ? (
                  <Button variant="secondary" size="sm" onClick={handleLockVault}>
                    Lock
                  </Button>
                ) : (
                  <Button variant="primary" size="sm" onClick={handleUnlockDetail}>
                    Unlock
                  </Button>
                )}
              </div>

              <Banner variant="info">
                Copying puts the value on your clipboard and clears it after 30 seconds if unchanged.
              </Banner>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SECRET_KEYS.map(({ key, label }) => {
                  const raw = selectedAccount[key];
                  const hasVal = typeof raw === "string" && raw.length > 0;
                  const revealed = unlockedSecrets[selectedAccount.account_name]?.[key] || null;
                  const last4 =
                    key === "card_no" && revealed ? revealed.slice(-4) : null;
                  return (
                    <VaultSecretRow
                      key={key}
                      label={label}
                      hasValue={hasVal}
                      revealedValue={revealed}
                      lastFour={last4}
                      onRequestReveal={() => getSecretPlaintext(selectedAccount, key)}
                      onRequestCopy={() => getSecretPlaintext(selectedAccount, key)}
                    />
                  );
                })}
              </div>
            </Card>

            {/* Recent activity */}
            <div className="flex flex-col gap-1">
              <span className="rs-cap mb-1">Recent activity</span>
              {recentTxns.length === 0 ? (
                <p className="rs-sm text-subtle">No recent transactions on this account.</p>
              ) : (
                recentTxns.map((t) => (
                  <Row key={t.id} tight>
                    <span className="rs-xs text-subtle w-16 shrink-0">
                      {formatDate(t.date)}
                    </span>
                    <span className="flex-1 min-w-0 rs-sm text-ink truncate">
                      {t.particular || t.category}
                    </span>
                    <span
                      className={`rs-num rs-sm shrink-0 ${
                        t.type === "Income" ? "text-rs-success" : "text-ink"
                      }`}
                    >
                      {t.type === "Expense"
                        ? formatINR(-t.amount)
                        : t.type === "Income"
                        ? formatINR(t.amount, { sign: true })
                        : formatINR(t.amount)}
                    </span>
                  </Row>
                ))
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Account create/edit drawer */}
      <ResponsiveModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        variant="drawer"
        tall
        title={editingAcc ? "Edit account" : "New account"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" loading={saving} onClick={handleSubmitAccount}>
              Save account
            </Button>
          </>
        }
      >
        <Field label="Account name" required error={formError}>
          <Input
            value={formName}
            disabled={Boolean(editingAcc)}
            error={Boolean(formError)}
            onChange={(e) => {
              setFormName(e.target.value);
              setFormError("");
            }}
            placeholder="HDFC Savings"
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={formType} onChange={(e) => setFormType(e.target.value)}>
              <option value="Savings">Savings</option>
              <option value="Current">Current</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Cash">Cash</option>
              <option value="Wallet">Wallet</option>
            </Select>
          </Field>
          <Field label="Balance">
            <MoneyInput value={formBalance} onValueChange={setFormBalance} />
          </Field>
        </div>

        <Field label="Account no.">
          <Input
            value={formAccNo}
            onChange={(e) => setFormAccNo(e.target.value)}
            placeholder="Optional account number"
          />
        </Field>

        <Field
          label="Tags"
          hint="Tag “savings” to include this account in the Savings pool."
        >
          <Input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const t = tagInput.trim();
                if (t && !formTags.includes(t)) setFormTags([...formTags, t]);
                setTagInput("");
              }
            }}
            placeholder="Add tag and press Enter…"
          />
          {formTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {formTags.map((t) => (
                <Chip
                  key={t}
                  size="sm"
                  selected
                  onClick={() => setFormTags(formTags.filter((x) => x !== t))}
                >
                  <span>{t}</span>
                  <X className="w-3 h-3" strokeWidth={2} />
                </Chip>
              ))}
            </div>
          )}
        </Field>

        <Field label="Notes">
          <Textarea
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
            className="min-h-[68px]"
          />
        </Field>

        {/* Collapsible Vault Secrets */}
        <div className="border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setSecretsExpanded((s) => !s)}
            className="w-full flex items-center justify-between py-2 bg-transparent border-0 cursor-pointer text-ink"
          >
            <span className="rs-h3">Vault secrets</span>
            {secretsExpanded ? (
              <ChevronUp className="w-4 h-4 text-subtle" />
            ) : (
              <ChevronDown className="w-4 h-4 text-subtle" />
            )}
          </button>
          {secretsExpanded && (
            <div className="flex flex-col gap-3 pt-2">
              {SECRET_KEYS.map(({ key, label }) => {
                const shown = Boolean(showInputSecrets[key]);
                return (
                  <Field key={key} label={label}>
                    <Input
                      type={shown ? "text" : "password"}
                      value={formSecrets[key] || ""}
                      onChange={(e) =>
                        setFormSecrets((prev) => ({ ...prev, [key]: e.target.value }))
                      }
                      trailing={
                        <button
                          type="button"
                          aria-label={shown ? "Hide" : "Show"}
                          onClick={() =>
                            setShowInputSecrets((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="bg-transparent border-0 p-1 text-subtle hover:text-ink cursor-pointer"
                        >
                          {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      }
                    />
                  </Field>
                );
              })}
            </div>
          )}
        </div>
      </ResponsiveModal>

      <MasterPinModal
        open={pinModalOpen}
        onClose={() => {
          setPinModalOpen(false);
          setPendingPinAction(null);
        }}
        onUnlock={async (pin) => {
          if (pendingPinAction) {
            await pendingPinAction(pin);
          }
        }}
      />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDeleteAccount}
        destructive
        loading={saving}
        title={`Delete “${selectedAccount?.account_name}”?`}
        body="This removes the account and any encrypted vault secrets stored on it."
        confirmLabel="Delete"
      />

      <TransactionDrawer
        open={txnDrawerOpen}
        onClose={() => setTxnDrawerOpen(false)}
        initialType="Expense"
        defaultAccount={selectedAccount?.account_name}
        onSaved={load}
      />
    </V2Page>
  );
}
