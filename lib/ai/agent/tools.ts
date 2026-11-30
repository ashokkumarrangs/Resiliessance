import { supabase } from "@/lib/supabase";

/**
 * Strict Read-Only Query Tool Suite for Resiliessance AI Agent
 * All functions execute SELECT operations only. Zero data mutation or deletion.
 */

// -------------------------------------------------------------------------
// 1. Finance Queries
// -------------------------------------------------------------------------

export interface QueryExpensesParams {
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  category?: string;
  subcategory?: string;
  account?: string;
  search?: string;
  minAmount?: number;
  maxAmount?: number;
  limit?: number;
}

export async function queryExpenses(params: QueryExpensesParams) {
  const limit = Math.min(params.limit || 100, 200);
  let query = supabase
    .from("history_expenses")
    .select("id, date, amount, type, account, category, subcategory, particular, vendor, place, notes, tags")
    .order("date", { ascending: false })
    .limit(limit);

  if (params.startDate) query = query.gte("date", params.startDate);
  if (params.endDate) query = query.lte("date", params.endDate);
  if (params.category) query = query.ilike("category", `%${params.category}%`);
  if (params.subcategory) query = query.ilike("subcategory", `%${params.subcategory}%`);
  if (params.account) query = query.ilike("account", `%${params.account}%`);
  if (params.minAmount !== undefined) query = query.gte("amount", params.minAmount);
  if (params.maxAmount !== undefined) query = query.lte("amount", params.maxAmount);
  if (params.search) {
    query = query.or(`particular.ilike.%${params.search}%,vendor.ilike.%${params.search}%,notes.ilike.%${params.search}%`);
  }

  const { data, error } = await query;
  if (error) return { error: error.message };

  const records = data || [];
  const totalAmount = records.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  // Group by category for quick insights
  const categoryBreakdown: Record<string, { count: number; total: number }> = {};
  for (const item of records) {
    const cat = item.category || "Uncategorized";
    if (!categoryBreakdown[cat]) categoryBreakdown[cat] = { count: 0, total: 0 };
    categoryBreakdown[cat].count += 1;
    categoryBreakdown[cat].total += Number(item.amount) || 0;
  }

  return {
    count: records.length,
    totalSpent: Math.round(totalAmount * 100) / 100,
    categoryBreakdown,
    recentTransactions: records.slice(0, 30),
  };
}

export interface QueryBudgetsParams {
  month?: string; // YYYY-MM
}

export async function queryBudgetsAndSavings(params: QueryBudgetsParams) {
  const currentMonth = params.month || new Date().toISOString().slice(0, 7);

  // 1. Fetch budget plans
  const { data: budgets, error: bErr } = await supabase
    .from("budget_plans")
    .select("*")
    .eq("month", currentMonth);

  // 2. Fetch expenses for that month to calculate actual spend vs budget
  const startOfMonth = `${currentMonth}-01`;
  const endOfMonth = `${currentMonth}-31`;
  const { data: expenses } = await supabase
    .from("history_expenses")
    .select("category, amount")
    .gte("date", startOfMonth)
    .lte("date", endOfMonth);

  // 3. Fetch savings goals
  const { data: savings } = await supabase
    .from("savings_goals")
    .select("*");

  const actualsByCategory: Record<string, number> = {};
  for (const exp of expenses || []) {
    const cat = (exp.category || "Uncategorized").toLowerCase();
    actualsByCategory[cat] = (actualsByCategory[cat] || 0) + (Number(exp.amount) || 0);
  }

  const budgetComparison = (budgets || []).map((b) => {
    const planned = Number(b.planned_amount) || 0;
    const spent = actualsByCategory[b.category?.toLowerCase()] || 0;
    const remaining = planned - spent;
    const pctUsed = planned > 0 ? Math.round((spent / planned) * 100) : 0;
    return {
      category: b.category,
      subcategory: b.subcategory,
      planned,
      spent: Math.round(spent * 100) / 100,
      remaining: Math.round(remaining * 100) / 100,
      percentUsed: `${pctUsed}%`,
      isOverBudget: spent > planned,
    };
  });

  return {
    month: currentMonth,
    budgetSummary: budgetComparison,
    savingsGoals: (savings || []).map((s) => ({
      name: s.name,
      targetAmount: s.target_amount,
      currentAmount: s.current_amount,
      progressPct: s.target_amount ? Math.round((Number(s.current_amount) / Number(s.target_amount)) * 100) : 0,
      targetDate: s.target_date,
      status: s.status,
    })),
  };
}

export async function querySubscriptions(params: { status?: "active" | "paused" | "all"; category?: string }) {
  let query = supabase.from("subscriptions").select("*");
  if (params.status && params.status !== "all") {
    query = query.eq("status", params.status);
  }
  if (params.category) {
    query = query.ilike("category", `%${params.category}%`);
  }

  const { data, error } = await query;
  if (error) return { error: error.message };

  const subs = data || [];
  // Calculate monthly normalized burn
  let totalMonthlyCost = 0;
  const processed = subs.map((s) => {
    const amt = Number(s.amount) || 0;
    let monthlyVal = amt;
    if (s.frequency === "yearly" || s.frequency === "annual") monthlyVal = amt / 12;
    else if (s.frequency === "quarterly") monthlyVal = amt / 3;
    else if (s.frequency === "weekly") monthlyVal = amt * 4.33;

    if (s.status === "active") totalMonthlyCost += monthlyVal;

    return {
      name: s.name,
      amount: amt,
      frequency: s.frequency,
      status: s.status,
      nextDueDate: s.next_due_date,
      category: s.category,
      monthlyEquivalent: Math.round(monthlyVal * 100) / 100,
      account: s.account,
    };
  });

  return {
    count: subs.length,
    activeMonthlyBurn: Math.round(totalMonthlyCost * 100) / 100,
    subscriptions: processed,
  };
}

// -------------------------------------------------------------------------
// 2. Tasks Queries
// -------------------------------------------------------------------------

export interface QueryTasksParams {
  status?: "pending" | "completed" | "all";
  priority?: "high" | "normal" | "low" | "all";
  is_today?: boolean;
  search?: string;
  limit?: number;
}

export async function queryTasks(params: QueryTasksParams) {
  const limit = Math.min(params.limit || 50, 100);

  // 1. Query personal tasks
  let pQuery = supabase.from("tasks").select("id, task, status, is_today, is_high_priority, due_date, completed_at, created_at").limit(limit);
  if (params.status === "pending") pQuery = pQuery.neq("status", "Completed");
  else if (params.status === "completed") pQuery = pQuery.eq("status", "Completed");
  if (params.is_today) pQuery = pQuery.eq("is_today", true);
  if (params.priority === "high") pQuery = pQuery.eq("is_high_priority", true);
  if (params.search) pQuery = pQuery.ilike("task", `%${params.search}%`);

  // 2. Query action_tasks (work / projects)
  let aQuery = supabase.from("action_tasks").select("id, text, completed, is_today, is_high_priority, due_date, due, completed_at, created_at").limit(limit);
  if (params.status === "pending") aQuery = aQuery.eq("completed", false);
  else if (params.status === "completed") aQuery = aQuery.eq("completed", true);
  if (params.is_today) aQuery = aQuery.eq("is_today", true);
  if (params.priority === "high") aQuery = aQuery.eq("is_high_priority", true);
  if (params.search) aQuery = aQuery.ilike("text", `%${params.search}%`);

  const [pRes, aRes] = await Promise.all([pQuery, aQuery]);

  const personalTasks = (pRes.data || []).map((t) => ({
    id: t.id,
    title: t.task,
    type: "personal",
    completed: t.status === "Completed",
    isHighPriority: !!t.is_high_priority,
    isToday: !!t.is_today,
    dueDate: t.due_date,
    completedAt: t.completed_at,
    createdAt: t.created_at,
  }));

  const workTasks = (aRes.data || []).map((t) => ({
    id: t.id,
    title: t.text,
    type: "work",
    completed: !!t.completed,
    isHighPriority: !!t.is_high_priority,
    isToday: !!t.is_today,
    dueDate: t.due_date || t.due,
    completedAt: t.completed_at,
    createdAt: t.created_at,
  }));

  const combined = [...personalTasks, ...workTasks];
  const pendingCount = combined.filter((t) => !t.completed).length;
  const highPriorityPending = combined.filter((t) => !t.completed && t.isHighPriority).length;
  const todayTasks = combined.filter((t) => t.isToday && !t.completed).length;

  return {
    totalReturned: combined.length,
    pendingCount,
    highPriorityPending,
    todayPendingCount: todayTasks,
    tasks: combined,
  };
}

// -------------------------------------------------------------------------
// 3. Habits Queries
// -------------------------------------------------------------------------

export interface QueryHabitsParams {
  habitName?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  includeHistory?: boolean;
}

export async function queryHabits(params: QueryHabitsParams) {
  // 1. Fetch habit configurations
  let cfgQuery = supabase.from("habit_config").select("id, habit_name, group_name, input_type, unit, target_value, is_paused, is_archived, is_deleted");
  if (params.habitName) {
    cfgQuery = cfgQuery.ilike("habit_name", `%${params.habitName}%`);
  }
  const { data: configs } = await cfgQuery;

  // 2. Fetch logs within date range
  let logQuery = supabase.from("habit_data").select("id, date, habit, value, status, group_name, unit, source").order("date", { ascending: false });
  if (params.startDate) logQuery = logQuery.gte("date", params.startDate);
  if (params.endDate) logQuery = logQuery.lte("date", params.endDate);
  if (params.habitName) logQuery = logQuery.ilike("habit", `%${params.habitName}%`);
  logQuery = logQuery.limit(300);

  const { data: logs } = await logQuery;
  const logList = logs || [];

  // Group by habit to analyze completion stats
  const habitStats: Record<string, { totalLogs: number; completedCount: number; recentValues: Array<{ date: string; value: any; status: string }> }> = {};

  for (const log of logList) {
    const hName = log.habit;
    if (!habitStats[hName]) {
      habitStats[hName] = { totalLogs: 0, completedCount: 0, recentValues: [] };
    }
    habitStats[hName].totalLogs += 1;
    const isDone = log.status === "Success" || log.status === "completed" || log.value === "yes" || log.value === "true" || log.value === "1" || Number(log.value) > 0;
    if (isDone) habitStats[hName].completedCount += 1;
    if (habitStats[hName].recentValues.length < 7) {
      habitStats[hName].recentValues.push({ date: log.date, value: log.value, status: log.status });
    }
  }

  const activeConfigs = (configs || []).filter((c) => !c.is_paused && !c.is_archived && !c.is_deleted);

  return {
    activeHabitsCount: activeConfigs.length,
    activeHabits: activeConfigs.map((c) => ({
      name: c.habit_name,
      group: c.group_name,
      target: c.target_value,
      unit: c.unit,
      stats: habitStats[c.habit_name] || { totalLogs: 0, completedCount: 0, recentValues: [] },
    })),
    totalLogsRetrieved: logList.length,
    recentLogEntries: logList.slice(0, 20),
  };
}

// -------------------------------------------------------------------------
// 4. Inventory Queries
// -------------------------------------------------------------------------

export interface QueryInventoryParams {
  searchTerm?: string;
  location?: string;
  category?: string;
  condition?: string;
  status?: string;
}

export async function queryInventory(params: QueryInventoryParams) {
  // Fetch locations first for lookup
  const { data: locs } = await supabase.from("inventory_locations").select("id, name, parent_id");
  const locMap = new Map<string, string>();
  (locs || []).forEach((l) => locMap.set(l.id, l.name));

  let query = supabase.from("inventory_items").select("*");
  if (params.searchTerm) {
    query = query.or(`name.ilike.%${params.searchTerm}%,notes.ilike.%${params.searchTerm}%,model_number.ilike.%${params.searchTerm}%`);
  }
  if (params.category) query = query.ilike("category", `%${params.category}%`);
  if (params.condition) query = query.ilike("condition", `%${params.condition}%`);
  if (params.status) query = query.ilike("status", `%${params.status}%`);

  const { data: items, error } = await query;
  if (error) return { error: error.message };

  let filtered = (items || []).map((it) => ({
    id: it.id,
    name: it.name,
    category: it.category,
    quantity: it.quantity,
    location: it.location_id ? (locMap.get(it.location_id) || "Unknown Location") : "Unassigned",
    condition: it.condition,
    status: it.status,
    purchaseDate: it.acquired_date,
    purchasePrice: it.purchase_price,
    warrantyExpiryDate: it.warranty_expiry_date,
    notes: it.notes,
  }));

  if (params.location) {
    const locFilter = params.location.toLowerCase();
    filtered = filtered.filter((i) => i.location.toLowerCase().includes(locFilter));
  }

  return {
    count: filtered.length,
    items: filtered,
  };
}

// -------------------------------------------------------------------------
// 5. Pets Queries
// -------------------------------------------------------------------------

export interface QueryPetsParams {
  petName?: string;
  logType?: string; // e.g. "vaccination", "vet", "medication", "food"
  upcomingOnly?: boolean;
}

export async function queryPets(params: QueryPetsParams) {
  // 1. Fetch pet profiles
  let pQuery = supabase.from("pet_profile").select("*");
  if (params.petName) pQuery = pQuery.ilike("name", `%${params.petName}%`);
  const { data: pets } = await pQuery;

  // 2. Fetch pet logs
  let lQuery = supabase.from("pet_logs").select("*").order("date", { ascending: false });
  if (params.logType) {
    lQuery = lQuery.or(`log_type.ilike.%${params.logType}%,category.ilike.%${params.logType}%,notes.ilike.%${params.logType}%`);
  }
  const { data: logs } = await lQuery.limit(100);

  const petMap = new Map<string, string>();
  (pets || []).forEach((p) => petMap.set(p.id, p.name));

  const enrichedLogs = (logs || []).map((l) => ({
    id: l.id,
    petName: petMap.get(l.pet_id) || "Unknown Pet",
    date: l.date,
    logType: l.log_type,
    category: l.category,
    notes: l.notes,
    cost: l.cost,
    nextDueDate: l.next_due_date,
  }));

  const vaccinations = enrichedLogs.filter(
    (l) =>
      l.logType?.toLowerCase().includes("vaccin") ||
      l.category?.toLowerCase().includes("vaccin") ||
      l.notes?.toLowerCase().includes("vaccin")
  );

  return {
    pets: (pets || []).map((p) => ({
      id: p.id,
      name: p.name,
      breed: p.breed,
      dob: p.dob,
    })),
    vaccinationHistory: vaccinations,
    recentHealthLogs: enrichedLogs.slice(0, 30),
  };
}

// -------------------------------------------------------------------------
// 6. Vehicles Queries
// -------------------------------------------------------------------------

export async function queryVehicles(params: { componentName?: string }) {
  let compQuery = supabase.from("vehicle_components").select("*");
  if (params.componentName) {
    compQuery = compQuery.ilike("component_name", `%${params.componentName}%`);
  }
  const { data: components } = await compQuery;

  const { data: maintenanceLogs } = await supabase
    .from("asset_maintenance_logs")
    .select("*")
    .order("completion_date", { ascending: false })
    .limit(20);

  return {
    components: (components || []).map((c) => ({
      id: c.id,
      componentName: c.component_name,
      category: c.category,
      installedDate: c.installed_date,
      installedKm: c.installed_km,
      lifespanKm: c.lifespan_km,
      lifespanMonths: c.lifespan_months,
      status: c.status,
      notes: c.notes,
    })),
    recentMaintenanceLogs: maintenanceLogs || [],
  };
}

// -------------------------------------------------------------------------
// 7. Workouts Queries
// -------------------------------------------------------------------------

export async function queryWorkouts(params: { startDate?: string; endDate?: string }) {
  let sQuery = supabase.from("scheduled_workout").select("*, workout_template(name, description)").order("scheduled_date", { ascending: false });
  if (params.startDate) sQuery = sQuery.gte("scheduled_date", params.startDate);
  if (params.endDate) sQuery = sQuery.lte("scheduled_date", params.endDate);

  const { data: scheduled } = await sQuery.limit(50);

  return {
    scheduledWorkouts: (scheduled || []).map((w) => ({
      id: w.id,
      date: w.scheduled_date,
      status: w.status,
      workoutName: (w.workout_template as any)?.name || "Workout",
      description: (w.workout_template as any)?.description,
    })),
  };
}

// -------------------------------------------------------------------------
// 8. People & Second Brain Queries (Strictly Non-Vault)
// -------------------------------------------------------------------------

export async function queryPeopleAndNotes(params: { searchTerm?: string; domain?: "people" | "second_brain" | "all" }) {
  const domain = params.domain || "all";
  const result: { people?: any[]; brainCards?: any[] } = {};

  if (domain === "people" || domain === "all") {
    let pQuery = supabase.from("people").select("id, name, phone, email, dob, category, job_title, notes, tags");
    if (params.searchTerm) {
      pQuery = pQuery.or(`name.ilike.%${params.searchTerm}%,category.ilike.%${params.searchTerm}%,job_title.ilike.%${params.searchTerm}%,notes.ilike.%${params.searchTerm}%`);
    }
    const { data: people } = await pQuery.limit(30);
    result.people = (people || []).map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      jobTitle: p.job_title,
      phone: p.phone,
      email: p.email,
      dob: p.dob,
      notes: p.notes,
      tags: p.tags,
    }));
  }

  if (domain === "second_brain" || domain === "all") {
    let bQuery = supabase.from("brain_cards").select("id, title, type, body, source, tags, icon, next_review_date, created_at");
    if (params.searchTerm) {
      bQuery = bQuery.or(`title.ilike.%${params.searchTerm}%,body.ilike.%${params.searchTerm}%`);
    }
    const { data: cards } = await bQuery.limit(30);
    result.brainCards = (cards || []).map((c) => ({
      id: c.id,
      title: c.title,
      type: c.type,
      content: c.body,
      source: c.source,
      tags: c.tags,
      icon: c.icon,
      nextReviewDate: c.next_review_date,
      createdAt: c.created_at,
    }));
  }

  return result;
}

// -------------------------------------------------------------------------
// Gemini Tool Declarations (Function Calling Schema)
// -------------------------------------------------------------------------

export const AGENT_FUNCTION_DECLARATIONS = [
  {
    name: "query_expenses",
    description: "Queries personal spending transactions from history_expenses. Use this to find out how much was spent on specific dates, date ranges, categories (groceries, dining, etc.), vendors, or total spending.",
    parameters: {
      type: "OBJECT",
      properties: {
        startDate: { type: "STRING", description: "Start date in YYYY-MM-DD format" },
        endDate: { type: "STRING", description: "End date in YYYY-MM-DD format" },
        category: { type: "STRING", description: "Expense category to filter by (e.g., Food, Travel, Utilities)" },
        subcategory: { type: "STRING", description: "Subcategory to filter by" },
        account: { type: "STRING", description: "Bank or liquidity account used" },
        search: { type: "STRING", description: "Keyword to search in particular, vendor, or notes" },
        minAmount: { type: "NUMBER", description: "Minimum transaction amount" },
        maxAmount: { type: "NUMBER", description: "Maximum transaction amount" },
      },
    },
  },
  {
    name: "query_budgets_and_savings",
    description: "Queries planned budget allocations, compares them with actual monthly expenses, and shows savings goals progress. Use this for questions like 'How much budget is left?', 'Did I exceed my budget?', or 'What is my savings progress?'.",
    parameters: {
      type: "OBJECT",
      properties: {
        month: { type: "STRING", description: "Month in YYYY-MM format. Defaults to current month if omitted." },
      },
    },
  },
  {
    name: "query_subscriptions",
    description: "Queries recurring subscriptions, recurring loans, and memberships, along with active monthly burn rate and next due dates.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", enum: ["active", "paused", "all"], description: "Subscription status filter" },
        category: { type: "STRING", description: "Category filter" },
      },
    },
  },
  {
    name: "query_tasks",
    description: "Queries personal and work tasks. Use this for questions like 'How many tasks are pending?', 'What are my high priority tasks?', or 'What is on my agenda for today?'.",
    parameters: {
      type: "OBJECT",
      properties: {
        status: { type: "STRING", enum: ["pending", "completed", "all"], description: "Task completion status" },
        priority: { type: "STRING", enum: ["high", "normal", "low", "all"], description: "Priority level" },
        is_today: { type: "BOOLEAN", description: "Set to true to only retrieve tasks scheduled for today" },
        search: { type: "STRING", description: "Search keyword in task title or description" },
      },
    },
  },
  {
    name: "query_habits",
    description: "Queries habit configurations and logged habit data. Use this for questions like 'Did I complete my habits yesterday?', 'What is my streak?', or for deep analysis of habit consistency and drop-offs.",
    parameters: {
      type: "OBJECT",
      properties: {
        habitName: { type: "STRING", description: "Name of the habit (e.g. Meditation, Reading, Workout)" },
        startDate: { type: "STRING", description: "Start date in YYYY-MM-DD format" },
        endDate: { type: "STRING", description: "End date in YYYY-MM-DD format" },
      },
    },
  },
  {
    name: "query_inventory",
    description: "Queries physical inventory items, locations (e.g. garage, study, bedroom), condition, warranty expiry, and purchase history. Use for 'Where is my X?' or 'What items are in Y?'.",
    parameters: {
      type: "OBJECT",
      properties: {
        searchTerm: { type: "STRING", description: "Name or keyword of the item" },
        location: { type: "STRING", description: "Room or storage location name (e.g. Garage, Living Room)" },
        category: { type: "STRING", description: "Item category" },
      },
    },
  },
  {
    name: "query_pets",
    description: "Queries pet profiles, vaccination records, vet logs, medication, and upcoming care due dates. Use for 'When did my pet take their last vaccine?' or 'What are my pet's medical records?'.",
    parameters: {
      type: "OBJECT",
      properties: {
        petName: { type: "STRING", description: "Name of the pet (e.g. Bruno, Bella)" },
        logType: { type: "STRING", description: "Type of log: vaccination, vet, medical, food, grooming" },
      },
    },
  },
  {
    name: "query_vehicles",
    description: "Queries vehicle components, status, installed kilometers, lifespan, and maintenance records.",
    parameters: {
      type: "OBJECT",
      properties: {
        componentName: { type: "STRING", description: "Specific component (e.g., Engine Oil, Brake Pads, Battery)" },
      },
    },
  },
  {
    name: "query_workouts",
    description: "Queries scheduled and completed workouts, templates, exercises, and volume trends.",
    parameters: {
      type: "OBJECT",
      properties: {
        startDate: { type: "STRING", description: "Start date in YYYY-MM-DD format" },
        endDate: { type: "STRING", description: "End date in YYYY-MM-DD format" },
      },
    },
  },
  {
    name: "query_people_and_notes",
    description: "Queries contact profiles, family relationships, birthdays, and Second Brain knowledge cards. Note: Vault credentials are excluded for security.",
    parameters: {
      type: "OBJECT",
      properties: {
        searchTerm: { type: "STRING", description: "Person name, note title, or keyword" },
        domain: { type: "STRING", enum: ["people", "second_brain", "all"], description: "Which domain to query" },
      },
    },
  },
];

// -------------------------------------------------------------------------
// Tool Dispatcher
// -------------------------------------------------------------------------

export async function executeAgentTool(name: string, args: Record<string, any> = {}): Promise<any> {
  try {
    switch (name) {
      case "query_expenses":
        return await queryExpenses(args);
      case "query_budgets_and_savings":
        return await queryBudgetsAndSavings(args);
      case "query_subscriptions":
        return await querySubscriptions(args);
      case "query_tasks":
        return await queryTasks(args);
      case "query_habits":
        return await queryHabits(args);
      case "query_inventory":
        return await queryInventory(args);
      case "query_pets":
        return await queryPets(args);
      case "query_vehicles":
        return await queryVehicles(args);
      case "query_workouts":
        return await queryWorkouts(args);
      case "query_people_and_notes":
        return await queryPeopleAndNotes(args);
      default:
        return { error: `Tool ${name} not recognized.` };
    }
  } catch (err: any) {
    return { error: `Failed to execute tool ${name}: ${err?.message || String(err)}` };
  }
}
