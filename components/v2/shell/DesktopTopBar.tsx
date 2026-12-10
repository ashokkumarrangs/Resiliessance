"use client";

import React, { useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronRight, MessageSquare, Moon, Plus, Search, Sun } from "lucide-react";
import { getRouteInfo } from "@/lib/v2/navigation";
import { useV2Theme } from "@/lib/v2/theme";
import { AlertBadge, Button, Kbd } from "@/components/v2/ui";
import { useV2PageConfig } from "./PageContext";
import { useV2Shell } from "./ShellContext";
import { AlertsPopover } from "./AlertsOverlay";

export function DesktopTopBar() {
  const pathname = usePathname() || "/v2";
  const router = useRouter();
  const { config } = useV2PageConfig();
  const {
    alerts,
    setPaletteOpen,
    alertsOpen,
    setAlertsOpen,
    setAgentOpen,
    openCapture,
  } = useV2Shell();
  const { resolvedTheme, toggleTheme } = useV2Theme();
  const bellRef = useRef<HTMLButtonElement>(null);

  const routeInfo = getRouteInfo(pathname);
  const title = config.title || routeInfo.title;
  const section = config.breadcrumb ?? routeInfo.section;

  return (
    <header className="hidden sm:flex flex-wrap items-center justify-between gap-2.5 lg:gap-3 sticky top-0 z-30 bg-[color-mix(in_srgb,var(--rs-canvas)_92%,transparent)] backdrop-blur-[10px] border-b border-line px-6 lg:px-10 py-3.5">
      {/* Left: breadcrumb or page title */}
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {section ? (
          <>
            <span className="text-[14px] text-subtle truncate">{section}</span>
            <ChevronRight className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
            <span className="rs-h3 text-ink truncate">{title}</span>
          </>
        ) : (
          <span className="rs-h3 text-ink truncate">{title}</span>
        )}
      </div>

      {/* Right: page actions, search field, Agent, theme, bell, Capture C */}
      <div className="flex flex-wrap items-center justify-end gap-2 max-w-full">
        {config.actions && (
          <div className="flex flex-wrap items-center gap-2 mr-0.5">{config.actions}</div>
        )}

        <Button
          variant="secondary"
          icon
          onClick={() => setPaletteOpen(true)}
          aria-label="Search everything"
          className="lg:hidden"
        >
          <Search className="w-4 h-4" strokeWidth={1.75} />
        </Button>

        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="hidden lg:flex items-center gap-2 h-10 px-3 rounded-[var(--rs-r-lg)] bg-track border-0 text-[13px] text-subtle hover:text-ink cursor-pointer min-w-[200px] xl:min-w-[220px] transition-colors"
        >
          <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 text-left truncate">Search everything</span>
          <Kbd>⌘K</Kbd>
        </button>

        {/* TEMP: Switch to V1 home */}
        <Button
          variant="secondary"
          size="sm"
          onClick={() => router.push("/")}
          title="Switch to V1 Home (temporary)"
        >
          V1
        </Button>

        <Button
          variant="secondary"
          onClick={() => setAgentOpen(true)}
          aria-label="Ask the Agent"
        >
          <MessageSquare className="w-4 h-4" strokeWidth={1.75} />
          <span className="hidden xl:inline">Agent</span>
        </Button>

        <Button
          variant="ghost"
          icon
          aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          onClick={toggleTheme}
        >
          {resolvedTheme === "dark" ? (
            <Sun className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <Moon className="w-5 h-5" strokeWidth={1.75} />
          )}
        </Button>

        <div className="relative">
          <Button
            ref={bellRef}
            variant="ghost"
            icon
            aria-label="Alerts"
            aria-expanded={alertsOpen}
            onClick={() => setAlertsOpen(!alertsOpen)}
          >
            <Bell className="w-5 h-5" strokeWidth={1.75} />
          </Button>
          <AlertBadge count={alerts.length} />
          <AlertsPopover anchorRef={bellRef} />
        </div>

        <Button variant="primary" onClick={() => openCapture({ tab: "type" })} kbd="C">
          <Plus className="w-4 h-4" strokeWidth={2} />
          <span>Capture</span>
        </Button>
      </div>
    </header>
  );
}
