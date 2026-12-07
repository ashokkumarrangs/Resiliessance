"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, Sparkles } from "lucide-react";
import {
  CARD_TYPE_CONFIG,
  ReviewRating,
  useBrain,
} from "@/hooks/useBrain";
import {
  Button,
  Card,
  CardHeader,
  KpiTile,
  Pill,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { SecondBrainRouteTabs } from "@/components/v2/rs/SecondBrainNav";
import { MarkdownPreview } from "@/components/v2/rs/MarkdownPreview";

const RATINGS: Array<{
  value: ReviewRating;
  label: string;
  hint: string;
  variant: "danger-soft" | "secondary" | "primary";
}> = [
  { value: "hard", label: "Hard", hint: "Shorten (0.5×)", variant: "danger-soft" },
  { value: "medium", label: "Medium", hint: "Same interval", variant: "secondary" },
  { value: "easy", label: "Easy", hint: "Extend (2×)", variant: "primary" },
];

export default function V2SecondBrainReviewPage() {
  const router = useRouter();
  const {
    fetchCards,
    getReviewDueCards,
    getInboxCards,
    getNonFleetingCards,
    rateCard,
    loading,
  } = useBrain();

  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const dueCards = getReviewDueCards();
  const inboxCards = getInboxCards();
  const vaultCards = getNonFleetingCards();
  const currentCard = dueCards[0];

  const handleRate = async (rating: ReviewRating) => {
    if (!currentCard) return;
    setSubmitting(true);
    try {
      const err = await rateCard(currentCard, rating);
      if (err) throw err;
      setRevealed(false);
      await fetchCards();
    } catch {
      v2Toast.error("Could not submit rating");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <V2Page
      title="Review queue"
      breadcrumb="Second Brain"
      viewState={loading && vaultCards.length === 0 ? "loading" : "normal"}
      onRetry={fetchCards}
    >
      <div className="space-y-4">
        <SecondBrainRouteTabs
          inboxCount={inboxCards.length}
          reviewCount={dueCards.length}
        />

        <div className="grid grid-cols-3 gap-3">
          <KpiTile label="Due today" value={dueCards.length} valueTone="brand" />
          <KpiTile label="Total Vault" value={vaultCards.length} />
          <KpiTile
            label="Anchored"
            value={vaultCards.filter((c) => c.review_interval_days > 14).length}
            valueTone="success"
          />
        </div>

        {!currentCard ? (
          <Card className="py-12 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-success-soft text-rs-success flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="rs-h2 text-ink">All caught up!</h2>
            <p className="text-[13px] text-subtle max-w-[380px] mx-auto">
              You have completed every spaced-repetition review due today.
            </p>
            <div className="pt-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => router.push("/v2/second-brain/cards")}
              >
                Browse Vault cards
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="space-y-5">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <span>{currentCard.icon || "💡"}</span>
                  <span>{currentCard.title}</span>
                </span>
              }
              overline={`${dueCards.length} remaining`}
              action={
                <Pill variant="neutral">
                  {CARD_TYPE_CONFIG[currentCard.type]?.label || currentCard.type} ·{" "}
                  {currentCard.review_interval_days}d interval
                </Pill>
              }
            />

            {currentCard.source && (
              <div className="text-[12px] text-subtle">
                Source: {currentCard.source}
              </div>
            )}

            {!revealed ? (
              <div className="py-10 text-center bg-surface-2 rounded-[var(--rs-r-lg)] space-y-3">
                <p className="text-[13px] text-subtle">
                  Recall the key insight before revealing the card body.
                </p>
                <Button variant="primary" onClick={() => setRevealed(true)}>
                  <Eye className="w-4 h-4" />
                  Reveal card
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-surface-2 rounded-[var(--rs-r-lg)] p-4">
                  {currentCard.body ? (
                    <MarkdownPreview content={currentCard.body} />
                  ) : (
                    <p className="text-[13px] text-subtle">No card body recorded.</p>
                  )}
                </div>

                <div>
                  <div className="rs-cap mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-brand" />
                    Rate your recall
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {RATINGS.map((r) => (
                      <Button
                        key={r.value}
                        variant={r.variant}
                        disabled={submitting}
                        onClick={() => handleRate(r.value)}
                        className="flex-col h-auto py-2.5"
                      >
                        <span className="font-semibold">{r.label}</span>
                        <span className="text-[11px] opacity-80">{r.hint}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </V2Page>
  );
}
