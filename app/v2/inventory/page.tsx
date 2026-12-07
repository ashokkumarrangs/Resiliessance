"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRightLeft,
  ChevronRight,
  FolderPlus,
  Heart,
  Package,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Wrench,
} from "lucide-react";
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
  ResponsiveModal,
  SegmentedControl,
  Select,
  Textarea,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";

type ViewMode = "browse" | "lending" | "warranties" | "maintenance" | "wishlist";

interface LocationRow {
  id: string;
  name: string;
  parent_id: string | null;
  icon: string | null;
  type: string;
}

interface ItemRow {
  id: string;
  name: string;
  location_id: string | null;
  quantity: number;
  category: string | null;
  notes: string | null;
  origin_type: "bought" | "gifted_in" | "borrowed";
  origin_person: string | null;
  acquired_date: string | null;
  purchase_price: number | null;
  condition: string;
  status: "active" | "lent_out" | "retired";
  lent_to_person: string | null;
  lent_date: string | null;
  return_due_date: string | null;
  warranty_provider?: string | null;
  warranty_expiry_date?: string | null;
}

interface WishlistRow {
  id: string;
  name: string;
  estimated_price: number | null;
  priority: "high" | "medium" | "low";
  category: string | null;
  notes: string | null;
  url: string | null;
}

interface MaintenanceRow {
  id: string;
  item_id: string;
  task_name: string;
  frequency_value: number;
  frequency_unit: string;
  next_due_at: string;
  inventory_items?: { name: string; status: string } | null;
}

function getDaysLeft(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  const today = new Date(`${todayISO()}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function InventoryInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramView = (searchParams.get("view") || "browse").toLowerCase();
  const view: ViewMode = (
    ["browse", "lending", "warranties", "maintenance", "wishlist"].includes(paramView)
      ? paramView
      : "browse"
  ) as ViewMode;

  const setView = (next: ViewMode) => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("view", next);
    router.replace(`/v2/inventory?${p.toString()}`);
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [locations, setLocations] = useState<LocationRow[]>([]);
  const [currentLocId, setCurrentLocId] = useState<string | null>(null);
  const [items, setItems] = useState<ItemRow[]>([]);
  const [wishlist, setWishlist] = useState<WishlistRow[]>([]);
  const [maintList, setMaintList] = useState<MaintenanceRow[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [saving, setSaving] = useState(false);

  // Add Location modal
  const [locOpen, setLocOpen] = useState(false);
  const [locName, setLocName] = useState("");
  const [locIcon, setLocIcon] = useState("📦");

  // Add Item modal
  const [itemOpen, setItemOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [itemCat, setItemCat] = useState("");
  const [itemPrice, setItemPrice] = useState<number | "">("");
  const [itemLocId, setItemLocId] = useState("");
  const [itemOrigin, setItemOrigin] = useState<"bought" | "gifted_in" | "borrowed">("bought");
  const [itemOriginPerson, setItemOriginPerson] = useState("");
  const [itemDate, setItemDate] = useState(todayISO());
  const [itemWarranty, setItemWarranty] = useState("");
  const [itemNotes, setItemNotes] = useState("");

  // Lend modal
  const [lendTarget, setLendTarget] = useState<ItemRow | null>(null);
  const [lendPerson, setLendPerson] = useState("");
  const [lendDue, setLendDue] = useState("");

  // Wishlist modal
  const [wishOpen, setWishOpen] = useState(false);
  const [wishName, setWishName] = useState("");
  const [wishPrice, setWishPrice] = useState<number | "">("");
  const [wishPriority, setWishPriority] = useState<"high" | "medium" | "low">("medium");
  const [wishCat, setWishCat] = useState("");
  const [wishNotes, setWishNotes] = useState("");

  // Delete confirm
  const [deleteItem, setDeleteItem] = useState<ItemRow | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [
        { data: locs, error: lErr },
        { data: itms, error: iErr },
        { data: wish },
        { data: maint },
      ] = await Promise.all([
        supabase.from("inventory_locations").select("*").order("name"),
        supabase.from("inventory_items").select("*").order("name"),
        supabase
          .from("inventory_wishlist")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("asset_maintenance_schedules")
          .select("*, inventory_items(name, status)")
          .order("next_due_at", { ascending: true }),
      ]);
      if (lErr) throw lErr;
      if (iErr) throw iErr;

      setLocations(locs || []);
      setItems(itms || []);
      setWishlist(wish || []);
      setMaintList(
        (maint || []).filter((m: any) => m.inventory_items?.status === "active")
      );
    } catch {
      setError(true);
      v2Toast.error("Could not load inventory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const locMap = useMemo(
    () => new Map(locations.map((l) => [l.id, l])),
    [locations]
  );

  const breadcrumbChain = useMemo(() => {
    const chain: LocationRow[] = [];
    let cur = currentLocId ? locMap.get(currentLocId) : undefined;
    while (cur) {
      chain.unshift(cur);
      cur = cur.parent_id ? locMap.get(cur.parent_id) : undefined;
    }
    return chain;
  }, [currentLocId, locMap]);

  const childLocations = useMemo(
    () => locations.filter((l) => l.parent_id === currentLocId),
    [locations, currentLocId]
  );

  const activeItems = useMemo(
    () => items.filter((i) => i.status === "active"),
    [items]
  );
  const lentItems = useMemo(
    () => items.filter((i) => i.status === "lent_out" || (i.origin_type === "borrowed" && i.status === "active")),
    [items]
  );
  const warrantyItems = useMemo(
    () =>
      activeItems
        .filter((i) => Boolean(i.warranty_expiry_date))
        .sort((a, b) =>
          (a.warranty_expiry_date || "").localeCompare(b.warranty_expiry_date || "")
        ),
    [activeItems]
  );

  const browseItems = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (q) {
      return activeItems.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.category || "").toLowerCase().includes(q) ||
          (i.notes || "").toLowerCase().includes(q)
      );
    }
    return activeItems.filter((i) => i.location_id === currentLocId);
  }, [activeItems, currentLocId, searchQ]);

  const handleAddLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!locName.trim()) return;
    setSaving(true);
    try {
      const { error: err } = await supabase.from("inventory_locations").insert({
        name: locName.trim(),
        icon: locIcon || "📦",
        parent_id: currentLocId,
        type: "room",
      });
      if (err) throw err;
      v2Toast.success(`Added location "${locName.trim()}"`);
      setLocName("");
      setLocOpen(false);
      await loadData();
    } catch {
      v2Toast.error("Could not create location");
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    setSaving(true);
    try {
      const { error: err } = await supabase.from("inventory_items").insert({
        name: itemName.trim(),
        location_id: itemLocId || currentLocId,
        quantity: 1,
        category: itemCat.trim() || null,
        origin_type: itemOrigin,
        origin_person: itemOriginPerson.trim() || null,
        acquired_date: itemDate || null,
        purchase_price: typeof itemPrice === "number" ? itemPrice : null,
        condition: "good",
        status: "active",
        warranty_expiry_date: itemWarranty || null,
        notes: itemNotes.trim() || null,
      });
      if (err) throw err;
      v2Toast.success(`Added "${itemName.trim()}"`);
      setItemOpen(false);
      setItemName("");
      setItemCat("");
      setItemPrice("");
      setItemWarranty("");
      setItemNotes("");
      await loadData();
    } catch {
      v2Toast.error("Could not add item");
    } finally {
      setSaving(false);
    }
  };

  const handleLendItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lendTarget || !lendPerson.trim()) return;
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from("inventory_items")
        .update({
          status: "lent_out",
          lent_to_person: lendPerson.trim(),
          lent_date: todayISO(),
          return_due_date: lendDue || null,
        })
        .eq("id", lendTarget.id);
      if (err) throw err;
      v2Toast.success(`Marked "${lendTarget.name}" lent to ${lendPerson.trim()}`);
      setLendTarget(null);
      setLendPerson("");
      setLendDue("");
      await loadData();
    } catch {
      v2Toast.error("Could not update lending status");
    } finally {
      setSaving(false);
    }
  };

  const handleMarkReturned = async (item: ItemRow) => {
    await supabase
      .from("inventory_items")
      .update({ status: "active", lent_to_person: null, lent_date: null, return_due_date: null })
      .eq("id", item.id);
    v2Toast.success(`"${item.name}" marked returned`);
    await loadData();
  };

  const handleAddWishlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishName.trim()) return;
    setSaving(true);
    try {
      const { error: err } = await supabase.from("inventory_wishlist").insert({
        name: wishName.trim(),
        estimated_price: typeof wishPrice === "number" ? wishPrice : null,
        priority: wishPriority,
        category: wishCat.trim() || null,
        notes: wishNotes.trim() || null,
      });
      if (err) throw err;
      v2Toast.success(`Added "${wishName.trim()}" to wishlist`);
      setWishOpen(false);
      setWishName("");
      setWishPrice("");
      setWishCat("");
      setWishNotes("");
      await loadData();
    } catch {
      v2Toast.error("Could not add wishlist item");
    } finally {
      setSaving(false);
    }
  };

  const handleAcquireWishlist = async (w: WishlistRow) => {
    await supabase.from("inventory_items").insert({
      name: w.name,
      location_id: currentLocId || locations[0]?.id || null,
      quantity: 1,
      category: w.category,
      origin_type: "bought",
      acquired_date: todayISO(),
      purchase_price: w.estimated_price,
      condition: "new",
      status: "active",
      notes: w.notes,
    });
    await supabase.from("inventory_wishlist").delete().eq("id", w.id);
    v2Toast.success(`Acquired "${w.name}" and added to inventory`);
    await loadData();
  };

  const handleCompleteMaint = async (m: MaintenanceRow) => {
    const nextDate = new Date(`${todayISO()}T00:00:00`);
    if (m.frequency_unit === "days") nextDate.setDate(nextDate.getDate() + m.frequency_value);
    else if (m.frequency_unit === "weeks") nextDate.setDate(nextDate.getDate() + m.frequency_value * 7);
    else if (m.frequency_unit === "years") nextDate.setFullYear(nextDate.getFullYear() + m.frequency_value);
    else nextDate.setMonth(nextDate.getMonth() + m.frequency_value);

    const nextStr = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}-${String(
      nextDate.getDate()
    ).padStart(2, "0")}`;

    await Promise.all([
      supabase.from("asset_maintenance_logs").insert({
        item_id: m.item_id,
        schedule_id: m.id,
        performed_at: todayISO(),
      }),
      supabase
        .from("asset_maintenance_schedules")
        .update({ next_due_at: nextStr })
        .eq("id", m.id),
    ]);
    v2Toast.success(`Completed "${m.task_name}". Next due ${formatDate(nextStr)}`);
    await loadData();
  };

  const handleDeleteItem = async () => {
    if (!deleteItem) return;
    setSaving(true);
    try {
      await supabase.from("inventory_items").delete().eq("id", deleteItem.id);
      v2Toast.success(`Deleted "${deleteItem.name}"`);
      setDeleteItem(null);
      await loadData();
    } catch {
      v2Toast.error("Failed to delete item");
    } finally {
      setSaving(false);
    }
  };

  const totalValue = useMemo(
    () =>
      activeItems.reduce(
        (s, i) => s + (Number(i.purchase_price) || 0) * (i.quantity || 1),
        0
      ),
    [activeItems]
  );

  return (
    <V2Page
      title="Inventory"
      breadcrumb="Life"
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setLocOpen(true)}>
            <FolderPlus className="w-3.5 h-3.5" />
            New space
          </Button>
          {view === "wishlist" ? (
            <Button size="sm" variant="primary" onClick={() => setWishOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Add wish
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setItemLocId(currentLocId || locations[0]?.id || "");
                setItemOpen(true);
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Add item
            </Button>
          )}
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <SegmentedControl
          value={view}
          onChange={setView}
          aria-label="Inventory sections"
          options={[
            { value: "browse", label: "Browse", count: activeItems.length },
            { value: "lending", label: "Lending", count: lentItems.length },
            { value: "warranties", label: "Warranties", count: warrantyItems.length },
            { value: "maintenance", label: "Maintenance", count: maintList.length },
            { value: "wishlist", label: "Wishlist", count: wishlist.length },
          ]}
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Active items" value={activeItems.length} />
          <KpiTile label="Estimated value" value={formatINR(totalValue)} />
          <KpiTile label="Lent / Borrowed" value={lentItems.length} />
          <KpiTile label="Wishlist items" value={wishlist.length} />
        </div>

        {view === "browse" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Location breadcrumbs */}
              <div className="flex items-center gap-1.5 flex-wrap text-[13px]">
                <button
                  type="button"
                  onClick={() => setCurrentLocId(null)}
                  className="font-semibold text-brand-ink bg-transparent border-0 p-0 cursor-pointer hover:underline"
                >
                  All spaces
                </button>
                {breadcrumbChain.map((loc) => (
                  <React.Fragment key={loc.id}>
                    <ChevronRight className="w-3.5 h-3.5 text-subtle" />
                    <button
                      type="button"
                      onClick={() => setCurrentLocId(loc.id)}
                      className="font-semibold text-ink bg-transparent border-0 p-0 cursor-pointer hover:underline"
                    >
                      {loc.icon} {loc.name}
                    </button>
                  </React.Fragment>
                ))}
                {currentLocId && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setCurrentLocId(locMap.get(currentLocId)?.parent_id || null)
                    }
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Up
                  </Button>
                )}
              </div>

              <div className="w-full sm:w-[260px]">
                <Input
                  leading={<Search className="w-4 h-4" />}
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search all inventory..."
                />
              </div>
            </div>

            {!searchQ && childLocations.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {childLocations.map((loc) => {
                  const count = activeItems.filter((i) => i.location_id === loc.id).length;
                  return (
                    <Card
                      key={loc.id}
                      clickable
                      onClick={() => setCurrentLocId(loc.id)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[18px] leading-none mb-1">{loc.icon || "📦"}</div>
                        <div className="text-[14px] font-semibold text-ink truncate">
                          {loc.name}
                        </div>
                        <div className="text-[12px] text-subtle">{count} items</div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-subtle shrink-0" />
                    </Card>
                  );
                })}
              </div>
            )}

            {browseItems.length === 0 ? (
              <Card className="py-10 text-center">
                <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
                  <Package className="w-5 h-5" />
                </div>
                <p className="text-[14px] font-semibold text-ink">
                  {searchQ ? "No matching items" : "No items directly in this space"}
                </p>
              </Card>
            ) : (
              <Card padding="none">
                <div className="divide-y divide-line-soft">
                  {browseItems.map((it) => (
                    <div
                      key={it.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-ink">{it.name}</span>
                          {it.category && <Pill variant="neutral">{it.category}</Pill>}
                          {it.purchase_price ? (
                            <Pill variant="acc">{formatINR(it.purchase_price)}</Pill>
                          ) : null}
                        </div>
                        <div className="text-[11px] text-subtle mt-0.5">
                          {it.location_id && locMap.get(it.location_id)?.name
                            ? `${locMap.get(it.location_id)?.name} · `
                            : ""}
                          {it.acquired_date ? formatDate(it.acquired_date, { includeYear: true }) : "Active"}
                          {it.notes ? ` · ${it.notes}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setLendTarget(it)}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          Lend
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          aria-label={`Delete ${it.name}`}
                          onClick={() => setDeleteItem(it)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        )}

        {view === "lending" && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Lent & borrowed" overline={`${lentItems.length} tracked`} />
            </div>
            {lentItems.length === 0 ? (
              <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle">
                No items currently lent out or borrowed.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {lentItems.map((it) => (
                  <div
                    key={it.id}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{it.name}</span>
                        <Pill variant={it.status === "lent_out" ? "warn" : "acc"}>
                          {it.status === "lent_out"
                            ? `Lent to ${it.lent_to_person}`
                            : `Borrowed from ${it.origin_person || "someone"}`}
                        </Pill>
                      </div>
                      {it.return_due_date && (
                        <div className="text-[11px] text-subtle mt-0.5">
                          Due back {formatDate(it.return_due_date)}
                        </div>
                      )}
                    </div>
                    {it.status === "lent_out" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleMarkReturned(it)}
                      >
                        Mark returned
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {view === "warranties" && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Warranties" overline={`${warrantyItems.length} active`} />
            </div>
            {warrantyItems.length === 0 ? (
              <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" />
                No items have a warranty expiry date yet.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {warrantyItems.map((it) => {
                  const days = getDaysLeft(it.warranty_expiry_date);
                  const expired = days !== null && days < 0;
                  const soon = days !== null && days >= 0 && days <= 30;
                  return (
                    <div
                      key={it.id}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <div>
                        <div className="font-semibold text-ink">{it.name}</div>
                        <div className="text-[11px] text-subtle">
                          Expires{" "}
                          {formatDate(it.warranty_expiry_date, { includeYear: true })}
                          {it.warranty_provider ? ` · ${it.warranty_provider}` : ""}
                        </div>
                      </div>
                      <Pill variant={expired ? "err" : soon ? "warn" : "ok"}>
                        {expired
                          ? "Expired"
                          : days !== null
                          ? `${days}d left`
                          : "Covered"}
                      </Pill>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {view === "maintenance" && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader
                title="Maintenance schedules"
                overline={`${maintList.length} upcoming`}
              />
            </div>
            {maintList.length === 0 ? (
              <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
                <Wrench className="w-4 h-4" />
                No maintenance schedules configured yet.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {maintList.map((m) => {
                  const days = getDaysLeft(m.next_due_at);
                  return (
                    <div
                      key={m.id}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <div>
                        <div className="font-semibold text-ink">
                          {m.inventory_items?.name}: {m.task_name}
                        </div>
                        <div className="text-[11px] text-subtle">
                          Due {formatDate(m.next_due_at, { includeYear: true })} · Every{" "}
                          {m.frequency_value} {m.frequency_unit}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Pill variant={days !== null && days < 0 ? "err" : "neutral"}>
                          {days !== null && days < 0 ? "Overdue" : `${days}d`}
                        </Pill>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleCompleteMaint(m)}
                        >
                          Done
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}

        {view === "wishlist" && (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Wishlist" overline={`${wishlist.length} planned`} />
            </div>
            {wishlist.length === 0 ? (
              <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
                <Heart className="w-4 h-4" />
                Wishlist is empty.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {wishlist.map((w) => (
                  <div
                    key={w.id}
                    className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-ink">{w.name}</span>
                        <Pill
                          variant={
                            w.priority === "high"
                              ? "err"
                              : w.priority === "medium"
                              ? "warn"
                              : "neutral"
                          }
                        >
                          {w.priority}
                        </Pill>
                        {w.estimated_price ? (
                          <Pill variant="acc">{formatINR(w.estimated_price)}</Pill>
                        ) : null}
                      </div>
                      {w.notes && (
                        <div className="text-[11px] text-subtle mt-0.5">{w.notes}</div>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleAcquireWishlist(w)}
                    >
                      Acquire
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Modals */}
      <ResponsiveModal
        open={locOpen}
        onClose={() => setLocOpen(false)}
        title="New storage space"
      >
        <form onSubmit={handleAddLocation} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-3">
            <Field label="Icon">
              <Input value={locIcon} onChange={(e) => setLocIcon(e.target.value)} />
            </Field>
            <Field label="Space name" className="col-span-2" required>
              <Input
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g. Study Desk, Garage"
                required
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setLocOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create space
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={itemOpen}
        onClose={() => setItemOpen(false)}
        title="Add inventory item"
      >
        <form onSubmit={handleAddItem} className="space-y-3.5">
          <Field label="Item name" required>
            <Input
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Space">
              <Select
                value={itemLocId}
                onChange={(e) => setItemLocId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.icon} {l.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category">
              <Input
                value={itemCat}
                onChange={(e) => setItemCat(e.target.value)}
                placeholder="Electronics, Tools..."
              />
            </Field>
            <Field label="Origin">
              <Select
                value={itemOrigin}
                onChange={(e) => setItemOrigin(e.target.value as any)}
              >
                <option value="bought">Bought</option>
                <option value="gifted_in">Gifted</option>
                <option value="borrowed">Borrowed</option>
              </Select>
            </Field>
            <Field label="Price (₹)">
              <MoneyInput
                value={itemPrice}
                onValueChange={setItemPrice}
                placeholder="0"
              />
            </Field>
            <Field label="Acquired date">
              <DateInput
                value={itemDate}
                onChange={(e) => setItemDate(e.target.value)}
              />
            </Field>
            <Field label="Warranty expiry">
              <DateInput
                value={itemWarranty}
                onChange={(e) => setItemWarranty(e.target.value)}
              />
            </Field>
          </div>
          {itemOrigin !== "bought" && (
            <Field label="From person">
              <Input
                value={itemOriginPerson}
                onChange={(e) => setItemOriginPerson(e.target.value)}
              />
            </Field>
          )}
          <Field label="Notes">
            <Textarea
              value={itemNotes}
              onChange={(e) => setItemNotes(e.target.value)}
              rows={2}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setItemOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save item
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={!!lendTarget}
        onClose={() => setLendTarget(null)}
        title={lendTarget ? `Lend · ${lendTarget.name}` : "Lend item"}
      >
        <form onSubmit={handleLendItem} className="space-y-3.5">
          <Field label="Lent to (person)" required>
            <Input
              value={lendPerson}
              onChange={(e) => setLendPerson(e.target.value)}
              placeholder="Name"
              required
            />
          </Field>
          <Field label="Return due date">
            <DateInput value={lendDue} onChange={(e) => setLendDue(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setLendTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Confirm lend
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={wishOpen}
        onClose={() => setWishOpen(false)}
        title="Add to wishlist"
      >
        <form onSubmit={handleAddWishlist} className="space-y-3.5">
          <Field label="Item name" required>
            <Input
              value={wishName}
              onChange={(e) => setWishName(e.target.value)}
              required
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Estimated price (₹)">
              <MoneyInput
                value={wishPrice}
                onValueChange={setWishPrice}
                placeholder="0"
              />
            </Field>
            <Field label="Priority">
              <Select
                value={wishPriority}
                onChange={(e) => setWishPriority(e.target.value as any)}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </Field>
          </div>
          <Field label="Category">
            <Input value={wishCat} onChange={(e) => setWishCat(e.target.value)} />
          </Field>
          <Field label="Notes">
            <Textarea
              value={wishNotes}
              onChange={(e) => setWishNotes(e.target.value)}
              rows={2}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setWishOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save wish
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleDeleteItem}
        title="Delete inventory item"
        body={deleteItem ? `Delete "${deleteItem.name}" permanently?` : ""}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}

export default function V2InventoryPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading inventory...</div>}>
      <InventoryInner />
    </Suspense>
  );
}
