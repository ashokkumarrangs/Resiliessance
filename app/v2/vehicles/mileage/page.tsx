"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Gauge, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  Pill,
  Select,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { VehicleRouteTabs } from "@/components/v2/rs/VehicleNav";
import { formatDate, todayISO } from "@/lib/v2/format";

function MileageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlVehicle = searchParams.get("vehicle") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [vehicles, setVehicles] = useState<Array<{ id: string; vehicle_name: string; registration_number: string }>>([]);
  const [selectedVehicle, setSelectedVehicle] = useState(urlVehicle);
  const [logs, setLogs] = useState<Array<{ id: string; date: string; odometer: number; notes: string | null }>>([]);

  const [date, setDate] = useState(todayISO());
  const [odometer, setOdometer] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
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

      const targetVeh =
        urlVehicle && vList.some((v: any) => v.id === urlVehicle)
          ? urlVehicle
          : vList[0]?.id || "";
      setSelectedVehicle(targetVeh);

      if (targetVeh) {
        const { data: mData } = await supabase
          .from("vehicle_mileage_logs")
          .select("*")
          .eq("vehicle_id", targetVeh)
          .order("date", { ascending: false })
          .order("odometer", { ascending: false })
          .limit(40);
        setLogs(mData || []);
      } else {
        setLogs([]);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load odometer logs");
    } finally {
      setLoading(false);
    }
  }, [urlVehicle]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleVehicleChange = async (vid: string) => {
    setSelectedVehicle(vid);
    const p = new URLSearchParams(searchParams.toString());
    if (vid) p.set("vehicle", vid);
    router.replace(`/v2/vehicles/mileage?${p.toString()}`);
    const { data } = await supabase
      .from("vehicle_mileage_logs")
      .select("*")
      .eq("vehicle_id", vid)
      .order("date", { ascending: false })
      .order("odometer", { ascending: false })
      .limit(40);
    setLogs(data || []);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const odo = parseFloat(odometer);
    if (!selectedVehicle || Number.isNaN(odo)) {
      v2Toast.error("Enter odometer reading");
      return;
    }
    setSaving(true);
    try {
      const { error: insErr } = await supabase.from("vehicle_mileage_logs").insert([
        {
          vehicle_id: selectedVehicle,
          date,
          odometer: odo,
          notes: notes.trim() || null,
        },
      ]);
      if (insErr) throw insErr;
      v2Toast.success("Odometer reading logged");
      setOdometer("");
      setNotes("");
      await handleVehicleChange(selectedVehicle);
    } catch (err: any) {
      v2Toast.error(err?.message || "Failed to log odometer");
    } finally {
      setSaving(false);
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
          <CardHeader title="Log odometer snapshot" overline="Mileage check-in" />
          <form onSubmit={handleSave} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="Odometer (km)" required>
                <Input
                  type="number"
                  step="any"
                  value={odometer}
                  onChange={(e) => setOdometer(e.target.value)}
                  required
                />
              </Field>
              <Field label="Date" required>
                <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Notes">
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Trip / inspection note"
                />
              </Field>
            </div>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Plus className="w-3.5 h-3.5" />
              Save reading
            </Button>
          </form>
        </Card>

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Odometer log" overline={`${logs.length} readings`} />
          </div>
          {logs.length === 0 ? (
            <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
              <Gauge className="w-4 h-4" />
              No odometer check-ins recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div>
                    <Pill variant="neutral">
                      {Number(l.odometer).toLocaleString("en-IN")} km
                    </Pill>
                    <span className="text-subtle ml-2">
                      {formatDate(l.date, { includeYear: true })}
                    </span>
                    {l.notes && <span className="text-subtle ml-2">· {l.notes}</span>}
                  </div>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label="Delete reading"
                    onClick={async () => {
                      await supabase.from("vehicle_mileage_logs").delete().eq("id", l.id);
                      setLogs((p) => p.filter((x) => x.id !== l.id));
                      v2Toast.success("Reading deleted");
                    }}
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

export default function V2VehiclesMileagePage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading odometer logs...</div>}>
      <MileageInner />
    </Suspense>
  );
}
