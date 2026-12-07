"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { V2AlertItem, V2ShellCounts, V2SpacesMeta, useShellData } from "@/hooks/v2/useShellData";

export type CaptureTab = "type" | "speak" | "ask";

export interface CaptureLaunchOptions {
  tab?: CaptureTab;
  prefill?: string;
  cadence?: "daily" | "weekly" | "monthly";
}

interface ShellContextValue {
  counts: V2ShellCounts;
  alerts: V2AlertItem[];
  spacesMeta: V2SpacesMeta;
  userFirstName: string;
  setUserFirstName: (name: string) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  alertsOpen: boolean;
  setAlertsOpen: (open: boolean) => void;
  agentOpen: boolean;
  setAgentOpen: (open: boolean) => void;
  captureOpen: boolean;
  captureOptions: CaptureLaunchOptions;
  openCapture: (opts?: CaptureLaunchOptions) => void;
  closeCapture: () => void;
  weeklyReviewOpen: boolean;
  setWeeklyReviewOpen: (open: boolean) => void;
  railExpanded: boolean;
  setRailExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  reloadShellData: () => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

const PROFILE_NAME_KEY = "resiliessance_v2_user_first_name";

export function V2ShellStateProvider({ children }: { children: React.ReactNode }) {
  const { counts, alerts, spacesMeta, reload } = useShellData();
  const [userFirstName, setUserFirstNameState] = useState("Arun");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureOptions, setCaptureOptions] = useState<CaptureLaunchOptions>({ tab: "type" });
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false);
  const [railExpanded, setRailExpanded] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PROFILE_NAME_KEY);
      if (saved && saved.trim()) setUserFirstNameState(saved.trim());
    } catch {
      // ignore
    }
  }, []);

  const setUserFirstName = useCallback((name: string) => {
    const clean = name.trim() || "Arun";
    setUserFirstNameState(clean);
    try {
      window.localStorage.setItem(PROFILE_NAME_KEY, clean);
    } catch {
      // ignore
    }
  }, []);

  const openCapture = useCallback((opts: CaptureLaunchOptions = {}) => {
    setCaptureOptions({ tab: "type", ...opts });
    setCaptureOpen(true);
  }, []);

  const closeCapture = useCallback(() => {
    setCaptureOpen(false);
  }, []);

  return (
    <ShellContext.Provider
      value={{
        counts,
        alerts,
        spacesMeta,
        userFirstName,
        setUserFirstName,
        paletteOpen,
        setPaletteOpen,
        alertsOpen,
        setAlertsOpen,
        agentOpen,
        setAgentOpen,
        captureOpen,
        captureOptions,
        openCapture,
        closeCapture,
        weeklyReviewOpen,
        setWeeklyReviewOpen,
        railExpanded,
        setRailExpanded,
        reloadShellData: reload,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
}

export function useV2Shell() {
  const ctx = useContext(ShellContext);
  if (!ctx) {
    throw new Error("useV2Shell must be used inside V2ShellStateProvider");
  }
  return ctx;
}
