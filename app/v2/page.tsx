"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Car,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Eye,
  Flame,
  Plus,
  Star,
} from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  CardHeader,
  Checkbox,
  Count,
  Lead,
  Pill,
  ProgressBar,
  Ring,
  Row,
  RowButton,
  SegmentedControl,
  SparkBars,
  Table,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { useV2Shell } from "@/components/v2/shell/ShellContext";
import { TaskCompletionModal } from "@/components/v2/rs/TaskCompletionModal";
import { MarkdownPreview } from "@/components/v2/rs/MarkdownPreview";
import { TodayAgendaItem, useTodayData } from "@/hooks/v2/useTodayData";
import { CARD_TYPE_CONFIG, ReviewRating, useBrain } from "@/hooks/useBrain";
import {
  diffDaysISO,
  formatDate,
  formatFullDateHeader,
  formatINR,
  formatINRCompact,
  formatNumber,
  formatRelativeDay,
  getGreeting,
  todayISO,
} from "@/lib/v2/format";

const BRIEFING_EXPANDED_KEY = "resiliessance_morning_briefing_expanded";

function formatPetAge(dob: string | null): string {
  if (!dob) return "Unknown age";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "Unknown age";
  const now = new Date();
  const totalMonths =
    (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (totalMonths < 12) return `${Math.max(0, totalMonths)} months`;
  const years = Math.floor(totalMonths / 12);
  const rem = totalMonths % 12;
  return rem > 0 ? `${years} years, ${rem} months` : `${years} years`;
}

export default function V2TodayPage() {
  const router = useRouter();
  const { userFirstName, alerts, setWeeklyReviewOpen, openCapture } = useV2Shell();
  const { loading, error, data, reload, completeAgendaItem } = useTodayData();
  const { cards: brainCards, fetchCards, getReviewDueCards, rateCard } = useBrain();

  const [briefingExpanded, setBriefingExpanded] = useState(true);
  const [agendaFilter, setAgendaFilter] = useState<"all" | "personal" | "work">("all");
  const [completingItem, setCompletingItem] = useState<TodayAgendaItem | null>(null);
  const [reviewRevealed, setReviewRevealed] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(BRIEFING_EXPANDED_KEY);
      if (saved !== null) setBriefingExpanded(saved === "true");
    } catch {
      // ignore
    }
  }, []);

  function toggleBriefing() {
    setBriefingExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(BRIEFING_EXPANDED_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const dueCards = useMemo(() => getReviewDueCards(), [brainCards, getReviewDueCards]);
  const nonFleetingCount = useMemo(
    () => brainCards.filter((c) => c.type !== "fleeting").length,
    [brainCards]
  );
  const currentReviewCard = dueCards[0];

  const personalCount = useMemo(
    () => (data?.agenda || []).filter((i) => i.source === "personal").length,
    [data]
  );
  const workCount = useMemo(
    () => (data?.agenda || []).filter((i) => i.source === "work").length,
    [data]
  );
  const filteredAgenda = useMemo(() => {
    const list = data?.agenda || [];
    if (agendaFilter === "personal") return list.filter((i) => i.source === "personal");
    if (agendaFilter === "work") return list.filter((i) => i.source === "work");
    return list;
  }, [data, agendaFilter]);

  async function handleConfirmComplete(completedAtISO: string) {
    if (!completingItem) return;
    try {
      const { nextDueISO, undo } = await completeAgendaItem(completingItem, completedAtISO);
      await reload();
      const msg = nextDueISO
        ? `Completed · next due ${formatDate(nextDueISO)}`
        : "Completed";
      v2Toast.success(msg, async () => {
        await undo();
        await reload();
        v2Toast.info("Reopened");
      });
    } catch {
      v2Toast.error("Couldn’t save. Nothing was changed.");
    }
  }

  async function handleRateReview(rating: ReviewRating) {
    if (!currentReviewCard || ratingBusy) return;
    setRatingBusy(true);
    const err = await rateCard(currentReviewCard, rating);
    setRatingBusy(false);
    if (err) {
      v2Toast.error("Couldn’t update review. Try again.");
      return;
    }
    setReviewRevealed(false);
    await fetchCards();
    window.dispatchEvent(new CustomEvent("v2-data-changed"));
    v2Toast.success("Card reviewed");
  }

  const viewState = loading
    ? "loading"
    : error
    ? "error"
    : data && !data.hasAnyData
    ? "empty"
    : "normal";

  const today = todayISO();
  const monthStartLabel = formatDate(`${today.slice(0, 7)}-01`);

  return (
    <V2Page
      title="Today"
      viewState={viewState}
      onRetry={reload}
      emptyIcon={<Plus className="w-6 h-6" strokeWidth={1.75} />}
      emptyTitle="A quiet day"
      emptyBody="Nothing logged yet. Capture an expense, a habit or a task to fill your briefing."
      emptyActionLabel="Capture"
      onEmptyAction={() => openCapture({ tab: "type" })}
    >
      {data && (
        <>
          {/* 1. Header row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="rs-cap">{formatFullDateHeader()} · V3.0</span>
              <h1 className="rs-h1 text-ink">
                {getGreeting()}, {userFirstName}
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setWeeklyReviewOpen(true)}
              >
                <Star className="w-4 h-4" strokeWidth={1.75} />
                Weekly Life Review
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon
                aria-label={briefingExpanded ? "Collapse briefing" : "Expand briefing"}
                aria-expanded={briefingExpanded}
                onClick={toggleBriefing}
              >
                {briefingExpanded ? (
                  <ChevronUp className="w-4 h-4" strokeWidth={1.75} />
                ) : (
                  <ChevronDown className="w-4 h-4" strokeWidth={1.75} />
                )}
              </Button>
            </div>
          </div>

          {/* 2. Briefing strip */}
          <Card padding="none" className="overflow-hidden">
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                briefingExpanded ? "lg:grid-cols-4" : "lg:grid-cols-2"
              }`}
            >
              {/* Cell 1: Budget pace */}
              <div className="p-4 sm:p-5 border-b sm:border-r border-line flex flex-col gap-2">
                <span className="rs-cap">Budget pace</span>
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="rs-num-xl text-ink">{data.budgetSpentPct}%</span>
                  <span className="rs-sm text-subtle">
                    spent · {data.monthElapsedPct}% of month gone
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Pill variant={data.paceTone}>{data.paceLabel}</Pill>
                </div>
                {briefingExpanded && (
                  <span className="rs-xs text-subtle">
                    {formatINR(data.budgetActual)} of {formatINR(data.budgetPlanned)} planned
                  </span>
                )}
              </div>

              {/* Cell 2: Net worth */}
              <div
                className={`p-4 sm:p-5 border-b ${
                  briefingExpanded ? "lg:border-r" : ""
                } border-line flex flex-col gap-2`}
              >
                <span className="rs-cap">Net worth</span>
                <span className="rs-num-xl text-ink">{formatINR(data.netWorth)}</span>
                <span
                  className={`rs-xs font-medium ${
                    data.netSinceMonthStart >= 0 ? "text-rs-success" : "text-rs-danger"
                  }`}
                >
                  {data.netSinceMonthStart >= 0 ? "↑" : "↓"}{" "}
                  {formatINR(Math.abs(data.netSinceMonthStart))} since {monthStartLabel}
                </span>
                {briefingExpanded && (
                  <span className="rs-xs text-subtle">
                    Liquidity {formatINRCompact(data.liquidity)} + Assets{" "}
                    {formatINRCompact(data.assetsTotal)} + Receivables{" "}
                    {formatINRCompact(data.receivablesTotal)} − Liabilities{" "}
                    {formatINRCompact(data.liabilitiesTotal)}
                  </span>
                )}
              </div>

              {/* Cell 3: Habits today */}
              {briefingExpanded && (
                <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-line flex items-center gap-4">
                  <Ring
                    percent={
                      data.habitsTotal > 0 ? (data.habitsDone / data.habitsTotal) * 100 : 0
                    }
                    size="md"
                    color="brand"
                  >
                    <span className="text-[14px] font-semibold text-ink">
                      {data.habitsDone}/{data.habitsTotal}
                    </span>
                  </Ring>
                  <div className="min-w-0 flex flex-col gap-1">
                    <span className="rs-cap">Habits today</span>
                    <div className="rs-sm text-ink-2 flex flex-wrap gap-x-2 gap-y-0.5">
                      {data.habitGroups.length > 0 ? (
                        data.habitGroups.map((g, idx) => (
                          <span key={g.name}>
                            {idx > 0 && <span className="text-subtle mr-2">·</span>}
                            {g.name}{" "}
                            <strong className="font-semibold text-ink">
                              {g.done}/{g.total}
                            </strong>
                          </span>
                        ))
                      ) : (
                        <span className="text-subtle">None scheduled</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Cell 4: Nutrition */}
              {briefingExpanded && (
                <div className="p-4 sm:p-5 flex flex-col gap-2">
                  <span className="rs-cap">Nutrition</span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="rs-num-xl text-ink">
                      {formatNumber(data.nutrition.calories)}
                    </span>
                    <span className="rs-sm text-subtle">
                      / {formatNumber(data.nutrition.targetCalories)} kcal
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {[
                      {
                        label: "Protein",
                        val: data.nutrition.protein,
                        target: data.nutrition.targetProtein,
                        color: "var(--rs-chart-1)",
                      },
                      {
                        label: "Carbs",
                        val: data.nutrition.carbs,
                        target: data.nutrition.targetCarbs,
                        color: "var(--rs-chart-2)",
                      },
                      {
                        label: "Fat",
                        val: data.nutrition.fat,
                        target: data.nutrition.targetFat,
                        color: "var(--rs-chart-3)",
                      },
                      {
                        label: "Fiber",
                        val: data.nutrition.fiber,
                        target: data.nutrition.targetFiber,
                        color: "var(--rs-chart-4)",
                      },
                    ].map((m) => {
                      const pct = m.target > 0 ? Math.min(100, (m.val / m.target) * 100) : 0;
                      return (
                        <div key={m.label} className="flex items-center gap-2 text-[12px]">
                          <span className="w-12 text-subtle shrink-0">{m.label}</span>
                          <div className="flex-1 h-1.5 rounded-full bg-track overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: m.color }}
                            />
                          </div>
                          <span className="rs-num text-ink-2 shrink-0">
                            {m.val}/{m.target} g
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* 3. Needs attention (hidden when 0 alerts) */}
          {alerts.length > 0 && (
            <Card>
              <CardHeader
                title={
                  <span className="inline-flex items-center gap-2">
                    <span>Needs attention</span>
                    <Count>{alerts.length}</Count>
                  </span>
                }
                action={
                  <span className="rs-xs text-subtle hidden sm:inline">
                    Computed live from thresholds
                  </span>
                }
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {alerts.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--rs-r-lg)] bg-surface-2"
                  >
                    <Pill variant={a.severity === "err" ? "err" : "warn"}>{a.badge}</Pill>
                    <span className="flex-1 min-w-0 rs-sm text-ink truncate">
                      <strong className="font-semibold">{a.subject}</strong> {a.text}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push(a.href)}
                      className="shrink-0"
                    >
                      {a.actionLabel}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 4. Two-column grid: Agenda | Review due + Work projects */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            {/* Today's agenda */}
            <Card>
              <CardHeader
                title="Today’s agenda"
                action={
                  <SegmentedControl
                    value={agendaFilter}
                    onChange={setAgendaFilter}
                    options={[
                      { value: "all", label: "All", count: data.agenda.length },
                      { value: "personal", label: "Personal", count: personalCount },
                      { value: "work", label: "Work", count: workCount },
                    ]}
                  />
                }
              />
              {filteredAgenda.length === 0 ? (
                <p className="rs-sm text-subtle py-4">No pending items in this view.</p>
              ) : (
                <div className="flex flex-col">
                  {filteredAgenda.slice(0, 7).map((item) => {
                    const isOverdue = item.dueDate ? diffDaysISO(item.dueDate, today) < 0 : false;
                    return (
                      <Row key={`${item.source}-${item.id}`} tight>
                        <Checkbox
                          round
                          checked={item.completed}
                          aria-label={`Complete ${item.title}`}
                          onCheckedChange={() => setCompletingItem(item)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[14px] font-medium text-ink truncate">
                            {item.title}
                          </div>
                          <div
                            className={`rs-xs ${
                              isOverdue ? "text-rs-danger font-medium" : "text-subtle"
                            }`}
                          >
                            {item.source === "personal"
                              ? "Personal"
                              : `Work · ${item.projectName || "SquareShift"}`}
                            {item.dueDate ? ` · ${formatRelativeDay(item.dueDate, "due")}` : ""}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isOverdue && <Pill variant="err">Overdue</Pill>}
                          {item.priority === "high" && <Pill variant="warn">High</Pill>}
                        </div>
                      </Row>
                    );
                  })}
                </div>
              )}
              <div className="pt-3 mt-1 border-t border-line flex justify-end">
                <Link
                  href="/v2/tasks/today"
                  className="rs-sm font-semibold text-brand-ink inline-flex items-center gap-1 no-underline hover:underline"
                >
                  View all {data.agenda.length}
                  <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                </Link>
              </div>
            </Card>

            {/* Right column: Review due + Work projects */}
            <div className="flex flex-col gap-4">
              {nonFleetingCount > 0 && (
                <Card>
                  <CardHeader
                    title={
                      <span className="inline-flex items-center gap-2">
                        <span>Review due</span>
                        <Count>{dueCards.length}</Count>
                      </span>
                    }
                    action={
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push("/v2/second-brain/review")}
                      >
                        Start session
                      </Button>
                    }
                  />
                  {!currentReviewCard ? (
                    <p className="rs-sm text-subtle">All caught up — nothing due today.</p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Pill variant="acc">
                          {CARD_TYPE_CONFIG[currentReviewCard.type]?.label || currentReviewCard.type}
                        </Pill>
                        <span className="rs-xs text-subtle">
                          Reviewed {currentReviewCard.review_count}× ·{" "}
                          {currentReviewCard.review_count === 0
                            ? "New"
                            : currentReviewCard.review_interval_days <= 3
                            ? "Fading"
                            : currentReviewCard.review_interval_days <= 14
                            ? "Stable"
                            : "Anchored"}
                        </span>
                      </div>
                      <h3 className="rs-h3 text-ink">{currentReviewCard.title}</h3>
                      {!reviewRevealed ? (
                        <div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setReviewRevealed(true)}
                          >
                            <Eye className="w-4 h-4" strokeWidth={1.75} />
                            Reveal
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="bg-surface-2 rounded-[var(--rs-r-lg)] p-3.5 max-h-44 overflow-y-auto">
                            <MarkdownPreview content={currentReviewCard.body} />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={ratingBusy}
                              onClick={() => handleRateReview("hard")}
                            >
                              Hard · +{Math.max(1, Math.floor(currentReviewCard.review_interval_days * 0.5))}d
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={ratingBusy}
                              onClick={() => handleRateReview("medium")}
                            >
                              Good · +{currentReviewCard.review_interval_days}d
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={ratingBusy}
                              onClick={() => handleRateReview("easy")}
                            >
                              Easy · +{Math.min(60, currentReviewCard.review_interval_days * 2)}d
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </Card>
              )}

              <Card>
                <CardHeader
                  title="Work projects"
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push("/v2/squareshift/today")}
                    >
                      Open
                    </Button>
                  }
                />
                {data.workProjects.length === 0 ? (
                  <p className="rs-sm text-subtle">No active projects yet.</p>
                ) : (
                  <div className="flex flex-col">
                    {data.workProjects.map((proj) => (
                      <RowButton
                        key={proj.id}
                        tight
                        singleLineMobile
                        onClick={() => router.push(`/v2/squareshift/${proj.id}`)}
                      >
                        <Lead size="sm">
                          <Briefcase className="w-4 h-4" strokeWidth={1.75} />
                        </Lead>
                        <span className="flex-1 min-w-0 font-medium text-ink truncate">
                          {proj.name}
                        </span>
                        <Count>{proj.openCount}</Count>
                      </RowButton>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* 5. Three-column grid: Training | Focus skill | Pets */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Training 7 days */}
            <Card>
              <CardHeader
                title="Training · 7 days"
                action={
                  <span className="rs-xs rs-num text-subtle">
                    {data.totalSets7d} sets · {formatNumber(data.totalVolume7d)} kg
                  </span>
                }
              />
              <SparkBars
                height={96}
                items={data.workout7Days.map((d) => ({
                  label: d.dayShort,
                  value: d.volume,
                  title: `${d.dayShort} · ${d.sets} sets · ${formatNumber(d.volume)} kg`,
                }))}
              />
            </Card>

            {/* Focus skill */}
            <Card>
              <CardHeader
                title="Focus skill"
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/v2/skills/focus")}
                  >
                    Log session
                  </Button>
                }
              />
              {data.focusSkill ? (
                <div className="flex items-center gap-4">
                  <Ring
                    size="lg"
                    percent={
                      data.focusSkill.target > 0
                        ? (data.focusSkill.sessions / data.focusSkill.target) * 100
                        : 0
                    }
                    color="brand"
                  >
                    <span className="rs-num-md text-ink">
                      {data.focusSkill.sessions} of {data.focusSkill.target}
                    </span>
                  </Ring>
                  <div className="min-w-0 flex flex-col gap-1">
                    <h2 className="rs-h2 text-ink truncate">{data.focusSkill.name}</h2>
                    <span className="rs-sm text-ink-2 inline-flex items-center gap-1">
                      <Flame className="w-4 h-4 text-tolerance-fill" strokeWidth={1.75} />
                      {data.focusSkill.streak}-day streak
                    </span>
                    <span className="rs-xs text-subtle">
                      Monthly target · {data.focusSkill.target} sessions
                    </span>
                  </div>
                </div>
              ) : (
                <p className="rs-sm text-subtle">No focus skill set for this month.</p>
              )}
            </Card>

            {/* Pets (hidden if 0 pets) */}
            {data.pets.length > 0 && (
              <Card>
                <CardHeader
                  title="Pets"
                  action={
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push("/v2/pets")}
                    >
                      Open
                    </Button>
                  }
                />
                <div className="flex flex-col gap-3">
                  {data.pets.map((pet) => (
                    <div key={pet.id} className="flex flex-col gap-2 pb-3 border-b border-line last:border-b-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <Avatar name={pet.name} />
                        <div className="min-w-0">
                          <div className="font-semibold text-ink truncate">{pet.name}</div>
                          <div className="rs-xs text-subtle truncate">
                            {[pet.species, pet.breed, formatPetAge(pet.dob)]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </div>
                      </div>
                      {pet.lastActivity && (
                        <div className="rs-xs text-ink-2 flex justify-between gap-2">
                          <span className="text-subtle">Last activity</span>
                          <span className="truncate">{pet.lastActivity}</span>
                        </div>
                      )}
                      {pet.lastGrooming && (
                        <div className="rs-xs text-ink-2 flex justify-between gap-2">
                          <span className="text-subtle">Last grooming</span>
                          <span className="truncate">{pet.lastGrooming}</span>
                        </div>
                      )}
                      {pet.wellnessDue.map((w) => (
                        <div key={w.id} className="flex items-center justify-between gap-2">
                          <span className="rs-xs text-ink truncate">{w.title}</span>
                          <Pill variant={w.daysUntil < 0 ? "err" : "warn"}>
                            {formatRelativeDay(w.dueDate, "due")}
                          </Pill>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>

          {/* 6. Fleet card (hidden if 0 vehicles) */}
          {data.vehicles.length > 0 && (
            <Card>
              <CardHeader
                title="Fleet"
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push("/v2/vehicles/fuel")}
                  >
                    Open vehicles
                  </Button>
                }
              />

              {/* Desktop table */}
              <div className="hidden sm:block">
                <Table>
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th className="text-right">Odometer</th>
                      <th className="text-right">Lifetime</th>
                      <th className="text-right">Cost / km</th>
                      <th>Insurance</th>
                      <th>Next service</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.vehicles.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <div className="flex items-center gap-2.5">
                            <Lead size="sm">
                              <Car className="w-4 h-4" strokeWidth={1.75} />
                            </Lead>
                            <div>
                              <div className="font-semibold text-ink">{v.name}</div>
                              {v.reg && <div className="rs-xs text-subtle">{v.reg}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="text-right rs-num">
                          {formatNumber(v.odometer)} km
                        </td>
                        <td className="text-right rs-num">
                          {v.lifetimeMileage !== null ? `${v.lifetimeMileage.toFixed(1)} km/L` : "—"}
                        </td>
                        <td className="text-right rs-num">
                          {v.costPerKm !== null ? formatINR(v.costPerKm, { decimals: 2 }) : "—"}
                        </td>
                        <td>
                          {v.insuranceExpiry ? (
                            <Pill
                              variant={
                                (v.insuranceDays ?? 99) < 0
                                  ? "err"
                                  : (v.insuranceDays ?? 99) < 30
                                  ? "warn"
                                  : "ok"
                              }
                            >
                              {(v.insuranceDays ?? 99) < 0
                                ? "Expired"
                                : (v.insuranceDays ?? 99) < 30
                                ? `${v.insuranceDays}d left`
                                : formatDate(v.insuranceExpiry)}
                            </Pill>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {v.serviceDate ? (
                            <Pill
                              variant={
                                (v.serviceDays ?? 99) < 0
                                  ? "err"
                                  : (v.serviceDays ?? 99) < 14
                                  ? "warn"
                                  : "neutral"
                              }
                            >
                              {(v.serviceDays ?? 99) < 0
                                ? `Overdue ${Math.abs(v.serviceDays || 0)}d`
                                : (v.serviceDays ?? 99) < 14
                                ? `${v.serviceDays}d`
                                : formatDate(v.serviceDate)}
                            </Pill>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Mobile fleet cards */}
              <div className="flex sm:hidden flex-col gap-3">
                {data.vehicles.map((v) => (
                  <Card key={v.id} flat size="sm" className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2.5 pb-1">
                      <Lead size="sm">
                        <Car className="w-4 h-4" strokeWidth={1.75} />
                      </Lead>
                      <div className="min-w-0">
                        <div className="font-semibold text-ink truncate">{v.name}</div>
                        {v.reg && <div className="rs-xs text-subtle">{v.reg}</div>}
                      </div>
                    </div>
                    <Row tight className="justify-between">
                      <span className="rs-xs text-subtle">Odometer</span>
                      <span className="rs-num rs-sm">{formatNumber(v.odometer)} km</span>
                    </Row>
                    <Row tight className="justify-between">
                      <span className="rs-xs text-subtle">Lifetime</span>
                      <span className="rs-num rs-sm">
                        {v.lifetimeMileage !== null ? `${v.lifetimeMileage.toFixed(1)} km/L` : "—"}
                      </span>
                    </Row>
                    <Row tight className="justify-between">
                      <span className="rs-xs text-subtle">Cost / km</span>
                      <span className="rs-num rs-sm">
                        {v.costPerKm !== null ? formatINR(v.costPerKm, { decimals: 2 }) : "—"}
                      </span>
                    </Row>
                    <Row tight className="justify-between">
                      <span className="rs-xs text-subtle">Insurance</span>
                      {v.insuranceExpiry ? (
                        <Pill
                          variant={
                            (v.insuranceDays ?? 99) < 0
                              ? "err"
                              : (v.insuranceDays ?? 99) < 30
                              ? "warn"
                              : "ok"
                          }
                        >
                          {(v.insuranceDays ?? 99) < 0 ? "Expired" : formatDate(v.insuranceExpiry)}
                        </Pill>
                      ) : (
                        <span className="rs-xs text-subtle">—</span>
                      )}
                    </Row>
                    <Row tight className="justify-between">
                      <span className="rs-xs text-subtle">Next service</span>
                      {v.serviceDate ? (
                        <Pill
                          variant={
                            (v.serviceDays ?? 99) < 0
                              ? "err"
                              : (v.serviceDays ?? 99) < 14
                              ? "warn"
                              : "neutral"
                          }
                        >
                          {(v.serviceDays ?? 99) < 0
                            ? `Overdue ${Math.abs(v.serviceDays || 0)}d`
                            : formatDate(v.serviceDate)}
                        </Pill>
                      ) : (
                        <span className="rs-xs text-subtle">—</span>
                      )}
                    </Row>
                  </Card>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      <TaskCompletionModal
        open={Boolean(completingItem)}
        onClose={() => setCompletingItem(null)}
        onConfirm={handleConfirmComplete}
        taskTitle={completingItem?.title || ""}
        recurrenceType={completingItem?.recurrenceType}
        recurrenceInterval={completingItem?.recurrenceInterval}
        recurrenceDays={completingItem?.recurrenceDays}
        recurrenceAnchor={completingItem?.recurrenceAnchor}
        dueDate={completingItem?.dueDate}
      />
    </V2Page>
  );
}
