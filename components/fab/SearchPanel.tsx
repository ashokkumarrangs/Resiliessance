"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Search, X, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

// All navigable routes in the app — for instant client-side route matching
const ALL_ROUTES = [
  { label: "Dashboard", href: "/", icon: "🏠" },
  { label: "Reports", href: "/reports/all", icon: "📊" },
  { label: "Activity Timeline", href: "/activity-timeline/timeline", icon: "⏱️" },
  // Finance
  { label: "Finance — Expenses", href: "/finance/transactions/expense", icon: "💰" },
  { label: "Finance — Income", href: "/finance/transactions/income", icon: "💵" },
  { label: "Finance — Transfer", href: "/finance/transactions/transfer", icon: "🔄" },
  { label: "Finance — Subscriptions", href: "/finance/subscriptions", icon: "📅" },
  { label: "Finance — Liquidity", href: "/finance/liquidity", icon: "💧" },
  { label: "Finance — Liabilities", href: "/finance/view-liability", icon: "📉" },
  { label: "Finance — Receivables", href: "/finance/view-receivable", icon: "🤝" },
  { label: "Finance — Assets", href: "/finance/view-assets", icon: "🏦" },
  { label: "Finance — Savings", href: "/finance/savings", icon: "🎯" },
  { label: "Finance — Budget", href: "/finance/current-budget", icon: "📋" },
  { label: "Finance — Net Worth", href: "/finance/net-worth", icon: "📈" },
  // Habits
  { label: "Habits — Daily Log", href: "/habits/daily-log", icon: "✅" },
  { label: "Habits — Analytics", href: "/habits/view", icon: "👁️" },
  { label: "Habits — Add Habit", href: "/habits/add", icon: "➕" },
  { label: "Habits — Manage", href: "/habits/manage", icon: "⚙️" },
  // Workout
  { label: "Workout — Logger", href: "/workout/logger", icon: "💪" },
  { label: "Workout — Templates", href: "/workout/templates", icon: "📋" },
  { label: "Workout — History", href: "/workout/history", icon: "📆" },
  { label: "Workout — Stopwatch", href: "/workout/stopwatch", icon: "⏱️" },
  { label: "Workout — Timer", href: "/workout/timer", icon: "⏲️" },
  // Nutrition
  { label: "Nutrition — Daily Log", href: "/nutrition/logs", icon: "🍎" },
  { label: "Nutrition — Biometrics", href: "/nutrition/biometrics", icon: "🏃" },
  { label: "Nutrition — Library", href: "/nutrition/library", icon: "📚" },
  // Tasks
  { label: "Tasks — Inbox", href: "/tasks/inbox", icon: "📥" },
  { label: "Tasks — Today", href: "/tasks/today", icon: "⭐" },
  { label: "Tasks — Week", href: "/tasks/week", icon: "🗓️" },
  { label: "Tasks — Workspace", href: "/tasks/workspace", icon: "🗂️" },
  // Second Brain
  { label: "Second Brain — Cards", href: "/second-brain/cards", icon: "💡" },
  { label: "Second Brain — Inbox", href: "/second-brain/inbox", icon: "📥" },
  { label: "Second Brain — Review", href: "/second-brain/review", icon: "🔄" },
  // Skills
  { label: "Skills — Focus", href: "/skills/focus", icon: "🎯" },
  { label: "Skills — Plan", href: "/skills/plan", icon: "🗓️" },
  { label: "Skills — Archive", href: "/skills/archive", icon: "🗃️" },
  // Vehicles
  { label: "Vehicles — Fuel", href: "/vehicles/fuel", icon: "⛽" },
  { label: "Vehicles — Service", href: "/vehicles/service", icon: "🔧" },
  { label: "Vehicles — Mileage", href: "/vehicles/mileage", icon: "🛣️" },
  // Pets
  { label: "Pets", href: "/pets/pets", icon: "🐾" },
  // Inventory
  { label: "Inventory", href: "/inventory", icon: "📦" },
  // SquareShift
  { label: "SquareShift — Today", href: "/squareshift/today", icon: "🔷" },
  { label: "Settings", href: "/settings", icon: "⚙️" },
];

interface SearchResult {
  label: string;
  href: string;
  icon: string;
  meta?: string;
}

interface GroupedResults {
  pages: SearchResult[];
  finance: SearchResult[];
  tasks: SearchResult[];
  habits: SearchResult[];
  brain: SearchResult[];
  workout: SearchResult[];
  vehicles: SearchResult[];
  pets: SearchResult[];
  inventory: SearchResult[];
  skills: SearchResult[];
}

const EMPTY: GroupedResults = {
  pages: [],
  finance: [],
  tasks: [],
  habits: [],
  brain: [],
  workout: [],
  vehicles: [],
  pets: [],
  inventory: [],
  skills: [],
};

function fuzzyMatch(text: string, query: string): boolean {
  const t = text.toLowerCase();
  const q = query.toLowerCase();
  // Simple contains match — fast and predictable
  return t.includes(q);
}

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchPanel({ isOpen, onClose }: SearchPanelProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GroupedResults>(EMPTY);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset & focus on open
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults(EMPTY);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();

    // Page-level fuzzy search is always instant
    const pageMatches = ALL_ROUTES.filter((r) =>
      fuzzyMatch(r.label, trimmed)
    ).map((r) => ({ label: r.label, href: r.href, icon: r.icon }));

    if (trimmed.length < 2) {
      setResults({ ...EMPTY, pages: pageMatches });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(
        `/api/global-search?q=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();

      setResults({
        pages: pageMatches,
        finance: (data.finance ?? []).map((r: any) => ({
          label: `${r.category}${r.subcategory ? ` › ${r.subcategory}` : ""} — ₹${r.amount}`,
          href: "/finance/transactions/expense",
          icon: r.type === "Income" ? "💵" : r.type === "Transfer" ? "🔄" : "💰",
          meta: r.notes || r.date,
        })),
        tasks: (data.tasks ?? []).map((r: any) => ({
          label: r.source === "SquareShift" ? `[SquareShift] ${r.task}` : r.task,
          href: r.source === "SquareShift" ? "/squareshift/today" : "/tasks/inbox",
          icon: r.status === "Completed" ? "✅" : "📝",
          meta: r.status,
        })),
        habits: (data.habits ?? []).map((r: any) => ({
          label: r.habit_name,
          href: "/habits/daily-log",
          icon: "✅",
        })),
        brain: (data.brain ?? []).map((r: any) => ({
          label: r.title,
          href: "/second-brain/cards",
          icon: "💡",
          meta: r.type,
        })),
        workout: (data.workout ?? []).map((r: any) => ({
          label: r.workout_name,
          href: "/workout/history",
          icon: "💪",
          meta: r.date,
        })),
        vehicles: (data.vehicles ?? []).map((r: any) => ({
          label: `${r.vehicle_name}${r.model ? ` (${r.model})` : ""}`,
          href: "/vehicles/details",
          icon: "🚗",
          meta: r.license_plate,
        })),
        pets: (data.pets ?? []).map((r: any) => ({
          label: `${r.name}${r.breed ? ` (${r.breed})` : ""}`,
          href: "/pets/profile",
          icon: "🐾",
          meta: r.species,
        })),
        inventory: (data.inventory ?? []).map((r: any) => ({
          label: r.name,
          href: "/inventory/items",
          icon: "📦",
        })),
        skills: (data.skills ?? []).map((r: any) => ({
          label: r.name,
          href: "/skills/focus",
          icon: "🎯",
          meta: r.category,
        })),
      });
    } catch {
      // Silently degrade to page-only results
      setResults({ ...EMPTY, pages: pageMatches });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query) {
      setResults(EMPTY);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    debounceRef.current = setTimeout(() => runSearch(query), 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, runSearch]);

  const handleNavigate = (href: string) => {
    router.push(href);
    onClose();
  };

  const totalResults = Object.values(results).flat().length;
  const hasQuery = query.trim().length > 0;

  const sections = [
    { key: "pages", label: "Pages", items: results.pages },
    { key: "finance", label: "Finance", items: results.finance },
    { key: "tasks", label: "Tasks", items: results.tasks },
    { key: "habits", label: "Habits", items: results.habits },
    { key: "brain", label: "Second Brain", items: results.brain },
    { key: "workout", label: "Workout", items: results.workout },
    { key: "vehicles", label: "Vehicles", items: results.vehicles },
    { key: "pets", label: "Pets", items: results.pets },
    { key: "inventory", label: "Inventory", items: results.inventory },
    { key: "skills", label: "Skills", items: results.skills },
  ] as const;

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[210] bg-background/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Bottom sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-[220] bg-card border-t border-border rounded-t-3xl shadow-zenith animate-in slide-in-from-bottom duration-300 sm:max-w-md md:max-w-2xl lg:max-w-4xl xl:max-w-5xl sm:mx-auto flex flex-col max-h-[85vh]">
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>

        {/* Search input */}
        <div className="px-4 pt-2 pb-3 shrink-0">
          <div className="flex items-center gap-3 bg-muted rounded-2xl px-4 py-3">
            <Search size={18} className="text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pages, tasks, habits, notes…"
              className="flex-1 bg-transparent text-sm font-medium text-foreground placeholder:text-muted-foreground/60 outline-none"
              onKeyDown={(e) => e.key === "Escape" && onClose()}
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="text-muted-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="overflow-y-auto flex-1 px-4 pb-8">
          {!hasQuery && (
            <p className="text-xs text-muted-foreground/60 font-medium text-center py-8">
              Start typing to search across your entire app
            </p>
          )}

          {hasQuery && isLoading && (
            <p className="text-xs text-muted-foreground/60 font-medium text-center py-6">
              Searching…
            </p>
          )}

          {hasQuery && !isLoading && totalResults === 0 && (
            <p className="text-xs text-muted-foreground/60 font-medium text-center py-8">
              No results for "{query}"
            </p>
          )}

          {sections.map(({ key, label, items }) =>
            items.length === 0 ? null : (
              <div key={key} className="mb-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 px-1 mb-1.5">
                  {label}
                </p>
                <div className="space-y-1">
                  {items.map((item, i) => (
                    <button
                      key={i}
                      onClick={() => handleNavigate(item.href)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-muted transition-all text-left cursor-pointer group"
                    >
                      <span className="text-base w-6 text-center shrink-0">
                        {item.icon}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.label}
                        </p>
                        {item.meta && (
                          <p className="text-xs text-muted-foreground truncate">
                            {item.meta}
                          </p>
                        )}
                      </div>
                      <ArrowRight
                        size={14}
                        className="text-muted-foreground/40 group-hover:text-muted-foreground shrink-0 transition-colors"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </>
  );
}
