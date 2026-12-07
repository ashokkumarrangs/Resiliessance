"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, RotateCcw, Sliders, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  ComponentHistoryRecord,
  useVehicleComponents,
  VehicleComponent,
} from "@/hooks/useVehicleComponents";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  MoneyInput,
  Pill,
  ProgressBar,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { VehicleRouteTabs } from "@/components/v2/rs/VehicleNav";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";

const CATEGORIES = ["Fluids", "Brakes", "Filters", "Electrical", "Tires", "Belts", "Other"];

const PRESETS = [
  { name: "Engine Oil", category: "Fluids", limitOdo: 10000, limitMonths: 6 },
  { name: "Cabin Air Filter", category: "Filters", limitOdo: 20000, limitMonths: 12 },
  { name: "Engine Air Filter", category: "Filters", limitOdo: 20000, limitMonths: 12 },
  { name: "Front Brake Pads", category: "Brakes", limitOdo: 40000, limitMonths: 36 },
  { name: "Tires", category: "Tires", limitOdo: 50000, limitMonths: 60 },
  { name: "Battery", category: "Electrical", limitOdo: 50000, limitMonths: 36 },
];

function ComponentsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlVehicle = searchParams.get("vehicle") || "";

  const {
    getComponents,
    getComponentHistory,
    addComponent,
    updateComponent,
    deleteComponent,
    replaceComponent,
  } = useVehicleComponents();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vehicles, setVehicles] = useState<
    Array<{ id: string; vehicle_name: string; registration_number: string }>
  >([]);
  const [selectedVehicle, setSelectedVehicle] = useState(urlVehicle);
  const [components, setComponents] = useState<VehicleComponent[]>([]);
  const [history, setHistory] = useState<ComponentHistoryRecord[]>([]);
  const [subTab, setSubTab] = useState<"active" | "history">("active");

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingComp, setEditingComp] = useState<VehicleComponent | null>(null);
  const [compName, setCompName] = useState("");
  const [compCategory, setCompCategory] = useState("Fluids");
  const [brandModel, setBrandModel] = useState("");
  const [cost, setCost] = useState<number | "">("");
  const [installedDate, setInstalledDate] = useState(todayISO());
  const [installedOdo, setInstalledOdo] = useState("");
  const [limitOdo, setLimitOdo] = useState("");
  const [limitMonths, setLimitMonths] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Replace modal
  const [replaceTarget, setReplaceTarget] = useState<VehicleComponent | null>(null);
  const [repDate, setRepDate] = useState(todayISO());
  const [repOdo, setRepOdo] = useState("");
  const [repCost, setRepCost] = useState<number | "">("");
  const [repBrand, setRepBrand] = useState("");
  const [repCenter, setRepCenter] = useState("");
  const [repReason, setRepReason] = useState("Scheduled wear");

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<VehicleComponent | null>(null);

  const loadForVehicle = useCallback(
    async (vid: string) => {
      if (!vid) {
        setComponents([]);
        setHistory([]);
        return;
      }
      const [cList, hList] = await Promise.all([
        getComponents(vid),
        getComponentHistory(vid),
      ]);
      setComponents(cList);
      setHistory(hList);
    },
    [getComponents, getComponentHistory]
  );

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data: vData, error: vErr } = await supabase
        .from("vehicle_config")
        .select("id, vehicle_name, registration_number")
        .order("vehicle_name");
      if (vErr) throw vErr;
      const vList = vData || [];
      setVehicles(vList);

      const targetVid =
        urlVehicle && vList.some((v: any) => v.id === urlVehicle)
          ? urlVehicle
          : vList[0]?.id || "";
      setSelectedVehicle(targetVid);
      await loadForVehicle(targetVid);
    } catch {
      setError(true);
      v2Toast.error("Could not load vehicle components");
    } finally {
      setLoading(false);
    }
  }, [loadForVehicle, urlVehicle]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleVehicleChange = async (vid: string) => {
    setSelectedVehicle(vid);
    const p = new URLSearchParams(searchParams.toString());
    if (vid) p.set("vehicle", vid);
    router.replace(`/v2/vehicles/components?${p.toString()}`);
    await loadForVehicle(vid);
  };

  const openAddModal = () => {
    setEditingComp(null);
    setCompName("");
    setCompCategory("Fluids");
    setBrandModel("");
    setCost("");
    setInstalledDate(todayISO());
    setInstalledOdo("");
    setLimitOdo("");
    setLimitMonths("");
    setNotes("");
    setFormOpen(true);
  };

  const openEditModal = (c: VehicleComponent) => {
    setEditingComp(c);
    setCompName(c.component_name);
    setCompCategory(c.category);
    setBrandModel(c.brand_model || "");
    setCost(c.cost || "");
    setInstalledDate(c.installed_date);
    setInstalledOdo(String(c.installed_odometer));
    setLimitOdo(c.limit_odometer != null ? String(c.limit_odometer) : "");
    setLimitMonths(c.limit_months != null ? String(c.limit_months) : "");
    setNotes(c.notes || "");
    setFormOpen(true);
  };

  const handleSaveComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle || !compName.trim() || !installedOdo) {
      v2Toast.error("Component name and installed odometer are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        vehicle_id: selectedVehicle,
        component_name: compName.trim(),
        category: compCategory,
        brand_model: brandModel.trim() || null,
        cost: typeof cost === "number" ? cost : 0,
        notes: notes.trim() || null,
        installed_date: installedDate,
        installed_odometer: parseFloat(installedOdo) || 0,
        limit_odometer: limitOdo ? parseFloat(limitOdo) : null,
        limit_months: limitMonths ? parseInt(limitMonths) : null,
      };
      if (editingComp) {
        await updateComponent(editingComp.id, payload);
        v2Toast.success("Component updated");
      } else {
        await addComponent(payload);
        v2Toast.success("Component added");
      }
      setFormOpen(false);
      await loadForVehicle(selectedVehicle);
    } catch {
      v2Toast.error("Could not save component");
    } finally {
      setSaving(false);
    }
  };

  const handleReplace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replaceTarget || !repOdo) return;
    setSaving(true);
    try {
      await replaceComponent({
        component: replaceTarget,
        replacedDate: repDate,
        replacedOdometer: parseFloat(repOdo) || 0,
        cost: typeof repCost === "number" ? repCost : 0,
        brandModel: repBrand.trim() || null,
        serviceCenter: repCenter.trim() || null,
        replacementReason: repReason,
        notes: null,
      });
      v2Toast.success(`Replaced "${replaceTarget.component_name}"`);
      setReplaceTarget(null);
      await loadForVehicle(selectedVehicle);
    } catch {
      v2Toast.error("Failed to record replacement");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteComponent(deleteTarget.id);
      v2Toast.success("Component deleted");
      setDeleteTarget(null);
      await loadForVehicle(selectedVehicle);
    } catch {
      v2Toast.error("Could not delete component");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="Vehicles"
      breadcrumb="Life"
      actions={
        selectedVehicle && (
          <Button size="sm" variant="primary" onClick={openAddModal}>
            <Plus className="w-3.5 h-3.5" />
            Add component
          </Button>
        )
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadBootstrap}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <VehicleRouteTabs />
          {vehicles.length > 0 && (
            <div className="min-w-[200px]">
              <Select
                value={selectedVehicle}
                onChange={(e) => handleVehicleChange(e.target.value)}
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vehicle_name} ({v.registration_number})
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>

        <SegmentedControl
          value={subTab}
          onChange={setSubTab}
          options={[
            { value: "active", label: "Active parts", count: components.length },
            { value: "history", label: "Replacement history", count: history.length },
          ]}
        />

        {subTab === "active" ? (
          components.length === 0 ? (
            <Card className="py-10 text-center">
              <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
                <Sliders className="w-5 h-5" />
              </div>
              <p className="text-[15px] font-semibold text-ink">No tracked components</p>
              <p className="text-[13px] text-subtle mt-1">
                Track tires, oil, brake pads, and battery lifespan by odometer and age.
              </p>
              {selectedVehicle && (
                <div className="mt-4">
                  <Button size="sm" variant="primary" onClick={openAddModal}>
                    Add component
                  </Button>
                </div>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {components.map((c) => {
                const wearPct = Math.max(
                  0,
                  Math.min(100, 100 - Math.round(c.health?.unifiedHealth ?? 100))
                );
                const status = c.health?.status || "healthy";
                const statusLabel =
                  status === "critical"
                    ? "Critical"
                    : status === "warning"
                    ? "Attention"
                    : "Healthy";
                const pillVariant =
                  status === "critical"
                    ? "err"
                    : status === "warning"
                    ? "warn"
                    : "ok";
                const barVariant =
                  status === "critical"
                    ? "bad"
                    : status === "warning"
                    ? "tol"
                    : "ok";
                const remainingDist =
                  c.limit_odometer != null && c.current_vehicle_odometer != null
                    ? Math.max(
                        0,
                        c.installed_odometer + c.limit_odometer - c.current_vehicle_odometer
                      )
                    : null;

                return (
                  <Card key={c.id}>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15px] font-semibold text-ink">
                            {c.component_name}
                          </h3>
                          <Pill variant={pillVariant}>{statusLabel}</Pill>
                        </div>
                        <p className="text-[12px] text-subtle mt-0.5">
                          {c.category}
                          {c.brand_model ? ` · ${c.brand_model}` : ""}
                          {c.cost > 0 ? ` · ${formatINR(c.cost)}` : ""}
                        </p>
                      </div>
                      <span className="text-[13px] font-bold text-ink tabular-nums">
                        {wearPct}% wear
                      </span>
                    </div>

                    <ProgressBar value={wearPct} variant={barVariant} size="lg" />

                    <div className="flex flex-wrap justify-between text-[12px] text-subtle mt-2 tabular-nums">
                      <span>
                        Installed: {formatDate(c.installed_date, { includeYear: true })} @{" "}
                        {c.installed_odometer.toLocaleString("en-IN")} km
                      </span>
                      {remainingDist != null && (
                        <span>
                          {Math.round(remainingDist).toLocaleString("en-IN")} km left
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-line-soft">
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setReplaceTarget(c);
                            setRepDate(todayISO());
                            setRepOdo(String(c.current_vehicle_odometer || c.installed_odometer));
                            setRepCost(c.cost || "");
                            setRepBrand(c.brand_model || "");
                            setRepCenter("");
                          }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Replace
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openEditModal(c)}>
                          Edit
                        </Button>
                      </div>
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label={`Delete ${c.component_name}`}
                        onClick={() => setDeleteTarget(c)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )
        ) : history.length === 0 ? (
          <Card className="py-10 text-center">
            <p className="text-[14px] font-semibold text-ink">No replacement history</p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Replaced parts" overline={`${history.length} records`} />
            </div>
            <div className="divide-y divide-line-soft">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div>
                    <div className="font-semibold text-ink">
                      {h.component_name}
                      {h.brand_model ? ` (${h.brand_model})` : ""}
                    </div>
                    <div className="text-[12px] text-subtle">
                      Replaced {formatDate(h.replaced_date, { includeYear: true })} ·{" "}
                      {h.distance_traveled.toLocaleString("en-IN")} km ·{" "}
                      {h.months_in_service} mo
                    </div>
                  </div>
                  <span className="font-semibold tabular-nums text-ink">
                    {formatINR(h.cost)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Add/Edit component modal */}
      <ResponsiveModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingComp ? "Edit component" : "Add component"}
      >
        <form onSubmit={handleSaveComp} className="space-y-3.5">
          {!editingComp && (
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <Button
                  key={p.name}
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCompName(p.name);
                    setCompCategory(p.category);
                    setLimitOdo(String(p.limitOdo));
                    setLimitMonths(String(p.limitMonths));
                  }}
                >
                  {p.name}
                </Button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Component name" required>
              <Input
                value={compName}
                onChange={(e) => setCompName(e.target.value)}
                required
              />
            </Field>
            <Field label="Category">
              <Select
                value={compCategory}
                onChange={(e) => setCompCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Brand / Spec">
              <Input
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="e.g. Mobil1 5W-30"
              />
            </Field>
            <Field label="Cost (₹)">
              <MoneyInput value={cost} onValueChange={setCost} placeholder="0" />
            </Field>
            <Field label="Installed date" required>
              <DateInput
                value={installedDate}
                onChange={(e) => setInstalledDate(e.target.value)}
              />
            </Field>
            <Field label="Installed odometer (km)" required>
              <Input
                type="number"
                value={installedOdo}
                onChange={(e) => setInstalledOdo(e.target.value)}
                required
              />
            </Field>
            <Field label="Life limit (km)">
              <Input
                type="number"
                value={limitOdo}
                onChange={(e) => setLimitOdo(e.target.value)}
                placeholder="10000"
              />
            </Field>
            <Field label="Life limit (months)">
              <Input
                type="number"
                value={limitMonths}
                onChange={(e) => setLimitMonths(e.target.value)}
                placeholder="12"
              />
            </Field>
          </div>

          <Field label="Notes">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save component
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Replace modal */}
      <ResponsiveModal
        open={!!replaceTarget}
        onClose={() => setReplaceTarget(null)}
        title={replaceTarget ? `Replace · ${replaceTarget.component_name}` : "Replace"}
      >
        <form onSubmit={handleReplace} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Replacement date" required>
              <DateInput value={repDate} onChange={(e) => setRepDate(e.target.value)} />
            </Field>
            <Field label="Odometer at replacement" required>
              <Input
                type="number"
                value={repOdo}
                onChange={(e) => setRepOdo(e.target.value)}
                required
              />
            </Field>
            <Field label="New part cost (₹)">
              <MoneyInput value={repCost} onValueChange={setRepCost} placeholder="0" />
            </Field>
            <Field label="New brand / model">
              <Input
                value={repBrand}
                onChange={(e) => setRepBrand(e.target.value)}
              />
            </Field>
            <Field label="Service center">
              <Input
                value={repCenter}
                onChange={(e) => setRepCenter(e.target.value)}
              />
            </Field>
            <Field label="Reason">
              <Input
                value={repReason}
                onChange={(e) => setRepReason(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setReplaceTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Confirm replacement
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete component"
        body={
          deleteTarget
            ? `Delete tracked component "${deleteTarget.component_name}"?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}

export default function V2VehiclesComponentsPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading components...</div>}>
      <ComponentsInner />
    </Suspense>
  );
}
