import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return NextResponse.json({ finance: [], tasks: [], habits: [], brain: [], workout: [] });
  }

  const pattern = `%${q}%`;

  const [financeRes, tasksRes, habitsRes, brainRes, workoutRes] =
    await Promise.all([
      supabase
        .from("history_expenses")
        .select("id, date, category, subcategory, notes, amount, type")
        .or(`category.ilike.${pattern},subcategory.ilike.${pattern},notes.ilike.${pattern}`)
        .order("date", { ascending: false })
        .limit(5),

      supabase
        .from("tasks")
        .select("id, task, status")
        .ilike("task", pattern)
        .limit(5),

      supabase
        .from("habit_config")
        .select("id, habit_name")
        .ilike("habit_name", pattern)
        .limit(5),

      supabase
        .from("brain_cards")
        .select("id, title, type")
        .or(`title.ilike.${pattern},body.ilike.${pattern}`)
        .limit(5),

      supabase
        .from("workout_log")
        .select("id, date, workout_name")
        .ilike("workout_name", pattern)
        .order("date", { ascending: false })
        .limit(5),
    ]);

  return NextResponse.json({
    finance: financeRes.data ?? [],
    tasks: tasksRes.data ?? [],
    habits: habitsRes.data ?? [],
    brain: brainRes.data ?? [],
    workout: workoutRes.data ?? [],
  });
}
