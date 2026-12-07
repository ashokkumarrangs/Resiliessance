"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, Fuel, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { financeService } from "@/lib/services/finance";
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
  Select,
  Switch,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { VehicleRouteTabs } from "@/components/v2/rs/VehicleNav";
import { formatDate, formatINR, formatTime12h, todayISO } from "@/lib/v2/format";

interface Vehicle {
  id: string;
  vehicle_name: string;
  registration_number: string;
  initial_odometer: number;
}

interface FuelLog {
  id: string;
  vehicle_id: string;
  date: string;
  time?: string | null;
  odometer: number;
  liters: number;
  amount: number;
  station: string | null;
  full_tank: boolean;
  mileage: number | null;
  full_tank_mileage: number | null;
}

function FuelInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlVehicle = searchParams.get("vehicle") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState(urlVehicle);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [logs, setLogs] = useState<FuelLog[]>([]);

  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [odometer, setOdometer] = useState("");
  const [liters, setLiters] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [station, setStation] = useState("");
  const [fullTank, setFullTank] = useState(true);
  const [recordExpense, setRecordExpense] = useState(false);
  const [account, setAccount] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: vData, error: vErr }, { data: aData }] = await Promise.all([
        supabase
          .from("vehicle_config")
          .select("id, vehicle_name, registration_number, initial_odometer")
          .order("vehicle_name"),
        supabase.from("liquidity").select("account_name").order("account_name"),
      ]);
      if (vErr) throw vErr;
      const vList = vData || [];
      setVehicles(vList);

      const targetVeh =
        urlVehicle && vList.some((v: any) => v.id === urlVehicle)
          ? urlVehicle
          : vList[0]?.id || "";
      setSelectedVehicle(targetVeh);

      const accList = (aData || []).map((a: any) => a.account_name);
      setAccounts(accList);
      if (accList.length > 0 && !account) setAccount(accList[0]);

      if (targetVeh) {
        const { data: fLogs } = await supabase
          .from("vehicle_fuel_logs")
          .select("*")
          .eq("vehicle_id", targetVeh)
          .order("date", { ascending: false })
          .order("odometer", { ascending: false })
          .limit(30);
        setLogs(fLogs || []);
      } else {
        setLogs([]);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load fuel logs");
    } finally {
      setLoading(false);
    }
  }, [account, urlVehicle]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleVehicleChange = async (vid: string) => {
    setSelectedVehicle(vid);
    const p = new URLSearchParams(searchParams.toString());
    if (vid) p.set("vehicle", vid);
    router.replace(`/v2/vehicles/fuel?${p.toString()}`);
    const { data } = await supabase
      .from("vehicle_fuel_logs")
      .select("*")
      .eq("vehicle_id", vid)
      .order("date", { ascending: false })
      .order("odometer", { ascending: false })
      .limit(30);
    setLogs(data || []);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const odo = parseFloat(odometer);
    const lit = parseFloat(liters);
    const amt = typeof amount === "number" ? amount : 0;

    if (!selectedVehicle || Number.isNaN(odo) || Number.isNaN(lit) || amt <= 0) {
      v2Toast.error("Enter odometer, liters, and amount");
      return;
    }

    setSaving(true);
    try {
      const [{ data: lastLog }, { data: lastFt }] = await Promise.all([
        supabase
          .from("vehicle_fuel_logs")
          .select("odometer, full_tank")
          .eq("vehicle_id", selectedVehicle)
          .order("odometer", { ascending: false })
          .limit(1),
        supabase
          .from("vehicle_fuel_logs")
          .select("odometer")
          .eq("vehicle_id", selectedVehicle)
          .eq("full_tank", true)
          .order("odometer", { ascending: false })
          .limit(1),
      ]);

      const veh = vehicles.find((v) => v.id === selectedVehicle);
      const initOdo = veh?.initial_odometer || 0;
      const prevOdo = lastLog?.[0]?.odometer ?? initOdo;
      if (odo < prevOdo && prevOdo !== 0) {
        v2Toast.error(`Odometer cannot be lower than previous reading (${prevOdo})`);
        setSaving(false);
        return;
      }

      const tripDist = odo - prevOdo;
      const reserveMileage =
        tripDist > 0 && lit > 0 ? Number((tripDist / lit).toFixed(2)) : 0;

      let ftMileage: number | null = null;
      if (fullTank) {
        const ftOdo = lastFt?.[0]?.odometer ?? initOdo;
        const { data: cycleLogs } = await supabase
          .from("vehicle_fuel_logs")
          .select("odometer, liters")
          .eq("vehicle_id", selectedVehicle)
          .gt("odometer", ftOdo);
        const ftDist = odo - ftOdo;
        const cycleLiters =
          (cycleLogs || []).reduce((s: number, l: any) => s + (l.liters || 0), 0) +
          lit;
        if (ftDist > 0 && cycleLiters > 0) {
          ftMileage = Number((ftDist / cycleLiters).toFixed(2));
        }
      }

      let linkedExpId: number | null = null;
      if (recordExpense && account) {
        linkedExpId = await financeService.createLinkedExpense({
          date,
          time,
          amount: amt,
          account,
          category: "Vehicles",
          subcategory: "Fuel",
          particular: `Fuel: ${veh?.vehicle_name || "Vehicle"}`,
          vendor: station.trim(),
          notes: `${lit}L @ ${station.trim() || "Fuel station"}`,
          tags: ["vehicle", "fuel"],
        });
      }

      const { error: insErr } = await supabase.from("vehicle_fuel_logs").insert([
        {
          vehicle_id: selectedVehicle,
          date,
          time,
          odometer: odo,
          liters: lit,
          amount: amt,
          station: station.trim() || null,
          full_tank: fullTank,
          mileage: reserveMileage,
          full_tank_mileage: ftMileage,
          expense_id: linkedExpId,
        },
      ]);
      if (insErr) throw insErr;

      v2Toast.success("Fuel fill logged");
      setOdometer("");
      setLiters("");
      setAmount("");
      setStation("");
      await handleVehicleChange(selectedVehicle);
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to log fuel");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    const { error: dErr } = await supabase
      .from("vehicle_fuel_logs")
      .delete()
      .eq("id", id);
    if (dErr) {
      v2Toast.error("Could not delete fuel log");
    } else {
      v2Toast.success("Fuel log removed");
      setLogs((prev) => prev.filter((l) => l.id !== id));
    }
  };

  const summary = useMemo(() => {
    const totalSpend = logs.reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const totalLiters = logs.reduce((s, l) => s + (Number(l.liters) || 0), 0);
    const validEff = logs
      .map((l) => l.full_tank_mileage || l.mileage)
      .filter((x): x is number => typeof x === "number" && x > 0);
    const avgEff =
      validEff.length > 0
        ? (validEff.reduce((s, x) => s + x, 0) / validEff.length).toFixed(1)
        : "—";
    const latestOdo = logs[0]?.odometer ?? vehicles.find((v) => v.id === selectedVehicle)?.initial_odometer ?? 0;
    return { totalSpend, totalLiters: totalLiters.toFixed(1), avgEff, latestOdo };
  }, [logs, vehicles, selectedVehicle]);

  return (
    <V2Page
      title="Vehicles"
      breadcrumb="Life"
      actions={
        <Button
          size="sm"
          variant="secondary"
          onClick={() => router.push("/v2/vehicles/master")}
        >
          Manage vehicles
        </Button>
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
                aria-label="Select vehicle"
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

        {vehicles.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Car className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No vehicles added yet</p>
            <p className="text-[13px] text-subtle mt-1">
              Add a car or bike in Vehicles to log fuel, service, and component health.
            </p>
            <div className="mt-4">
              <Button
                size="sm"
                variant="primary"
                onClick={() => router.push("/v2/vehicles/master")}
              >
                Add vehicle
              </Button>
            </div>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <KpiTile label="Latest odometer" value={`${summary.latestOdo.toLocaleString("en-IN")} km`} />
              <KpiTile label="Avg efficiency" value={`${summary.avgEff} km/L`} />
              <KpiTile label="Recent fuel spend" value={formatINR(summary.totalSpend)} />
              <KpiTile label="Fuel logged" value={`${summary.totalLiters} L`} />
            </div>

            <Card>
              <CardHeader title="Log fuel fill" overline="Odometer & Cost" />
              <form onSubmit={handleSave} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <Field label="Odometer (km)" required>
                    <Input
                      type="number"
                      step="any"
                      value={odometer}
                      onChange={(e) => setOdometer(e.target.value)}
                      placeholder={`> ${summary.latestOdo}`}
                      required
                    />
                  </Field>
                  <Field label="Liters" required>
                    <Input
                      type="number"
                      step="0.01"
                      value={liters}
                      onChange={(e) => setLiters(e.target.value)}
                      placeholder="0.00"
                      required
                    />
                  </Field>
                  <Field label="Total cost (₹)" required>
                    <MoneyInput
                      value={amount}
                      onValueChange={setAmount}
                      placeholder="0"
                    />
                  </Field>
                  <Field label="Station">
                    <Input
                      value={station}
                      onChange={(e) => setStation(e.target.value)}
                      placeholder="Shell, IOCL..."
                    />
                  </Field>
                  <Field label="Date" required>
                    <DateInput
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </Field>
                  <Field label="Time">
                    <TimeInput
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <Switch
                    checked={fullTank}
                    onCheckedChange={setFullTank}
                    label="Full tank fill (calculates tank-to-tank efficiency)"
                  />
                  {accounts.length > 0 && (
                    <Switch
                      checked={recordExpense}
                      onCheckedChange={setRecordExpense}
                      label="Also post expense in Money"
                    />
                  )}
                </div>

                {recordExpense && accounts.length > 0 && (
                  <div className="max-w-[260px]">
                    <Field label="Debit account">
                      <Select
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                      >
                        {accounts.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                )}

                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  <Plus className="w-3.5 h-3.5" />
                  Save fuel log
                </Button>
              </form>
            </Card>

            <Card padding="none">
              <div className="p-4 sm:p-5 pb-0">
                <CardHeader title="Recent fuel fills" overline={`${logs.length} records`} />
              </div>
              {logs.length === 0 ? (
                <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
                  <Fuel className="w-4 h-4" />
                  No fuel fills logged for this vehicle yet.
                </div>
              ) : (
                <div className="divide-y divide-line-soft">
                  {logs.map((l) => (
                    <div
                      key={l.id}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-ink tabular-nums">
                            {l.liters} L · {formatINR(l.amount)}
                          </span>
                          <Pill variant="neutral">
                            {Number(l.odometer).toLocaleString("en-IN")} km
                          </Pill>
                          {(l.full_tank_mileage || l.mileage) ? (
                            <Pill variant="ok">
                              {l.full_tank_mileage || l.mileage} km/L
                            </Pill>
                          ) : null}
                          {l.full_tank && <Pill variant="acc">Full tank</Pill>}
                        </div>
                        <div className="text-[11px] text-subtle mt-0.5">
                          {formatDate(l.date, { includeYear: true })}
                          {l.time ? ` · ${formatTime12h(l.time)}` : ""}
                          {l.station ? ` · ${l.station}` : ""}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label="Delete fuel log"
                        onClick={() => handleDeleteLog(l.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </V2Page>
  );
}

export default function V2VehiclesFuelPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading vehicles...</div>}>
      <FuelInner />
    </Suspense>
  );
}
