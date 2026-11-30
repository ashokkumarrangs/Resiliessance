import { RNG } from "../rng";
import { AccountLedger } from "./finance";

export interface AssetRow {
  id: string;
  asset_name: string;
  asset_type: string;
  current_value: number;
  purchase_price: number;
  purchase_date: string;
  category: string;
  subcategory: string;
  owner: string;
  place: string;
  notes: string;
  last_updated_at: string;
}

export interface HistoryAssetRow {
  id: string;
  date: string;
  action: "Add" | "Sell";
  asset_name: string;
  account: string;
  amount: number;
  category: string;
  asset_type: string;
  notes: string;
}

export interface LiabilityRow {
  party: string;
  party_type: "Personal" | "Bank" | "Institution";
  total_amount: number;
  remaining: number;
  interest_paid: number;
  notes: string;
  updated_at: string;
}

export interface HistoryLiabilityRow {
  date: string;
  amount: number;
  type: "Receive" | "Pay";
  account: "Principal" | "Interest";
  party: string;
  party_type: string;
  notes: string;
}

export interface ReceivableRow {
  id: string;
  party: string;
  party_type: "Personal" | "Client" | "Institution";
  total_amount: number;
  remaining: number;
  interest_received: number;
  notes: string;
  updated_at: string;
}

export interface HistoryReceivableRow {
  id: string;
  date: string;
  amount: number;
  type: "Pay" | "Receive";
  account: "Principal" | "Interest";
  party: string;
  party_type: string;
  notes: string;
}

export interface SavingsGoalRow {
  id: string;
  name: string;
  target_amount: number;
  target_date: string | null;
  category: string;
  status: "active" | "completed" | "paused";
  notes: string;
}

export interface SavingsAllocationRow {
  id: string;
  goal_id: string;
  account_name: string;
  allocated_amount: number;
}

export interface ActivityLogRow {
  id: string;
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
}

export function generateCapitalData(
  rng: RNG,
  accounts: Record<string, AccountLedger>,
  capitalActivityLogs: ActivityLogRow[]
) {
  // 1. ASSETS
  const assets: AssetRow[] = [
    {
      id: "c1000000-0000-0000-0000-000000000001",
      asset_name: "24K Gold Sovereign Coins (16g)",
      asset_type: "Precious Metals",
      purchase_price: 98000.0,
      current_value: 128500.0, // Appreciated!
      purchase_date: "2024-10-29",
      category: "Investments",
      subcategory: "Gold",
      owner: "Me",
      place: "Bank Locker - HDFC Adyar",
      notes: "Two 8-gram Hallmark 999 gold coins bought on Dhanteras",
      last_updated_at: "2026-11-20T10:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000002",
      asset_name: "Zerodha Mutual Funds Portfolio",
      asset_type: "Equity",
      purchase_price: 380000.0,
      current_value: 442500.0, // Revalued up and down
      purchase_date: "2024-01-15",
      category: "Investments",
      subcategory: "Mutual Funds",
      owner: "Me",
      place: "Zerodha Demat",
      notes: "Nifty 50 Index + Midcap Momentum + Flexicap portfolio",
      last_updated_at: "2026-11-25T16:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000003",
      asset_name: "MacBook Pro 14 (M1 Pro 16GB 512GB)",
      asset_type: "Electronics",
      purchase_price: 175000.0,
      current_value: 82000.0, // Depreciated
      purchase_date: "2023-04-10",
      category: "Workstation",
      subcategory: "Laptop",
      owner: "Me",
      place: "Home Office Desk",
      notes: "Primary software engineering machine, pristine condition",
      last_updated_at: "2026-10-15T12:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000004",
      asset_name: "Skoda Slavia 1.0 TSI Style Sedan",
      asset_type: "Vehicle",
      purchase_price: 1540000.0,
      current_value: 1220000.0, // Depreciated car
      purchase_date: "2024-03-22",
      category: "Vehicles",
      subcategory: "Car",
      owner: "Me",
      place: "Apartment Stilt Parking #B4",
      notes: "Carbon Steel Grey, insured with Skoda Drive Care",
      last_updated_at: "2026-11-10T14:30:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000005",
      asset_name: "Royal Enfield Hunter 350 Dapper Ash",
      asset_type: "Vehicle",
      purchase_price: 198000.0,
      current_value: 155000.0,
      purchase_date: "2023-11-05",
      category: "Vehicles",
      subcategory: "Motorcycle",
      owner: "Me",
      place: "Apartment Bike Bay #12",
      notes: "City commuter motorcycle, bar-end mirrors installed",
      last_updated_at: "2026-10-05T09:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000006",
      asset_name: "Employees Provident Fund (EPF)",
      asset_type: "Retirement",
      purchase_price: 240000.0,
      current_value: 312000.0,
      purchase_date: "2022-08-01",
      category: "Investments",
      subcategory: "Retirement",
      owner: "Me",
      place: "EPFO Portal UAN",
      notes: "Employer + Employee statutory retirement contribution earning 8.25% interest",
      last_updated_at: "2026-11-01T00:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000007",
      asset_name: "iPhone 11 128GB Black",
      asset_type: "Electronics",
      purchase_price: 54000.0,
      current_value: 0.0, // Sold at a loss in August!
      purchase_date: "2021-09-15",
      category: "Electronics",
      subcategory: "Smartphone",
      owner: "Me",
      place: "Sold",
      notes: "Sold. Sale price: ₹14,000. Cashify pickup at doorstep",
      last_updated_at: "2026-08-20T14:00:00Z"
    },
    {
      id: "c1000000-0000-0000-0000-000000000008",
      asset_name: "Keychron Q1 Max Custom Mechanical Keyboard",
      asset_type: "Electronics",
      purchase_price: 19500.0,
      current_value: 19500.0, // Just purchased in November!
      purchase_date: "2026-11-12",
      category: "Workstation",
      subcategory: "Peripherals",
      owner: "Me",
      place: "Home Office Desk",
      notes: "Full CNC aluminum body, Banana switches, wireless 2.4GHz",
      last_updated_at: "2026-11-12T18:00:00Z"
    }
  ];

  // History Assets:
  // 1. Sold iPhone 11 in August -> +₹14,000 to HDFC Salary
  const historyAssets: HistoryAssetRow[] = [
    {
      id: "ca000000-0000-0000-0000-000000000001",
      date: "2026-08-20",
      action: "Sell",
      asset_name: "iPhone 11 128GB Black",
      account: "HDFC Salary",
      amount: 14000.0,
      category: "Electronics",
      asset_type: "Electronics",
      notes: "Sold second-hand device to Cashify"
    },
    // 2. Purchased Keychron Keyboard in November -> -₹19,500 from HDFC Salary
    {
      id: "ca000000-0000-0000-0000-000000000002",
      date: "2026-11-12",
      action: "Add",
      asset_name: "Keychron Q1 Max Custom Mechanical Keyboard",
      account: "HDFC Salary",
      amount: 19500.0,
      category: "Workstation",
      asset_type: "Electronics",
      notes: "Direct purchase from Keychron India"
    }
  ];

  // Adjust account balances for asset buy/sell
  accounts["HDFC Salary"].balance += 14000.0;
  accounts["HDFC Salary"].balance -= 19500.0;

  capitalActivityLogs.push({
    id: "act-asset-1",
    activity: "Sold Asset: iPhone 11 128GB Black",
    location: "Home",
    people: "Cashify Agent",
    occasion: "Asset Liquidation",
    date: "2026-08-20",
    time: "14:00",
    duration: null,
    category: "Finance",
    mood: "good",
    notes: "₹14,000 · Electronics · Cashify pickup at doorstep"
  });

  capitalActivityLogs.push({
    id: "act-asset-2",
    activity: "Added Asset: Keychron Q1 Max Custom Mechanical Keyboard",
    location: "Home",
    people: null,
    occasion: "Desk Setup Upgrade",
    date: "2026-11-12",
    time: "18:00",
    duration: null,
    category: "Finance",
    mood: "great",
    notes: "₹19,500 · Workstation · Mechanical keyboard delivery"
  });

  // 2. LIABILITIES
  const liabilities: LiabilityRow[] = [
    {
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      total_amount: 750000.0,
      remaining: 524000.0,
      interest_paid: 68400.0,
      notes: "5-year vehicle financing at 8.75% fixed interest",
      updated_at: "2026-11-05T06:00:00Z"
    },
    {
      party: "Friend Vignesh (Emergency Medical Borrowing)",
      party_type: "Personal",
      total_amount: 50000.0,
      remaining: 20000.0, // Partly repaid (₹30k repaid)
      interest_paid: 0.0,
      notes: "Short-term friendly emergency loan taken during family hospital visit",
      updated_at: "2026-10-25T17:00:00Z"
    },
    {
      party: "Uncle Sundaram (Laptop Education Loan)",
      party_type: "Personal",
      total_amount: 40000.0,
      remaining: 0.0, // Fully repaid with remaining 0!
      interest_paid: 2000.0,
      notes: "Fully settled remaining principal + token interest",
      updated_at: "2026-07-15T11:00:00Z"
    },
    {
      party: "Cousin Karthik (Festival Advance)",
      party_type: "Personal",
      total_amount: 25000.0, // Mid-window new borrowing in October
      remaining: 25000.0,
      interest_paid: 0.0,
      notes: "Temporary short-term advance for festival shopping",
      updated_at: "2026-10-20T19:30:00Z"
    }
  ];

  // History Liabilities
  const historyLiabilities: HistoryLiabilityRow[] = [
    // Uncle Sundaram full repayment in July:
    {
      date: "2026-07-15",
      amount: 20000.0,
      type: "Pay",
      account: "Principal",
      party: "Uncle Sundaram (Laptop Education Loan)",
      party_type: "Personal",
      notes: "Final principal repayment closing out the loan"
    },
    {
      date: "2026-07-15",
      amount: 2000.0,
      type: "Pay",
      account: "Interest",
      party: "Uncle Sundaram (Laptop Education Loan)",
      party_type: "Personal",
      notes: "Appreciation interest payment"
    },
    // Friend Vignesh repayments:
    {
      date: "2026-08-30",
      amount: 15000.0,
      type: "Pay",
      account: "Principal",
      party: "Friend Vignesh (Emergency Medical Borrowing)",
      party_type: "Personal",
      notes: "Instalment #1 repayment via UPI"
    },
    {
      date: "2026-10-25",
      amount: 15000.0,
      type: "Pay",
      account: "Principal",
      party: "Friend Vignesh (Emergency Medical Borrowing)",
      party_type: "Personal",
      notes: "Instalment #2 repayment from freelance earnings"
    },
    // Cousin Karthik new borrowing in October:
    {
      date: "2026-10-20",
      amount: 25000.0,
      type: "Receive",
      account: "Principal",
      party: "Cousin Karthik (Festival Advance)",
      party_type: "Personal",
      notes: "Received festival advance transfer into salary account"
    },
    // Car Loan monthly principal & interest splits:
    {
      date: "2026-06-05",
      amount: 9800.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-06-05",
      amount: 4450.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    },
    {
      date: "2026-07-05",
      amount: 9850.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-07-05",
      amount: 4400.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    },
    {
      date: "2026-08-05",
      amount: 9920.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-08-05",
      amount: 4330.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    },
    {
      date: "2026-09-05",
      amount: 9980.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-09-05",
      amount: 4270.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    },
    {
      date: "2026-10-05",
      amount: 10050.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-10-05",
      amount: 4200.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    },
    {
      date: "2026-11-05",
      amount: 10120.0,
      type: "Pay",
      account: "Principal",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Principal component"
    },
    {
      date: "2026-11-05",
      amount: 4130.0,
      type: "Pay",
      account: "Interest",
      party: "HDFC Auto Finance Slavia Loan",
      party_type: "Bank",
      notes: "EMI Interest component"
    }
  ];

  // Adjust account balances for personal loans:
  // Repaid Uncle Sundaram -₹22,000 from Salary
  accounts["HDFC Salary"].balance -= 22000.0;
  // Repaid Friend Vignesh -₹30,000 from Salary
  accounts["HDFC Salary"].balance -= 30000.0;
  // Received Cousin Karthik +₹25,000 to Salary
  accounts["HDFC Salary"].balance += 25000.0;

  capitalActivityLogs.push({
    id: "act-lib-1",
    activity: "Repaid Loan to Uncle Sundaram",
    location: "Online",
    people: "Sundaram (Uncle)",
    occasion: "Debt Settlement",
    date: "2026-07-15",
    time: "11:00",
    duration: null,
    category: "Finance",
    mood: "great",
    notes: "₹22,000 · Principal & Interest · Loan fully settled and closed"
  });

  capitalActivityLogs.push({
    id: "act-lib-2",
    activity: "Received Festival Advance from Cousin Karthik",
    location: "Online",
    people: "Karthik (Cousin)",
    occasion: "Borrowing",
    date: "2026-10-20",
    time: "19:30",
    duration: null,
    category: "Finance",
    mood: "good",
    notes: "₹25,000 · Personal Liability · Festival buffer"
  });

  // 3. RECEIVABLES
  const receivables: ReceivableRow[] = [
    {
      id: "a3000000-0000-0000-0000-000000000001",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      total_amount: 60000.0,
      remaining: 20000.0, // Repaying in instalments (₹40k paid back)
      interest_received: 0.0,
      notes: "Lent for brother's college fee, repaying ₹10k monthly",
      updated_at: "2026-11-15T15:00:00Z"
    },
    {
      id: "a3000000-0000-0000-0000-000000000002",
      party: "Freelance Client Zenith (Invoice #109)",
      party_type: "Client",
      total_amount: 35000.0,
      remaining: 35000.0, // Pending client invoice
      interest_received: 0.0,
      notes: "Full-stack Next.js dashboard optimization milestone",
      updated_at: "2026-11-20T18:00:00Z"
    },
    {
      id: "a3000000-0000-0000-0000-000000000003",
      party: "Former Colleague Pradeep (Uncollected Bad Debt)",
      party_type: "Personal",
      total_amount: 15000.0,
      remaining: 15000.0, // 4+ month bad debt, unresponsive
      interest_received: 0.0,
      notes: "Emergency hand loan given in June. Non-responsive since August",
      updated_at: "2026-06-10T12:00:00Z"
    },
    {
      id: "a3000000-0000-0000-0000-000000000004",
      party: "Coworking Space Security Deposit",
      party_type: "Institution",
      total_amount: 10000.0,
      remaining: 0.0, // Settled receivable in September
      interest_received: 0.0,
      notes: "Refund of coworking dedicated desk deposit received via IMPS",
      updated_at: "2026-09-18T10:00:00Z"
    }
  ];

  const historyReceivables: HistoryReceivableRow[] = [
    // Lent to Pradeep in June:
    {
      id: "a4000000-0000-0000-0000-000000000001",
      date: "2026-06-10",
      amount: 15000.0,
      type: "Pay",
      account: "Principal",
      party: "Former Colleague Pradeep (Uncollected Bad Debt)",
      party_type: "Personal",
      notes: "Disbursed emergency hand loan"
    },
    // Lent to Arun in July:
    {
      id: "a4000000-0000-0000-0000-000000000002",
      date: "2026-07-08",
      amount: 60000.0,
      type: "Pay",
      account: "Principal",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      notes: "Lent for brother's semester fee"
    },
    // Arun repayments:
    {
      id: "a4000000-0000-0000-0000-000000000003",
      date: "2026-08-10",
      amount: 10000.0,
      type: "Receive",
      account: "Principal",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      notes: "Instalment #1 repayment received via UPI"
    },
    {
      id: "a4000000-0000-0000-0000-000000000004",
      date: "2026-09-10",
      amount: 10000.0,
      type: "Receive",
      account: "Principal",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      notes: "Instalment #2 repayment received via UPI"
    },
    {
      id: "a4000000-0000-0000-0000-000000000005",
      date: "2026-10-10",
      amount: 10000.0,
      type: "Receive",
      account: "Principal",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      notes: "Instalment #3 repayment received via UPI"
    },
    {
      id: "a4000000-0000-0000-0000-000000000006",
      date: "2026-11-10",
      amount: 10000.0,
      type: "Receive",
      account: "Principal",
      party: "Friend Arun (Personal Loan)",
      party_type: "Personal",
      notes: "Instalment #4 repayment received via UPI"
    },
    // Coworking deposit refunded in September:
    {
      id: "a4000000-0000-0000-0000-000000000007",
      date: "2026-09-18",
      amount: 10000.0,
      type: "Receive",
      account: "Principal",
      party: "Coworking Space Security Deposit",
      party_type: "Institution",
      notes: "Deposit refund credited to SBI Old account"
    }
  ];

  // Adjust liquidity balances for receivables:
  // Disbursed to Pradeep -₹15,000 from Salary
  accounts["HDFC Salary"].balance -= 15000.0;
  // Disbursed to Arun -₹60,000 from Salary
  accounts["HDFC Salary"].balance -= 60000.0;
  // Received from Arun +₹40,000 to Salary
  accounts["HDFC Salary"].balance += 40000.0;
  // Received Coworking deposit refund +₹10,000 to SBI Old
  accounts["SBI Old Savings"].balance += 10000.0;

  capitalActivityLogs.push({
    id: "act-rec-1",
    activity: "Disbursed Hand Loan to Friend Arun",
    location: "Online",
    people: "Arun (Friend)",
    occasion: "Personal Loan",
    date: "2026-07-08",
    time: "14:00",
    duration: null,
    category: "Finance",
    mood: "good",
    notes: "₹60,000 · Principal · Friendly loan"
  });

  capitalActivityLogs.push({
    id: "act-rec-2",
    activity: "Received Coworking Deposit Refund",
    location: "Online",
    people: null,
    occasion: "Deposit Refund",
    date: "2026-09-18",
    time: "10:00",
    duration: null,
    category: "Finance",
    mood: "great",
    notes: "₹10,000 · Principal · Desk security deposit settled"
  });

  // 4. SAVINGS GOALS & ALLOCATIONS
  const savingsGoals: SavingsGoalRow[] = [
    {
      id: "a5000000-0000-0000-0000-000000000001",
      name: "6-Month Emergency Runway",
      target_amount: 300000.0,
      target_date: "2027-06-30",
      category: "Emergency Fund",
      status: "active",
      notes: "Core emergency safety buffer in liquid RD and savings accounts"
    },
    {
      id: "a5000000-0000-0000-0000-000000000002",
      name: "Ooty Trip Vacation Fund",
      target_amount: 300000.0 / 10, // 30,000
      target_date: "2026-09-10",
      category: "Travel",
      status: "completed", // Completed!
      notes: "Funded and spent on September road trip"
    },
    {
      id: "a5000000-0000-0000-0000-000000000003",
      name: "M3 Max MacBook Pro Upgrade",
      target_amount: 150000.0,
      target_date: "2026-12-31",
      category: "Workstation",
      status: "active",
      notes: "Next generation development machine replacement fund"
    },
    {
      id: "a5000000-0000-0000-0000-000000000004",
      name: "Car Loan Early Pre-payment",
      target_amount: 100000.0,
      target_date: "2026-08-31", // Past target date!
      category: "Debt",
      status: "paused", // Paused!
      notes: "Paused to rebuild liquid emergency reserves first"
    },
    {
      id: "a5000000-0000-0000-0000-000000000005",
      name: "Sister Marriage Gold Gift Fund",
      target_amount: 200000.0,
      target_date: "2027-11-01",
      category: "Family",
      status: "active",
      notes: "Traditional jewelry gift allocation for younger sister"
    }
  ];

  const savingsAllocations: SavingsAllocationRow[] = [
    // Emergency Runway allocated across multiple accounts:
    {
      id: "a6000000-0000-0000-0000-000000000001",
      goal_id: "a5000000-0000-0000-0000-000000000001",
      account_name: "HDFC Recurring Deposit",
      allocated_amount: 120000.0
    },
    {
      id: "a6000000-0000-0000-0000-000000000002",
      goal_id: "a5000000-0000-0000-0000-000000000001",
      account_name: "SBI Old Savings",
      allocated_amount: 35000.0
    },
    // MacBook upgrade allocated from Salary:
    {
      id: "a6000000-0000-0000-0000-000000000003",
      goal_id: "a5000000-0000-0000-0000-000000000003",
      account_name: "HDFC Salary",
      allocated_amount: 65000.0
    },
    // Sister Marriage Gold Fund allocated:
    {
      id: "a6000000-0000-0000-0000-000000000004",
      goal_id: "a5000000-0000-0000-0000-000000000005",
      account_name: "HDFC Salary",
      allocated_amount: 45000.0
    },
    // Edge case: Over-allocated vs account balance!
    // Kotak Overdraft has lower balance than allocation
    {
      id: "a6000000-0000-0000-0000-000000000005",
      goal_id: "a5000000-0000-0000-0000-000000000004",
      account_name: "Kotak Overdraft",
      allocated_amount: 25000.0 // Over-allocated!
    }
  ];

  return {
    assets,
    historyAssets,
    liabilities,
    historyLiabilities,
    receivables,
    historyReceivables,
    savingsGoals,
    savingsAllocations
  };
}
