"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Car,
  ChevronRight,
  CircleCheck,
  Download,
  Dumbbell,
  GraduationCap,
  Inbox,
  Leaf,
  MessageSquare,
  Moon,
  Package,
  PawPrint,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { V2_PALETTE_DESTINATIONS } from "@/lib/v2/navigation";
import { useV2Theme } from "@/lib/v2/theme";
import { formatDate, formatINR } from "@/lib/v2/format";
import { Button, Kbd, Lead, Pill, Skeleton } from "@/components/v2/ui";
import { useV2Shell } from "./ShellContext";

interface PaletteItem {
  id: string;
  label: string;
  meta?: string;
  right?: string;
  pill?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

interface PaletteGroup {
  title: string;
  totalCount?: number;
  items: PaletteItem[];
}

interface SearchApiResponse {
  finance: Array<{
    id: string;
    date: string;
    category: string;
    subcategory: string | null;
    notes: string | null;
    amount: number;
    type: string;
  }>;
  tasks: Array<{
    id: string;
    task: string;
    status: string;
    source: "personal" | "SquareShift";
  }>;
  habits: Array<{ id: string; habit_name: string }>;
  brain: Array<{ id: string; title: string; type: string }>;
  workout: Array<{ id: string; date: string; workout_name: string }>;
  vehicles: Array<{ id: string; vehicle_name: string; model: string | null; license_plate: string | null }>;
  pets: Array<{ id: string; name: string; species: string | null; breed: string | null }>;
  inventory: Array<{ id: string; name: string }>;
  skills: Array<{ id: string; name: string; category: string | null }>;
}

export function CommandPalette() {
  const router = useRouter();
  const { toggleTheme } = useV2Theme();
  const {
    paletteOpen,
    setPaletteOpen,
    setAgentOpen,
    openCapture,
    setWeeklyReviewOpen,
  } = useV2Shell();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [remote, setRemote] = useState<SearchApiResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (paletteOpen) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery("");
      setSelectedIndex(0);
      setRemote(null);
      setSearching(false);
      const t = window.setTimeout(() => inputRef.current?.focus(), 10);
      return () => window.clearTimeout(t);
    } else {
      prevFocusRef.current?.focus?.({ preventScroll: true });
    }
  }, [paletteOpen]);

  // 300ms debounced /api/global-search for queries >= 2 chars
  useEffect(() => {
    if (!paletteOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setRemote(null);
      setSearching(false);
      return;
    }

    setSearching(true);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/global-search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data: SearchApiResponse = await res.json();
          setRemote(data);
        }
      } catch {
        // ignore aborted or failed fetches
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, paletteOpen]);

  function closeAndGo(href: string) {
    setPaletteOpen(false);
    router.push(href);
  }

  const groups: PaletteGroup[] = useMemo(() => {
    const trimmed = query.trim();
    const ql = trimmed.toLowerCase();

    if (!ql) {
      const jumpTo: PaletteItem[] = V2_PALETTE_DESTINATIONS.slice(0, 8).map((d) => ({
        id: `dest-${d.href}`,
        label: d.label,
        icon: <ChevronRight className="w-4 h-4" strokeWidth={1.75} />,
        onSelect: () => closeAndGo(d.href),
      }));

      const actions: PaletteItem[] = [
        {
          id: "act-expense",
          label: "Log expense",
          icon: <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => closeAndGo("/v2/finance/transactions/expense"),
        },
        {
          id: "act-transfer",
          label: "New transfer",
          icon: <ArrowLeftRight className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => closeAndGo("/v2/finance/transactions/transfer"),
        },
        {
          id: "act-workout",
          label: "Start workout",
          icon: <Dumbbell className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => closeAndGo("/v2/workout/logger"),
        },
        {
          id: "act-weekly",
          label: "Weekly Life Review",
          icon: <Star className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => {
            setPaletteOpen(false);
            setWeeklyReviewOpen(true);
          },
        },
        {
          id: "act-agent",
          label: "Ask the Agent",
          icon: <MessageSquare className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => {
            setPaletteOpen(false);
            setAgentOpen(true);
          },
        },
        {
          id: "act-theme",
          label: "Toggle theme",
          icon: <Moon className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => {
            toggleTheme();
            setPaletteOpen(false);
          },
        },
        {
          id: "act-backup",
          label: "Export backup",
          icon: <Download className="w-4 h-4" strokeWidth={1.75} />,
          onSelect: () => closeAndGo("/v2/settings#backup"),
        },
      ];

      return [
        { title: "Jump to", items: jumpTo },
        { title: "Actions", items: actions },
      ];
    }

    const out: PaletteGroup[] = [];

    const destMatches = V2_PALETTE_DESTINATIONS.filter(
      (d) => d.label.toLowerCase().includes(ql) || d.keywords.toLowerCase().includes(ql)
    )
      .slice(0, 6)
      .map<PaletteItem>((d) => ({
        id: `dest-${d.href}-${d.label}`,
        label: d.label,
        icon: <ChevronRight className="w-4 h-4" strokeWidth={1.75} />,
        onSelect: () => closeAndGo(d.href),
      }));

    if (destMatches.length > 0) {
      out.push({ title: "Go to", items: destMatches });
    }

    if (remote) {
      if (remote.finance.length > 0) {
        out.push({
          title: "Expenses",
          items: remote.finance.map((f) => ({
            id: `fin-${f.id}`,
            label: `${f.category}${f.subcategory ? ` › ${f.subcategory}` : ""}${f.notes ? ` · ${f.notes}` : ""}`,
            meta: formatDate(f.date),
            right: formatINR(f.type === "Expense" ? -f.amount : f.amount),
            pill: f.type,
            icon:
              f.type === "Income" ? (
                <ArrowDownLeft className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
              ),
            onSelect: () => closeAndGo("/v2/finance"),
          })),
        });
      }

      const personalTasks = remote.tasks.filter((t) => t.source === "personal");
      const workTasks = remote.tasks.filter((t) => t.source === "SquareShift");

      if (personalTasks.length > 0) {
        out.push({
          title: "Tasks",
          items: personalTasks.map((t) => ({
            id: `task-${t.id}`,
            label: t.task,
            meta: t.status,
            pill: "Task",
            icon: <Inbox className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/tasks/today"),
          })),
        });
      }

      if (workTasks.length > 0) {
        out.push({
          title: "Work items",
          items: workTasks.map((t) => ({
            id: `work-${t.id}`,
            label: t.task,
            meta: t.status,
            pill: "Work",
            icon: <Briefcase className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/squareshift/today"),
          })),
        });
      }

      if (remote.habits.length > 0) {
        out.push({
          title: "Habits",
          items: remote.habits.map((h) => ({
            id: `hab-${h.id}`,
            label: h.habit_name,
            pill: "Habit",
            icon: <CircleCheck className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/habits/daily-log"),
          })),
        });
      }

      if (remote.brain.length > 0) {
        out.push({
          title: "Notes",
          items: remote.brain.map((b) => ({
            id: `brain-${b.id}`,
            label: b.title || "Untitled",
            meta: b.type.replace("_", " "),
            pill: "Note",
            icon: <BookOpen className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () =>
              closeAndGo(b.type === "fleeting" ? "/v2/second-brain/inbox" : "/v2/second-brain/cards"),
          })),
        });
      }

      if (remote.workout.length > 0) {
        out.push({
          title: "Workouts",
          items: remote.workout.map((w) => ({
            id: `wk-${w.id}`,
            label: w.workout_name,
            meta: formatDate(w.date),
            pill: "Workout",
            icon: <Dumbbell className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/workout/history/day"),
          })),
        });
      }

      if (remote.vehicles.length > 0) {
        out.push({
          title: "Vehicles",
          items: remote.vehicles.map((v) => ({
            id: `veh-${v.id}`,
            label: v.vehicle_name,
            meta: v.license_plate || v.model || undefined,
            pill: "Vehicle",
            icon: <Car className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/vehicles/fuel"),
          })),
        });
      }

      if (remote.pets.length > 0) {
        out.push({
          title: "Pets",
          items: remote.pets.map((p) => ({
            id: `pet-${p.id}`,
            label: p.name,
            meta: [p.species, p.breed].filter(Boolean).join(" · ") || undefined,
            pill: "Pet",
            icon: <PawPrint className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo(`/v2/pets/pets/${p.id}`),
          })),
        });
      }

      if (remote.inventory.length > 0) {
        out.push({
          title: "Inventory",
          items: remote.inventory.map((i) => ({
            id: `inv-${i.id}`,
            label: i.name,
            pill: "Item",
            icon: <Package className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/inventory"),
          })),
        });
      }

      if (remote.skills.length > 0) {
        out.push({
          title: "Skills",
          items: remote.skills.map((s) => ({
            id: `sk-${s.id}`,
            label: s.name,
            meta: s.category || undefined,
            pill: "Skill",
            icon: <GraduationCap className="w-4 h-4" strokeWidth={1.75} />,
            onSelect: () => closeAndGo("/v2/skills/focus"),
          })),
        });
      }
    }

    return out;
  }, [query, remote, setAgentOpen, setPaletteOpen, setWeeklyReviewOpen, toggleTheme]);

  const flatItems = useMemo(() => groups.flatMap((g) => g.items), [groups]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(Math.max(0, flatItems.length - 1), i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && flatItems[selectedIndex]) {
      e.preventDefault();
      flatItems[selectedIndex].onSelect();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setPaletteOpen(false);
    }
  }

  if (!paletteOpen) return null;

  let runningIndex = -1;
  const trimmed = query.trim();

  return (
    <div
      className="fixed inset-0 z-[120] flex justify-center items-start sm:pt-[72px] sm:px-6 sm:pb-6"
      role="dialog"
      aria-modal="true"
      aria-label="Search"
    >
      <div
        aria-hidden="true"
        onClick={() => setPaletteOpen(false)}
        className="fixed inset-0 bg-[var(--rs-scrim)] animate-[rs-fade-in_150ms_ease-out]"
      />
      <div
        onKeyDown={handleKeyDown}
        className="relative w-full h-dvh sm:h-auto sm:max-w-[680px] sm:max-h-[calc(100dvh-140px)] bg-surface sm:rounded-[var(--rs-r-modal)] shadow-overlay flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] sm:pt-0 animate-[rs-pop_180ms_var(--rs-ease)]"
      >
        {/* Input row */}
        <div className="h-14 px-5 flex items-center gap-3 border-b border-line shrink-0">
          <Search className="w-5 h-5 text-subtle shrink-0" strokeWidth={1.75} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search places and records…"
            aria-label="Search places and records"
            className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[16px] font-medium text-ink placeholder:text-subtle"
          />
          <button
            type="button"
            onClick={() => setPaletteOpen(false)}
            className="bg-transparent border-0 p-0 cursor-pointer"
            aria-label="Close search"
          >
            <Kbd>Esc</Kbd>
          </button>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group.title} className="mb-1">
              <div className="rs-cap px-3 pt-3 pb-1.5 flex items-center justify-between">
                <span>{group.title}</span>
              </div>
              {group.items.map((item) => {
                runningIndex += 1;
                const isSelected = runningIndex === selectedIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIndex(runningIndex)}
                    onClick={item.onSelect}
                    className={cn(
                      "w-full min-h-[44px] px-3 py-2 rounded-[var(--rs-r-md)] border-0 flex items-center gap-3 text-left cursor-pointer transition-colors",
                      isSelected ? "bg-brand-soft" : "bg-transparent hover:bg-brand-soft/60"
                    )}
                  >
                    <Lead size="sm" variant={isSelected ? "acc" : "default"}>
                      {item.icon}
                    </Lead>
                    <span className="flex-1 min-w-0 text-[14px] text-ink font-medium truncate">
                      {item.label}
                    </span>
                    {item.meta && (
                      <span className="rs-xs text-subtle shrink-0">{item.meta}</span>
                    )}
                    {item.right && (
                      <span className="rs-num rs-sm text-ink shrink-0">{item.right}</span>
                    )}
                    {item.pill && <Pill variant="neutral">{item.pill}</Pill>}
                    {isSelected && <Kbd>↵</Kbd>}
                  </button>
                );
              })}
            </div>
          ))}

          {searching && (
            <div className="px-3 py-2 flex flex-col gap-2">
              <div className="rs-cap">Records</div>
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          )}

          {!searching && trimmed.length >= 2 && groups.every((g) => g.title === "Go to") && (
            <div className="border-[1.5px] border-dashed border-line-strong rounded-[var(--rs-r-2xl)] m-2 px-5 py-6 flex flex-col items-center text-center gap-2.5">
              <Search className="w-5 h-5 text-subtle" strokeWidth={1.75} />
              <p className="rs-sm text-ink-2">No matches for “{trimmed}”.</p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPaletteOpen(false);
                  setAgentOpen(true);
                }}
              >
                Ask the Agent instead
              </Button>
            </div>
          )}

          {!searching && trimmed.length > 0 && groups.length === 0 && (
            <div className="border-[1.5px] border-dashed border-line-strong rounded-[var(--rs-r-2xl)] m-2 px-5 py-6 flex flex-col items-center text-center gap-2.5">
              <Search className="w-5 h-5 text-subtle" strokeWidth={1.75} />
              <p className="rs-sm text-ink-2">No matches for “{trimmed}”.</p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setPaletteOpen(false);
                  setAgentOpen(true);
                }}
              >
                Ask the Agent instead
              </Button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-2.5 border-t border-line flex items-center justify-between gap-3 rs-xs text-subtle shrink-0">
          <div className="hidden sm:flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> to move
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> to open
            </span>
          </div>
          <span>Records search from 2 characters</span>
        </div>
      </div>
    </div>
  );
}
