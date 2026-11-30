import { RNG } from "../rng";
import { getAllDates } from "../dates";
import { format, parseISO, addDays, subDays } from "date-fns";

export interface TaskRow {
  id: string;
  parent_id: string | null;
  task: string;
  status: "Pending" | "Completed";
  is_today: boolean;
  is_week: boolean;
  is_inbox: boolean;
  is_high_priority: boolean;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  sort_order: number;
  due_date: string | null;
  recurrence_type: "none" | "daily" | "weekly" | "monthly" | "custom";
  recurrence_interval: number;
  recurrence_days: number[] | null;
  recurrence_anchor: string | null;
}

export interface ActionProjectRow {
  id: string;
  name: string;
  sort_order: number;
  created_at: string;
}

export interface ActionTaskRow {
  id: string;
  project_id: string | null;
  text: string;
  due: string | null;
  due_date: string | null;
  completed: boolean;
  sort_order: number;
  created_at: string;
  completed_at: string | null;
  is_today: boolean;
  is_high_priority: boolean;
  recurrence_type: string;
  recurrence_interval: number | null;
  recurrence_days: number[] | null;
  recurrence_anchor: string | null;
}

export function generateTasksData(rng: RNG) {
  const dates = getAllDates();
  const tasks: TaskRow[] = [];

  // 1. GENERAL TASKS (~150 tasks)
  const taskTemplates = [
    { title: "Renew Car Insurance Policy online", high: true, cat: "Vehicles" },
    { title: "Book periodic dentist scaling appointment", high: false, cat: "Health" },
    { title: "Review quarterly mutual fund portfolio performance", high: true, cat: "Finance" },
    { title: "Replace RO water purifier carbon filter", high: false, cat: "Household" },
    { title: "Clear kitchen pantry expired spices and grains", high: false, cat: "Household" },
    { title: "Vacuum and detail car interior seats", high: false, cat: "Vehicles" },
    { title: "Backup local Git repositories to external hard drive", high: true, cat: "Workstation" },
    { title: "File income tax return verification", high: true, cat: "Finance" },
    { title: "Order Royal Canin dog food 15kg pack", high: true, cat: "Pets" },
    { title: "Cat litter box deep cleaning & disinfection", high: false, cat: "Pets" },
    { title: "Dry clean winter blazers and silk kurtas", high: false, cat: "Personal" },
    { title: "Fix leaky balcony plant drip irrigation pipe", high: false, cat: "Household" },
    { title: "Submit medical health insurance reimbursement claim", high: true, cat: "Finance" },
    { title: "Clean laptop cooling fans and keyboard keys", high: false, cat: "Workstation" },
    { title: "Buy Diwali gift hampers for apartment security", high: true, cat: "Social" },
    { title: "Update Chennai voter ID card address online", high: false, cat: "Personal" }
  ];

  // 120 parent tasks
  for (let i = 1; i <= 120; i++) {
    const tmpl = taskTemplates[(i - 1) % taskTemplates.length];
    const createdDate = dates[Math.floor((i / 120) * (dates.length - 10))];
    const isDone = i <= 85; // 85 completed, 35 pending

    let completedAt: string | null = null;
    let dueDate: string | null = null;
    let isToday = false;
    let isWeek = false;

    if (isDone) {
      const daysToComplete = rng.randInt(1, 5);
      completedAt = `${format(addDays(parseISO(createdDate), daysToComplete), "yyyy-MM-dd")}T${formatTime(rng.randInt(10, 20), rng.randInt(0, 59))}:00Z`;
      dueDate = format(addDays(parseISO(createdDate), 3), "yyyy-MM-dd");
    } else {
      // Pending tasks: some overdue, some today, some upcoming
      if (i % 4 === 0) {
        dueDate = "2026-11-25"; // Past due!
      } else if (i % 4 === 1) {
        dueDate = "2026-11-30"; // Due TODAY!
        isToday = true;
      } else {
        dueDate = format(addDays(parseISO("2026-11-30"), (i % 10) + 1), "yyyy-MM-dd"); // Upcoming
        isWeek = (i % 10) <= 6;
      }
    }

    const taskId = `t1000000-0000-0000-0000-${String(i).padStart(12, "0")}`;
    const recurrence = i === 1 ? "monthly" : i === 9 ? "weekly" : "none";

    tasks.push({
      id: taskId,
      parent_id: null,
      task: `${tmpl.title} #${i}`,
      status: isDone ? "Completed" : "Pending",
      is_today: isToday,
      is_week: isWeek,
      is_inbox: i % 5 === 0,
      is_high_priority: tmpl.high,
      notes: i % 3 === 0 ? `Important task notes for ${tmpl.cat} tracking.` : null,
      completed_at: completedAt,
      created_at: `${createdDate}T09:00:00Z`,
      sort_order: i,
      due_date: dueDate,
      recurrence_type: recurrence,
      recurrence_interval: 1,
      recurrence_days: recurrence === "weekly" ? [1, 4] : null,
      recurrence_anchor: recurrence !== "none" ? createdDate : null
    });
  }

  // 30 subtasks linked to parent tasks (parent_id)
  for (let s = 1; s <= 30; s++) {
    const parent = tasks[(s * 3) % tasks.length];
    const subtaskId = `ts000000-0000-0000-0000-${String(s).padStart(12, "0")}`;
    const isDone = parent.status === "Completed" ? true : rng.boolean(0.5);

    tasks.push({
      id: subtaskId,
      parent_id: parent.id, // SUBTASK!
      task: `Subtask step ${s}: Inspect and prepare materials for ${parent.task.split("#")[0].trim()}`,
      status: isDone ? "Completed" : "Pending",
      is_today: false,
      is_week: false,
      is_inbox: false,
      is_high_priority: false,
      notes: "Subtask breakdown detail",
      completed_at: isDone ? parent.completed_at || `${parent.created_at.slice(0, 10)}T15:00:00Z` : null,
      created_at: parent.created_at,
      sort_order: s,
      due_date: parent.due_date,
      recurrence_type: "none",
      recurrence_interval: 1,
      recurrence_days: null,
      recurrence_anchor: null
    });
  }

  // 2. SQUARESHIFT ACTION PROJECTS & TASKS
  const actionProjects: ActionProjectRow[] = [
    {
      id: "ap100000-0000-0000-0000-000000000001",
      name: "Client Logistics Platform Modernization",
      sort_order: 1,
      created_at: "2026-06-01T10:00:00Z"
    },
    {
      id: "ap100000-0000-0000-0000-000000000002",
      name: "Supabase & Postgres High-Throughput Engine",
      sort_order: 2,
      created_at: "2026-06-15T11:00:00Z"
    },
    {
      id: "ap100000-0000-0000-0000-000000000003",
      name: "AI Executive Briefing Engine",
      sort_order: 3,
      created_at: "2026-08-01T09:30:00Z"
    },
    {
      id: "ap100000-0000-0000-0000-000000000004",
      name: "Internal Labs Sandbox", // EMPTY PROJECT EDGE CASE!
      sort_order: 4,
      created_at: "2026-10-01T14:00:00Z"
    }
  ];

  const actionTasks: ActionTaskRow[] = [];
  const actionTaskTitles = [
    "Design Postgres database partition schema by month",
    "Benchmark connection pooling via PgBouncer vs Supavisor",
    "Implement real-time WebSocket optimistic state synchronization",
    "Audit Next.js server actions for rate-limiting and authorization",
    "Configure Prometheus and Grafana alerts for database slow queries",
    "Refactor React 19 useActionState forms with graceful error banners",
    "Setup Cloudflare edge caching for static assets manifest",
    "Conduct weekly architectural design sprint review with lead team"
  ];

  for (let i = 1; i <= 32; i++) {
    const atId = `at100000-0000-0000-0000-${String(i).padStart(12, "0")}`;
    const project = actionProjects[(i - 1) % 3]; // Projects 1, 2, 3 (Project 4 remains empty!)
    const title = actionTaskTitles[(i - 1) % actionTaskTitles.length];
    const isDone = i <= 22;
    const createdDate = dates[Math.floor((i / 32) * (dates.length - 15))];

    let dueDate = isDone ? format(addDays(parseISO(createdDate), 4), "yyyy-MM-dd") : (i % 2 === 0 ? "2026-11-30" : "2026-12-04");
    let completedAt = isDone ? `${format(addDays(parseISO(createdDate), 3), "yyyy-MM-dd")}T17:30:00Z` : null;

    actionTasks.push({
      id: atId,
      project_id: project.id,
      text: `${title} (${project.name.split(" ")[0]})`,
      due: dueDate,
      due_date: dueDate, // Identical to due!
      completed: isDone,
      sort_order: i,
      created_at: `${createdDate}T10:00:00Z`,
      completed_at: completedAt,
      is_today: !isDone && dueDate === "2026-11-30",
      is_high_priority: i % 3 === 0,
      recurrence_type: i === 8 ? "weekly" : "none",
      recurrence_interval: i === 8 ? 1 : null,
      recurrence_days: i === 8 ? [1] : null,
      recurrence_anchor: i === 8 ? createdDate : null
    });
  }

  return {
    tasks,
    actionProjects,
    actionTasks
  };
}

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}
