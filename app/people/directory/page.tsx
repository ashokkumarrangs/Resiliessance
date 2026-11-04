"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { PEOPLE_TABS } from "@/lib/navigation";
import { peopleService } from "@/lib/services/people";
import { Person } from "@/lib/types/people";
import { toast } from "sonner";
import {
  Search,
  Plus,
  Phone,
  MessageCircle,
  Calendar,
  Briefcase,
  Building,
  Tag,
  Edit2,
  Trash2,
  Cake,
  X,
  User,
  Filter,
  Users,
  Sparkles,
  ExternalLink
} from "lucide-react";
import { differenceInDays, differenceInYears, parseISO, isValid, addYears } from "date-fns";

const AVATAR_COLORS: Record<string, { bg: string; text: string }> = {
  emerald: { bg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30", text: "text-emerald-700 dark:text-emerald-300" },
  blue: { bg: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30", text: "text-blue-700 dark:text-blue-300" },
  amber: { bg: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30", text: "text-amber-700 dark:text-amber-300" },
  purple: { bg: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30", text: "text-purple-700 dark:text-purple-300" },
  rose: { bg: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30", text: "text-rose-700 dark:text-rose-300" },
  indigo: { bg: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30", text: "text-indigo-700 dark:text-indigo-300" }
};

const COLOR_KEYS = Object.keys(AVATAR_COLORS);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (name[0] || "?").toUpperCase();
}

function calculateBirthdayStatus(dobStr?: string): { daysUntil: number; turningAge: number; isToday: boolean } | null {
  if (!dobStr) return null;
  const dob = parseISO(dobStr);
  if (!isValid(dob)) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const thisYearBirthday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
  let nextBirthday = thisYearBirthday;

  if (thisYearBirthday < today) {
    nextBirthday = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }

  const daysUntil = differenceInDays(nextBirthday, today);
  const isToday = daysUntil === 0;
  const turningAge = differenceInYears(nextBirthday, dob);

  return { daysUntil, turningAge, isToday };
}

export default function DirectoryPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [formData, setFormData] = useState<Partial<Person>>({
    name: "",
    phone: "",
    email: "",
    dob: "",
    category: "SquareShift",
    job_title: "",
    notes: "",
    tags: []
  });
  const [tagInput, setTagInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadPeople = async () => {
    setIsLoading(true);
    try {
      const data = await peopleService.getPeople();
      setPeople(data);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load contacts");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPeople();
  }, []);

  // Compute categories & tags for quick filter chips
  const categories = useMemo(() => {
    const set = new Set<string>();
    people.forEach((p) => {
      if (p.category) set.add(p.category.trim());
    });
    return ["All", ...Array.from(set)];
  }, [people]);

  const allTagsWithCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    people.forEach((p) => {
      (p.tags || []).forEach((tag) => {
        const clean = tag.trim().toLowerCase();
        if (clean) {
          counts[clean] = (counts[clean] || 0) + 1;
        }
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [people]);

  // Filtered contacts
  const filteredPeople = useMemo(() => {
    return people.filter((person) => {
      // Category filter
      if (selectedCategory !== "All" && person.category !== selectedCategory) {
        return false;
      }

      // Tag filter
      if (selectedTag) {
        const hasTag = (person.tags || []).some(
          (t) => t.trim().toLowerCase() === selectedTag.toLowerCase()
        );
        if (!hasTag) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = person.name.toLowerCase().includes(q);
        const phoneMatch = (person.phone || "").toLowerCase().includes(q);
        const jobMatch = (person.job_title || "").toLowerCase().includes(q);
        const notesMatch = (person.notes || "").toLowerCase().includes(q);
        const tagMatch = (person.tags || []).some((t) => t.toLowerCase().includes(q));
        const catMatch = (person.category || "").toLowerCase().includes(q);
        return nameMatch || phoneMatch || jobMatch || notesMatch || tagMatch || catMatch;
      }

      return true;
    });
  }, [people, selectedCategory, selectedTag, searchQuery]);

  const upcomingBirthdaysCount = useMemo(() => {
    return people.filter((p) => {
      const status = calculateBirthdayStatus(p.dob);
      return status && status.daysUntil <= 30;
    }).length;
  }, [people]);

  const openAddModal = () => {
    setEditingPerson(null);
    setFormData({
      name: "",
      phone: "",
      email: "",
      dob: "",
      category: selectedCategory !== "All" ? selectedCategory : "SquareShift",
      job_title: "",
      notes: "",
      tags: selectedTag ? [selectedTag] : []
    });
    setTagInput("");
    setIsModalOpen(true);
  };

  const openEditModal = (person: Person) => {
    setEditingPerson(person);
    setFormData({
      ...person,
      tags: [...(person.tags || [])]
    });
    setTagInput("");
    setIsModalOpen(true);
  };

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase();
    if (!clean) return;
    const currentTags = formData.tags || [];
    if (!currentTags.includes(clean)) {
      setFormData({ ...formData, tags: [...currentTags, clean] });
    }
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: (formData.tags || []).filter((t) => t !== tagToRemove)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) {
      toast.error("Name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const avatarColor =
        formData.avatar_color ||
        COLOR_KEYS[Math.floor(Math.random() * COLOR_KEYS.length)];

      const payload: Partial<Person> = {
        ...formData,
        avatar_color: avatarColor,
        tags: formData.tags || []
      };

      if (editingPerson) {
        payload.id = editingPerson.id;
      }

      const success = await peopleService.savePerson(payload);
      if (success) {
        toast.success(editingPerson ? "Contact updated!" : "Contact added!");
        setIsModalOpen(false);
        await loadPeople();
      } else {
        toast.error("Failed to save contact");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (person: Person) => {
    if (confirm(`Are you sure you want to delete ${person.name}?`)) {
      const success = await peopleService.deletePerson(person.id);
      if (success) {
        toast.success("Contact deleted");
        loadPeople();
      } else {
        toast.error("Failed to delete contact");
      }
    }
  };

  return (
    <PageWrapper
      title="People & Contacts"
      sectionTabs={PEOPLE_TABS}
      headerActions={
        <button
          onClick={openAddModal}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95 transition active:scale-95"
        >
          <Plus size={15} />
          <span>Add Person</span>
        </button>
      }
    >
      <div className="space-y-4 px-4 py-3 max-w-4xl mx-auto">
        {/* Metric Badges */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-card border border-border/50 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Users size={14} className="text-primary" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Total</span>
            </div>
            <div className="text-xl font-black text-foreground">{people.length}</div>
          </div>

          <div className="bg-card border border-border/50 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Tag size={14} className="text-indigo-500" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Tags</span>
            </div>
            <div className="text-xl font-black text-foreground">{allTagsWithCounts.length}</div>
          </div>

          <div className="bg-card border border-border/50 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Cake size={14} className="text-rose-500" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Birthdays (30d)</span>
            </div>
            <div className="text-xl font-black text-foreground">{upcomingBirthdaysCount}</div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, phone, company, job, tags (e.g. football)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 text-xs bg-card border border-border/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 transition placeholder:text-muted-foreground/60 shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Categories Tab Strip */}
        {categories.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <Building size={14} className="text-muted-foreground shrink-0 ml-1 mr-0.5" />
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                    active
                      ? "bg-foreground text-background shadow-xs font-bold"
                      : "bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Tag Filter Chips Bar */}
        {allTagsWithCounts.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-1">
              <span className="flex items-center gap-1">
                <Tag size={12} className="text-primary" /> Filter by Activity / Interest
              </span>
              {selectedTag && (
                <button
                  onClick={() => setSelectedTag(null)}
                  className="text-primary hover:underline lowercase font-semibold"
                >
                  clear filter ({selectedTag})
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              <button
                onClick={() => setSelectedTag(null)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition ${
                  selectedTag === null
                    ? "bg-primary text-primary-foreground font-bold shadow-xs"
                    : "bg-muted/40 text-muted-foreground hover:bg-muted"
                }`}
              >
                All ({people.length})
              </button>
              {allTagsWithCounts.map(([tag, count]) => {
                const isActive = selectedTag?.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(isActive ? null : tag)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                      isActive
                        ? "bg-primary text-primary-foreground font-bold shadow-xs"
                        : "bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    <span>#{tag}</span>
                    <span className={`text-[10px] px-1 rounded-full ${isActive ? "bg-white/20" : "bg-muted"}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Contact Cards List */}
        {isLoading ? (
          <div className="py-16 text-center text-xs font-medium text-muted-foreground animate-pulse">
            Loading contacts...
          </div>
        ) : filteredPeople.length === 0 ? (
          <div className="bg-card border border-border/40 rounded-2xl p-8 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Users size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-black text-foreground">No contacts found</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {selectedTag
                  ? `Nobody found with tag #${selectedTag}. Try clearing the filter or adding this tag to someone.`
                  : "Start building your contacts directory by adding your first person."}
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl shadow-sm hover:opacity-95"
            >
              <Plus size={14} /> Add First Contact
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPeople.map((person) => {
              const bday = calculateBirthdayStatus(person.dob);
              const colorConfig = AVATAR_COLORS[person.avatar_color || "indigo"] || AVATAR_COLORS.indigo;
              const phoneClean = (person.phone || "").replace(/[^0-9+]/g, "");

              return (
                <div
                  key={person.id}
                  className="bg-card border border-border/50 hover:border-border transition-all rounded-2xl p-4 shadow-xs space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Header: Avatar, Name, Job, Actions */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm border shadow-xs shrink-0 ${colorConfig.bg}`}
                        >
                          {getInitials(person.name)}
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-foreground tracking-tight leading-tight">
                            {person.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            {person.category && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground">
                                {person.category}
                              </span>
                            )}
                            {person.job_title && (
                              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                                <span>•</span> {person.job_title}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => openEditModal(person)}
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition"
                          title="Edit"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDelete(person)}
                          className="p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Contact & Birthday info */}
                    <div className="space-y-1.5 pt-1 text-xs text-muted-foreground border-t border-border/30">
                      {person.phone && (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 truncate">
                            <Phone size={13} className="text-muted-foreground/70 shrink-0" />
                            <span className="font-mono text-foreground text-xs">{person.phone}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={`tel:${phoneClean}`}
                              className="px-2 py-0.5 rounded-md bg-muted hover:bg-muted/80 text-foreground text-[11px] font-semibold flex items-center gap-1"
                            >
                              Call
                            </a>
                            <a
                              href={`https://wa.me/${phoneClean.replace("+", "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold flex items-center gap-1"
                            >
                              <MessageCircle size={11} /> WhatsApp
                            </a>
                          </div>
                        </div>
                      )}

                      {person.dob && (
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-[11px]">
                            <Cake size={13} className="text-rose-500 shrink-0" />
                            <span>
                              {person.dob}
                              {bday && ` (${bday.turningAge} yrs)`}
                            </span>
                          </div>

                          {bday && bday.daysUntil <= 30 && (
                            <span
                              className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                bday.isToday
                                  ? "bg-rose-500 text-white animate-pulse"
                                  : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                              }`}
                            >
                              {bday.isToday ? "🎂 Today!" : `🎂 in ${bday.daysUntil}d`}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Notes if present */}
                    {person.notes && (
                      <div className="text-xs text-muted-foreground/90 bg-muted/30 rounded-xl p-2.5 font-normal leading-relaxed border border-border/20">
                        {person.notes}
                      </div>
                    )}
                  </div>

                  {/* Tags list */}
                  {person.tags && person.tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border/30">
                      {person.tags.map((tag) => {
                        const isFiltered = selectedTag?.toLowerCase() === tag.toLowerCase();
                        return (
                          <button
                            key={tag}
                            onClick={() => setSelectedTag(isFiltered ? null : tag)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition ${
                              isFiltered
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground hover:bg-primary/10 hover:text-primary"
                            }`}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Person Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl p-5 w-full max-w-md shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <User size={16} />
                </div>
                <h3 className="text-base font-black text-foreground">
                  {editingPerson ? "Edit Contact" : "Add New Person"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3.5 text-xs">
              {/* Full Name */}
              <div className="space-y-1">
                <label className="font-bold text-foreground">Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Phone & DOB in 2 cols */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+1 555-0192"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-foreground">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dob || ""}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              {/* Category (Company) & Job Title */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Company / Group</label>
                  <input
                    type="text"
                    placeholder="e.g. SquareShift, Personal"
                    value={formData.category || ""}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-foreground">Job Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Product Designer"
                    value={formData.job_title || ""}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>

              {/* Tags Input (e.g. football) */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">
                  Tags & Interests (e.g. <span className="text-primary font-mono">football</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type tag (e.g. football) and click Add"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="flex-1 px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-2 bg-muted text-foreground font-bold rounded-xl hover:bg-muted/80 transition"
                  >
                    Add
                  </button>
                </div>

                {/* Quick suggestions */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {["football", "badminton", "colleague", "college", "investor", "family"].map((suggested) => (
                    <button
                      key={suggested}
                      type="button"
                      onClick={() => {
                        const current = formData.tags || [];
                        if (!current.includes(suggested)) {
                          setFormData({ ...formData, tags: [...current, suggested] });
                        }
                      }}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground hover:bg-primary/10 hover:text-primary transition"
                    >
                      +{suggested}
                    </button>
                  ))}
                </div>

                {/* Tag Pills */}
                {formData.tags && formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {formData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-primary/15 text-primary border border-primary/20"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(tag)}
                          className="hover:text-rose-500 ml-0.5"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="font-bold text-foreground">Notes & Context</label>
                <textarea
                  rows={3}
                  placeholder="Add notes, context, where you met, mutual friends, preferences..."
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-muted/40 border border-border/70 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Modal Buttons */}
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
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-primary text-primary-foreground font-bold rounded-xl hover:opacity-95 disabled:opacity-50 shadow-sm cursor-pointer"
                >
                  {isSubmitting ? "Saving..." : editingPerson ? "Save Changes" : "Create Person"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
