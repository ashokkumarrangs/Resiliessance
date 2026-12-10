"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  NavItem,
  V2_FOOTER_NAV,
  V2_NAV_GROUPS,
  V2_TOP_NAV,
  isNavItemActive,
} from "@/lib/v2/navigation";
import { Count, Divider, Kbd } from "@/components/v2/ui";
import { V2Icon } from "./V2Icon";
import { useV2Shell } from "./ShellContext";

const COLLAPSE_STORAGE_KEY = "resiliessance_v2_sidebar_groups";

export function DesktopSidebar() {
  const pathname = usePathname() || "/v2";
  const {
    counts,
    userFirstName,
    setPaletteOpen,
    setAgentOpen,
    railExpanded,
    setRailExpanded,
  } = useV2Shell();

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [hoverExpanded, setHoverExpanded] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COLLAPSE_STORAGE_KEY);
      if (raw) setCollapsedGroups(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  function toggleGroup(id: string) {
    setCollapsedGroups((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  function isSubActive(href: string, matchPrefixes?: string[]): boolean {
    if (matchPrefixes) {
      return matchPrefixes.some((p) => pathname === p || pathname.startsWith(p));
    }
    return pathname === href || pathname.startsWith(href + "/");
  }

  const isTabletOverlayOpen = railExpanded || hoverExpanded;

  function renderFullSidebar(isOverlay = false) {
    return (
      <div className="flex flex-col gap-1 min-h-full">
        {/* Brand row */}
        <Link
          href="/v2"
          onClick={() => isOverlay && setRailExpanded(false)}
          className="flex items-center gap-2.5 px-2 pt-1.5 pb-3.5 shrink-0 no-underline text-ink"
        >
          <img src="/logo.svg" alt="Resiliessance" className="w-7 h-7 shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="font-display text-[16px] leading-[20px] font-semibold text-ink truncate">
              Resiliessance
            </span>
            <span className="rs-xs text-subtle truncate">{userFirstName}’s workspace</span>
          </div>
        </Link>

        {/* Search field button */}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="h-9 px-2.5 mb-2 rounded-[var(--rs-r-md)] bg-track border-0 flex items-center gap-2 text-[13px] text-subtle hover:text-ink cursor-pointer shrink-0 transition-colors"
        >
          <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 text-left">Search</span>
          <Kbd>⌘K</Kbd>
        </button>

        {/* Top items */}
        <div className="flex flex-col gap-1 shrink-0">
          {V2_TOP_NAV.map((item) => renderNavItem(item, isOverlay))}
        </div>

        {/* Grouped items */}
        {V2_NAV_GROUPS.map((group) => {
          const isCollapsed = !!collapsedGroups[group.id];
          return (
            <div key={group.id} className="flex flex-col gap-0.5 shrink-0">
              <button
                type="button"
                aria-expanded={!isCollapsed}
                onClick={() => toggleGroup(group.id)}
                className="rs-cap w-full px-2.5 pt-3.5 pb-1.5 bg-transparent border-0 flex items-center justify-between cursor-pointer hover:text-ink"
              >
                <span>{group.label}</span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.75} />
                )}
              </button>
              {!isCollapsed && (
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => renderNavItem(item, isOverlay))}
                </div>
              )}
            </div>
          );
        })}

        <div className="mt-auto pt-2 shrink-0">
          <Divider spaced />
          <div className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => {
                setAgentOpen(true);
                if (isOverlay) setRailExpanded(false);
              }}
              className="h-[34px] px-2.5 rounded-[var(--rs-r-sm)] border-0 bg-transparent flex items-center gap-2.5 text-[14px] font-medium text-ink-2 hover:bg-canvas cursor-pointer shrink-0 w-full text-left"
            >
              <V2Icon name="chat" className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">Ask the Agent</span>
              <Kbd>⌘J</Kbd>
            </button>
            {V2_FOOTER_NAV.map((item) => renderNavItem(item, isOverlay))}
          </div>
        </div>
      </div>
    );
  }

  function renderNavItem(item: NavItem, isOverlay = false) {
    const active = isNavItemActive(pathname, item);
    const count = item.countKey ? counts[item.countKey] : undefined;

    return (
      <div key={item.id} className="flex flex-col shrink-0">
        <Link
          href={item.href}
          onClick={() => isOverlay && setRailExpanded(false)}
          className={cn(
            "h-[34px] px-2.5 rounded-[var(--rs-r-sm)] flex items-center gap-2.5 text-[14px] font-medium no-underline transition-[background-color,color,box-shadow] duration-[120ms]",
            active
              ? "bg-brand !text-on-brand shadow-brand"
              : "text-ink-2 hover:bg-canvas"
          )}
        >
          <V2Icon name={item.icon} className="w-4 h-4 shrink-0" />
          <span className="flex-1 truncate">{item.label}</span>
          {count !== undefined && count > 0 && (
            <Count inActiveNav={active}>{count}</Count>
          )}
        </Link>
        {active && item.subItems && item.subItems.length > 0 && (
          <div className="flex flex-col gap-0.5 pl-[30px] pt-0.5 pb-1">
            {item.subItems.map((sub) => {
              const subActive = isSubActive(sub.href, sub.matchPrefixes);
              return (
                <Link
                  key={sub.href}
                  href={sub.href}
                  onClick={() => isOverlay && setRailExpanded(false)}
                  className={cn(
                    "h-[30px] px-2.5 rounded-[var(--rs-r-xs)] flex items-center text-[13px] no-underline transition-colors duration-[120ms]",
                    subActive
                      ? "bg-brand-soft text-brand-ink font-semibold"
                      : "text-subtle hover:text-ink"
                  )}
                >
                  {sub.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const allItems = [
    ...V2_TOP_NAV,
    ...V2_NAV_GROUPS.flatMap((g) => g.items),
    ...V2_FOOTER_NAV,
  ];

  return (
    <>
      {/* Desktop full sidebar (≥ 1024px) */}
      <aside
        aria-label="Primary navigation"
        className="hidden lg:flex flex-col w-[248px] min-w-[220px] shrink-0 sticky top-0 h-dvh overflow-y-auto bg-surface border-r border-line px-3 py-4"
      >
        {renderFullSidebar(false)}
      </aside>

      {/* Tablet icon rail (640px – 1023px) */}
      <div
        className="hidden sm:block lg:hidden relative w-[72px] shrink-0"
        onMouseEnter={() => setHoverExpanded(true)}
        onMouseLeave={() => setHoverExpanded(false)}
      >
        <aside
          aria-label="Navigation rail"
          className="sticky top-0 h-dvh w-[72px] overflow-y-auto rs-no-scrollbar bg-surface border-r border-line py-4 px-3 flex flex-col items-center gap-1.5"
        >
          <Link href="/v2" title="Resiliessance" className="mb-2 shrink-0">
            <img src="/logo.svg" alt="Resiliessance" className="w-7 h-7" />
          </Link>
          <button
            type="button"
            title="Search (⌘K)"
            aria-label="Search"
            onClick={() => setPaletteOpen(true)}
            className="w-10 h-10 rounded-[var(--rs-r-md)] bg-track text-subtle hover:text-ink grid place-items-center border-0 cursor-pointer shrink-0 mb-1"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {allItems.map((item) => {
            const active = isNavItemActive(pathname, item);
            return (
              <Link
                key={item.id}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  "w-10 h-10 rounded-[var(--rs-r-md)] grid place-items-center shrink-0 no-underline transition-colors",
                  active
                    ? "bg-brand !text-on-brand shadow-brand"
                    : "text-ink-2 hover:bg-canvas"
                )}
              >
                <V2Icon name={item.icon} className="w-5 h-5" />
              </Link>
            );
          })}

          <div className="mt-auto pt-2 shrink-0">
            <button
              type="button"
              title="Ask the Agent (⌘J)"
              aria-label="Ask the Agent"
              onClick={() => setAgentOpen(true)}
              className="w-10 h-10 rounded-[var(--rs-r-md)] bg-transparent text-ink-2 hover:bg-canvas grid place-items-center border-0 cursor-pointer"
            >
              <V2Icon name="chat" className="w-5 h-5" />
            </button>
          </div>
        </aside>

        {/* Expanded overlay on hover or `[` key */}
        {isTabletOverlayOpen && (
          <aside
            aria-label="Expanded navigation"
            className="fixed left-0 top-0 bottom-0 z-40 w-[248px] bg-surface border-r border-line shadow-overlay px-3 py-4 overflow-y-auto animate-[rs-slide-in_180ms_var(--rs-ease)]"
          >
            {renderFullSidebar(true)}
          </aside>
        )}
      </div>
    </>
  );
}
