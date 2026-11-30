/**
 * PETS SEED MODULE
 *
 * Generates:
 * - 2 pets: Leo (Golden Retriever dog) & Milo (Indie domestic shorthair cat)
 * - Pet event logs across Grooming, Activities, Wellness, and Training
 * - Financial ledger linkage via recordTx for vet visits, grooming, and meds
 * - Pet medical logs testing vaccination alerts (overdue, due this week, future)
 * - Monotonic / realistic bi-weekly weight logs
 */

import { SeededRNG } from "../rng";
import { ExpenseRow } from "./finance";

export interface PetProfileRow {
  id?: number;
  temp_id: string;
  name: string;
  dob: string;
  breed: string;
}

export interface PetLogRow {
  id?: number;
  pet_temp_id: string;
  pet_id?: number;
  log_type: string;
  date: string;
  time: string;
  category: "Grooming" | "Activities" | "Wellness" | "Training";
  notes: string;
  next_due_date: string | null;
  cost: number | null;
  expense_ref?: ExpenseRow;
  expense_id?: number;
}

export interface PetMedicalLogRow {
  id?: number;
  pet_temp_id: string;
  pet_id?: number;
  date: string;
  record_type: "Vaccination" | "Deworming" | "Checkup" | "Prescription" | "Surgery";
  title: string;
  next_due_date: string | null;
  notes: string;
}

export interface PetWeightLogRow {
  id?: number;
  pet_temp_id: string;
  pet_id?: number;
  date: string;
  weight_kg: number;
}

export function generatePetsSeed(
  rng: SeededRNG,
  recordTx: (tx: ExpenseRow) => void
) {
  // 1. PET PROFILES
  const profiles: PetProfileRow[] = [
    {
      temp_id: "pet_leo",
      name: "Leo",
      dob: "2022-04-15",
      breed: "Golden Retriever"
    },
    {
      temp_id: "pet_milo",
      name: "Milo",
      dob: "2023-08-20",
      breed: "Indie / Domestic Shorthair"
    }
  ];

  // 2. PET LOGS (Grooming, Activities, Wellness, Training)
  const logs: PetLogRow[] = [];

  // Helper to record expense and link
  function addPetLogWithExpense(log: {
    pet_temp_id: string;
    log_type: string;
    date: string;
    time: string;
    category: "Grooming" | "Activities" | "Wellness" | "Training";
    notes: string;
    next_due_date: string | null;
    cost: number;
    vendor: string;
    particular: string;
    account: string;
  }) {
    const tx: ExpenseRow = {
      date: log.date,
      time: log.time,
      amount: log.cost,
      type: "Expense",
      account: log.account,
      category: "Personal Care",
      subcategory: "Pet Care",
      particular: log.particular,
      vendor: log.vendor,
      place: "Adyar / Besant Nagar, Chennai",
      notes: log.notes,
      tags: "pets, pet_care, vet, dog"
    };
    recordTx(tx);

    logs.push({
      pet_temp_id: log.pet_temp_id,
      log_type: log.log_type,
      date: log.date,
      time: log.time,
      category: log.category,
      notes: log.notes,
      next_due_date: log.next_due_date,
      cost: log.cost,
      expense_ref: tx
    });
  }

  // --- LEO LOGS ---
  // Monthly bath & grooming
  addPetLogWithExpense({
    pet_temp_id: "pet_leo",
    log_type: "Bath & Blowdry",
    date: "2026-06-14",
    time: "11:00",
    category: "Grooming",
    notes: "Full de-shedding shampoo, coat blowout, and ear cleaning at Heads Up For Tails",
    next_due_date: "2026-07-14",
    cost: 1600.0,
    vendor: "Heads Up For Tails Adyar",
    particular: "Leo Monthly Grooming & Bath",
    account: "PhonePe Wallet"
  });

  addPetLogWithExpense({
    pet_temp_id: "pet_leo",
    log_type: "Bath & Nail Trim",
    date: "2026-07-18",
    time: "11:30",
    category: "Grooming",
    notes: "Medicated oat shampoo bath and paw nail clipping",
    next_due_date: "2026-08-18",
    cost: 1750.0,
    vendor: "Heads Up For Tails Adyar",
    particular: "Leo Grooming & Nail Trim",
    account: "PhonePe Wallet"
  });

  addPetLogWithExpense({
    pet_temp_id: "pet_leo",
    log_type: "Flea/Tick Meds",
    date: "2026-08-05",
    time: "18:00",
    category: "Wellness",
    notes: "Administered Bravecto chewable chew tablet for 3-month tick protection",
    next_due_date: "2026-11-05",
    cost: 2400.0,
    vendor: "Cessna Pet Medical Adyar",
    particular: "Bravecto Chewable 20-40kg (3 Month Protection)",
    account: "HDFC Salary"
  });

  addPetLogWithExpense({
    pet_temp_id: "pet_leo",
    log_type: "Annual Health Checkup",
    date: "2026-09-08",
    time: "10:30",
    category: "Wellness",
    notes: "Comprehensive vitals checkup: Heart, lungs, joints clear. Vitals normal.",
    next_due_date: "2027-09-08",
    cost: 1200.0,
    vendor: "Cessna Pet Medical Adyar",
    particular: "Leo Comprehensive Annual Consultation",
    account: "HDFC Salary"
  });

  addPetLogWithExpense({
    pet_temp_id: "pet_leo",
    log_type: "Haircut & Bath",
    date: "2026-10-12",
    time: "15:00",
    category: "Grooming",
    notes: "Sanitary trim, feather trimming, and deep coat conditioning",
    next_due_date: "2026-11-12",
    cost: 1800.0,
    vendor: "Heads Up For Tails Adyar",
    particular: "Leo Full Spa & Sanitary Groom",
    account: "PhonePe Wallet"
  });

  // Leo Activities (Free)
  logs.push({
    pet_temp_id: "pet_leo",
    log_type: "Beach Trip",
    date: "2026-06-28",
    time: "06:15",
    category: "Activities",
    notes: "Early morning off-leash fetch and sea splash at Palavakkam beach with friends",
    next_due_date: null,
    cost: 0
  });

  logs.push({
    pet_temp_id: "pet_leo",
    log_type: "Park Visit & Agility",
    date: "2026-08-23",
    time: "17:00",
    category: "Activities",
    notes: "Obstacle tunnel and recall training at Tholkappia Poonga perimeter park",
    next_due_date: null,
    cost: 0
  });

  logs.push({
    pet_temp_id: "pet_leo",
    log_type: "Recall Training",
    date: "2026-10-25",
    time: "07:00",
    category: "Training",
    notes: "Long leash 50-foot recall response with freeze-dried liver rewards. 9/10 successful recalls.",
    next_due_date: null,
    cost: 0
  });

  // --- MILO (CAT) LOGS ---
  addPetLogWithExpense({
    pet_temp_id: "pet_milo",
    log_type: "Deworming",
    date: "2026-07-10",
    time: "19:00",
    category: "Wellness",
    notes: "Administered Drontal Cat deworming tablet mixed with churu puree treat",
    next_due_date: "2026-10-10",
    cost: 450.0,
    vendor: "Cessna Pet Medical Adyar",
    particular: "Drontal Cat Deworming Tablet",
    account: "PhonePe Wallet"
  });

  addPetLogWithExpense({
    pet_temp_id: "pet_milo",
    log_type: "Flea/Tick Spot-On",
    date: "2026-08-15",
    time: "10:00",
    category: "Wellness",
    notes: "Applied Revolution Plus topical spot-on behind neck",
    next_due_date: "2026-09-15",
    cost: 850.0,
    vendor: "Heads Up For Tails Adyar",
    particular: "Revolution Plus Spot-On for Cats",
    account: "PhonePe Wallet"
  });

  logs.push({
    pet_temp_id: "pet_milo",
    log_type: "Teeth & Ear Inspection",
    date: "2026-10-05",
    time: "20:30",
    category: "Grooming",
    notes: "Home ear mite check and gentle dental gel application. Gums healthy pink.",
    next_due_date: "2026-11-05",
    cost: 0
  });

  // 3. PET MEDICAL LOGS (Testing overdue, upcoming this week, and future alerts!)
  const medicalLogs: PetMedicalLogRow[] = [
    // 1. Leo: Overdue Vaccination (due 2026-11-20 -> Overdue alert trigger!)
    {
      pet_temp_id: "pet_leo",
      date: "2025-11-20",
      record_type: "Vaccination",
      title: "Rabies 3-Year Booster & Kennel Cough (Bordetella)",
      next_due_date: "2026-11-20", // Past due by 10 days!
      notes: "Annual kennel cough oral drops and 3-year rabies booster. Requires immediate vet appointment."
    },
    // 2. Leo: Upcoming Vaccination (due 2026-12-05 -> Due in 5 days alert!)
    {
      pet_temp_id: "pet_leo",
      date: "2025-12-05",
      record_type: "Vaccination",
      title: "DHPP 7-in-1 Core Vaccine Booster",
      next_due_date: "2026-12-05", // Due in 5 days!
      notes: "Protects against Distemper, Hepatitis, Parvovirus, Parainfluenza. Booster scheduled at Cessna Pet Medical."
    },
    // 3. Milo: Future Core Vaccination
    {
      pet_temp_id: "pet_milo",
      date: "2026-04-18",
      record_type: "Vaccination",
      title: "FVRCP 3-in-1 Feline Core Booster",
      next_due_date: "2027-04-18",
      notes: "Feline Viral Rhinotracheitis, Calicivirus, Panleukopenia core vaccine. Normal annual schedule."
    },
    // 4. Milo: Overdue Deworming Check
    {
      pet_temp_id: "pet_milo",
      date: "2026-07-10",
      record_type: "Deworming",
      title: "Quarterly Broad Spectrum Deworming",
      next_due_date: "2026-10-10", // Overdue!
      notes: "Routine quarterly intestinal dewormer cycle"
    }
  ];

  // 4. PET WEIGHT LOGS (Realistic Bi-weekly / Monthly Series)
  const weightLogs: PetWeightLogRow[] = [
    // Leo (Golden Retriever: ~31.4 kg to 32.2 kg healthy adult weight)
    { pet_temp_id: "pet_leo", date: "2026-06-01", weight_kg: 31.4 },
    { pet_temp_id: "pet_leo", date: "2026-06-15", weight_kg: 31.5 },
    { pet_temp_id: "pet_leo", date: "2026-07-01", weight_kg: 31.7 },
    { pet_temp_id: "pet_leo", date: "2026-07-15", weight_kg: 31.6 },
    { pet_temp_id: "pet_leo", date: "2026-08-01", weight_kg: 31.9 },
    { pet_temp_id: "pet_leo", date: "2026-08-15", weight_kg: 32.0 },
    { pet_temp_id: "pet_leo", date: "2026-09-01", weight_kg: 31.8 },
    { pet_temp_id: "pet_leo", date: "2026-09-15", weight_kg: 31.9 },
    { pet_temp_id: "pet_leo", date: "2026-10-01", weight_kg: 32.1 },
    { pet_temp_id: "pet_leo", date: "2026-10-15", weight_kg: 32.0 },
    { pet_temp_id: "pet_leo", date: "2026-11-01", weight_kg: 32.2 },
    { pet_temp_id: "pet_leo", date: "2026-11-15", weight_kg: 32.3 },
    { pet_temp_id: "pet_leo", date: "2026-11-30", weight_kg: 32.2 },

    // Milo (Indie Cat: ~4.2 kg to 4.5 kg)
    { pet_temp_id: "pet_milo", date: "2026-06-01", weight_kg: 4.2 },
    { pet_temp_id: "pet_milo", date: "2026-07-01", weight_kg: 4.3 },
    { pet_temp_id: "pet_milo", date: "2026-08-01", weight_kg: 4.3 },
    { pet_temp_id: "pet_milo", date: "2026-09-01", weight_kg: 4.4 },
    { pet_temp_id: "pet_milo", date: "2026-10-01", weight_kg: 4.4 },
    { pet_temp_id: "pet_milo", date: "2026-11-01", weight_kg: 4.5 },
    { pet_temp_id: "pet_milo", date: "2026-11-30", weight_kg: 4.5 }
  ];

  return {
    profiles,
    logs,
    medicalLogs,
    weightLogs
  };
}
