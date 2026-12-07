"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Cpu, RefreshCw, Settings, Zap } from "lucide-react";
import { V2Page, type PageViewState } from "@/components/v2/shell/PageContext";
import {
  AVAILABLE_MODELS,
  getClientActiveModel,
  setClientActiveModel,
} from "@/lib/ai/model-preference";
import {
  BarsChart,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  KpiTile,
  Pill,
  Row,
  SegmentedControl,
  Table,
  v2Toast,
} from "@/components/v2/ui";
import { formatDate, formatINR } from "@/lib/v2/format";

const formatCount = (n: number) => Math.round(n).toLocaleString("en-IN");

const USD_TO_INR = 84;

type TimeRange = "today" | "7d" | "30d" | "all";

interface TokenLogRow {
  id: string;
  created_at: string;
  endpoint: string;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  duration_ms: number;
  status: string;
  cost_usd: number;
}

interface TokenSummary {
  totalRequests: number;
  successCount: number;
  errorCount: number;
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  totalCostUsd: number;
  avgDurationMs: number;
}

interface DailyBreakdown {
  date: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  requests: number;
}

interface ModelPricingRow {
  model_id: string;
  name: string;
  provider: string;
  prompt_per_1m: number;
  completion_per_1m: number;
  free_tier_available: boolean;
  free_rpm: number;
  free_rpd: number;
  context_window_k: number;
}

export default function V2TokensUsagePage() {
  const [range, setRange] = useState<TimeRange>("30d");
  const [viewState, setViewState] = useState<PageViewState>("loading");
  const [activeModel, setActiveModel] = useState("gemini-3.5-flash-lite");

  const [summary, setSummary] = useState<TokenSummary>({
    totalRequests: 0,
    successCount: 0,
    errorCount: 0,
    totalPromptTokens: 0,
    totalCompletionTokens: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    avgDurationMs: 0,
  });
  const [logs, setLogs] = useState<TokenLogRow[]>([]);
  const [daily, setDaily] = useState<DailyBreakdown[]>([]);
  const [pricing, setPricing] = useState<ModelPricingRow[]>([]);
  const [syncingPricing, setSyncingPricing] = useState(false);

  // Cost simulator inputs
  const [simPromptTokens, setSimPromptTokens] = useState(12000);
  const [simCompletionTokens, setSimCompletionTokens] = useState(4000);

  const loadData = useCallback(async () => {
    setViewState("loading");
    try {
      const [tokRes, priceRes] = await Promise.all([
        fetch(`/api/ai/tokens?range=${range}`),
        fetch("/api/ai/pricing"),
      ]);
      if (!tokRes.ok) throw new Error("Failed to load AI usage metrics");
      const tokData = await tokRes.json();
      setSummary(
        tokData.summary || {
          totalRequests: 0,
          successCount: 0,
          errorCount: 0,
          totalPromptTokens: 0,
          totalCompletionTokens: 0,
          totalTokens: 0,
          totalCostUsd: 0,
          avgDurationMs: 0,
        }
      );
      setLogs(tokData.logs || []);
      setDaily(tokData.dailyBreakdown || []);

      if (priceRes.ok) {
        const priceData = await priceRes.json();
        setPricing(priceData.pricing || []);
      }
      setActiveModel(getClientActiveModel());
      setViewState("normal");
    } catch {
      setViewState("error");
    }
  }, [range]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModelSwitch = (modelId: string) => {
    setClientActiveModel(modelId);
    setActiveModel(modelId);
    v2Toast.success("Active model switched");
  };

  const handleSyncPricing = async () => {
    setSyncingPricing(true);
    try {
      const res = await fetch("/api/ai/pricing", { method: "POST" });
      if (!res.ok) throw new Error("Pricing refresh failed");
      const data = await res.json();
      setPricing(data.pricing || []);
      v2Toast.success("Pricing catalog synced");
    } catch (err) {
      v2Toast.error(err instanceof Error ? err.message : "Could not sync pricing");
    } finally {
      setSyncingPricing(false);
    }
  };

  const chartData = useMemo(
    () =>
      daily.slice(-14).map((d) => ({
        label: d.date.slice(5),
        value: d.promptTokens,
        secondaryValue: d.completionTokens,
      })),
    [daily]
  );

  const totalCostInr = summary.totalCostUsd * USD_TO_INR;

  return (
    <V2Page
      title="AI usage & cost"
      breadcrumb="System"
      viewState={viewState}
      onRetry={loadData}
      actions={
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSyncPricing} loading={syncingPricing}>
            <RefreshCw size={14} />
            Sync rates
          </Button>
          <Link href="/v2/settings">
            <Button variant="ghost" size="sm">
              <Settings size={14} />
              Settings
            </Button>
          </Link>
        </div>
      }
    >
      {/* Controls strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl<TimeRange>
          value={range}
          onChange={setRange}
          aria-label="Usage time range"
          options={[
            { value: "today", label: "Today" },
            { value: "7d", label: "7 days" },
            { value: "30d", label: "30 days" },
            { value: "all", label: "All time" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2">
          <span className="rs-xs text-subtle">Active model:</span>
          {AVAILABLE_MODELS.map((m) => (
            <Button
              key={m.id}
              variant={activeModel === m.id ? "primary" : "secondary"}
              size="sm"
              onClick={() => handleModelSwitch(m.id)}
            >
              <Cpu size={13} />
              {m.tier === "flash" ? "Flash" : "Pro"}
            </Button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile
          label="Requests"
          value={formatCount(summary.totalRequests)}
          sub={`${formatCount(summary.successCount)} ok · ${formatCount(summary.errorCount)} error`}
        />
        <KpiTile
          label="Total tokens"
          value={formatCount(summary.totalTokens)}
          sub={`${formatCount(summary.totalPromptTokens)} in · ${formatCount(summary.totalCompletionTokens)} out`}
        />
        <KpiTile
          label="Estimated cost"
          value={formatINR(totalCostInr, { decimals: 2 })}
          sub="Converted at INR 84/unit rate"
        />
        <KpiTile
          label="Avg latency"
          value={`${formatCount(Math.round(summary.avgDurationMs))} ms`}
          sub="Response round-trip"
        />
      </div>

      {/* Chart + Cost Simulator */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            overline="Volume"
            title="Daily token throughput"
            action={<Zap size={16} className="text-muted" />}
          />
          <div className="mt-4">
            {chartData.length === 0 ? (
              <EmptyState
                icon={<Cpu size={18} />}
                title="No token activity yet"
                body="Run Capture AI or the Data Agent to start recording token throughput."
              />
            ) : (
              <BarsChart
                data={chartData}
                height={180}
                stacked
                formatValue={(v) => formatCount(v)}
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader overline="Estimator" title="Monthly cost simulator" />
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Prompt tokens" htmlFor="v2-sim-in">
                <Input
                  id="v2-sim-in"
                  type="number"
                  inputSize="compact"
                  value={simPromptTokens}
                  onChange={(e) => setSimPromptTokens(Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
              <Field label="Output tokens" htmlFor="v2-sim-out">
                <Input
                  id="v2-sim-out"
                  type="number"
                  inputSize="compact"
                  value={simCompletionTokens}
                  onChange={(e) => setSimCompletionTokens(Math.max(0, Number(e.target.value) || 0))}
                />
              </Field>
            </div>

            <div className="rounded-[var(--rs-r-md)] border border-line px-3">
              {pricing.map((row) => {
                const usd =
                  (simPromptTokens / 1_000_000) * row.prompt_per_1m +
                  (simCompletionTokens / 1_000_000) * row.completion_per_1m;
                const inr = usd * USD_TO_INR;
                return (
                  <Row key={row.model_id} tight className="justify-between">
                    <div className="min-w-0">
                      <p className="rs-sm font-medium text-ink truncate">{row.name}</p>
                      <p className="rs-xs text-subtle">
                        {row.free_tier_available
                          ? `Free tier ${formatCount(row.free_rpd)} req/day`
                          : `Paid tier · ${formatCount(row.context_window_k)}k ctx`}
                      </p>
                    </div>
                    <span className="rs-sm font-semibold tabular-nums text-ink shrink-0">
                      {formatINR(inr, { decimals: 2 })}
                    </span>
                  </Row>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* Pricing catalog & Request logs */}
      <Card>
        <CardHeader
          overline="Audit"
          title="Recent AI requests"
          action={<Pill variant="neutral">{logs.length} shown</Pill>}
        />
        <div className="mt-4">
          {logs.length === 0 ? (
            <EmptyState
              icon={<Cpu size={18} />}
              title="No requests recorded"
              body="Requests made from Capture AI or Data Agent appear here for the selected range."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Endpoint</th>
                  <th>Model</th>
                  <th className="!text-right">Tokens</th>
                  <th className="!text-right">Cost</th>
                  <th className="!text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.slice(0, 40).map((log) => (
                  <tr key={log.id} className="hover:bg-sunk/60">
                    <td className="text-ink-2 whitespace-nowrap">
                      {formatDate(log.created_at.slice(0, 10))}
                    </td>
                    <td className="font-mono rs-xs text-ink">{log.endpoint}</td>
                    <td className="text-ink-2">{log.model}</td>
                    <td className="text-right tabular-nums text-ink">
                      {formatCount(log.total_tokens)}
                    </td>
                    <td className="text-right tabular-nums text-ink-2">
                      {formatINR((log.cost_usd || 0) * USD_TO_INR, { decimals: 3 })}
                    </td>
                    <td className="text-right">
                      <Pill variant={log.status === "success" ? "ok" : "err"}>{log.status}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </Card>
    </V2Page>
  );
}
