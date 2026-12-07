"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { ResponsiveModal, Drawer, BottomSheet, Button } from "@/components/v2/ui";
import { useIsMobileViewport } from "@/components/v2/ui/Overlay";
import { V2ShellStateProvider, useV2Shell } from "./ShellContext";
import { V2PageProvider } from "./PageContext";
import { DesktopSidebar } from "./DesktopSidebar";
import { DesktopTopBar } from "./DesktopTopBar";
import { MobileTabBar, MobileTopBar } from "./MobileAppBar";
import { AlertsMobileSheet } from "./AlertsOverlay";
import { CommandPalette } from "./CommandPalette";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT"
  );
}

function GlobalShortcuts() {
  const {
    paletteOpen,
    setPaletteOpen,
    agentOpen,
    setAgentOpen,
    captureOpen,
    openCapture,
    closeCapture,
    alertsOpen,
    setAlertsOpen,
    weeklyReviewOpen,
    setWeeklyReviewOpen,
    setRailExpanded,
  } = useV2Shell();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.defaultPrevented) return;

      const mod = e.metaKey || e.ctrlKey;

      // Esc closes the top-most overlay (§7.1)
      if (e.key === "Escape") {
        if (paletteOpen) {
          e.preventDefault();
          setPaletteOpen(false);
          return;
        }
        if (agentOpen) {
          e.preventDefault();
          setAgentOpen(false);
          return;
        }
        if (captureOpen) {
          e.preventDefault();
          closeCapture();
          return;
        }
        if (weeklyReviewOpen) {
          e.preventDefault();
          setWeeklyReviewOpen(false);
          return;
        }
        if (alertsOpen) {
          e.preventDefault();
          setAlertsOpen(false);
          return;
        }
        return;
      }

      // ⌘/Ctrl K -> Command palette
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!paletteOpen);
        return;
      }

      // ⌘/Ctrl J -> Data Agent
      if (mod && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setAgentOpen(!agentOpen);
        return;
      }

      if (mod || e.altKey || isTypingTarget(e.target)) return;

      // C -> Open Capture (Type tab)
      if (e.key.toLowerCase() === "c" && !e.shiftKey) {
        e.preventDefault();
        openCapture({ tab: "type" });
        return;
      }

      // [ -> Toggle tablet icon rail
      if (e.key === "[") {
        e.preventDefault();
        setRailExpanded((v) => !v);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    paletteOpen,
    setPaletteOpen,
    agentOpen,
    setAgentOpen,
    captureOpen,
    openCapture,
    closeCapture,
    alertsOpen,
    setAlertsOpen,
    weeklyReviewOpen,
    setWeeklyReviewOpen,
    setRailExpanded,
  ]);

  return null;
}

/** Placeholder global overlays for Phase 2 (replaced with full O2 / O3 / O5 implementations in Phases 3 & 9). */
function Phase2OverlayHosts() {
  const isMobile = useIsMobileViewport(640);
  const {
    captureOpen,
    closeCapture,
    agentOpen,
    setAgentOpen,
    weeklyReviewOpen,
    setWeeklyReviewOpen,
  } = useV2Shell();

  return (
    <>
      <CommandPalette />
      {isMobile && <AlertsMobileSheet />}

      <ResponsiveModal
        open={captureOpen}
        onClose={closeCapture}
        title="Capture"
        maxWidth={680}
        tall
        zIndex={70}
      >
        <p className="rs-sm text-ink-2">
          Quick Capture (Type, Speak, Ask &amp; Quick launch) will be wired in Phase 9.
        </p>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={closeCapture}>
            Close
          </Button>
        </div>
      </ResponsiveModal>

      {isMobile ? (
        <BottomSheet
          open={agentOpen}
          onClose={() => setAgentOpen(false)}
          title="Data Agent"
          tall
          zIndex={110}
        >
          <p className="rs-sm text-ink-2">
            Read-only conversational Data Agent will be wired in Phase 9.
          </p>
        </BottomSheet>
      ) : (
        <Drawer
          open={agentOpen}
          onClose={() => setAgentOpen(false)}
          title="Data Agent"
          width={540}
          zIndex={80}
        >
          <p className="rs-sm text-ink-2">
            Read-only conversational Data Agent will be wired in Phase 9.
          </p>
        </Drawer>
      )}

      <ResponsiveModal
        open={weeklyReviewOpen}
        onClose={() => setWeeklyReviewOpen(false)}
        title="Executive weekly review"
        maxWidth={760}
        tall
        zIndex={70}
      >
        <p className="rs-sm text-ink-2">
          Weekly Life Review &amp; Momentum Score will be wired in Phase 3.
        </p>
      </ResponsiveModal>
    </>
  );
}

function V2ShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/v2";
  const router = useRouter();
  const isMobile = useIsMobileViewport(640);

  // Pull-to-refresh state on mobile scroll container
  const scrollRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  // Standalone routes without the app shell chrome
  if (pathname.startsWith("/v2/sign-in") || pathname.startsWith("/v2/ui-kit")) {
    return <>{children}</>;
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (!isMobile || refreshing) return;
    if ((scrollRef.current?.scrollTop || 0) <= 0) {
      startYRef.current = e.touches[0]?.clientY ?? null;
    } else {
      startYRef.current = null;
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (startYRef.current === null || refreshing) return;
    const dy = (e.touches[0]?.clientY ?? startYRef.current) - startYRef.current;
    if (dy > 0) {
      setPullDist(Math.min(72, dy * 0.45));
    }
  }

  function handleTouchEnd() {
    if (startYRef.current === null) return;
    if (pullDist >= 48 && !refreshing) {
      setRefreshing(true);
      router.refresh();
      window.dispatchEvent(new CustomEvent("app-refresh"));
      window.setTimeout(() => {
        setRefreshing(false);
        setPullDist(0);
      }, 650);
    } else {
      setPullDist(0);
    }
    startYRef.current = null;
  }

  return (
    <div className="min-h-dvh w-full flex bg-canvas text-ink">
      <GlobalShortcuts />
      <DesktopSidebar />

      <div className="flex-1 min-w-0 flex flex-col min-h-dvh">
        <DesktopTopBar />

        <div
          ref={scrollRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex-1 min-w-0 overflow-y-auto sm:overflow-visible"
        >
          <MobileTopBar />
          {(pullDist > 12 || refreshing) && (
            <div
              className="sm:hidden flex items-center justify-center py-2 text-brand"
              aria-live="polite"
            >
              <Loader2 className="w-6 h-6 animate-[rs-spin_0.7s_linear_infinite]" strokeWidth={2} />
            </div>
          )}
          <main className="min-w-0">{children}</main>
        </div>

        <MobileTabBar />
      </div>

      <Phase2OverlayHosts />
    </div>
  );
}

export function V2Shell({ children }: { children: React.ReactNode }) {
  return (
    <V2ShellStateProvider>
      <V2PageProvider>
        <V2ShellInner>{children}</V2ShellInner>
      </V2PageProvider>
    </V2ShellStateProvider>
  );
}
