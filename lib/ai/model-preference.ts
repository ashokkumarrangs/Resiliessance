"use client";

export const AVAILABLE_MODELS = [
  {
    id: "gemini-3.5-flash-lite",
    name: "Gemini Flash (Recommended)",
    tier: "flash" as const,
    badge: "1,500 reqs/day",
    speed: "Ultra-Fast (~700ms)",
    dailyLimit: 1500,
    rpm: 15,
    tpm: "1,000,000",
    description: "Best for fast daily quick-add, voice notes, expense logging, workouts, and habits.",
  },
  {
    id: "gemini-2.5-pro",
    name: "Gemini Pro (Deep Reasoning)",
    tier: "pro" as const,
    badge: "50 reqs/day",
    speed: "Deep (~2,500ms)",
    dailyLimit: 50,
    rpm: 2,
    tpm: "32,000",
    description: "Best for complex multi-intent analysis, ambiguous descriptions, and deep correlations.",
  },
];

const STORAGE_KEY = "resiliessance_active_model";

export function getClientActiveModel(): string {
  if (typeof window === "undefined") return "gemini-3.5-flash-lite";
  return localStorage.getItem(STORAGE_KEY) || "gemini-3.5-flash-lite";
}

export function setClientActiveModel(modelId: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, modelId);
  // Dispatch custom event for cross-component sync
  window.dispatchEvent(new CustomEvent("resiliessance_model_changed", { detail: modelId }));
}
