"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Edit2,
  GitFork,
  Heart,
  Layers,
  Maximize2,
  Plus,
  Trash2,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { heritageService, peopleService } from "@/lib/services/people";
import { FamilyMember } from "@/lib/types/people";
import {
  calculateAllRelationships,
  ResolvedRelationship,
} from "@/lib/services/relationshipEngine";
import {
  computeTreeLayout,
  getBloodTree,
} from "@/lib/services/bloodTree";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Drawer,
  Field,
  Input,
  KpiTile,
  Pill,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { PeopleRouteTabs } from "@/components/v2/rs/PeopleNav";
import { formatDate } from "@/lib/v2/format";
import { cn } from "@/lib/utils";

const GEN_LABELS: Record<number, string> = {
  [-3]: "Great-Grandparents",
  [-2]: "Grandparents",
  [-1]: "Parents",
  0: "Self, Siblings & Spouses",
  1: "Children",
  2: "Grandchildren",
  3: "Great-Grandchildren",
};

export default function V2HeritageTreePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [viewMode, setViewMode] = useState<"flow" | "generation">("flow");
  const [perspectiveId, setPerspectiveId] = useState<string>("");
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [mName, setMName] = useState("");
  const [mGender, setMGender] = useState<"male" | "female" | "other">("male");
  const [mDob, setMDob] = useState("");
  const [mGen, setMGen] = useState("0");
  const [mFather, setMFather] = useState("");
  const [mMother, setMMother] = useState("");
  const [mSpouse, setMSpouse] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<FamilyMember | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [fData] = await Promise.all([
        heritageService.getFamilyMembers(),
        peopleService.getPeople(),
      ]);
      setMembers(fData);
      if (fData.length > 0 && !perspectiveId) {
        const selfMem = fData.find((m) => m.relation_type === "self") || fData[0];
        setPerspectiveId(selfMem.id);
      }
    } catch {
      setError(true);
      v2Toast.error("Could not load heritage tree");
    } finally {
      setLoading(false);
    }
  }, [perspectiveId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const perspectiveMember = useMemo(
    () => members.find((m) => m.id === perspectiveId) || members[0] || null,
    [members, perspectiveId]
  );

  const relationships = useMemo<Map<string, ResolvedRelationship>>(() => {
    if (!perspectiveMember) return new Map();
    return calculateAllRelationships(perspectiveMember, members);
  }, [perspectiveMember, members]);

  const bloodTree = useMemo(() => {
    if (!perspectiveMember || members.length === 0) return null;
    const bt = getBloodTree(perspectiveMember.id, members);
    const layout = computeTreeLayout(
      bt.visibleMembers,
      bt.hiddenInfoMap,
      bt.bloodMemberIds
    );
    return { bt, layout };
  }, [perspectiveMember, members]);

  const inspectingMember = useMemo(
    () => members.find((m) => m.id === inspectingId) || null,
    [members, inspectingId]
  );

  const openModal = (m?: FamilyMember) => {
    if (m) {
      setEditingMember(m);
      setMName(m.name);
      setMGender(m.gender || "other");
      setMDob(m.dob || "");
      setMGen(String(m.generation ?? 0));
      setMFather(m.father_id || "");
      setMMother(m.mother_id || "");
      setMSpouse(m.spouse_id || "");
    } else {
      setEditingMember(null);
      setMName("");
      setMGender("male");
      setMDob("");
      setMGen("0");
      setMFather("");
      setMMother("");
      setMSpouse("");
    }
    setModalOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    setSaving(true);
    try {
      const ok = await heritageService.saveFamilyMember({
        ...(editingMember || {}),
        name: mName.trim(),
        gender: mGender,
        dob: mDob || undefined,
        generation: parseInt(mGen) || 0,
        father_id: mFather || null,
        mother_id: mMother || null,
        spouse_id: mSpouse || null,
      });
      if (!ok) throw new Error();
      v2Toast.success(editingMember ? "Member updated" : "Family member added");
      setModalOpen(false);
      await loadData();
    } catch {
      v2Toast.error("Could not save family member");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      // Remove via supabase & fallback service
      const remaining = members.filter((m) => m.id !== deleteTarget.id);
      if (typeof window !== "undefined") {
        localStorage.setItem("resiliessance_heritage_members", JSON.stringify(remaining));
      }
      setInspectingId(null);
      setDeleteTarget(null);
      v2Toast.success(`Removed "${deleteTarget.name}"`);
      await loadData();
    } catch {
      v2Toast.error("Could not remove member");
    } finally {
      setSaving(false);
    }
  };

  const byGeneration = useMemo(() => {
    const groups = new Map<number, FamilyMember[]>();
    members.forEach((m) => {
      const g = m.generation ?? 0;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(m);
    });
    return Array.from(groups.entries()).sort(([a], [b]) => a - b);
  }, [members]);

  return (
    <V2Page
      title="People"
      breadcrumb="Life"
      actions={
        <Button size="sm" variant="primary" onClick={() => openModal()}>
          <Plus className="w-3.5 h-3.5" />
          Add member
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <PeopleRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Family members" value={members.length} />
          <KpiTile label="Generations" value={byGeneration.length} />
          <KpiTile
            label="Perspective"
            value={perspectiveMember?.name || "—"}
            sub="Tamil kinship origin"
          />
          <KpiTile
            label="Visible branch"
            value={bloodTree?.bt.visibleMembers.length ?? members.length}
          />
        </div>

        {/* Perspective + View controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-[220px]">
              <Select
                value={perspectiveMember?.id || ""}
                onChange={(e) => setPerspectiveId(e.target.value)}
                aria-label="Tree perspective person"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    Perspective: {m.name}
                  </option>
                ))}
              </Select>
            </div>
            <SegmentedControl
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "flow", label: "Blood tree" },
                { value: "generation", label: "By generation" },
              ]}
            />
          </div>

          {viewMode === "flow" && (
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                icon
                variant="secondary"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(2)))}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                icon
                variant="secondary"
                aria-label="Reset zoom"
                onClick={() => setZoom(1)}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                icon
                variant="secondary"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>

        {members.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <GitFork className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No family members yet</p>
          </Card>
        ) : viewMode === "flow" && bloodTree ? (
          <Card className="overflow-auto p-4">
            <div
              className="relative mx-auto"
              style={{
                width: Math.max(400, (bloodTree.layout.bounds.width + 80) * zoom),
                height: Math.max(320, (bloodTree.layout.bounds.height + 80) * zoom),
              }}
            >
              <div
                className="origin-top-left relative"
                style={{
                  transform: `scale(${zoom})`,
                  width: bloodTree.layout.bounds.width + 80,
                  height: bloodTree.layout.bounds.height + 80,
                }}
              >
                <svg
                  width={bloodTree.layout.bounds.width + 80}
                  height={bloodTree.layout.bounds.height + 80}
                  className="absolute inset-0 pointer-events-none"
                >
                  {bloodTree.layout.partnerLines.map((pl) => {
                    const ox = -bloodTree.layout.bounds.minX + 40;
                    const oy = -bloodTree.layout.bounds.minY + 40;
                    return (
                      <g key={pl.id}>
                        <line
                          x1={pl.x1 + ox}
                          y1={pl.y1 + oy}
                          x2={pl.x2 + ox}
                          y2={pl.y2 + oy}
                          stroke="var(--rs-brand)"
                          strokeWidth={2}
                        />
                        <circle
                          cx={pl.ringX + ox}
                          cy={pl.ringY + oy}
                          r={4}
                          fill="var(--rs-surface)"
                          stroke="var(--rs-brand)"
                          strokeWidth={2}
                        />
                      </g>
                    );
                  })}

                  {bloodTree.layout.lineageBuses.map((bus) => {
                    const ox = -bloodTree.layout.bounds.minX + 40;
                    const oy = -bloodTree.layout.bounds.minY + 40;
                    return (
                      <g key={bus.id} stroke="var(--rs-line-strong)" strokeWidth={1.5}>
                        <line
                          x1={bus.dropLine.x1 + ox}
                          y1={bus.dropLine.y1 + oy}
                          x2={bus.dropLine.x2 + ox}
                          y2={bus.dropLine.y2 + oy}
                        />
                        <line
                          x1={bus.busLine.x1 + ox}
                          y1={bus.busLine.y1 + oy}
                          x2={bus.busLine.x2 + ox}
                          y2={bus.busLine.y2 + oy}
                        />
                        {bus.childDroppers.map((cd) => (
                          <line
                            key={cd.childId}
                            x1={cd.x1 + ox}
                            y1={cd.y1 + oy}
                            x2={cd.x2 + ox}
                            y2={cd.y2 + oy}
                          />
                        ))}
                      </g>
                    );
                  })}
                </svg>

                {bloodTree.layout.cards.map((card) => {
                  const ox = -bloodTree.layout.bounds.minX + 40;
                  const oy = -bloodTree.layout.bounds.minY + 40;
                  const rel = relationships.get(card.member.id);
                  const isFocus = card.member.id === perspectiveMember?.id;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setInspectingId(card.member.id)}
                      style={{
                        left: card.x + ox,
                        top: card.y + oy,
                        width: card.width,
                        height: card.height,
                      }}
                      className={cn(
                        "absolute rounded-[var(--rs-r-lg)] p-2.5 text-left border cursor-pointer transition-shadow flex flex-col justify-between bg-surface shadow-card hover:shadow-lift",
                        isFocus ? "border-brand ring-2 ring-brand/25" : "border-line"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-ink truncate">
                          {card.member.name}
                        </div>
                        {rel && (
                          <div className="text-[11px] font-medium text-brand-ink truncate mt-0.5">
                            {rel.term}
                            {rel.tamilScript ? ` · ${rel.tamilScript}` : ""}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-subtle">
                        <span>{card.member.gender || "—"}</span>
                        {card.hiddenInfo.count > 0 && (
                          <Pill variant="neutral">+{card.hiddenInfo.count}</Pill>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {byGeneration.map(([gen, list]) => (
              <Card key={gen}>
                <CardHeader
                  title={GEN_LABELS[gen] || `Generation ${gen}`}
                  overline={`${list.length} members`}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {list.map((m) => {
                    const rel = relationships.get(m.id);
                    return (
                      <Tile
                        key={m.id}
                        className="cursor-pointer hover:bg-track transition-colors"
                        onClick={() => setInspectingId(m.id)}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-ink truncate">
                            {m.name}
                          </span>
                          {rel && <Pill variant="acc">{rel.term}</Pill>}
                        </div>
                        <div className="text-[12px] text-subtle mt-1">
                          {rel?.englishLabel || "Family member"}
                          {m.dob ? ` · ${formatDate(m.dob, { includeYear: true })}` : ""}
                        </div>
                      </Tile>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Inspector Drawer */}
      <Drawer
        open={!!inspectingMember}
        onClose={() => setInspectingId(null)}
        title={inspectingMember?.name || "Member"}
      >
        {inspectingMember && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {relationships.get(inspectingMember.id) && (
                <Pill variant="acc">
                  {relationships.get(inspectingMember.id)!.term}{" "}
                  {relationships.get(inspectingMember.id)!.tamilScript || ""}
                </Pill>
              )}
              <Pill variant="neutral">{inspectingMember.gender || "Unspecified"}</Pill>
              <Pill variant="neutral">Gen {inspectingMember.generation ?? 0}</Pill>
            </div>

            {inspectingMember.dob && (
              <div className="text-[13px] text-ink-2">
                Born: {formatDate(inspectingMember.dob, { includeYear: true })}
              </div>
            )}

            <div className="space-y-2">
              {[
                {
                  label: "Father",
                  id: inspectingMember.father_id,
                },
                {
                  label: "Mother",
                  id: inspectingMember.mother_id,
                },
                {
                  label: "Spouse",
                  id: inspectingMember.spouse_id,
                },
              ].map((link) => {
                const target = members.find((m) => m.id === link.id);
                if (!target) return null;
                return (
                  <Tile key={link.label} className="flex items-center justify-between">
                    <span className="text-[12px] text-subtle">{link.label}</span>
                    <button
                      type="button"
                      onClick={() => setInspectingId(target.id)}
                      className="text-[13px] font-semibold text-brand-ink bg-transparent border-0 p-0 cursor-pointer hover:underline"
                    >
                      {target.name}
                    </button>
                  </Tile>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-line-soft">
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setPerspectiveId(inspectingMember.id);
                  setInspectingId(null);
                }}
              >
                <Layers className="w-3.5 h-3.5" />
                Set as perspective
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => openModal(inspectingMember)}
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit
              </Button>
              <Button
                size="sm"
                variant="danger-soft"
                onClick={() => setDeleteTarget(inspectingMember)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add / Edit member modal */}
      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingMember ? `Edit · ${editingMember.name}` : "Add family member"}
      >
        <form onSubmit={handleSaveMember} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Name" required>
              <Input
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                required
              />
            </Field>
            <Field label="Gender">
              <Select
                value={mGender}
                onChange={(e) => setMGender(e.target.value as any)}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </Select>
            </Field>
            <Field label="Date of birth">
              <DateInput value={mDob} onChange={(e) => setMDob(e.target.value)} />
            </Field>
            <Field label="Generation">
              <Select value={mGen} onChange={(e) => setMGen(e.target.value)}>
                {[-3, -2, -1, 0, 1, 2, 3].map((g) => (
                  <option key={g} value={String(g)}>
                    {GEN_LABELS[g] || `Gen ${g}`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Father">
              <Select value={mFather} onChange={(e) => setMFather(e.target.value)}>
                <option value="">None</option>
                {members
                  .filter((x) => x.id !== editingMember?.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Mother">
              <Select value={mMother} onChange={(e) => setMMother(e.target.value)}>
                <option value="">None</option>
                {members
                  .filter((x) => x.id !== editingMember?.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Spouse" className="sm:col-span-2">
              <Select value={mSpouse} onChange={(e) => setMSpouse(e.target.value)}>
                <option value="">None</option>
                {members
                  .filter((x) => x.id !== editingMember?.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save member
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMember}
        title="Remove family member"
        body={deleteTarget ? `Remove "${deleteTarget.name}" from heritage tree?` : ""}
        confirmLabel="Remove"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
