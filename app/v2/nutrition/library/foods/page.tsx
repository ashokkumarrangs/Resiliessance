"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, Search, Trash2 } from "lucide-react";
import { dietService, FoodLibraryItem } from "@/lib/services/diet";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Pill,
  ResponsiveModal,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { NutritionRouteTabs } from "@/components/v2/rs/NutritionNav";

export default function V2NutritionFoodsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [foods, setFoods] = useState<FoodLibraryItem[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [servingSize, setServingSize] = useState("100");
  const [servingUnit, setServingUnit] = useState("g");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");

  const fetchFoods = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const list = await dietService.getFoodLibrary();
      setFoods(list);
    } catch {
      setError(true);
      v2Toast.error("Could not load food library");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFoods();
  }, [fetchFoods]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? foods.filter((f) => f.name.toLowerCase().includes(q)) : foods;
  }, [foods, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      v2Toast.error("Food name is required");
      return;
    }
    setSaving(true);
    try {
      await dietService.addCustomFood({
        name: name.trim(),
        serving_size: parseFloat(servingSize) || 100,
        serving_unit: servingUnit.trim() || "g",
        calories: parseFloat(calories) || 0,
        protein: parseFloat(protein) || 0,
        carbs: parseFloat(carbs) || 0,
        fat: parseFloat(fat) || 0,
        fiber: parseFloat(fiber) || 0,
      });
      v2Toast.success(`Saved "${name.trim()}" to library`);
      setModalOpen(false);
      setName("");
      setCalories("");
      setProtein("");
      setCarbs("");
      setFat("");
      setFiber("");
      await fetchFoods();
    } catch {
      v2Toast.error("Failed to save custom food");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: FoodLibraryItem) => {
    await dietService.deleteCustomFood(item.id);
    v2Toast.success(`Removed "${item.name}"`);
    await fetchFoods();
  };

  return (
    <V2Page
      title="Nutrition"
      breadcrumb="Body"
      actions={
        <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
          <Plus className="w-3.5 h-3.5" />
          Add food
        </Button>
      }
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={fetchFoods}
    >
      <div className="space-y-4">
        <NutritionRouteTabs />

        <div className="max-w-[340px]">
          <Input
            leading={<Search className="w-4 h-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter foods..."
          />
        </div>

        {filtered.length === 0 ? (
          <Card className="py-10 text-center">
            <div className="mx-auto w-11 h-11 rounded-full bg-surface-2 flex items-center justify-center text-subtle mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <p className="text-[15px] font-semibold text-ink">No foods found</p>
            <p className="text-[13px] text-subtle mt-1">
              Add custom foods for one-tap logging in your daily nutrition log.
            </p>
          </Card>
        ) : (
          <Card padding="none">
            <div className="p-4 sm:p-5 pb-0">
              <CardHeader title="Food library" overline={`${filtered.length} items`} />
            </div>
            <div className="divide-y divide-line-soft">
              {filtered.map((f) => (
                <div
                  key={f.id}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-ink">{f.name}</span>
                      <Pill variant={f.is_preset ? "neutral" : "acc"}>
                        {f.is_preset ? "Preset" : "Custom"}
                      </Pill>
                      <span className="text-[12px] text-subtle">
                        per {f.serving_size} {f.serving_unit}
                      </span>
                    </div>
                    <div className="text-[12px] text-subtle mt-0.5 tabular-nums">
                      {f.calories} kcal · P {f.protein}g · C {f.carbs}g · F {f.fat}g · Fiber{" "}
                      {f.fiber}g
                    </div>
                  </div>
                  {!f.is_preset && (
                    <Button
                      size="sm"
                      icon
                      variant="ghost"
                      aria-label={`Delete ${f.name}`}
                      onClick={() => handleDelete(f)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rs-danger" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add custom food"
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <Field label="Food name" required>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Paneer Bhurji"
              required
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Serving size">
              <Input
                type="number"
                step="any"
                value={servingSize}
                onChange={(e) => setServingSize(e.target.value)}
              />
            </Field>
            <Field label="Unit">
              <Input
                value={servingUnit}
                onChange={(e) => setServingUnit(e.target.value)}
                placeholder="g, ml, piece"
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <Field label="Calories">
              <Input
                type="number"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Protein (g)">
              <Input
                type="number"
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Carbs (g)">
              <Input
                type="number"
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Fat (g)">
              <Input
                type="number"
                step="0.1"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                placeholder="0"
              />
            </Field>
            <Field label="Fiber (g)">
              <Input
                type="number"
                step="0.1"
                value={fiber}
                onChange={(e) => setFiber(e.target.value)}
                placeholder="0"
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              Save food
            </Button>
          </div>
        </form>
      </ResponsiveModal>
    </V2Page>
  );
}
