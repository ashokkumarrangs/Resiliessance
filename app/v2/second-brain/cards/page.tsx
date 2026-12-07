"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Brain, Edit3, Eye, Plus, Search, Sparkles, Trash2 } from "lucide-react";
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
  Chip,
  ConfirmDialog,
  Drawer,
  Field,
  Input,
  KpiTile,
  Pill,
  ResponsiveModal,
  Select,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { SecondBrainRouteTabs } from "@/components/v2/rs/SecondBrainNav";
import { MarkdownPreview } from "@/components/v2/rs/MarkdownPreview";
import { formatDate } from "@/lib/v2/format";

function getStrengthBadge(card: BrainCard) {
  if (card.review_count === 0) return { label: "New", variant: "acc" as const };
  if (card.review_interval_days <= 3) return { label: "Fading", variant: "err" as const };
  if (card.review_interval_days <= 14) return { label: "Stable", variant: "warn" as const };
  return { label: "Anchored", variant: "ok" as const };
}

export default function V2SecondBrainCardsPage() {
  const router = useRouter();
  const {
    fetchCards,
    getNonFleetingCards,
    getInboxCards,
    getReviewDueCards,
    createCard,
    updateCard,
    deleteCard,
    loading,
  } = useBrain();

  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [viewingCard, setViewingCard] = useState<BrainCard | null>(null);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BrainCard | null>(null);
  const [title, setTitle] = useState("");
  const [cardType, setCardType] = useState<CardType>("idea");
  const [body, setBody] = useState("");
  const [source, setSource] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BrainCard | null>(null);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  const vaultCards = getNonFleetingCards();
  const inboxCards = getInboxCards();
  const dueCards = getReviewDueCards();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vaultCards.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        (c.body || "").toLowerCase().includes(q) ||
        (c.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [vaultCards, typeFilter, search]);

  const openModal = (card?: BrainCard) => {
    setPreviewMode(false);
    if (card) {
      setEditing(card);
      setTitle(card.title);
      setCardType(card.type);
      setBody(card.body || "");
      setSource(card.source || "");
      setTagsRaw((card.tags || []).join(", "));
    } else {
      setEditing(null);
      setTitle("");
      setCardType("idea");
      setBody("");
      setSource("");
      setTagsRaw("");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      v2Toast.error("Card title is required");
      return;
    }
    setSaving(true);
    try {
      const tags = tagsRaw
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const err = editing
        ? await updateCard(editing.id, {
            title: title.trim(),
            type: cardType,
            body: body.trim() || null,
            source: source.trim() || null,
            tags,
          })
        : await createCard({
            title: title.trim(),
            type: cardType,
            body: body.trim() || null,
            source: source.trim() || null,
            tags,
          });
      if (err) throw err;
      v2Toast.success(editing ? "Card updated" : "Card added to Vault");
      setModalOpen(false);
      await fetchCards();
    } catch {
      v2Toast.error("Could not save card");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCard(deleteTarget.id);
      v2Toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      if (viewingCard?.id === deleteTarget.id) setViewingCard(null);
      await fetchCards();
    } finally {
      setSaving(false);
    }
  };

  const cardTypes = Object.entries(CARD_TYPE_CONFIG).filter(([k]) => k !== "fleeting");

  return (
    <V2Page
      title="Second Brain"
      breadcrumb="Life"
      actions={
        <div className="flex items-center gap-2">
          {dueCards.length > 0 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => router.push("/v2/second-brain/review")}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Review due ({dueCards.length})
            </Button>
          )}
          <Button size="sm" variant="primary" onClick={() => openModal()}>
            <Plus className="w-3.5 h-3.5" />
            New card
          </Button>
        </div>
      }
      viewState={loading && vaultCards.length === 0 ? "loading" : "normal"}
      onRetry={fetchCards}
    >
      <div className="space-y-4">
        <SecondBrainRouteTabs
          inboxCount={inboxCards.length}
          reviewCount={dueCards.length}
        />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Vault cards" value={vaultCards.length} />
          <KpiTile label="Due for review" value={dueCards.length} valueTone="brand" />
          <KpiTile label="Inbox fleeting" value={inboxCards.length} />
          <KpiTile
            label="Anchored"
            value={vaultCards.filter((c) => c.review_interval_days > 14).length}
            valueTone="success"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <Chip selected={typeFilter === "all"} onClick={() => setTypeFilter("all")}>
              All ({vaultCards.length})
            </Chip>
            {cardTypes.map(([key, cfg]) => (
              <Chip
                key={key}
                selected={typeFilter === key}
                onClick={() => setTypeFilter(key)}
              >
                {cfg.icon} {cfg.label}
              </Chip>
            ))}
          </div>

          <div className="w-full sm:w-[250px]">
            <Input
              leading={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cards or #tags..."
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Brain className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No Vault cards match</p>
            <p className="text-[13px] text-subtle mt-1">
              Create your first knowledge card or promote fleeting notes from Inbox.
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => openModal()}>
                Create card
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((c) => {
              const strength = getStrengthBadge(c);
              return (
                <Card key={c.id} clickable onClick={() => setViewingCard(c)}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[18px] leading-none">{c.icon || "💡"}</span>
                      <h3 className="text-[15px] font-semibold text-ink truncate">
                        {c.title}
                      </h3>
                    </div>
                    <Pill variant={strength.variant}>{strength.label}</Pill>
                  </div>

                  {c.body && (
                    <p className="text-[13px] text-ink-2 line-clamp-3 whitespace-pre-wrap">
                      {c.body}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-line-soft">
                    <div className="flex flex-wrap gap-1.5">
                      <Pill variant="neutral">
                        {CARD_TYPE_CONFIG[c.type]?.label || c.type}
                      </Pill>
                      {(c.tags || []).slice(0, 3).map((t) => (
                        <Pill key={t} variant="acc">
                          #{t}
                        </Pill>
                      ))}
                    </div>
                    <span className="text-[11px] text-subtle">
                      Next: {formatDate(c.next_review_date)}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Inspect drawer */}
      <Drawer
        open={!!viewingCard}
        onClose={() => setViewingCard(null)}
        title={viewingCard?.title || "Card"}
      >
        {viewingCard && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Pill variant="neutral">
                {viewingCard.icon} {CARD_TYPE_CONFIG[viewingCard.type]?.label || viewingCard.type}
              </Pill>
              <Pill variant={getStrengthBadge(viewingCard).variant}>
                {getStrengthBadge(viewingCard).label} ({viewingCard.review_interval_days}d)
              </Pill>
            </div>

            {viewingCard.source && (
              <div className="text-[12px] text-subtle">
                Source: <span className="text-ink-2">{viewingCard.source}</span>
              </div>
            )}

            <div className="bg-surface-2 rounded-[var(--rs-r-lg)] p-4">
              {viewingCard.body ? (
                <MarkdownPreview content={viewingCard.body} />
              ) : (
                <p className="text-[13px] text-subtle">No card body yet.</p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-line-soft">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const target = viewingCard;
                  setViewingCard(null);
                  openModal(target);
                }}
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit card
              </Button>
              <Button
                size="sm"
                variant="danger-soft"
                onClick={() => setDeleteTarget(viewingCard)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Create / Edit modal */}
      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit knowledge card" : "New knowledge card"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Title" className="sm:col-span-2" required>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Field>
            <Field label="Card type">
              <Select
                value={cardType}
                onChange={(e) => setCardType(e.target.value as CardType)}
              >
                {cardTypes.map(([k, cfg]) => (
                  <option key={k} value={k}>
                    {cfg.icon} {cfg.label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-ink-2">
                Content (Markdown)
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewMode((p) => !p)}
              >
                <Eye className="w-3.5 h-3.5" />
                {previewMode ? "Edit" : "Preview"}
              </Button>
            </div>
            {previewMode ? (
              <div className="min-h-[140px] bg-surface-2 rounded-[var(--rs-r-md)] p-3">
                <MarkdownPreview content={body || "_Nothing written yet_"} />
              </div>
            ) : (
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={6}
                placeholder="Notes, insights, code snippets, or quotes..."
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Source / URL">
              <Input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Book, article, podcast..."
              />
            </Field>
            <Field label="Tags (comma separated)">
              <Input
                value={tagsRaw}
                onChange={(e) => setTagsRaw(e.target.value)}
                placeholder="finance, systems, health"
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save card
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete card"
        body={deleteTarget ? `Delete "${deleteTarget.title}" permanently?` : ""}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
