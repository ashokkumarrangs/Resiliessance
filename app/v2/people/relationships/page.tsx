"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Download,
  Edit2,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { relationshipService } from "@/lib/services/relationships";
import {
  RelationshipCategory,
  RelationshipMasterRecord,
  RelationshipSide,
} from "@/lib/types/people";
import {
  Banner,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  Field,
  Input,
  KpiTile,
  Pill,
  ResponsiveModal,
  Select,
  Switch,
  Textarea,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { PeopleRouteTabs } from "@/components/v2/rs/PeopleNav";

const SIDE_OPTIONS: Array<{ id: RelationshipSide | "all"; label: string }> = [
  { id: "all", label: "All sides" },
  { id: "father_side", label: "Father's side" },
  { id: "mother_side", label: "Mother's side" },
  { id: "siblings", label: "Siblings & cousins" },
  { id: "in_laws", label: "In-laws" },
  { id: "grandparents_descendants", label: "Grandparents & descendants" },
  { id: "general", label: "General" },
];

export default function V2KinshipMasterPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [records, setRecords] = useState<RelationshipMasterRecord[]>([]);
  const [search, setSearch] = useState("");
  const [side, setSide] = useState<RelationshipSide | "all">("all");
  const [onlyMulti, setOnlyMulti] = useState(false);
  const [showIssues, setShowIssues] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RelationshipMasterRecord | null>(null);
  const [term, setTerm] = useState("");
  const [tamilScript, setTamilScript] = useState("");
  const [meaning, setMeaning] = useState("");
  const [code, setCode] = useState("");
  const [recSide, setRecSide] = useState<RelationshipSide>("general");
  const [recCat, setRecCat] = useState<RelationshipCategory>("general");
  const [genOffset, setGenOffset] = useState("0");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RelationshipMasterRecord | null>(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await relationshipService.getRelationships();
      setRecords(data);
    } catch {
      setError(true);
      v2Toast.error("Could not load Tamil kinship master");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const multiMap = useMemo(
    () => relationshipService.getMultiMeaningTerms(records),
    [records]
  );
  const issues = useMemo(
    () => relationshipService.validateRecords(records),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (side !== "all" && r.side !== side) return false;
      if (onlyMulti && !multiMap.has(r.relationship_term.trim())) return false;
      if (!q) return true;
      return (
        r.relationship_term.toLowerCase().includes(q) ||
        r.english_meaning.toLowerCase().includes(q) ||
        (r.tamil_script || "").includes(search) ||
        r.code.toLowerCase().includes(q)
      );
    });
  }, [records, side, onlyMulti, multiMap, search]);

  const openModal = (rec?: RelationshipMasterRecord) => {
    if (rec) {
      setEditing(rec);
      setTerm(rec.relationship_term);
      setTamilScript(rec.tamil_script || "");
      setMeaning(rec.english_meaning);
      setCode(rec.code);
      setRecSide(rec.side || "general");
      setRecCat(rec.category || "general");
      setGenOffset(String(rec.generation_offset ?? 0));
      setNotes(rec.notes || "");
      setIsActive(rec.is_active !== false);
    } else {
      setEditing(null);
      setTerm("");
      setTamilScript("");
      setMeaning("");
      setCode("");
      setRecSide("general");
      setRecCat("general");
      setGenOffset("0");
      setNotes("");
      setIsActive(true);
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!term.trim() || !meaning.trim() || !code.trim()) {
      v2Toast.error("Term, English meaning, and unique code are required");
      return;
    }
    // Enforce Rule 1: Use Machan ONLY for Sister's Husband
    const normTerm = term.trim().toLowerCase();
    const normMeaning = meaning.trim().toLowerCase();
    if (
      normTerm === "machan" &&
      !normMeaning.includes("sister's husband") &&
      !normMeaning.includes("sister husband")
    ) {
      v2Toast.error("Rule 1 violation: Use 'Machan' ONLY for Sister's Husband.");
      return;
    }

    setSaving(true);
    try {
      const ok = await relationshipService.saveRelationship({
        id: editing?.id || crypto.randomUUID(),
        code: code.trim().toUpperCase(),
        relationship_term: term.trim(),
        tamil_script: tamilScript.trim() || undefined,
        english_meaning: meaning.trim(),
        category: recCat,
        side: recSide,
        relative_gender: editing?.relative_gender || "any",
        speaker_gender: editing?.speaker_gender || "any",
        generation_offset: parseInt(genOffset) || 0,
        relative_age_order: editing?.relative_age_order || "any",
        is_active: isActive,
        notes: notes.trim() || undefined,
        created_at: editing?.created_at || new Date().toISOString(),
      });
      if (!ok) throw new Error();
      v2Toast.success(editing ? "Kinship term updated" : "Kinship term added");
      setModalOpen(false);
      await loadRecords();
    } catch {
      v2Toast.error("Could not save kinship term");
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const uri =
      "data:text/json;charset=utf-8," +
      encodeURIComponent(JSON.stringify(records, null, 2));
    const a = document.createElement("a");
    a.href = uri;
    a.download = `tamil_kinship_master.json`;
    a.click();
    v2Toast.success("Exported kinship JSON");
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await relationshipService.resetToDefault();
      v2Toast.success("Restored default Tamil kinship master");
      setResetConfirmOpen(false);
      await loadRecords();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await relationshipService.deleteRelationship(deleteTarget.id);
      v2Toast.success(`Removed "${deleteTarget.relationship_term}"`);
      setDeleteTarget(null);
      await loadRecords();
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="People"
      breadcrumb="Life"
      actions={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            Export
          </Button>
          <Button size="sm" variant="primary" onClick={() => openModal()}>
            <Plus className="w-3.5 h-3.5" />
            Add term
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadRecords}
    >
      <div className="space-y-4">
        <PeopleRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Total terms" value={records.length} />
          <KpiTile
            label="Active"
            value={records.filter((r) => r.is_active !== false).length}
          />
          <KpiTile label="Multi-meaning terms" value={multiMap.size} />
          <KpiTile
            label="Validation issues"
            value={issues.length}
            valueTone={issues.length > 0 ? "danger" : "success"}
          />
        </div>

        <Banner variant="info">
          <strong>Rule 1 active:</strong> &lsquo;Machan&rsquo; is strictly reserved for
          Sister&apos;s Husband in the Tamil kinship dictionary.
        </Banner>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-[240px]">
              <Input
                leading={<Search className="w-4 h-4" />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Tamil, English, code..."
              />
            </div>
            <div className="w-[200px]">
              <Select
                value={side}
                onChange={(e) => setSide(e.target.value as any)}
              >
                {SIDE_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              size="sm"
              variant={onlyMulti ? "primary" : "secondary"}
              onClick={() => setOnlyMulti((v) => !v)}
            >
              Multi-meaning ({multiMap.size})
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowIssues((v) => !v)}
            >
              {issues.length > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 text-tolerance" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-rs-success" />
              )}
              Validate ({issues.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setResetConfirmOpen(true)}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset defaults
            </Button>
          </div>
        </div>

        {showIssues && (
          <Card size="sm">
            <CardHeader title="Integrity audit" overline={`${issues.length} findings`} />
            {issues.length === 0 ? (
              <p className="text-[13px] text-rs-success">
                All kinship definitions pass validation cleanly.
              </p>
            ) : (
              <ul className="space-y-1 text-[13px] text-ink-2">
                {issues.map((iss, idx) => (
                  <li key={idx}>
                    <Pill variant={iss.type === "error" ? "err" : "warn"}>
                      {iss.type}
                    </Pill>{" "}
                    {iss.message}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Tamil kinship dictionary" overline={`${filtered.length} terms`} />
          </div>
          {filtered.length === 0 ? (
            <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              No matching kinship definitions.
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {filtered.map((r) => (
                <div
                  key={r.id}
                  className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">
                        {r.relationship_term}
                      </span>
                      {r.tamil_script && (
                        <span className="text-ink-2">{r.tamil_script}</span>
                      )}
                      <Pill variant="neutral">{r.code}</Pill>
                      {multiMap.has(r.relationship_term.trim()) && (
                        <Pill variant="acc">Multi-meaning</Pill>
                      )}
                      {r.is_active === false && <Pill variant="warn">Inactive</Pill>}
                    </div>
                    <div className="text-[12px] text-subtle mt-0.5">
                      {r.english_meaning} · Gen {r.generation_offset >= 0 ? `+${r.generation_offset}` : r.generation_offset}
                      {r.notes ? ` · ${r.notes}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label={`Edit ${r.relationship_term}`}
                      onClick={() => openModal(r)}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label={`Delete ${r.relationship_term}`}
                      onClick={() => setDeleteTarget(r)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit · ${editing.relationship_term}` : "Add kinship term"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Term (Romanized)" required>
              <Input
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                required
              />
            </Field>
            <Field label="Tamil script">
              <Input
                value={tamilScript}
                onChange={(e) => setTamilScript(e.target.value)}
              />
            </Field>
            <Field label="Unique code" required>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. FAT_ELDER_BRO"
                required
              />
            </Field>
            <Field label="Generation offset">
              <Input
                type="number"
                value={genOffset}
                onChange={(e) => setGenOffset(e.target.value)}
              />
            </Field>
            <Field label="Side">
              <Select
                value={recSide}
                onChange={(e) => setRecSide(e.target.value as any)}
              >
                {SIDE_OPTIONS.filter((s) => s.id !== "all").map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category">
              <Select
                value={recCat}
                onChange={(e) => setRecCat(e.target.value as any)}
              >
                <option value="paternal">Paternal</option>
                <option value="maternal">Maternal</option>
                <option value="siblings">Siblings</option>
                <option value="in_law">In-law</option>
                <option value="grandparent">Grandparent</option>
                <option value="grandchild">Grandchild</option>
                <option value="general">General</option>
              </Select>
            </Field>
          </div>
          <Field label="English meaning" required>
            <Input
              value={meaning}
              onChange={(e) => setMeaning(e.target.value)}
              required
            />
          </Field>
          <Field label="Notes">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
          </Field>
          <Switch checked={isActive} onCheckedChange={setIsActive} label="Active term" />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save term
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleReset}
        title="Reset kinship master"
        body="Restore the default Tamil kinship definitions? Custom additions will remain unless overwritten by matching IDs."
        confirmLabel="Reset defaults"
        loading={saving}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete kinship term"
        body={
          deleteTarget
            ? `Delete "${deleteTarget.relationship_term}" (${deleteTarget.code})?`
            : ""
        }
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
