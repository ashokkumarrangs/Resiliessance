"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Landmark, Plus, TrendingDown, TrendingUp } from "lucide-react";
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
  Select,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { CapitalTabsLayout } from "@/components/v2/rs/CapitalTabsLayout";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

interface AssetRow {
  id: string;
  asset_name: string;
  purchase_price: number;
  current_value: number;
  purchase_date: string | null;
  category: string | null;
  subcategory: string | null;
  asset_type: string | null;
  place: string | null;
  owner: string | null;
  notes: string | null;
}

type AssetAction = "Add" | "Update Value" | "Sell";

export default function V2CapitalAssetsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [counts, setCounts] = useState<{ liabilities?: number; receivables?: number }>({});

  const [modalOpen, setModalOpen] = useState(false);
  const [action, setAction] = useState<AssetAction>("Add");
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [assetName, setAssetName] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [date, setDate] = useState(todayISO());
  const [account, setAccount] = useState("");
  const [category, setCategory] = useState("Investments");
  const [subcategory, setSubcategory] = useState("");
  const [assetType, setAssetType] = useState("Equity");
  const [place, setPlace] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showSold, setShowSold] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [
        { data: assetData, error: aErr },
        { data: accData, error: accErr },
        { count: liabCount },
        { count: recCount },
      ] = await Promise.all([
        supabase.from("assets").select("*").order("asset_name"),
        supabase.from("liquidity").select("account_name").order("account_name"),
        supabase.from("liabilities").select("id", { count: "exact", head: true }),
        supabase.from("receivables").select("id", { count: "exact", head: true }),
      ]);
      if (aErr) throw aErr;
      if (accErr) throw accErr;

      setAssets(
        (assetData || []).map((a: any) => ({
          ...a,
          purchase_price: Number(a.purchase_price) || 0,
          current_value: Number(a.current_value) || 0,
        }))
      );
      const accNames = (accData || []).map((x: any) => x.account_name);
      setAccounts(accNames);
      if (accNames.length > 0 && !account) setAccount(accNames[0]);
      setCounts({
        liabilities: liabCount ?? undefined,
        receivables: recCount ?? undefined,
      });
    } catch {
      setError(true);
      v2Toast.error("Could not load assets");
    } finally {
      setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const activeAssets = useMemo(
    () => assets.filter((a) => a.current_value > 0),
    [assets]
  );
  const visibleAssets = useMemo(
    () => (showSold ? assets : activeAssets),
    [assets, activeAssets, showSold]
  );

  const summary = useMemo(() => {
    const currentValue = activeAssets.reduce((s, a) => s + a.current_value, 0);
    const costBasis = activeAssets.reduce((s, a) => s + a.purchase_price, 0);
    const gain = currentValue - costBasis;
    return { currentValue, costBasis, gain, activeCount: activeAssets.length };
  }, [activeAssets]);

  const openModal = (nextAction: AssetAction, asset?: AssetRow) => {
    setAction(nextAction);
    setDate(todayISO());
    setNotes("");
    if (asset) {
      setSelectedAssetId(asset.id);
      setAssetName(asset.asset_name);
      setAmount(asset.current_value);
      setCategory(asset.category || "Investments");
      setSubcategory(asset.subcategory || "");
      setAssetType(asset.asset_type || "Equity");
      setPlace(asset.place || "");
    } else {
      setSelectedAssetId("");
      setAssetName("");
      setAmount("");
      setCategory("Investments");
      setSubcategory("");
      setAssetType("Equity");
      setPlace("");
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof amount !== "number" || amount <= 0) {
      v2Toast.error("Enter a positive amount");
      return;
    }
    setSubmitting(true);
    try {
      let activityLabel = "";

      if (action === "Add") {
        if (!assetName.trim()) throw new Error("Asset name is required");
        if (!account) throw new Error("Funding account is required");

        const { error: insErr } = await supabase.from("assets").insert([
          {
            asset_name: assetName.trim(),
            purchase_price: amount,
            current_value: amount,
            purchase_date: date,
            category: category || null,
            subcategory: subcategory || null,
            asset_type: assetType || null,
            place: place || null,
            owner: "Me",
            notes: notes.trim() || null,
          },
        ]);
        if (insErr) throw insErr;

        await supabase.from("history_assets").insert({
          date,
          action: "Add",
          asset_name: assetName.trim(),
          account,
          amount,
          category: category || null,
          asset_type: assetType || null,
          notes: notes.trim() || null,
        });

        const { data: acc } = await supabase
          .from("liquidity")
          .select("balance")
          .eq("account_name", account)
          .single();
        if (acc) {
          await supabase
            .from("liquidity")
            .update({ balance: (Number(acc.balance) || 0) - amount })
            .eq("account_name", account);
        }
        activityLabel = `Added Asset: ${assetName.trim()}`;
      } else if (action === "Update Value") {
        if (!selectedAssetId) throw new Error("Select an asset");
        const { error: upErr } = await supabase
          .from("assets")
          .update({
            current_value: amount,
            ...(notes.trim() ? { notes: notes.trim() } : {}),
          })
          .eq("id", selectedAssetId);
        if (upErr) throw upErr;

        await supabase.from("history_assets").insert({
          date,
          action: "Update Value",
          asset_name: assetName,
          account: account || null,
          amount,
          category: category || null,
          asset_type: assetType || null,
          notes: notes.trim() || null,
        });
        activityLabel = `Updated Valuation: ${assetName}`;
      } else if (action === "Sell") {
        if (!selectedAssetId) throw new Error("Select an asset");
        if (!account) throw new Error("Destination account is required");

        const { error: upErr } = await supabase
          .from("assets")
          .update({
            current_value: 0,
            notes: notes.trim()
              ? `${notes.trim()} (Sold on ${date} for ${formatINR(amount)})`
              : `Sold on ${date} for ${formatINR(amount)}`,
          })
          .eq("id", selectedAssetId);
        if (upErr) throw upErr;

        await supabase.from("history_assets").insert({
          date,
          action: "Sell",
          asset_name: assetName,
          account,
          amount,
          category: category || null,
          asset_type: assetType || null,
          notes: notes.trim() || null,
        });

        const { data: acc } = await supabase
          .from("liquidity")
          .select("balance")
          .eq("account_name", account)
          .single();
        if (acc) {
          await supabase
            .from("liquidity")
            .update({ balance: (Number(acc.balance) || 0) + amount })
            .eq("account_name", account);
        }
        activityLabel = `Sold Asset: ${assetName}`;
      }

      if (activityLabel) {
        try {
          await supabase.from("activity_logs").insert({
            activity_name: activityLabel,
            category: "Finance",
            date,
            time: new Date().toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            notes: `${action} · ${formatINR(amount)}`,
          });
        } catch {
          // best-effort timeline log
        }
      }

      v2Toast.success(activityLabel || "Asset updated");
      setModalOpen(false);
      await fetchData();
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save asset action");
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
          onClick={() => openModal("Add")}
        >
          <Plus className="w-3.5 h-3.5" />
          Add asset
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchData}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CapitalTabsLayout
            counts={{
              assets: activeAssets.length,
              liabilities: counts.liabilities,
              receivables: counts.receivables,
            }}
          />
          <Button
            size="sm"
            variant={showSold ? "secondary" : "ghost"}
            onClick={() => setShowSold((v) => !v)}
          >
            {showSold ? "Hide sold assets" : "Show sold assets"}
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Current value"
            value={formatINR(summary.currentValue)}
            sub={`${summary.activeCount} active holdings`}
          />
          <KpiTile label="Cost basis" value={formatINR(summary.costBasis)} />
          <KpiTile
            label="Unrealized P&L"
            value={formatINR(summary.gain)}
            valueTone={summary.gain >= 0 ? "success" : "danger"}
          />
          <KpiTile label="Tracked assets" value={assets.length} />
        </div>

        {visibleAssets.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Landmark className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No active assets</p>
            <p className="text-[13px] text-subtle mt-1">
              Record property, equity, gold, or fixed holdings to track net worth.
            </p>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={() => openModal("Add")}>
                Add first asset
              </Button>
            </div>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Holdings" overline={`${visibleAssets.length} items`} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-line text-[12px] font-semibold text-subtle uppercase tracking-[0.04em]">
                    <th className="py-2.5 pl-4 sm:pl-5 pr-2">Asset</th>
                    <th className="py-2.5 px-2">Type</th>
                    <th className="py-2.5 px-2 text-right">Purchase</th>
                    <th className="py-2.5 px-2 text-right">Current</th>
                    <th className="py-2.5 px-2 text-right">Gain / Loss</th>
                    <th className="py-2.5 pl-2 pr-4 sm:pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAssets.map((a) => {
                    const diff = a.current_value - a.purchase_price;
                    const sold = a.current_value <= 0;
                    return (
                      <tr
                        key={a.id}
                        className="border-b border-line-soft hover:bg-surface-2 transition-colors text-[13px]"
                      >
                        <td className="py-3 pl-4 sm:pl-5 pr-2">
                          <div className="font-semibold text-ink">{a.asset_name}</div>
                          <div className="text-[11px] text-subtle">
                            {[a.category, a.place, a.purchase_date ? formatDate(a.purchase_date, { includeYear: true }) : null]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          {sold ? (
                            <Pill variant="neutral">Sold</Pill>
                          ) : (
                            <Pill variant="acc">{a.asset_type || a.category || "Asset"}</Pill>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-subtle">
                          {formatINR(a.purchase_price)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-semibold text-ink">
                          {formatINR(a.current_value)}
                        </td>
                        <td
                          className={cn(
                            "py-3 px-2 text-right tabular-nums font-semibold",
                            sold
                              ? "text-subtle"
                              : diff >= 0
                              ? "text-rs-success"
                              : "text-rs-danger"
                          )}
                        >
                          {sold ? (
                            "—"
                          ) : (
                            <span className="inline-flex items-center gap-1 justify-end">
                              {diff >= 0 ? (
                                <TrendingUp className="w-3.5 h-3.5" />
                              ) : (
                                <TrendingDown className="w-3.5 h-3.5" />
                              )}
                              {formatINR(diff)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-2 pr-4 sm:pr-5 text-right">
                          {!sold && (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => openModal("Update Value", a)}
                              >
                                Update value
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openModal("Sell", a)}
                              >
                                Sell
                              </Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          action === "Add"
            ? "Add asset"
            : action === "Update Value"
            ? `Update valuation · ${assetName}`
            : `Sell asset · ${assetName}`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {action === "Add" && (
            <>
              <Field label="Asset name" required>
                <Input
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="e.g. Nifty 50 Index Fund"
                  required
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Category">
                  <Input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Investments"
                  />
                </Field>
                <Field label="Asset type">
                  <Input
                    value={assetType}
                    onChange={(e) => setAssetType(e.target.value)}
                    placeholder="Equity, Gold, Real Estate"
                  />
                </Field>
              </div>
              <Field label="Location / platform">
                <Input
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  placeholder="e.g. Zerodha Coin"
                />
              </Field>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field
              label={
                action === "Add"
                  ? "Purchase amount"
                  : action === "Update Value"
                  ? "New current value"
                  : "Sale proceeds"
              }
              required
            >
              <MoneyInput value={amount} onValueChange={setAmount} placeholder="0" />
            </Field>
            <Field label="Date" required>
              <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>

          {action !== "Update Value" && (
            <Field
              label={
                action === "Add"
                  ? "Deduct from account"
                  : "Deposit proceeds to account"
              }
              required
            >
              <Select value={account} onChange={(e) => setAccount(e.target.value)}>
                {accounts.map((acc) => (
                  <option key={acc} value={acc}>
                    {acc}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Notes">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Optional details"
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Saving..." : action === "Sell" ? "Confirm sale" : "Save"}
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}
