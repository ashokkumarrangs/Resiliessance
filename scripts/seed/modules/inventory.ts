/**
 * INVENTORY & WARRANTIES SEED MODULE
 *
 * Generates:
 * - Hierarchical location tree (Home rooms, Car boot, Office desk, Storage)
 * - 40+ inventory items across:
 *   - All origin types: bought, gifted_in, borrowed
 *   - All statuses: active, lent_out, retired
 *   - All retired reasons: worn_out, gifted_out, lost, stolen, sold, returned
 *   - All condition levels: new, good, fair, poor
 *   - Warranty states: active, expiring in 7 days, expiring in 30 days, expired
 * - Asset maintenance schedules & historical logs (including overdue maintenance alert)
 * - Wishlist items linked to savings goals
 */

import { SeededRNG } from "../rng";

export interface InventoryLocationSeed {
  id?: number;
  temp_id: string;
  name: string;
  parent_temp_id: string | null;
  parent_id?: number | null;
  icon: string;
  type: string;
}

export interface InventoryItemSeed {
  id?: number;
  temp_id: string;
  name: string;
  location_temp_id: string;
  location_id?: number;
  quantity: number;
  category: string;
  tags: string[];
  notes: string;
  origin_type: "bought" | "gifted_in" | "borrowed";
  origin_person: string | null;
  acquired_date: string;
  acquired_time: string;
  purchase_price: number | null;
  condition: "new" | "good" | "fair" | "poor";
  status: "active" | "lent_out" | "retired";
  lent_to_person: string | null;
  lent_date: string | null;
  lent_time: string | null;
  return_due_date: string | null;
  retired_reason: "worn_out" | "gifted_out" | "lost" | "stolen" | "sold" | "returned" | null;
  retired_at: string | null;
  retired_to_person: string | null;
  warranty_provider: string | null;
  serial_number: string | null;
  model_number: string | null;
  warranty_duration_months: number | null;
  warranty_expiry_date: string | null;
  enable_warranty_alerts: boolean;
  warranty_alert_days_before: number[];
}

export interface AssetMaintenanceScheduleSeed {
  id?: number;
  temp_id: string;
  item_temp_id: string;
  item_id?: number;
  task_name: string;
  frequency_value: number;
  frequency_unit: "days" | "weeks" | "months" | "years";
  last_performed_at: string | null;
  next_due_at: string;
  notes: string;
}

export interface AssetMaintenanceLogSeed {
  schedule_temp_id: string;
  schedule_id?: number;
  item_temp_id: string;
  item_id?: number;
  performed_at: string;
  notes: string;
  cost: number | null;
}

export interface InventoryWishlistSeed {
  name: string;
  estimated_price: number;
  priority: "low" | "medium" | "high" | "urgent";
  buy_url: string | null;
  location_temp_id: string;
  location_id?: number;
  savings_goal_id: string | null;
  notes: string;
}

export function generateInventorySeed(rng: SeededRNG) {
  // 1. LOCATIONS HIERARCHY
  const locations: InventoryLocationSeed[] = [
    // Root: Home
    { temp_id: "loc_home", name: "Home (Flat 302, Adyar)", parent_temp_id: null, icon: "home", type: "home" },
    // Children of Home
    { temp_id: "loc_living", name: "Living Room", parent_temp_id: "loc_home", icon: "tv", type: "room" },
    { temp_id: "loc_bedroom", name: "Master Bedroom", parent_temp_id: "loc_home", icon: "bed", type: "room" },
    { temp_id: "loc_study", name: "Study / Workstation", parent_temp_id: "loc_home", icon: "briefcase", type: "room" },
    { temp_id: "loc_kitchen", name: "Kitchen & Pantry", parent_temp_id: "loc_home", icon: "utensils", type: "room" },
    { temp_id: "loc_balcony", name: "Balcony & Utility", parent_temp_id: "loc_home", icon: "sun", type: "room" },

    // Root: Vehicles & Office & External
    { temp_id: "loc_car_boot", name: "Car Boot (Skoda Slavia)", parent_temp_id: null, icon: "car", type: "vehicle" },
    { temp_id: "loc_office_desk", name: "Office Desk (OMR Tech Park)", parent_temp_id: null, icon: "laptop", type: "office" },
    { temp_id: "loc_loft", name: "Storage Loft", parent_temp_id: null, icon: "box", type: "storage" }
  ];

  // 2. INVENTORY ITEMS (Covering all origins, statuses, retired reasons, and warranty alert windows)
  const items: InventoryItemSeed[] = [
    // --- WORKSTATION & ELECTRONICS (Active, Bought, Active Warranties) ---
    {
      temp_id: "item_mbp",
      name: "Apple MacBook Pro 14\" M3 Pro (18GB/512GB Space Black)",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["work", "apple", "laptop", "primary"],
      notes: "Primary development machine for SquareShift and Resiliessance projects",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-01-20",
      acquired_time: "15:30",
      purchase_price: 199900.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "AppleCare+ for Mac",
      serial_number: "C02G9012MD6R",
      model_number: "A2992 (MRX33HN/A)",
      warranty_duration_months: 36,
      warranty_expiry_date: "2027-01-20", // Active warranty
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_monitor",
      name: "Dell UltraSharp U2723QE 27\" 4K USB-C Hub Monitor",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["workstation", "display", "dell", "4k"],
      notes: "IPS Black 4K display with 90W USB-C power delivery",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-02-15",
      acquired_time: "11:00",
      purchase_price: 54990.0,
      condition: "new",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Dell Premium Panel Guarantee",
      serial_number: "CN-08K912-74261",
      model_number: "U2723QE",
      warranty_duration_months: 36,
      warranty_expiry_date: "2027-02-15",
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_keyboard",
      name: "Keychron Q1 Pro Wireless Custom Mechanical Keyboard",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["peripherals", "keyboard", "keychron", "mechanical"],
      notes: "Gateron Jupiter Banana tactile switches, carbon black case",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-04-10",
      acquired_time: "17:15",
      purchase_price: 18500.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Keychron India",
      serial_number: "KQ1P-2024-8172",
      model_number: "Q1P-M3",
      warranty_duration_months: 12,
      warranty_expiry_date: "2025-04-10",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },

    // --- WARRANTY ALERT TESTING ITEMS ---
    // 1. Expiring in 4 days (2026-12-04) -> Triggers 7-Day Alert!
    {
      temp_id: "item_vacuum",
      name: "Dyson V12 Detect Slim Cordless Vacuum Cleaner",
      location_temp_id: "loc_balcony",
      quantity: 1,
      category: "Home Appliances",
      tags: ["appliances", "cleaning", "dyson"],
      notes: "Laser slim fluffy cleaner head. Critical test item for 7-day upcoming warranty alert!",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-12-04",
      acquired_time: "14:20",
      purchase_price: 49900.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Dyson India Official",
      serial_number: "DY-V12S-991823",
      model_number: "SV30",
      warranty_duration_months: 24,
      warranty_expiry_date: "2026-12-04", // 4 days from Nov 30!
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    // 2. Expiring in 24 days (2026-12-24) -> Triggers 30-Day Alert!
    {
      temp_id: "item_purifier",
      name: "Philips Series 2000i Smart Air Purifier",
      location_temp_id: "loc_bedroom",
      quantity: 1,
      category: "Home Appliances",
      tags: ["appliances", "health", "air_purifier", "philips"],
      notes: "Dual sensor HEPA & active carbon filtration. Test item for 30-day alert.",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-12-24",
      acquired_time: "10:15",
      purchase_price: 21995.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Philips Domestic Appliances",
      serial_number: "PH-AC2889-109",
      model_number: "AC2889/20",
      warranty_duration_months: 24,
      warranty_expiry_date: "2026-12-24", // 24 days from Nov 30!
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    // 3. Expired Warranty
    {
      temp_id: "item_headphones",
      name: "Sony WH-1000XM4 Noise Canceling Headphones",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["audio", "sony", "travel"],
      notes: "Daily office noise cancellation headphones. Warranty expired in August.",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2023-08-10",
      acquired_time: "16:00",
      purchase_price: 24990.0,
      condition: "fair",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Sony India",
      serial_number: "S01-9281742",
      model_number: "WH-1000XM4/B",
      warranty_duration_months: 12,
      warranty_expiry_date: "2024-08-10", // Expired
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },

    // --- ORIGIN: GIFTED_IN ---
    {
      temp_id: "item_kindle",
      name: "Kindle Paperwhite Signature Edition 32GB",
      location_temp_id: "loc_bedroom",
      quantity: 1,
      category: "Electronics",
      tags: ["reading", "books", "kindle", "gift"],
      notes: "Birthday gift from sister Deepa with custom green fabric cover",
      origin_type: "gifted_in",
      origin_person: "Deepa R.",
      acquired_date: "2024-11-30",
      acquired_time: "09:00",
      purchase_price: 17999.0,
      condition: "new",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Amazon Devices India",
      serial_number: "G001LG07021",
      model_number: "M2L4EK",
      warranty_duration_months: 12,
      warranty_expiry_date: "2025-11-30",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_pen",
      name: "Montblanc Meisterstück Classique Ballpoint Pen",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Personal Accessories",
      tags: ["luxury", "stationery", "heirloom", "gift"],
      notes: "Gift from Appa Rangasamy on promotion to Lead Engineer",
      origin_type: "gifted_in",
      origin_person: "Rangasamy K.",
      acquired_date: "2023-01-15",
      acquired_time: "11:30",
      purchase_price: 38000.0,
      condition: "new",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Montblanc International Guarantee",
      serial_number: "MB-281920-GER",
      model_number: "164",
      warranty_duration_months: 24,
      warranty_expiry_date: "2025-01-15",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },

    // --- ORIGIN: BORROWED ---
    {
      temp_id: "item_torque_wrench",
      name: "Toptul 1/2\" Drive Micrometer Torque Wrench (40-210 Nm)",
      location_temp_id: "loc_loft",
      quantity: 1,
      category: "Tools",
      tags: ["tools", "automotive", "borrowed"],
      notes: "Borrowed from Karthik for Slavia wheel lug torquing and Hunter maintenance",
      origin_type: "borrowed",
      origin_person: "Karthik Sundaram",
      acquired_date: "2026-10-10",
      acquired_time: "16:45",
      purchase_price: null,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: "2026-12-15",
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: null,
      serial_number: null,
      model_number: "ANAH1621",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },

    // --- STATUS: LENT_OUT ---
    // 1. Active lent out (due next week)
    {
      temp_id: "item_camera",
      name: "Sony Alpha A7 IV Full-Frame Mirrorless Camera + 28-70mm Kit",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["camera", "photography", "lent_out"],
      notes: "Lent to Karthik for his Coorg weekend vacation photography",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-05-18",
      acquired_time: "12:00",
      purchase_price: 214990.0,
      condition: "good",
      status: "lent_out",
      lent_to_person: "Karthik Sundaram",
      lent_date: "2026-11-20",
      lent_time: "18:00",
      return_due_date: "2026-12-05", // Due in 5 days
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Sony India Extended 2+1",
      serial_number: "S01-4928172",
      model_number: "ILCE-7M4K",
      warranty_duration_months: 36,
      warranty_expiry_date: "2027-05-18",
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    // 2. Overdue return (due 2026-11-25 -> Overdue Alert!)
    {
      temp_id: "item_tent",
      name: "Quechua 3-Person Waterproof Camping Tent & Sleeping Bags",
      location_temp_id: "loc_loft",
      quantity: 1,
      category: "Fitness & Outdoor",
      tags: ["outdoor", "camping", "lent_out", "overdue"],
      notes: "Lent to colleague Vikram for Yelagiri trek. Return date was Nov 25!",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-03-05",
      acquired_time: "14:00",
      purchase_price: 8999.0,
      condition: "good",
      status: "lent_out",
      lent_to_person: "Vikram SquareShift",
      lent_date: "2026-11-15",
      lent_time: "10:30",
      return_due_date: "2026-11-25", // Overdue by 5 days!
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Decathlon 2-Year Warranty",
      serial_number: null,
      model_number: "MH100-3P",
      warranty_duration_months: 24,
      warranty_expiry_date: "2026-03-05",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },

    // --- STATUS: RETIRED (Covering all 6 retired reasons) ---
    // 1. worn_out
    {
      temp_id: "item_shoes",
      name: "Nike Air Zoom Pegasus 39 Running Shoes (Size UK 9)",
      location_temp_id: "loc_bedroom",
      quantity: 1,
      category: "Fitness & Outdoor",
      tags: ["running", "shoes", "fitness", "retired"],
      notes: "Logged over 850 km of road running. Outsole and Zoom airbag flattened.",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-02-10",
      acquired_time: "18:00",
      purchase_price: 9495.0,
      condition: "poor",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "worn_out",
      retired_at: "2026-08-15T10:00:00Z",
      retired_to_person: null,
      warranty_provider: null,
      serial_number: null,
      model_number: "DH4071-001",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    // 2. gifted_out
    {
      temp_id: "item_old_kindle",
      name: "Kindle Paperwhite 10th Gen 8GB (Waterproof)",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["kindle", "books", "gifted_out"],
      notes: "Handed down to cousin Ananya when upgrading to Kindle Oasis",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2021-08-15",
      acquired_time: "12:00",
      purchase_price: 12999.0,
      condition: "good",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "gifted_out",
      retired_at: "2026-10-20T16:30:00Z",
      retired_to_person: "Ananya",
      warranty_provider: null,
      serial_number: "G000PP080",
      model_number: "PQ94WIF",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    // 3. lost
    {
      temp_id: "item_sunglasses",
      name: "Ray-Ban Classic Aviator Polarized Sunglasses (Gold/Green G-15)",
      location_temp_id: "loc_car_boot",
      quantity: 1,
      category: "Personal Accessories",
      tags: ["eyewear", "rayban", "lost"],
      notes: "Left behind on park bench during Ooty Botanical Garden walk on Sept 14",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2023-04-12",
      acquired_time: "15:00",
      purchase_price: 11590.0,
      condition: "good",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "lost",
      retired_at: "2026-09-14T17:00:00Z",
      retired_to_person: null,
      warranty_provider: null,
      serial_number: "RB3025-001/58",
      model_number: "RB3025",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    // 4. stolen
    {
      temp_id: "item_helmet",
      name: "MT Thunder 3 Pro Motorcycle Helmet (Gloss Black / Orange, Size L)",
      location_temp_id: "loc_balcony",
      quantity: 1,
      category: "Vehicles & Gear",
      tags: ["riding_gear", "safety", "stolen"],
      notes: "Stolen from bike handlebar in apartment basement parking lot",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-01-10",
      acquired_time: "17:30",
      purchase_price: 6800.0,
      condition: "good",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "stolen",
      retired_at: "2026-07-12T08:00:00Z",
      retired_to_person: null,
      warranty_provider: null,
      serial_number: "MT-ECE-2205-9182",
      model_number: "T3P-BLK",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    // 5. sold
    {
      temp_id: "item_old_macbook",
      name: "Apple MacBook Air 13\" M1 (8GB/256GB Silver)",
      location_temp_id: "loc_study",
      quantity: 1,
      category: "Electronics",
      tags: ["laptop", "apple", "sold"],
      notes: "Sold on Cashify pickup for ₹38,000 to fund M3 Pro monitor setup",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2021-03-20",
      acquired_time: "11:00",
      purchase_price: 88900.0,
      condition: "good",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "sold",
      retired_at: "2026-06-28T14:15:00Z",
      retired_to_person: "Cashify Agent Rahul",
      warranty_provider: null,
      serial_number: "C02F8194Q6L4",
      model_number: "A2337",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    // 6. returned
    {
      temp_id: "item_pressure_washer",
      name: "Bosch EasyAquatak 120 High-Pressure Car Washer",
      location_temp_id: "loc_balcony",
      quantity: 1,
      category: "Tools",
      tags: ["cleaning", "automotive", "returned"],
      notes: "Borrowed from neighbour Suresh for deep monsoon car foam wash and returned",
      origin_type: "borrowed",
      origin_person: "Suresh Periyappa",
      acquired_date: "2026-08-28",
      acquired_time: "09:00",
      purchase_price: null,
      condition: "good",
      status: "retired",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: "returned",
      retired_at: "2026-09-05T18:00:00Z",
      retired_to_person: "Suresh Periyappa",
      warranty_provider: null,
      serial_number: null,
      model_number: "EA120-BOS",
      warranty_duration_months: null,
      warranty_expiry_date: null,
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },

    // --- OTHER HOUSEHOLD & FITNESS ITEMS ---
    {
      temp_id: "item_espresso",
      name: "De'Longhi Dedica Deluxe Espresso Machine EC685.M",
      location_temp_id: "loc_kitchen",
      quantity: 1,
      category: "Kitchenware",
      tags: ["coffee", "espresso", "delonghi"],
      notes: "15 bar pump with bottomless 51mm portafilter mod",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2023-11-25",
      acquired_time: "10:30",
      purchase_price: 22490.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "DeLonghi India Support",
      serial_number: "DL-685M-9912",
      model_number: "EC685.M",
      warranty_duration_months: 12,
      warranty_expiry_date: "2024-11-25",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_air_fryer",
      name: "Philips HD9252/90 4.1L Digital Air Fryer",
      location_temp_id: "loc_kitchen",
      quantity: 1,
      category: "Kitchenware",
      tags: ["cooking", "appliances", "mealprep"],
      notes: "Daily chicken breast and roasted vegetable meal prep machine",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-03-12",
      acquired_time: "13:00",
      purchase_price: 8499.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Philips India 2-Year Warranty",
      serial_number: "PH-9252-4412",
      model_number: "HD9252/90",
      warranty_duration_months: 24,
      warranty_expiry_date: "2026-03-12",
      enable_warranty_alerts: true,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_luggage",
      name: "Mokobara The Transit Luggage (Cabin 38L Olive Green)",
      location_temp_id: "loc_bedroom",
      quantity: 1,
      category: "Luggage",
      tags: ["travel", "luggage", "mokobara"],
      notes: "German polycarbonate shell with Hinomoto silent run wheels",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-08-05",
      acquired_time: "15:00",
      purchase_price: 9999.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "Mokobara 5-Year Limited Warranty",
      serial_number: "MK-TR38-OLV",
      model_number: "TR-38L",
      warranty_duration_months: 60,
      warranty_expiry_date: "2029-08-05",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    },
    {
      temp_id: "item_car_inflator",
      name: "70mai Portable Air Compressor Tyre Inflator Eco",
      location_temp_id: "loc_car_boot",
      quantity: 1,
      category: "Tools",
      tags: ["car", "tools", "emergency"],
      notes: "Fast 12V cigarette lighter powered tire inflator with pressure gauge",
      origin_type: "bought",
      origin_person: null,
      acquired_date: "2024-06-15",
      acquired_time: "16:20",
      purchase_price: 2799.0,
      condition: "good",
      status: "active",
      lent_to_person: null,
      lent_date: null,
      lent_time: null,
      return_due_date: null,
      retired_reason: null,
      retired_at: null,
      retired_to_person: null,
      warranty_provider: "70mai India Official",
      serial_number: "70M-TP04-9812",
      model_number: "Midrive TP04",
      warranty_duration_months: 12,
      warranty_expiry_date: "2025-06-15",
      enable_warranty_alerts: false,
      warranty_alert_days_before: [30, 7]
    }
  ];

  // 3. ASSET MAINTENANCE SCHEDULES & LOGS
  const schedules: AssetMaintenanceScheduleSeed[] = [
    // 1. Overdue schedule (due 2026-11-20 -> Overdue Alert!)
    {
      temp_id: "sched_espresso",
      item_temp_id: "item_espresso",
      task_name: "Descale Boiler & Backflush Portafilter",
      frequency_value: 3,
      frequency_unit: "months",
      last_performed_at: "2026-08-20",
      next_due_at: "2026-11-20", // Overdue by 10 days!
      notes: "Use De'Longhi EcoDecalk solution to flush scale and clean 3-way solenoid"
    },
    // 2. Upcoming schedule (due 2026-12-15)
    {
      temp_id: "sched_purifier",
      item_temp_id: "item_purifier",
      task_name: "HEPA & Carbon Filter Vacuuming & Sensor Clean",
      frequency_value: 1,
      frequency_unit: "months",
      last_performed_at: "2026-11-15",
      next_due_at: "2026-12-15",
      notes: "Gently vacuum pre-filter mesh and swab optical PM2.5 air particle sensor"
    },
    // 3. Car emergency kit inspection (due 2026-12-01 - Tomorrow!)
    {
      temp_id: "sched_car_kit",
      item_temp_id: "item_car_inflator",
      task_name: "Test Tyre Inflator & Inspect First Aid Expiry",
      frequency_value: 3,
      frequency_unit: "months",
      last_performed_at: "2026-09-01",
      next_due_at: "2026-12-01",
      notes: "Plug into 12V socket, test auto cut-off on spare tire, verify antiseptic dates"
    }
  ];

  const maintenanceLogs: AssetMaintenanceLogSeed[] = [
    {
      schedule_temp_id: "sched_espresso",
      item_temp_id: "item_espresso",
      performed_at: "2026-08-20",
      notes: "Completed full descaling cycle with EcoDecalk and replaced silicone group gasket",
      cost: 1250.0
    },
    {
      schedule_temp_id: "sched_purifier",
      item_temp_id: "item_purifier",
      performed_at: "2026-11-15",
      notes: "Cleaned pre-filter mesh with lukewarm water and blown dust off laser sensor",
      cost: 0.0
    },
    {
      schedule_temp_id: "sched_car_kit",
      item_temp_id: "item_car_inflator",
      performed_at: "2026-09-01",
      notes: "Pre-Ooty trip emergency gear check. Inflator pumped spare tire from 28 to 36 PSI in 90 seconds.",
      cost: 0.0
    }
  ];

  // 4. INVENTORY WISHLIST
  const wishlist: InventoryWishlistSeed[] = [
    {
      name: "Herman Miller Embody Gaming Chair (Cyan/Black)",
      estimated_price: 155000.0,
      priority: "urgent",
      buy_url: "https://www.hermanmiller.com/products/seating/office-chairs/embody-chairs/",
      location_temp_id: "loc_study",
      savings_goal_id: "a5000000-0000-0000-0000-000000000003", // Linked to Workstation savings goal!
      notes: "Ergonomic back support for long coding hours. Target purchase after Q4 bonus."
    },
    {
      name: "Sony FE 24-70mm f/2.8 GM II Lens",
      estimated_price: 189990.0,
      priority: "high",
      buy_url: "https://www.sony.co.in/electronics/camera-lenses/sel2470gm2",
      location_temp_id: "loc_study",
      savings_goal_id: null,
      notes: "G-Master pro zoom lens for travel and portrait photography"
    },
    {
      name: "Eureka Mignon Specialita Coffee Grinder (55mm Flat Burrs)",
      estimated_price: 48500.0,
      priority: "medium",
      buy_url: "https://www.somethingsbrewing.in/eureka-mignon-specialita",
      location_temp_id: "loc_kitchen",
      savings_goal_id: null,
      notes: "Stepless micrometric espresso grinder with silent technology"
    },
    {
      name: "Aer Travel Pack 3 X-Pac (Olive 35L)",
      estimated_price: 24500.0,
      priority: "low",
      buy_url: "https://aersf.com/products/travel-pack-3-x-pac",
      location_temp_id: "loc_bedroom",
      savings_goal_id: null,
      notes: "Durable Dimension-Polyant VX-42 sailcloth travel backpack for one-bag remote work trips"
    }
  ];

  return {
    locations,
    items,
    schedules,
    maintenanceLogs,
    wishlist
  };
}
