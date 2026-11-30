"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import {
  Cpu,
  Sparkles,
  RotateCw,
  Zap,
  Bot,
  ShieldCheck,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Search,
  ExternalLink,
  ChevronDown,
  Coins,
  ArrowUpRight,
  Layers,
  Database,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import { toast } from "sonner";
import { AIModelPricing, formatUsd, calculateSimulatedCost } from "@/lib/ai/pricing";
import { getClientActiveModel, setClientActiveModel } from "@/lib/ai/model-preference";

export default function TokensUsagePage() {
  const [mounted, setMounted] = useState(false);
  const [range, setRange] = useState<"today" | "7d" | "30d" | "all">("7d");
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingPricing, setIsSyncingPricing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [clientModel, setClientModel] = useState<string>("gemini-3.5-flash-lite");

  // Token Analytics Data
  const [data, setData] = useState<{
    plan: string;
    activeModel: string;
    isFreePlan: boolean;
    dailyQuota: {
      todayUsed: number;
      limit: number;
      remaining: number;
      percentUsed: number;
      resetTime: string;
      flashQuota?: {
        used: number;
        limit: number;
        remaining: number;
      };
      proQuota?: {
        used: number;
        limit: number;
        remaining: number;
      };
      freeTierLimits: {
        rpm: number;
        rpd: number;
        tpm: number;
      };
    };
    summary: {
      totalTokens: number;
      totalPromptTokens: number;
      totalCandidatesTokens: number;
      promptRatio: number;
      totalRequests: number;
      estimatedCostUsd: number;
      savedVsPaidUsd: number;
      avgLatencyMs: number;
    };
    chartData: Array<{
      date: string;
      displayDate: string;
      promptTokens: number;
      candidatesTokens: number;
      totalTokens: number;
      requests: number;
      costUsd: number;
    }>;
    recentLogs: Array<{
      id: string;
      created_at: string;
      date: string;
      model: string;
      prompt_tokens: number;
      candidates_tokens: number;
      total_tokens: number;
      duration_ms: number;
      action_summary: string;
      modules?: string[];
      status: string;
      is_estimated?: boolean;
    }>;
  } | null>(null);

  // Model Pricing Catalog
  const [pricingList, setPricingList] = useState<AIModelPricing[]>([]);
  const [lastPricingUpdate, setLastPricingUpdate] = useState<string>("");
  const [selectedSimulatorModelId, setSelectedSimulatorModelId] = useState<string>("gemini-3.5-flash-lite");

  // Fetch token stats
  const fetchTokenData = async (selectedRange = range) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/ai/tokens?range=${selectedRange}`);
      const json = await res.json();
      if (json.ok) {
        setData(json);
        if (json.activeModel) {
          setSelectedSimulatorModelId(json.activeModel);
        }
      } else {
        toast.error(json.error || "Failed to load token usage.");
      }
    } catch (err) {
      console.error("Error fetching token analytics:", err);
      toast.error("Network error fetching token analytics.");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch pricing catalog
  const fetchPricingCatalog = async () => {
    try {
      const res = await fetch("/api/ai/pricing");
      const json = await res.json();
      if (json.ok && json.pricing) {
        setPricingList(json.pricing);
        setLastPricingUpdate(json.lastUpdated || new Date().toISOString());
      }
    } catch (err) {
      console.error("Error fetching pricing catalog:", err);
    }
  };

  // Update to latest pricing handler
  const handleSyncPricing = async () => {
    setIsSyncingPricing(true);
    try {
      const res = await fetch("/api/ai/pricing", { method: "POST" });
      const json = await res.json();
      if (json.ok && json.pricing) {
        setPricingList(json.pricing);
        setLastPricingUpdate(json.lastUpdated);
        toast.success("Model pricing rates successfully updated to latest standards!");
        // Refresh token numbers with fresh rates
        fetchTokenData(range);
      } else {
        toast.error(json.error || "Failed to update pricing rates.");
      }
    } catch (err) {
      toast.error("Failed to connect to pricing service.");
    } finally {
      setIsSyncingPricing(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    setClientModel(getClientActiveModel());
    fetchTokenData("7d");
    fetchPricingCatalog();
  }, []);

  const handleModelChange = (newModel: string) => {
    setClientActiveModel(newModel);
    setClientModel(newModel);
    const isPro = newModel.includes("pro");
    const newLimit = isPro ? 50 : 1500;
    const newRpm = isPro ? 2 : 15;
    const newRpd = isPro ? 50 : 1500;

    setData((prev) => {
      if (!prev) return prev;
      const todayUsed = prev.dailyQuota.todayUsed;
      return {
        ...prev,
        activeModel: newModel,
        dailyQuota: {
          ...prev.dailyQuota,
          limit: newLimit,
          remaining: Math.max(0, newLimit - todayUsed),
          percentUsed: Math.min(100, Math.round((todayUsed / newLimit) * 100)),
          freeTierLimits: {
            ...prev.dailyQuota.freeTierLimits,
            rpm: newRpm,
            rpd: newRpd,
          },
        },
      };
    });

    toast.success(
      isPro
        ? "Active model switched to Gemini Pro (Deep Reasoning mode)"
        : "Active model switched to Gemini Flash (Fast mode)"
    );
  };

  const handleRangeChange = (newRange: "today" | "7d" | "30d" | "all") => {
    setRange(newRange);
    fetchTokenData(newRange);
  };

  // Currently selected model in the simulator
  const simulatedModel = useMemo(() => {
    return (
      pricingList.find((m) => m.model_id === selectedSimulatorModelId) ||
      pricingList[0] || {
        model_id: "gemini-3.5-flash-lite",
        name: "Gemini 3.5 Flash Lite",
        provider: "Google",
        prompt_per_1m: 0.075,
        completion_per_1m: 0.3,
        free_tier_available: true,
        free_rpm: 15,
        free_rpd: 1500,
        context_window_k: 1000,
        is_active_model: true,
        last_updated_at: new Date().toISOString(),
      }
    );
  }, [pricingList, selectedSimulatorModelId]);

  // Simulated cost for the selected model based on current range tokens
  const simulatedCost = useMemo(() => {
    if (!data?.summary) return 0;
    return calculateSimulatedCost(
      data.summary.totalPromptTokens,
      data.summary.totalCandidatesTokens,
      simulatedModel.prompt_per_1m,
      simulatedModel.completion_per_1m
    );
  }, [data, simulatedModel]);

  // Filtered audit logs
  const filteredLogs = useMemo(() => {
    if (!data?.recentLogs) return [];
    if (!searchQuery.trim()) return data.recentLogs;
    const q = searchQuery.toLowerCase();
    return data.recentLogs.filter(
      (l) =>
        l.action_summary?.toLowerCase().includes(q) ||
        l.model?.toLowerCase().includes(q) ||
        l.modules?.some((m) => m.toLowerCase().includes(q))
    );
  }, [data?.recentLogs, searchQuery]);

  const formatTimestamp = (iso: string) => {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + " • " + d.toLocaleDateString([], { month: "short", day: "numeric" });
    } catch {
      return iso;
    }
  };

  const formatSyncTime = (iso: string) => {
    if (!iso) return "Today";
    try {
      const d = new Date(iso);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + ", " + d.toLocaleDateString([], { month: "short", day: "numeric" });
    } catch {
      return "Recently";
    }
  };

  return (
    <PageWrapper title="Tokens Usage">
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card border border-border/40 rounded-2xl p-4 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="text-primary" size={20} />
              <h1 className="text-base font-black uppercase tracking-wider text-card-foreground">
                Tokens & AI Analytics
              </h1>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Live consumption, Free Tier quotas, and multi-model cost simulation.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleSyncPricing}
              disabled={isSyncingPricing}
              className="px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-bold hover:bg-primary/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              title="Refresh pricing benchmarks to latest standard"
            >
              <RotateCw size={13} className={isSyncingPricing ? "animate-spin" : ""} />
              <span>Update to Latest Pricing</span>
            </button>
            <button
              onClick={() => fetchTokenData(range)}
              disabled={isLoading}
              className="w-8 h-8 rounded-xl bg-muted text-muted-foreground hover:text-foreground border border-border/40 flex items-center justify-center transition-colors cursor-pointer"
              title="Refresh Token Stats"
            >
              <RotateCw size={14} className={isLoading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* 1. Free Tier & Active Model Status Banner */}
        <div className="bg-gradient-to-br from-card via-card to-emerald-500/5 border border-border/50 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Google Gemini Free Tier Plan
                  </span>
                  <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Your requests are 100% free of charge within standard developer quota.
                </p>
              </div>
            </div>

            {/* Active Model Chip */}
            <div className="flex items-center gap-2 bg-muted/60 border border-border/60 px-3 py-1.5 rounded-xl">
              <Bot size={15} className="text-primary" />
              <div className="text-left">
                <div className="text-[9px] uppercase font-bold text-muted-foreground tracking-wider">Active Model</div>
                <div className="text-xs font-mono font-black text-foreground">
                  {clientModel.includes("pro") ? "gemini-2.5-pro (Pro)" : "gemini-3.5-flash-lite (Flash)"}
                </div>
              </div>
            </div>
          </div>

          {/* Active Model Mode Switcher */}
          <div className="p-3 rounded-xl bg-card border border-border/60 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <Bot size={14} className="text-primary" />
                <span>Switch AI Mode (Click to Change)</span>
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">Instant client switch</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleModelChange("gemini-3.5-flash-lite")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  !clientModel.includes("pro")
                    ? "bg-primary/10 border-primary text-foreground shadow-sm ring-1 ring-primary/30"
                    : "bg-muted/30 border-border/40 text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black flex items-center gap-1.5">
                    <Zap size={13} className="text-amber-500" />
                    <span>Gemini Flash (Fast)</span>
                  </span>
                  <span className="text-[10px] font-mono bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-1.5 py-0.5 rounded font-bold">
                    1,500 reqs/day
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Speed ~700ms • Best for everyday logging, expenses, habits, workouts.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModelChange("gemini-2.5-pro")}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  clientModel.includes("pro")
                    ? "bg-primary/10 border-primary text-foreground shadow-sm ring-1 ring-primary/30"
                    : "bg-muted/30 border-border/40 text-muted-foreground hover:bg-muted/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black flex items-center gap-1.5">
                    <Sparkles size={13} className="text-purple-500" />
                    <span>Gemini Pro (Deep Reasoning)</span>
                  </span>
                  <span className="text-[10px] font-mono bg-purple-500/15 text-purple-600 dark:text-purple-400 px-1.5 py-0.5 rounded font-bold">
                    50 reqs/day
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Speed ~2.5s • Best for complex multi-module notes & deep analysis.
                </p>
              </button>
            </div>
          </div>

          {/* Daily Quota Progress Bar */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/40 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">Today&apos;s Quota Consumption</span>
              <span className="font-mono font-bold text-primary">
                {data?.dailyQuota ? `${data.dailyQuota.todayUsed} / ${data.dailyQuota.limit} requests` : "Loading..."}
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{
                  width: `${data?.dailyQuota ? data.dailyQuota.percentUsed : 0}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>{data?.dailyQuota ? `${data.dailyQuota.remaining} requests remaining today` : "1,500 daily limit"}</span>
              <span>Protective cap resets at {data?.dailyQuota?.resetTime || "00:00 IST"}</span>
            </div>
          </div>

          {/* Dual Independent Quotas Breakdown */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] p-2.5 rounded-xl bg-primary/5 border border-primary/15">
            <div className="flex items-center gap-3">
              <span className="text-muted-foreground">
                ⚡ Flash Bucket: <strong className="text-foreground font-mono">{data?.dailyQuota?.flashQuota ? `${data.dailyQuota.flashQuota.used} / ${data.dailyQuota.flashQuota.limit}` : "0 / 1,500"}</strong>
              </span>
              <span className="text-muted-foreground">
                🧠 Pro Bucket: <strong className="text-foreground font-mono">{data?.dailyQuota?.proQuota ? `${data.dailyQuota.proQuota.used} / ${data.dailyQuota.proQuota.limit}` : "0 / 50"}</strong>
              </span>
            </div>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              100% Separate Limits (Not Cumulative)
            </span>
          </div>

          {/* Official Gemini Free Limits Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
            <div className="p-2 rounded-xl bg-muted/20 border border-border/30">
              <div className="text-[10px] text-muted-foreground font-semibold">Billed Cost</div>
              <div className="text-xs font-black text-emerald-500 mt-0.5">$0.00 (Free)</div>
            </div>
            <div className="p-2 rounded-xl bg-muted/20 border border-border/30">
              <div className="text-[10px] text-muted-foreground font-semibold">Rate Limit (RPM)</div>
              <div className="text-xs font-black text-foreground mt-0.5">
                {data?.dailyQuota?.freeTierLimits?.rpm || 15} req / min
              </div>
            </div>
            <div className="p-2 rounded-xl bg-muted/20 border border-border/30">
              <div className="text-[10px] text-muted-foreground font-semibold">Daily Limit (RPD)</div>
              <div className="text-xs font-black text-foreground mt-0.5">
                {data?.dailyQuota?.freeTierLimits?.rpd?.toLocaleString() || "1,500"} req / day
              </div>
            </div>
            <div className="p-2 rounded-xl bg-muted/20 border border-border/30">
              <div className="text-[10px] text-muted-foreground font-semibold">Tokens / Min (TPM)</div>
              <div className="text-xs font-black text-foreground mt-0.5">
                1M TPM
              </div>
            </div>
          </div>
        </div>

        {/* 2. Range Selector Tabs */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border/40">
            {(["today", "7d", "30d", "all"] as const).map((r) => (
              <button
                key={r}
                onClick={() => handleRangeChange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  range === r
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {r === "today" ? "Today" : r === "7d" ? "Last 7 Days" : r === "30d" ? "Last 30 Days" : "All Time"}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Clock size={12} />
            <span>Pricing synced: {formatSyncTime(lastPricingUpdate)}</span>
          </div>
        </div>

        {/* 3. KPI Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Total Tokens */}
          <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Tokens</span>
              <Coins size={15} className="text-primary" />
            </div>
            <div className="text-xl font-black text-foreground">
              {data?.summary?.totalTokens ? data.summary.totalTokens.toLocaleString() : "0"}
            </div>
            <div className="text-[10px] text-muted-foreground flex items-center justify-between">
              <span>In: {((data?.summary?.totalPromptTokens || 0) / 1000).toFixed(1)}k</span>
              <span>Out: {((data?.summary?.totalCandidatesTokens || 0) / 1000).toFixed(1)}k</span>
            </div>
          </div>

          {/* Tokens Ratio */}
          <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Prompt Context</span>
              <Layers size={15} className="text-sky-500" />
            </div>
            <div className="text-xl font-black text-foreground">
              {data?.summary?.promptRatio || 0}%
            </div>
            <div className="text-[10px] text-muted-foreground">
              Input system & context ratio
            </div>
          </div>

          {/* Paid Plan Value */}
          <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Paid Tier Value</span>
              <Sparkles size={15} className="text-amber-500" />
            </div>
            <div className="text-xl font-black text-foreground">
              {formatUsd(data?.summary?.estimatedCostUsd || 0)}
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
              $0.00 on Free Plan
            </div>
          </div>

          {/* Average Latency */}
          <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm space-y-1">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] font-bold uppercase tracking-wider">Avg Latency</span>
              <Zap size={15} className="text-emerald-500" />
            </div>
            <div className="text-xl font-black text-foreground">
              {data?.summary?.avgLatencyMs ? `${data.summary.avgLatencyMs} ms` : "0 ms"}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {data?.summary?.totalRequests || 0} calls recorded
            </div>
          </div>
        </div>

        {/* 4. Token Consumption Recharts Graph */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-primary" />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Token Consumption Timeline
              </h2>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-sky-500 shrink-0" />
                <span className="text-muted-foreground font-medium">Prompt</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded bg-emerald-500 shrink-0" />
                <span className="text-muted-foreground font-medium">Completion</span>
              </div>
            </div>
          </div>

          <div className="w-full h-56 pt-2">
            {mounted && data?.chartData && data.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                  <XAxis
                    dataKey="displayDate"
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "currentColor" }}
                    className="text-muted-foreground"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload || !payload.length) return null;
                      const p = payload[0]?.value || 0;
                      const c = payload[1]?.value || 0;
                      const total = Number(p) + Number(c);
                      return (
                        <div className="bg-popover border border-border rounded-xl p-2.5 shadow-lg text-xs space-y-1">
                          <div className="font-bold text-foreground">{label}</div>
                          <div className="text-sky-500 font-mono">
                            Prompt: {Number(p).toLocaleString()} tokens
                          </div>
                          <div className="text-emerald-500 font-mono">
                            Completion: {Number(c).toLocaleString()} tokens
                          </div>
                          <div className="font-bold text-foreground border-t border-border/50 pt-1 flex justify-between gap-4">
                            <span>Total:</span>
                            <span>{total.toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="promptTokens" name="Prompt Tokens" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="candidatesTokens" name="Completion Tokens" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No activity recorded in this period.
              </div>
            )}
          </div>
        </div>

        {/* 5. Interactive "What-If" Multi-Model Pricing Simulator */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="text-amber-500" size={17} />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Model Pricing Simulator & Comparison
              </h2>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Select a model to calculate charges for your actual token usage
            </span>
          </div>

          {/* Model Selector Bar */}
          <div className="p-4 rounded-xl bg-muted/40 border border-border/50 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 w-full sm:max-w-xs">
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Select Model to Preview Charges
                </label>
                <div className="relative">
                  <select
                    value={selectedSimulatorModelId}
                    onChange={(e) => setSelectedSimulatorModelId(e.target.value)}
                    className="w-full appearance-none bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 pr-8 cursor-pointer"
                  >
                    {pricingList.map((m) => (
                      <option key={m.model_id} value={m.model_id}>
                        {m.name} {m.is_active_model ? "★ (Active Model)" : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-2.5 top-3 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              {/* Dynamic Cost Callout */}
              <div className="bg-card border border-border/60 rounded-xl p-3 flex-1 sm:text-right">
                <div className="text-[10px] uppercase font-bold text-muted-foreground">
                  Simulated Cost for {data?.summary?.totalTokens ? data.summary.totalTokens.toLocaleString() : 0} Tokens
                </div>
                <div className="text-lg font-black text-foreground mt-0.5">
                  {formatUsd(simulatedCost)} USD
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">
                  Input: ${simulatedModel.prompt_per_1m.toFixed(3)}/1M • Output: ${simulatedModel.completion_per_1m.toFixed(3)}/1M
                </div>
              </div>
            </div>

            {/* Model Details Chip */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
              <span className={`px-2 py-0.5 rounded-md font-bold ${
                simulatedModel.free_tier_available
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
              }`}>
                {simulatedModel.free_tier_available ? "✓ Free Tier Eligible" : "Pay-As-You-Go Only"}
              </span>

              <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                Context: {simulatedModel.context_window_k}k tokens
              </span>

              {simulatedModel.is_active_model && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold">
                  ★ Currently Running in Resiliessance
                </span>
              )}
            </div>
          </div>

          {/* Full Side-by-Side Model Comparison Table */}
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/50 text-[10px] uppercase font-bold text-muted-foreground">
                  <th className="py-2.5 px-3">Model</th>
                  <th className="py-2.5 px-3">Input / 1M</th>
                  <th className="py-2.5 px-3">Output / 1M</th>
                  <th className="py-2.5 px-3">Free Tier</th>
                  <th className="py-2.5 px-3 text-right">Cost for Range</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {pricingList.map((m) => {
                  const modelCost = data?.summary
                    ? calculateSimulatedCost(
                        data.summary.totalPromptTokens,
                        data.summary.totalCandidatesTokens,
                        m.prompt_per_1m,
                        m.completion_per_1m
                      )
                    : 0;

                  const isSelected = m.model_id === selectedSimulatorModelId;

                  return (
                    <tr
                      key={m.model_id}
                      onClick={() => setSelectedSimulatorModelId(m.model_id)}
                      className={`hover:bg-muted/40 transition-colors cursor-pointer ${
                        isSelected ? "bg-primary/5 font-semibold" : ""
                      }`}
                    >
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground">{m.name}</span>
                          {m.is_active_model && (
                            <span className="text-[9px] font-black bg-primary/15 text-primary px-1.5 py-0.2 rounded font-mono">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">{m.provider}</div>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-muted-foreground">
                        ${m.prompt_per_1m.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-muted-foreground">
                        ${m.completion_per_1m.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-3">
                        {m.free_tier_available ? (
                          <span className="text-emerald-500 font-bold">Yes</span>
                        ) : (
                          <span className="text-muted-foreground">No</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">
                        {formatUsd(modelCost)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* 6. Activity & Audit Logs */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Database size={16} className="text-primary" />
              <h2 className="text-sm font-black uppercase tracking-wider text-card-foreground">
                Request Audit Log
              </h2>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-2.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search action or model..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-muted/50 border border-border/60 rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              {searchQuery ? "No matching audit records found." : "No AI requests logged yet."}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-muted/20 border border-border/40 hover:border-border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-foreground">
                        {log.action_summary}
                      </span>
                      {log.is_estimated && (
                        <span className="text-[9px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded font-medium">
                          Estimated
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span>{formatTimestamp(log.created_at)}</span>
                      <span>•</span>
                      <span className="font-mono">{log.model}</span>
                      {log.duration_ms > 0 && (
                        <>
                          <span>•</span>
                          <span>{log.duration_ms} ms</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                    <div className="text-right">
                      <div className="text-xs font-mono font-black text-foreground">
                        {log.total_tokens?.toLocaleString() || 0} tk
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {log.prompt_tokens} in / {log.candidates_tokens} out
                      </div>
                    </div>
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={13} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
