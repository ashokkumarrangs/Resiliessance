/**
 * V2 Navigation & Route Metadata (UI_SPEC §4.1–4.3).
 * Single source of truth for desktop sidebar, tablet rail, mobile tabs,
 * mobile sub-navigation chips, breadcrumbs, and command palette destinations.
 */

export type V2IconName =
  | "home"
  | "clock"
  | "wallet"
  | "key"
  | "repeat"
  | "target"
  | "shield"
  | "chart"
  | "routines"
  | "inbox"
  | "briefcase"
  | "skill"
  | "dumbbell"
  | "leaf"
  | "car"
  | "paw"
  | "box"
  | "users"
  | "book"
  | "calendar"
  | "pulse"
  | "chat"
  | "sliders"
  | "bolt"
  | "grid"
  | "timer"
  | "tree"
  | "plus";

export interface NavSubItem {
  label: string;
  href: string;
  matchPrefixes?: string[];
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: V2IconName;
  countKey?: "tasks" | "work" | "brain";
  matchPrefixes: string[];
  excludePrefixes?: string[];
  subItems?: NavSubItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const V2_TOP_NAV: NavItem[] = [
  {
    id: "today",
    label: "Today",
    href: "/v2",
    icon: "home",
    matchPrefixes: ["/v2"],
  },
  {
    id: "timeline",
    label: "Timeline",
    href: "/v2/activity-timeline/timeline",
    icon: "clock",
    matchPrefixes: ["/v2/activity-timeline"],
  },
];

export const V2_NAV_GROUPS: NavGroup[] = [
  {
    id: "money",
    label: "Money",
    items: [
      {
        id: "money-overview",
        label: "Overview",
        href: "/v2/finance",
        icon: "wallet",
        matchPrefixes: [
          "/v2/finance",
          "/v2/finance/net-worth",
          "/v2/finance/transactions",
          "/v2/finance/daily-entry",
        ],
        excludePrefixes: [
          "/v2/finance/accounts",
          "/v2/finance/liquidity",
          "/v2/finance/subscriptions",
          "/v2/finance/current-budget",
          "/v2/finance/budget-plan",
          "/v2/finance/savings",
          "/v2/finance/capital",
          "/v2/finance/view-",
          "/v2/finance/add-",
          "/v2/finance/update-",
        ],
      },
      {
        id: "accounts",
        label: "Accounts & Vault",
        href: "/v2/finance/accounts",
        icon: "key",
        matchPrefixes: ["/v2/finance/accounts", "/v2/finance/liquidity"],
      },
      {
        id: "recurring",
        label: "Recurring",
        href: "/v2/finance/subscriptions",
        icon: "repeat",
        matchPrefixes: ["/v2/finance/subscriptions"],
      },
      {
        id: "budget",
        label: "Budget",
        href: "/v2/finance/current-budget",
        icon: "target",
        matchPrefixes: ["/v2/finance/current-budget", "/v2/finance/budget-plan"],
        subItems: [
          { label: "Monitor", href: "/v2/finance/current-budget" },
          { label: "Planner", href: "/v2/finance/budget-plan" },
        ],
      },
      {
        id: "savings",
        label: "Savings",
        href: "/v2/finance/savings",
        icon: "shield",
        matchPrefixes: ["/v2/finance/savings"],
      },
      {
        id: "capital",
        label: "Capital",
        href: "/v2/finance/capital/assets",
        icon: "chart",
        matchPrefixes: [
          "/v2/finance/capital",
          "/v2/finance/view-assets",
          "/v2/finance/view-liability",
          "/v2/finance/view-receivable",
          "/v2/finance/add-",
          "/v2/finance/update-",
        ],
      },
    ],
  },
  {
    id: "routines",
    label: "Routines",
    items: [
      {
        id: "habits",
        label: "Habits",
        href: "/v2/habits/daily-log",
        icon: "routines",
        matchPrefixes: ["/v2/habits"],
        subItems: [
          { label: "Daily log", href: "/v2/habits/daily-log" },
          {
            label: "Library",
            href: "/v2/habits/manage",
            matchPrefixes: ["/v2/habits/manage"],
          },
          { label: "Event log", href: "/v2/habits/event-log" },
          { label: "New habit", href: "/v2/habits/add" },
        ],
      },
      {
        id: "tasks",
        label: "Tasks",
        href: "/v2/tasks/today",
        icon: "inbox",
        countKey: "tasks",
        matchPrefixes: ["/v2/tasks"],
      },
      {
        id: "work",
        label: "Work",
        href: "/v2/squareshift/today",
        icon: "briefcase",
        countKey: "work",
        matchPrefixes: ["/v2/squareshift"],
      },
      {
        id: "skills",
        label: "Skills",
        href: "/v2/skills/focus",
        icon: "skill",
        matchPrefixes: ["/v2/skills"],
      },
    ],
  },
  {
    id: "body",
    label: "Body",
    items: [
      {
        id: "workouts",
        label: "Workouts",
        href: "/v2/workout/templates",
        icon: "dumbbell",
        matchPrefixes: ["/v2/workout"],
        subItems: [
          {
            label: "Templates & history",
            href: "/v2/workout/templates",
            matchPrefixes: ["/v2/workout/templates", "/v2/workout/history"],
          },
          { label: "Logger", href: "/v2/workout/logger" },
          {
            label: "Timers",
            href: "/v2/workout/stopwatch",
            matchPrefixes: ["/v2/workout/stopwatch", "/v2/workout/timer"],
          },
        ],
      },
      {
        id: "nutrition",
        label: "Nutrition",
        href: "/v2/nutrition/logs",
        icon: "leaf",
        matchPrefixes: ["/v2/nutrition"],
        subItems: [
          { label: "Day log", href: "/v2/nutrition/logs" },
          {
            label: "Library & biometrics",
            href: "/v2/nutrition/library/foods",
            matchPrefixes: [
              "/v2/nutrition/library",
              "/v2/nutrition/biometrics",
              "/v2/nutrition/targets",
            ],
          },
        ],
      },
    ],
  },
  {
    id: "life",
    label: "Life",
    items: [
      {
        id: "vehicles",
        label: "Vehicles",
        href: "/v2/vehicles/fuel",
        icon: "car",
        matchPrefixes: ["/v2/vehicles"],
      },
      {
        id: "pets",
        label: "Pets",
        href: "/v2/pets",
        icon: "paw",
        matchPrefixes: ["/v2/pets"],
      },
      {
        id: "inventory",
        label: "Inventory",
        href: "/v2/inventory",
        icon: "box",
        matchPrefixes: ["/v2/inventory"],
      },
      {
        id: "people",
        label: "People",
        href: "/v2/people/directory",
        icon: "users",
        matchPrefixes: ["/v2/people"],
        subItems: [
          {
            label: "Directory",
            href: "/v2/people/directory",
            matchPrefixes: ["/v2/people/directory", "/v2/people/birthdays"],
          },
          { label: "Heritage tree", href: "/v2/people/heritage" },
          { label: "Kinship master", href: "/v2/people/relationships" },
        ],
      },
      {
        id: "brain",
        label: "Second Brain",
        href: "/v2/second-brain/cards",
        icon: "book",
        countKey: "brain",
        matchPrefixes: ["/v2/second-brain"],
        subItems: [
          {
            label: "Vault",
            href: "/v2/second-brain/cards",
            matchPrefixes: ["/v2/second-brain/cards", "/v2/second-brain/inbox"],
          },
          { label: "Review queue", href: "/v2/second-brain/review" },
        ],
      },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    items: [
      {
        id: "reports",
        label: "Reports",
        href: "/v2/reports/all",
        icon: "chart",
        matchPrefixes: ["/v2/reports"],
        excludePrefixes: ["/v2/reports/summary", "/v2/reports/correlations"],
      },
      {
        id: "summaries",
        label: "Summaries",
        href: "/v2/reports/summary/weekly",
        icon: "calendar",
        matchPrefixes: ["/v2/reports/summary"],
      },
      {
        id: "correlations",
        label: "Correlations",
        href: "/v2/reports/correlations",
        icon: "pulse",
        matchPrefixes: ["/v2/reports/correlations"],
      },
    ],
  },
];

export const V2_FOOTER_NAV: NavItem[] = [
  {
    id: "settings",
    label: "Settings",
    href: "/v2/settings",
    icon: "sliders",
    matchPrefixes: ["/v2/settings"],
  },
  {
    id: "ai-usage",
    label: "AI usage",
    href: "/v2/tokens-usage",
    icon: "bolt",
    matchPrefixes: ["/v2/tokens-usage"],
  },
];

export function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/v2") {
    return pathname === "/v2";
  }
  if (item.excludePrefixes?.some((p) => pathname.startsWith(p))) {
    return false;
  }
  return item.matchPrefixes.some((p) => pathname === p || pathname.startsWith(p + "/") || pathname.startsWith(p));
}

export type MobileTabId = "today" | "money" | "routines" | "spaces";

export const MOBILE_ROOT_ROUTES: Record<MobileTabId, string> = {
  today: "/v2",
  money: "/v2/finance",
  routines: "/v2/habits/daily-log",
  spaces: "/v2/spaces",
};

export function getMobileTab(pathname: string): MobileTabId {
  if (pathname === "/v2") return "today";
  if (pathname === "/v2/spaces") return "spaces";
  if (pathname.startsWith("/v2/finance")) return "money";
  if (
    pathname.startsWith("/v2/habits") ||
    pathname.startsWith("/v2/tasks") ||
    pathname.startsWith("/v2/squareshift") ||
    pathname.startsWith("/v2/skills")
  ) {
    return "routines";
  }
  return "spaces";
}

export function isMobileRootRoute(pathname: string): boolean {
  return (
    pathname === "/v2" ||
    pathname === "/v2/finance" ||
    pathname === "/v2/habits/daily-log" ||
    pathname === "/v2/spaces"
  );
}

export interface ChipNavLink {
  href: string;
  label: string;
  matchPrefixes: string[];
  excludePrefixes?: string[];
}

export function getMobileChips(pathname: string): ChipNavLink[] | null {
  if (pathname.startsWith("/v2/finance")) {
    return [
      {
        href: "/v2/finance",
        label: "Overview",
        matchPrefixes: ["/v2/finance"],
        excludePrefixes: [
          "/v2/finance/accounts",
          "/v2/finance/liquidity",
          "/v2/finance/subscriptions",
          "/v2/finance/current-budget",
          "/v2/finance/budget-plan",
          "/v2/finance/savings",
          "/v2/finance/capital",
        ],
      },
      { href: "/v2/finance/accounts", label: "Accounts", matchPrefixes: ["/v2/finance/accounts", "/v2/finance/liquidity"] },
      { href: "/v2/finance/subscriptions", label: "Recurring", matchPrefixes: ["/v2/finance/subscriptions"] },
      { href: "/v2/finance/current-budget", label: "Budget", matchPrefixes: ["/v2/finance/current-budget"] },
      { href: "/v2/finance/budget-plan", label: "Planner", matchPrefixes: ["/v2/finance/budget-plan"] },
      { href: "/v2/finance/savings", label: "Savings", matchPrefixes: ["/v2/finance/savings"] },
      { href: "/v2/finance/capital/assets", label: "Capital", matchPrefixes: ["/v2/finance/capital"] },
    ];
  }

  if (
    pathname.startsWith("/v2/habits") ||
    pathname.startsWith("/v2/tasks") ||
    pathname.startsWith("/v2/squareshift") ||
    pathname.startsWith("/v2/skills")
  ) {
    return [
      { href: "/v2/habits/daily-log", label: "Daily log", matchPrefixes: ["/v2/habits/daily-log"] },
      { href: "/v2/habits/manage", label: "Library", matchPrefixes: ["/v2/habits/manage"] },
      { href: "/v2/habits/event-log", label: "Events", matchPrefixes: ["/v2/habits/event-log"] },
      { href: "/v2/habits/add", label: "New habit", matchPrefixes: ["/v2/habits/add"] },
      { href: "/v2/tasks/today", label: "Tasks", matchPrefixes: ["/v2/tasks"] },
      { href: "/v2/squareshift/today", label: "Work", matchPrefixes: ["/v2/squareshift"] },
      { href: "/v2/skills/focus", label: "Skills", matchPrefixes: ["/v2/skills"] },
    ];
  }

  if (pathname.startsWith("/v2/workout")) {
    return [
      {
        href: "/v2/workout/templates",
        label: "Templates & history",
        matchPrefixes: ["/v2/workout/templates", "/v2/workout/history"],
      },
      { href: "/v2/workout/logger", label: "Logger", matchPrefixes: ["/v2/workout/logger"] },
      { href: "/v2/workout/stopwatch", label: "Timers", matchPrefixes: ["/v2/workout/stopwatch", "/v2/workout/timer"] },
    ];
  }

  if (pathname.startsWith("/v2/nutrition")) {
    return [
      { href: "/v2/nutrition/logs", label: "Day log", matchPrefixes: ["/v2/nutrition/logs"] },
      {
        href: "/v2/nutrition/library/foods",
        label: "Library & biometrics",
        matchPrefixes: ["/v2/nutrition/library", "/v2/nutrition/biometrics", "/v2/nutrition/targets"],
      },
    ];
  }

  if (pathname.startsWith("/v2/second-brain")) {
    return [
      {
        href: "/v2/second-brain/cards",
        label: "Vault",
        matchPrefixes: ["/v2/second-brain/cards", "/v2/second-brain/inbox"],
      },
      { href: "/v2/second-brain/review", label: "Review queue", matchPrefixes: ["/v2/second-brain/review"] },
    ];
  }

  if (pathname.startsWith("/v2/reports")) {
    return [
      {
        href: "/v2/reports/all",
        label: "Reports",
        matchPrefixes: ["/v2/reports"],
        excludePrefixes: ["/v2/reports/summary", "/v2/reports/correlations"],
      },
      { href: "/v2/reports/summary/weekly", label: "Summaries", matchPrefixes: ["/v2/reports/summary"] },
      { href: "/v2/reports/correlations", label: "Correlations", matchPrefixes: ["/v2/reports/correlations"] },
    ];
  }

  if (pathname.startsWith("/v2/settings") || pathname.startsWith("/v2/tokens-usage")) {
    return [
      { href: "/v2/settings", label: "Settings", matchPrefixes: ["/v2/settings"] },
      { href: "/v2/tokens-usage", label: "AI usage", matchPrefixes: ["/v2/tokens-usage"] },
    ];
  }

  return null;
}

export interface RouteInfo {
  title: string;
  section?: string;
}

export function getRouteInfo(pathname: string): RouteInfo {
  const map: Array<[string, RouteInfo]> = [
    ["/v2/activity-timeline", { title: "Activity timeline" }],
    ["/v2/finance/accounts", { title: "Accounts & Vault", section: "Money" }],
    ["/v2/finance/liquidity", { title: "Accounts & Vault", section: "Money" }],
    ["/v2/finance/subscriptions", { title: "Recurring payments", section: "Money" }],
    ["/v2/finance/current-budget", { title: "Budget", section: "Money" }],
    ["/v2/finance/budget-plan", { title: "Budget planner", section: "Money › Budget" }],
    ["/v2/finance/savings", { title: "Savings", section: "Money" }],
    ["/v2/finance/capital", { title: "Capital", section: "Money" }],
    ["/v2/finance/transactions", { title: "Transactions", section: "Money" }],
    ["/v2/finance/net-worth", { title: "Money", section: "Money" }],
    ["/v2/finance", { title: "Money" }],
    ["/v2/habits/daily-log", { title: "Habits · Daily log", section: "Routines" }],
    ["/v2/habits/manage/groups", { title: "Habit library", section: "Routines" }],
    ["/v2/habits/manage/inactive", { title: "Habit library", section: "Routines" }],
    ["/v2/habits/manage/", { title: "Edit habit", section: "Routines › Habits" }],
    ["/v2/habits/manage", { title: "Habit library", section: "Routines" }],
    ["/v2/habits/event-log", { title: "Event log", section: "Routines › Habits" }],
    ["/v2/habits/add", { title: "New habit", section: "Routines › Habits" }],
    ["/v2/tasks", { title: "Tasks", section: "Routines" }],
    ["/v2/squareshift", { title: "Work · SquareShift", section: "Routines" }],
    ["/v2/skills", { title: "Skills", section: "Routines" }],
    ["/v2/workout/logger", { title: "Workout logger", section: "Body › Workouts" }],
    ["/v2/workout/stopwatch", { title: "Timers", section: "Body › Workouts" }],
    ["/v2/workout/timer", { title: "Timers", section: "Body › Workouts" }],
    ["/v2/workout", { title: "Workouts", section: "Body" }],
    ["/v2/nutrition/logs", { title: "Nutrition", section: "Body" }],
    ["/v2/nutrition", { title: "Nutrition library & biometrics", section: "Body" }],
    ["/v2/vehicles", { title: "Vehicles", section: "Life" }],
    ["/v2/pets", { title: "Pets", section: "Life" }],
    ["/v2/inventory", { title: "Inventory", section: "Life" }],
    ["/v2/people/heritage", { title: "Family heritage", section: "Life › People" }],
    ["/v2/people/relationships", { title: "Tamil kinship master", section: "Life › People" }],
    ["/v2/people", { title: "People", section: "Life" }],
    ["/v2/second-brain/review", { title: "Review queue", section: "Life › Second Brain" }],
    ["/v2/second-brain", { title: "Second Brain", section: "Life" }],
    ["/v2/reports/summary", { title: "Summaries", section: "Insights" }],
    ["/v2/reports/correlations", { title: "Correlations", section: "Insights" }],
    ["/v2/reports", { title: "Reports", section: "Insights" }],
    ["/v2/settings", { title: "Settings" }],
    ["/v2/tokens-usage", { title: "AI usage & cost", section: "Settings" }],
    ["/v2/quick-add", { title: "Quick add" }],
    ["/v2/spaces", { title: "Spaces" }],
    ["/v2/sign-in", { title: "Sign in" }],
    ["/v2/ui-kit", { title: "UI Kit" }],
    ["/v2", { title: "Today" }],
  ];

  for (const [prefix, info] of map) {
    if (prefix === "/v2") {
      if (pathname === "/v2") return info;
    } else if (pathname.startsWith(prefix)) {
      return info;
    }
  }
  return { title: "Resiliessance" };
}

export interface PaletteDestination {
  label: string;
  href: string;
  keywords: string;
}

/** 45 destinations across the product for instant client-side matching in Command Palette. */
export const V2_PALETTE_DESTINATIONS: PaletteDestination[] = [
  { label: "Today", href: "/v2", keywords: "dashboard briefing home overview" },
  { label: "Activity timeline", href: "/v2/activity-timeline/timeline", keywords: "timeline feed log" },
  { label: "Day at a glance", href: "/v2/activity-timeline/day", keywords: "day summary timeline" },
  { label: "Log an activity", href: "/v2/activity-timeline/add-activity", keywords: "manual activity add" },
  { label: "Money · Overview", href: "/v2/finance", keywords: "finance net worth cashflow" },
  { label: "Money · Net worth", href: "/v2/finance/net-worth", keywords: "wealth assets liabilities" },
  { label: "Log expense", href: "/v2/finance/transactions/expense", keywords: "spend money out" },
  { label: "Log income", href: "/v2/finance/transactions/income", keywords: "salary money in" },
  { label: "New transfer", href: "/v2/finance/transactions/transfer", keywords: "move account" },
  { label: "Money · Accounts & Vault", href: "/v2/finance/accounts", keywords: "bank card pin secrets liquidity" },
  { label: "Money · Recurring payments", href: "/v2/finance/subscriptions", keywords: "subscriptions emi bills" },
  { label: "Money · Budget monitor", href: "/v2/finance/current-budget", keywords: "budget spend month" },
  { label: "Money · Budget planner", href: "/v2/finance/budget-plan", keywords: "plan budget categories" },
  { label: "Money · Savings", href: "/v2/finance/savings", keywords: "goals envelopes pool" },
  { label: "Money · Capital · Assets", href: "/v2/finance/capital/assets", keywords: "property investments" },
  { label: "Money · Capital · Liabilities", href: "/v2/finance/capital/liabilities", keywords: "debt loans borrowed" },
  { label: "Money · Capital · Receivables", href: "/v2/finance/capital/receivables", keywords: "lent money" },
  { label: "Routines · Habits daily log", href: "/v2/habits/daily-log", keywords: "habits score joker" },
  { label: "Routines · Habit library", href: "/v2/habits/manage", keywords: "manage pause archive groups" },
  { label: "Routines · Habit event log", href: "/v2/habits/event-log", keywords: "coffee events" },
  { label: "Routines · New habit", href: "/v2/habits/add", keywords: "create habit builder" },
  { label: "Routines · Tasks · Today", href: "/v2/tasks/today", keywords: "todo personal tasks" },
  { label: "Routines · Tasks · Inbox", href: "/v2/tasks/inbox", keywords: "inbox tasks" },
  { label: "Routines · Tasks · This week", href: "/v2/tasks/week", keywords: "weekly tasks" },
  { label: "Routines · Tasks · Workspace", href: "/v2/tasks/workspace", keywords: "subtasks tree" },
  { label: "Routines · Work · SquareShift", href: "/v2/squareshift/today", keywords: "work projects action items" },
  { label: "Routines · Skills", href: "/v2/skills/focus", keywords: "practice focus streak" },
  { label: "Body · Workouts · Templates", href: "/v2/workout/templates", keywords: "gym routines schedule" },
  { label: "Body · Workout logger", href: "/v2/workout/logger", keywords: "sets reps weights pr" },
  { label: "Body · Timers · Stopwatch", href: "/v2/workout/stopwatch", keywords: "laps splits timer" },
  { label: "Body · Timers · Sequence", href: "/v2/workout/timer", keywords: "interval hiit timer" },
  { label: "Body · Workout history", href: "/v2/workout/history/day", keywords: "1rm past workouts" },
  { label: "Body · Nutrition · Day log", href: "/v2/nutrition/logs", keywords: "calories macros water supplements" },
  { label: "Body · Nutrition · Foods", href: "/v2/nutrition/library/foods", keywords: "food library" },
  { label: "Body · Nutrition · Combos", href: "/v2/nutrition/library/combos", keywords: "meal combos" },
  { label: "Body · Biometrics", href: "/v2/nutrition/biometrics", keywords: "weight body fat waist" },
  { label: "Body · Daily targets", href: "/v2/nutrition/targets", keywords: "calorie macro goal" },
  { label: "Life · Vehicles", href: "/v2/vehicles/fuel", keywords: "car bike fuel service mileage components" },
  { label: "Life · Pets", href: "/v2/pets", keywords: "bruno milo grooming wellness" },
  { label: "Life · Inventory", href: "/v2/inventory", keywords: "locations warranties lending maintenance wishlist" },
  { label: "Life · People · Directory", href: "/v2/people/directory", keywords: "contacts birthdays" },
  { label: "Life · Family heritage tree", href: "/v2/people/heritage", keywords: "tamil family tree" },
  { label: "Life · Tamil kinship master", href: "/v2/people/relationships", keywords: "machan kinship glossary" },
  { label: "Life · Second Brain · Vault", href: "/v2/second-brain/cards", keywords: "notes knowledge inbox" },
  { label: "Life · Review queue", href: "/v2/second-brain/review", keywords: "spaced repetition flashcards" },
  { label: "Insights · Reports", href: "/v2/reports/all", keywords: "analytics charts finance habits" },
  { label: "Insights · Summaries", href: "/v2/reports/summary/weekly", keywords: "weekly monthly yearly" },
  { label: "Insights · Correlations", href: "/v2/reports/correlations", keywords: "pearson r scatter ai" },
  { label: "Settings", href: "/v2/settings", keywords: "theme dark light passcode push backup vault" },
  { label: "AI usage & cost", href: "/v2/tokens-usage", keywords: "tokens flash pro quota" },
  { label: "Quick add hub", href: "/v2/quick-add/daily", keywords: "daily weekly monthly" },
];
