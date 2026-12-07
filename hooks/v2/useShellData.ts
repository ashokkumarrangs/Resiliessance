"use client";

/**
 * Shell counts & live system alerts hook for V2.
 * Copied/adapted from V1 logic in app/page.tsx and components/dashboard/ActionCenterPanel.tsx
 * with exact alert thresholds from PRODUCT_BRIEF §4.1.
 */

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { diffDaysISO, formatINR, todayISO } from "@/lib/v2/format";

export interface V2AlertItem {
  id: string;
  severity: "err" | "warn";
  badge: string;
  subject: string;
  text: string;
  actionLabel: string;
  href: string;
}

export interface V2ShellCounts {
  tasks: number;
  work: number;
  brain: number;
}

export interface V2SpacesMeta {
  caloriesToday: number | null;
  latestWeight: string | null;
  vehicleAlertCount: number;
  petNames: string[];
  inventoryCount: number;
  peopleCount: number;
  focusSkillName: string | null;
  flashToday: number;
}

const INCOME_CATEGORIES = new Set([
  "income",
  "salary",
  "business",
  "investments",
  "other income",
  "bonus",
  "dividend",
  "interest",
]);

export function useShellData() {
  const [counts, setCounts] = useState<V2ShellCounts>({ tasks: 0, work: 0, brain: 0 });
  const [alerts, setAlerts] = useState<V2AlertItem[]>([]);
  const [spacesMeta, setSpacesMeta] = useState<V2SpacesMeta>({
    caloriesToday: null,
    latestWeight: null,
    vehicleAlertCount: 0,
    petNames: [],
    inventoryCount: 0,
    peopleCount: 0,
    focusSkillName: null,
    flashToday: 0,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const today = todayISO();
    const monthKey = today.slice(0, 7);

    try {
      const [
        tasksRes,
        workRes,
        brainRes,
        vehiclesRes,
        budgetRes,
        expensesRes,
        inventoryRes,
        petsRes,
        petLogsRes,
        dietLogsRes,
        bioLogsRes,
        peopleRes,
        skillsRes,
      ] = await Promise.all([
        supabase
          .from("tasks")
          .select("id, task, status, is_today, is_high_priority, due_date, parent_id"),
        supabase
          .from("action_tasks")
          .select("id, text, completed, due_date, is_today"),
        supabase
          .from("brain_cards")
          .select("id, type, next_review_date"),
        supabase
          .from("vehicle_config")
          .select("id, vehicle_name, insurance_expiry, next_service_date"),
        supabase
          .from("budget_plans")
          .select("category, planned_amount")
          .eq("month", monthKey),
        supabase
          .from("history_expenses")
          .select("category, amount, type, date")
          .gte("date", `${monthKey}-01`)
          .lte("date", `${monthKey}-31`),
        supabase
          .from("inventory_items")
          .select("id, name, status, lent_to_person, return_due_date"),
        supabase.from("pet_profile").select("id, name"),
        supabase
          .from("pet_logs")
          .select("id, pet_id, category, log_type, next_due_date"),
        supabase.from("diet_logs").select("calories").eq("date", today),
        supabase
          .from("biometrics_logs")
          .select("metric_type, value, date")
          .eq("metric_type", "weight")
          .order("date", { ascending: false })
          .limit(1),
        supabase.from("people").select("id", { count: "exact", head: true }),
        supabase.from("skill_items").select("name, status").eq("status", "focus").limit(1),
      ]);

      // Counts
      const allTasks = tasksRes.data || [];
      const todayTaskCount = allTasks.filter(
        (t) => t.status !== "Completed" && t.is_today && !t.parent_id
      ).length;

      const allWork = workRes.data || [];
      const openWorkCount = allWork.filter((w) => !w.completed).length;

      const allBrain = brainRes.data || [];
      const dueBrainCount = allBrain.filter(
        (b) => b.type !== "fleeting" && (!b.next_review_date || b.next_review_date <= today)
      ).length;

      setCounts({
        tasks: todayTaskCount,
        work: openWorkCount,
        brain: dueBrainCount,
      });

      // Alerts from exact 7 sources (PRODUCT_BRIEF §4.1)
      const nextAlerts: V2AlertItem[] = [];
      let vehicleAlertCount = 0;

      // 1 & 2: Vehicles insurance (< 30d warn, < 0d err) & service (< 14d warn, < 0d err)
      for (const v of vehiclesRes.data || []) {
        if (v.insurance_expiry) {
          const d = diffDaysISO(v.insurance_expiry, today);
          if (d < 0) {
            vehicleAlertCount++;
            nextAlerts.push({
              id: `veh-ins-${v.id}`,
              severity: "err",
              badge: "Expired",
              subject: v.vehicle_name,
              text: `insurance expired ${Math.abs(d)}d ago`,
              actionLabel: "Renew",
              href: "/v2/vehicles/master",
            });
          } else if (d < 30) {
            vehicleAlertCount++;
            nextAlerts.push({
              id: `veh-ins-${v.id}`,
              severity: "warn",
              badge: `${d} days`,
              subject: v.vehicle_name,
              text: `insurance expires in ${d} days`,
              actionLabel: "Renew",
              href: "/v2/vehicles/master",
            });
          }
        }
        if (v.next_service_date) {
          const d = diffDaysISO(v.next_service_date, today);
          if (d < 0) {
            vehicleAlertCount++;
            nextAlerts.push({
              id: `veh-svc-${v.id}`,
              severity: "err",
              badge: `Overdue ${Math.abs(d)}d`,
              subject: v.vehicle_name,
              text: `service overdue by ${Math.abs(d)} days`,
              actionLabel: "Log",
              href: "/v2/vehicles/service",
            });
          } else if (d < 14) {
            vehicleAlertCount++;
            nextAlerts.push({
              id: `veh-svc-${v.id}`,
              severity: "warn",
              badge: `${d} days`,
              subject: v.vehicle_name,
              text: `service due in ${d} days`,
              actionLabel: "Log",
              href: "/v2/vehicles/service",
            });
          }
        }
      }

      // 3: Overdue work tasks
      for (const w of allWork) {
        if (!w.completed && w.due_date && w.due_date < today) {
          const overdueDays = Math.abs(diffDaysISO(w.due_date, today));
          nextAlerts.push({
            id: `work-${w.id}`,
            severity: "err",
            badge: `Overdue ${overdueDays}d`,
            subject: w.text,
            text: "work item is overdue",
            actionLabel: "Open",
            href: "/v2/squareshift/today",
          });
        }
      }

      // 4: High-priority pending personal tasks
      for (const t of allTasks) {
        if (t.status !== "Completed" && t.is_high_priority) {
          nextAlerts.push({
            id: `task-hp-${t.id}`,
            severity: "warn",
            badge: "High priority",
            subject: t.task,
            text: "high-priority personal task pending",
            actionLabel: "Open",
            href: "/v2/tasks/today",
          });
        }
      }

      // 5: Exceeded monthly budget categories
      const plannedByCat = new Map<string, number>();
      for (const b of budgetRes.data || []) {
        const cat = String(b.category || "");
        if (!cat || INCOME_CATEGORIES.has(cat.toLowerCase())) continue;
        plannedByCat.set(cat, (plannedByCat.get(cat) || 0) + Number(b.planned_amount || 0));
      }
      const actualByCat = new Map<string, number>();
      for (const e of expensesRes.data || []) {
        if (e.type !== "Expense") continue;
        const cat = String(e.category || "");
        if (!cat || INCOME_CATEGORIES.has(cat.toLowerCase())) continue;
        actualByCat.set(cat, (actualByCat.get(cat) || 0) + Number(e.amount || 0));
      }
      for (const [cat, planned] of plannedByCat.entries()) {
        const actual = actualByCat.get(cat) || 0;
        if (planned > 0 && actual > planned) {
          nextAlerts.push({
            id: `budget-${cat}`,
            severity: "err",
            badge: "Over budget",
            subject: cat,
            text: `${formatINR(actual)} spent of ${formatINR(planned)}`,
            actionLabel: "Plan",
            href: "/v2/finance/current-budget",
          });
        }
      }

      // 6: Overdue lent-out inventory items
      for (const item of inventoryRes.data || []) {
        if (item.status === "lent_out" && item.return_due_date && item.return_due_date < today) {
          const overdueDays = Math.abs(diffDaysISO(item.return_due_date, today));
          nextAlerts.push({
            id: `inv-${item.id}`,
            severity: "warn",
            badge: "Lent out",
            subject: item.name,
            text: `due back ${overdueDays}d ago${item.lent_to_person ? ` from ${item.lent_to_person}` : ""}`,
            actionLabel: "Review",
            href: "/v2/inventory?view=lending",
          });
        }
      }

      // 7: Overdue / upcoming (<= 30d) pet medical schedules
      const petNameMap = new Map<string, string>();
      for (const p of petsRes.data || []) {
        petNameMap.set(p.id, p.name);
      }
      for (const log of petLogsRes.data || []) {
        if (log.category === "Wellness" && log.next_due_date) {
          const d = diffDaysISO(log.next_due_date, today);
          if (d <= 30) {
            const petName = petNameMap.get(log.pet_id) || "Pet";
            nextAlerts.push({
              id: `pet-${log.id}`,
              severity: d < 0 ? "err" : "warn",
              badge: d < 0 ? `Overdue ${Math.abs(d)}d` : d === 0 ? "Today" : `${d} days`,
              subject: `${petName} · ${log.log_type}`,
              text: d < 0 ? "medical care overdue" : `due in ${d} days`,
              actionLabel: "Log",
              href: `/v2/pets/pets/${log.pet_id}`,
            });
          }
        }
      }

      // Sort errors first
      nextAlerts.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "err" ? -1 : 1));
      setAlerts(nextAlerts);

      // Spaces metadata
      const calToday = (dietLogsRes.data || []).reduce(
        (acc, row) => acc + Number(row.calories || 0),
        0
      );
      const latestWeightRow = bioLogsRes.data?.[0];
      let flashToday = 0;
      try {
        const statsRes = await fetch("/api/ai/stats");
        if (statsRes.ok) {
          const stats = await statsRes.json();
          flashToday = Number(stats.flashCount || stats.flash_requests || 0);
        }
      } catch {
        // ignore AI stats fetch errors
      }

      setSpacesMeta({
        caloriesToday: calToday > 0 ? Math.round(calToday) : null,
        latestWeight: latestWeightRow ? `Weight ${latestWeightRow.value} kg` : null,
        vehicleAlertCount,
        petNames: (petsRes.data || []).map((p) => p.name),
        inventoryCount: (inventoryRes.data || []).length,
        peopleCount: peopleRes.count || 0,
        focusSkillName: skillsRes.data?.[0]?.name || null,
        flashToday,
      });
    } catch {
      // Keep previous counts/alerts gracefully on offline/transient error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener("app-refresh", onRefresh);
    window.addEventListener("v2-data-changed", onRefresh);
    return () => {
      window.removeEventListener("app-refresh", onRefresh);
      window.removeEventListener("v2-data-changed", onRefresh);
    };
  }, [load]);

  return { counts, alerts, spacesMeta, loading, reload: load };
}
