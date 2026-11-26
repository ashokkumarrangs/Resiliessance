"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useBrain, BrainCard, ReviewRating, CARD_TYPE_CONFIG } from "@/hooks/useBrain";
import { Eye, ExternalLink, Sparkles, CheckCircle2, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";

export function BrainReviewWidget() {
  const { fetchCards, getReviewDueCards, rateCard, loading } = useBrain();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const dueCards = getReviewDueCards();
  const currentCard: BrainCard | undefined = dueCards[currentIndex];

  const handleRate = async (rating: ReviewRating) => {
    if (!currentCard || submitting) return;
    setSubmitting(true);
    const err = await rateCard(currentCard, rating);
    setSubmitting(false);

    if (err) {
      toast.error("Failed to rate card");
    } else {
      toast.success("Card reviewed! 🧠");
      setIsRevealed(false);
      if (currentIndex >= dueCards.length - 1) {
        setCurrentIndex(0);
      }
      fetchCards();
    }
  };

  if (loading) {
    return (
      <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm animate-pulse flex items-center justify-between">
        <div className="h-4 w-40 bg-muted rounded" />
        <div className="h-4 w-16 bg-muted rounded" />
      </div>
    );
  }

  // 0 cards due
  if (dueCards.length === 0) {
    return (
      <div className="bg-card border border-border/40 rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-lg">
            🧠
          </div>
          <div>
            <div className="text-xs font-black text-foreground">Second Brain Knowledge</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Queue is clear — all reviews caught up for today 🎉</div>
          </div>
        </div>
        <Link 
          href="/second-brain/cards" 
          className="text-xs font-bold text-primary hover:underline flex items-center gap-1 shrink-0"
        >
          Cards →
        </Link>
      </div>
    );
  }

  const typeConfig = currentCard ? CARD_TYPE_CONFIG[currentCard.type] || CARD_TYPE_CONFIG.idea : CARD_TYPE_CONFIG.idea;

  return (
    <div className="bg-card border border-border/40 rounded-3xl p-5 shadow-sm space-y-4 relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-xl">{typeConfig.icon}</span>
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <span>Due for Review</span>
              <span className="bg-primary/15 text-primary text-[10px] font-black px-2 py-0.5 rounded-full">
                {currentIndex + 1} of {dueCards.length}
              </span>
            </div>
            <h3 className="text-base font-black text-foreground mt-0.5 line-clamp-1">
              {currentCard?.title}
            </h3>
          </div>
        </div>
        <Link 
          href="/second-brain/review"
          className="text-xs font-bold text-muted-foreground hover:text-foreground flex items-center gap-1 p-1.5 rounded-lg hover:bg-muted transition-colors"
          title="Open Fullscreen Review"
        >
          <ExternalLink size={14} />
        </Link>
      </div>

      {/* Card Content Preview */}
      <div className="bg-muted/30 border border-border/40 rounded-2xl p-4 min-h-[90px] flex flex-col justify-center">
        {isRevealed ? (
          <div className="text-xs text-foreground/90 max-h-48 overflow-y-auto no-scrollbar prose prose-sm dark:prose-invert">
            {currentCard?.body ? (
              <MarkdownRenderer content={currentCard.body} />
            ) : (
              <p className="italic text-muted-foreground">No notes recorded for this card.</p>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-2 text-center gap-2">
            <p className="text-xs font-bold text-muted-foreground">
              Recall what you learned about this topic before revealing.
            </p>
            <button
              onClick={() => setIsRevealed(true)}
              className="flex items-center gap-1.5 px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer mt-1"
            >
              <Eye size={14} />
              <span>Reveal Note & Answer</span>
            </button>
          </div>
        )}
      </div>

      {/* SRS Rating Actions (Visible once revealed) */}
      {isRevealed && (
        <div className="space-y-2 animate-in fade-in duration-200">
          <div className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/60 text-center">
            How well did you recall this?
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleRate("hard")}
              disabled={submitting}
              className="py-2.5 px-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 border border-rose-500/20"
            >
              <span>Hard</span>
              <span className="text-[9px] opacity-70 font-semibold">+1 day</span>
            </button>

            <button
              onClick={() => handleRate("medium")}
              disabled={submitting}
              className="py-2.5 px-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 border border-amber-500/20"
            >
              <span>Good</span>
              <span className="text-[9px] opacity-70 font-semibold">+3 days</span>
            </button>

            <button
              onClick={() => handleRate("easy")}
              disabled={submitting}
              className="py-2.5 px-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 rounded-xl text-xs font-black transition-all active:scale-95 cursor-pointer flex flex-col items-center gap-0.5 border border-emerald-500/20"
            >
              <span>Easy</span>
              <span className="text-[9px] opacity-70 font-semibold">+7 days</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
