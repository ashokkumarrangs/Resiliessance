/**
 * VEHICLES SEED MODULE
 *
 * Generates comprehensive real-life automotive data:
 * - 2 vehicles: Skoda Slavia 1.5 TSI (Car) & Royal Enfield Hunter 350 (Bike)
 * - Monotonic odometer fuel logs with exact fuel economy calculations (km/L)
 * - Service records with workshop details and linked finance expenses
 * - Mileage inspection checkpoints
 * - Components across ALL wear states: Healthy, Warning (>=80%), Critical/Overdue by km (>100%), Overdue by months
 * - Replaced component history with realistic mechanical reasons
 */

import { SeededRNG } from "../rng";
import { ExpenseRow } from "./finance";

export interface VehicleConfigRow {
  id?: number;
  vehicle_name: string;
  registration_number: string;
  vehicle_type: "Car" | "Bike";
  fuel_type: "Petrol" | "Diesel" | "Electric" | "CNG";
  initial_odometer: number;
  insurance_expiry: string;
  next_service_date: string;
}

export interface VehicleFuelLogRow {
  vehicle_id?: number;
  vehicle_name: string;
  date: string;
  time: string;
  odometer: number;
  liters: number;
  amount: number;
  station: string;
  full_tank: boolean;
  mileage: number;
  full_tank_mileage: number;
  expense_id?: number;
  expense_ref?: ExpenseRow;
}

export interface VehicleServiceLogRow {
  vehicle_id?: number;
  vehicle_name: string;
  date: string;
  time: string;
  odometer: number;
  amount: number;
  service_center: string;
  details: string;
  expense_ref?: ExpenseRow;
}

export interface VehicleMileageLogRow {
  vehicle_id?: number;
  vehicle_name: string;
  date: string;
  time: string;
  odometer: number;
  notes: string;
}

export interface VehicleComponentRow {
  vehicle_id?: number;
  vehicle_name: string;
  component_name: string;
  category: "Fluids" | "Brakes" | "Filters" | "Electrical" | "Tires" | "Belts" | "Other";
  brand_model: string;
  cost: number;
  notes: string;
  installed_date: string;
  installed_odometer: number;
  limit_odometer: number | null;
  limit_months: number | null;
  is_active: boolean;
}

export interface VehicleComponentHistoryRow {
  vehicle_id?: number;
  vehicle_name: string;
  component_name: string;
  category: string;
  brand_model: string;
  installed_date: string;
  installed_odometer: number;
  replaced_date: string;
  replaced_odometer: number;
  distance_traveled: number;
  months_in_service: number;
  cost: number;
  replacement_reason: string;
}

export function generateVehiclesSeed(
  rng: SeededRNG,
  recordTx: (tx: ExpenseRow) => void
) {
  // 1. VEHICLE CONFIGURATIONS
  const vehicles: VehicleConfigRow[] = [
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      registration_number: "TN 09 CB 4482",
      vehicle_type: "Car",
      fuel_type: "Petrol",
      initial_odometer: 12500,
      insurance_expiry: "2027-03-15",
      next_service_date: "2026-12-10" // Upcoming service in 10 days
    },
    {
      vehicle_name: "Royal Enfield Hunter 350",
      registration_number: "TN 07 DC 8192",
      vehicle_type: "Bike",
      fuel_type: "Petrol",
      initial_odometer: 4800,
      insurance_expiry: "2026-12-05", // Expiring in 5 days (Alert trigger!)
      next_service_date: "2026-11-20" // Past due by 10 days (Overdue alert trigger!)
    }
  ];

  // 2. FUEL LOGS (Monotonic Odometer & Exact Distance / Liters Mileage)
  const fuelLogs: VehicleFuelLogRow[] = [];

  // 2a. Skoda Slavia Fill-ups
  const slaviaFillups = [
    { date: "2026-06-05", time: "18:40", odo: 12920, liters: 38.5, amt: 3965.5, station: "Shell OMR Sholinganallur" },
    { date: "2026-06-20", time: "08:15", odo: 13340, liters: 39.2, amt: 4037.6, station: "Indian Oil Adyar" },
    { date: "2026-07-06", time: "19:10", odo: 13780, liters: 40.1, amt: 4130.3, station: "HPCL Guindy" },
    { date: "2026-07-22", time: "20:05", odo: 14210, liters: 38.8, amt: 3996.4, station: "Shell OMR Sholinganallur" },
    { date: "2026-08-08", time: "09:30", odo: 14660, liters: 41.0, amt: 4223.0, station: "BPCL Velachery" },
    { date: "2026-08-25", time: "18:20", odo: 15120, liters: 39.5, amt: 4068.5, station: "Indian Oil Adyar" },
    // Ooty Trip fillups (High efficiency on highway, hill climb on return)
    { date: "2026-09-11", time: "21:30", odo: 15550, liters: 42.0, amt: 4326.0, station: "Shell OMR Sholinganallur" },
    { date: "2026-09-13", time: "13:45", odo: 16180, liters: 40.5, amt: 4212.0, station: "BPCL Coonoor" },
    { date: "2026-09-16", time: "22:15", odo: 16790, liters: 41.2, amt: 4284.8, station: "Indian Oil Ulundurpet Highway" },
    { date: "2026-10-04", time: "08:50", odo: 17220, liters: 39.8, amt: 4099.4, station: "HPCL Guindy" },
    { date: "2026-10-21", time: "19:00", odo: 17650, liters: 38.9, amt: 4006.7, station: "Shell OMR Sholinganallur" },
    { date: "2026-11-08", time: "11:20", odo: 18090, liters: 40.4, amt: 4161.2, station: "BPCL Velachery" },
    { date: "2026-11-26", time: "18:45", odo: 18510, liters: 39.0, amt: 4017.0, station: "Indian Oil Adyar" }
  ];

  let prevSlaviaOdo = 12500;
  for (const f of slaviaFillups) {
    const dist = f.odo - prevSlaviaOdo;
    const eff = parseFloat((dist / f.liters).toFixed(2));
    prevSlaviaOdo = f.odo;

    // Financial ledger expense
    const tx: ExpenseRow = {
      date: f.date,
      time: f.time,
      amount: f.amt,
      type: "Expense",
      account: "ICICI Amazon Pay Card",
      category: "Transport",
      subcategory: "Fuel",
      particular: `Skoda Slavia Petrol (${f.liters}L @ ₹${(f.amt / f.liters).toFixed(2)})`,
      vendor: f.station,
      place: f.station.includes("Coonoor") ? "Coonoor" : "Chennai",
      notes: `Full tank auto-cut at ${f.odo} km | Calculated mileage: ${eff} km/L`,
      tags: "transport, fuel, car, slavia"
    };
    recordTx(tx);

    fuelLogs.push({
      vehicle_name: "Skoda Slavia 1.5 TSI",
      date: f.date,
      time: f.time,
      odometer: f.odo,
      liters: f.liters,
      amount: f.amt,
      station: f.station,
      full_tank: true,
      mileage: eff,
      full_tank_mileage: eff,
      expense_ref: tx
    });
  }

  // 2b. Royal Enfield Hunter 350 Fill-ups
  const hunterFillups = [
    { date: "2026-06-08", time: "08:40", odo: 4940, liters: 9.5, amt: 978.5, station: "HPCL Adyar" },
    { date: "2026-06-23", time: "08:30", odo: 5090, liters: 9.2, amt: 947.6, station: "HPCL Adyar" },
    { date: "2026-07-08", time: "08:50", odo: 5240, liters: 9.4, amt: 968.2, station: "Indian Oil Besant Nagar" },
    { date: "2026-07-24", time: "09:15", odo: 5395, liters: 9.6, amt: 988.8, station: "HPCL Adyar" },
    { date: "2026-08-07", time: "08:20", odo: 5545, liters: 9.3, amt: 957.9, station: "Shell Thiruvanmiyur" },
    { date: "2026-08-22", time: "08:45", odo: 5700, liters: 9.5, amt: 978.5, station: "HPCL Adyar" },
    { date: "2026-09-05", time: "09:00", odo: 5855, liters: 9.4, amt: 968.2, station: "HPCL Adyar" },
    { date: "2026-09-20", time: "08:30", odo: 6010, liters: 9.6, amt: 988.8, station: "Indian Oil Besant Nagar" },
    { date: "2026-10-06", time: "08:50", odo: 6165, liters: 9.5, amt: 978.5, station: "HPCL Adyar" },
    { date: "2026-10-22", time: "08:40", odo: 6320, liters: 9.7, amt: 999.1, station: "Shell Thiruvanmiyur" },
    { date: "2026-11-06", time: "09:10", odo: 6475, liters: 9.5, amt: 978.5, station: "HPCL Adyar" },
    { date: "2026-11-22", time: "08:35", odo: 6630, liters: 9.6, amt: 988.8, station: "HPCL Adyar" }
  ];

  let prevHunterOdo = 4800;
  for (const f of hunterFillups) {
    const dist = f.odo - prevHunterOdo;
    const eff = parseFloat((dist / f.liters).toFixed(2));
    prevHunterOdo = f.odo;

    const tx: ExpenseRow = {
      date: f.date,
      time: f.time,
      amount: f.amt,
      type: "Expense",
      account: "PhonePe Wallet",
      category: "Transport",
      subcategory: "Fuel",
      particular: `Hunter 350 Petrol (${f.liters}L @ ₹${(f.amt / f.liters).toFixed(2)})`,
      vendor: f.station,
      place: "Adyar, Chennai",
      notes: `Bike fuel fill at ${f.odo} km | Mileage: ${eff} km/L`,
      tags: "transport, fuel, bike, hunter350"
    };
    recordTx(tx);

    fuelLogs.push({
      vehicle_name: "Royal Enfield Hunter 350",
      date: f.date,
      time: f.time,
      odometer: f.odo,
      liters: f.liters,
      amount: f.amt,
      station: f.station,
      full_tank: true,
      mileage: eff,
      full_tank_mileage: eff,
      expense_ref: tx
    });
  }

  // 3. SERVICE LOGS
  const serviceLogs: VehicleServiceLogRow[] = [];

  // Slavia 15k Periodic Maintenance
  const slaviaServiceTx: ExpenseRow = {
    date: "2026-08-12",
    time: "16:45",
    amount: 8450.0,
    type: "Expense",
    account: "HDFC Salary",
    category: "Transport",
    subcategory: "Vehicle Service",
    particular: "Skoda Slavia 15,000 km Scheduled Service",
    vendor: "Gurudev Skoda Service Guindy",
    place: "Guindy Industrial Estate, Chennai",
    notes: "15,000 km / 1st Year service. Engine oil Castrol 0W-20, oil filter, pollen filter replaced. Complete multi-point health check.",
    tags: "transport, car, service, maintenance"
  };
  recordTx(slaviaServiceTx);

  serviceLogs.push({
    vehicle_name: "Skoda Slavia 1.5 TSI",
    date: "2026-08-12",
    time: "16:45",
    odometer: 14850,
    amount: 8450.0,
    service_center: "Gurudev Skoda Guindy",
    details: "15,000 km / 1st Year Periodic Service. Engine oil replacement (Castrol EDGE 0W-20), oil filter, AC pollen filter, brake cleaning, fluid top-ups.",
    expense_ref: slaviaServiceTx
  });

  // Slavia Wheel Alignment & Balancing
  const slaviaAlignTx: ExpenseRow = {
    date: "2026-10-05",
    time: "11:30",
    amount: 1200.0,
    type: "Expense",
    account: "PhonePe Wallet",
    category: "Transport",
    subcategory: "Vehicle Service",
    particular: "Slavia Wheel Alignment & 4-Wheel Balancing",
    vendor: "BM Tyres Adyar",
    place: "Adyar, Chennai",
    notes: "Post-Ooty trip steering alignment and tire rotation",
    tags: "transport, car, maintenance, tyres"
  };
  recordTx(slaviaAlignTx);

  serviceLogs.push({
    vehicle_name: "Skoda Slavia 1.5 TSI",
    date: "2026-10-05",
    time: "11:30",
    odometer: 17250,
    amount: 1200.0,
    service_center: "BM Tyres Adyar",
    details: "Computerized wheel alignment, 4-wheel dynamic balancing, tire rotation and nitrogen purge.",
    expense_ref: slaviaAlignTx
  });

  // Hunter 350 5k Service
  const hunterServiceTx: ExpenseRow = {
    date: "2026-06-25",
    time: "15:30",
    amount: 1450.0,
    type: "Expense",
    account: "PhonePe Wallet",
    category: "Transport",
    subcategory: "Vehicle Service",
    particular: "Hunter 350 5,000 km 2nd Free Service",
    vendor: "Royal Enfield Adyar",
    place: "Adyar, Chennai",
    notes: "Semi-synthetic engine oil change, oil filter, tappet clearance inspection, brake pad cleaning",
    tags: "transport, bike, service, hunter350"
  };
  recordTx(hunterServiceTx);

  serviceLogs.push({
    vehicle_name: "Royal Enfield Hunter 350",
    date: "2026-06-25",
    time: "15:30",
    odometer: 5120,
    amount: 1450.0,
    service_center: "Royal Enfield Adyar Company Store",
    details: "5,000 km 2nd Service. Motul semi-synthetic engine oil replacement, oil filter, chain tension adjustment, clutch play check.",
    expense_ref: hunterServiceTx
  });

  // Hunter 350 Chain Maintenance
  const hunterChainTx: ExpenseRow = {
    date: "2026-09-14",
    time: "17:15",
    amount: 350.0,
    type: "Expense",
    account: "PhonePe Wallet",
    category: "Transport",
    subcategory: "Vehicle Service",
    particular: "Hunter 350 Drive Chain Clean & Lube",
    vendor: "Royal Enfield Adyar",
    place: "Adyar, Chennai",
    notes: "Drive chain high-pressure degrease and Motul off-road paste lube",
    tags: "transport, bike, maintenance, chain"
  };
  recordTx(hunterChainTx);

  serviceLogs.push({
    vehicle_name: "Royal Enfield Hunter 350",
    date: "2026-09-14",
    time: "17:15",
    odometer: 5920,
    amount: 350.0,
    service_center: "Royal Enfield Adyar",
    details: "Drive chain chemical wash, O-ring inspection, slack adjustment to 25mm, Motul C2 chain lubricant spray.",
    expense_ref: hunterChainTx
  });

  // 4. MILEAGE INSPECTION CHECKPOINTS
  const mileageLogs: VehicleMileageLogRow[] = [
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-07-01", time: "08:30", odometer: 13650, notes: "Monthly odometer log" },
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-08-01", time: "09:00", odometer: 14480, notes: "Office commute regular check" },
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-09-01", time: "08:00", odometer: 15320, notes: "Pre-vacation baseline check" },
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-10-01", time: "08:45", odometer: 17080, notes: "Post-Ooty highway return odometer reading" },
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-11-01", time: "09:10", odometer: 17950, notes: "Pre-Diwali inspection" },
    { vehicle_name: "Skoda Slavia 1.5 TSI", date: "2026-11-30", time: "18:00", odometer: 18550, notes: "End of month reading" },

    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-07-01", time: "08:15", odometer: 5180, notes: "Monthly bike check" },
    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-08-01", time: "08:30", odometer: 5490, notes: "Monsoon check" },
    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-09-01", time: "08:20", odometer: 5810, notes: "Monthly odometer log" },
    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-10-01", time: "08:35", odometer: 6110, notes: "Monthly odometer log" },
    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-11-01", time: "08:40", odometer: 6420, notes: "Monthly odometer log" },
    { vehicle_name: "Royal Enfield Hunter 350", date: "2026-11-30", time: "17:30", odometer: 6680, notes: "End of month reading" }
  ];

  // 5. VEHICLE COMPONENTS (All wear levels covered: healthy, warning, critical by km, overdue by months)
  // Current date: 2026-11-30. Current Slavia Odo: 18550. Current Hunter Odo: 6680.
  const components: VehicleComponentRow[] = [
    // --- SKODA SLAVIA ---
    // 1. Healthy (Engine Oil recently replaced at 14850 km on 2026-08-12; limit: 10000 km / 6 mo)
    // Distance driven = 3,700 km (37% wear). Time = 3.6 mo / 6 mo (60% wear). Health: Healthy (max wear = 0.60)
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Engine Oil (Castrol EDGE 0W-20)",
      category: "Fluids",
      brand_model: "Castrol EDGE 0W-20 LongLife IV (VW 508.00)",
      cost: 4200,
      notes: "Full synthetic OEM approved oil installed during 15k service",
      installed_date: "2026-08-12",
      installed_odometer: 14850,
      limit_odometer: 10000,
      limit_months: 6,
      is_active: true
    },
    // 2. Critical / Overdue by KM (Front Brake Pads: limit 18,000 km, installed at 0 km on 2025-06-01; driven 18,550 km > 18,000 km limit!)
    // maxWear = 18550 / 18000 = 1.03 -> status: CRITICAL
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Front Brake Pads",
      category: "Brakes",
      brand_model: "TVS Girling Semi-Metallic OEM",
      cost: 4800,
      notes: "Original factory pads. Thickness down to 2.5mm. Immediate replacement required.",
      installed_date: "2025-06-01",
      installed_odometer: 0,
      limit_odometer: 18000,
      limit_months: 24,
      is_active: true
    },
    // 3. Overdue by Months (Cabin Air Pollen Filter: limit 6 months, installed 2026-03-01; months elapsed = ~9 months > 6 months!)
    // timeWear = 9 / 6 = 1.50 -> status: CRITICAL (Overdue by months)
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Cabin Air Pollen Filter",
      category: "Filters",
      brand_model: "Mann Filter FreciousPlus Biofunctional",
      cost: 1650,
      notes: "High efficiency allergy filter. Needs seasonal monsoon replacement.",
      installed_date: "2026-03-01",
      installed_odometer: 10500,
      limit_odometer: 15000,
      limit_months: 6,
      is_active: true
    },
    // 4. Warning (Car Battery: limit 36 months, installed 2024-03-15; months elapsed = 32.5 / 36 = 90.3% wear!)
    // maxWear = 0.903 -> status: WARNING (80% - 100%)
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "12V Car Battery",
      category: "Electrical",
      brand_model: "Amaron Pro DIN60 EFB",
      cost: 7200,
      notes: "Start-stop rated EFB battery. Cold cranking amps tested at 82% capacity.",
      installed_date: "2024-03-15",
      installed_odometer: 0,
      limit_odometer: 60000,
      limit_months: 36,
      is_active: true
    },
    // 5. Healthy (Tires: limit 50,000 km, driven 18,550 km = 37% wear)
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Tires (Set of 4)",
      category: "Tires",
      brand_model: "Goodyear Assurance TripleMax 2 (205/55 R16)",
      cost: 28000,
      notes: "Tread depth 6.2mm remaining. Rotated and balanced on 2026-10-05.",
      installed_date: "2025-06-01",
      installed_odometer: 0,
      limit_odometer: 50000,
      limit_months: 60,
      is_active: true
    },

    // --- ROYAL ENFIELD HUNTER 350 ---
    // 6. Warning by Time / KM (Hunter Engine Oil: limit 3,000 km or 6 mo, installed 2026-06-25 at 5,120 km;
    // driven = 1,560 km (52%), time = 5.2 mo / 6 mo = 86.7% wear! -> status: WARNING)
    {
      vehicle_name: "Royal Enfield Hunter 350",
      component_name: "Engine Oil (Motul 7100 10W-50)",
      category: "Fluids",
      brand_model: "Motul 7100 4T 10W-50 Fully Synthetic Ester",
      cost: 1450,
      notes: "High performance bike oil. Approaching 6-month interval.",
      installed_date: "2026-06-25",
      installed_odometer: 5120,
      limit_odometer: 3000,
      limit_months: 6,
      is_active: true
    },
    // 7. Critical / Overdue by KM (Rear Brake Pads: limit 6,500 km, installed at 0 km on 2025-08-01; driven 6,680 km > 6,500 km limit!)
    // maxWear = 6680 / 6500 = 1.028 -> status: CRITICAL
    {
      vehicle_name: "Royal Enfield Hunter 350",
      component_name: "Rear Disc Brake Pads",
      category: "Brakes",
      brand_model: "ByBre Sintered OEM",
      cost: 850,
      notes: "Rear friction material worn down to backing plate indicator.",
      installed_date: "2025-08-01",
      installed_odometer: 0,
      limit_odometer: 6500,
      limit_months: 24,
      is_active: true
    },
    // 8. Healthy (Chain & Sprockets: limit 15,000 km, driven 6,680 km = 44.5% wear)
    {
      vehicle_name: "Royal Enfield Hunter 350",
      component_name: "Drive Chain & Sprocket Kit",
      category: "Belts",
      brand_model: "Rolon Brass O-Ring 520 Chain Kit",
      cost: 2600,
      notes: "Tension within spec (25mm play). Regularly cleaned and lubed.",
      installed_date: "2025-08-01",
      installed_odometer: 0,
      limit_odometer: 15000,
      limit_months: 36,
      is_active: true
    }
  ];

  // 6. COMPONENT REPLACEMENT HISTORY
  const componentHistory: VehicleComponentHistoryRow[] = [
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Engine Oil (Factory Fill)",
      category: "Fluids",
      brand_model: "VW Group Factory Fill 0W-20",
      installed_date: "2025-06-01",
      installed_odometer: 0,
      replaced_date: "2026-08-12",
      replaced_odometer: 14850,
      distance_traveled: 14850,
      months_in_service: 14,
      cost: 4200,
      replacement_reason: "1st year / 15,000 km scheduled periodic service replacement"
    },
    {
      vehicle_name: "Skoda Slavia 1.5 TSI",
      component_name: "Engine Air Filter (OEM)",
      category: "Filters",
      brand_model: "Skoda Genuine Parts Air Filter",
      installed_date: "2025-06-01",
      installed_odometer: 0,
      replaced_date: "2026-08-12",
      replaced_odometer: 14850,
      distance_traveled: 14850,
      months_in_service: 14,
      cost: 950,
      replacement_reason: "Heavy dust accumulation post-summer city commuting"
    },
    {
      vehicle_name: "Royal Enfield Hunter 350",
      component_name: "Engine Oil (Factory Mineral Break-in)",
      category: "Fluids",
      brand_model: "Liquid Gun 15W-50 Mineral",
      installed_date: "2025-08-01",
      installed_odometer: 0,
      replaced_date: "2026-06-25",
      replaced_odometer: 5120,
      distance_traveled: 5120,
      months_in_service: 11,
      cost: 950,
      replacement_reason: "2nd free service recommended transition to high performance synthetic oil"
    }
  ];

  return {
    vehicles,
    fuelLogs,
    serviceLogs,
    mileageLogs,
    components,
    componentHistory
  };
}
