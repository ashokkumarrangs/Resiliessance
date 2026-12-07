"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  Banner,
  Button,
  Card,
  Chip,
  Combobox,
  ConfirmDialog,
  DateInput,
  Field,
  Input,
  MoneyInput,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Switch,
  Textarea,
  Tile,
  TimeInput,
  v2Toast,
} from "@/components/v2/ui";
import {
  PET_CARE_PRESETS,
  TxnRow,
  TxnType,
  useTransactionOptions,
} from "@/hooks/v2/useTransactions";
import { formatINR, formatNumber, todayISO } from "@/lib/v2/format";

export interface TransactionDrawerProps {
  open: boolean;
  onClose: () => void;
  initialType?: TxnType;
  editingRow?: TxnRow | null;
  defaultAccount?: string;
  onSaved?: () => void;
}

export function TransactionDrawer({
  open,
  onClose,
  initialType = "Expense",
  editingRow = null,
  defaultAccount,
  onSaved,
}: TransactionDrawerProps) {
  const {
    accounts,
    history,
    vehicles,
    pets,
    loaded,
    reload,
    saveTransaction,
    deleteTransaction,
  } = useTransactionOptions();

  const [type, setType] = useState<TxnType>(initialType);
  const [amount, setAmount] = useState<number | "">("");
  const [account, setAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("12:00");
  const [category, setCategory] = useState("");
  const [subcategory, setSubcategory] = useState("");
  const [particular, setParticular] = useState("");
  const [vendor, setVendor] = useState("");
  const [place, setPlace] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [notes, setNotes] = useState("");

  // Vehicle block
  const [vehicleId, setVehicleId] = useState("");
  const [odometer, setOdometer] = useState("");
  const [liters, setLiters] = useState("");
  const [station, setStation] = useState("");
  const [fullTank, setFullTank] = useState(true);

  // Pet block
  const [petId, setPetId] = useState("");
  const [petCategory, setPetCategory] = useState("Wellness");
  const [petLogType, setPetLogType] = useState("");
  const [petNextDue, setPetNextDue] = useState("");
  const [petNotes, setPetNotes] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bannerError, setBannerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Reset / prefill when drawer opens
  useEffect(() => {
    if (!open) return;
    setErrors({});
    setBannerError("");

    if (editingRow) {
      setType(editingRow.type);
      setAmount(editingRow.amount);
      setAccount(editingRow.account);
      setToAccount(
        editingRow.type === "Transfer"
          ? (editingRow.subcategory || "").replace(/^To:\s*/, "")
          : ""
      );
      setDate(editingRow.date);
      setTime(editingRow.time || "12:00");
      setCategory(editingRow.category || "");
      setSubcategory(editingRow.subcategory || "");
      setParticular(editingRow.particular || "");
      setVendor(editingRow.vendor || "");
      setPlace(editingRow.place || "");
      setTags(editingRow.tags || []);
      setNotes(editingRow.notes || "");
      return;
    }

    const now = new Date();
    setType(initialType);
    setAmount("");
    setDate(todayISO());
    setTime(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setNotes("");
    setTags([]);
    setOdometer("");
    setLiters("");
    setStation("");
    setFullTank(true);
    setPetLogType("");
    setPetNextDue("");
    setPetNotes("");
  }, [open, editingRow, initialType]);

  // Prefill last transaction of same type once loaded (only for new entries)
  useEffect(() => {
    if (!open || editingRow || !loaded) return;
    const last = history.find((h) => h.type === type);
    if (last) {
      setAccount(defaultAccount || last.account || accounts[0]?.account_name || "");
      setCategory(type === "Transfer" ? "Transfer" : last.category || "");
      setSubcategory(type === "Transfer" ? "" : last.subcategory || "");
      setParticular(type === "Transfer" ? "" : last.particular || "");
      setVendor(type === "Transfer" ? "" : last.vendor || "");
      setPlace(type === "Transfer" ? "" : last.place || "");
    } else {
      setAccount(defaultAccount || accounts[0]?.account_name || "");
      setCategory("");
      setSubcategory("");
      setParticular("");
      setVendor("");
      setPlace("");
    }
    if (type === "Transfer") {
      const firstOther = accounts.find(
        (a) => a.account_name !== (defaultAccount || last?.account || accounts[0]?.account_name)
      );
      setToAccount(firstOther?.account_name || "");
    }
  }, [open, editingRow, loaded, type, history, accounts, defaultAccount]);

  useEffect(() => {
    if (vehicles.length > 0 && !vehicleId) setVehicleId(vehicles[0].id);
    if (pets.length > 0 && !petId) setPetId(pets[0].id);
  }, [vehicles, pets, vehicleId, petId]);

  const linkedModule = useMemo(() => {
    if (editingRow || type !== "Expense") return null;
    const cat = category.trim().toLowerCase();
    const sub = subcategory.trim().toLowerCase();
    if (cat === "vehicle" || cat === "vehicles" || sub === "fuel" || sub === "service") {
      return "vehicle";
    }
    if (cat === "pet" || cat === "pets") {
      return "pet";
    }
    return null;
  }, [editingRow, type, category, subcategory]);

  // Cascading suggestions from history
  const suggestions = useMemo(() => {
    const typeHist = history.filter((h) => h.type === type);
    const catSeed = type === "Expense" ? ["Vehicle", "Pets"] : [];
    const categories = Array.from(
      new Set([...catSeed, ...typeHist.map((h) => h.category).filter(Boolean)])
    );

    const catMatches = category
      ? typeHist.filter((h) => h.category === category)
      : typeHist;
    const subcategories = Array.from(
      new Set(catMatches.map((h) => h.subcategory).filter(Boolean) as string[])
    );

    const subMatches = subcategory
      ? catMatches.filter((h) => h.subcategory === subcategory)
      : catMatches;
    const particulars = Array.from(
      new Set(subMatches.map((h) => h.particular).filter(Boolean) as string[])
    );

    const partMatches = particular
      ? subMatches.filter((h) => h.particular === particular)
      : subMatches;
    const vendors = Array.from(
      new Set(partMatches.map((h) => h.vendor).filter(Boolean) as string[])
    );
    const places = Array.from(
      new Set(typeHist.map((h) => h.place).filter(Boolean) as string[])
    );

    return { categories, subcategories, particulars, vendors, places };
  }, [history, type, category, subcategory, particular]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) || null,
    [vehicles, vehicleId]
  );

  // Live mileage preview tiles
  const liveMileage = useMemo(() => {
    if (!selectedVehicle) return { trip: null as number | null, full: null as number | null };
    const odoNum = parseFloat(odometer);
    const litNum = parseFloat(liters);
    if (Number.isNaN(odoNum) || Number.isNaN(litNum) || litNum <= 0) {
      return { trip: null, full: null };
    }
    const prevOdo = selectedVehicle.lastOdometer || 0;
    const tripDist = odoNum - prevOdo;
    const trip = tripDist > 0 ? Number((tripDist / litNum).toFixed(1)) : null;

    let full: number | null = null;
    if (fullTank && selectedVehicle.lastFullTankOdo !== null) {
      const ftDist = odoNum - selectedVehicle.lastFullTankOdo;
      const totalL = (selectedVehicle.intermediateLitersSinceFullTank || 0) + litNum;
      full = ftDist > 0 && totalL > 0 ? Number((ftDist / totalL).toFixed(1)) : null;
    }
    return { trip, full };
  }, [selectedVehicle, odometer, liters, fullTank]);

  function clearErr(key: string) {
    if (errors[key]) {
      setErrors((e) => {
        const next = { ...e };
        delete next[key];
        return next;
      });
    }
    if (bannerError) setBannerError("");
  }

  async function handleSave() {
    const nextErr: Record<string, string> = {};
    const numAmt = typeof amount === "number" ? amount : Number(amount);
    if (!numAmt || Number.isNaN(numAmt) || numAmt <= 0) {
      nextErr.amount = "Enter an amount greater than zero.";
    }
    if (!account) nextErr.account = "Choose an account.";
    if (type === "Transfer") {
      if (!toAccount) nextErr.toAccount = "Choose a destination account.";
      else if (toAccount === account) nextErr.toAccount = "Choose a different account.";
    } else if (!category.trim()) {
      nextErr.category = "Enter a category.";
    }

    if (linkedModule === "vehicle") {
      if (!vehicleId) nextErr.vehicleId = "Choose a vehicle.";
      const odoNum = parseFloat(odometer);
      const prevOdo = selectedVehicle?.lastOdometer || 0;
      if (Number.isNaN(odoNum) || odoNum <= 0) {
        nextErr.odometer = "Enter the odometer reading.";
      } else if (odoNum < prevOdo && prevOdo !== 0) {
        nextErr.odometer = `Odometer can’t be lower than the last reading (${formatNumber(prevOdo)} km).`;
      }
      const litNum = parseFloat(liters);
      if (Number.isNaN(litNum) || litNum <= 0) {
        nextErr.liters = "Enter litres filled.";
      }
    }

    if (linkedModule === "pet") {
      if (!petId) nextErr.petId = "Choose a pet.";
      if (!petLogType.trim()) nextErr.petLogType = "Enter a care type.";
      if (!petNextDue) nextErr.petNextDue = "Pick the next due date.";
    }

    if (Object.keys(nextErr).length > 0) {
      setErrors(nextErr);
      return;
    }

    setSaving(true);
    setBannerError("");
    try {
      const { toastMessage, undo } = await saveTransaction({
        id: editingRow?.id,
        prevRow: editingRow || undefined,
        type,
        date,
        time,
        amount: numAmt,
        account,
        to_account: type === "Transfer" ? toAccount : undefined,
        category,
        subcategory,
        particular,
        vendor,
        place,
        tags,
        notes,
        vehicleFuel:
          linkedModule === "vehicle"
            ? {
                vehicle_id: vehicleId,
                odometer: parseFloat(odometer),
                liters: parseFloat(liters),
                station,
                full_tank: fullTank,
              }
            : undefined,
        petCare:
          linkedModule === "pet"
            ? {
                pet_id: petId,
                pet_category: petCategory,
                pet_log_type: petLogType,
                pet_next_due_date: petNextDue,
                pet_notes: petNotes,
              }
            : undefined,
      });

      await reload();
      onSaved?.();
      onClose();
      v2Toast.success(toastMessage, async () => {
        await undo();
        await reload();
        onSaved?.();
        v2Toast.info("Transaction reverted");
      });
    } catch {
      setBannerError("Couldn’t save. Nothing was changed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingRow) return;
    setSaving(true);
    try {
      await deleteTransaction(editingRow);
      setConfirmDeleteOpen(false);
      await reload();
      onSaved?.();
      onClose();
      v2Toast.success("Transaction deleted");
    } catch {
      setBannerError("Couldn’t delete. Nothing was changed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        variant="drawer"
        maxWidth={520}
        tall
        title={editingRow ? "Edit transaction" : "New transaction"}
        footer={
          <div className="w-full flex items-center justify-between gap-2">
            <div>
              {editingRow && (
                <Button
                  variant="danger-soft"
                  onClick={() => setConfirmDeleteOpen(true)}
                >
                  Delete
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button variant="primary" loading={saving} onClick={handleSave}>
                Save
              </Button>
            </div>
          </div>
        }
      >
        {bannerError && <Banner variant="err">{bannerError}</Banner>}

        <SegmentedControl
          full
          value={type}
          onChange={(next) => setType(next)}
          options={[
            { value: "Expense", label: "Expense" },
            { value: "Income", label: "Income" },
            { value: "Transfer", label: "Transfer" },
          ]}
        />

        <Field label="Amount" required error={errors.amount}>
          <MoneyInput
            inputSize="lg"
            value={amount}
            onValueChange={(v) => {
              setAmount(v);
              clearErr("amount");
            }}
            error={Boolean(errors.amount)}
            data-autofocus
          />
        </Field>

        <Field
          label={type === "Income" ? "To account" : "From account"}
          required
          error={errors.account}
        >
          <Select
            value={account}
            error={Boolean(errors.account)}
            onChange={(e) => {
              setAccount(e.target.value);
              clearErr("account");
            }}
          >
            <option value="">Choose account…</option>
            {accounts.map((a) => (
              <option key={a.account_name} value={a.account_name}>
                {a.account_name} · {formatINR(a.balance)}
              </option>
            ))}
          </Select>
        </Field>

        {type === "Transfer" && (
          <Field label="To account" required error={errors.toAccount}>
            <Select
              value={toAccount}
              error={Boolean(errors.toAccount)}
              onChange={(e) => {
                setToAccount(e.target.value);
                clearErr("toAccount");
              }}
            >
              <option value="">Choose destination account…</option>
              {accounts.map((a) => (
                <option key={a.account_name} value={a.account_name}>
                  {a.account_name} · {formatINR(a.balance)}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" required>
            <DateInput
              value={date}
              maxToday
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
          <Field label="Time" required>
            <TimeInput value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>

        {type === "Transfer" ? (
          <p className="rs-xs text-subtle">
            Category is set to Transfer · To: {toAccount || "—"}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Category" required error={errors.category}>
                <Combobox
                  value={category}
                  onChange={(v) => {
                    setCategory(v);
                    clearErr("category");
                  }}
                  options={suggestions.categories}
                  placeholder="Food, Transport…"
                  error={Boolean(errors.category)}
                />
              </Field>
              <Field label="Subcategory">
                <Combobox
                  value={subcategory}
                  onChange={setSubcategory}
                  options={suggestions.subcategories}
                  placeholder="Lunch, Fuel…"
                />
              </Field>
            </div>

            <Field label="Particular">
              <Combobox
                value={particular}
                onChange={setParticular}
                options={suggestions.particulars}
                placeholder="What was it for?"
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Vendor">
                <Combobox
                  value={vendor}
                  onChange={setVendor}
                  options={suggestions.vendors}
                  placeholder="Merchant or store"
                />
              </Field>
              <Field label="Place">
                <Combobox
                  value={place}
                  onChange={setPlace}
                  options={suggestions.places}
                  placeholder="Neighbourhood or city"
                />
              </Field>
            </div>
          </>
        )}

        {/* Contextual Vehicle Fuel Block */}
        {linkedModule === "vehicle" && (
          <Card flat className="flex flex-col gap-3 animate-[rs-pop_180ms_var(--rs-ease)]">
            <span className="rs-cap">Fuel log</span>
            <Field label="Vehicle" required error={errors.vehicleId}>
              <Select
                value={vehicleId}
                error={Boolean(errors.vehicleId)}
                onChange={(e) => {
                  setVehicleId(e.target.value);
                  clearErr("vehicleId");
                }}
              >
                <option value="">Choose vehicle…</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vehicle_name}
                    {v.registration_number ? ` · ${v.registration_number}` : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Odometer (km)"
                required
                error={errors.odometer}
                hint={
                  selectedVehicle
                    ? `Last reading ${formatNumber(selectedVehicle.lastOdometer)} km`
                    : undefined
                }
              >
                <Input
                  type="number"
                  value={odometer}
                  error={Boolean(errors.odometer)}
                  onChange={(e) => {
                    setOdometer(e.target.value);
                    clearErr("odometer");
                  }}
                />
              </Field>
              <Field label="Litres" required error={errors.liters}>
                <Input
                  type="number"
                  step="0.01"
                  value={liters}
                  error={Boolean(errors.liters)}
                  onChange={(e) => {
                    setLiters(e.target.value);
                    clearErr("liters");
                  }}
                />
              </Field>
            </div>
            <Field label="Station">
              <Input
                value={station}
                onChange={(e) => setStation(e.target.value)}
                placeholder="Shell, IndianOil…"
              />
            </Field>
            <Switch checked={fullTank} onCheckedChange={setFullTank} label="Full tank" />
            {(liveMileage.trip !== null || liveMileage.full !== null) && (
              <div className="grid grid-cols-2 gap-2">
                <Tile>
                  <div className="rs-xs text-subtle">Trip</div>
                  <div className="rs-num-md text-ink">
                    {liveMileage.trip !== null ? `${liveMileage.trip} km/L` : "—"}
                  </div>
                </Tile>
                <Tile>
                  <div className="rs-xs text-subtle">Full-tank</div>
                  <div className="rs-num-md text-ink">
                    {liveMileage.full !== null ? `${liveMileage.full} km/L` : "—"}
                  </div>
                </Tile>
              </div>
            )}
          </Card>
        )}

        {/* Contextual Pet Block */}
        {linkedModule === "pet" && (
          <Card flat className="flex flex-col gap-3 animate-[rs-pop_180ms_var(--rs-ease)]">
            <span className="rs-cap">Pet care log</span>
            <Field label="Pet" required error={errors.petId}>
              <Select
                value={petId}
                error={Boolean(errors.petId)}
                onChange={(e) => {
                  setPetId(e.target.value);
                  clearErr("petId");
                }}
              >
                <option value="">Choose pet…</option>
                {pets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Care category" required>
              <SegmentedControl
                full
                value={petCategory}
                onChange={setPetCategory}
                options={["Grooming", "Activities", "Wellness", "Training", "Supplies"].map(
                  (c) => ({ value: c, label: c })
                )}
              />
            </Field>
            <Field label="Log type" required error={errors.petLogType}>
              <Combobox
                value={petLogType}
                onChange={(v) => {
                  setPetLogType(v);
                  clearErr("petLogType");
                }}
                options={PET_CARE_PRESETS[petCategory] || []}
                placeholder="Vaccination, Bath…"
                error={Boolean(errors.petLogType)}
              />
            </Field>
            <Field label="Next due date" required error={errors.petNextDue}>
              <DateInput
                value={petNextDue}
                error={Boolean(errors.petNextDue)}
                onChange={(e) => {
                  setPetNextDue(e.target.value);
                  clearErr("petNextDue");
                }}
              />
            </Field>
            <Field label="Pet notes">
              <Textarea
                value={petNotes}
                onChange={(e) => setPetNotes(e.target.value)}
                className="min-h-[60px]"
              />
            </Field>
          </Card>
        )}

        <Field label="Tags" hint="Press Enter to add a tag.">
          <Input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const t = tagInput.trim().toLowerCase();
                if (t && !tags.includes(t)) setTags([...tags, t]);
                setTagInput("");
              }
            }}
            placeholder="Add tag…"
          />
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.map((t) => (
                <Chip
                  key={t}
                  size="sm"
                  selected
                  onClick={() => setTags(tags.filter((x) => x !== t))}
                >
                  <span>{t}</span>
                  <X className="w-3 h-3" strokeWidth={2} />
                </Chip>
              ))}
            </div>
          )}
        </Field>

        <Field label="Notes">
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes…"
            className="min-h-[68px]"
          />
        </Field>
      </ResponsiveModal>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        destructive
        loading={saving}
        title="Delete transaction?"
        body="This removes the transaction and restores the account balance."
        confirmLabel="Delete"
      />
    </>
  );
}
