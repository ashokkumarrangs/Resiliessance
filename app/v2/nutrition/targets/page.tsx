"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { dietService, DietTarget } from "@/lib/services/diet";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  KpiTile,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { NutritionRouteTabs } from "@/components/v2/rs/NutritionNav";

export default function V2NutritionTargetsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<DietTarget>({
    calories: 2000,
    protein: 130,
    carbs: 220,
    fat: 65,
    fiber: 25,
    water_goal: 3000,
  });

  const loadTarget = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const t = await dietService.getTarget();
      setForm(t);
    } catch {
      setError(true);
      v2Toast.error("Could not load nutrition targets");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTarget();
  }, [loadTarget]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dietService.saveTarget(form);
      v2Toast.success("Daily nutrition targets updated");
    } catch {
      v2Toast.error("Could not save targets");
    } finally {
      setSaving(false);
    }
  };

  const macroCalEst = Math.round(form.protein * 4 + form.carbs * 4 + form.fat * 9);

  return (
    <V2Page
      title="Nutrition"
      breadcrumb="Body"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadTarget}
    >
      <div className="space-y-4">
        <NutritionRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <KpiTile
            label="Daily calorie goal"
            value={`${form.calories.toLocaleString("en-IN")} kcal`}
            sub={`Macro check: ~${macroCalEst.toLocaleString("en-IN")} kcal`}
          />
          <KpiTile
            label="Protein target"
            value={`${form.protein} g`}
            sub={`${form.calories > 0 ? Math.round(((form.protein * 4) / form.calories) * 100) : 0}% of calories`}
          />
          <KpiTile
            label="Hydration goal"
            value={`${form.water_goal.toLocaleString("en-IN")} ml`}
          />
        </div>

        <Card>
          <CardHeader title="Daily targets" overline="Calories, macros & hydration" />
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Calories (kcal)">
                <Input
                  type="number"
                  min={500}
                  value={form.calories}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, calories: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
              <Field label="Protein (g)">
                <Input
                  type="number"
                  min={0}
                  value={form.protein}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, protein: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
              <Field label="Carbs (g)">
                <Input
                  type="number"
                  min={0}
                  value={form.carbs}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, carbs: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
              <Field label="Fat (g)">
                <Input
                  type="number"
                  min={0}
                  value={form.fat}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fat: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
              <Field label="Fiber (g)">
                <Input
                  type="number"
                  min={0}
                  value={form.fiber}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fiber: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
              <Field label="Water goal (ml)">
                <Input
                  type="number"
                  min={0}
                  step={100}
                  value={form.water_goal}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, water_goal: Number(e.target.value) || 0 }))
                  }
                />
              </Field>
            </div>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="w-3.5 h-3.5" />
              Save targets
            </Button>
          </form>
        </Card>
      </div>
    </V2Page>
  );
}
