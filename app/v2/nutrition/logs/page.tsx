"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Apple,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Plus,
  Trash2,
  Utensils,
} from "lucide-react";
import {
  dietService,
  DietLogEntry,
  DietTarget,
  FoodLibraryItem,
  MealCombo,
} from "@/lib/services/diet";
import {
  Button,
  Card,
  CardHeader,
  DateInput,
  Field,
  Input,
  KpiTile,
  Pill,
  ProgressBar,
  ResponsiveModal,
  SegmentedControl,
  Select,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { NutritionRouteTabs } from "@/components/v2/rs/NutritionNav";
import { addDaysISO, formatWeekdayDate, todayISO } from "@/lib/v2/format";

const MEALS: Array<{ key: DietLogEntry["meal_type"]; label: string }> = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "snack", label: "Snacks" },
  { key: "supplement", label: "Supplements" },
];

function NutritionLogsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedDate = searchParams.get("date") || todayISO();

  const setSelectedDate = (nextDate: string) => {
    const p = new URLSearchParams(searchParams.toString());
    p.set("date", nextDate);
    router.push(`/v2/nutrition/logs?${p.toString()}`);
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [target, setTarget] = useState<DietTarget>({
    calories: 2000,
    protein: 130,
    carbs: 220,
    fat: 65,
    fiber: 25,
    water_goal: 3000,
  });
  const [foods, setFoods] = useState<FoodLibraryItem[]>([]);
  const [combos, setCombos] = useState<MealCombo[]>([]);
  const [logs, setLogs] = useState<DietLogEntry[]>([]);
  const [waterMl, setWaterMl] = useState(0);
  const [workoutBurn, setWorkoutBurn] = useState(0);

  // Add entry modal
  const [modalOpen, setModalOpen] = useState(false);
  const [entryMode, setEntryMode] = useState<"library" | "manual" | "combo">("library");
  const [mealType, setMealType] = useState<DietLogEntry["meal_type"]>("breakfast");
  const [searchQ, setSearchQ] = useState("");
  const [selectedFoodId, setSelectedFoodId] = useState("");
  const [qty, setQty] = useState("1");
  const [selectedComboId, setSelectedComboId] = useState("");

  const [manualName, setManualName] = useState("");
  const [manualCal, setManualCal] = useState("");
  const [manualProt, setManualProt] = useState("");
  const [manualCarb, setManualCarb] = useState("");
  const [manualFat, setManualFat] = useState("");
  const [manualFib, setManualFib] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchDay = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [t, lib, cList, dayLogs, water, burn] = await Promise.all([
        dietService.getTarget(),
        dietService.getFoodLibrary(),
        dietService.getCombos(),
        dietService.getLogsForDate(selectedDate),
        dietService.getWaterLogForDate(selectedDate),
        dietService.getWorkoutBurnForDate(selectedDate),
      ]);
      setTarget(t);
      setFoods(lib);
      setCombos(cList);
      setLogs(dayLogs);
      setWaterMl(water);
      setWorkoutBurn(burn);
    } catch {
      setError(true);
      v2Toast.error("Could not load nutrition logs");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchDay();
  }, [fetchDay]);

  const totals = useMemo(() => {
    let calories = 0;
    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let fiber = 0;
    logs.forEach((l) => {
      const q = l.quantity || 1;
      calories += (l.calories || 0) * q;
      protein += (l.protein || 0) * q;
      carbs += (l.carbs || 0) * q;
      fat += (l.fat || 0) * q;
      fiber += (l.fiber || 0) * q;
    });
    return {
      calories: Math.round(calories),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fat: Math.round(fat * 10) / 10,
      fiber: Math.round(fiber * 10) / 10,
    };
  }, [logs]);

  const addWater = async (deltaMl: number) => {
    const next = Math.max(0, waterMl + deltaMl);
    setWaterMl(next);
    await dietService.saveWaterLog(selectedDate, next);
    v2Toast.success(deltaMl > 0 ? `Added ${deltaMl} ml water` : "Updated water");
  };

  const filteredFoods = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    return q ? foods.filter((f) => f.name.toLowerCase().includes(q)) : foods;
  }, [foods, searchQ]);

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const q = Math.max(0.1, parseFloat(qty) || 1);
      if (entryMode === "library") {
        const food = foods.find((f) => f.id === selectedFoodId) || filteredFoods[0];
        if (!food) {
          v2Toast.error("Choose a food from the library");
          setSaving(false);
          return;
        }
        await dietService.addLogEntry({
          date: selectedDate,
          meal_type: mealType,
          food_name: food.name,
          serving_size: food.serving_size,
          serving_unit: food.serving_unit,
          quantity: q,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          fiber: food.fiber,
          is_supplement: mealType === "supplement",
        });
      } else if (entryMode === "combo") {
        const combo = combos.find((c) => c.id === selectedComboId) || combos[0];
        if (!combo) {
          v2Toast.error("Select a meal combo");
          setSaving(false);
          return;
        }
        for (const item of combo.items) {
          const food = foods.find((f) => f.id === item.food_id);
          if (!food) continue;
          await dietService.addLogEntry({
            date: selectedDate,
            meal_type: mealType,
            food_name: food.name,
            serving_size: food.serving_size,
            serving_unit: food.serving_unit,
            quantity: item.quantity * q,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            fiber: food.fiber,
            is_supplement: mealType === "supplement",
          });
        }
      } else {
        if (!manualName.trim()) {
          v2Toast.error("Enter a food or supplement name");
          setSaving(false);
          return;
        }
        await dietService.addLogEntry({
          date: selectedDate,
          meal_type: mealType,
          food_name: manualName.trim(),
          serving_size: 1,
          serving_unit: "serving",
          quantity: q,
          calories: parseFloat(manualCal) || 0,
          protein: parseFloat(manualProt) || 0,
          carbs: parseFloat(manualCarb) || 0,
          fat: parseFloat(manualFat) || 0,
          fiber: parseFloat(manualFib) || 0,
          is_supplement: mealType === "supplement",
        });
      }

      v2Toast.success("Logged to nutrition day");
      setModalOpen(false);
      setManualName("");
      setManualCal("");
      setManualProt("");
      setManualCarb("");
      setManualFat("");
      setManualFib("");
      await fetchDay();
    } catch {
      v2Toast.error("Could not log food entry");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    await dietService.deleteLogEntry(id);
    v2Toast.success("Entry removed");
    await fetchDay();
  };

  const calPct =
    target.calories > 0 ? Math.min(100, Math.round((totals.calories / target.calories) * 100)) : 0;
  const waterPct =
    target.water_goal > 0
      ? Math.min(100, Math.round((waterMl / target.water_goal) * 100))
      : 0;

  return (
    <V2Page
      title="Nutrition"
      breadcrumb="Body"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => router.push("/v2/nutrition/targets")}
          >
            Edit targets
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setMealType("breakfast");
              setModalOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Log food
          </Button>
        </div>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchDay}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <NutritionRouteTabs />

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 bg-surface rounded-[var(--rs-r-lg)] p-1 shadow-card">
              <Button
                size="sm"
                icon
                variant="ghost"
                aria-label="Previous day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="px-2 text-[13px] font-semibold text-ink min-w-[100px] text-center">
                {formatWeekdayDate(selectedDate)}
              </span>
              <Button
                size="sm"
                icon
                variant="ghost"
                aria-label="Next day"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, 1))}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
            <div className="w-[144px]">
              <DateInput
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Daily KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile
            label="Calories"
            value={`${totals.calories.toLocaleString("en-IN")} kcal`}
            sub={`Goal: ${target.calories.toLocaleString("en-IN")} (${calPct}%)`}
            valueTone={totals.calories > target.calories * 1.1 ? "danger" : "brand"}
          />
          <KpiTile
            label="Protein"
            value={`${totals.protein} g`}
            sub={`Goal: ${target.protein} g`}
            valueTone={totals.protein >= target.protein ? "success" : "default"}
          />
          <KpiTile
            label="Carbs · Fat"
            value={`${totals.carbs}g · ${totals.fat}g`}
            sub={`Fiber ${totals.fiber}g / ${target.fiber}g`}
          />
          <KpiTile
            label="Hydration"
            value={`${waterMl.toLocaleString("en-IN")} ml`}
            sub={
              workoutBurn > 0
                ? `Goal ${target.water_goal} ml · Burn ~${workoutBurn} kcal`
                : `Goal ${target.water_goal} ml`
            }
            valueTone={waterMl >= target.water_goal ? "success" : "default"}
          />
        </div>

        {/* Macros + Water Bars */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          <Card size="sm" className="space-y-2.5">
            <CardHeader title="Macros vs daily targets" overline="Calories & macros" />
            <div className="space-y-2 text-[12px]">
              {[
                { label: "Calories", cur: totals.calories, max: target.calories, unit: "kcal", variant: "brand" as const },
                { label: "Protein", cur: totals.protein, max: target.protein, unit: "g", variant: "ok" as const },
                { label: "Carbs", cur: totals.carbs, max: target.carbs, unit: "g", variant: "tol" as const },
                { label: "Fat", cur: totals.fat, max: target.fat, unit: "g", variant: "ink" as const },
              ].map((m) => (
                <div key={m.label}>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-ink-2">{m.label}</span>
                    <span className="tabular-nums text-subtle">
                      {m.cur} / {m.max} {m.unit}
                    </span>
                  </div>
                  <ProgressBar
                    value={m.max > 0 ? Math.min(100, Math.round((m.cur / m.max) * 100)) : 0}
                    variant={m.variant}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card size="sm" className="flex flex-col justify-between space-y-3">
            <CardHeader
              title="Water intake"
              overline={`${waterPct}% of ${target.water_goal} ml`}
              action={
                <Pill variant={waterPct >= 100 ? "ok" : "acc"} icon={<Droplets className="w-3 h-3" />}>
                  {waterMl} ml
                </Pill>
              }
            />
            <ProgressBar size="lg" value={waterPct} variant={waterPct >= 100 ? "ok" : "brand"} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => addWater(250)}>
                +250 ml
              </Button>
              <Button size="sm" variant="secondary" onClick={() => addWater(500)}>
                +500 ml
              </Button>
              <Button size="sm" variant="ghost" onClick={() => addWater(-250)}>
                −250 ml
              </Button>
              {workoutBurn > 0 && (
                <Pill variant="neutral" icon={<Flame className="w-3 h-3" />}>
                  Est. training burn: {workoutBurn} kcal
                </Pill>
              )}
            </div>
          </Card>
        </div>

        {/* Meals list */}
        <div className="space-y-3">
          {MEALS.map((meal) => {
            const items = logs.filter((l) => l.meal_type === meal.key);
            const mealCals = Math.round(
              items.reduce((s, i) => s + (i.calories || 0) * (i.quantity || 1), 0)
            );
            return (
              <Card key={meal.key} padding="none">
                <div className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2 border-b border-line-soft">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-ink">{meal.label}</span>
                    {items.length > 0 && (
                      <Pill variant="neutral">{mealCals} kcal</Pill>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setMealType(meal.key);
                      setModalOpen(true);
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </Button>
                </div>
                {items.length === 0 ? (
                  <div className="px-4 sm:px-5 py-3 text-[12px] text-subtle">
                    Nothing logged for {meal.label.toLowerCase()}.
                  </div>
                ) : (
                  <div className="divide-y divide-line-soft">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-[13px]"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-ink truncate">
                            {item.food_name}
                            <span className="text-subtle font-normal ml-1.5">
                              ({item.quantity} × {item.serving_size} {item.serving_unit})
                            </span>
                          </div>
                          <div className="text-[11px] text-subtle tabular-nums">
                            {Math.round(item.calories * item.quantity)} kcal · P{" "}
                            {Math.round(item.protein * item.quantity)}g · C{" "}
                            {Math.round(item.carbs * item.quantity)}g · F{" "}
                            {Math.round(item.fat * item.quantity)}g
                          </div>
                        </div>
                        <Button
                          size="sm"
                          icon
                          variant="ghost"
                          aria-label={`Remove ${item.food_name}`}
                          onClick={() => handleDeleteEntry(item.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* Add Food / Combo / Manual modal */}
      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log nutrition entry"
      >
        <form onSubmit={handleAddEntry} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Meal slot">
              <Select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as any)}
              >
                {MEALS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Servings / Multiplier">
              <Input
                type="number"
                step="0.25"
                min="0.25"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </Field>
          </div>

          <SegmentedControl
            full
            value={entryMode}
            onChange={setEntryMode}
            options={[
              { value: "library", label: "Library" },
              { value: "combo", label: "Combos" },
              { value: "manual", label: "Manual" },
            ]}
          />

          {entryMode === "library" && (
            <div className="space-y-2.5">
              <Input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search food library..."
              />
              <Field label="Select food">
                <Select
                  value={selectedFoodId || filteredFoods[0]?.id || ""}
                  onChange={(e) => setSelectedFoodId(e.target.value)}
                >
                  {filteredFoods.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.calories} kcal / {f.serving_size} {f.serving_unit})
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}

          {entryMode === "combo" && (
            <Field label="Select meal combo">
              {combos.length === 0 ? (
                <Tile className="text-[12px] text-subtle flex items-center gap-2">
                  <Apple className="w-4 h-4" />
                  No combos yet. Create one in Library → Combos.
                </Tile>
              ) : (
                <Select
                  value={selectedComboId || combos[0]?.id || ""}
                  onChange={(e) => setSelectedComboId(e.target.value)}
                >
                  {combos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.items.length} items)
                    </option>
                  ))}
                </Select>
              )}
            </Field>
          )}

          {entryMode === "manual" && (
            <div className="space-y-2.5">
              <Field label="Food / Supplement name" required>
                <Input
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Homemade Poha or Creatine"
                  required
                />
              </Field>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <Field label="Calories">
                  <Input
                    type="number"
                    value={manualCal}
                    onChange={(e) => setManualCal(e.target.value)}
                    placeholder="0"
                  />
                </Field>
                <Field label="Protein (g)">
                  <Input
                    type="number"
                    step="0.1"
                    value={manualProt}
                    onChange={(e) => setManualProt(e.target.value)}
                    placeholder="0"
                  />
                </Field>
                <Field label="Carbs (g)">
                  <Input
                    type="number"
                    step="0.1"
                    value={manualCarb}
                    onChange={(e) => setManualCarb(e.target.value)}
                    placeholder="0"
                  />
                </Field>
                <Field label="Fat (g)">
                  <Input
                    type="number"
                    step="0.1"
                    value={manualFat}
                    onChange={(e) => setManualFat(e.target.value)}
                    placeholder="0"
                  />
                </Field>
                <Field label="Fiber (g)">
                  <Input
                    type="number"
                    step="0.1"
                    value={manualFib}
                    onChange={(e) => setManualFib(e.target.value)}
                    placeholder="0"
                  />
                </Field>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Log entry
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}

export default function V2NutritionLogsPage() {
  return (
    <Suspense fallback={<div className="p-4 text-subtle">Loading nutrition...</div>}>
      <NutritionLogsInner />
    </Suspense>
  );
}
