"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Pencil, Plus, Search, Star } from "lucide-react";
import { V2_PALETTE_DESTINATIONS, V2IconName } from "@/lib/v2/navigation";
import { formatNumber } from "@/lib/v2/format";
import {
  Button,
  Card,
  Count,
  EmptyState,
  Lead,
  Pill,
  RowButton,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { V2Icon } from "@/components/v2/shell/V2Icon";

const PINS_STORAGE_KEY = "resiliessance_v2_spaces_pins";
const DEFAULT_PINS = ["logger", "nutrition", "vehicles", "timeline"];

interface SpaceEntry {
  id: string;
  href: string;
  icon: V2IconName;
  label: string;
  sub?: React.ReactNode;
}

export default function V2SpacesPage() {
  const router = useRouter();
  const { counts, spacesMeta, setPaletteOpen, setAgentOpen, setWeeklyReviewOpen } = useV2Shell();
  const [editMode, setEditMode] = useState(false);
  const [pins, setPins] = useState<string[]>(DEFAULT_PINS);

  // Redirect desktop/tablet (>= 640px) to /v2 per UI_SPEC §4.3 S34
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    if (mq.matches) {
      router.replace("/v2");
    }
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) router.replace("/v2");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [router]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PINS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setPins(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  function updatePins(next: string[]) {
    setPins(next);
    try {
      window.localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function togglePin(id: string) {
    if (pins.includes(id)) {
      updatePins(pins.filter((p) => p !== id));
    } else if (pins.length < 8) {
      updatePins([...pins, id]);
    }
  }

  const groups: Array<{ title: string; items: SpaceEntry[] }> = useMemo(
    () => [
      {
        title: "Body",
        items: [
          {
            id: "workouts",
            href: "/v2/workout/templates",
            icon: "dumbbell",
            label: "Workouts",
            sub: "Templates · History",
          },
          {
            id: "logger",
            href: "/v2/workout/logger",
            icon: "dumbbell",
            label: "Workout logger",
          },
          {
            id: "timers",
            href: "/v2/workout/stopwatch",
            icon: "timer",
            label: "Timers",
            sub: "Stopwatch · Sequence",
          },
          {
            id: "nutrition",
            href: "/v2/nutrition/logs",
            icon: "leaf",
            label: "Nutrition",
            sub:
              spacesMeta.caloriesToday !== null
                ? `${formatNumber(spacesMeta.caloriesToday)} kcal today`
                : undefined,
          },
          {
            id: "nutlib",
            href: "/v2/nutrition/library/foods",
            icon: "pulse",
            label: "Library & biometrics",
            sub: spacesMeta.latestWeight || undefined,
          },
        ],
      },
      {
        title: "Life",
        items: [
          {
            id: "vehicles",
            href: "/v2/vehicles/fuel",
            icon: "car",
            label: "Vehicles",
            sub:
              spacesMeta.vehicleAlertCount > 0 ? (
                <Pill variant="err">{spacesMeta.vehicleAlertCount} alert</Pill>
              ) : undefined,
          },
          {
            id: "pets",
            href: "/v2/pets",
            icon: "paw",
            label: "Pets",
            sub: spacesMeta.petNames.length > 0 ? spacesMeta.petNames.join(" · ") : undefined,
          },
          {
            id: "inventory",
            href: "/v2/inventory",
            icon: "box",
            label: "Inventory",
            sub: spacesMeta.inventoryCount > 0 ? `${spacesMeta.inventoryCount} items` : undefined,
          },
          {
            id: "people",
            href: "/v2/people/directory",
            icon: "users",
            label: "People",
            sub: spacesMeta.peopleCount > 0 ? `${spacesMeta.peopleCount} contacts` : undefined,
          },
          {
            id: "heritage",
            href: "/v2/people/heritage",
            icon: "tree",
            label: "Heritage tree",
          },
          {
            id: "kinship",
            href: "/v2/people/relationships",
            icon: "book",
            label: "Kinship master",
          },
          {
            id: "brain",
            href: "/v2/second-brain/cards",
            icon: "book",
            label: "Second Brain",
            sub: counts.brain > 0 ? <Count>{counts.brain}</Count> : undefined,
          },
          {
            id: "review",
            href: "/v2/second-brain/review",
            icon: "repeat",
            label: "Review queue",
            sub: counts.brain > 0 ? `${counts.brain} due` : undefined,
          },
          {
            id: "timeline",
            href: "/v2/activity-timeline/timeline",
            icon: "clock",
            label: "Activity timeline",
          },
        ],
      },
      {
        title: "Routines",
        items: [
          {
            id: "tasks",
            href: "/v2/tasks/today",
            icon: "inbox",
            label: "Tasks",
            sub: `${counts.tasks} today`,
          },
          {
            id: "work",
            href: "/v2/squareshift/today",
            icon: "briefcase",
            label: "Work",
            sub: `${counts.work} open`,
          },
          {
            id: "skills",
            href: "/v2/skills/focus",
            icon: "skill",
            label: "Skills",
            sub: spacesMeta.focusSkillName ? `Focus: ${spacesMeta.focusSkillName}` : undefined,
          },
        ],
      },
      {
        title: "Insights & system",
        items: [
          {
            id: "reports",
            href: "/v2/reports/all",
            icon: "chart",
            label: "Reports",
          },
          {
            id: "summaries",
            href: "/v2/reports/summary/weekly",
            icon: "calendar",
            label: "Summaries",
          },
          {
            id: "correlations",
            href: "/v2/reports/correlations",
            icon: "pulse",
            label: "Correlations",
          },
          {
            id: "prefs",
            href: "/v2/settings",
            icon: "sliders",
            label: "Settings",
          },
          {
            id: "ai",
            href: "/v2/tokens-usage",
            icon: "bolt",
            label: "AI usage & cost",
            sub: `${spacesMeta.flashToday} Flash today`,
          },
        ],
      },
    ],
    [counts, spacesMeta]
  );

  const allEntries = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const pinnedEntries = useMemo(
    () => pins.map((id) => allEntries.find((e) => e.id === id)).filter((e): e is SpaceEntry => Boolean(e)),
    [pins, allEntries]
  );

  return (
    <V2Page
      title="Spaces"
      actions={
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setEditMode((v) => !v)}
        >
          <Pencil className="w-4 h-4" strokeWidth={1.75} />
          {editMode ? "Done" : "Edit pins"}
        </Button>
      }
    >
      {/* Search bar */}
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="w-full h-11 px-3 rounded-[var(--rs-r-md)] bg-surface border border-line flex items-center gap-2.5 text-[14px] text-subtle text-left cursor-pointer"
      >
        <Search className="w-4 h-4 shrink-0" strokeWidth={1.75} />
        <span className="flex-1 truncate">
          Search {V2_PALETTE_DESTINATIONS.length} places and all records
        </span>
      </button>

      {/* Pinned */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="rs-cap">Pinned</span>
          {editMode && (
            <span className="rs-xs text-subtle">Tap a place below to pin or unpin (max 8)</span>
          )}
        </div>
        {pinnedEntries.length > 0 ? (
          <div className="grid grid-cols-4 gap-2.5">
            {pinnedEntries.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => (editMode ? togglePin(item.id) : router.push(item.href))}
                className="relative flex flex-col items-center gap-1.5 text-center bg-transparent border-0 p-0 cursor-pointer text-ink"
              >
                <span className="w-14 h-14 rounded-[var(--rs-r-2xl)] bg-brand-soft text-brand-ink grid place-items-center">
                  <V2Icon name={item.icon} className="w-6 h-6" />
                </span>
                <span className="rs-xs font-semibold leading-[15px] line-clamp-2">{item.label}</span>
                {editMode && (
                  <span
                    aria-label={`Unpin ${item.label}`}
                    className="absolute -top-1 right-2 w-5 h-5 rounded-full bg-[var(--rs-danger)] text-white text-[13px] leading-5 font-bold grid place-items-center"
                  >
                    ×
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Pencil className="w-5 h-5" strokeWidth={1.75} />}
            title="No places pinned"
            body="Pin the screens you open most for one-tap access."
            actionLabel="Edit pins"
            onAction={() => setEditMode(true)}
          />
        )}
      </div>

      {/* Ask the Data Agent row */}
      <Card
        size="sm"
        clickable
        onClick={() => setAgentOpen(true)}
        className="flex items-center gap-3 cursor-pointer"
      >
        <Lead variant="acc">
          <V2Icon name="chat" className="w-5 h-5" />
        </Lead>
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <span className="font-semibold text-ink">Ask the Data Agent</span>
          <span className="rs-xs text-subtle">Read-only answers from your data</span>
        </div>
        <ChevronRight className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
      </Card>

      {/* Groups */}
      {groups.map((group) => (
        <div key={group.title} className="flex flex-col gap-2">
          <span className="rs-cap">{group.title}</span>
          <Card size="sm" padding="none" className="px-4 py-1">
            {group.items.map((item) => {
              const isPinned = pins.includes(item.id);
              return (
                <RowButton
                  key={item.id}
                  singleLineMobile
                  onClick={() => (editMode ? togglePin(item.id) : router.push(item.href))}
                  className="px-0"
                >
                  <Lead>
                    <V2Icon name={item.icon} className="w-5 h-5" />
                  </Lead>
                  <span className="flex-1 min-w-0 font-semibold text-ink truncate">
                    {item.label}
                  </span>
                  {item.sub && <span className="rs-xs text-subtle shrink-0">{item.sub}</span>}
                  {editMode ? (
                    isPinned ? (
                      <Check className="w-4 h-4 text-brand-ink shrink-0" strokeWidth={2} />
                    ) : (
                      <Plus className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
                    )
                  ) : (
                    <ChevronRight className="w-4 h-4 text-subtle shrink-0" strokeWidth={1.75} />
                  )}
                </RowButton>
              );
            })}
          </Card>
        </div>
      ))}

      {/* Footer Weekly Life Review */}
      <Button
        variant="secondary"
        size="lg"
        block
        onClick={() => setWeeklyReviewOpen(true)}
      >
        <Star className="w-4 h-4" strokeWidth={1.75} />
        Weekly Life Review
      </Button>
    </V2Page>
  );
}
