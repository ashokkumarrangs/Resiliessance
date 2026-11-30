"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Check,
  Trash2,
  Sparkles,
  AlertCircle,
  HelpCircle,
  RotateCcw,
  Tag,
  Calendar,
  DollarSign,
  User,
  Heart,
  Dumbbell,
  Utensils,
  Car,
  Dog,
  CheckSquare,
  Lightbulb,
  CheckCircle2,
  ChevronDown,
  Edit2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { ParsedEventItem, ParsedEventEntity } from "@/lib/ai/gemini";
import { getStoredPasscode } from "./PasscodeModal";
import { SearchableSelect } from "@/components/SearchableSelect";
import { dietService } from "@/lib/services/diet";

interface AiReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  rawInput: string;
  summary: string;
  initialEvents: ParsedEventItem[];
  clarificationQuestion?: string;
  batchId: string;
  modelUsed?: string;
  onUndoSuccess?: () => void;
}

const MODULE_ICONS: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  "finance.expense": { icon: <DollarSign size={16} />, label: "Expense", color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
  "finance.income": { icon: <DollarSign size={16} />, label: "Income", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
  "finance.transfer": { icon: <DollarSign size={16} />, label: "Transfer", color: "text-sky-500 bg-sky-500/10 border-sky-500/20" },
  "habit.log": { icon: <CheckSquare size={16} />, label: "Habit", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20" },
  "workout.log": { icon: <Dumbbell size={16} />, label: "Workout", color: "text-purple-500 bg-purple-500/10 border-purple-500/20" },
  "nutrition.log": { icon: <Utensils size={16} />, label: "Nutrition", color: "text-rose-500 bg-rose-500/10 border-rose-500/20" },
  "people.interaction": { icon: <User size={16} />, label: "People", color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
  "vehicle.fuel": { icon: <Car size={16} />, label: "Fuel Log", color: "text-blue-500 bg-blue-500/10 border-blue-500/20" },
  "pet.log": { icon: <Dog size={16} />, label: "Pet Log", color: "text-orange-500 bg-orange-500/10 border-orange-500/20" },
  "task.add": { icon: <CheckSquare size={16} />, label: "Task", color: "text-cyan-500 bg-cyan-500/10 border-cyan-500/20" },
  "brain.add": { icon: <Lightbulb size={16} />, label: "Second Brain", color: "text-yellow-500 bg-yellow-500/10 border-yellow-500/20" },
};

export function AiReviewModal({
  isOpen,
  onClose,
  rawInput,
  summary,
  initialEvents,
  clarificationQuestion,
  batchId,
  modelUsed = "gemini-3.5-flash-lite",
  onUndoSuccess,
}: AiReviewModalProps) {
  const [events, setEvents] = useState<ParsedEventItem[]>(initialEvents);
  const [userClarification, setUserClarification] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedBatchId, setSavedBatchId] = useState<string | null>(null);
  const [isUndoing, setIsUndoing] = useState(false);
  const [isUndone, setIsUndone] = useState(false);

  // Cascading hierarchy options loaded from database
  const [expenseHistory, setExpenseHistory] = useState<any[]>([]);
  const [accountsList, setAccountsList] = useState<string[]>([]);
  const [vehiclesList, setVehiclesList] = useState<string[]>([]);
  const [petsList, setPetsList] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const fetchDropdownHierarchy = async () => {
      try {
        const [histRes, accsRes, vehRes, petRes] = await Promise.all([
          supabase
            .from("history_expenses")
            .select("type, category, subcategory, particular, vendor")
            .order("id", { ascending: false })
            .limit(2000),
          supabase.from("liquidity").select("account_name").order("account_name"),
          supabase.from("vehicle_config").select("vehicle_name"),
          supabase.from("pet_profile").select("name"),
        ]);
        if (histRes.data) setExpenseHistory(histRes.data);
        if (accsRes.data) setAccountsList(accsRes.data.map((a: any) => a.account_name).filter(Boolean));
        if (vehRes.data) setVehiclesList(vehRes.data.map((v: any) => v.vehicle_name).filter(Boolean));
        if (petRes.data) setPetsList(petRes.data.map((p: any) => p.name).filter(Boolean));
      } catch (e) {
        console.error("Failed to load dropdown hierarchy:", e);
      }
    };
    fetchDropdownHierarchy();
  }, [isOpen]);

  // Collect all new entity proposals across events
  const [newEntities, setNewEntities] = useState<
    (ParsedEventEntity & { id: string; approved: boolean; eventId: string })[]
  >(() => {
    const list: (ParsedEventEntity & { id: string; approved: boolean; eventId: string })[] = [];
    initialEvents.forEach((ev) => {
      (ev.new_entities || []).forEach((ne, idx) => {
        list.push({
          ...ne,
          id: `${ev.id}-ne-${idx}`,
          approved: true, // Default to approved, user can reject or edit
          eventId: ev.id,
        });
      });
    });
    return list;
  });

  if (!isOpen) return null;

  // Inline field updater for an event
  const updateEventField = (eventId: string, fieldKey: string, value: any) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              fields: {
                ...e.fields,
                [fieldKey]: value,
              },
            }
          : e
      )
    );
  };

  // ── Cascading hierarchy generator for an expense event ─────────────────────
  const getCascadingOptionsForEvent = (ev: ParsedEventItem) => {
    const f = ev.fields || {};
    const selectedCategory = (f.category || "").trim();
    const selectedSubcategory = (f.subcategory || "").trim();
    const selectedParticular = (f.particular || "").trim();

    const type = ev.module === "finance.income" ? "Income" : "Expense";
    const typeRows = expenseHistory.filter((h) => h.type === type);

    const categorySeed = type === "Expense" ? ["Vehicle", "Pets", "Transport", "Food", "Bills", "Health"] : ["Income"];
    const categories = Array.from(
      new Set([...categorySeed, ...typeRows.map((h) => h.category).filter(Boolean)])
    );

    let subcategories: string[] = [];
    let particulars: string[] = [];
    let vendors: string[] = [];

    if (selectedCategory) {
      if (type === "Expense" && selectedCategory === "Vehicle") {
        subcategories = vehiclesList;
      } else if (type === "Expense" && selectedCategory === "Pets") {
        subcategories = petsList;
      } else {
        const catMatches = typeRows.filter(
          (h) => (h.category || "").toLowerCase() === selectedCategory.toLowerCase()
        );
        subcategories = Array.from(new Set(catMatches.map((h) => h.subcategory).filter(Boolean)));

        if (selectedSubcategory) {
          const subMatches = catMatches.filter(
            (h) => (h.subcategory || "").toLowerCase() === selectedSubcategory.toLowerCase()
          );
          particulars = Array.from(new Set(subMatches.map((h) => h.particular).filter(Boolean)));

          if (selectedParticular) {
            const partMatches = subMatches.filter(
              (h) => (h.particular || "").toLowerCase() === selectedParticular.toLowerCase()
            );
            vendors = Array.from(new Set(partMatches.map((h) => h.vendor).filter(Boolean)));
          } else {
            vendors = Array.from(new Set(subMatches.map((h) => h.vendor).filter(Boolean)));
          }
        } else {
          particulars = Array.from(new Set(catMatches.map((h) => h.particular).filter(Boolean)));
          vendors = Array.from(new Set(catMatches.map((h) => h.vendor).filter(Boolean)));
        }
      }
    } else {
      subcategories = Array.from(new Set(typeRows.map((h) => h.subcategory).filter(Boolean)));
      particulars = Array.from(new Set(typeRows.map((h) => h.particular).filter(Boolean)));
      vendors = Array.from(new Set(typeRows.map((h) => h.vendor).filter(Boolean)));
    }

    return { categories, subcategories, particulars, vendors };
  };

  const handleCategoryChange = (eventId: string, newCategory: string) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentOpts = getCascadingOptionsForEvent({
          ...ev,
          fields: { ...ev.fields, category: newCategory, subcategory: "", particular: "" },
        });
        const keepSub = currentOpts.subcategories.some(
          (s) => s.toLowerCase() === (ev.fields?.subcategory || "").toLowerCase()
        );
        return {
          ...ev,
          fields: {
            ...ev.fields,
            category: newCategory,
            subcategory: keepSub ? ev.fields.subcategory : "",
            particular: keepSub ? ev.fields.particular : "",
            vendor: keepSub ? ev.fields.vendor : "",
          },
        };
      })
    );
  };

  const handleSubcategoryChange = (eventId: string, newSubcategory: string) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const currentOpts = getCascadingOptionsForEvent({
          ...ev,
          fields: { ...ev.fields, subcategory: newSubcategory, particular: "" },
        });
        const keepPart = currentOpts.particulars.some(
          (p) => p.toLowerCase() === (ev.fields?.particular || "").toLowerCase()
        );
        return {
          ...ev,
          fields: {
            ...ev.fields,
            subcategory: newSubcategory,
            particular: keepPart ? ev.fields.particular : "",
            vendor: keepPart ? ev.fields.vendor : "",
          },
        };
      })
    );
  };

  const removeEvent = (eventId: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setNewEntities((prev) => prev.filter((ne) => ne.eventId !== eventId));
  };

  const toggleNewEntity = (id: string) => {
    setNewEntities((prev) =>
      prev.map((ne) => (ne.id === id ? { ...ne, approved: !ne.approved } : ne))
    );
  };

  const updateNewEntityName = (id: string, name: string) => {
    setNewEntities((prev) =>
      prev.map((ne) => (ne.id === id ? { ...ne, name } : ne))
    );
  };

  // ─── SAVE FUNCTION (Executing through app's DB tables) ──────────────────────
  const handleConfirmAll = async () => {
    if (events.length === 0) {
      toast.error("No entries to save.");
      return;
    }

    setIsSaving(true);
    const createdItems: { table: string; id: string | number }[] = [];

    try {
      // 1. Create approved new entities first
      const approvedNew = newEntities.filter((ne) => ne.approved);
      const entityIdMap = new Map<string, string>(); // name -> id

      for (const ne of approvedNew) {
        if (ne.entity_type === "person") {
          const { data, error } = await supabase
            .from("people")
            .insert([{ name: ne.name, category: "Personal", notes: ne.details || "Added by AI agent" }])
            .select("id")
            .single();
          if (!error && data) {
            createdItems.push({ table: "people", id: data.id });
            entityIdMap.set(`person:${ne.name.toLowerCase()}`, data.id);
          }
        } else if (ne.entity_type === "habit") {
          const { data, error } = await supabase
            .from("habit_config")
            .insert([
              {
                habit_name: ne.name,
                group_name: ne.parent || "General",
                input_type: "binary",
                is_active: true,
              },
            ])
            .select("id")
            .single();
          if (!error && data) {
            createdItems.push({ table: "habit_config", id: data.id });
          }
        } else if (ne.entity_type === "pet") {
          const { data, error } = await supabase
            .from("pet_profile")
            .insert([{ name: ne.name, species: "Pet" }])
            .select("id")
            .single();
          if (!error && data) {
            createdItems.push({ table: "pet_profile", id: data.id });
            entityIdMap.set(`pet:${ne.name.toLowerCase()}`, data.id);
          }
        } else if (ne.entity_type === "vehicle") {
          const { data, error } = await supabase
            .from("vehicle_config")
            .insert([{ vehicle_name: ne.name }])
            .select("id")
            .single();
          if (!error && data) {
            createdItems.push({ table: "vehicle_config", id: data.id });
            entityIdMap.set(`vehicle:${ne.name.toLowerCase()}`, data.id);
          }
        }
      }

      // 2. Save each event entry
      for (const ev of events) {
        const f = ev.fields || {};
        const date = ev.date || new Date().toISOString().split("T")[0];

        switch (ev.module) {
          case "finance.expense": {
            const amount = parseFloat(f.amount) || 0;
            const account = f.account || accountsList[0] || "Cash Wallet";
            const particular = f.particular || f.description || f.subcategory || f.category;
            const vendor = f.vendor || null;
            const nowTime = new Date().toTimeString().slice(0, 5);

            const { data, error } = await supabase
              .from("history_expenses")
              .insert([
                {
                  date,
                  time: nowTime,
                  amount,
                  type: "Expense",
                  category: f.category || "General",
                  subcategory: f.subcategory || null,
                  particular: particular,
                  vendor: vendor,
                  place: "",
                  tags: [],
                  notes: f.description || ev.title,
                  account: account,
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Expense save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "history_expenses", id: data.id });
              // Deduct from account liquidity balance if exists
              try {
                const { data: acc } = await supabase
                  .from("liquidity")
                  .select("balance")
                  .eq("account_name", account)
                  .maybeSingle();
                if (acc) {
                  const newBal = (parseFloat(String(acc.balance)) || 0) - amount;
                  await supabase.from("liquidity").update({ balance: newBal }).eq("account_name", account);
                }
              } catch (e) {
                console.warn("Failed to update balance:", e);
              }
            }
            break;
          }

          case "finance.income": {
            const amount = parseFloat(f.amount) || 0;
            const account = f.account || f.to_account || accountsList[0] || "Cash Wallet";
            const particular = f.particular || f.description || "Income";
            const vendor = f.vendor || null;
            const nowTime = new Date().toTimeString().slice(0, 5);

            const { data, error } = await supabase
              .from("history_expenses")
              .insert([
                {
                  date,
                  time: nowTime,
                  amount,
                  type: "Income",
                  category: f.category || "Income",
                  subcategory: f.subcategory || null,
                  particular: particular,
                  vendor: vendor,
                  place: "",
                  tags: [],
                  notes: f.description || ev.title,
                  account: account,
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Income save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "history_expenses", id: data.id });
              try {
                const { data: acc } = await supabase
                  .from("liquidity")
                  .select("balance")
                  .eq("account_name", account)
                  .maybeSingle();
                if (acc) {
                  const newBal = (parseFloat(String(acc.balance)) || 0) + amount;
                  await supabase.from("liquidity").update({ balance: newBal }).eq("account_name", account);
                }
              } catch (e) {
                console.warn("Failed to update balance:", e);
              }
            }
            break;
          }

          case "finance.transfer": {
            const amount = parseFloat(f.amount) || 0;
            const fromAccount = f.account || accountsList[0] || "Cash Wallet";
            const toAccount = f.to_account || (accountsList.length > 1 ? accountsList[1] : "ICICI Savings");
            const nowTime = new Date().toTimeString().slice(0, 5);

            const { data, error } = await supabase
              .from("history_expenses")
              .insert([
                {
                  date,
                  time: nowTime,
                  amount,
                  type: "Transfer",
                  category: "Transfer",
                  subcategory: toAccount ? `To: ${toAccount}` : "",
                  particular: `Transfer to ${toAccount}`,
                  vendor: "",
                  place: "",
                  tags: ["transfer"],
                  notes: f.description || `Transferred from ${fromAccount} to ${toAccount}`,
                  account: fromAccount,
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Transfer save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "history_expenses", id: data.id });
              try {
                // Deduct from source
                const { data: srcAcc } = await supabase
                  .from("liquidity")
                  .select("balance")
                  .eq("account_name", fromAccount)
                  .maybeSingle();
                if (srcAcc) {
                  const newBal = (parseFloat(String(srcAcc.balance)) || 0) - amount;
                  await supabase.from("liquidity").update({ balance: newBal }).eq("account_name", fromAccount);
                }
                // Add to dest
                if (toAccount) {
                  const { data: dstAcc } = await supabase
                    .from("liquidity")
                    .select("balance")
                    .eq("account_name", toAccount)
                    .maybeSingle();
                  if (dstAcc) {
                    const newBal = (parseFloat(String(dstAcc.balance)) || 0) + amount;
                    await supabase.from("liquidity").update({ balance: newBal }).eq("account_name", toAccount);
                  }
                }
              } catch (e) {
                console.warn("Failed to update transfer balances:", e);
              }
            }
            break;
          }

          case "habit.log": {
            const habitName = f.habit_name || ev.title;
            const val = f.habit_value ?? (f.habit_status === "Skipped" ? "0" : "1");
            const status = f.habit_status || (val === "0" ? "Skipped" : "Success");

            const { data, error } = await supabase
              .from("habit_data")
              .upsert(
                [
                  {
                    date,
                    habit: habitName,
                    value: String(val),
                    status,
                  },
                ],
                { onConflict: "date,habit" }
              )
              .select("id")
              .single();

            if (error) throw new Error(`Habit save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "habit_data", id: data.id });
            }
            break;
          }

          case "workout.log": {
            const { data, error } = await supabase
              .from("workout_log")
              .insert([
                {
                  date,
                  workout_name: f.workout_name || ev.title,
                  reps: f.reps ? parseInt(f.reps) : null,
                  weight: f.weight ? parseFloat(f.weight) : null,
                  duration_minutes: f.duration_minutes ? parseInt(f.duration_minutes) : null,
                  notes: f.notes || null,
                  time: new Date().toTimeString().slice(0, 5),
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Workout save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "workout_log", id: data.id });
            }
            break;
          }

          case "nutrition.log": {
            try {
              const entry = await dietService.addLogEntry({
                date,
                food_name: f.food_name || ev.title,
                meal_type: (f.meal_type as any) || "lunch",
                serving_size: 1,
                serving_unit: "serving",
                quantity: 1,
                calories: f.calories ? parseFloat(f.calories) : 0,
                protein: f.protein ? parseFloat(f.protein) : 0,
                carbs: f.carbs ? parseFloat(f.carbs) : 0,
                fat: f.fat ? parseFloat(f.fat) : 0,
                fiber: 0,
                is_supplement: false,
              });
              if (entry && entry.id) {
                createdItems.push({ table: "diet_logs", id: entry.id });
              }
            } catch (dietErr: any) {
              console.warn("Diet log save warning:", dietErr);
            }
            break;
          }

          case "people.interaction": {
            const personName = f.person_name || "Friend";
            const interactionType = f.interaction_type || "Met";
            const { data, error } = await supabase
              .from("activity_logs")
              .insert([
                {
                  date,
                  activity: `${interactionType} ${personName}`,
                  notes: f.interaction_notes || f.notes || ev.title,
                  people: personName,
                  time: new Date().toTimeString().slice(0, 5),
                  created_at: new Date().toISOString(),
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`People interaction save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "activity_logs", id: data.id });
            }
            break;
          }

          case "task.add": {
            const isSquareShift = f.task_type === "squareshift";
            const targetTable = isSquareShift ? "action_tasks" : "tasks";
            const payload = isSquareShift
              ? {
                  text: f.task_name || ev.title,
                  completed: false,
                  is_today: Boolean(f.is_today),
                  is_high_priority: Boolean(f.is_high_priority),
                  due_date: date,
                }
              : {
                  task: f.task_name || ev.title,
                  status: "Pending",
                  is_today: Boolean(f.is_today),
                  is_high_priority: Boolean(f.is_high_priority),
                  due_date: date,
                };

            const { data, error } = await supabase.from(targetTable).insert([payload]).select("id").single();
            if (error) throw new Error(`Task save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: targetTable, id: data.id });
            }
            break;
          }

          case "vehicle.fuel": {
            const liters = parseFloat(f.liters) || 0;
            const totalCost = parseFloat(f.amount || f.total_cost) || 0;
            const { data, error } = await supabase
              .from("vehicle_fuel_logs")
              .insert([
                {
                  vehicle_id: f.vehicle_id || null,
                  date,
                  time: new Date().toTimeString().slice(0, 5),
                  liters,
                  amount: totalCost,
                  station: f.vendor || "",
                  odometer: f.odometer ? parseInt(f.odometer) : null,
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Vehicle fuel save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "vehicle_fuel_logs", id: data.id });
            }
            break;
          }

          case "pet.log": {
            const cost = parseFloat(f.amount || f.cost) || null;
            const { data, error } = await supabase
              .from("pet_logs")
              .insert([
                {
                  pet_id: f.pet_id || null,
                  date,
                  time: new Date().toTimeString().slice(0, 5),
                  log_type: f.pet_log_type || "General",
                  cost,
                  notes: f.notes || ev.title,
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Pet log save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "pet_logs", id: data.id });
            }
            break;
          }

          case "brain.add": {
            const { data, error } = await supabase
              .from("brain_cards")
              .insert([
                {
                  title: f.note_title || ev.title,
                  body: f.note_body || f.notes || rawInput,
                  type: f.note_type || "fleeting",
                },
              ])
              .select("id")
              .single();

            if (error) throw new Error(`Brain card save failed: ${error.message}`);
            if (data) {
              createdItems.push({ table: "brain_cards", id: data.id });
            }
            break;
          }

          default:
            console.warn("Unrecognized module in save:", ev.module);
        }
      }

      // 3. Record batch log in server table for deterministic undo
      const passcode = getStoredPasscode();
      await fetch("/api/ai/batch-record", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": passcode,
        },
        body: JSON.stringify({
          batchId,
          rawInput,
          summary,
          createdItems,
        }),
      });

      setSavedBatchId(batchId);
      toast.success(`Successfully saved ${events.length} entries!`, {
        duration: 5000,
      });
    } catch (err: any) {
      console.error("Failed to save entries:", err);
      toast.error(err?.message || "Failed to save some entries.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleModalClose = () => {
    if (savedBatchId) {
      window.location.reload();
    } else {
      onClose();
    }
  };

  // ─── UNDO BATCH HANDLER ─────────────────────────────────────────────────────
  const handleUndoBatch = async () => {
    if (!savedBatchId) return;
    setIsUndoing(true);
    try {
      const passcode = getStoredPasscode();
      const res = await fetch("/api/ai/undo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-passcode": passcode,
        },
        body: JSON.stringify({ batchId: savedBatchId }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to undo batch");
      }

      setIsUndone(true);
      toast.success(data.message || "Batch undone! All created entries were removed.");
      if (onUndoSuccess) onUndoSuccess();
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } catch (err: any) {
      toast.error(err?.message || "Failed to undo batch.");
    } finally {
      setIsUndoing(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[250] bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={handleModalClose}
      />

      {/* Main Review Dialog */}
      <div className="fixed inset-x-3 bottom-3 top-10 sm:top-14 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[260] w-auto sm:w-[620px] md:w-[700px] bg-card border border-border rounded-3xl shadow-zenith flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black tracking-tight text-foreground">Review & Confirm</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  {modelUsed}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium truncate max-w-[320px] sm:max-w-md">
                {summary || "Review extracted actions before saving"}
              </p>
            </div>
          </div>
          <button
            onClick={handleModalClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Post-save Undo Banner */}
          {savedBatchId && (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={20} className="shrink-0" />
                <div>
                  <p className="text-xs font-black">All {events.length} entries saved successfully!</p>
                  <p className="text-[11px] opacity-80">Made a mistake? You can undo this entire voice note.</p>
                </div>
              </div>
              <button
                disabled={isUndoing || isUndone}
                onClick={handleUndoBatch}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  isUndone
                    ? "bg-muted text-muted-foreground"
                    : "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm"
                }`}
              >
                <RotateCcw size={13} className={isUndoing ? "animate-spin" : ""} />
                {isUndone ? "Batch Undone" : isUndoing ? "Undoing..." : "Undo this batch"}
              </button>
            </div>
          )}

          {/* Original transcript box */}
          <div className="p-3 rounded-2xl bg-muted/40 border border-border/60">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
              Your voice / typed note:
            </p>
            <p className="text-xs font-medium text-foreground leading-relaxed italic">
              "{rawInput}"
            </p>
          </div>

          {/* Clarification banner (max 1 short question if ambiguous) */}
          {clarificationQuestion && !savedBatchId && (
            <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/20 space-y-2">
              <div className="flex items-start gap-2">
                <HelpCircle size={16} className="text-primary shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-bold text-primary">Clarifying Question</p>
                  <p className="text-xs text-foreground mt-0.5 leading-relaxed">{clarificationQuestion}</p>
                </div>
              </div>
              <input
                type="text"
                value={userClarification}
                onChange={(e) => setUserClarification(e.target.value)}
                placeholder="Optional quick clarification..."
                className="w-full px-3 py-1.5 bg-background border border-primary/30 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground/60"
              />
            </div>
          )}

          {/* Proposed "NEW" items section (categories, people, habits, etc.) */}
          {newEntities.length > 0 && !savedBatchId && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 px-1">
                <Sparkles size={14} className="text-primary" />
                <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Proposed New Items ({newEntities.length})
                </h3>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {newEntities.map((ne) => (
                  <div
                    key={ne.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      ne.approved
                        ? "bg-primary/5 border-primary/30"
                        : "bg-muted/30 border-dashed border-border opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary text-primary-foreground">
                          New {ne.entity_type}
                        </span>
                        {ne.parent && (
                          <span className="text-[10px] text-muted-foreground">in {ne.parent}</span>
                        )}
                      </div>
                      <button
                        onClick={() => toggleNewEntity(ne.id)}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-lg transition-colors cursor-pointer ${
                          ne.approved
                            ? "bg-primary/20 text-primary hover:bg-primary/30"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {ne.approved ? "Approved" : "Rejected"}
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={ne.name}
                        disabled={!ne.approved}
                        onChange={(e) => updateNewEntityName(ne.id, e.target.value)}
                        className="flex-1 bg-background border border-border rounded-lg px-2 py-1 text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Event Cards Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Entries to Create ({events.length})
              </h3>
              <span className="text-[11px] text-muted-foreground">Editable inline</span>
            </div>

            {events.length === 0 ? (
              <div className="text-center py-10 bg-muted/20 rounded-2xl border border-dashed border-border">
                <p className="text-xs text-muted-foreground font-medium">No entries left to save.</p>
              </div>
            ) : (
              events.map((ev) => {
                const meta = MODULE_ICONS[ev.module] || {
                  icon: <Tag size={16} />,
                  label: ev.module,
                  color: "text-muted-foreground bg-muted border-border",
                };

                const f = ev.fields || {};

                return (
                  <div
                    key={ev.id}
                    className="p-4 rounded-2xl bg-card border border-border shadow-sm hover:border-primary/40 transition-all space-y-3"
                  >
                    {/* Card Top: Module Badge, Confidence & Delete */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-black border ${meta.color}`}
                        >
                          {meta.icon}
                          {meta.label}
                        </span>

                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            ev.confidence === "high"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : ev.confidence === "medium"
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {ev.confidence} confidence
                        </span>
                      </div>

                      {!savedBatchId && (
                        <button
                          onClick={() => removeEvent(ev.id)}
                          className="w-7 h-7 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 flex items-center justify-center transition-colors cursor-pointer"
                          title="Remove this entry"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    {/* Warning Notice if defaulted/uncertain */}
                    {ev.warning && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg">
                        <AlertCircle size={13} className="shrink-0" />
                        <span>{ev.warning}</span>
                      </div>
                    )}

                    {/* Inline Editable Fields Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {/* Date */}
                      <div>
                        <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                          Date
                        </label>
                        <input
                          type="date"
                          value={ev.date || ""}
                          disabled={Boolean(savedBatchId)}
                          onChange={(e) =>
                            setEvents((prev) =>
                              prev.map((item) =>
                                item.id === ev.id ? { ...item, date: e.target.value } : item
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                      </div>

                      {/* Finance specific */}
                      {ev.module.startsWith("finance.") && (() => {
                        const cascaded = getCascadingOptionsForEvent(ev);
                        return (
                          <>
                            <div>
                              <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                                Amount (₹)
                              </label>
                              <input
                                type="number"
                                value={f.amount ?? ""}
                                disabled={Boolean(savedBatchId)}
                                onChange={(e) => updateEventField(ev.id, "amount", e.target.value)}
                                placeholder="0"
                                className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary h-8"
                              />
                            </div>

                            <div>
                              <SearchableSelect
                                compact
                                label="Category"
                                value={f.category ?? ""}
                                options={cascaded.categories}
                                onChange={(val) => handleCategoryChange(ev.id, val)}
                                placeholder="Category"
                              />
                            </div>

                            <div>
                              <SearchableSelect
                                compact
                                label="Subcategory"
                                value={f.subcategory ?? ""}
                                options={cascaded.subcategories}
                                onChange={(val) => handleSubcategoryChange(ev.id, val)}
                                placeholder="Subcategory"
                              />
                            </div>

                            <div>
                              <SearchableSelect
                                compact
                                label="Particular"
                                value={f.particular ?? f.description ?? ""}
                                options={cascaded.particulars}
                                onChange={(val) => updateEventField(ev.id, "particular", val)}
                                placeholder="Particular"
                              />
                            </div>

                            <div>
                              <SearchableSelect
                                compact
                                label="Vendor / Shop"
                                value={f.vendor ?? ""}
                                options={cascaded.vendors}
                                onChange={(val) => updateEventField(ev.id, "vendor", val)}
                                placeholder="Vendor"
                              />
                            </div>

                            <div>
                              <SearchableSelect
                                compact
                                label="Account"
                                value={f.account ?? ""}
                                options={accountsList.length > 0 ? accountsList : ["Primary Bank", "Cash", "Credit Card"]}
                                onChange={(val) => updateEventField(ev.id, "account", val)}
                                placeholder="Account"
                              />
                            </div>
                          </>
                        );
                      })()}

                      {/* Habit specific */}
                      {ev.module === "habit.log" && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Habit Name
                            </label>
                            <input
                              type="text"
                              value={f.habit_name ?? ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "habit_name", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Status
                            </label>
                            <select
                              value={f.habit_status ?? "Success"}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "habit_status", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              <option value="Success">Success (Done)</option>
                              <option value="Skipped">Skipped</option>
                              <option value="Failed">Failed</option>
                              <option value="Joker">Joker</option>
                            </select>
                          </div>
                        </>
                      )}

                      {/* Workout specific */}
                      {ev.module === "workout.log" && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Exercise
                            </label>
                            <input
                              type="text"
                              value={f.workout_name ?? ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "workout_name", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Reps / Weight (kg)
                            </label>
                            <div className="flex gap-1">
                              <input
                                type="number"
                                placeholder="Reps"
                                value={f.reps ?? ""}
                                disabled={Boolean(savedBatchId)}
                                onChange={(e) => updateEventField(ev.id, "reps", e.target.value)}
                                className="w-1/2 px-2 py-1.5 bg-muted/60 border border-border rounded-xl focus:outline-none"
                              />
                              <input
                                type="number"
                                placeholder="kg"
                                value={f.weight ?? ""}
                                disabled={Boolean(savedBatchId)}
                                onChange={(e) => updateEventField(ev.id, "weight", e.target.value)}
                                className="w-1/2 px-2 py-1.5 bg-muted/60 border border-border rounded-xl focus:outline-none"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {/* Nutrition specific */}
                      {ev.module === "nutrition.log" && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Food Item
                            </label>
                            <input
                              type="text"
                              value={f.food_name ?? ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "food_name", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Meal
                            </label>
                            <select
                              value={f.meal_type ?? "lunch"}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "meal_type", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-medium focus:outline-none focus:ring-1 focus:ring-primary capitalize"
                            >
                              <option value="breakfast">Breakfast</option>
                              <option value="lunch">Lunch</option>
                              <option value="dinner">Dinner</option>
                              <option value="snack">Snack</option>
                            </select>
                          </div>
                        </>
                      )}

                      {/* People specific */}
                      {ev.module === "people.interaction" && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Person Name
                            </label>
                            <input
                              type="text"
                              value={f.person_name ?? ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "person_name", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Interaction
                            </label>
                            <input
                              type="text"
                              value={f.interaction_type ?? "Met"}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "interaction_type", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        </>
                      )}

                      {/* Pet specific */}
                      {ev.module === "pet.log" && (
                        <>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Log Type
                            </label>
                            <input
                              type="text"
                              value={f.pet_log_type ?? "Vaccination"}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "pet_log_type", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Cost (₹)
                            </label>
                            <input
                              type="number"
                              value={f.amount || f.cost || ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "amount", e.target.value)}
                              placeholder="0"
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        </>
                      )}

                      {/* Task specific */}
                      {ev.module === "task.add" && (
                        <>
                          <div className="col-span-2">
                            <label className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5 block">
                              Task
                            </label>
                            <input
                              type="text"
                              value={f.task_name ?? ""}
                              disabled={Boolean(savedBatchId)}
                              onChange={(e) => updateEventField(ev.id, "task_name", e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-muted/60 border border-border rounded-xl font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-border bg-muted/30 flex items-center justify-between gap-3">
          <button
            onClick={handleModalClose}
            className="px-4 py-2.5 rounded-xl border border-border text-xs font-bold text-muted-foreground hover:bg-muted transition-colors cursor-pointer"
          >
            {savedBatchId ? "Close" : "Cancel all"}
          </button>

          {!savedBatchId && (
            <button
              disabled={isSaving || events.length === 0}
              onClick={handleConfirmAll}
              className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Check size={16} />
              {isSaving ? "Saving entries..." : `Confirm & Save all (${events.length})`}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
