"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Scale, Trash2 } from "lucide-react";
import {
  BiometricDefinition,
  BiometricLog,
  BiometricTarget,
  dietService,
} from "@/lib/services/diet";
import {
  Button,
  Card,
  CardHeader,
  Chip,
  DateInput,
  Field,
  Input,
  KpiTile,
  LineChart,
  ResponsiveModal,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { NutritionRouteTabs } from "@/components/v2/rs/NutritionNav";
import { formatDate, todayISO } from "@/lib/v2/format";

function BiometricsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const metricParam = searchParams.get("metric") || "weight";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [defs, setDefs] = useState<BiometricDefinition[]>([]);
  const [logs, setLogs] = useState<BiometricLog[]>([]);
  const [targets, setTargets] = useState<BiometricTarget[]>([]);
  const [activeId, setActiveId] = useState(metricParam);

  // Entry form
  const [valInput, setValInput] = useState("");
  const [dateInput, setDateInput] = useState(todayISO());
  const [notesInput, setNotesInput] = useState("");
  const [targetInput, setTargetInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Create metric modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newMetricName, setNewMetricName] = useState("");
  const [newMetricUnit, setNewMetricUnit] = useState("kg");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [dList, lList, tList] = await Promise.all([
        dietService.getBiometricDefinitions(),
        dietService.getBiometricsLogs(),
        dietService.getBiometricTargets(),
      ]);
      const finalDefs =
        dList.length > 0 ? dList : [{ id: "weight", name: "Weight", unit: "kg" }];
      setDefs(finalDefs);
      setLogs(lList);
      setTargets(tList);
      if (!finalDefs.some((d) => d.id === activeId)) {
        setActiveId(finalDefs[0].id);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load biometrics");
    } finally {
      setLoading(false);
    }
  }, [activeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeDef = useMemo(
    () => defs.find((d) => d.id === activeId) || defs[0],
    [defs, activeId]
  );

  const metricLogs = useMemo(
    () =>
      logs
        .filter((l) => l.metric_type === activeId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [logs, activeId]
  );

  const currentTarget = useMemo(
    () => targets.find((t) => t.metric_type === activeId)?.target_value,
    [targets, activeId]
  );

  const chartData = useMemo(
    () =>
      [...metricLogs]
        .slice(0, 20)
        .reverse()
        .map((l) => ({
          label: formatDate(l.date),
          value: l.value,
        })),
    [metricLogs]
  );

  const handleLogValue = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(valInput);
    if (Number.isNaN(num)) {
      v2Toast.error("Enter a valid numeric measurement");
      return;
    }
    setSaving(true);
    try {
      await dietService.saveBiometricLog(activeId, num, dateInput, notesInput.trim());
      v2Toast.success(`Saved ${activeDef?.name || "measurement"}`);
      setValInput("");
      setNotesInput("");
      await loadData();
    } catch {
      v2Toast.error("Failed to save measurement");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTarget = async () => {
    const num = parseFloat(targetInput);
    if (Number.isNaN(num)) {
      v2Toast.error("Enter a valid target value");
      return;
    }
    await dietService.saveBiometricTarget(activeId, num);
    v2Toast.success("Target updated");
    setTargetInput("");
    await loadData();
  };

  const handleCreateMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMetricName.trim()) return;
    setSaving(true);
    try {
      const created = await dietService.addBiometricDefinition(
        newMetricName.trim(),
        newMetricUnit.trim() || "units"
      );
      v2Toast.success(`Created "${created.name}"`);
      setCreateOpen(false);
      setNewMetricName("");
      setActiveId(created.id);
      router.replace(`/v2/nutrition/biometrics?metric=${created.id}`);
      await loadData();
    } catch {
      v2Toast.error("Could not create metric");
    } finally {
      setSaving(false);
    }
  };

  const latest = metricLogs[0];
  const previous = metricLogs[1];
  const delta =
    latest && previous ? Math.round((latest.value - previous.value) * 10) / 10 : null;

  return (
    <V2Page
      title="Nutrition"
      breadcrumb="Body"
      actions={
        <Button size="sm" variant="primary" onClick={() => setCreateOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          New metric
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <NutritionRouteTabs />

        {/* Metric selector chips */}
        <div className="flex flex-wrap gap-2">
          {defs.map((d) => (
            <Chip
              key={d.id}
              selected={d.id === activeId}
              onClick={() => {
                setActiveId(d.id);
                router.replace(`/v2/nutrition/biometrics?metric=${d.id}`);
              }}
            >
              {d.name} ({d.unit})
            </Chip>
          ))}
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label={`Latest ${activeDef?.name || ""}`}
            value={latest ? `${latest.value} ${activeDef?.unit || ""}` : "—"}
            sub={latest ? formatDate(latest.date) : "No logs"}
          />
          <KpiTile
            label="Recent change"
            value={
              delta === null
                ? "—"
                : `${delta > 0 ? "+" : delta < 0 ? "−" : ""}${Math.abs(delta)} ${activeDef?.unit || ""}`
            }
            sub="Since previous log"
          />
          <KpiTile
            label="Target"
            value={
              currentTarget !== undefined
                ? `${currentTarget} ${activeDef?.unit || ""}`
                : "Not set"
            }
          />
          <KpiTile label="Measurements" value={metricLogs.length} />
        </div>

        {/* Trend chart */}
        {chartData.length >= 2 && (
          <Card>
            <CardHeader
              title={`${activeDef?.name} trend`}
              overline={`Last ${chartData.length} measurements`}
            />
            <LineChart
              data={chartData}
              height={210}
              goalValue={currentTarget}
              formatValue={(v) => `${v} ${activeDef?.unit || ""}`}
            />
          </Card>
        )}

        {/* Log form + Target editor */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          <Card className="lg:col-span-2">
            <CardHeader
              title={`Log ${activeDef?.name || "measurement"}`}
              overline="Add entry"
            />
            <form onSubmit={handleLogValue} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field label={`Value (${activeDef?.unit || ""})`} required>
                  <Input
                    type="number"
                    step="any"
                    value={valInput}
                    onChange={(e) => setValInput(e.target.value)}
                    placeholder="0"
                    required
                  />
                </Field>
                <Field label="Date" required>
                  <DateInput
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                  />
                </Field>
                <Field label="Notes">
                  <Input
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="Optional note"
                  />
                </Field>
              </div>
              <Button type="submit" variant="primary" size="sm" loading={saving}>
                Save measurement
              </Button>
            </form>
          </Card>

          <Card>
            <CardHeader title="Goal target" overline={activeDef?.name} />
            <div className="space-y-3">
              <Field label={`Target (${activeDef?.unit || ""})`}>
                <Input
                  type="number"
                  step="any"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  placeholder={currentTarget !== undefined ? String(currentTarget) : "e.g. 72"}
                />
              </Field>
              <Button size="sm" variant="secondary" onClick={handleSaveTarget}>
                Update target
              </Button>
            </div>
          </Card>
        </div>

        {/* History table */}
        {metricLogs.length === 0 ? (
          <Card className="py-8 text-center">
            <div className="mx-auto w-10 h-10 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-2">
              <Scale className="w-5 h-5" />
            </div>
            <p className="text-[14px] font-semibold text-ink">No entries yet</p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Recent logs" overline={`${metricLogs.length} total`} />
            </div>
            <div className="divide-y divide-line-soft">
              {metricLogs.slice(0, 25).map((l) => (
                <div
                  key={l.id}
                  className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-ink tabular-nums">
                      {l.value} {activeDef?.unit}
                    </span>
                    <span className="text-subtle ml-2">
                      {formatDate(l.date, { includeYear: true })}
                    </span>
                    {l.notes && <span className="text-subtle ml-2">· {l.notes}</span>}
                  </div>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label="Delete biometric log"
                    onClick={async () => {
                      await dietService.deleteBiometricLog(l.id);
                      v2Toast.success("Measurement deleted");
                      await loadData();
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New biometric metric"
      >
        <form onSubmit={handleCreateMetric} className="space-y-3.5">
          <Field label="Metric name" required>
            <Input
              value={newMetricName}
              onChange={(e) => setNewMetricName(e.target.value)}
              placeholder="e.g. Body Fat %, Waist, Resting HR"
              required
            />
          </Field>
          <Field label="Unit" required>
            <Input
              value={newMetricUnit}
              onChange={(e) => setNewMetricUnit(e.target.value)}
              placeholder="kg, %, cm, bpm"
              required
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Create metric
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}

export default function V2NutritionBiometricsPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading biometrics...</div>}>
      <BiometricsInner />
    </Suspense>
  );
}
