"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { differenceInDays, differenceInYears, isValid, parseISO } from "date-fns";
import { Cake, Edit2, Phone, Plus, Search, Trash2, Users } from "lucide-react";
import { peopleService } from "@/lib/services/people";
import { Person } from "@/lib/types/people";
import {
  Avatar,
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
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
import { PeopleRouteTabs } from "@/components/v2/rs/PeopleNav";
import { formatDate } from "@/lib/v2/format";

function getBirthdayInfo(dobStr?: string) {
  if (!dobStr) return null;
  const dob = parseISO(dobStr);
  if (!isValid(dob)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
  if (next < today) {
    next = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }
  const daysUntil = differenceInDays(next, today);
  return {
    daysUntil,
    turningAge: differenceInYears(next, dob),
    isToday: daysUntil === 0,
  };
}

export default function V2PeopleDirectoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [people, setPeople] = useState<Person[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Person | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [personCat, setPersonCat] = useState("Personal");
  const [jobTitle, setJobTitle] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null);

  const loadPeople = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = await peopleService.getPeople();
      setPeople(data);
    } catch {
      setError(true);
      v2Toast.error("Could not load contacts directory");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPeople();
  }, [loadPeople]);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(people.map((p) => p.category || "Personal")))],
    [people]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return people.filter((p) => {
      if (category !== "All" && (p.category || "Personal") !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.job_title || "").toLowerCase().includes(q) ||
        (p.phone || "").toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [people, category, search]);

  const upcomingBirthdaysCount = useMemo(
    () =>
      people.filter((p) => {
        const b = getBirthdayInfo(p.dob);
        return b !== null && b.daysUntil <= 30;
      }).length,
    [people]
  );

  const openModal = (p?: Person) => {
    if (p) {
      setEditing(p);
      setName(p.name);
      setPhone(p.phone || "");
      setEmail(p.email || "");
      setDob(p.dob || "");
      setPersonCat(p.category || "Personal");
      setJobTitle(p.job_title || "");
      setTagsRaw((p.tags || []).join(", "));
      setNotes(p.notes || "");
    } else {
      setEditing(null);
      setName("");
      setPhone("");
      setEmail("");
      setDob("");
      setPersonCat("Personal");
      setJobTitle("");
      setTagsRaw("");
      setNotes("");
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const ok = await peopleService.savePerson({
        ...(editing || {}),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        dob: dob || undefined,
        category: personCat,
        job_title: jobTitle.trim(),
        tags: tagsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        notes: notes.trim(),
      });
      if (!ok) throw new Error();
      v2Toast.success(editing ? "Contact updated" : "Contact added");
      setModalOpen(false);
      await loadPeople();
    } catch {
      v2Toast.error("Could not save contact");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await peopleService.deletePerson(deleteTarget.id);
      v2Toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await loadPeople();
    } catch {
      v2Toast.error("Could not delete contact");
    } finally {
      setSaving(false);
    }
  };

  return (
    <V2Page
      title="People"
      breadcrumb="Life"
      actions={
        <Button size="sm" variant="primary" onClick={() => openModal()}>
          <Plus className="w-3.5 h-3.5" />
          Add person
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadPeople}
    >
      <div className="space-y-4">
        <PeopleRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Total contacts" value={people.length} />
          <KpiTile label="Birthdays (30d)" value={upcomingBirthdaysCount} />
          <KpiTile label="Groups" value={Math.max(0, categories.length - 1)} />
          <KpiTile label="With phone" value={people.filter((p) => p.phone).length} />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px] max-w-[340px]">
            <Input
              leading={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search people, role, tags..."
            />
          </div>
          <div className="w-[180px]">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No matching contacts</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((p) => {
              const bday = getBirthdayInfo(p.dob);
              return (
                <Card key={p.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar name={p.name} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-[15px] font-semibold text-ink truncate">
                            {p.name}
                          </h3>
                          {p.category && <Pill variant="neutral">{p.category}</Pill>}
                        </div>
                        {p.job_title && (
                          <p className="text-[12px] text-ink-2 mt-0.5">{p.job_title}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-subtle mt-1">
                          {p.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {p.phone}
                            </span>
                          )}
                          {bday && (
                            <Pill
                              variant={bday.isToday ? "ok" : bday.daysUntil <= 14 ? "warn" : "neutral"}
                              icon={<Cake className="w-3 h-3" />}
                            >
                              {bday.isToday
                                ? `Today! (${bday.turningAge})`
                                : `${formatDate(p.dob)} (${bday.daysUntil}d)`}
                            </Pill>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => openModal(p)}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        icon
                        variant="ghost"
                        aria-label={`Delete ${p.name}`}
                        onClick={() => setDeleteTarget(p)}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                      </Button>
                    </div>
                  </div>
                  {p.notes && (
                    <p className="text-[12px] text-subtle mt-2.5 line-clamp-2">{p.notes}</p>
                  )}
                  {p.tags && p.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {p.tags.map((t) => (
                        <Pill key={t} variant="acc">
                          #{t}
                        </Pill>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit · ${editing.name}` : "Add contact"}
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Name" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field label="Category">
              <Select
                value={personCat}
                onChange={(e) => setPersonCat(e.target.value)}
              >
                <option value="Personal">Personal</option>
                <option value="Family">Family</option>
                <option value="SquareShift">SquareShift</option>
                <option value="Friend">Friend</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <Field label="Phone">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Birthday">
              <DateInput value={dob} onChange={(e) => setDob(e.target.value)} />
            </Field>
            <Field label="Role / Job title">
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} />
            </Field>
          </div>
          <Field label="Tags (comma separated)">
            <Input
              value={tagsRaw}
              onChange={(e) => setTagsRaw(e.target.value)}
              placeholder="colleague, football"
            />
          </Field>
          <Field label="Notes">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save contact
            </Button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete contact"
        body={deleteTarget ? `Delete "${deleteTarget.name}" from directory?` : ""}
        confirmLabel="Delete"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
