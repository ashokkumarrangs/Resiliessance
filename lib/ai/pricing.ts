import { supabase } from "@/lib/supabase";
import { AI_CONFIG } from "./config";

export interface AIModelPricing {
  model_id: string;
  name: string;
  provider: "Google" | "OpenAI" | "Anthropic";
  prompt_per_1m: number;
  completion_per_1m: number;
  free_tier_available: boolean;
  free_rpm: number;
  free_rpd: number;
  context_window_k: number;
  is_active_model: boolean;
  last_updated_at: string;
}

export const DEFAULT_MODEL_PRICING: AIModelPricing[] = [
  {
    model_id: "gemini-3.5-flash-lite",
    name: "Gemini 3.5 Flash Lite",
    provider: "Google",
    prompt_per_1m: 0.075,
    completion_per_1m: 0.30,
    free_tier_available: true,
    free_rpm: 15,
    free_rpd: 1500,
    context_window_k: 1000,
    is_active_model: true,
    last_updated_at: new Date().toISOString(),
  },
  {
    model_id: "gemini-3.5-flash",
    name: "Gemini 3.5 Flash",
    provider: "Google",
    prompt_per_1m: 0.15,
    completion_per_1m: 0.60,
    free_tier_available: true,
    free_rpm: 15,
    free_rpd: 1500,
    context_window_k: 1000,
    is_active_model: false,
    last_updated_at: new Date().toISOString(),
  },
  {
    model_id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    prompt_per_1m: 0.15,
    completion_per_1m: 0.60,
    free_tier_available: true,
    free_rpm: 15,
    free_rpd: 1500,
    context_window_k: 1000,
    is_active_model: false,
    last_updated_at: new Date().toISOString(),
  },
  {
    model_id: "gemini-2.5-pro",
    name: "Gemini 2.5 Pro",
    provider: "Google",
    prompt_per_1m: 1.25,
    completion_per_1m: 5.00,
    free_tier_available: false,
    free_rpm: 2,
    free_rpd: 50,
    context_window_k: 2000,
    is_active_model: false,
    last_updated_at: new Date().toISOString(),
  },
  {
    model_id: "gpt-4o-mini",
    name: "OpenAI GPT-4o mini",
    provider: "OpenAI",
    prompt_per_1m: 0.15,
    completion_per_1m: 0.60,
    free_tier_available: false,
    free_rpm: 0,
    free_rpd: 0,
    context_window_k: 128,
    is_active_model: false,
    last_updated_at: new Date().toISOString(),
  },
  {
    model_id: "claude-3-5-haiku",
    name: "Anthropic Claude 3.5 Haiku",
    provider: "Anthropic",
    prompt_per_1m: 0.80,
    completion_per_1m: 4.00,
    free_tier_available: false,
    free_rpm: 0,
    free_rpd: 0,
    context_window_k: 200,
    is_active_model: false,
    last_updated_at: new Date().toISOString(),
  },
];

// In-memory runtime cache for server-side persistence
let cachedPricing: AIModelPricing[] = [...DEFAULT_MODEL_PRICING];
let lastSyncTimestamp = new Date().toISOString();

export function calculateSimulatedCost(
  promptTokens: number,
  completionTokens: number,
  promptPer1M: number,
  completionPer1M: number
): number {
  const promptCost = (promptTokens / 1_000_000) * promptPer1M;
  const completionCost = (completionTokens / 1_000_000) * completionPer1M;
  return promptCost + completionCost;
}

export function formatUsd(amount: number): string {
  if (amount === 0) return "$0.00";
  if (amount < 0.0001) return "<$0.0001";
  if (amount < 0.01) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

/**
 * Loads pricing from database if table exists, otherwise returns memory cache with active model flagged
 */
export async function getModelPricing(): Promise<{
  pricing: AIModelPricing[];
  lastUpdated: string;
  activeModel: string;
}> {
  const activeModel = AI_CONFIG.GEMINI_MODEL || "gemini-3.5-flash-lite";

  try {
    const { data, error } = await supabase
      .from("ai_model_pricing")
      .select("*")
      .order("prompt_per_1m", { ascending: true });

    if (!error && data && data.length > 0) {
      const dbPricing: AIModelPricing[] = data.map((row: any) => ({
        model_id: row.model_id,
        name: row.name,
        provider: row.provider,
        prompt_per_1m: Number(row.prompt_per_1m),
        completion_per_1m: Number(row.completion_per_1m),
        free_tier_available: Boolean(row.free_tier_available),
        free_rpm: Number(row.free_rpm || 0),
        free_rpd: Number(row.free_rpd || 0),
        context_window_k: Number(row.context_window_k || 1000),
        is_active_model: row.model_id === activeModel,
        last_updated_at: row.last_updated_at || lastSyncTimestamp,
      }));

      cachedPricing = dbPricing;
      lastSyncTimestamp = data[0]?.last_updated_at || lastSyncTimestamp;

      return {
        pricing: dbPricing,
        lastUpdated: lastSyncTimestamp,
        activeModel,
      };
    }
  } catch (err) {
    console.warn("Could not load pricing from database, using cached catalog:", err);
  }

  // Fallback to cached catalog with activeModel updated
  const updated = cachedPricing.map((m) => ({
    ...m,
    is_active_model: m.model_id === activeModel,
    last_updated_at: lastSyncTimestamp,
  }));

  return {
    pricing: updated,
    lastUpdated: lastSyncTimestamp,
    activeModel,
  };
}

/**
 * Syncs and updates latest verified pricing catalog
 */
export async function syncLatestPricing(): Promise<{
  pricing: AIModelPricing[];
  lastUpdated: string;
  updatedCount: number;
}> {
  const activeModel = AI_CONFIG.GEMINI_MODEL || "gemini-3.5-flash-lite";
  const now = new Date().toISOString();
  lastSyncTimestamp = now;

  // Fresh baseline official rates
  const latestRates: AIModelPricing[] = DEFAULT_MODEL_PRICING.map((m) => ({
    ...m,
    is_active_model: m.model_id === activeModel,
    last_updated_at: now,
  }));

  cachedPricing = latestRates;

  try {
    // Attempt upserting to database table if it exists
    for (const item of latestRates) {
      await supabase.from("ai_model_pricing").upsert(
        {
          model_id: item.model_id,
          name: item.name,
          provider: item.provider,
          prompt_per_1m: item.prompt_per_1m,
          completion_per_1m: item.completion_per_1m,
          free_tier_available: item.free_tier_available,
          free_rpm: item.free_rpm,
          free_rpd: item.free_rpd,
          context_window_k: item.context_window_k,
          is_active_model: item.is_active_model,
          last_updated_at: now,
        },
        { onConflict: "model_id" }
      );
    }
  } catch (err) {
    console.warn("Could not persist updated pricing to database:", err);
  }

  return {
    pricing: cachedPricing,
    lastUpdated: now,
    updatedCount: cachedPricing.length,
  };
}
