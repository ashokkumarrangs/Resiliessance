# Eval Harness & Algorithmic Verification Document

**Document Version:** 2.0 (Deterministic Test Suites & Verification Gates)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Overview & Verification Scope

Resiliessance contains multiple interconnected algorithmic engines where logic regressions could compromise financial balance sheets, habit streaks, or genealogical calculations. The evaluation harness validates:
1. **Habit Scoring & Streak Protection (`lib/habit-scoring.ts`)**
2. **Kinship & Tamil Nomenclature Resolution (`lib/relationshipEngine.ts`)**
3. **Task Recurrence Forward Scheduling (`lib/task-recurrence.ts`)**
4. **Vehicle Wear Dual-Threshold Degradation (`lib/vehicle-calculations.ts`)**
5. **Nutrition Macronutrient & Caloric Aggregation (`lib/services/diet.ts`)**
6. **Savings Envelope Liquidity Allocation Balance (`lib/services/finance.ts`)**
7. **Quick-Add Natural Language Block Tokenizer (`lib/blockParser.ts`)**

---

## 2. Comprehensive Test Suites & Expected Outcomes

### 2.1 Habit Scoring Engine Test Cases

| Test Case | Configuration | Logged Input | Expected Status | Streak Effect |
|---|---|---|---|---|
| Target Met | Target: 2000 ml water | 2000 ml | `Success` | Increments (+1) |
| Within Tolerance | Target: 10,000 steps, tol: 15% | 8,800 steps | `Tolerance` | Increments (+1) |
| Severe Underperformance | Target: 10,000 steps | 4,000 steps | `Critical` | Breaks streak |
| Zero / Missed | Target: 45 min reading | 0 min | `Failure` | Breaks streak |
| Joker Rest Day | Target: Workout, Joker Claimed: true | Missed | `Joker` | **Streak Preserved** |
| Off-Schedule Day | Frequency: Mon/Wed/Fri, Current: Tuesday | null | `Not Entered` | **No Penalty** |

### 2.2 Kinship Resolution & Tamil Terminology Test Cases

| Relationship Test | Source Person | Target Relative | Generational Offset | Expected English | Expected Tamil Nomenclature |
|---|---|---|---|---|---|
| Paternal Uncle | Self | Father's Elder Brother | $+1$ | Paternal Elder Uncle | *Periyappa* |
| Paternal Uncle | Self | Father's Younger Brother | $+1$ | Paternal Younger Uncle | *Chithappa* |
| Maternal Aunt | Self | Mother's Younger Sister | $+1$ | Maternal Younger Aunt | *Chithi* |
| Maternal Uncle | Self | Mother's Brother | $+1$ | Maternal Uncle | *Mama* |
| Cross-Cousin | Male Speaker | Father's Sister's Son (Elder) | $0$ | Paternal Cross-Cousin | *Athan / Machan* |
| Cross-Cousin | Male Speaker | Mother's Brother's Daughter | $0$ | Maternal Cross-Cousin | *Machi / Kolundiyaal* |
| Grandfather | Self | Mother's Father | $+2$ | Maternal Grandfather | *Thatha* |

### 2.3 Task Recurrence Scheduling Test Cases

| Pattern | Base Due Date | Completed At | Next Generated Due Date | Validation Rule |
|---|---|---|---|---|
| Daily | 2026-11-18 | 2026-11-18 | 2026-11-19 | Exactly $+1$ Calendar Day |
| Weekly (Mon & Thu) | 2026-11-16 (Mon) | 2026-11-16 | 2026-11-19 (Thu) | Steps to next scheduled day |
| Monthly | 2026-01-31 | 2026-01-31 | 2026-02-28 | Clamps to valid end-of-month |
| Interval Anchor | 2026-11-01 (Every 10 days) | 2026-11-03 | 2026-11-11 | Advances from base anchor |

### 2.4 Vehicle Wear Dual-Threshold Degradation Test Cases

| Component | Installed Odo | Current Odo | Limit Odo | Installed Date | Current Date | Limit Months | Odo Wear % | Time Wear % | Effective Wear % & Status |
|---|---|---|---|---|---|---|---|---|---|
| Engine Oil | 40,000 km | 49,000 km | 10,000 km | 2026-01-01 | 2026-06-01 | 12 mo | $90\%$ | $41.6\%$ | **90% (Amber Warning)** |
| Brake Pads | 30,000 km | 35,000 km | 20,000 km | 2024-01-01 | 2026-11-01 | 24 mo | $25\%$ | $141.6\%$ | **141.6% (Red Critical Due)** |

### 2.5 Quick-Add Block Parser Tokenizer Test Cases

| Input String | Parsed Module | Extracted Attributes |
|---|---|---|
| `"expense 45 Groceries Whole Foods"` | Finance | Amount: 45, Category: "Groceries", Vendor: "Whole Foods" |
| `"petrol 1200 Shell odo 42150"` | Vehicle & Finance | Cost: 1200, Station: "Shell", Odometer: 42150 |
| `"habit Water 2500"` | Habits | Habit: "Water", Value: 2500 |
| `"task Finish Q4 report due 2026-11-25 priority high"` | Tasks | Title: "Finish Q4 report", Due: 2026-11-25, Priority: "high" |

---

## 3. Running Verification & Release Pass Gates

To execute all TypeScript checks and code validations before committing a release:
```bash
# 1. Strict TypeScript compile verification
pnpm typecheck

# 2. ESLint code quality scan
pnpm lint

# 3. Production build test
pnpm pages:build
```

### Release Criteria:
- Zero typecheck errors (`tsc --noEmit` exits with status 0).
- Zero ESLint syntax errors.
- 100% test case pass rate on all deterministic rule tables above.
