"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Edit3, Flame, Pause, Plus, Trash2 } from "lucide-react";
import { habitService } from "@/lib/services/habits";
import {
  Button,
  Card,
  CardHeader,
  Pill,
  RouteTabs,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { HABIT_ROUTE_TABS } from "@/components/v2/rs/HabitLibraryNav";
import { HabitLibrarySubNav } from "@/components/v2/rs/HabitLibraryNav";

interface HabitConfig {
  id: string;
  habit_name: string;
  group_name: string;
  frequency: string;
  frequency_type?: string;
  input_type?: string;
  unit?: string;
  emoji: string;
  is_archived?: boolean;
  is_paused?: boolean;
  is_deleted?: boolean;
  group_order?: number;
  group_display_order?: number;
}

export default function V2HabitManagePage() {
  const router = useRouter();
  const [configs, setConfigs] = useState<HabitConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await habitService.getConfigs();
      setConfigs((data as any[]) || []);
    } catch {
      setError(true);
      v2Toast.error("Could not load habit library");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const activeConfigs = useMemo(
    () => configs.filter((c) => !c.is_archived && !c.is_paused && !c.is_deleted),
    [configs]
  );

  const grouped = useMemo(() => {
    const map = new Map<string, HabitConfig[]>();
    const sorted = [...activeConfigs].sort(
      (a, b) =>
        (a.group_display_order ?? 999) - (b.group_display_order ?? 999) ||
        (a.group_order ?? 999) - (b.group_order ?? 999)
    );
    sorted.forEach((c) => {
      const g = c.group_name || "Core";
      if (!map.has(g)) map.set(g, []);
      map.get(g)!.push(c);
    });
    return Array.from(map.entries());
  }, [activeConfigs]);

  const updateFlag = async (
    id: string,
    field: "is_paused" | "is_archived" | "is_deleted",
    value: boolean,
    message: string
  ) => {
    try {
      const ok = await habitService.saveConfig({ id, [field]: value } as any);
      if (!ok) throw new Error();
      v2Toast.success(message);
      await fetchConfigs();
    } catch {
      v2Toast.error("Could not update habit");
    }
  };

  return (
    <V2Page
      title="Habits"
      breadcrumb="Routines"
      actions={
        <Button size="sm" variant="primary" onClick={() => router.push("/v2/habits/add")}>
          <Plus className="w-3.5 h-3.5" />
          New habit
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchConfigs}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RouteTabs items={HABIT_ROUTE_TABS} aria-label="Habit sections" />
          <HabitLibrarySubNav />
        </div>

        {activeConfigs.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Flame className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No active habits</p>
            <p className="text-[13px] text-subtle mt-1">
              Create a new habit or restore one from the Inactive tab.
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => router.push("/v2/habits/add")}>
                Create habit
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {grouped.map(([group, list]) => (
              <Card key={group} padding="none">
                <div className="p-4 sm:p-5 pb-0">
                  <CardHeader title={group} overline={`${list.length} active`} />
                </div>
                <div className="divide-y divide-line-soft">
                  {list.map((h) => (
                    <div
                      key={h.id}
                      className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-[18px] leading-none">{h.emoji || "✨"}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14px] font-semibold text-ink">
                              {h.habit_name}
                            </span>
                            <Pill variant="neutral">{h.frequency}</Pill>
                            {h.input_type && <Pill variant="acc">{h.input_type}</Pill>}
                          </div>
                          {h.unit && (
                            <span className="text-[12px] text-subtle">Unit: {h.unit}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => router.push(`/v2/habits/manage/${h.id}`)}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          title="Pause habit"
                          aria-label={`Pause ${h.habit_name}`}
                          onClick={() =>
                            updateFlag(h.id, "is_paused", true, `Paused "${h.habit_name}"`)
                          }
                        >
                          <Pause className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          title="Archive habit"
                          aria-label={`Archive ${h.habit_name}`}
                          onClick={() =>
                            updateFlag(
                              h.id,
                              "is_archived",
                              true,
                              `Archived "${h.habit_name}"`
                            )
                          }
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          title="Move to trash"
                          aria-label={`Move ${h.habit_name} to trash`}
                          onClick={() =>
                            updateFlag(
                              h.id,
                              "is_deleted",
                              true,
                              `Moved "${h.habit_name}" to trash`
                            )
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </V2Page>
  );
}
