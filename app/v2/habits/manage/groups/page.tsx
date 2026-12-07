"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Edit3, Layers } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  CardHeader,
  Input,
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
  emoji?: string;
  group_order?: number;
  group_display_order?: number;
}

export default function V2HabitManageGroupsPage() {
  const [configs, setConfigs] = useState<HabitConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("habit_config")
        .select("*")
        .eq("is_deleted", false)
        .order("group_display_order", { ascending: true, nullsFirst: false })
        .order("group_order")
        .order("daily_habit_order");
      if (err) throw err;
      setConfigs(data || []);
    } catch {
      setError(true);
      v2Toast.error("Could not load habit groups");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const groups = React.useMemo(() => {
    const map = new Map<string, { displayOrder: number; habits: HabitConfig[] }>();
    configs.forEach((c) => {
      const g = c.group_name || "Core";
      if (!map.has(g)) {
        map.set(g, { displayOrder: c.group_display_order ?? 999, habits: [] });
      }
      map.get(g)!.habits.push(c);
    });
    return Array.from(map.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }, [configs]);

  const moveGroup = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= groups.length) return;
    const ordered = [...groups];
    const [item] = ordered.splice(index, 1);
    ordered.splice(target, 0, item);

    setSaving(true);
    try {
      for (let i = 0; i < ordered.length; i++) {
        await supabase
          .from("habit_config")
          .update({ group_display_order: i + 1 })
          .eq("group_name", ordered[i].name);
      }
      v2Toast.success("Group order updated");
      await fetchConfigs();
    } catch {
      v2Toast.error("Failed to reorder groups");
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (oldName: string) => {
    const clean = renameValue.trim();
    if (!clean || clean === oldName) {
      setRenamingGroup(null);
      return;
    }
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from("habit_config")
        .update({ group_name: clean })
        .eq("group_name", oldName);
      if (err) throw err;
      v2Toast.success(`Renamed group to "${clean}"`);
      setRenamingGroup(null);
      await fetchConfigs();
    } catch {
      v2Toast.error("Failed to rename group");
    } finally {
      setSaving(false);
    }
  };

  const moveHabitInGroup = async (
    list: HabitConfig[],
    idx: number,
    dir: -1 | 1
  ) => {
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const reordered = [...list];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(target, 0, moved);

    setSaving(true);
    try {
      for (let i = 0; i < reordered.length; i++) {
        await supabase
          .from("habit_config")
          .update({ group_order: i + 1 })
          .eq("id", reordered[i].id);
      }
      await fetchConfigs();
    } catch {
      v2Toast.error("Failed to reorder habits");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="Habits"
      breadcrumb="Routines"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchConfigs}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <RouteTabs items={HABIT_ROUTE_TABS} aria-label="Habit sections" />
          <HabitLibrarySubNav />
        </div>

        {groups.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <p className="text-[14px] font-semibold text-ink">No habit groups yet</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {groups.map((grp, gIdx) => (
              <Card key={grp.name} padding="none">
                <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-line-soft">
                  {renamingGroup === grp.name ? (
                    <div className="flex items-center gap-2">
                      <div className="w-[200px]">
                        <Input
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleRename(grp.name);
                          }}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        loading={saving}
                        onClick={() => handleRename(grp.name)}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setRenamingGroup(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-[15px] font-semibold text-ink">{grp.name}</span>
                      <Pill variant="neutral">{grp.habits.length}</Pill>
                    </div>
                  )}

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setRenamingGroup(grp.name);
                        setRenameValue(grp.name);
                      }}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Rename
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={gIdx === 0 || saving}
                      aria-label={`Move ${grp.name} up`}
                      onClick={() => moveGroup(gIdx, -1)}
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      disabled={gIdx === groups.length - 1 || saving}
                      aria-label={`Move ${grp.name} down`}
                      onClick={() => moveGroup(gIdx, 1)}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <div className="divide-y divide-line-soft">
                  {grp.habits.map((h, hIdx) => (
                    <div
                      key={h.id}
                      className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 text-[13px]"
                    >
                      <div className="flex items-center gap-2">
                        <span>{h.emoji || "✨"}</span>
                        <span className="font-medium text-ink">{h.habit_name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          disabled={hIdx === 0 || saving}
                          aria-label={`Move ${h.habit_name} up`}
                          onClick={() => moveHabitInGroup(grp.habits, hIdx, -1)}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          disabled={hIdx === grp.habits.length - 1 || saving}
                          aria-label={`Move ${h.habit_name} down`}
                          onClick={() => moveHabitInGroup(grp.habits, hIdx, 1)}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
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
