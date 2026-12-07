"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArchiveRestore, Play, RotateCcw, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  Button,
  Card,
  ConfirmDialog,
  Pill,
  RouteTabs,
  SegmentedControl,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { HABIT_ROUTE_TABS } from "@/components/v2/rs/HabitLibraryNav";
import { HabitLibrarySubNav } from "@/components/v2/rs/HabitLibraryNav";

type InactiveTab = "paused" | "archived" | "trash";

interface HabitConfig {
  id: string;
  habit_name: string;
  group_name: string;
  frequency: string;
  emoji: string;
  is_archived?: boolean;
  is_paused?: boolean;
  is_deleted?: boolean;
}

export default function V2HabitManageInactivePage() {
  const [configs, setConfigs] = useState<HabitConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState<InactiveTab>("paused");
  const [deleteTarget, setDeleteTarget] = useState<HabitConfig | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "archived" || p === "trash" || p === "paused") {
        setTab(p);
      }
    }
  }, []);

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const { data, error: err } = await supabase
        .from("habit_config")
        .select("*")
        .order("group_order")
        .order("daily_habit_order");
      if (err) throw err;
      setConfigs(data || []);
    } catch {
      setError(true);
      v2Toast.error("Could not load inactive habits");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const paused = useMemo(
    () => configs.filter((c) => c.is_paused && !c.is_deleted && !c.is_archived),
    [configs]
  );
  const archived = useMemo(
    () => configs.filter((c) => c.is_archived && !c.is_deleted),
    [configs]
  );
  const trash = useMemo(() => configs.filter((c) => c.is_deleted), [configs]);

  const visible = tab === "paused" ? paused : tab === "archived" ? archived : trash;

  const restoreFlag = async (
    id: string,
    field: "is_paused" | "is_archived" | "is_deleted",
    msg: string
  ) => {
    try {
      const { error: err } = await supabase
        .from("habit_config")
        .update({ [field]: false })
        .eq("id", id);
      if (err) throw err;
      v2Toast.success(msg);
      await fetchConfigs();
    } catch {
      v2Toast.error("Failed to restore habit");
    }
  };

  const handleHardDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const { error: err } = await supabase
        .from("habit_config")
        .delete()
        .eq("id", deleteTarget.id);
      if (err) throw err;
      v2Toast.success(`Permanently deleted "${deleteTarget.habit_name}"`);
      setDeleteTarget(null);
      await fetchConfigs();
    } catch {
      v2Toast.error("Failed to permanently delete habit");
    } finally {
      setSubmitting(false);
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

        <SegmentedControl
          value={tab}
          onChange={setTab}
          aria-label="Inactive habit lists"
          options={[
            { value: "paused", label: "Paused", count: paused.length },
            { value: "archived", label: "Archived", count: archived.length },
            { value: "trash", label: "Trash", count: trash.length },
          ]}
        />

        {visible.length === 0 ? (
          <Card className="py-10 text-center">
            <p className="text-[14px] font-semibold text-ink">Nothing in {tab}</p>
            <p className="text-[13px] text-subtle mt-1">
              Habits you pause, archive, or move to trash will appear here.
            </p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="divide-y divide-line-soft">
              {visible.map((h) => (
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
                        <Pill variant="neutral">{h.group_name}</Pill>
                        <Pill variant="neutral">{h.frequency}</Pill>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {tab === "paused" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          restoreFlag(h.id, "is_paused", `Resumed "${h.habit_name}"`)
                        }
                      >
                        <Play className="w-3.5 h-3.5" />
                        Resume
                      </Button>
                    )}
                    {tab === "archived" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          restoreFlag(h.id, "is_archived", `Unarchived "${h.habit_name}"`)
                        }
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        Unarchive
                      </Button>
                    )}
                    {tab === "trash" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          restoreFlag(h.id, "is_deleted", `Restored "${h.habit_name}"`)
                        }
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger-soft"
                      onClick={() => setDeleteTarget(h)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete forever
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleHardDelete}
        title="Permanently delete habit"
        body={
          deleteTarget
            ? `Permanently delete "${deleteTarget.habit_name}"? This removes its configuration permanently.`
            : ""
        }
        confirmLabel="Delete permanently"
        destructive
        loading={submitting}
      />
    </V2Page>
  );
}
