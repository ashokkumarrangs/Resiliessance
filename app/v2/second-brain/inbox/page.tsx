"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight, Inbox, Plus, Trash2 } from "lucide-react";
import {
  BrainCard,
  CARD_TYPE_CONFIG,
  CardType,
  useBrain,
} from "@/hooks/useBrain";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  ResponsiveModal,
  Select,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { SecondBrainRouteTabs } from "@/components/v2/rs/SecondBrainNav";
import { formatDate } from "@/lib/v2/format";

export default function V2SecondBrainInboxPage() {
  const {
    fetchCards,
    getInboxCards,
    getNonFleetingCards,
    getReviewDueCards,
    createFleetingNote,
    promoteCard,
    deleteCard,
    loading,
  } = useBrain();

  const [quickNote, setQuickNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [promoting, setPromoting] = useState<BrainCard | null>(null);
  const [promTitle, setPromTitle] = useState("");
  const [promType, setPromType] = useState<CardType>("idea");
  const [promBody, setPromBody] = useState("");
  const [promTags, setPromTags] = useState("");

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const inbox = getInboxCards();
  const due = getReviewDueCards();

  const handleQuickCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNote.trim()) return;
    setSaving(true);
    try {
      const err = await createFleetingNote(quickNote.trim());
      if (err) throw err;
      setQuickNote("");
      v2Toast.success("Saved fleeting note to Inbox");
      await fetchCards();
    } catch {
      v2Toast.error("Could not save fleeting note");
    } finally {
      setSaving(false);
    }
  };

  const openPromote = (card: BrainCard) => {
    setPromoting(card);
    setPromTitle(card.title);
    setPromType("idea");
    setPromBody(card.body || "");
    setPromTags((card.tags || []).join(", "));
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoting || !promTitle.trim()) return;
    setSaving(true);
    try {
      const err = await promoteCard(promoting.id, {
        title: promTitle.trim(),
        type: promType,
        body: promBody.trim() || null,
        tags: promTags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      if (err) throw err;
      v2Toast.success(`Promoted "${promTitle.trim()}" to Vault`);
      setPromoting(null);
      await fetchCards();
    } catch {
      v2Toast.error("Could not promote note");
    } finally {
      setSaving(false);
    }
  };

  const cardTypes = Object.entries(CARD_TYPE_CONFIG).filter(([k]) => k !== "fleeting");

  return (
    <V2Page
      title="Second Brain"
      breadcrumb="Life"
      viewState={loading && getNonFleetingCards().length === 0 && inbox.length === 0 ? "loading" : "normal"}
      onRetry={fetchCards}
    >
      <div className="space-y-4">
        <SecondBrainRouteTabs
          inboxCount={inbox.length}
          reviewCount={due.length}
        />

        <Card size="sm">
          <form onSubmit={handleQuickCapture} className="flex flex-wrap gap-2">
            <div className="flex-1 min-w-[220px]">
              <Input
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder="Capture a quick fleeting thought..."
              />
            </div>
            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Plus className="w-3.5 h-3.5" />
              Capture
            </Button>
          </form>
        </Card>

        {inbox.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">Second Brain inbox clear</p>
            <p className="text-[13px] text-subtle mt-1">
              Quick thoughts captured from here or Capture (C) await promotion to permanent Vault cards.
            </p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Fleeting notes" overline={`${inbox.length} to process`} />
            </div>
            <div className="divide-y divide-line-soft">
              {inbox.map((n) => (
                <div
                  key={n.id}
                  className="px-4 sm:px-5 py-3 flex flex-wrap items-start justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-ink">{n.title}</div>
                    {n.body && n.body !== n.title && (
                      <p className="text-[12px] text-ink-2 mt-0.5 whitespace-pre-wrap">
                        {n.body}
                      </p>
                    )}
                    <div className="text-[11px] text-subtle mt-1">
                      Captured {formatDate(n.created_at)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openPromote(n)}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Promote to Vault
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label="Delete fleeting note"
                      onClick={async () => {
                        await deleteCard(n.id);
                        v2Toast.success("Note discarded");
                        await fetchCards();
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={!!promoting}
        onClose={() => setPromoting(null)}
        title="Promote note to Vault"
      >
        <form onSubmit={handlePromote} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Title" className="sm:col-span-2" required>
              <Input
                value={promTitle}
                onChange={(e) => setPromTitle(e.target.value)}
                required
              />
            </Field>
            <Field label="Type">
              <Select
                value={promType}
                onChange={(e) => setPromType(e.target.value as CardType)}
              >
                {cardTypes.map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.icon} {cfg.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Refined content">
            <Textarea
              value={promBody}
              onChange={(e) => setPromBody(e.target.value)}
              rows={5}
            />
          </Field>
          <Field label="Tags (comma separated)">
            <Input
              value={promTags}
              onChange={(e) => setPromTags(e.target.value)}
              placeholder="mental-model, coding"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPromoting(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save to Vault
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}
