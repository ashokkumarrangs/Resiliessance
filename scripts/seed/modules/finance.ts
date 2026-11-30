import { RNG } from "../rng";
import { getAllDates, getDayOfWeek, isDateWeekend, formatTime } from "../dates";
import { getLifePeriodForDate } from "../config";

export interface AccountLedger {
  account_name: string;
  type: string;
  opening_balance: number;
  balance: number;
  tags: string[];
  notes: string;
}

export interface ExpenseRow {
  date: string;
  time: string;
  amount: number;
  type: "Expense" | "Income" | "Transfer";
  account: string;
  category: string;
  subcategory: string;
  particular: string;
  vendor: string;
  place: string;
  notes: string;
  tags: string; // Comma-separated text in history_expenses
}

export interface BudgetPlanRow {
  category: string;
  subcategory: string;
  month: string; // YYYY-MM-01
  planned_amount: number;
}

export interface SubscriptionRow {
  id: string;
  name: string;
  amount: number;
  frequency: "monthly" | "quarterly" | "yearly";
  next_due_date: string;
  category: string;
  subcategory: string;
  vendor: string;
  notes: string;
  status: "active" | "paused";
  account: string;
}

export function generateFinanceData(rng: RNG) {
  const dates = getAllDates();

  // 1. ACCOUNTS SETUP (~10 accounts)
  const accounts: Record<string, AccountLedger> = {
    "HDFC Salary": {
      account_name: "HDFC Salary",
      type: "Savings",
      opening_balance: 92450.0,
      balance: 92450.0,
      tags: ["salary", "primary", "savings"],
      notes: "Main corporate payroll account"
    },
    "SBI Old Savings": {
      account_name: "SBI Old Savings",
      type: "Savings",
      opening_balance: 38200.0,
      balance: 38200.0,
      tags: ["secondary", "savings"],
      notes: "Old college savings account, low activity"
    },
    "Cash Wallet": {
      account_name: "Cash Wallet",
      type: "Cash",
      opening_balance: 4200.0,
      balance: 4200.0,
      tags: ["cash", "liquid"],
      notes: "Physical cash in pocket and drawer"
    },
    "PhonePe Wallet": {
      account_name: "PhonePe Wallet",
      type: "Wallet",
      opening_balance: 1850.0,
      balance: 1850.0,
      tags: ["wallet", "upi"],
      notes: "Quick merchant QR payments"
    },
    "HDFC Regalia Credit Card": {
      account_name: "HDFC Regalia Credit Card",
      type: "Credit Card",
      opening_balance: -12450.0,
      balance: -12450.0,
      tags: ["credit", "rewards", "travel"],
      notes: "Primary credit card for flights, dining, and large bills"
    },
    "ICICI Amazon Pay Card": {
      account_name: "ICICI Amazon Pay Card",
      type: "Credit Card",
      opening_balance: -4800.0,
      balance: -4800.0,
      tags: ["credit", "cashback", "shopping"],
      notes: "Used exclusively for Amazon, utilities & Blinkit"
    },
    "HDFC Recurring Deposit": {
      account_name: "HDFC Recurring Deposit",
      type: "Deposit",
      opening_balance: 120000.0,
      balance: 120000.0,
      tags: ["deposit", "fixed", "savings"],
      notes: "Automated monthly recurring deposit"
    },
    "Zerodha Trading": {
      account_name: "Zerodha Trading",
      type: "Investment",
      opening_balance: 35000.0,
      balance: 35000.0,
      tags: ["brokerage", "stocks", "mutual_funds"],
      notes: "Equities and index mutual fund SIP settlement pool"
    },
    "Kotak Overdraft": {
      account_name: "Kotak Overdraft",
      type: "Savings",
      opening_balance: 15000.0,
      balance: 15000.0,
      tags: ["emergency", "overdraft"],
      notes: "Dips negative during unexpected crunches"
    },
    "Axis Dormant": {
      account_name: "Axis Dormant",
      type: "Savings",
      opening_balance: 1250.0,
      balance: 1250.0,
      tags: ["dormant", "old"],
      notes: "Dormant account with minimal maintenance balance"
    }
  };

  const transactions: ExpenseRow[] = [];

  function recordTx(tx: ExpenseRow) {
    transactions.push(tx);
    // Apply mutation
    if (tx.type === "Expense") {
      if (accounts[tx.account]) accounts[tx.account].balance -= tx.amount;
    } else if (tx.type === "Income") {
      if (accounts[tx.account]) accounts[tx.account].balance += tx.amount;
    } else if (tx.type === "Transfer") {
      if (accounts[tx.account]) accounts[tx.account].balance -= tx.amount;
      // parse destination account from subcategory "To: <dest>"
      const destName = tx.subcategory.replace(/^To:\s*/, "").trim();
      if (accounts[destName]) accounts[destName].balance += tx.amount;
    }
  }

  // 2. RECURRING SUBSCRIPTIONS SPECIFICATION
  const subscriptions: SubscriptionRow[] = [
    {
      id: "b1000000-0000-0000-0000-000000000001",
      name: "Netflix Premium",
      amount: 649.0,
      frequency: "monthly",
      next_due_date: "2026-12-05",
      category: "Entertainment",
      subcategory: "OTT",
      vendor: "Netflix India",
      notes: "4K UHD 4 screens family plan",
      status: "active",
      account: "ICICI Amazon Pay Card"
    },
    {
      id: "b1000000-0000-0000-0000-000000000002",
      name: "Spotify Premium Duo",
      amount: 149.0,
      frequency: "monthly",
      next_due_date: "2026-12-10",
      category: "Entertainment",
      subcategory: "Music",
      vendor: "Spotify",
      notes: "Music streaming duo subscription",
      status: "active",
      account: "PhonePe Wallet"
    },
    {
      id: "b1000000-0000-0000-0000-000000000003",
      name: "Apple iCloud 2TB",
      amount: 749.0,
      frequency: "monthly",
      next_due_date: "2026-12-01", // Due within 3 days!
      category: "Subscriptions",
      subcategory: "Cloud Storage",
      vendor: "Apple Services",
      notes: "Photo backup and Mac documents sync",
      status: "active",
      account: "HDFC Regalia Credit Card"
    },
    {
      id: "b1000000-0000-0000-0000-000000000004",
      name: "Amazon Prime Annual",
      amount: 1499.0,
      frequency: "yearly",
      next_due_date: "2026-11-20", // Past due by 10 days! (Overdue alert)
      category: "Shopping",
      subcategory: "Prime Membership",
      vendor: "Amazon India",
      notes: "Free shipping, Prime Video & Music",
      status: "active",
      account: "ICICI Amazon Pay Card"
    },
    {
      id: "b1000000-0000-0000-0000-000000000005",
      name: "Slam Fitness Gym",
      amount: 7500.0,
      frequency: "quarterly",
      next_due_date: "2026-12-20",
      category: "Health & Fitness",
      subcategory: "Gym",
      vendor: "Slam Fitness Adyar",
      notes: "Quarterly weight training gym membership",
      status: "active",
      account: "HDFC Salary"
    },
    {
      id: "b1000000-0000-0000-0000-000000000006",
      name: "Airtel Xstream Fiber 200Mbps",
      amount: 1179.0,
      frequency: "monthly",
      next_due_date: "2026-12-08",
      category: "Housing",
      subcategory: "Internet",
      vendor: "Airtel Broadband",
      notes: "Home high-speed Wi-Fi",
      status: "active",
      account: "HDFC Salary"
    },
    {
      id: "b1000000-0000-0000-0000-000000000007",
      name: "Car Loan EMI - HDFC Slavia",
      amount: 14250.0,
      frequency: "monthly",
      next_due_date: "2026-12-05",
      category: "Debt Payments",
      subcategory: "EMI",
      vendor: "HDFC Auto Finance",
      notes: "5-year auto loan EMI auto-debit",
      status: "active",
      account: "HDFC Salary"
    },
    {
      id: "b1000000-0000-0000-0000-000000000008",
      name: "HDFC Life Click 2 Protect Term Insurance",
      amount: 18500.0,
      frequency: "yearly",
      next_due_date: "2027-10-15", // Due in ~11 months!
      category: "Insurance & Taxes",
      subcategory: "Term Insurance",
      vendor: "HDFC Life",
      notes: "₹1.5 Cr pure term insurance policy",
      status: "active",
      account: "HDFC Salary"
    },
    {
      id: "b1000000-0000-0000-0000-000000000009",
      name: "PlayStation Plus Deluxe",
      amount: 7599.0,
      frequency: "yearly",
      next_due_date: "2027-04-10",
      category: "Entertainment",
      subcategory: "Gaming",
      vendor: "Sony Interactive Entertainment",
      notes: "Paused during work stress and recovery",
      status: "paused", // Paused status!
      account: "HDFC Regalia Credit Card"
    }
  ];

  // 3. GENERATE 6 MONTHS OF REALISTIC TRANSACTIONS
  const months = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

  // Monthly recurring fixed expenses (Rent, Maid, Internet, EMI, Gym, Insurance, SIP, RD)
  for (const m of months) {
    const isNov = m === "2026-11";

    // 1st of month: Rent
    recordTx({
      date: `${m}-01`,
      time: "09:15",
      amount: 28000.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Housing",
      subcategory: "Rent",
      particular: "Flat 302 Monthly Rent",
      vendor: "K. Narayanan (Landlord)",
      place: "Adyar, Chennai",
      notes: `House rent for ${m} paid via NEFT`,
      tags: "housing, rent, fixed"
    });

    // 3rd of month: Domestic Help / Cook
    recordTx({
      date: `${m}-03`,
      time: "10:30",
      amount: 4500.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Housing",
      subcategory: "Domestic Help",
      particular: "Maid & Cook Monthly Wages",
      vendor: "Lakshmi",
      place: "Chennai",
      notes: "House cleaning and cooking charges",
      tags: "domestic_help, cash"
    });

    // 5th of month: Parents Monthly Support
    recordTx({
      date: `${m}-05`,
      time: "11:00",
      amount: 15000.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Family & Social",
      subcategory: "Parents Support",
      particular: "Monthly living support to Appa",
      vendor: "Rangasamy (Father)",
      place: "Trichy",
      notes: "Monthly allowance sent to parents savings account",
      tags: "family, parents, support"
    });

    // 5th of month: Car Loan EMI
    recordTx({
      date: `${m}-05`,
      time: "06:00",
      amount: 14250.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Debt Payments",
      subcategory: "EMI",
      particular: "Car Loan Slavia EMI",
      vendor: "HDFC Auto Finance",
      place: "Chennai",
      notes: "Auto-debit for car loan principal & interest",
      tags: "debt, emi, car"
    });

    // 8th of month: Airtel Fiber Internet
    recordTx({
      date: `${m}-08`,
      time: "14:20",
      amount: 1179.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Housing",
      subcategory: "Internet",
      particular: "Airtel Xstream Fiber Broadband",
      vendor: "Airtel India",
      place: "Online",
      notes: "Monthly fiber 200 Mbps plan + GST",
      tags: "utilities, internet"
    });

    // 10th of month: Mutual Fund SIP
    recordTx({
      date: `${m}-10`,
      time: "08:00",
      amount: 25000.0,
      type: "Expense",
      account: "HDFC Salary",
      category: "Investments",
      subcategory: "SIP",
      particular: "Nifty 50 & Parag Parikh Flexi Cap SIP",
      vendor: "Zerodha Coin",
      place: "Online",
      notes: "Automated monthly equity mutual fund index investment",
      tags: "investments, sip, equity"
    });

    // 10th of month: Recurring Deposit Transfer
    recordTx({
      date: `${m}-10`,
      time: "08:05",
      amount: 10000.0,
      type: "Transfer",
      account: "HDFC Salary",
      category: "Transfer",
      subcategory: "To: HDFC Recurring Deposit",
      particular: "Transfer to HDFC Recurring Deposit",
      vendor: "HDFC Bank",
      place: "Online",
      notes: "Transferred to HDFC Recurring Deposit | Monthly RD allocation",
      tags: "transfer, savings, rd"
    });

    // 12th of month: Credit Card Bill Payment (Salary -> Regalia)
    const cardBillAmt = rng.randFloat(18000, 32000, 2);
    recordTx({
      date: `${m}-12`,
      time: "19:45",
      amount: cardBillAmt,
      type: "Transfer",
      account: "HDFC Salary",
      category: "Transfer",
      subcategory: "To: HDFC Regalia Credit Card",
      particular: "Transfer to HDFC Regalia Credit Card",
      vendor: "HDFC Credit Cards",
      place: "NetBanking",
      notes: "Transferred to HDFC Regalia Credit Card | Full statement balance settlement",
      tags: "transfer, credit_card"
    });

    // 14th of month: Amazon Pay Card Bill Payment
    const amazonBillAmt = rng.randFloat(6000, 14000, 2);
    recordTx({
      date: `${m}-14`,
      time: "20:10",
      amount: amazonBillAmt,
      type: "Transfer",
      account: "HDFC Salary",
      category: "Transfer",
      subcategory: "To: ICICI Amazon Pay Card",
      particular: "Transfer to ICICI Amazon Pay Card",
      vendor: "ICICI Cards",
      place: "NetBanking",
      notes: "Transferred to ICICI Amazon Pay Card | Amazon card monthly bill settlement",
      tags: "transfer, credit_card"
    });

    // Subscriptions past payment rows
    // Netflix
    recordTx({
      date: `${m}-05`,
      time: "18:00",
      amount: 649.0,
      type: "Expense",
      account: "ICICI Amazon Pay Card",
      category: "Entertainment",
      subcategory: "OTT",
      particular: "Subscription Renewal: Netflix Premium",
      vendor: "Netflix India",
      place: "Online",
      notes: "Subscription renewal payment. | 4K UHD family plan",
      tags: "subscription, recurring"
    });

    // Spotify
    recordTx({
      date: `${m}-10`,
      time: "12:30",
      amount: 149.0,
      type: "Expense",
      account: "PhonePe Wallet",
      category: "Entertainment",
      subcategory: "Music",
      particular: "Subscription Renewal: Spotify Premium Duo",
      vendor: "Spotify",
      place: "Online",
      notes: "Subscription renewal payment.",
      tags: "subscription, recurring"
    });

    // Apple iCloud
    recordTx({
      date: `${m}-01`,
      time: "07:30",
      amount: 749.0,
      type: "Expense",
      account: "HDFC Regalia Credit Card",
      category: "Subscriptions",
      subcategory: "Cloud Storage",
      particular: "Subscription Renewal: Apple iCloud 2TB",
      vendor: "Apple Services",
      place: "Online",
      notes: "Subscription renewal payment. | 2TB cloud storage",
      tags: "subscription, recurring"
    });

    // Last working day of month: Salary Credit!
    const lastDayOfMonth = m === "2026-06" || m === "2026-09" || m === "2026-11" ? "30" : "31";
    const salaryDate = `${m}-${lastDayOfMonth}`;
    recordTx({
      date: salaryDate,
      time: "18:30",
      amount: 162450.0,
      type: "Income",
      account: "HDFC Salary",
      category: "Income",
      subcategory: "Salary",
      particular: "Monthly Salary Credit - SquareShift Technologies",
      vendor: "SquareShift Technologies Pvt Ltd",
      place: "Chennai",
      notes: `Net salary for ${m} after EPF and TDS deduction`,
      tags: "salary, income, primary"
    });

    // Cash withdrawal for petty expenses
    recordTx({
      date: `${m}-02`,
      time: "19:15",
      amount: 8000.0,
      type: "Transfer",
      account: "HDFC Salary",
      category: "Transfer",
      subcategory: "To: Cash Wallet",
      particular: "Transfer to Cash Wallet",
      vendor: "HDFC ATM Adyar",
      place: "Adyar",
      notes: "Transferred to Cash Wallet | ATM cash withdrawal for cash expenses",
      tags: "transfer, cash, atm"
    });

    // Wallet topup
    recordTx({
      date: `${m}-04`,
      time: "11:20",
      amount: 3000.0,
      type: "Transfer",
      account: "HDFC Salary",
      category: "Transfer",
      subcategory: "To: PhonePe Wallet",
      particular: "Transfer to PhonePe Wallet",
      vendor: "PhonePe UPI",
      place: "UPI",
      notes: "Transferred to PhonePe Wallet | Wallet topup for daily chai and snacks",
      tags: "transfer, upi, wallet"
    });
  }

  // Quarterly / Semi-annual events
  // Gym membership renewal in June and September
  recordTx({
    date: "2026-06-20",
    time: "17:40",
    amount: 7500.0,
    type: "Expense",
    account: "HDFC Salary",
    category: "Health & Fitness",
    subcategory: "Gym",
    particular: "Subscription Renewal: Slam Fitness Gym",
    vendor: "Slam Fitness Adyar",
    place: "Adyar",
    notes: "Subscription renewal payment. | Q3 quarterly membership",
    tags: "health, gym, subscription"
  });
  recordTx({
    date: "2026-09-20",
    time: "18:10",
    amount: 7500.0,
    type: "Expense",
    account: "HDFC Salary",
    category: "Health & Fitness",
    subcategory: "Gym",
    particular: "Subscription Renewal: Slam Fitness Gym",
    vendor: "Slam Fitness Adyar",
    place: "Adyar",
    notes: "Subscription renewal payment. | Q4 quarterly membership",
    tags: "health, gym, subscription"
  });

  // TNEB Electricity (bi-monthly: June, August, October)
  recordTx({
    date: "2026-06-15",
    time: "11:30",
    amount: 2840.0,
    type: "Expense",
    account: "ICICI Amazon Pay Card",
    category: "Housing",
    subcategory: "Electricity",
    particular: "TNEB Electricity Bill June",
    vendor: "TNEB Chennai",
    place: "Online",
    notes: "Summer electricity charges (AC usage)",
    tags: "utilities, electricity"
  });
  recordTx({
    date: "2026-08-16",
    time: "10:15",
    amount: 3420.0,
    type: "Expense",
    account: "ICICI Amazon Pay Card",
    category: "Housing",
    subcategory: "Electricity",
    particular: "TNEB Electricity Bill August",
    vendor: "TNEB Chennai",
    place: "Online",
    notes: "Bi-monthly domestic electricity consumption",
    tags: "utilities, electricity"
  });
  recordTx({
    date: "2026-10-15",
    time: "14:50",
    amount: 2190.0,
    type: "Expense",
    account: "ICICI Amazon Pay Card",
    category: "Housing",
    subcategory: "Electricity",
    particular: "TNEB Electricity Bill October",
    vendor: "TNEB Chennai",
    place: "Online",
    notes: "Post-monsoon electricity bill",
    tags: "utilities, electricity"
  });

  // Freelance Invoices Income
  recordTx({
    date: "2026-06-25",
    time: "15:20",
    amount: 35000.0,
    type: "Income",
    account: "HDFC Salary",
    category: "Income",
    subcategory: "Freelance",
    particular: "Next.js Consulting Invoice #104",
    vendor: "FinTech Client Singapore",
    place: "Remote",
    notes: "Architecture review and micro-frontend migration milestone",
    tags: "income, freelance, tech"
  });
  recordTx({
    date: "2026-07-28",
    time: "16:45",
    amount: 45000.0,
    type: "Income",
    account: "HDFC Salary",
    category: "Income",
    subcategory: "Freelance",
    particular: "React Native App Consulting Milestone #2",
    vendor: "Bengaluru Logistics Startup",
    place: "Remote",
    notes: "Offline syncing & SQLite pipeline integration invoice",
    tags: "income, freelance, tech"
  });
  recordTx({
    date: "2026-10-18",
    time: "12:10",
    amount: 60000.0,
    type: "Income",
    account: "HDFC Salary",
    category: "Income",
    subcategory: "Freelance",
    particular: "Supabase & Postgres Optimization Retainer",
    vendor: "SaaS Enterprise US",
    place: "Remote",
    notes: "Query performance indexing and row-level security hardening",
    tags: "income, freelance, consulting"
  });

  // Diwali Bonus (late Oct / early Nov)
  recordTx({
    date: "2026-10-30",
    time: "17:00",
    amount: 85000.0,
    type: "Income",
    account: "HDFC Salary",
    category: "Income",
    subcategory: "Bonus",
    particular: "Annual Diwali Performance Bonus",
    vendor: "SquareShift Technologies Pvt Ltd",
    place: "Chennai",
    notes: "Annual appraisal performance reward bonus credit",
    tags: "income, bonus, diwali"
  });

  // Tax refund in July
  recordTx({
    date: "2026-07-16",
    time: "11:25",
    amount: 14820.0,
    type: "Income",
    account: "HDFC Salary",
    category: "Income",
    subcategory: "Tax Refund",
    particular: "Income Tax Refund AY 2026-27",
    vendor: "Income Tax Department",
    place: "Online",
    notes: "Direct bank transfer tax refund for excess TDS",
    tags: "income, tax_refund"
  });

  // Amazon refund (edge case: refund)
  recordTx({
    date: "2026-08-22",
    time: "14:15",
    amount: 1499.0,
    type: "Income",
    account: "ICICI Amazon Pay Card",
    category: "Shopping",
    subcategory: "Electronics",
    particular: "Refund: Faulty USB-C Hub returned",
    vendor: "Amazon India",
    place: "Online",
    notes: "Full refund credited to Amazon Pay ICICI card after return pickup",
    tags: "refund, shopping"
  });

  // Small dividend credits
  recordTx({
    date: "2026-08-28",
    time: "09:30",
    amount: 1250.0,
    type: "Income",
    account: "SBI Old Savings",
    category: "Income",
    subcategory: "Dividends",
    particular: "TCS Dividend Credit",
    vendor: "Tata Consultancy Services",
    place: "Mumbai",
    notes: "Interim dividend credited to old SBI account",
    tags: "income, dividend"
  });
  recordTx({
    date: "2026-11-14",
    time: "10:00",
    amount: 820.0,
    type: "Income",
    account: "SBI Old Savings",
    category: "Income",
    subcategory: "Dividends",
    particular: "ITC Interim Dividend",
    vendor: "ITC Limited",
    place: "Kolkata",
    notes: "Dividend payout credited directly",
    tags: "income, dividend"
  });

  // 4. DAILY / VARIABLE TRANSACTIONS (~700 - 900 additional rows)
  const groceryVendors = ["Blinkit", "Instamart", "Zepto", "Nature's Basket", "Nilgiris Adyar"];
  const diningVendors = ["Swiggy", "Zomato", "Sangeetha Veg", "Murugan Idli", "Tuscana Pizzeria", "Writer's Cafe", "Starbucks", "Geetha Cafe"];
  const cabVendors = ["Uber India", "Ola Cabs", "Rapido Auto"];

  for (const dateStr of dates) {
    const period = getLifePeriodForDate(dateStr);
    const isWknd = isDateWeekend(dateStr);
    const dow = getDayOfWeek(dateStr);

    // Skip all discretionary transactions on 2 blank days during Ooty trip
    if (dateStr === "2026-09-13" || dateStr === "2026-09-14") {
      continue;
    }

    // Edge case: Sickness week (August 12-16) - medical & pharmacy spend
    if (dateStr >= "2026-08-12" && dateStr <= "2026-08-16") {
      if (dateStr === "2026-08-12") {
        recordTx({
          date: dateStr,
          time: "11:30",
          amount: 850.0,
          type: "Expense",
          account: "PhonePe Wallet",
          category: "Health & Fitness",
          subcategory: "Doctor",
          particular: "General Physician Consultation",
          vendor: "Dr. K. Senthil Clinic",
          place: "Adyar",
          notes: "Fever, chills and throat infection diagnosis",
          tags: "health, doctor, illness"
        });
        recordTx({
          date: dateStr,
          time: "12:15",
          amount: 1420.0,
          type: "Expense",
          account: "PhonePe Wallet",
          category: "Health & Fitness",
          subcategory: "Pharmacy",
          particular: "Antibiotics & Paracetamol",
          vendor: "Apollo Pharmacy",
          place: "Adyar",
          notes: "Azithromycin, Dolo 650, Vitamin C and ORS packets",
          tags: "health, pharmacy, medicine"
        });
      } else if (dateStr === "2026-08-14") {
        recordTx({
          date: dateStr,
          time: "09:00",
          amount: 1850.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Health & Fitness",
          subcategory: "Lab Tests",
          particular: "Complete Blood Count & Dengue Serology",
          vendor: "Thyrocare Home Collection",
          place: "Home",
          notes: "Fever day 3 diagnostic blood tests (tested negative for dengue)",
          tags: "health, lab_tests"
        });
      }
      // Light food during illness
      recordTx({
        date: dateStr,
        time: "13:20",
        amount: rng.randFloat(120, 250, 2),
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Food & Dining",
        subcategory: "Office Lunch",
        particular: "Idli & Rasam Soup Delivery",
        vendor: "Sangeetha Veg",
        place: "Adyar",
        notes: "Comfort recovery food",
        tags: "food, delivery"
      });
      continue;
    }

    // Edge case: Work stress week (July 20-26) - delivery food & cabs
    if (dateStr >= "2026-07-20" && dateStr <= "2026-07-26") {
      recordTx({
        date: dateStr,
        time: "13:10",
        amount: rng.randFloat(280, 520, 2),
        type: "Expense",
        account: "ICICI Amazon Pay Card",
        category: "Food & Dining",
        subcategory: "Swiggy/Zomato",
        particular: "Swiggy Lunch Delivery to Office",
        vendor: "Swiggy",
        place: "Taramani",
        notes: "Late working lunch during sprint release",
        tags: "food, delivery, work_stress"
      });
      recordTx({
        date: dateStr,
        time: "21:30",
        amount: rng.randFloat(350, 750, 2),
        type: "Expense",
        account: "ICICI Amazon Pay Card",
        category: "Food & Dining",
        subcategory: "Swiggy/Zomato",
        particular: "Midnight Dinner Delivery",
        vendor: "Zomato",
        place: "Home",
        notes: "Working late night debugging production release",
        tags: "food, delivery, work_stress"
      });
      recordTx({
        date: dateStr,
        time: "22:45",
        amount: rng.randFloat(320, 580, 2),
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Transport",
        subcategory: "Cab/Auto",
        particular: "Uber Premier ride home from OMR",
        vendor: "Uber India",
        place: "OMR to Adyar",
        notes: "Late night office commute",
        tags: "transport, uber, cab"
      });
      continue;
    }

    // Edge case: Ooty trip (Sept 12, 15, 16)
    if (dateStr >= "2026-09-11" && dateStr <= "2026-09-16") {
      if (dateStr === "2026-09-12") {
        recordTx({
          date: dateStr,
          time: "07:15",
          amount: 285.0,
          type: "Expense",
          account: "ICICI Amazon Pay Card",
          category: "Transport",
          subcategory: "Toll",
          particular: "Fastag Toll Highway Chennai to Salem",
          vendor: "NHAI Toll Plaza",
          place: "Toll Plaza",
          notes: "Highway Fastag automated debit",
          tags: "transport, toll, travel"
        });
        recordTx({
          date: dateStr,
          time: "14:30",
          amount: 1850.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Food & Dining",
          subcategory: "Restaurants",
          particular: "Highway Lunch at Salem bypass",
          vendor: "Aasife Biriyani",
          place: "Salem",
          notes: "Lunch stopover during road trip",
          tags: "food, travel"
        });
      } else if (dateStr === "2026-09-15") {
        recordTx({
          date: dateStr,
          time: "11:00",
          amount: 18450.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Travel",
          subcategory: "Hotels",
          particular: "Resort Stay 3 Nights - Ooty Heritage Cottage",
          vendor: "Sterling Ooty Fern Hill",
          place: "Ooty",
          notes: "Full resort accommodation and breakfast bill",
          tags: "travel, hotel, vacation"
        });
      }
    }

    // Edge case: Diwali festival mega-spend (Nov 01 - 04)
    if (dateStr >= "2026-11-01" && dateStr <= "2026-11-04") {
      if (dateStr === "2026-11-01") {
        // A 20+ transaction festival shopping spree!
        recordTx({
          date: dateStr,
          time: "10:15",
          amount: 12500.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Shopping",
          subcategory: "Clothing",
          particular: "Silk Sarees for Amma & Dhotis for Appa",
          vendor: "Nalli Silks",
          place: "T. Nagar, Chennai",
          notes: "Diwali traditional clothes for parents",
          tags: "shopping, diwali, family"
        });
        recordTx({
          date: dateStr,
          time: "11:45",
          amount: 6800.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Shopping",
          subcategory: "Clothing",
          particular: "Kurtas & Linen Shirts",
          vendor: "FabIndia",
          place: "T. Nagar",
          notes: "Festive wear for self",
          tags: "shopping, clothes"
        });
        recordTx({
          date: dateStr,
          time: "13:30",
          amount: 4200.0,
          type: "Expense",
          account: "ICICI Amazon Pay Card",
          category: "Food & Dining",
          subcategory: "Sweets & Snacks",
          particular: "Kaju Katli, Mysore Pak & Mixture boxes",
          vendor: "Sri Krishna Sweets",
          place: "T. Nagar",
          notes: "12 gift sweet boxes for relatives and neighbors",
          tags: "food, sweets, diwali"
        });
        recordTx({
          date: dateStr,
          time: "15:00",
          amount: 3200.0,
          type: "Expense",
          account: "Cash Wallet",
          category: "Shopping",
          subcategory: "Gifts",
          particular: "Diwali Diyas & Home Decor",
          vendor: "Local Pottery Craftsmen",
          place: "Mylapore",
          notes: "Handcrafted terracotta lamps and brass incense holder",
          tags: "shopping, decor, diwali"
        });
        recordTx({
          date: dateStr,
          time: "17:15",
          amount: 15000.0,
          type: "Expense",
          account: "HDFC Regalia Credit Card",
          category: "Shopping",
          subcategory: "Electronics",
          particular: "Smart TV for Parents House",
          vendor: "Reliance Digital",
          place: "Adyar",
          notes: "Diwali festival special deal 43-inch 4K TV",
          tags: "shopping, electronics, gift, parents"
        });
      }
    }

    // Regular Days Discretionary Expenses:
    // Daily Chai / Coffee (most days)
    if (rng.boolean(0.85)) {
      const isMorning = rng.boolean(0.6);
      recordTx({
        date: dateStr,
        time: isMorning ? formatTime(rng.randInt(8, 10), rng.randInt(0, 59)) : formatTime(rng.randInt(16, 18), rng.randInt(0, 59)),
        amount: rng.randFloat(20, 90, 0),
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Food & Dining",
        subcategory: "Coffee & Tea",
        particular: rng.pick(["Filter Coffee at Degree Coffee stall", "Ginger Tea & Biscuit", "Iced Americano", "Irani Chai & Bun Butter"]),
        vendor: rng.pick(["Degree Coffee Express", "Chai Kings", "Starbucks", "Geetha Cafe"]),
        place: "Adyar",
        notes: "",
        tags: "chai, coffee, daily"
      });
    }

    // Daily Groceries / Milk / Fresh Produce (every 2-3 days)
    if (rng.boolean(0.4)) {
      const isQuick = rng.boolean(0.7);
      recordTx({
        date: dateStr,
        time: formatTime(rng.randInt(18, 21), rng.randInt(0, 59)),
        amount: rng.randFloat(180, 850, 2),
        type: "Expense",
        account: isQuick ? "ICICI Amazon Pay Card" : "Cash Wallet",
        category: "Food & Dining",
        subcategory: rng.pick(["Groceries", "Vegetables & Fruits"]),
        particular: isQuick ? "Quick Grocery Topup" : "Fresh Vegetables & Fruits",
        vendor: isQuick ? rng.pick(groceryVendors) : "Local Sabzi Mandi",
        place: "Adyar",
        notes: isQuick ? "Milk, eggs, sourdough bread, curd" : "Tomatoes, spinach, bananas, apples",
        tags: "groceries, kitchen"
      });
    }

    // Dining Out / Food Delivery (2-3x per week, heavier on weekends)
    const dineProb = isWknd ? 0.75 : 0.35;
    if (rng.boolean(dineProb)) {
      const isDelivery = rng.boolean(0.6);
      const dineAmt = isWknd ? rng.randFloat(650, 1950, 2) : rng.randFloat(220, 680, 2);
      recordTx({
        date: dateStr,
        time: formatTime(rng.randInt(19, 22), rng.randInt(0, 59)),
        amount: dineAmt,
        type: "Expense",
        account: "HDFC Regalia Credit Card",
        category: "Food & Dining",
        subcategory: isDelivery ? "Swiggy/Zomato" : "Restaurants",
        particular: isDelivery ? "Dinner Order via App" : "Weekend Dinner Outing",
        vendor: rng.pick(diningVendors),
        place: isDelivery ? "Delivery" : "Besant Nagar",
        notes: isWknd ? "Weekend dining with friends" : "Weekday dinner",
        tags: isDelivery ? "food, delivery" : "food, restaurant, weekend"
      });
    }

    // Office Commute Auto / Metro / Cab (weekdays)
    if (!isWknd && rng.boolean(0.3)) {
      recordTx({
        date: dateStr,
        time: formatTime(rng.randInt(8, 9), rng.randInt(0, 59)),
        amount: rng.randFloat(60, 280, 0),
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Transport",
        subcategory: rng.pick(["Cab/Auto", "Metro/Bus"]),
        particular: "Metro & Auto Commute to Office",
        vendor: rng.pick(cabVendors),
        place: "OMR Tech Park",
        notes: "Morning rush commute",
        tags: "transport, commute"
      });
    }

    // Personal Care / Barber (every 3 weeks)
    if (isWknd && dow === 0 && rng.boolean(0.2)) {
      recordTx({
        date: dateStr,
        time: "11:30",
        amount: 550.0,
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Personal Care",
        subcategory: "Grooming",
        particular: "Haircut, Beard Trim & Head Massage",
        vendor: "Tony & Guy Essensuals",
        place: "Adyar",
        notes: "Regular 3-week haircut and grooming",
        tags: "personal_care, grooming"
      });
    }

    // Entertainment / Movies / Steam game
    if (isWknd && dow === 6 && rng.boolean(0.25)) {
      const isMovie = rng.boolean(0.7);
      recordTx({
        date: dateStr,
        time: "16:15",
        amount: isMovie ? 850.0 : 1499.0,
        type: "Expense",
        account: "HDFC Regalia Credit Card",
        category: "Entertainment",
        subcategory: isMovie ? "Movies" : "Gaming",
        particular: isMovie ? "IMAX Movie Tickets + Popcorn" : "Steam Game Purchase",
        vendor: isMovie ? "PVR Inox Cinemas" : "Steam Valve",
        place: isMovie ? "Phoenix Marketcity" : "Online",
        notes: isMovie ? "Weekend cinema screening" : "New indie strategy game on PC",
        tags: "entertainment, weekend"
      });
    }

    // Edge case: ₹1 UPI test verification transaction
    if (dateStr === "2026-06-08") {
      recordTx({
        date: dateStr,
        time: "13:00",
        amount: 1.0,
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Miscellaneous",
        subcategory: "General",
        particular: "UPI ₹1 Bank Account Penny Drop Verification",
        vendor: "NPCI UPI Test",
        place: "Online",
        notes: "Bank mandate test verification debit",
        tags: "test, micro_transaction"
      });
    }

    // Edge case: Activity on dormant account
    if (dateStr === "2026-09-02") {
      recordTx({
        date: dateStr,
        time: "14:10",
        amount: 250.0,
        type: "Expense",
        account: "Axis Dormant",
        category: "Miscellaneous",
        subcategory: "Bank Charges",
        particular: "Quarterly SMS & Debit Card Annual Fee",
        vendor: "Axis Bank",
        place: "Chennai",
        notes: "Dormant account automated maintenance fee debit",
        tags: "bank_fee, charges"
      });
    }

    // Edge case: Kotak Overdraft dip in July crunch
    if (dateStr === "2026-07-24") {
      recordTx({
        date: dateStr,
        time: "23:59", // Exactly 23:59!
        amount: 18500.0,
        type: "Expense",
        account: "Kotak Overdraft",
        category: "Miscellaneous",
        subcategory: "Emergency Repair",
        particular: "Emergency Home AC Compressor Replacement",
        vendor: "Urban Company HVAC",
        place: "Chennai",
        notes: "Master bedroom AC compressor burn out replacement at midnight",
        tags: "emergency, repair, home"
      });
    }

    // Edge case: First-of-month 00:01 timestamp
    if (dateStr === "2026-08-01") {
      recordTx({
        date: dateStr,
        time: "00:01", // Exactly 00:01!
        amount: 49.0,
        type: "Expense",
        account: "ICICI Amazon Pay Card",
        category: "Food & Dining",
        subcategory: "Swiggy/Zomato",
        particular: "Zomato Gold Late Night Platform Fee",
        vendor: "Zomato",
        place: "Online",
        notes: "Automated renewal",
        tags: "food, delivery"
      });
    }

    // Edge case: Completely empty optional fields row (vendor, place, notes empty)
    if (dateStr === "2026-10-12") {
      recordTx({
        date: dateStr,
        time: "15:30",
        amount: 150.0,
        type: "Expense",
        account: "Cash Wallet",
        category: "Miscellaneous",
        subcategory: "General",
        particular: "Auto Tip & Parking",
        vendor: "",
        place: "",
        notes: "",
        tags: ""
      });
    }

    // Edge case: Very long notes with Tamil and emoji text
    if (dateStr === "2026-11-04") {
      recordTx({
        date: dateStr,
        time: "20:30",
        amount: 2450.0,
        type: "Expense",
        account: "PhonePe Wallet",
        category: "Family & Social",
        subcategory: "Gifts",
        particular: "Diwali Bakshish & Sweets for Security",
        vendor: "Apartment Security & Cleaners",
        place: "Adyar Apartment",
        notes: "அனைவருக்கும் இனிய தீபாவளி நல்வாழ்த்துகள்! 🪔✨ Distributed festival bonus sweets, dry fruits and cash appreciation envelopes to our security guards and sanitation staff. Highly appreciated and thankful for their year-long service! 🙏",
        tags: "diwali, tamil, festival, gratitude"
      });
    }
  }

  // 5. BUDGET PLANS SPECIFICATION (Every month in window + Next month: 2026-06 to 2026-12)
  const budgetMonths = ["2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"];
  const budgetPlans: BudgetPlanRow[] = [];

  const baseBudgets: { cat: string; sub: string; amount: number }[] = [
    { cat: "Housing", sub: "Rent", amount: 28000 },
    { cat: "Housing", sub: "Domestic Help", amount: 4500 },
    { cat: "Housing", sub: "Internet", amount: 1200 },
    { cat: "Food & Dining", sub: "Groceries", amount: 8000 },
    { cat: "Food & Dining", sub: "Swiggy/Zomato", amount: 6000 },
    { cat: "Food & Dining", sub: "Coffee & Tea", amount: 1500 },
    { cat: "Transport", sub: "Fuel", amount: 5500 },
    { cat: "Transport", sub: "Cab/Auto", amount: 2500 },
    { cat: "Health & Fitness", sub: "Gym", amount: 2500 },
    { cat: "Health & Fitness", sub: "Supplements", amount: 3500 },
    { cat: "Personal Care", sub: "Grooming", amount: 1200 },
    { cat: "Entertainment", sub: "OTT", amount: 1000 },
    { cat: "Family & Social", sub: "Parents Support", amount: 15000 },
    { cat: "Debt Payments", sub: "EMI", amount: 14250 },
    { cat: "Investments", sub: "SIP", amount: 25000 },
    { cat: "Miscellaneous", sub: "General", amount: 3000 },
    { cat: "Miscellaneous", sub: "Unused Emergency", amount: 0 } // Zero-planned line test!
  ];

  for (const bm of budgetMonths) {
    const isDiwali = bm === "2026-11-01";
    const isDec = bm === "2026-12-01";

    for (const b of baseBudgets) {
      let planned = b.amount;
      // In November, revise Shopping upward for Diwali
      if (isDiwali && b.cat === "Shopping") planned += 15000;
      if (isDiwali && b.cat === "Food & Dining" && b.sub === "Swiggy/Zomato") planned += 4000;
      if (isDec && b.cat === "Investments") planned += 10000; // upward revision after Diwali bonus

      budgetPlans.push({
        category: b.cat,
        subcategory: b.sub,
        month: bm,
        planned_amount: planned
      });
    }

    // In September, add a special subcategory mid-window (Travel -> Vacation)
    if (bm >= "2026-09-01") {
      budgetPlans.push({
        category: "Travel",
        subcategory: "Hotels",
        month: bm,
        planned_amount: bm === "2026-09-01" ? 20000 : 5000
      });
    }
  }

  return {
    accounts,
    transactions,
    budgetPlans,
    subscriptions,
    recordTx
  };
}
