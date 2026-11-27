"use client";

import React, { useState, useEffect } from "react";
import { 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Flame, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldCheck, 
  ArrowUpRight, 
  Calendar,
  Wallet,
  Clock,
  ExternalLink
} from "lucide-react";
import Link from "next/link";
import { UnifiedAgendaItem } from "@/lib/services/tasks";

interface SystemAlert {
  id: string;
  type: string;
  section: string;
  text: string;
}

interface MorningBriefingCardProps {
  greeting: string;
  dateStr: string;
  budgetActual: number;
  budgetPlanned: number;
  habitsDone: number;
  habitsTotal: number;
  agendaItems: UnifiedAgendaItem[];
  alerts: SystemAlert[];
  onOpenWeeklyReview: () => void;
}

export function MorningBriefingCard({
  greeting,
  dateStr,
  budgetActual,
  budgetPlanned,
  habitsDone,
  habitsTotal,
  agendaItems,
  alerts,
  onOpenWeeklyReview
}: MorningBriefingCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("resiliessance_morning_briefing_expanded");
      if (saved !== null) {
        setIsExpanded(saved === "true");
      }
    } catch {
      // Ignore localStorage errors in restricted environments
    }
  }, []);

  const toggleExpand = () => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("resiliessance_morning_briefing_expanded", String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  // 1. Budget Pacing Calculation
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const timeProgressPct = Math.round((dayOfMonth / daysInMonth) * 100);
  const budgetSpentPct = budgetPlanned > 0 ? Math.round((budgetActual / budgetPlanned) * 100) : 0;
  
  // Linear projected budget at current day
  const linearTargetBudget = Math.round((dayOfMonth / daysInMonth) * budgetPlanned);
  const budgetVariance = linearTargetBudget - budgetActual; // positive = savings, negative = overspend

  let budgetStatusText = "Frugal & Under Pace";
  let budgetBadgeColor = "bg-emerald-500/15 text-emerald-500 border-emerald-500/30";
  let budgetPaceIndicator = "🟢";

  if (budgetSpentPct > timeProgressPct + 10) {
    budgetStatusText = "Burn Over Pace";
    budgetBadgeColor = "bg-rose-500/15 text-rose-500 border-rose-500/30";
    budgetPaceIndicator = "🔴";
  } else if (budgetSpentPct > timeProgressPct) {
    budgetStatusText = "Moderately Pacing";
    budgetBadgeColor = "bg-amber-500/15 text-amber-500 border-amber-500/30";
    budgetPaceIndicator = "🟡";
  }

  // 2. Habit Remaining Count
  const habitsRemaining = Math.max(0, habitsTotal - habitsDone);

  // 3. Pending Priority Agenda
  const pendingAgenda = agendaItems.filter((i) => !i.completed).slice(0, 3);

  // 4. Critical Alerts (top 2)
  const topAlerts = alerts.slice(0, 2);

  return (
    <div className="rounded-xl border border-border bg-gradient-to-br from-card via-card to-muted/20 shadow-sm overflow-hidden transition-all duration-300">
      {/* Top Banner / Accordion Header */}
      <div 
        onClick={toggleExpand}
        className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-muted/30 transition-colors select-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 shadow-inner">
            <Sparkles className="w-4 h-4 text-accent animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black tracking-wider uppercase text-accent">
                AI Executive Briefing
              </span>
              <span className="hidden sm:inline-block text-[11px] font-bold text-muted-foreground">
                • {dateStr}
              </span>
            </div>
            {/* Collapsed Ticker Preview */}
            {!isExpanded && (
              <div className="flex items-center gap-2 text-xs text-foreground font-semibold mt-0.5 flex-wrap">
                <span>{budgetPaceIndicator} {budgetStatusText}</span>
                <span className="text-muted-foreground/40">•</span>
                <span>{habitsRemaining === 0 ? "🔥 Habits 100% Done" : `⚡ ${habitsRemaining} Habits Left`}</span>
                <span className="text-muted-foreground/40">•</span>
                <span>📋 {pendingAgenda.length} Priority Actions</span>
              </div>
            )}
            {isExpanded && (
              <p className="text-xs text-muted-foreground">
                Daily operational debrief & dynamic cross-module pacing radar
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenWeeklyReview();
            }}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted/70 text-xs font-bold text-foreground transition-all shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Weekly Life Review</span>
          </button>
          <div className="p-1 rounded-md text-muted-foreground hover:text-foreground">
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </div>

      {/* Expanded Briefing Cockpit */}
      {isExpanded && (
        <div className="px-5 pb-5 pt-1 space-y-4 border-t border-border/50 animate-in fade-in-50 duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* 1. Financial Run-Rate Pillar */}
            <div className="p-4 rounded-lg bg-card border border-border flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <Wallet className="w-3.5 h-3.5 text-primary" />
                    <span>Monthly Burn Pacing</span>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${budgetBadgeColor}`}>
                    {budgetStatusText}
                  </span>
                </div>

                <div className="text-base font-black text-foreground">
                  ₹{budgetActual.toLocaleString("en-IN")}
                  <span className="text-xs font-semibold text-muted-foreground ml-1">
                    of ₹{budgetPlanned.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="text-[11px] font-medium text-muted-foreground mt-1">
                  {budgetVariance >= 0 
                    ? `₹${Math.abs(budgetVariance).toLocaleString("en-IN")} ahead of linear schedule`
                    : `₹${Math.abs(budgetVariance).toLocaleString("en-IN")} over linear pace`}
                </div>
              </div>

              {/* Progress Dual Bar */}
              <div className="mt-3 pt-3 border-t border-border/40 space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold text-muted-foreground">
                  <span>Day {dayOfMonth} of {daysInMonth} ({timeProgressPct}%)</span>
                  <span>Spent {budgetSpentPct}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden flex">
                  <div 
                    className={`h-full transition-all duration-500 ${
                      budgetSpentPct > timeProgressPct + 10 
                        ? "bg-rose-500" 
                        : budgetSpentPct > timeProgressPct 
                        ? "bg-amber-500" 
                        : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, budgetSpentPct)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Habit & Discipline Shield */}
            <div className="p-4 rounded-lg bg-card border border-border flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <Flame className="w-3.5 h-3.5 text-orange-500" />
                    <span>Habit Defense</span>
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    habitsRemaining === 0 
                      ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" 
                      : "bg-blue-500/15 text-blue-500 border-blue-500/30"
                  }`}>
                    {habitsRemaining === 0 ? "STREAKS SAFE 🔥" : `${habitsRemaining} REMAINING`}
                  </span>
                </div>

                <div className="text-base font-black text-foreground">
                  {habitsDone} / {habitsTotal} Completed
                </div>

                <p className="text-[11px] text-muted-foreground mt-1">
                  {habitsRemaining === 0 
                    ? "Flawless execution! All daily anchors checked off."
                    : `${habitsRemaining} routines left to guarantee streak continuity today.`}
                </p>
              </div>

              <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between">
                <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-primary h-full transition-all duration-500"
                    style={{ width: `${habitsTotal > 0 ? (habitsDone / habitsTotal) * 100 : 0}%` }}
                  />
                </div>
                <Link 
                  href="/habits/today" 
                  className="ml-3 text-[10px] font-bold text-primary hover:underline shrink-0 flex items-center gap-0.5"
                >
                  View <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {/* 3. Executive Agenda & Life Radar */}
            <div className="p-4 rounded-lg bg-card border border-border flex flex-col justify-between shadow-xs">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Priority Agenda</span>
                  </div>
                  <Link 
                    href="/tasks/today" 
                    className="text-[10px] font-bold text-accent hover:underline flex items-center gap-0.5"
                  >
                    Open Cockpit <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>

                {pendingAgenda.length > 0 ? (
                  <div className="space-y-1.5">
                    {pendingAgenda.map((item) => (
                      <div key={item.id} className="flex items-center gap-2 text-xs truncate">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          item.type === "work" ? "bg-purple-500" : "bg-blue-500"
                        }`} />
                        <span className="truncate font-medium text-foreground">{item.title}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Zero pending high-priority items.</span>
                  </div>
                )}
              </div>

              {/* Life radar alerts or clean check */}
              <div className="mt-3 pt-3 border-t border-border/40">
                {topAlerts.length > 0 ? (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-500 truncate">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span className="truncate">{topAlerts[0].text}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-500">
                    <ShieldCheck className="w-3 h-3 shrink-0" />
                    <span>Fleet, Pet & Systems radar healthy</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Mobile Only: Weekly Review Trigger Button */}
          <div className="sm:hidden pt-1">
            <button
              type="button"
              onClick={onOpenWeeklyReview}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-muted/40 hover:bg-muted text-xs font-bold text-foreground transition-all"
            >
              <Sparkles className="w-4 h-4 text-accent" />
              <span>Generate Executive Weekly Life Review</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
