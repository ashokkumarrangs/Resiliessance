"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  X, 
  Sparkles, 
  TrendingUp, 
  TrendingDown, 
  Flame, 
  Dumbbell, 
  CheckSquare, 
  Wallet, 
  BookOpen, 
  Copy, 
  Check, 
  RefreshCw,
  Award
} from "lucide-react";
import { format, subDays, startOfWeek, endOfWeek } from "date-fns";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface WeeklyLifeReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ReviewData {
  thisWeek: {
    spend: number;
    habitPct: number;
    wktDays: number;
    wktVol: number;
    tasksCount: number;
    skillMinutes: number;
  };
  lastWeek: {
    spend: number;
    habitPct: number;
    wktDays: number;
    wktVol: number;
    tasksCount: number;
    skillMinutes: number;
  };
  dateRange: string;
  momentumScore: number;
  momentumTier: string;
  momentumColor: string;
  markdownSummary: string;
}

export function WeeklyLifeReviewModal({ isOpen, onClose }: WeeklyLifeReviewModalProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ReviewData | null>(null);
  const [copied, setCopied] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      fetchWeeklyReview();
    }
  }, [isOpen]);

  const fetchWeeklyReview = async () => {
    setLoading(true);
    try {
      const now = new Date();
      const thisStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const thisEnd = format(endOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const lastStart = format(startOfWeek(subDays(now, 7), { weekStartsOn: 1 }), "yyyy-MM-dd");
      const lastEnd = format(endOfWeek(subDays(now, 7), { weekStartsOn: 1 }), "yyyy-MM-dd");

      const [
        { data: thisExp },
        { data: lastExp },
        { data: thisHab },
        { data: lastHab },
        { data: habCfg },
        { data: thisWkt },
        { data: lastWkt },
        { data: thisTasks },
        { data: lastTasks },
        { data: thisActionTasks },
        { data: lastActionTasks },
        { data: thisSkills },
        { data: lastSkills },
      ] = await Promise.all([
        supabase.from("history_expenses").select("amount").eq("type", "Expense").gte("date", thisStart).lte("date", thisEnd),
        supabase.from("history_expenses").select("amount").eq("type", "Expense").gte("date", lastStart).lte("date", lastEnd),
        supabase.from("habit_data").select("habit, value").gte("date", thisStart).lte("date", thisEnd),
        supabase.from("habit_data").select("habit, value").gte("date", lastStart).lte("date", lastEnd),
        supabase.from("habit_config").select("habit_name").eq("is_active", true),
        supabase.from("workout_log").select("date, weight, reps").gte("date", thisStart).lte("date", thisEnd),
        supabase.from("workout_log").select("date, weight, reps").gte("date", lastStart).lte("date", lastEnd),
        supabase.from("tasks").select("id").eq("status", "Completed").gte("completed_at", `${thisStart}T00:00:00`),
        supabase.from("tasks").select("id").eq("status", "Completed").gte("completed_at", `${lastStart}T00:00:00`).lte("completed_at", `${lastEnd}T23:59:59`),
        supabase.from("action_tasks").select("id").eq("completed", true).gte("completed_at", `${thisStart}T00:00:00`),
        supabase.from("action_tasks").select("id").eq("completed", true).gte("completed_at", `${lastStart}T00:00:00`).lte("completed_at", `${lastEnd}T23:59:59`),
        supabase.from("skill_logs").select("duration_minutes").gte("date", thisStart).lte("date", thisEnd),
        supabase.from("skill_logs").select("duration_minutes").gte("date", lastStart).lte("date", lastEnd),
      ]);

      const totalH = (habCfg || []).length;
      const habitPct = (hd: any[]) => {
        if (!totalH) return 0;
        const done = (hd || []).filter((h) => h.value && h.value !== "0" && h.value !== "false").length;
        return Math.min(100, Math.round((done / (totalH * 7)) * 100));
      };

      const wktVol = (wd: any[]) => Math.round((wd || []).reduce((s: number, w: any) => s + ((parseFloat(w.weight) || 0) * (parseInt(w.reps) || 0)), 0));
      const wktDays = (wd: any[]) => new Set((wd || []).map((w: any) => w.date)).size;
      const spend = (ed: any[]) => (ed || []).reduce((s: number, e: any) => s + (parseFloat(e.amount) || 0), 0);
      const skillMins = (sd: any[]) => (sd || []).reduce((s: number, l: any) => s + (parseInt(l.duration_minutes) || 0), 0);
      const totalTasks = (t1: any[], t2: any[]) => (t1 || []).length + (t2 || []).length;

      const thisMetrics = {
        spend: Math.round(spend(thisExp || [])),
        habitPct: habitPct(thisHab || []),
        wktDays: wktDays(thisWkt || []),
        wktVol: wktVol(thisWkt || []),
        tasksCount: totalTasks(thisTasks || [], thisActionTasks || []),
        skillMinutes: skillMins(thisSkills || [])
      };

      const lastMetrics = {
        spend: Math.round(spend(lastExp || [])),
        habitPct: habitPct(lastHab || []),
        wktDays: wktDays(lastWkt || []),
        wktVol: wktVol(lastWkt || []),
        tasksCount: totalTasks(lastTasks || [], lastActionTasks || []),
        skillMinutes: skillMins(lastSkills || [])
      };

      // ── MOMENTUM SCORE CALCULATION (0 - 100) ──────────────────────────────────
      // 1. Habits (30 max)
      const habitScore = Math.min(30, Math.round((thisMetrics.habitPct / 100) * 30));
      // 2. Tasks Velocity (25 max - target: 8 tasks completed per week)
      const taskScore = Math.min(25, Math.round((thisMetrics.tasksCount / 8) * 25));
      // 3. Physical Training (20 max - target: 4 days)
      const workoutScore = Math.min(20, Math.round((thisMetrics.wktDays / 4) * 20));
      // 4. Budget Discipline (15 max - spend not exceeding previous week by >15%)
      let budgetScore = 15;
      if (lastMetrics.spend > 0) {
        const ratio = thisMetrics.spend / lastMetrics.spend;
        if (ratio > 1.25) budgetScore = 5;
        else if (ratio > 1.05) budgetScore = 10;
      }
      // 5. Skill & Growth (10 max - target: 120 mins)
      const skillScore = Math.min(10, Math.round((thisMetrics.skillMinutes / 120) * 10));

      const finalMomentum = Math.min(100, habitScore + taskScore + workoutScore + budgetScore + skillScore);

      let momentumTier = "Steady Progress 🌱";
      let momentumColor = "text-amber-500 border-amber-500/30 bg-amber-500/10";
      if (finalMomentum >= 85) {
        momentumTier = "Peak Flow State 🚀";
        momentumColor = "text-emerald-500 border-emerald-500/30 bg-emerald-500/10";
      } else if (finalMomentum >= 70) {
        momentumTier = "Strong Momentum ⚡";
        momentumColor = "text-blue-500 border-blue-500/30 bg-blue-500/10";
      } else if (finalMomentum < 50) {
        momentumTier = "Reset & Re-align 🧘";
        momentumColor = "text-rose-500 border-rose-500/30 bg-rose-500/10";
      }

      const hoursPracticed = Math.floor(thisMetrics.skillMinutes / 60);
      const remainingMinutes = thisMetrics.skillMinutes % 60;
      const skillTimeStr = hoursPracticed > 0 
        ? `${hoursPracticed}h ${remainingMinutes}m` 
        : `${remainingMinutes}m`;

      const markdownReport = `# ⚡ Resiliessance Weekly Life Review
**Period**: ${thisStart} to ${thisEnd}
**Momentum Score**: **${finalMomentum}/100** — *${momentumTier}*

### 📊 Performance Summary
- **Habit Discipline**: ${thisMetrics.habitPct}% consistency (${thisMetrics.habitPct >= lastMetrics.habitPct ? "▲" : "▼"} vs last week: ${lastMetrics.habitPct}%)
- **Tasks Executed**: ${thisMetrics.tasksCount} completed tasks
- **Physical Fitness**: ${thisMetrics.wktDays} workout days | ${thisMetrics.wktVol.toLocaleString("en-IN")} kg·reps volume
- **Skill Practice**: ${skillTimeStr} deep deliberate practice
- **Financial Burn**: ₹${thisMetrics.spend.toLocaleString("en-IN")} total expenses (${thisMetrics.spend <= lastMetrics.spend ? "Savings achieved" : "Higher burn"} vs ₹${lastMetrics.spend.toLocaleString("en-IN")} last week)

---
*Generated automatically by Resiliessance AI Executive Assistant on ${format(new Date(), "yyyy-MM-dd HH:mm")}*
`;

      setData({
        thisWeek: thisMetrics,
        lastWeek: lastMetrics,
        dateRange: `${thisStart} — ${thisEnd}`,
        momentumScore: finalMomentum,
        momentumTier,
        momentumColor,
        markdownSummary: markdownReport
      });
    } catch (err: any) {
      console.error("Failed to generate weekly review:", err);
      toast.error("Failed to calculate weekly life review");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!data?.markdownSummary) return;
    try {
      await navigator.clipboard.writeText(data.markdownSummary);
      setCopied(true);
      toast.success("Executive Markdown debrief copied to clipboard! 📋");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Failed to copy to clipboard");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        ref={modalRef}
        className="relative w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/60 pb-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                Executive Weekly Life Review
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-accent/20 text-accent">
                  AI DEBRIEF
                </span>
              </h2>
              <p className="text-xs text-muted-foreground">
                {data ? data.dateRange : "Analyzing performance telemetry..."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-7 h-7 text-primary animate-spin" />
            <p className="text-xs font-semibold text-muted-foreground">Synthesizing cross-module telemetry...</p>
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* Momentum Score Hero */}
            <div className={`p-5 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-4 ${data.momentumColor}`}>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-background border border-current flex flex-col items-center justify-center shadow-inner">
                  <span className="text-xl font-black leading-none">{data.momentumScore}</span>
                  <span className="text-[9px] uppercase tracking-wider font-bold opacity-75">/ 100</span>
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Holistic Momentum Score</div>
                  <div className="text-lg font-extrabold flex items-center gap-2">
                    {data.momentumTier}
                  </div>
                  <p className="text-xs opacity-90 mt-0.5">
                    Weighted across habit streaks, task throughput, health logs & financial discipline.
                  </p>
                </div>
              </div>
              <button
                onClick={handleCopyMarkdown}
                className="w-full sm:w-auto px-3.5 py-2 rounded-lg bg-background border border-border shadow-sm text-xs font-bold text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-2 shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
                {copied ? "Copied Debrief!" : "Copy Markdown"}
              </button>
            </div>

            {/* Metrics Breakdown Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {/* Habits */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Habit Consistency</span>
                  <Flame className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-lg font-black text-foreground">
                  {data.thisWeek.habitPct}%
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Prev: {data.lastWeek.habitPct}%
                </div>
              </div>

              {/* Tasks */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Tasks Closed</span>
                  <CheckSquare className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-lg font-black text-foreground">
                  {data.thisWeek.tasksCount}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Prev: {data.lastWeek.tasksCount} tasks
                </div>
              </div>

              {/* Workouts */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Workout Days</span>
                  <Dumbbell className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-lg font-black text-foreground">
                  {data.thisWeek.wktDays} <span className="text-xs font-medium text-muted-foreground">days</span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {data.thisWeek.wktVol.toLocaleString("en-IN")} kg·reps
                </div>
              </div>

              {/* Deliberate Practice */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Skill Practice</span>
                  <BookOpen className="w-4 h-4 text-purple-500" />
                </div>
                <div className="text-lg font-black text-foreground">
                  {Math.floor(data.thisWeek.skillMinutes / 60)}h {data.thisWeek.skillMinutes % 60}m
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Target: 2h/week
                </div>
              </div>

              {/* Finance */}
              <div className="p-3.5 rounded-lg border border-border bg-muted/20 col-span-2 sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-muted-foreground">Weekly Spend</span>
                  <Wallet className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-lg font-black text-foreground flex items-center gap-2">
                  ₹{data.thisWeek.spend.toLocaleString("en-IN")}
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                    data.thisWeek.spend <= data.lastWeek.spend 
                      ? "bg-emerald-500/15 text-emerald-500" 
                      : "bg-rose-500/15 text-rose-500"
                  }`}>
                    {data.lastWeek.spend > 0 
                      ? `${data.thisWeek.spend <= data.lastWeek.spend ? "-" : "+"}${Math.abs(Math.round(((data.thisWeek.spend - data.lastWeek.spend) / data.lastWeek.spend) * 100))}%`
                      : "N/A"}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Prev Week: ₹{data.lastWeek.spend.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Markdown Preview Area */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Markdown Journal Export
                </span>
                <span className="text-[11px] text-muted-foreground">Ready for Obsidian / Logseq</span>
              </div>
              <pre className="p-4 rounded-lg bg-muted/40 border border-border/80 text-xs text-foreground font-mono whitespace-pre-wrap max-h-48 overflow-y-auto select-all">
                {data.markdownSummary}
              </pre>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="px-5 py-2 text-xs font-bold rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity flex items-center gap-2 shadow-sm"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copied to Clipboard!" : "Copy Review to Journal"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
