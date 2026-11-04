"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { PEOPLE_TABS } from "@/lib/navigation";
import { relationshipService, ValidationIssue } from "@/lib/services/relationships";
import { RelationshipMasterRecord, RelationshipSide, RelationshipCategory } from "@/lib/types/people";
import { toast } from "sonner";
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Download,
  Edit2,
  Trash2,
  Check,
  X,
  Layers,
  Sparkles,
  ShieldCheck,
  HelpCircle,
  Eye,
  EyeOff
} from "lucide-react";

const SIDE_OPTIONS: { id: RelationshipSide | "all"; label: string }[] = [
  { id: "all", label: "All Relationships" },
  { id: "father_side", label: "Father's Side" },
  { id: "mother_side", label: "Mother's Side" },
  { id: "siblings", label: "Siblings & Family" },
  { id: "in_laws", label: "Marriage & In-Laws" },
  { id: "grandparents_descendants", label: "Grandparents & Descendants" },
  { id: "general", label: "General Family" }
];

const GENERATION_LABELS: Record<number, string> = {
  [-3]: "Great-Grandparents (-3)",
  [-2]: "Grandparents (-2)",
  [-1]: "Parents / Aunts / Uncles (-1)",
  [0]: "Same Generation / Siblings / Cousins (0)",
  [1]: "Children / Nieces / Nephews (+1)",
  [2]: "Grandchildren (+2)"
};

export default function RelationshipsPage() {
  const [records, setRecords] = useState<RelationshipMasterRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSide, setSelectedSide] = useState<RelationshipSide | "all">("all");
  const [selectedGender, setSelectedGender] = useState<"all" | "male" | "female">("all");
  const [selectedGeneration, setSelectedGeneration] = useState<string>("all");
  const [onlyMultiMeaning, setOnlyMultiMeaning] = useState(false);
  const [showValidationPanel, setShowValidationPanel] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RelationshipMasterRecord | null>(null);
  const [formData, setFormData] = useState<Partial<RelationshipMasterRecord>>({
    relationship_term: "",
    tamil_script: "",
    english_meaning: "",
    code: "",
    category: "general",
    side: "general",
    relative_gender: "any",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: ""
  });

  const loadRecords = async () => {
    setIsLoading(true);
    try {
      const data = await relationshipService.getRelationships();
      setRecords(data);
    } catch {
      toast.error("Failed to load relationship master");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  // Multi-meaning terms
  const multiMeaningMap = useMemo(() => {
    return relationshipService.getMultiMeaningTerms(records);
  }, [records]);

  // Validation report
  const validationIssues = useMemo(() => {
    return relationshipService.validateRecords(records);
  }, [records]);

  // Filtered Records
  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTerm = r.relationship_term.toLowerCase().includes(q);
        const matchesMeaning = r.english_meaning.toLowerCase().includes(q);
        const matchesCode = r.code.toLowerCase().includes(q);
        const matchesTamil = r.tamil_script ? r.tamil_script.includes(q) : false;
        if (!matchesTerm && !matchesMeaning && !matchesCode && !matchesTamil) {
          return false;
        }
      }

      // Side
      if (selectedSide !== "all" && r.side !== selectedSide) {
        return false;
      }

      // Gender
      if (selectedGender !== "all" && r.relative_gender !== selectedGender) {
        return false;
      }

      // Generation
      if (selectedGeneration !== "all" && r.generation_offset !== parseInt(selectedGeneration, 10)) {
        return false;
      }

      // Only Multi-meaning terms
      if (onlyMultiMeaning) {
        if (!multiMeaningMap.has(r.relationship_term.trim())) {
          return false;
        }
      }

      return true;
    });
  }, [records, searchQuery, selectedSide, selectedGender, selectedGeneration, onlyMultiMeaning, multiMeaningMap]);

  const handleOpenAddModal = () => {
    setEditingRecord(null);
    setFormData({
      id: crypto.randomUUID(),
      relationship_term: "",
      tamil_script: "",
      english_meaning: "",
      code: "",
      category: "general",
      side: "general",
      relative_gender: "any",
      speaker_gender: "any",
      generation_offset: 0,
      relative_age_order: "any",
      is_active: true,
      notes: ""
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (rec: RelationshipMasterRecord) => {
    setEditingRecord(rec);
    setFormData({ ...rec });
    setIsModalOpen(true);
  };

  const handleToggleActive = async (id: string) => {
    const success = await relationshipService.toggleActive(id);
    if (success) {
      toast.success("Record status updated");
      loadRecords();
    }
  };

  const handleDelete = async (id: string, term: string) => {
    if (confirm(`Remove record for "${term}" from relationship master?`)) {
      const success = await relationshipService.deleteRelationship(id);
      if (success) {
        toast.success("Relationship record removed");
        loadRecords();
      }
    }
  };

  const handleResetDefault = async () => {
    if (confirm("Reset Tamil Relationship Master to the default 61-record specification? Any custom additions will be reverted.")) {
      await relationshipService.resetToDefault();
      toast.success("Reset to 61-record master standard");
      loadRecords();
    }
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `tamil_relationship_master_${new Date().toISOString().split("T")[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast.success("Exported relationship master JSON");
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.relationship_term?.trim()) {
      toast.error("Relationship term is required");
      return;
    }
    if (!formData.english_meaning?.trim()) {
      toast.error("English meaning is required");
      return;
    }
    if (!formData.code?.trim()) {
      toast.error("Unique code is required");
      return;
    }

    // Enforce Rule 1: Use Machan ONLY for Sister's Husband
    const normTerm = formData.relationship_term.trim().toLowerCase();
    const normMeaning = formData.english_meaning.trim().toLowerCase();
    if (normTerm === "machan" && !normMeaning.includes("sister's husband") && !normMeaning.includes("sister husband")) {
      toast.error("Rule 1 Violation: Use 'Machan' ONLY for Sister's Husband.");
      return;
    }

    const payload: RelationshipMasterRecord = {
      id: formData.id || crypto.randomUUID(),
      code: formData.code.trim().toUpperCase(),
      relationship_term: formData.relationship_term.trim(),
      tamil_script: formData.tamil_script?.trim() || undefined,
      english_meaning: formData.english_meaning.trim(),
      category: (formData.category as RelationshipCategory) || "general",
      side: (formData.side as RelationshipSide) || "general",
      relative_gender: formData.relative_gender || "any",
      speaker_gender: formData.speaker_gender || "any",
      generation_offset: formData.generation_offset ?? 0,
      relative_age_order: formData.relative_age_order || "any",
      is_active: formData.is_active ?? true,
      notes: formData.notes?.trim() || undefined,
      created_at: formData.created_at || new Date().toISOString()
    };

    const success = await relationshipService.saveRelationship(payload);
    if (success) {
      toast.success(editingRecord ? "Relationship record updated" : "New relationship record added");
      setIsModalOpen(false);
      loadRecords();
    }
  };

  return (
    <PageWrapper
      title="Tamil Kinship Master"
      sectionTabs={PEOPLE_TABS}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportJSON}
            title="Export master as JSON"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground text-xs font-bold rounded-xl transition"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95 transition"
          >
            <Plus size={15} />
            <span>Add Record</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5 px-4 py-3 max-w-5xl mx-auto pb-48">
        {/* Banner with Mandatory Rules Summary */}
        <div className="bg-card border border-border/50 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <BookOpen size={17} />
                </div>
                <h3 className="text-base font-black text-foreground">Tamil Relationship Master</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-primary/15 text-primary border border-primary/20">
                  {records.length} Master Records
                </span>
              </div>
              <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                A standardized relationship dictionary mapping English transliterated Tamil kinship terms to plain English meanings and exact family tree definitions.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                onClick={() => setShowValidationPanel(!showValidationPanel)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  validationIssues.length > 0
                    ? "bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300"
                    : "bg-muted/70 border-border/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {validationIssues.length > 0 ? <AlertTriangle size={14} /> : <ShieldCheck size={14} />}
                <span>Data Quality ({validationIssues.length})</span>
              </button>

              <button
                onClick={handleResetDefault}
                title="Reset to default 61 master records"
                className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition"
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          {/* Mandatory Rule Callouts */}
          <div className="pt-2 border-t border-border/40 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="bg-muted/40 border border-border/50 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span>Rule 1: Machan</span>
              </div>
              <p className="text-muted-foreground text-[10px]">
                Reserved <strong>strictly for Sister's Husband</strong>. Never used generically for cousins or in-laws.
              </p>
            </div>

            <div className="bg-muted/40 border border-border/50 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span>Rule 2 & 3: Maapillai</span>
              </div>
              <p className="text-muted-foreground text-[10px]">
                Stored as 2 distinct records: <strong>Daughter's Husband</strong> &amp; <strong>Husband's Brother</strong>.
              </p>
            </div>

            <div className="bg-muted/40 border border-border/50 rounded-xl p-2.5 space-y-0.5">
              <div className="font-bold text-foreground flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                <span>Multi-Meaning Terms ({multiMeaningMap.size})</span>
              </div>
              <p className="text-muted-foreground text-[10px]">
                Terms with multiple meanings maintain distinct IDs &amp; codes without colliding.
              </p>
            </div>
          </div>
        </div>

        {/* Validation Issues Panel (if opened or errors exist) */}
        {showValidationPanel && (
          <div className="bg-card border-2 border-amber-500/40 rounded-3xl p-4 shadow-sm space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                <ShieldCheck size={16} className="text-primary" />
                <span>Data Quality &amp; Integrity Audit</span>
              </h4>
              <button
                onClick={() => setShowValidationPanel(false)}
                className="p-1 rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X size={15} />
              </button>
            </div>

            {validationIssues.length === 0 ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={16} />
                <span>All {records.length} records pass validation: 0 duplicate codes, 0 collisions, 100% complete meanings!</span>
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {validationIssues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-xl text-xs flex items-center justify-between border ${
                      issue.type === "error"
                        ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300 font-semibold"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    <span>{issue.message}</span>
                    <span className="uppercase text-[9px] font-black px-1.5 py-0.5 rounded-md bg-card">
                      {issue.field}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="bg-card border border-border/50 rounded-2xl p-3 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by Tamil term (e.g. Machan, Mama) or English meaning (e.g. Sister's husband)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-muted/40 border border-border/70 rounded-xl text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Quick Multi-Meaning Toggle */}
            <button
              onClick={() => setOnlyMultiMeaning(!onlyMultiMeaning)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 ${
                onlyMultiMeaning
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 hover:bg-muted text-foreground border border-border/50"
              }`}
            >
              <Sparkles size={13} />
              <span>Multi-Meaning Terms Only ({multiMeaningMap.size})</span>
            </button>
          </div>

          {/* Side Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {SIDE_OPTIONS.map((side) => {
              const isSelected = selectedSide === side.id;
              const count =
                side.id === "all"
                  ? records.length
                  : records.filter((r) => r.side === side.id).length;

              return (
                <button
                  key={side.id}
                  onClick={() => setSelectedSide(side.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-foreground text-background shadow-xs font-black"
                      : "bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{side.label}</span>
                  <span className="text-[10px] opacity-75 font-mono">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Sub Filters: Gender & Generation */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/30 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground/80">Gender:</span>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value as any)}
                className="px-2 py-1 bg-muted/60 border border-border/60 rounded-lg text-xs text-foreground focus:outline-none"
              >
                <option value="all">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-foreground/80">Generation:</span>
              <select
                value={selectedGeneration}
                onChange={(e) => setSelectedGeneration(e.target.value)}
                className="px-2 py-1 bg-muted/60 border border-border/60 rounded-lg text-xs text-foreground focus:outline-none"
              >
                <option value="all">All Generations</option>
                <option value="-3">Great-Grandparents (-3)</option>
                <option value="-2">Grandparents (-2)</option>
                <option value="-1">Parents / Uncles / Aunts (-1)</option>
                <option value="0">Same Gen / Siblings / Cousins (0)</option>
                <option value="1">Children / Nieces / Nephews (+1)</option>
                <option value="2">Grandchildren (+2)</option>
              </select>
            </div>

            <span className="ml-auto text-[11px] font-semibold text-muted-foreground">
              Showing {filteredRecords.length} of {records.length} records
            </span>
          </div>
        </div>

        {/* Master Records Grid */}
        {isLoading ? (
          <div className="py-20 text-center text-xs font-medium text-muted-foreground animate-pulse">
            Loading relationship master...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="bg-card border border-border/40 rounded-3xl p-10 text-center space-y-3">
            <BookOpen size={28} className="mx-auto text-muted-foreground" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-foreground">No Relationship Records Match</h4>
              <p className="text-xs text-muted-foreground">Try clearing filters or search keywords.</p>
            </div>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedSide("all");
                setSelectedGender("all");
                setSelectedGeneration("all");
                setOnlyMultiMeaning(false);
              }}
              className="px-3 py-1.5 bg-muted text-xs font-bold rounded-xl hover:bg-muted/80 text-foreground"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
            {filteredRecords.map((r) => {
              const isMultiMeaning = multiMeaningMap.has(r.relationship_term.trim());
              const meaningCount = multiMeaningMap.get(r.relationship_term.trim())?.length || 1;

              return (
                <div
                  key={r.id}
                  className={`bg-card border rounded-2xl p-4 transition-all flex flex-col justify-between space-y-3 shadow-xs hover:border-border ${
                    !r.is_active ? "opacity-60 bg-muted/20 border-dashed" : "border-border/60"
                  }`}
                >
                  <div className="space-y-2">
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-1 flex-wrap">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                        {r.code}
                      </span>

                      <div className="flex items-center gap-1">
                        {isMultiMeaning && (
                          <span
                            title={`This Tamil term has ${meaningCount} distinct relationship meanings`}
                            className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 flex items-center gap-0.5"
                          >
                            <Sparkles size={10} />
                            <span>x{meaningCount}</span>
                          </span>
                        )}

                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
                            r.relative_gender === "female"
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : r.relative_gender === "male"
                              ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {r.relative_gender}
                        </span>
                      </div>
                    </div>

                    {/* Transliterated Tamil Term (Hero) */}
                    <div>
                      <h4 className="text-base font-black text-foreground tracking-tight flex items-baseline gap-2">
                        <span>{r.relationship_term}</span>
                        {r.tamil_script && (
                          <span className="text-xs font-normal text-muted-foreground font-sans opacity-80">
                            ({r.tamil_script})
                          </span>
                        )}
                      </h4>
                    </div>

                    {/* Plain English Meaning */}
                    <div className="p-2 bg-muted/30 border border-border/40 rounded-xl space-y-0.5">
                      <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">
                        English Meaning:
                      </span>
                      <p className="text-xs font-bold text-foreground leading-snug">
                        {r.english_meaning}
                      </p>
                    </div>

                    {/* Meta info tags */}
                    <div className="flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground pt-1">
                      <span className="px-1.5 py-0.5 rounded-md bg-muted/60">
                        Offset: {r.generation_offset > 0 ? `+${r.generation_offset}` : r.generation_offset}
                      </span>
                      {r.speaker_gender && r.speaker_gender !== "any" && (
                        <span className="px-1.5 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 font-semibold">
                          From {r.speaker_gender}'s view
                        </span>
                      )}
                      {r.relative_age_order && r.relative_age_order !== "any" && (
                        <span className="px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-semibold">
                          {r.relative_age_order}
                        </span>
                      )}
                    </div>

                    {/* Notes if any */}
                    {r.notes && (
                      <p className="text-[10px] text-muted-foreground/80 italic pt-1 border-t border-border/30">
                        {r.notes}
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-2 border-t border-border/30 flex items-center justify-between text-xs">
                    <button
                      onClick={() => handleToggleActive(r.id)}
                      className="text-[11px] font-bold text-muted-foreground hover:text-foreground flex items-center gap-1"
                    >
                      {r.is_active ? (
                        <>
                          <Check size={12} className="text-emerald-500" />
                          <span className="text-emerald-600 dark:text-emerald-400">Active</span>
                        </>
                      ) : (
                        <>
                          <EyeOff size={12} className="text-muted-foreground" />
                          <span>Inactive</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEditModal(r)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        title="Edit record"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDelete(r.id, r.relationship_term)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                        title="Delete record"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add / Edit Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-card border border-border rounded-3xl p-5 w-full max-w-lg shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <BookOpen size={16} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-foreground">
                      {editingRecord ? "Edit Master Record" : "Add Master Relationship Record"}
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Standardize a kinship transliteration and its plain English definition.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveModal} className="space-y-3.5 text-xs">
                {/* Term & Code Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Relationship Term *</label>
                    <input
                      type="text"
                      placeholder="e.g. Periyappa, Machan"
                      value={formData.relationship_term || ""}
                      onChange={(e) => setFormData({ ...formData, relationship_term: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Unique Code *</label>
                    <input
                      type="text"
                      placeholder="e.g. FAT_ELDER_BRO"
                      value={formData.code || ""}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl uppercase font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                    />
                  </div>
                </div>

                {/* Plain English Meaning */}
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Plain English Meaning *</label>
                  <input
                    type="text"
                    placeholder="e.g. Father's elder brother, Sister's husband"
                    value={formData.english_meaning || ""}
                    onChange={(e) => setFormData({ ...formData, english_meaning: e.target.value })}
                    required
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 font-medium"
                  />
                </div>

                {/* Tamil Script (Optional) */}
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Tamil Script (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. பெரியப்பா, மச்சான்"
                    value={formData.tamil_script || ""}
                    onChange={(e) => setFormData({ ...formData, tamil_script: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                {/* Side & Category */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Side of Family</label>
                    <select
                      value={formData.side || "general"}
                      onChange={(e) => setFormData({ ...formData, side: e.target.value as any })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none"
                    >
                      <option value="father_side">Father's Side</option>
                      <option value="mother_side">Mother's Side</option>
                      <option value="siblings">Siblings &amp; Families</option>
                      <option value="in_laws">Marriage &amp; In-Laws</option>
                      <option value="grandparents_descendants">Grandparents &amp; Descendants</option>
                      <option value="general">General Family</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Category</label>
                    <select
                      value={formData.category || "general"}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                      className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none"
                    >
                      <option value="paternal">Paternal</option>
                      <option value="maternal">Maternal</option>
                      <option value="sibling">Sibling</option>
                      <option value="in_law">In-Law</option>
                      <option value="lineal">Lineal</option>
                      <option value="descendant">Descendant</option>
                      <option value="general">General</option>
                    </select>
                  </div>
                </div>

                {/* Gender, Speaker Perspective, and Generation Offset */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Relative Gender</label>
                    <select
                      value={formData.relative_gender || "any"}
                      onChange={(e) => setFormData({ ...formData, relative_gender: e.target.value as any })}
                      className="w-full px-2.5 py-1.5 bg-muted/40 border border-border/70 rounded-xl focus:outline-none text-xs"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="any">Any</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Perspective</label>
                    <select
                      value={formData.speaker_gender || "any"}
                      onChange={(e) => setFormData({ ...formData, speaker_gender: e.target.value as any })}
                      className="w-full px-2.5 py-1.5 bg-muted/40 border border-border/70 rounded-xl focus:outline-none text-xs"
                    >
                      <option value="any">Any View</option>
                      <option value="female">From Woman</option>
                      <option value="male">From Man</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-foreground">Gen Offset</label>
                    <select
                      value={formData.generation_offset ?? 0}
                      onChange={(e) => setFormData({ ...formData, generation_offset: parseInt(e.target.value, 10) })}
                      className="w-full px-2.5 py-1.5 bg-muted/40 border border-border/70 rounded-xl focus:outline-none text-xs"
                    >
                      <option value="-3">-3 (Great-GP)</option>
                      <option value="-2">-2 (Grandparent)</option>
                      <option value="-1">-1 (Parent/Uncle)</option>
                      <option value="0">0 (Sibling/Cousin)</option>
                      <option value="1">+1 (Child/Niece)</option>
                      <option value="2">+2 (Grandchild)</option>
                    </select>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Notes / Rule Constraints</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Mandatory Rule 1: Use Machan only for Sister's Husband"
                    value={formData.notes || ""}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none text-xs"
                  />
                </div>

                {/* Active Checkbox */}
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="is_active_toggle"
                    checked={formData.is_active ?? true}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="rounded text-primary focus:ring-primary w-4 h-4"
                  />
                  <label htmlFor="is_active_toggle" className="font-bold text-xs text-foreground cursor-pointer">
                    Active relationship record (available across family tree)
                  </label>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-border/40 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold hover:bg-muted text-muted-foreground"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95"
                  >
                    {editingRecord ? "Save Changes" : "Create Master Record"}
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
