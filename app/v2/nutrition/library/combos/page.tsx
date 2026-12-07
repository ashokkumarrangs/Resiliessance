"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Layers, Plus, Trash2 } from "lucide-react";
import {
  dietService,
  FoodLibraryItem,
  MealCombo,
  MealComboItem,
} from "@/lib/services/diet";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Pill,
  ResponsiveModal,
  Select,
  Tile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { NutritionRouteTabs } from "@/components/v2/rs/NutritionNav";
import { todayISO } from "@/lib/v2/format";

export default function V2NutritionCombosPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [foods, setFoods] = useState<FoodLibraryItem[]>([]);
  const [combos, setCombos] = useState<MealCombo[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [comboName, setComboName] = useState("");
  const [rows, setRows] = useState<MealComboItem[]>([{ food_id: "", quantity: 1 }]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [lib, list] = await Promise.all([
        dietService.getFoodLibrary(),
        dietService.getCombos(),
      ]);
      setFoods(lib);
      setCombos(list);
    } catch {
      setError(true);
      v2Toast.error("Could not load meal combos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const foodMap = new Map(foods.map((f) => [f.id, f]));

  const handleCreateCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comboName.trim()) {
      v2Toast.error("Combo name is required");
      return;
    }
    const valid = rows.filter((r) => r.food_id && r.quantity > 0);
    if (valid.length === 0) {
      v2Toast.error("Add at least one food item");
      return;
    }
    setSaving(true);
    try {
      await dietService.addCombo(comboName.trim(), valid);
      v2Toast.success(`Created combo "${comboName.trim()}"`);
      setModalOpen(false);
      setComboName("");
      setRows([{ food_id: "", quantity: 1 }]);
      await loadData();
    } catch {
      v2Toast.error("Could not create combo");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (combo: MealCombo) => {
    await dietService.deleteCombo(combo.id);
    v2Toast.success(`Deleted combo "${combo.name}"`);
    await loadData();
  };

  const handleQuickLogCombo = async (combo: MealCombo) => {
    const today = todayISO();
    for (const item of combo.items) {
      const food = foodMap.get(item.food_id);
      if (!food) continue;
      await dietService.addLogEntry({
        date: today,
        meal_type: "lunch",
        food_name: food.name,
        serving_size: food.serving_size,
        serving_unit: food.serving_unit,
        quantity: item.quantity,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        fiber: food.fiber,
        is_supplement: false,
      });
    }
    v2Toast.success(`Logged "${combo.name}" to today`);
  };

  return (
    <V2Page
      title="Nutrition"
      breadcrumb="Body"
      actions={
        <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          New combo
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadData}
    >
      <div className="space-y-4">
        <NutritionRouteTabs />

        {combos.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <Layers className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No meal combos yet</p>
            <p className="text-[13px] text-subtle mt-1">
              Bundle frequent foods into repeatable meals (e.g. Post-Workout Shake or Breakfast Bowl).
            </p>
            <div className="mt-4">
              <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
                Create combo
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {combos.map((c) => {
              let cal = 0;
              let prot = 0;
              c.items.forEach((it) => {
                const f = foodMap.get(it.food_id);
                if (f) {
                  cal += f.calories * it.quantity;
                  prot += f.protein * it.quantity;
                }
              });

              return (
                <Card key={c.id}>
                  <CardHeader
                    title={c.name}
                    overline={`${c.items.length} ingredients`}
                    action={
                      <Pill variant="acc">
                        {Math.round(cal)} kcal · {Math.round(prot)}g P
                      </Pill>
                    }
                  />
                  <div className="space-y-1.5 mb-4">
                    {c.items.map((it, i) => {
                      const f = foodMap.get(it.food_id);
                      return (
                        <div
                          key={i}
                          className="flex justify-between text-[13px] text-ink-2"
                        >
                          <span className="truncate">{f?.name || "Unknown food"}</span>
                          <span className="text-subtle tabular-nums shrink-0">
                            × {it.quantity}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-line-soft">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleQuickLogCombo(c)}
                    >
                      Log to today
                    </Button>
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label={`Delete ${c.name}`}
                      onClick={() => handleDelete(c)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New meal combo"
      >
        <form onSubmit={handleCreateCombo} className="space-y-3.5">
          <Field label="Combo name" required>
            <Input
              value={comboName}
              onChange={(e) => setComboName(e.target.value)}
              placeholder="e.g. Morning Protein Oats"
              required
            />
          </Field>

          <div className="space-y-2">
            {rows.map((r, idx) => (
              <Tile key={idx} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <Select
                    value={r.food_id}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, food_id: e.target.value } : x
                        )
                      )
                    }
                  >
                    <option value="">Choose food...</option>
                    {foods.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.calories} kcal)
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-[82px]">
                  <Input
                    type="number"
                    step="0.25"
                    min="0.25"
                    value={r.quantity}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? { ...x, quantity: parseFloat(e.target.value) || 0 }
                            : x
                        )
                      )
                    }
                  />
                </div>
                <Button
                  size="sm"
                  icon
                  variant="ghost"
                  disabled={rows.length <= 1}
                  onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="w-3.5 h-3.5 text-subtle" />
                </Button>
              </Tile>
            ))}
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRows((p) => [...p, { food_id: "", quantity: 1 }])}
            >
              <Plus className="w-3.5 h-3.5" />
              Add food row
            </Button>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save combo
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}
