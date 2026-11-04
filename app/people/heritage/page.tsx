"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { PEOPLE_TABS } from "@/lib/navigation";
import { heritageService, peopleService } from "@/lib/services/people";
import { FamilyMember, Person } from "@/lib/types/people";
import { toast } from "sonner";
import {
  GitFork,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  X,
  User,
  Heart,
  Layers,
  ArrowDown,
  RotateCcw,
  Check,
  Users,
  Eye,
  Link as LinkIcon,
  Sparkles,
  ChevronRight,
  BookOpen,
  Info,
  Network,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Target
} from "lucide-react";
import Link from "next/link";
import { parseISO, isValid, differenceInYears } from "date-fns";
import {
  calculateAllRelationships,
  groupRelativesByCategory,
  ResolvedRelationship
} from "@/lib/services/relationshipEngine";
import {
  getBloodTree,
  computeTreeLayout,
  HiddenInfo
} from "@/lib/services/bloodTree";

const GENERATION_LABELS: Record<number, string> = {
  [-3]: "Great-Grandparents",
  [-2]: "Grandparents",
  [-1]: "Parents",
  [0]: "Me, Siblings & Spouses",
  [1]: "Children",
  [2]: "Grandchildren",
  [3]: "Great-Grandchildren"
};

function formatDob(dobStr?: string): { formatted: string; age?: number } {
  if (!dobStr) return { formatted: "DOB Unknown" };
  const d = parseISO(dobStr);
  if (!isValid(d)) return { formatted: dobStr };

  const formatted = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const age = differenceInYears(new Date(), d);
  return { formatted, age };
}

type RelativeRole = "parent" | "spouse" | "sibling" | "child" | "self" | null;

interface FlowTreeNode {
  primary: FamilyMember;
  spouse?: FamilyMember | null;
  children: FlowTreeNode[];
}

export default function HeritagePage() {
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [peopleList, setPeopleList] = useState<Person[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Tree rendering mode: "flow" (connected tree diagram) or "generation" (generational tier rows)
  const [treeViewMode, setTreeViewMode] = useState<"flow" | "generation">("flow");

  // Selected member for perspective / viewing relationships among others
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  // Member whose full information card is open (null = closed)
  const [inspectingMemberId, setInspectingMemberId] = useState<string | null>(null);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Relative creation context
  const [relativeTarget, setRelativeTarget] = useState<{
    member: FamilyMember;
    relation: "father" | "mother" | "spouse" | "child" | "sibling";
  } | null>(null);

  const [formData, setFormData] = useState<{
    name: string;
    dob: string;
    generation: number;
    gender: "male" | "female" | "other";
    is_me?: boolean;
    father_id?: string | null;
    mother_id?: string | null;
    spouse_id?: string | null;
    person_id?: string | null;
  }>({
    name: "",
    dob: "",
    generation: 0,
    gender: "male",
    is_me: false,
    father_id: null,
    mother_id: null,
    spouse_id: null,
    person_id: null
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [fMembers, pList] = await Promise.all([
        heritageService.getFamilyMembers(),
        peopleService.getPeople()
      ]);
      setMembers(fMembers);
      setPeopleList(pList);

      // Default select self ("Me") if available, or auto-assign to Ashok/root member
      let selfMember = fMembers.find((m) => m.relation_type === "self");
      if (!selfMember && fMembers.length > 0) {
        const candidate =
          fMembers.find(
            (m) =>
              m.name.toLowerCase().trim() === "ashok" ||
              m.name.toLowerCase().trim() === "me"
          ) ||
          fMembers.find((m) => m.generation === 0) ||
          fMembers[0];

        if (candidate) {
          candidate.relation_type = "self";
          selfMember = candidate;
          heritageService.saveFamilyMember({ id: candidate.id, relation_type: "self" });
        }
      }

      if (selfMember && !selectedMemberId) {
        setSelectedMemberId(selfMember.id);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load heritage data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedMember = useMemo(() => {
    return members.find((m) => m.id === selectedMemberId) || null;
  }, [members, selectedMemberId]);

  // Dynamic Tamil family relationships calculated for every person relative to selectedMember
  const dynamicRelationships = useMemo<Map<string, ResolvedRelationship>>(() => {
    if (!selectedMember) return new Map();
    return calculateAllRelationships(selectedMember, members);
  }, [selectedMember, members]);

  // Inspecting member for the Information Card drawer
  const inspectingMember = useMemo(() => {
    return members.find((m) => m.id === inspectingMemberId) || null;
  }, [members, inspectingMemberId]);

  // Direct family connections for inspecting member's information card
  const inspectingConnections = useMemo(() => {
    if (!inspectingMember) return null;

    const father = members.find((m) => m.id === inspectingMember.father_id);
    const mother = members.find((m) => m.id === inspectingMember.mother_id);
    const spouse = members.find((m) => m.id === inspectingMember.spouse_id || m.spouse_id === inspectingMember.id);

    const children = members.filter(
      (m) => m.father_id === inspectingMember.id || m.mother_id === inspectingMember.id
    );

    const siblings = members.filter((m) => {
      if (m.id === inspectingMember.id) return false;
      const sharesFather = inspectingMember.father_id && m.father_id === inspectingMember.father_id;
      const sharesMother = inspectingMember.mother_id && m.mother_id === inspectingMember.mother_id;
      const explicitSibling =
        (inspectingMember.sibling_ids && inspectingMember.sibling_ids.includes(m.id)) ||
        (m.sibling_ids && m.sibling_ids.includes(inspectingMember.id));
      return sharesFather || sharesMother || explicitSibling;
    });

    return { father, mother, spouse, children, siblings };
  }, [inspectingMember, members]);

  // Dynamic Tamil family relationships for inspecting member's perspective in their info card
  const inspectingRelationships = useMemo<Map<string, ResolvedRelationship>>(() => {
    if (!inspectingMember) return new Map();
    return calculateAllRelationships(inspectingMember, members);
  }, [inspectingMember, members]);

  const inspectingGroupedRelatives = useMemo(() => {
    if (!inspectingMember) return null;
    return groupRelativesByCategory(inspectingMember, members, inspectingRelationships);
  }, [inspectingMember, members, inspectingRelationships]);

  // Group members by generation for rendering
  const groupedGenerations = useMemo(() => {
    const map = new Map<number, FamilyMember[]>();
    members.forEach((m) => {
      const gen = m.generation ?? 0;
      const list = map.get(gen) || [];
      list.push(m);
      map.set(gen, list);
    });

    const sortedKeys = Array.from(map.keys()).sort((a, b) => a - b);
    return sortedKeys.map((genKey) => ({
      gen: genKey,
      label: GENERATION_LABELS[genKey] || (genKey < 0 ? `Ancestors (${genKey})` : `Descendants (+${genKey})`),
      members: map.get(genKey) || []
    }));
  }, [members]);

  // 1. Compute Blood Tree visibility based on selectedMemberId (F's blood tree)
  const bloodTreeResult = useMemo(() => {
    if (members.length === 0) {
      return {
        bloodMemberIds: new Set<string>(),
        visibleMemberIds: new Set<string>(),
        visibleMembers: [],
        hiddenInfoMap: new Map<string, HiddenInfo>()
      };
    }
    const focusId = selectedMemberId || members.find((m) => m.relation_type === "self")?.id || members[0].id;
    return getBloodTree(focusId, members);
  }, [selectedMemberId, members]);

  // 2. Compute deterministic tidy layout for visible members
  const treeLayout = useMemo(() => {
    return computeTreeLayout(
      bloodTreeResult.visibleMembers,
      bloodTreeResult.hiddenInfoMap,
      bloodTreeResult.bloodMemberIds
    );
  }, [bloodTreeResult]);

  // Canvas Pan & Zoom state
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const autoCenterOnMember = (memberId: string) => {
    if (!containerRef.current) return;
    const card = treeLayout.cards.find((c) => c.id === memberId);
    if (!card) return;

    const container = containerRef.current;
    const cWidth = container.clientWidth || 800;
    const cHeight = container.clientHeight || 580;

    const b = treeLayout.bounds;
    const fitZoom = Math.min(
      1.0,
      Math.max(0.6, Math.min((cWidth - 60) / (b.width || 800), (cHeight - 60) / (b.height || 500)))
    );

    const cardCenterX = card.x + card.width / 2;
    const cardCenterY = card.y + card.height / 2;

    setZoom(fitZoom);
    setPan({
      x: Math.round(cWidth / 2 - cardCenterX * fitZoom),
      y: Math.round(cHeight / 2 - cardCenterY * fitZoom)
    });
  };

  const handleFitAll = () => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const cWidth = container.clientWidth || 800;
    const cHeight = container.clientHeight || 580;

    const b = treeLayout.bounds;
    const fitZoom = Math.min(
      1.0,
      Math.max(0.45, Math.min((cWidth - 60) / (b.width || 800), (cHeight - 60) / (b.height || 500)))
    );

    const midX = (b.minX + b.maxX) / 2;
    const midY = (b.minY + b.maxY) / 2;

    setZoom(fitZoom);
    setPan({
      x: Math.round(cWidth / 2 - midX * fitZoom),
      y: Math.round(cHeight / 2 - midY * fitZoom)
    });
  };

  // Auto-center whenever selectedMemberId or layout changes
  useEffect(() => {
    if (selectedMemberId && treeLayout.cards.length > 0) {
      autoCenterOnMember(selectedMemberId);
    }
  }, [selectedMemberId, treeLayout.cards.length]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("input") || target.closest("select")) {
      return;
    }
    setIsPanning(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning) return;
    setPan({
      x: Math.round(e.clientX - dragStart.x),
      y: Math.round(e.clientY - dragStart.y)
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => Math.min(1.8, Math.max(0.45, Number((prev * zoomFactor).toFixed(2)))));
  };

  // Helper to get person's immediate parents names
  const getParentNames = (member: FamilyMember) => {
    const f = members.find((m) => m.id === member.father_id);
    const m = members.find((m) => m.id === member.mother_id);
    if (f && m) return `${f.name} & ${m.name}`;
    if (f) return f.name;
    if (m) return m.name;
    return null;
  };

  // Helper to get person's spouse name
  const getSpouseName = (member: FamilyMember) => {
    const s = members.find((m) => m.id === member.spouse_id || m.spouse_id === member.id);
    return s ? s.name : null;
  };

  // Helper to count children
  const getChildrenCount = (member: FamilyMember) => {
    return members.filter((m) => m.father_id === member.id || m.mother_id === member.id).length;
  };

  // Helper to count siblings
  const getSiblingsCount = (member: FamilyMember) => {
    return members.filter((m) => {
      if (m.id === member.id) return false;
      const sharesFather = member.father_id && m.father_id === member.father_id;
      const sharesMother = member.mother_id && m.mother_id === member.mother_id;
      const explicit =
        (member.sibling_ids && member.sibling_ids.includes(m.id)) ||
        (m.sibling_ids && m.sibling_ids.includes(member.id));
      return sharesFather || sharesMother || explicit;
    }).length;
  };

  // Open modal to add a relative to target
  const openAddRelativeModal = (
    target: FamilyMember,
    relation: "father" | "mother" | "spouse" | "child" | "sibling"
  ) => {
    let targetGen = target.generation ?? 0;
    let gender: "male" | "female" | "other" = "other";
    let father_id: string | null = null;
    let mother_id: string | null = null;
    let spouse_id: string | null = null;

    if (relation === "father") {
      targetGen = (target.generation ?? 0) - 1;
      gender = "male";
      // If target already has a mother, link mother as spouse
      if (target.mother_id) spouse_id = target.mother_id;
    } else if (relation === "mother") {
      targetGen = (target.generation ?? 0) - 1;
      gender = "female";
      // If target already has a father, link father as spouse
      if (target.father_id) spouse_id = target.father_id;
    } else if (relation === "spouse") {
      targetGen = target.generation ?? 0;
      gender = target.gender === "male" ? "female" : "male";
      spouse_id = target.id;
    } else if (relation === "child") {
      targetGen = (target.generation ?? 0) + 1;
      gender = "male";
      if (target.gender === "male") father_id = target.id;
      else if (target.gender === "female") mother_id = target.id;

      const sp = members.find((m) => m.id === target.spouse_id || m.spouse_id === target.id);
      if (sp) {
        if (target.gender === "male") mother_id = sp.id;
        else father_id = sp.id;
      }
    } else if (relation === "sibling") {
      targetGen = target.generation ?? 0;
      father_id = target.father_id || null;
      mother_id = target.mother_id || null;
    }

    setRelativeTarget({ member: target, relation });
    setModalMode("add");
    setEditingId(null);
    setFormData({
      name: "",
      dob: "",
      generation: targetGen,
      gender,
      is_me: false,
      father_id,
      mother_id,
      spouse_id,
      person_id: null
    });
    setIsModalOpen(true);
  };

  const openEditModal = (member: FamilyMember) => {
    setModalMode("edit");
    setEditingId(member.id);
    setRelativeTarget(null);
    setFormData({
      name: member.name,
      dob: member.dob || "",
      generation: member.generation ?? 0,
      gender: member.gender || "other",
      is_me: member.relation_type === "self",
      father_id: member.father_id || null,
      mother_id: member.mother_id || null,
      spouse_id: member.spouse_id || null,
      person_id: member.person_id || null
    });
    setIsModalOpen(true);
  };

  const openAddDirectModal = () => {
    setModalMode("add");
    setEditingId(null);
    setRelativeTarget(null);
    const hasSelf = members.some((m) => m.relation_type === "self");
    setFormData({
      name: "",
      dob: "",
      generation: 0,
      gender: "male",
      is_me: !hasSelf,
      father_id: null,
      mother_id: null,
      spouse_id: null,
      person_id: null
    });
    setIsModalOpen(true);
  };

  const handlePickFromDirectory = (personId: string) => {
    const person = peopleList.find((p) => p.id === personId);
    if (person) {
      setFormData((prev) => ({
        ...prev,
        name: person.name,
        dob: person.dob || prev.dob,
        person_id: person.id
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const isMe = !!formData.is_me;
      const targetId = modalMode === "edit" && editingId ? editingId : crypto.randomUUID();
      const existing = members.find((m) => m.id === targetId);

      const resolvedRelationType = isMe
        ? "self"
        : (relativeTarget
            ? (relativeTarget.relation as any)
            : (existing?.relation_type === "self" ? "other" : existing?.relation_type || "other"));

      const newMember: FamilyMember = {
        id: targetId,
        created_at: existing?.created_at || new Date().toISOString(),
        name: formData.name.trim(),
        dob: formData.dob || "",
        generation: Number(formData.generation),
        gender: formData.gender,
        relation_type: resolvedRelationType,
        father_id: formData.father_id || null,
        mother_id: formData.mother_id || null,
        spouse_id: formData.spouse_id || null,
        sibling_ids: existing?.sibling_ids || [],
        person_id: formData.person_id || null
      };

      const batchToSave: Partial<FamilyMember>[] = [newMember];

      // If tagged as Me, ensure any other member marked as self is reset to other
      if (isMe) {
        members.forEach((m) => {
          if (m.id !== targetId && m.relation_type === "self") {
            batchToSave.push({ ...m, relation_type: "other" });
          }
        });
      }

      // If editing, unlink old spouse if spouse changed or removed
      if (modalMode === "edit" && existing) {
        if (existing.spouse_id && existing.spouse_id !== formData.spouse_id) {
          const oldSpouse = members.find((m) => m.id === existing.spouse_id);
          if (oldSpouse) {
            batchToSave.push({ ...oldSpouse, spouse_id: null });
          }
        }
        members.forEach((m) => {
          if (m.spouse_id === targetId && m.id !== formData.spouse_id) {
            batchToSave.push({ ...m, spouse_id: null });
          }
        });
      }

      // Bi-directional linking when relativeTarget was active
      if (modalMode === "add" && relativeTarget) {
        const target = members.find((m) => m.id === relativeTarget.member.id) || relativeTarget.member;

        if (relativeTarget.relation === "father") {
          // 1. Update target person's father_id
          batchToSave.push({ ...target, father_id: targetId });

          // 2. Also update all target's siblings so they share this father
          members.forEach((m) => {
            const isSibling =
              m.id !== target.id &&
              ((target.mother_id && m.mother_id === target.mother_id) ||
                (target.sibling_ids && target.sibling_ids.includes(m.id)));
            if (isSibling) {
              batchToSave.push({ ...m, father_id: targetId });
            }
          });

          // 3. If target has a mother, link mother & father as spouses
          if (target.mother_id) {
            const mother = members.find((m) => m.id === target.mother_id);
            if (mother) {
              batchToSave.push({ ...mother, spouse_id: targetId });
            }
            newMember.spouse_id = target.mother_id;
          }
        } else if (relativeTarget.relation === "mother") {
          // 1. Update target person's mother_id
          batchToSave.push({ ...target, mother_id: targetId });

          // 2. Also update all target's siblings so they share this mother
          members.forEach((m) => {
            const isSibling =
              m.id !== target.id &&
              ((target.father_id && m.father_id === target.father_id) ||
                (target.sibling_ids && target.sibling_ids.includes(m.id)));
            if (isSibling) {
              batchToSave.push({ ...m, mother_id: targetId });
            }
          });

          // 3. If target has a father, link father & mother as spouses
          if (target.father_id) {
            const father = members.find((m) => m.id === target.father_id);
            if (father) {
              batchToSave.push({ ...father, spouse_id: targetId });
            }
            newMember.spouse_id = target.father_id;
          }
        } else if (relativeTarget.relation === "spouse") {
          // Mutual spouse link
          batchToSave.push({ ...target, spouse_id: targetId });
          newMember.spouse_id = target.id;
        } else if (relativeTarget.relation === "child") {
          // Already pre-filled father_id/mother_id on newMember
        } else if (relativeTarget.relation === "sibling") {
          // Mutual sibling link
          const existingSiblings = target.sibling_ids || [];
          batchToSave.push({
            ...target,
            sibling_ids: Array.from(new Set([...existingSiblings, targetId]))
          });
          newMember.sibling_ids = Array.from(new Set([...existingSiblings, target.id]));

          // Also update all existing siblings to include this new sibling
          existingSiblings.forEach((sId) => {
            const sib = members.find((m) => m.id === sId);
            if (sib) {
              batchToSave.push({
                ...sib,
                sibling_ids: Array.from(new Set([...(sib.sibling_ids || []), targetId]))
              });
            }
          });
        }
      }

      // If user manually selected a spouse in form:
      if (formData.spouse_id) {
        const chosenSpouse = members.find((m) => m.id === formData.spouse_id);
        if (chosenSpouse) {
          batchToSave.push({ ...chosenSpouse, spouse_id: targetId });
        }
      }

      const success = await heritageService.saveMultipleMembers(batchToSave);

      if (success) {
        toast.success(modalMode === "edit" ? "Family member updated!" : "Family member added & connected!");
        setIsModalOpen(false);
        setSelectedMemberId(targetId);
        await loadData();
      } else {
        toast.error("Failed to save changes");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (member: FamilyMember) => {
    if (confirm(`Remove ${member.name} from your family tree?`)) {
      const success = await heritageService.deleteFamilyMember(member.id);
      if (success) {
        toast.success("Removed from tree");
        if (selectedMemberId === member.id) setSelectedMemberId(null);
        if (inspectingMemberId === member.id) setInspectingMemberId(null);
        loadData();
      } else {
        toast.error("Failed to delete member");
      }
    }
  };

  const handleReset = async () => {
    if (confirm("Reset family tree to default template?")) {
      await heritageService.resetToDefault();
      toast.success("Reset to default tree");
      loadData();
    }
  };

  // Reusable Member Card component (Strictly Name, DOB, Age, Dynamic Relationship, and Hidden Lineage indicator)
  const renderMemberCard = (member: FamilyMember, hiddenInfo?: HiddenInfo) => {
    const dobInfo = formatDob(member.dob);
    const isSelected = selectedMemberId === member.id;
    const isMe = member.relation_type === "self";
    const rel = dynamicRelationships.get(member.id);

    // Determine visual highlight style based on relation to selected member
    let borderStyle = "border-border/60 hover:border-border";
    let badge = null;
    let opacityStyle = "";

    if (isSelected) {
      borderStyle = "border-amber-500 ring-2 ring-amber-500/40 shadow-md bg-amber-500/5";
      badge = (
        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-black uppercase tracking-wider flex items-center gap-1 shadow-xs">
          ★ {isMe ? "ME" : "SELECTED"}
        </span>
      );
    } else if (rel) {
      if (rel.category === "immediate") {
        if (rel.side === "father_side" || rel.side === "mother_side" || rel.term === "Appa" || rel.term === "Amma") {
          borderStyle = "border-blue-500 ring-2 ring-blue-500/25 shadow-sm bg-blue-500/5";
        } else if (rel.term === "Kanavar" || rel.term === "Manaivi") {
          borderStyle = "border-rose-500 ring-2 ring-rose-500/25 shadow-sm bg-rose-500/5";
        } else if (rel.term === "Annan" || rel.term === "Thambi" || rel.term === "Akka" || rel.term === "Thangai") {
          borderStyle = "border-purple-500 ring-2 ring-purple-500/25 shadow-sm bg-purple-500/5";
        } else {
          borderStyle = "border-emerald-500 ring-2 ring-emerald-500/25 shadow-sm bg-emerald-500/5";
        }
      } else if (rel.category === "grandparent") {
        borderStyle = "border-teal-500 ring-2 ring-teal-500/25 shadow-sm bg-teal-500/5";
      } else if (rel.category === "maternal") {
        borderStyle = "border-indigo-500 ring-2 ring-indigo-500/25 shadow-sm bg-indigo-500/5";
      } else if (rel.category === "paternal") {
        borderStyle = "border-orange-500 ring-2 ring-orange-500/25 shadow-sm bg-orange-500/5";
      } else if (rel.category === "in_law" || rel.category === "sibling_family") {
        borderStyle = "border-pink-500 ring-2 ring-pink-500/25 shadow-sm bg-pink-500/5";
      } else if (rel.category === "grandchild") {
        borderStyle = "border-emerald-600 ring-2 ring-emerald-600/25 shadow-sm bg-emerald-600/5";
      } else {
        borderStyle = "border-slate-500 ring-1 ring-slate-500/25 bg-slate-500/5";
      }

      badge = (
        <div className="flex items-center gap-1 min-w-0">
          {isMe && (
            <span className="text-[8px] font-black px-1.5 py-0.5 rounded-sm bg-amber-500 text-black uppercase tracking-wider shrink-0 shadow-xs">
              ME
            </span>
          )}
          <span
            className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs truncate ${
              isMe ? "max-w-[65px]" : "max-w-[95px]"
            } ${rel.badgeColor}`}
            title={isMe ? `Me (${rel.term})` : rel.term}
          >
            {rel.term}
          </span>
        </div>
      );
    } else if (isMe) {
      borderStyle = "border-amber-500/60 ring-1 ring-amber-500/30 bg-amber-500/5";
      badge = (
        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-black uppercase tracking-wider shadow-xs">
          ME
        </span>
      );
    } else if (selectedMemberId) {
      opacityStyle = "opacity-70 hover:opacity-100";
    }

    const hasHidden = hiddenInfo && hiddenInfo.count > 0;

    return (
      <div
        key={member.id}
        onClick={() => setSelectedMemberId(member.id)}
        className={`w-[160px] min-w-[160px] max-w-[160px] h-[92px] rounded-2xl p-2 border transition-all cursor-pointer relative select-none flex flex-col justify-between bg-card ${borderStyle} ${opacityStyle}`}
      >
        <div className="space-y-1">
          {/* Card Top: Relationship badge on left, Action icon buttons on right */}
          <div className="flex items-center justify-between gap-1 min-h-[20px]">
            <div className="flex items-center gap-1 min-w-0">
              {badge ? (
                badge
              ) : (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground truncate">
                  {member.gender || "Member"}
                </span>
              )}
            </div>

            {/* Action Icons: 1) View Relationships icon button / re-center, 2) Small Info button */}
            <div className="flex items-center gap-0.5 shrink-0">
              {/* Tap to view relationships icon button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedMemberId(member.id);
                }}
                title={isSelected ? `Viewing relationships from ${member.name}` : `View relationships relative to ${member.name}`}
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition active:scale-95 ${
                  isSelected
                    ? "bg-amber-500 text-black shadow-xs font-bold"
                    : "text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10"
                }`}
              >
                <Network size={11} className={isSelected ? "text-black stroke-[2.5]" : "stroke-2"} />
              </button>

              {/* Dedicated Small Info Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInspectingMemberId(member.id);
                }}
                title={`View ${member.name}'s information`}
                className="w-5 h-5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 flex items-center justify-center shrink-0 transition active:scale-95"
              >
                <Info size={11} />
              </button>
            </div>
          </div>

          {/* Name */}
          <div
            className="text-xs font-black text-foreground tracking-tight leading-tight line-clamp-1"
            title={member.name}
          >
            {member.name}
          </div>

          {/* Date of Birth & Age side-by-side on a single row */}
          <div className="flex items-center gap-1 text-[10px] text-muted-foreground min-w-0">
            <Calendar size={10} className="text-primary/70 shrink-0" />
            <span className="font-mono text-[10px] font-semibold text-foreground/85 truncate">
              {dobInfo.formatted}
            </span>
            {dobInfo.age !== undefined && (
              <span className="text-[10px] font-bold text-muted-foreground/80 shrink-0">
                ({dobInfo.age} yrs)
              </span>
            )}
          </div>

          {/* Hidden Lineage Badge */}
          {hasHidden && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedMemberId(member.id);
              }}
              title={`${hiddenInfo.count} hidden relatives reachable from ${member.name}. Click to center lineage here.`}
              className="mt-0.5 px-1 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[9px] font-extrabold flex items-center justify-center gap-0.5 transition w-full truncate"
            >
              <span>+ Lineage hidden ({hiddenInfo.count})</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <PageWrapper
      title="Heritage & Family Tree"
      sectionTabs={PEOPLE_TABS}
      headerActions={
        <div className="flex items-center gap-2">
          <Link
            href="/people/relationships"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground text-xs font-bold rounded-xl transition"
          >
            <BookOpen size={14} />
            <span className="hidden sm:inline">Kinship Master</span>
          </Link>
          <button
            onClick={openAddDirectModal}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95 transition active:scale-95"
          >
            <Plus size={15} />
            <span>Add Member</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5 px-4 py-3 max-w-5xl mx-auto pb-48">
        {/* Banner with View Switcher and Relationship Visual Legend */}
        <div className="bg-card border border-border/50 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <GitFork size={17} />
                </div>
                <h3 className="text-base font-black text-foreground">Family Tree Lineage</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Showing connected family members and relationships. Tap any person to view relationships across the entire tree.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* View Mode Switcher */}
              <div className="flex items-center gap-1 p-1 bg-muted/60 border border-border/50 rounded-2xl">
                <button
                  onClick={() => setTreeViewMode("flow")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    treeViewMode === "flow"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <GitFork size={13} className="rotate-180" />
                  <span>Flow Tree</span>
                </button>
                <button
                  onClick={() => setTreeViewMode("generation")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    treeViewMode === "generation"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Layers size={13} />
                  <span>Generations</span>
                </button>
              </div>

              <button
                onClick={handleReset}
                title="Reset to default template"
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition shrink-0"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          {/* Color-coded Relationship Legend */}
          <div className="pt-2 border-t border-border/40 flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="text-muted-foreground uppercase text-[10px] tracking-wider mr-1">
              Tamil Kinship Highlight:
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Selected Person
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30">
              <span className="w-2 h-2 rounded-full bg-teal-500" /> Thatha / Paati
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/30">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> Appa / Amma
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Kanavar / Manaivi
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
              <span className="w-2 h-2 rounded-full bg-purple-500" /> Annan / Thambi / Akka / Thangai
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
              <span className="w-2 h-2 rounded-full bg-indigo-500" /> Periyamma / Chithi / Periyappa / Chithappa / Athai / Mama
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Magan / Magal
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-pink-500/15 text-pink-700 dark:text-pink-300 border border-pink-500/30">
              <span className="w-2 h-2 rounded-full bg-pink-500" /> Machan / Maapillai
            </span>
          </div>
        </div>

        {/* Tree Rendering (Flow Tree by default or Generations Grid) */}
        {isLoading ? (
          <div className="py-20 text-center text-xs font-medium text-muted-foreground animate-pulse">
            Connecting lineage...
          </div>
        ) : members.length === 0 ? (
          <div className="bg-card border border-border/40 rounded-3xl p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <GitFork size={28} />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-black text-foreground">Your Family Tree is Empty</h4>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Add your first family member to begin building your heritage.
              </p>
            </div>
            <button
              onClick={openAddDirectModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95"
            >
              <Plus size={15} /> Add First Family Member
            </button>
          </div>
        ) : treeViewMode === "flow" ? (
          /* Connected Flow Diagram Tree with Deterministic Layout, SVG Overlay & Pan/Zoom */
          <div className="space-y-3">
            {/* Header Legend with Line connections and Hidden Lineage indicator */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 py-2 px-3.5 bg-muted/30 rounded-2xl border border-border/40 text-xs">
              <div className="flex items-center gap-2">
                <GitFork size={14} className="text-primary rotate-180 shrink-0" />
                <span className="font-extrabold text-foreground">Lineage Flow Diagram</span>
                {selectedMember && (
                  <span className="text-[11px] font-medium text-muted-foreground ml-1 hidden md:inline">
                    • Focusing on {selectedMember.name}&apos;s bloodline ({bloodTreeResult.visibleMembers.length} visible)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3.5 text-[11px] font-bold">
                <span className="text-muted-foreground uppercase text-[10px] tracking-wider">Line Connections:</span>
                <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                  <span className="w-4 h-[2px] rounded-full bg-rose-500" />
                  <span>💍 Partner Line</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                  <span className="w-4 h-[2px] rounded-full bg-indigo-500" />
                  <span>Kids Lineage</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <span className="w-4 h-[2px] rounded-full border-t-2 border-dashed border-amber-500" />
                  <span>Hidden Lineage</span>
                </span>
              </div>
            </div>

            {/* Pan & Zoom Canvas Container */}
            <div
              ref={containerRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onWheel={handleWheel}
              className={`w-full h-[600px] bg-muted/10 border border-border/50 rounded-3xl relative overflow-hidden select-none ${
                isPanning ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {/* Floating Canvas Controls (Zoom In, Zoom Out, Center, Fit) */}
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1 p-1 bg-card/90 backdrop-blur-md border border-border/60 rounded-2xl shadow-sm">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                  title="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                  title="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <div className="w-px h-4 bg-border/60 mx-0.5" />
                <button
                  type="button"
                  onClick={() => {
                    if (selectedMemberId) autoCenterOnMember(selectedMemberId);
                  }}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                  title="Center on Selected Person"
                >
                  <Target size={14} />
                </button>
                <button
                  type="button"
                  onClick={handleFitAll}
                  className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                  title="Fit to Screen"
                >
                  <Maximize2 size={14} />
                </button>
                <span className="text-[10px] font-mono font-bold text-muted-foreground px-1.5">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              {/* Transformable Canvas Viewport */}
              <div
                style={{
                  width: `${treeLayout.bounds.width}px`,
                  height: `${treeLayout.bounds.height}px`,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: "0 0",
                  transition: isPanning ? "none" : "transform 250ms cubic-bezier(0.2, 0, 0, 1)"
                }}
                className="relative"
              >
                {/* SVG Connections Overlay */}
                <svg
                  width={treeLayout.bounds.width}
                  height={treeLayout.bounds.height}
                  className="absolute inset-0 pointer-events-none"
                  style={{ overflow: "visible" }}
                >
                  {/* 1. Partner Lines */}
                  {treeLayout.partnerLines.map((line) => (
                    <g key={line.id}>
                      <line
                        x1={line.x1}
                        y1={line.y1}
                        x2={line.x2}
                        y2={line.y2}
                        stroke="#f43f5e"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      {/* Midpoint Ring Badge */}
                      <circle
                        cx={line.ringX}
                        cy={line.ringY}
                        r="11"
                        className="fill-card stroke-rose-500"
                        strokeWidth="1.5"
                      />
                      <text
                        x={line.ringX}
                        y={line.ringY + 3.5}
                        textAnchor="middle"
                        fontSize="10"
                        className="select-none pointer-events-none"
                      >
                        💍
                      </text>
                    </g>
                  ))}

                  {/* 2. Kids Lineage Bus Lines */}
                  {treeLayout.lineageBuses.map((bus) => (
                    <g key={bus.id}>
                      {/* Vertical dropper from parent ring/bottom to bus line */}
                      <line
                        x1={bus.dropLine.x1}
                        y1={bus.dropLine.y1}
                        x2={bus.dropLine.x2}
                        y2={bus.dropLine.y2}
                        stroke="#6366f1"
                        strokeWidth="2"
                      />
                      {/* Horizontal bus distributor line */}
                      <line
                        x1={bus.busLine.x1}
                        y1={bus.busLine.y1}
                        x2={bus.busLine.x2}
                        y2={bus.busLine.y2}
                        stroke="#6366f1"
                        strokeWidth="2"
                      />
                      {/* Dropper to each child card's top center */}
                      {bus.childDroppers.map((dropper) => (
                        <line
                          key={`${bus.id}-${dropper.childId}`}
                          x1={dropper.x1}
                          y1={dropper.y1}
                          x2={dropper.x2}
                          y2={dropper.y2}
                          stroke="#6366f1"
                          strokeWidth="2"
                        />
                      ))}
                    </g>
                  ))}

                  {/* 3. Hidden Lineage Dashed Stub Lines */}
                  {treeLayout.hiddenStubs.map((stub) => (
                    <g key={stub.id}>
                      <line
                        x1={stub.x1}
                        y1={stub.y1}
                        x2={stub.x2}
                        y2={stub.y2}
                        stroke="#f59e0b"
                        strokeWidth="2"
                        strokeDasharray="3 3"
                      />
                      <circle cx={stub.x2} cy={stub.y2} r="3" fill="#f59e0b" />
                    </g>
                  ))}
                </svg>

                {/* Absolutely Positioned Cards */}
                {treeLayout.cards.map((layoutCard) => (
                  <div
                    key={layoutCard.id}
                    style={{
                      position: "absolute",
                      left: `${layoutCard.x}px`,
                      top: `${layoutCard.y}px`,
                      width: `${layoutCard.width}px`,
                      height: `${layoutCard.height}px`
                    }}
                  >
                    {renderMemberCard(layoutCard.member, layoutCard.hiddenInfo)}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Generations Grid */
          <div className="space-y-8 relative">
            {groupedGenerations.map(({ gen, label, members: genMembers }, genIdx) => {
              return (
                <div key={gen} className="space-y-3 relative">
                  {/* Generation Header Pill */}
                  <div className="flex items-center justify-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border shadow-xs bg-card text-muted-foreground border-border/60">
                      <Layers size={12} />
                      <span>{label}</span>
                      <span className="text-[10px] opacity-75 font-normal">({genMembers.length})</span>
                    </div>
                  </div>

                  {/* Generation Member Cards */}
                  <div className="flex flex-wrap items-stretch justify-center gap-3.5 max-w-4xl mx-auto">
                    {genMembers.map((member) =>
                      renderMemberCard(member, bloodTreeResult.hiddenInfoMap.get(member.id))
                    )}
                  </div>

                  {/* Generational Connector Line down to next generation */}
                  {genIdx < groupedGenerations.length - 1 && (
                    <div className="flex justify-center py-1">
                      <div className="w-px h-6 bg-border/80 flex items-center justify-center">
                        <ArrowDown size={12} className="text-muted-foreground/50" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Information Card Drawer for Inspecting Member */}
        {inspectingMember && inspectingConnections && (
          <>
            {/* Backdrop for closing information card */}
            <div
              onClick={() => setInspectingMemberId(null)}
              className="fixed inset-0 z-35 bg-black/30 backdrop-blur-xs animate-in fade-in duration-150"
            />

            <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-2xl max-h-[85vh] overflow-y-auto z-40 bg-card/95 backdrop-blur-md border-2 border-primary/40 shadow-2xl rounded-3xl p-4 animate-in slide-in-from-bottom-5 duration-200 space-y-3">
              {/* Header: Name, DOB, Edit, Delete, and Close */}
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center justify-center font-black text-sm">
                    {inspectingMember.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                      <span>{inspectingMember.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.2 rounded-md bg-muted text-muted-foreground">
                        {inspectingMember.gender || "Member"}
                      </span>
                    </h4>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      DOB: {formatDob(inspectingMember.dob).formatted}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(inspectingMember)}
                    className="px-2.5 py-1 text-xs font-bold rounded-xl bg-muted hover:bg-muted/80 text-foreground transition flex items-center gap-1"
                  >
                    <Edit2 size={12} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(inspectingMember)}
                    className="p-1.5 rounded-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition"
                    title="Delete"
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    onClick={() => setInspectingMemberId(null)}
                    className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted"
                    title="Close"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Direct Relationship Breakdown Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {/* Parents */}
                <div className="bg-muted/30 border border-blue-500/20 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1">
                    <span>👨‍👩‍👦 Appa &amp; Amma</span>
                  </div>
                  <div className="space-y-1">
                    {inspectingConnections.father ? (
                      <button
                        onClick={() => {
                          setSelectedMemberId(inspectingConnections.father!.id);
                          setInspectingMemberId(inspectingConnections.father!.id);
                        }}
                        className="w-full text-left font-bold text-foreground hover:text-primary truncate block text-xs"
                      >
                        Appa: {inspectingConnections.father.name}
                      </button>
                    ) : (
                      <button
                        onClick={() => openAddRelativeModal(inspectingMember, "father")}
                        className="text-[11px] font-semibold text-blue-500 hover:underline flex items-center gap-1"
                      >
                        <Plus size={11} /> Add Appa
                      </button>
                    )}

                    {inspectingConnections.mother ? (
                      <button
                        onClick={() => {
                          setSelectedMemberId(inspectingConnections.mother!.id);
                          setInspectingMemberId(inspectingConnections.mother!.id);
                        }}
                        className="w-full text-left font-bold text-foreground hover:text-primary truncate block text-xs"
                      >
                        Amma: {inspectingConnections.mother.name}
                      </button>
                    ) : (
                      <button
                        onClick={() => openAddRelativeModal(inspectingMember, "mother")}
                        className="text-[11px] font-semibold text-blue-500 hover:underline flex items-center gap-1"
                      >
                        <Plus size={11} /> Add Amma
                      </button>
                    )}
                  </div>
                </div>

                {/* Spouse */}
                <div className="bg-muted/30 border border-rose-500/20 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <span>💍 Spouse / Partner</span>
                  </div>
                  {inspectingConnections.spouse ? (
                    <button
                      onClick={() => {
                        setSelectedMemberId(inspectingConnections.spouse!.id);
                        setInspectingMemberId(inspectingConnections.spouse!.id);
                      }}
                      className="w-full text-left font-bold text-foreground hover:text-rose-500 truncate block text-xs"
                    >
                      {inspectingConnections.spouse.name}
                    </button>
                  ) : (
                    <button
                      onClick={() => openAddRelativeModal(inspectingMember, "spouse")}
                      className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center gap-1"
                    >
                      <Plus size={11} /> Add Spouse
                    </button>
                  )}
                </div>

                {/* Brothers & Sisters */}
                <div className="bg-muted/30 border border-purple-500/20 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center justify-between">
                    <span>👫 Brothers &amp; Sisters ({inspectingConnections.siblings.length})</span>
                    <button
                      onClick={() => openAddRelativeModal(inspectingMember, "sibling")}
                      className="text-purple-600 hover:text-purple-700"
                      title="Add Brother or Sister"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  {inspectingConnections.siblings.length > 0 ? (
                    <div className="space-y-0.5 max-h-16 overflow-y-auto no-scrollbar">
                      {inspectingConnections.siblings.map((sib) => {
                        const sibRel = inspectingRelationships.get(sib.id);
                        const relLabel = sibRel?.term || (sib.gender === "female" ? "Sister" : "Brother");
                        return (
                          <button
                            key={sib.id}
                            onClick={() => {
                              setSelectedMemberId(sib.id);
                              setInspectingMemberId(sib.id);
                            }}
                            className="w-full text-left font-bold text-foreground hover:text-purple-600 truncate flex items-center justify-between text-[11px]"
                          >
                            <span className="truncate">• {sib.name}</span>
                            <span className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 ml-1 shrink-0">
                              {relLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <button
                      onClick={() => openAddRelativeModal(inspectingMember, "sibling")}
                      className="text-[11px] font-semibold text-purple-500 hover:underline flex items-center gap-1"
                    >
                      <Plus size={11} /> Add Brother / Sister
                    </button>
                  )}
                </div>

                {/* Children */}
                <div className="bg-muted/30 border border-emerald-500/20 rounded-2xl p-2.5 space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
                    <span>🧒 Children ({inspectingConnections.children.length})</span>
                    <button
                      onClick={() => openAddRelativeModal(inspectingMember, "child")}
                      className="text-emerald-600 hover:text-emerald-700"
                      title="Add Child"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  {inspectingConnections.children.length > 0 ? (
                    <div className="space-y-0.5 max-h-16 overflow-y-auto no-scrollbar">
                      {inspectingConnections.children.map((child) => (
                        <button
                          key={child.id}
                          onClick={() => {
                            setSelectedMemberId(child.id);
                            setInspectingMemberId(child.id);
                          }}
                          className="w-full text-left font-bold text-foreground hover:text-emerald-600 truncate block text-[11px]"
                        >
                          • {child.name}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <button
                      onClick={() => openAddRelativeModal(inspectingMember, "child")}
                      className="text-[11px] font-semibold text-emerald-500 hover:underline flex items-center gap-1"
                    >
                      <Plus size={11} /> Add Child
                    </button>
                  )}
                </div>
              </div>

              {/* Extended Lineage & Dynamic Tamil Kinship Section */}
              {inspectingGroupedRelatives && (
                <div className="pt-2.5 border-t border-border/40 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-black text-muted-foreground uppercase tracking-wider">
                    <span className="flex items-center gap-1.5">
                      <Sparkles size={12} className="text-amber-500" />
                      <span>Tamil Family Kinship (From {inspectingMember.name}&apos;s View)</span>
                    </span>
                    <span className="text-[10px] font-normal normal-case opacity-75 hidden sm:inline">
                      Tap any relative to view from their perspective
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* Grandparents (Thatha / Paati) */}
                    {inspectingGroupedRelatives.grandparents.length > 0 && (
                      <div className="bg-teal-500/10 border border-teal-500/20 rounded-2xl p-2.5 space-y-1">
                        <div className="text-[10px] font-black uppercase text-teal-700 dark:text-teal-300 flex items-center gap-1">
                          <span>👴👵 Thatha &amp; Paati ({inspectingGroupedRelatives.grandparents.length})</span>
                        </div>
                        <div className="space-y-1">
                          {inspectingGroupedRelatives.grandparents.map(({ member, rel }) => (
                            <button
                              key={member.id}
                              onClick={() => {
                                setSelectedMemberId(member.id);
                                setInspectingMemberId(member.id);
                              }}
                              className="w-full text-left p-1.5 rounded-xl hover:bg-teal-500/15 transition flex items-center justify-between group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-bold text-foreground group-hover:text-teal-600 block truncate text-xs">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-300 block truncate">
                                  {rel.term}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-teal-500 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Aunts & Uncles */}
                    {[...inspectingGroupedRelatives.maternal, ...inspectingGroupedRelatives.paternal].length > 0 && (
                      <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-2.5 space-y-1">
                        <div className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
                          <span>
                            🌸 Aunts &amp; Uncles ({[...inspectingGroupedRelatives.maternal, ...inspectingGroupedRelatives.paternal].length})
                          </span>
                        </div>
                        <div className="space-y-1">
                          {[...inspectingGroupedRelatives.maternal, ...inspectingGroupedRelatives.paternal].map(({ member, rel }) => (
                            <button
                              key={member.id}
                              onClick={() => {
                                setSelectedMemberId(member.id);
                                setInspectingMemberId(member.id);
                              }}
                              className="w-full text-left p-1.5 rounded-xl hover:bg-indigo-500/15 transition flex items-center justify-between group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-bold text-foreground group-hover:text-indigo-600 block truncate text-xs">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 block truncate">
                                  {rel.term}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-indigo-500 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* In-Laws */}
                    {inspectingGroupedRelatives.inLaws.length > 0 && (
                      <div className="bg-pink-500/10 border border-pink-500/20 rounded-2xl p-2.5 space-y-1">
                        <div className="text-[10px] font-black uppercase text-pink-700 dark:text-pink-300 flex items-center gap-1">
                          <span>🤝 In-Laws ({inspectingGroupedRelatives.inLaws.length})</span>
                        </div>
                        <div className="space-y-1">
                          {inspectingGroupedRelatives.inLaws.map(({ member, rel }) => (
                            <button
                              key={member.id}
                              onClick={() => {
                                setSelectedMemberId(member.id);
                                setInspectingMemberId(member.id);
                              }}
                              className="w-full text-left p-1.5 rounded-xl hover:bg-pink-500/15 transition flex items-center justify-between group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-bold text-foreground group-hover:text-pink-600 block truncate text-xs">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-semibold text-pink-700 dark:text-pink-300 block truncate">
                                  {rel.term}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-pink-500 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Grandchildren */}
                    {inspectingGroupedRelatives.grandchildren.length > 0 && (
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-2.5 space-y-1">
                        <div className="text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                          <span>🧒 Grandchildren ({inspectingGroupedRelatives.grandchildren.length})</span>
                        </div>
                        <div className="space-y-1">
                          {inspectingGroupedRelatives.grandchildren.map(({ member, rel }) => (
                            <button
                              key={member.id}
                              onClick={() => {
                                setSelectedMemberId(member.id);
                                setInspectingMemberId(member.id);
                              }}
                              className="w-full text-left p-1.5 rounded-xl hover:bg-emerald-500/15 transition flex items-center justify-between group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-bold text-foreground group-hover:text-emerald-600 block truncate text-xs">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 block truncate">
                                  {rel.term}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-emerald-500 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Extended Lineage */}
                    {inspectingGroupedRelatives.extended.length > 0 && (
                      <div className="bg-slate-500/10 border border-slate-500/20 rounded-2xl p-2.5 space-y-1">
                        <div className="text-[10px] font-black uppercase text-slate-700 dark:text-slate-300 flex items-center gap-1">
                          <span>🌿 Extended Relatives ({inspectingGroupedRelatives.extended.length})</span>
                        </div>
                        <div className="space-y-1">
                          {inspectingGroupedRelatives.extended.map(({ member, rel }) => (
                            <button
                              key={member.id}
                              onClick={() => {
                                setSelectedMemberId(member.id);
                                setInspectingMemberId(member.id);
                              }}
                              className="w-full text-left p-1.5 rounded-xl hover:bg-slate-500/15 transition flex items-center justify-between group cursor-pointer"
                            >
                              <div className="truncate">
                                <span className="font-bold text-foreground group-hover:text-slate-600 block truncate text-xs">
                                  {member.name}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 block truncate">
                                  {rel.term}
                                </span>
                              </div>
                              <ChevronRight size={12} className="text-slate-500 shrink-0 opacity-0 group-hover:opacity-100 transition" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Add / Edit Modal with Manual Parent & Spouse Pickers */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-card border border-border rounded-3xl p-5 w-full max-w-md shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <User size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-foreground">
                      {modalMode === "edit" ? "Edit Family Member" : "Add Family Member"}
                    </h3>
                    {relativeTarget && (
                      <p className="text-[11px] text-primary font-semibold">
                        Adding {relativeTarget.relation} of {relativeTarget.member.name}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Quick Pick from Contact List */}
              {peopleList.length > 0 && modalMode === "add" && (
                <div className="bg-muted/30 border border-border/50 rounded-2xl p-2.5 space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider block">
                    ⚡ Quick Pick from Contact List:
                  </label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) handlePickFromDirectory(e.target.value);
                    }}
                    defaultValue=""
                    className="w-full px-2.5 py-1.5 text-xs bg-card border border-border/60 rounded-xl focus:outline-none text-foreground"
                  >
                    <option value="">-- Choose contact to auto-fill --</option>
                    {peopleList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.dob ? `(DOB: ${p.dob})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-3.5 text-xs">
                {/* Full Name */}
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe"
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Tag as Me (Self / Root Member) */}
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-2.5 flex items-center justify-between">
                  <div className="space-y-0.5 pr-2">
                    <label
                      htmlFor="is_me_toggle"
                      className="font-extrabold text-xs text-foreground cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles size={12} className="text-amber-500" />
                      <span>Tag as &quot;Me&quot; (Self / Root Member)</span>
                    </label>
                    <p className="text-[10px] text-muted-foreground">
                      Marks this person as you. Will display the &quot;ME&quot; tag and be selected by default.
                    </p>
                  </div>
                  <input
                    id="is_me_toggle"
                    type="checkbox"
                    checked={!!formData.is_me}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData({
                        ...formData,
                        is_me: checked,
                        generation: checked ? 0 : formData.generation
                      });
                    }}
                    className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 cursor-pointer accent-amber-500 shrink-0"
                  />
                </div>

                {/* Date of Birth */}
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Date of Birth (DOB)</label>
                  <input
                    type="date"
                    value={formData.dob || ""}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Generation & Gender in 2 columns */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Generation Tier</label>
                    <select
                      value={formData.generation}
                      onChange={(e) => setFormData({ ...formData, generation: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-foreground"
                    >
                      <option value="-3">Great-Grandparents (-3)</option>
                      <option value="-2">Grandparents (-2)</option>
                      <option value="-1">Parents (-1)</option>
                      <option value="0">Self, Siblings, Spouses (0)</option>
                      <option value="1">Children (+1)</option>
                      <option value="2">Grandchildren (+2)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          gender: e.target.value as "male" | "female" | "other"
                        })
                      }
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-foreground"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other / Not Specified</option>
                    </select>
                  </div>
                </div>

                {/* Link to Existing Relatives in Tree */}
                <div className="pt-2 border-t border-border/40 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Connect to Existing Relatives in Tree:
                  </div>

                  {/* Father Selector */}
                  <div className="space-y-1">
                    <label className="font-semibold text-muted-foreground flex items-center gap-1">
                      <span>Father:</span>
                    </label>
                    <select
                      value={formData.father_id || ""}
                      onChange={(e) => setFormData({ ...formData, father_id: e.target.value || null })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl text-foreground focus:outline-none"
                    >
                      <option value="">-- None / Unknown --</option>
                      {members
                        .filter((m) => m.id !== editingId)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.gender || "Member"})
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Mother Selector */}
                  <div className="space-y-1">
                    <label className="font-semibold text-muted-foreground flex items-center gap-1">
                      <span>Mother:</span>
                    </label>
                    <select
                      value={formData.mother_id || ""}
                      onChange={(e) => setFormData({ ...formData, mother_id: e.target.value || null })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl text-foreground focus:outline-none"
                    >
                      <option value="">-- None / Unknown --</option>
                      {members
                        .filter((m) => m.id !== editingId)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.gender || "Member"})
                          </option>
                        ))}
                    </select>
                  </div>

                  {/* Spouse Selector */}
                  <div className="space-y-1">
                    <label className="font-semibold text-muted-foreground flex items-center gap-1">
                      <span>Spouse / Partner:</span>
                    </label>
                    <select
                      value={formData.spouse_id || ""}
                      onChange={(e) => setFormData({ ...formData, spouse_id: e.target.value || null })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl text-foreground focus:outline-none"
                    >
                      <option value="">-- None --</option>
                      {members
                        .filter((m) => m.id !== editingId)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.gender || "Member"})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* Form Buttons */}
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/40">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 bg-muted text-muted-foreground font-bold rounded-xl hover:text-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-95 disabled:opacity-50 shadow-sm cursor-pointer"
                  >
                    {isSubmitting ? "Saving..." : modalMode === "edit" ? "Save Changes" : "Save & Connect"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
