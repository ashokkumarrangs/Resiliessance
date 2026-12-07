"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2, Wrench } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { financeService } from "@/lib/services/finance";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  MoneyInput,
  Pill,
  Select,
  Switch,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { VehicleRouteTabs } from "@/components/v2/rs/VehicleNav";
import { formatDate, formatINR, todayISO } from "@/lib/v2/format";

interface Vehicle {
  id: string;
  vehicle_name: string;
  registration_number: string;
}

interface ServiceLog {
  id: string;
  date: string;
  odometer: number;
  amount: number;
  service_center: string | null;
  details: string | null;
  next_service_date: string | null;
}

function ServiceInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlVehicle = searchParams.get("vehicle") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState(urlVehicle);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [logs, setLogs] = useState<ServiceLog[]>([]);

  const [date, setDate] = useState(todayISO());
  const [odometer, setOdometer] = useState("");
  const [amount, setAmount] = useState<number | "">("");
  const [center, setCenter] = useState("");
  const [details, setDetails] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [recordExpense, setRecordExpense] = useState(false);
  const [account, setAccount] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [{ data: vData, error: vErr }, { data: aData }] = await Promise.all([
        supabase
          .from("vehicle_config")
          .select("id, vehicle_name, registration_number")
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
        const { data: sData } = await supabase
          .from("vehicle_service_logs")
          .select("*")
          .eq("vehicle_id", targetVeh)
          .order("date", { ascending: false })
          .limit(30);
        setLogs(sData || []);
      } else {
        setLogs([]);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load service logs");
    } finally {
      setLoading(false);
    }
  }, [account, urlVehicle]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVehicleChange = async (vid: string) => {
    setSelectedVehicle(vid);
    const p = new URLSearchParams(searchParams.toString());
    if (vid) p.set("vehicle", vid);
    router.replace(`/v2/vehicles/service?${p.toString()}`);
    const { data } = await supabase
      .from("vehicle_service_logs")
      .select("*")
      .eq("vehicle_id", vid)
      .order("date", { ascending: false })
      .limit(30);
    setLogs(data || []);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const odo = parseFloat(odometer);
    const amt = typeof amount === "number" ? amount : 0;
    if (!selectedVehicle || Number.isNaN(odo) || amt <= 0) {
      v2Toast.error("Enter odometer and service amount");
      return;
    }

    setSaving(true);
    try {
      const veh = vehicles.find((v) => v.id === selectedVehicle);
      let linkedExpId: number | null = null;
      if (recordExpense && account) {
        linkedExpId = await financeService.createLinkedExpense({
          date,
          amount: amt,
          account,
          category: "Vehicles",
          subcategory: "Service",
          particular: `Service: ${veh?.vehicle_name || "Vehicle"}`,
          vendor: center.trim(),
          notes: details.trim() || `Service at ${center.trim() || "Service center"}`,
          tags: ["vehicle", "service"],
        });
      }

      const { error: insErr } = await supabase.from("vehicle_service_logs").insert([
        {
          vehicle_id: selectedVehicle,
          date,
          odometer: odo,
          amount: amt,
          service_center: center.trim() || null,
          details: details.trim() || null,
          next_service_date: nextDate || null,
          expense_id: linkedExpId,
        },
      ]);
      if (insErr) throw insErr;

      if (nextDate) {
        await supabase
          .from("vehicle_config")
          .update({ next_service_date: nextDate })
          .eq("id", selectedVehicle);
      }

      v2Toast.success("Service log saved");
      setOdometer("");
      setAmount("");
      setCenter("");
      setDetails("");
      setNextDate("");
      await handleVehicleChange(selectedVehicle);
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to save service log");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const { error: dErr } = await supabase
      .from("vehicle_service_logs")
      .delete()
      .eq("id", id);
    if (!dErr) {
      v2Toast.success("Service log deleted");
      setLogs((p) => p.filter((l) => l.id !== id));
    }
  };

  return (
    <V2Page
      title="Vehicles"
      breadcrumb="Life"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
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

        <Card>
          <CardHeader title="Log vehicle service" overline="Maintenance record" />
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Field label="Odometer (km)" required>
                <Input
                  type="number"
                  step="any"
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  required
                />
              </Field>
              <Field label="Total cost (₹)" required>
                <MoneyInput value={amount} onValueChange={setAmount} placeholder="0" />
              </Field>
              <Field label="Service center">
                <Input
                  value={center}
                  onChange={(e) => setCenter(e.target.value)}
                  placeholder="Workshop / dealership"
                />
              </Field>
              <Field label="Date" required>
                <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Next service due">
                <DateInput
                  value={nextDate}
                  onChange={(e) => setNextDate(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Work carried out">
              <Textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={2}
                placeholder="Oil change, brake inspection, wheel alignment..."
              />
            </Field>

            {accounts.length > 0 && (
              <div className="space-y-2">
                <Switch
                  checked={recordExpense}
                  onCheckedChange={setRecordExpense}
                  label="Also post expense in Money"
                />
                {recordExpense && (
                  <div className="max-w-[260px]">
                    <Select value={account} onChange={(e) => setAccount(e.target.value)}>
                      {accounts.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
            )}

            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Plus className="w-3.5 h-3.5" />
              Save service log
            </Button>
          </form>
        </Card>

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Service history" overline={`${logs.length} records`} />
          </div>
          {logs.length === 0 ? (
            <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
              <Wrench className="w-4 h-4" />
              No service records for this vehicle yet.
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="px-4 sm:px-5 py-3 flex items-start justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">
                        {l.service_center || "Service"} · {formatINR(l.amount)}
                      </span>
                      <Pill variant="neutral">
                        {Number(l.odometer).toLocaleString("en-IN")} km
                      </Pill>
                      {l.next_service_date && (
                        <Pill variant="acc">
                          Next: {formatDate(l.next_service_date, { includeYear: true })}
                        </Pill>
                      )}
                    </div>
                    <div className="text-[11px] text-subtle mt-0.5">
                      {formatDate(l.date, { includeYear: true })}
                      {l.details ? ` · ${l.details}` : ""}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label="Delete service log"
                    onClick={() => handleDelete(l.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </V2Page>
  );
}

export default function V2VehiclesServicePage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading service logs...</div>}>
      <ServiceInner />
    </Suspense>
  );
}
