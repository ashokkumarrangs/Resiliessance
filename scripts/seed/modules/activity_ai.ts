/**
 * ACTIVITY TIMELINE & AI BATCH LOGS SEED MODULE
 *
 * Generates:
 * - 70+ Activity Timeline entries spanning 6 months (work, social, family, health, travel, finance)
 * - AI Batch Logs with realistic prompt submissions, summaries, and created items JSON (including 2 reverted for undo testing)
 * - Daily AI usage counts across all 6 months
 * - Realistic push subscriptions
 */

import { SeededRNG } from "../rng";
import { format, parseISO } from "date-fns";

export interface ActivityLogRow {
  id?: number;
  activity: string;
  location: string | null;
  people: string | null;
  occasion: string | null;
  date: string;
  time: string | null;
  duration: string | null;
  category: string | null;
  mood: string | null;
  notes: string | null;
  created_at?: string;
}

export interface AiBatchLogRow {
  id?: string;
  raw_input: string;
  summary: string;
  created_items: Array<{ table: string; id: string | number }>;
  is_reverted: boolean;
  created_at: string;
}

export interface AiDailyUsageRow {
  date: string;
  count: number;
}

export interface PushSubscriptionRow {
  endpoint: string;
  p256dh: string;
  auth: string;
  device_name: string;
}

export function generateActivityAiSeed(rng: SeededRNG, capitalActivityLogs: ActivityLogRow[] = []) {
  // 1. NARRATIVE ACTIVITY LOGS (~75 entries across 6 months)
  const activities: ActivityLogRow[] = [
    // Include the capital transaction activities passed in
    ...capitalActivityLogs,

    // --- JUNE 2026 (Baseline & Kickoff) ---
    {
      activity: "Quarterly Engineering Roadmap Planning",
      location: "OMR Tech Park, Chennai",
      people: "SquareShift Core Team",
      occasion: "Q3 Sprint Planning",
      date: "2026-06-03",
      time: "10:30",
      duration: "3h",
      category: "Work",
      mood: "great",
      notes: "Outlined Kubernetes migration and Next.js App Router refactor goals for client backend."
    },
    {
      activity: "Morning Marina Beach 5K Run & Coconut Water",
      location: "Marina Beach Promenade",
      people: "Self, Vikram",
      occasion: "Weekend Fitness",
      date: "2026-06-07",
      time: "06:00",
      duration: "1h 15m",
      category: "Fitness",
      mood: "great",
      notes: "Paced 5:20/km along the lighthouse strip. Fresh tender coconut afterwards."
    },
    {
      activity: "Family Sunday Lunch at Adyar Ananda Bhavan",
      location: "A2B Adyar",
      people: "Appa, Amma, Deepa",
      occasion: "Family Gathering",
      date: "2026-06-14",
      time: "12:45",
      duration: "2h",
      category: "Family",
      mood: "good",
      notes: "South Indian thali and filter coffee. Discussed Appa's garden in Trichy."
    },
    {
      activity: "Deep Work: Rust Async Runtime & Tokio Profiling",
      location: "Home Workstation",
      people: "Self",
      occasion: "Personal Mastery",
      date: "2026-06-20",
      time: "16:00",
      duration: "2h 30m",
      category: "Learning",
      mood: "great",
      notes: "Implemented custom multi-threaded work-stealing threadpool in Rust."
    },
    {
      activity: "Dog Beach Play & Socialization with Leo",
      location: "Palavakkam Dog Beach",
      people: "Leo, Karthik",
      occasion: "Weekend Outing",
      date: "2026-06-28",
      time: "06:30",
      duration: "1h 45m",
      category: "Pets",
      mood: "great",
      notes: "Leo made friends with three Labradors and swam in the calm surf."
    },

    // --- JULY 2026 (Work Crunch & Late Nights) ---
    {
      activity: "Production Incident Hotfix: Database Connection Pool Exhaustion",
      location: "OMR Tech Park",
      people: "DevOps Team",
      occasion: "P0 War Room",
      date: "2026-07-08",
      time: "21:30",
      duration: "4h",
      category: "Work",
      mood: "tired",
      notes: "Postgres PgBouncer pool max-connections hit during flash campaign. Tuned timeouts and resolved."
    },
    {
      activity: "Late Night Swiggy & Code Review Session",
      location: "Home Workstation",
      people: "Self",
      occasion: "Sprint Deadline",
      date: "2026-07-16",
      time: "23:00",
      duration: "2h",
      category: "Work",
      mood: "hard",
      notes: "Reviewed 14 PRs for Friday deployment while eating late dinner."
    },
    {
      activity: "Sunday Recovery Nap & Acoustic Guitar Strumming",
      location: "Living Room",
      people: "Self, Milo",
      occasion: "Decompression",
      date: "2026-07-26",
      time: "15:00",
      duration: "2h",
      category: "Leisure",
      mood: "okay",
      notes: "Milo curled up on guitar case while practicing fingerstyle blues."
    },

    // --- AUGUST 2026 (Viral Fever & Recovery) ---
    {
      activity: "Doctor Consultation: Viral Fever & Cold",
      location: "Apollo Clinic Adyar",
      people: "Dr. Ramanathan",
      occasion: "Health Check",
      date: "2026-08-04",
      time: "11:00",
      duration: "45m",
      category: "Health",
      mood: "hard",
      notes: "Temperature 101.4F. Prescribed paracetamol, zinc supplements, and strict 5-day bed rest."
    },
    {
      activity: "Recovering with Hot Rasam Rice & Tamil Classics",
      location: "Master Bedroom",
      people: "Amma (on phone)",
      occasion: "Sick Day",
      date: "2026-08-06",
      time: "13:30",
      duration: "3h",
      category: "Health",
      mood: "okay",
      notes: "Fever breaking. Read Kalki's historical essays and rested."
    },
    {
      activity: "First Workout Post-Fever: Light Deload Mobility",
      location: "Slam Fitness Adyar",
      people: "Self",
      occasion: "Recovery Gym",
      date: "2026-08-14",
      time: "07:30",
      duration: "40m",
      category: "Fitness",
      mood: "good",
      notes: "Light kettlebell swings, hip openers, and slow 15-minute incline walking."
    },

    // --- SEPTEMBER 2026 (Ooty Road Trip & Vacation) ---
    {
      activity: "Skoda Slavia Pre-Trip Check & Wheel Pressure",
      location: "Shell OMR",
      people: "Self",
      occasion: "Travel Prep",
      date: "2026-09-11",
      time: "19:00",
      duration: "30m",
      category: "Vehicles",
      mood: "great",
      notes: "Filled tank, checked coolant, washer fluid, and tire pressure set to 33 PSI."
    },
    {
      activity: "Chennai to Ooty Road Trip Drive (via Salem - Mettupalayam)",
      location: "NH 44 & Nilgiri Ghat Road",
      people: "Self, Karthik Sundaram",
      occasion: "Vacation",
      date: "2026-09-12",
      time: "05:30",
      duration: "9h",
      category: "Travel",
      mood: "great",
      notes: "Slavia handled the 36 hairpin bends with effortless torque. Beautiful mountain mist."
    },
    {
      activity: "Doddabetta Peak Trek & Nilgiri Tea Factory Visit",
      location: "Ooty & Coonoor",
      people: "Self, Karthik",
      occasion: "Sightseeing",
      date: "2026-09-13",
      time: "10:00",
      duration: "5h",
      category: "Travel",
      mood: "great",
      notes: "Crisp 14°C weather. Sampled single-estate silver needle white tea."
    },
    {
      activity: "Scenic Coonoor Cafe Lunch & Pine Forest Walk",
      location: "Open Cup Cafe, Coonoor",
      people: "Self, Karthik",
      occasion: "Vacation",
      date: "2026-09-14",
      time: "13:00",
      duration: "3h",
      category: "Travel",
      mood: "great",
      notes: "Woodfired sourdough pizza and artisanal cold brew overlooking Nilgiri valley."
    },
    {
      activity: "Return Drive: Ooty to Chennai & Car Unpacking",
      location: "Salem-Chennai Expressway",
      people: "Self, Karthik",
      occasion: "Travel Return",
      date: "2026-09-16",
      time: "08:00",
      duration: "8h 30m",
      category: "Travel",
      mood: "good",
      notes: "Smooth drive back. Slavia delivered 17.3 km/L on highway cruise."
    },

    // --- OCTOBER 2026 (Work Deep Dive & Diwali Prep) ---
    {
      activity: "Client Architectural Review: Multi-Tenant Schema Isolation",
      location: "SquareShift Conference Room",
      people: "VP Engineering Client, Architect Team",
      occasion: "Client Milestone",
      date: "2026-10-06",
      time: "14:00",
      duration: "2h",
      category: "Work",
      mood: "great",
      notes: "Demonstrated zero-downtime row-level security migration strategy. Client signed off."
    },
    {
      activity: "New Deadlift PR: 160 kg for 3 Clean Reps",
      location: "Slam Fitness Adyar",
      people: "Coach Vignesh",
      occasion: "Strength Milestone",
      date: "2026-10-18",
      time: "07:45",
      duration: "1h 15m",
      category: "Fitness",
      mood: "great",
      notes: "Form stayed rock solid. Chalked hands, mixed grip. Lifetime personal best!"
    },
    {
      activity: "Deep Cleaning Home & Balcony Herb Gardening",
      location: "Home Adyar",
      people: "Self, Lakshmi",
      occasion: "Home Care",
      date: "2026-10-24",
      time: "10:00",
      duration: "3h 30m",
      category: "Home",
      mood: "good",
      notes: "Repotted curry leaf, mint, and basil plants. Jet-washed balcony tiles."
    },

    // --- NOVEMBER 2026 (Diwali Festival & Year-End Recalibration) ---
    {
      activity: "Diwali Sweets & Savouries Shopping at Grand Sweets",
      location: "Grand Sweets & Snacks Adyar",
      people: "Deepa, Amma",
      occasion: "Diwali Shopping",
      date: "2026-11-05",
      time: "17:30",
      duration: "1h 45m",
      category: "Family",
      mood: "great",
      notes: "Bought Kai Murukku, Mysore Pak, and mixture boxes for family and neighbours."
    },
    {
      activity: "Diwali Ganga Snanam & Traditional Family Feast",
      location: "Adyar Home",
      people: "Appa, Amma, Deepa, Self, Karthik",
      occasion: "Diwali Festival",
      date: "2026-11-08",
      time: "05:30",
      duration: "6h",
      category: "Family",
      mood: "great",
      notes: "Aromatherapy gingelly oil bath, new silk kurta, sparklers with Leo in courtyard, grand plantain leaf feast."
    },
    {
      activity: "Post-Diwali Health Reset: 16-Hour Fast & Green Smoothie",
      location: "Home Kitchen",
      people: "Self",
      occasion: "Health Recalibration",
      date: "2026-11-12",
      time: "12:00",
      duration: "30m",
      category: "Health",
      mood: "good",
      notes: "Broke fast with spinach, ginger, cucumber, and whey isolate protein shake."
    },
    {
      activity: "Annual Financial Portfolio Audit & Rebalancing",
      location: "Study Workstation",
      people: "Self",
      occasion: "Personal Finance",
      date: "2026-11-25",
      time: "15:00",
      duration: "2h 30m",
      category: "Finance",
      mood: "great",
      notes: "Audited equity mutual funds, PPF, NPS, and liquid emergency reserves. All tracking ahead of plan."
    },
    {
      activity: "Deepa's Birthday Dinner & Cake Celebration",
      location: "The Flying Elephant, Park Hyatt Chennai",
      people: "Deepa, Appa, Amma, Karthik, Self",
      occasion: "Birthday Celebration",
      date: "2026-11-30",
      time: "20:00",
      duration: "2h 45m",
      category: "Family",
      mood: "great",
      notes: "Celebrated Deepa's 29th birthday with Belgian chocolate truffle cake and multi-cuisine dinner."
    }
  ];

  // 2. AI BATCH LOGS (Fast Natural Language Ingestion via AI Modal)
  const batchLogs: AiBatchLogRow[] = [
    {
      id: "b0000001-0000-0000-0000-000000000001",
      raw_input: "Spent 450 on filter coffee and snacks with team at Rayar's Mess",
      summary: "Recorded Food & Dining expense of ₹450 paid via PhonePe Wallet",
      created_items: [{ table: "history_expenses", id: "exp-quick-001" }],
      is_reverted: false,
      created_at: "2026-06-12T17:45:00Z"
    },
    {
      id: "b0000001-0000-0000-0000-000000000002",
      raw_input: "Filled petrol in Slavia 4200 Shell OMR 40.5 liters at 14660 km",
      summary: "Logged 40.5L fuel fill-up for Skoda Slavia and posted ₹4,200 expense",
      created_items: [
        { table: "vehicle_fuel_logs", id: "fuel-quick-001" },
        { table: "history_expenses", id: "exp-quick-002" }
      ],
      is_reverted: false,
      created_at: "2026-08-08T09:35:00Z"
    },
    {
      id: "b0000001-0000-0000-0000-000000000003",
      raw_input: "Read 25 pages of Deep Work by Cal Newport today",
      summary: "Logged 25 units under habit 'Reading (pages)' and added learning event",
      created_items: [
        { table: "habit_data", id: "habit-quick-001" },
        { table: "event_log", id: "event-quick-001" }
      ],
      is_reverted: false,
      created_at: "2026-09-04T22:15:00Z"
    },
    {
      id: "b0000001-0000-0000-0000-000000000004",
      raw_input: "Remind me to service Hunter 350 next Saturday at 10am priority high",
      summary: "Created high priority task 'Service Hunter 350' due on Saturday",
      created_items: [{ table: "tasks", id: "task-quick-001" }],
      is_reverted: false,
      created_at: "2026-10-02T11:00:00Z"
    },
    {
      id: "b0000001-0000-0000-0000-000000000005",
      raw_input: "Paid 1800 for Leo full grooming and shampoo at HUFT",
      summary: "Logged grooming event for pet Leo and recorded ₹1,800 pet care expense",
      created_items: [
        { table: "pet_logs", id: "pet-quick-001" },
        { table: "history_expenses", id: "exp-quick-003" }
      ],
      is_reverted: false,
      created_at: "2026-10-12T15:10:00Z"
    },
    // REVERTED BATCH LOGS (Testing Undo / Revert Functionality!)
    {
      id: "b0000001-0000-0000-0000-000000000006",
      raw_input: "Accidentally typed: spent 85000 on luxury watch at Phoenix",
      summary: "Erroneous shopping expense undone by user",
      created_items: [{ table: "history_expenses", id: "exp-reverted-001" }],
      is_reverted: true, // Reverted!
      created_at: "2026-07-20T19:30:00Z"
    },
    {
      id: "b0000001-0000-0000-0000-000000000007",
      raw_input: "Delete duplicate task: Buy groceries at Adyar Nature's Basket",
      summary: "Duplicate task creation reverted via undo action",
      created_items: [{ table: "tasks", id: "task-reverted-001" }],
      is_reverted: true, // Reverted!
      created_at: "2026-11-10T14:20:00Z"
    }
  ];

  // 3. AI DAILY USAGE (183 days from 2026-06-01 to 2026-11-30)
  const aiDailyUsage: AiDailyUsageRow[] = [];
  const cur = parseISO("2026-06-01");
  for (let i = 0; i < 183; i++) {
    const dStr = format(new Date(cur.getTime() + i * 86400000), "yyyy-MM-dd");
    // Realistic daily queries between 2 and 14
    const count = rng.randInt(2, 12);
    aiDailyUsage.push({
      date: dStr,
      count
    });
  }

  // 4. PUSH SUBSCRIPTIONS
  const pushSubscriptions: PushSubscriptionRow[] = [
    {
      endpoint: "https://fcm.googleapis.com/fcm/send/dK912jALsk1:APA91bF8x192...chrome-mac",
      p256dh: "BNcRnPILNsO028KlxqM+3L9k8U2f18Y9sKx...",
      auth: "5K19z8Lp20==",
      device_name: "MacBook Pro M3 (Chrome 131)"
    },
    {
      endpoint: "https://web.push.apple.com/QK192084/send/ios-safari-pwa",
      p256dh: "BDx92KL01948Lkjsd0912Kjsad0129Kj...",
      auth: "91Kz00Lkp==",
      device_name: "iPhone 15 Pro (Safari PWA)"
    },
    {
      endpoint: "https://wns2-sn1p.notify.windows.com/w/?token=aW1wODQ...",
      p256dh: "BM91024Lkd0912Lkjsad09123LKjasd...",
      auth: "4Lpz091Km==",
      device_name: "SquareShift Work PC (Edge)"
    }
  ];

  return {
    activities,
    batchLogs,
    aiDailyUsage,
    pushSubscriptions
  };
}
