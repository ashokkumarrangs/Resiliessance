"use client";

import React, { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { differenceInMonths, differenceInYears } from "date-fns";
import { Dog, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { financeService } from "@/lib/services/finance";
import {
  Button,
  Card,
  CardHeader,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  KpiTile,
  MoneyInput,
  Pill,
  RouteTabs,
  Select,
  Switch,
  Textarea,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { formatDate, formatINR, formatTime12h, todayISO } from "@/lib/v2/format";

const DEFAULT_CATS: Record<string, string[]> = {
  Grooming: ["Bath", "Nail Trim", "Teeth Brushing", "Ear Cleaning", "Haircut"],
  Activities: ["Park Visit", "Hike", "Playdate", "Swimming", "Long Car Ride"],
  Wellness: ["Flea/Tick Meds", "Vaccination", "Deworming", "Checkup"],
  Training: ["Training Session", "Behavioral Incident", "Separation Training"],
};

function formatPetAge(dob?: string | null): string {
  if (!dob) return "Unknown age";
  const d = new Date(dob);
  const now = new Date();
  const yrs = differenceInYears(now, d);
  const mos = differenceInMonths(now, d) % 12;
  if (yrs === 0) return `${mos} mo`;
  return `${yrs}y ${mos}m`;
}

export default function V2PetProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: petId } = use(params);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [pet, setPet] = useState<any>(null);
  const [allPets, setAllPets] = useState<Array<{ id: string; name: string }>>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<string[]>([]);

  // Form
  const [category, setCategory] = useState("Grooming");
  const [subType, setSubType] = useState("");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [nextDue, setNextDue] = useState("");
  const [cost, setCost] = useState<number | "">("");
  const [recordExpense, setRecordExpense] = useState(false);
  const [account, setAccount] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [deletePetOpen, setDeletePetOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [
        { data: profile, error: pErr },
        { data: petLogs },
        { data: petsData },
        { data: accData },
      ] = await Promise.all([
        supabase.from("pet_profile").select("*").eq("id", petId).single(),
        supabase
          .from("pet_logs")
          .select("*")
          .eq("pet_id", petId)
          .order("date", { ascending: false }),
        supabase.from("pet_profile").select("id, name").order("name"),
        supabase.from("liquidity").select("account_name").order("account_name"),
      ]);
      if (pErr || !profile) {
        router.replace("/v2/pets/add");
        return;
      }
      setPet(profile);
      setLogs(petLogs || []);
      setAllPets(petsData || []);

      const accList = (accData || []).map((a: any) => a.account_name);
      setAccounts(accList);
      if (accList.length > 0 && !account) setAccount(accList[0]);
    } catch {
      setError(true);
      v2Toast.error("Could not load pet profile");
    } finally {
      setLoading(false);
    }
  }, [account, petId, router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const subSuggestions = useMemo(() => {
    const base = new Set(DEFAULT_CATS[category] || []);
    logs.forEach((l) => {
      if (l.category === category && l.log_type) base.add(l.log_type);
    });
    return Array.from(base);
  }, [category, logs]);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subType.trim() || !date) {
      v2Toast.error("Activity type and date are required");
      return;
    }
    setSaving(true);
    try {
      const amt = typeof cost === "number" ? cost : 0;
      let linkedExpId: number | null = null;
      if (recordExpense && amt > 0 && account) {
        linkedExpId = await financeService.createLinkedExpense({
          date,
          time,
          amount: amt,
          account,
          category: "Pets",
          subcategory: category,
          particular: `${pet?.name || "Pet"}: ${category} (${subType.trim()})`,
          notes: notes.trim(),
          tags: ["pet", category.toLowerCase()],
        });
      }

      const payload: Record<string, any> = {
        pet_id: petId,
        category,
        log_type: subType.trim(),
        date,
        time,
        notes: notes.trim() || null,
      };
      if (category === "Wellness" && nextDue) payload.next_due_date = nextDue;
      if (amt > 0) payload.cost = amt;
      if (linkedExpId) payload.expense_id = linkedExpId;

      const { error: insErr } = await supabase.from("pet_logs").insert(payload);
      if (insErr) throw insErr;

      v2Toast.success(`Logged ${subType.trim()} for ${pet?.name || "pet"}`);
      setSubType("");
      setNotes("");
      setNextDue("");
      setCost("");
      setRecordExpense(false);
      await loadData();
    } catch {
      v2Toast.error("Could not save pet log");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLog = async (id: string) => {
    await supabase.from("pet_logs").delete().eq("id", id);
    setLogs((p) => p.filter((l) => l.id !== id));
    v2Toast.success("Care log removed");
  };

  const handleDeletePet = async () => {
    setSaving(true);
    try {
      const { error: err } = await supabase
        .from("pet_profile")
        .delete()
        .eq("id", petId);
      if (err) throw err;
      v2Toast.success("Pet profile deleted");
      router.push("/v2/pets");
    } catch {
      v2Toast.error("Failed to delete pet");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    ...allPets.map((p) => ({
      href: `/v2/pets/pets/${p.id}`,
      label: p.name,
      matchExact: true,
    })),
    { href: "/v2/pets/add", label: "+ Add pet", matchExact: true },
  ];

  const upcomingWellness = useMemo(
    () =>
      logs.filter(
        (l) => l.next_due_date && l.next_due_date >= todayISO()
      ),
    [logs]
  );

  const totalCost = useMemo(
    () => logs.reduce((s, l) => s + (Number(l.cost) || 0), 0),
    [logs]
  );

  return (
    <V2Page
      title={pet?.name || "Pets"}
      breadcrumb="Life"
      actions={
        pet && (
          <Button
            size="sm"
            variant="danger-soft"
            onClick={() => setDeletePetOpen(true)}
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove pet
          </Button>
        )
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <RouteTabs items={tabs} aria-label="Pet profiles" />

        {pet && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiTile label="Age" value={formatPetAge(pet.dob)} sub={pet.breed || "Companion"} />
            <KpiTile label="Care logs" value={logs.length} />
            <KpiTile label="Upcoming due" value={upcomingWellness.length} />
            <KpiTile label="Logged spend" value={formatINR(totalCost)} />
          </div>
        )}

        <Card>
          <CardHeader title="Log care event" overline={pet?.name} />
          <form onSubmit={handleLog} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Field label="Category">
                <Select
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSubType("");
                  }}
                >
                  {Object.keys(DEFAULT_CATS).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Care activity" required>
                <Input
                  list="v2-pet-care-types"
                  value={subType}
                  onChange={(e) => setSubType(e.target.value)}
                  placeholder="Bath, Vaccination, Park..."
                  required
                />
                <datalist id="v2-pet-care-types">
                  {subSuggestions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </Field>
              <Field label="Date" required>
                <DateInput value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="Time">
                <TimeInput value={time} onChange={(e) => setTime(e.target.value)} />
              </Field>
              {category === "Wellness" && (
                <Field label="Next due date">
                  <DateInput
                    value={nextDue}
                    onChange={(e) => setNextDue(e.target.value)}
                  />
                </Field>
              )}
              <Field label="Cost (₹ optional)">
                <MoneyInput value={cost} onValueChange={setCost} placeholder="0" />
              </Field>
            </div>

            <Field label="Notes">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="Vet remarks, medicine dosage, observations..."
              />
            </Field>

            {typeof cost === "number" && cost > 0 && accounts.length > 0 && (
              <div className="space-y-2">
                <Switch
                  checked={recordExpense}
                  onCheckedChange={setRecordExpense}
                  label="Also post expense in Money"
                />
                {recordExpense && (
                  <div className="max-w-[260px]">
                    <Select value={account} onChange={(e) => setAccount(e.target.value)}>
                      {accounts.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
              </div>
            )}

            <Button type="submit" variant="primary" size="sm" loading={saving}>
              <Plus className="w-3.5 h-3.5" />
              Save care log
            </Button>
          </form>
        </Card>

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Care timeline" overline={`${logs.length} logs`} />
          </div>
          {logs.length === 0 ? (
            <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
              <Dog className="w-4 h-4" />
              No care events logged yet.
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="px-4 sm:px-5 py-3 flex items-start justify-between gap-3 text-[13px]"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">{l.log_type}</span>
                      <Pill variant="neutral">{l.category}</Pill>
                      {l.cost > 0 && <Pill variant="acc">{formatINR(l.cost)}</Pill>}
                      {l.next_due_date && (
                        <Pill variant="warn">
                          Next: {formatDate(l.next_due_date, { includeYear: true })}
                        </Pill>
                      )}
                    </div>
                    <div className="text-[11px] text-subtle mt-0.5">
                      {formatDate(l.date, { includeYear: true })}
                      {l.time ? ` · ${formatTime12h(l.time)}` : ""}
                      {l.notes ? ` · ${l.notes}` : ""}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    icon
                    variant="ghost"
                    aria-label="Delete care log"
                    onClick={() => handleDeleteLog(l.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={deletePetOpen}
        onClose={() => setDeletePetOpen(false)}
        onConfirm={handleDeletePet}
        title="Delete pet profile"
        body={pet ? `Delete "${pet.name}" and all associated care logs?` : ""}
        confirmLabel="Delete pet"
        destructive
        loading={saving}
      />
    </V2Page>
  );
}
