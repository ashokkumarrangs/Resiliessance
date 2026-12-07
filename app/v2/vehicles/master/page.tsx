"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Car, Edit3, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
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
  ResponsiveModal,
  Select,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { VehicleRouteTabs } from "@/components/v2/rs/VehicleNav";
import { formatDate, formatINR } from "@/lib/v2/format";

interface Vehicle {
  id: string;
  vehicle_name: string;
  registration_number: string;
  vehicle_type: string;
  fuel_type: string;
  initial_odometer: number;
  insurance_expiry: string | null;
  next_service_date: string | null;
  purchase_price?: number | null;
  purchase_date?: string | null;
}

export default function V2VehiclesMasterPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [reg, setReg] = useState("");
  const [vType, setVType] = useState("Car");
  const [fuelType, setFuelType] = useState("Petrol");
  const [initOdo, setInitOdo] = useState("");
  const [insExpiry, setInsExpiry] = useState("");
  const [nextService, setNextService] = useState("");
  const [purchasePrice, setPurchasePrice] = useState<number | "">("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("vehicle_config")
        .select("*")
        .order("vehicle_name");
      if (err) throw err;
      setVehicles(data || []);
    } catch {
      setError(true);
      v2Toast.error("Could not load vehicles");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const openModal = (v?: Vehicle) => {
    if (v) {
      setEditingId(v.id);
      setName(v.vehicle_name);
      setReg(v.registration_number);
      setVType(v.vehicle_type || "Car");
      setFuelType(v.fuel_type || "Petrol");
      setInitOdo(v.initial_odometer != null ? String(v.initial_odometer) : "");
      setInsExpiry(v.insurance_expiry || "");
      setNextService(v.next_service_date || "");
      setPurchasePrice(v.purchase_price ?? "");
      setPurchaseDate(v.purchase_date || "");
    } else {
      setEditingId(null);
      setName("");
      setReg("");
      setVType("Car");
      setFuelType("Petrol");
      setInitOdo("");
      setInsExpiry("");
      setNextService("");
      setPurchasePrice("");
      setPurchaseDate("");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !reg.trim()) {
      v2Toast.error("Vehicle name and registration number are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        vehicle_name: name.trim(),
        registration_number: reg.trim().toUpperCase(),
        vehicle_type: vType,
        fuel_type: fuelType,
        initial_odometer: parseFloat(initOdo) || 0,
        insurance_expiry: insExpiry || null,
        next_service_date: nextService || null,
        purchase_price: typeof purchasePrice === "number" ? purchasePrice : null,
        purchase_date: purchaseDate || null,
      };
      if (editingId) {
        const { error: uErr } = await supabase
          .from("vehicle_config")
          .update(payload)
          .eq("id", editingId);
        if (uErr) throw uErr;
        v2Toast.success("Vehicle updated");
      } else {
        const { error: iErr } = await supabase.from("vehicle_config").insert([payload]);
        if (iErr) throw iErr;
        v2Toast.success("Vehicle added");
      }
      setModalOpen(false);
      await fetchVehicles();
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save vehicle");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await supabase
        .from("vehicle_fuel_logs")
        .delete()
        .eq("vehicle_id", deleteTarget.id);
      const { error: dErr } = await supabase
        .from("vehicle_config")
        .delete()
        .eq("id", deleteTarget.id);
      if (dErr) throw dErr;
      v2Toast.success(`Deleted "${deleteTarget.vehicle_name}"`);
      setDeleteTarget(null);
      await fetchVehicles();
    } catch {
      v2Toast.error("Could not delete vehicle");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="Vehicles"
      breadcrumb="Life"
      actions={
        <Button size="sm" variant="primary" onClick={() => openModal()}>
          <Plus className="w-3.5 h-3.5" />
          Add vehicle
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchVehicles}
    >
      <div className="space-y-4">
        <VehicleRouteTabs />

        {vehicles.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Car className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No vehicles configured</p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => openModal()}>
                Add first vehicle
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {vehicles.map((v) => (
              <Card key={v.id}>
                <CardHeader
                  title={v.vehicle_name}
                  overline={v.registration_number}
                  action={
                    <Pill variant="neutral">
                      {v.vehicle_type} · {v.fuel_type}
                    </Pill>
                  }
                />
                <div className="space-y-1 text-[13px] text-ink-2">
                  <div>
                    Initial odometer:{" "}
                    <span className="font-semibold text-ink tabular-nums">
                      {(v.initial_odometer || 0).toLocaleString("en-IN")} km
                    </span>
                  </div>
                  {v.insurance_expiry && (
                    <div>
                      Insurance expires:{" "}
                      <span className="font-medium text-ink">
                        {formatDate(v.insurance_expiry, { includeYear: true })}
                      </span>
                    </div>
                  )}
                  {v.next_service_date && (
                    <div>
                      Next service:{" "}
                      <span className="font-medium text-ink">
                        {formatDate(v.next_service_date, { includeYear: true })}
                      </span>
                    </div>
                  )}
                  {v.purchase_price ? (
                    <div>Purchase price: {formatINR(v.purchase_price)}</div>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-line-soft">
                  <Button size="sm" variant="secondary" onClick={() => openModal(v)}>
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label={`Delete ${v.vehicle_name}`}
                    onClick={() => setDeleteTarget(v)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit vehicle" : "Add vehicle"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Vehicle name" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Honda City, RE Classic"
                required
              />
            </Field>
            <Field label="Registration number" required>
              <Input
                value={reg}
                onChange={(e) => setReg(e.target.value)}
                placeholder="TN01AB1234"
                required
              />
            </Field>
            <Field label="Type">
              <Select value={vType} onChange={(e) => setVType(e.target.value)}>
                <option value="Car">Car</option>
                <option value="Bike">Bike</option>
                <option value="Scooter">Scooter</option>
                <option value="EV">EV</option>
              </Select>
            </Field>
            <Field label="Fuel type">
              <Select value={fuelType} onChange={(e) => setFuelType(e.target.value)}>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </Select>
            </Field>
            <Field label="Initial odometer (km)">
              <Input
                type="number"
                value={initOdo}
                onChange={(e) => setInitOdo(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Insurance expiry">
              <DateInput
                value={insExpiry}
                onChange={(e) => setInsExpiry(e.target.value)}
              />
            </Field>
            <Field label="Next service date">
              <DateInput
                value={nextService}
                onChange={(e) => setNextService(e.target.value)}
              />
            </Field>
            <Field label="Purchase price (₹)">
              <MoneyInput
                value={purchasePrice}
                onValueChange={setPurchasePrice}
                placeholder="0"
              />
            </Field>
            <Field label="Purchase date">
              <DateInput
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingId ? "Save changes" : "Add vehicle"}
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete vehicle"
        body={
          deleteTarget
            ? `Delete "${deleteTarget.vehicle_name}" and all its logs?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
