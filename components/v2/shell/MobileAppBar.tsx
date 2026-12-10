"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  CircleCheck,
  House,
  LayoutGrid,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MOBILE_ROOT_ROUTES,
  MobileTabId,
  getMobileChips,
  getMobileTab,
  getRouteInfo,
  isMobileRootRoute,
} from "@/lib/v2/navigation";
import { formatWeekdayDate, todayISO } from "@/lib/v2/format";
import { useV2Theme } from "@/lib/v2/theme";
import { AlertBadge, Button } from "@/components/v2/ui";
import { useV2PageConfig } from "./PageContext";
import { useV2Shell } from "./ShellContext";

export function MobileTopBar() {
  const pathname = usePathname() || "/v2";
  const router = useRouter();
  const { config } = useV2PageConfig();
  const { alerts, setPaletteOpen, setAlertsOpen, setAgentOpen } = useV2Shell();
  const { resolvedTheme, toggleTheme } = useV2Theme();

  const chipsContainerRef = useRef<HTMLDivElement>(null);
  const histRef = useRef<Record<MobileTabId, string[]>>({
    today: [],
    money: [],
    routines: [],
    spaces: [],
  });
  const prevPathRef = useRef<string>(pathname);

  const currentTab = getMobileTab(pathname);
  const isRoot = isMobileRootRoute(pathname);
  const routeInfo = getRouteInfo(pathname);
  const title = config.title || routeInfo.title;
  const section = config.breadcrumb ?? routeInfo.section;

  const chips = config.chipGroup !== undefined ? config.chipGroup : getMobileChips(pathname);

  // Track per-tab navigation history for the Back button (§4.2)
  useEffect(() => {
    const prev = prevPathRef.current;
    if (prev !== pathname) {
      const prevTab = getMobileTab(prev);
      const nextTab = getMobileTab(pathname);
      if (prevTab === nextTab) {
        const stack = histRef.current[nextTab];
        if (stack[stack.length - 1] !== prev && !isMobileRootRoute(pathname)) {
          stack.push(prev);
          if (stack.length > 30) stack.shift();
        }
      }
      if (isMobileRootRoute(pathname)) {
        histRef.current[nextTab] = [];
      }
      prevPathRef.current = pathname;
    }
  }, [pathname]);

  // Keep selected sub-navigation chip centred on route change
  useEffect(() => {
    const container = chipsContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector<HTMLElement>('[aria-current="page"]');
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }
  }, [pathname]);

  function handleBack() {
    const stack = histRef.current[currentTab];
    let target = stack.pop();
    while (target === pathname && stack.length > 0) {
      target = stack.pop();
    }
    const fallback = MOBILE_ROOT_ROUTES[currentTab];
    router.push(target && target !== pathname ? target : fallback);
  }

  function isChipActive(chip: NonNullable<typeof chips>[number]): boolean {
    if (chip.excludePrefixes?.some((p) => pathname.startsWith(p))) return false;
    return chip.matchPrefixes.some((p) =>
      p === "/v2/finance" ? pathname === "/v2/finance" || pathname.startsWith("/v2/finance/net-worth") || pathname.startsWith("/v2/finance/transactions") : pathname === p || pathname.startsWith(p)
    );
  }

  const iconButtons = (includeTheme: boolean) => (
    <div className="flex items-center gap-0.5 shrink-0">
      {/* TEMP: Switch to V1 home */}
      <Button
        variant="secondary"
        size="sm"
        aria-label="Switch to V1 Home"
        onClick={() => router.push("/")}
        className="h-7 px-2 text-[12px] mr-0.5"
      >
        V1
      </Button>
      <Button
        variant="ghost"
        icon
        aria-label="Search"
        onClick={() => setPaletteOpen(true)}
        className="w-10 h-10"
      >
        <Search className="w-5 h-5" strokeWidth={1.75} />
      </Button>
      <Button
        variant="ghost"
        icon
        aria-label="Ask the Agent"
        onClick={() => setAgentOpen(true)}
        className="w-10 h-10"
      >
        <MessageSquare className="w-5 h-5" strokeWidth={1.75} />
      </Button>
      <div className="relative">
        <Button
          variant="ghost"
          icon
          aria-label="Alerts"
          onClick={() => setAlertsOpen(true)}
          className="w-10 h-10"
        >
          <Bell className="w-5 h-5" strokeWidth={1.75} />
        </Button>
        <AlertBadge count={alerts.length} />
      </div>
      {includeTheme && (
        <Button
          variant="ghost"
          icon
          aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggleTheme}
          className="w-10 h-10"
        >
          {resolvedTheme === "dark" ? (
            <Sun className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <Moon className="w-5 h-5" strokeWidth={1.75} />
          )}
        </Button>
      )}
    </div>
  );

  const chipRow =
    chips && chips.length > 0 ? (
      <div
        ref={chipsContainerRef}
        className="flex sm:hidden items-center gap-1.5 overflow-x-auto rs-no-scrollbar px-4 pt-1 pb-2"
      >
        {chips.map((chip) => {
          const active = isChipActive(chip);
          return (
            <Link
              key={chip.href}
              href={chip.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "h-[26px] px-2.5 rounded-full inline-flex items-center text-[12px] font-medium whitespace-nowrap shrink-0 no-underline transition-colors",
                active
                  ? "bg-brand text-on-brand shadow-card"
                  : "bg-surface text-ink-2 shadow-card hover:text-ink"
              )}
            >
              {chip.label}
            </Link>
          );
        })}
      </div>
    ) : null;

  const actionsRow = config.actions ? (
    <div className="flex sm:hidden items-center gap-2 overflow-x-auto rs-no-scrollbar px-4 pt-0.5 pb-2.5 [&_button]:shrink-0">
      {config.actions}
    </div>
  ) : null;

  if (isRoot) {
    if (pathname === "/v2") {
      return (
        <div className="sm:hidden pt-[env(safe-area-inset-top)]">
          <header className="px-5 pt-2 pb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/logo.svg" alt="Resiliessance" className="w-7 h-7 shrink-0" />
              <span className="font-display text-[16px] leading-[22px] font-semibold text-ink truncate">
                Resiliessance
              </span>
            </div>
            {iconButtons(true)}
          </header>
          {actionsRow}
        </div>
      );
    }

    const rootTitle =
      pathname === "/v2/habits/daily-log" ? "Routines" : title;

    return (
      <div className="sm:hidden pt-[env(safe-area-inset-top)]">
        <header className="px-5 pt-2 pb-2 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="rs-cap">{formatWeekdayDate(todayISO())}</span>
            {iconButtons(true)}
          </div>
          <h1 className="rs-h1 text-[28px] leading-[34px] text-ink">{rootTitle}</h1>
        </header>
        {chipRow}
        {actionsRow}
      </div>
    );
  }

  return (
    <div className="sm:hidden">
      <header className="sticky top-0 z-30 pt-[max(6px,env(safe-area-inset-top))] pb-1.5 px-1.5 flex items-center gap-0.5 bg-[color-mix(in_srgb,var(--rs-canvas)_92%,transparent)] backdrop-blur-[14px] border-b border-line">
        <Button
          variant="ghost"
          icon
          aria-label="Back"
          onClick={handleBack}
          className="w-10 h-10 shrink-0"
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
        </Button>
        <div className="flex-1 min-w-0 flex flex-col">
          <span className="rs-xs text-subtle truncate">{section || "Resiliessance"}</span>
          <h1 className="rs-h3 text-[17px] leading-[22px] text-ink truncate">{title}</h1>
        </div>
        {iconButtons(false)}
      </header>
      {chipRow}
      {actionsRow}
    </div>
  );
}

export function MobileTabBar() {
  const pathname = usePathname() || "/v2";
  const router = useRouter();
  const { counts, openCapture } = useV2Shell();

  const activeTab = getMobileTab(pathname);

  function goTab(tab: MobileTabId) {
    router.push(MOBILE_ROOT_ROUTES[tab]);
  }

  return (
    <nav
      aria-label="Primary"
      className="sm:hidden fixed left-0 right-0 bottom-0 z-[45] h-[84px] px-2 pt-2 pb-[max(26px,env(safe-area-inset-bottom))] bg-[color-mix(in_srgb,var(--rs-surface)_92%,transparent)] backdrop-blur-[16px] border-t border-line grid grid-cols-5 items-start"
    >
      <button
        type="button"
        onClick={() => goTab("today")}
        className={cn(
          "flex flex-col items-center justify-center gap-[3px] h-[50px] bg-transparent border-0 cursor-pointer transition-transform duration-[100ms] active:scale-[0.94]",
          activeTab === "today" ? "text-brand-ink" : "text-subtle"
        )}
      >
        <House className="w-6 h-6" strokeWidth={1.75} />
        <span className="text-[11px] leading-[13px] font-semibold">Today</span>
      </button>

      <button
        type="button"
        onClick={() => goTab("money")}
        className={cn(
          "flex flex-col items-center justify-center gap-[3px] h-[50px] bg-transparent border-0 cursor-pointer transition-transform duration-[100ms] active:scale-[0.94]",
          activeTab === "money" ? "text-brand-ink" : "text-subtle"
        )}
      >
        <Wallet className="w-6 h-6" strokeWidth={1.75} />
        <span className="text-[11px] leading-[13px] font-semibold">Money</span>
      </button>

      <div className="grid place-items-center">
        <button
          type="button"
          aria-label="Capture"
          onClick={() => openCapture({ tab: "type" })}
          className="w-14 h-14 -mt-3.5 rounded-[var(--rs-r-fab)] bg-brand text-on-brand shadow-fab border-0 grid place-items-center cursor-pointer transition-transform duration-[100ms] active:scale-[0.94]"
        >
          <Plus className="w-6 h-6" strokeWidth={2.25} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => goTab("routines")}
        className={cn(
          "relative flex flex-col items-center justify-center gap-[3px] h-[50px] bg-transparent border-0 cursor-pointer transition-transform duration-[100ms] active:scale-[0.94]",
          activeTab === "routines" ? "text-brand-ink" : "text-subtle"
        )}
      >
        <CircleCheck className="w-6 h-6" strokeWidth={1.75} />
        {counts.tasks > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 left-[calc(50%+8px)] w-2 h-2 rounded-full bg-brand"
          />
        )}
        <span className="text-[11px] leading-[13px] font-semibold">Routines</span>
      </button>

      <button
        type="button"
        onClick={() => goTab("spaces")}
        className={cn(
          "flex flex-col items-center justify-center gap-[3px] h-[50px] bg-transparent border-0 cursor-pointer transition-transform duration-[100ms] active:scale-[0.94]",
          activeTab === "spaces" ? "text-brand-ink" : "text-subtle"
        )}
      >
        <LayoutGrid className="w-6 h-6" strokeWidth={1.75} />
        <span className="text-[11px] leading-[13px] font-semibold">Spaces</span>
      </button>
    </nav>
  );
}
