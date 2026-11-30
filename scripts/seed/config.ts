export interface LifePeriod {
  name: string;
  startDate: string;
  endDate: string;
  description: string;
  habitModifier: number; // multiplier on habit success probability
  spendModifier: number; // multiplier on expense frequency & amount
  workoutActive: boolean;
  notes: string;
}

export const LIFE_PERIODS: LifePeriod[] = [
  {
    name: "baseline_june",
    startDate: "2026-06-01",
    endDate: "2026-06-30",
    description: "Strong baseline adherence, solid gym routine, regular financial tracking.",
    habitModifier: 1.0,
    spendModifier: 1.0,
    workoutActive: true,
    notes: "Normal monthly routine"
  },
  {
    name: "work_stress_july",
    startDate: "2026-07-20",
    endDate: "2026-07-26",
    description: "Critical product release week. Late nights, Swiggy spikes, missed gym.",
    habitModifier: 0.45,
    spendModifier: 1.6,
    workoutActive: false,
    notes: "High delivery food, Uber cabs, sleep deficit"
  },
  {
    name: "illness_august",
    startDate: "2026-08-12",
    endDate: "2026-08-16",
    description: "Viral fever + severe fatigue. Doctor consultation, pharmacy, blood tests.",
    habitModifier: 0.15,
    spendModifier: 1.3,
    workoutActive: false,
    notes: "Bed rest, Apollo pharmacy spend, missed workouts"
  },
  {
    name: "ooty_trip_september",
    startDate: "2026-09-12",
    endDate: "2026-09-16",
    description: "4-day road trip to Ooty & Coonoor with friends. Pets boarded.",
    habitModifier: 0.25,
    spendModifier: 2.2,
    workoutActive: false,
    notes: "Fuel spikes, resort bills, toll gates, pet boarding fees"
  },
  {
    name: "october_recovery",
    startDate: "2026-10-01",
    endDate: "2026-10-31",
    description: "Peak momentum, personal best streaks, client freelance invoice paid, car service & new tyres.",
    habitModifier: 1.15,
    spendModifier: 1.2,
    workoutActive: true,
    notes: "High protein, solid workouts, freelance income + vehicle service expense"
  },
  {
    name: "diwali_festival",
    startDate: "2026-11-01",
    endDate: "2026-11-05",
    description: "Diwali celebrations, annual bonus credit, traditional clothes, sweets, gifts for parents.",
    habitModifier: 0.5,
    spendModifier: 2.5,
    workoutActive: false,
    notes: "Bonus income, high shopping & sweets spend, cheat meals"
  },
  {
    name: "november_recalibration",
    startDate: "2026-11-20",
    endDate: "2026-11-30",
    description: "Year-end budget review, savings allocated, habit archived, goals funded.",
    habitModifier: 0.95,
    spendModifier: 0.85,
    workoutActive: true,
    notes: "Disciplined closing to the 6-month window"
  }
];

export function getLifePeriodForDate(dateStr: string): LifePeriod | undefined {
  return LIFE_PERIODS.find(p => dateStr >= p.startDate && dateStr <= p.endDate);
}
