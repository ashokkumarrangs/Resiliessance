import { supabase } from "@/lib/supabase";
import { NextRequest, NextResponse } from "next/server";

// Server-side in-memory search cache with 60s TTL
interface CacheEntry {
  data: any;
  expiry: number;
}
const searchCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 1000;

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return NextResponse.json({
      finance: [],
      tasks: [],
      habits: [],
      brain: [],
      workout: [],
      vehicles: [],
      pets: [],
      inventory: [],
      skills: [],
    });
  }

  const cacheKey = q.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiry > Date.now()) {
    return NextResponse.json(cached.data, {
      headers: {
        "X-Cache": "HIT",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
      },
    });
  }

  const pattern = `%${q}%`;

  const [
    financeRes,
    tasksRes,
    actionTasksRes,
    habitsRes,
    brainRes,
    workoutRes,
    vehiclesRes,
    petsRes,
    inventoryRes,
    skillsRes,
  ] = await Promise.all([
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
      .from("action_tasks")
      .select("id, text, completed")
      .ilike("text", pattern)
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

    supabase
      .from("vehicle_config")
      .select("id, vehicle_name, model, license_plate")
      .or(`vehicle_name.ilike.${pattern},model.ilike.${pattern},license_plate.ilike.${pattern}`)
      .limit(5),

    supabase
      .from("pet_profile")
      .select("id, name, species, breed")
      .or(`name.ilike.${pattern},species.ilike.${pattern},breed.ilike.${pattern}`)
      .limit(5),

    supabase
      .from("inventory_items")
      .select("id, name")
      .ilike("name", pattern)
      .limit(5),

    supabase
      .from("skill_items")
      .select("id, name, category")
      .or(`name.ilike.${pattern},category.ilike.${pattern}`)
      .limit(5),
  ]);

  // Combine personal tasks and SquareShift action tasks
  const combinedTasks = [
    ...(tasksRes.data ?? []).map((t: any) => ({
      id: t.id,
      task: t.task,
      status: t.status,
      source: "personal",
    })),
    ...(actionTasksRes.data ?? []).map((t: any) => ({
      id: t.id,
      task: t.text,
      status: t.completed ? "Completed" : "Pending",
      source: "SquareShift",
    })),
  ];

  const payload = {
    finance: financeRes.data ?? [],
    tasks: combinedTasks,
    habits: habitsRes.data ?? [],
    brain: brainRes.data ?? [],
    workout: workoutRes.data ?? [],
    vehicles: vehiclesRes.data ?? [],
    pets: petsRes.data ?? [],
    inventory: inventoryRes.data ?? [],
    skills: skillsRes.data ?? [],
  };

  // Cache in-memory
  searchCache.set(cacheKey, { data: payload, expiry: Date.now() + CACHE_TTL_MS });

  // Limit cache size to prevent unbounded memory growth
  if (searchCache.size > 200) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }

  return NextResponse.json(payload, {
    headers: {
      "X-Cache": "MISS",
      "Cache-Control": "public, max-age=60, stale-while-revalidate=120",
    },
  });
}
