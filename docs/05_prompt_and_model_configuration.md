# Prompt & Model Configuration: Rule Engines & AI Integration

**Document Version:** 2.0 (Complete Algorithmic Engines & AI Roadmap)  
**Project:** Resiliessance (Personal Operating System & Life ERP)  
**Author / Delivered By:** SquareShift Engineering Team  
**Status:** Approved for Handover  

---

## 1. Overview & Architecture

Resiliessance employs a dual-tier intelligence architecture:
1. **Deterministic Rule Engines (Production Delivered):** Fast, mathematically rigorous TypeScript algorithms that power the Quick-Add block parser, habit scoring matrix, kinship tree resolution, vehicle wear calculations, and task recurrence schedules.
2. **Generative AI & LLM Engine (Roadmap Specification):** Grounded large language model interfaces for natural language querying ("Ask Resiliessance"), conversational life analytics, automated morning briefings, and receipt/invoice OCR data extraction.

---

## 2. Deterministic Rule Engines (Production Implemented)

### 2.1 Natural Language Quick-Add Parser (`lib/blockParser.ts`)
- **Execution:** Zero-latency client-side regex tokenizer.
- **Syntax Formats Supported:**
  - `expense [amount] [category] [vendor/notes]` $\implies$ Inserts into `history_expenses` and adjusts `liquidity`.
  - `petrol [amount] [station] odo [reading]` $\implies$ Tri-part transaction: creates expense, updates vehicle odometer, and inserts `vehicle_fuel_logs` entry.
  - `habit [habit_name] [value]` $\implies$ Upserts `habit_data` row and updates Life Score.
  - `task [description] due [date] priority [high|med|low]` $\implies$ Inserts into `tasks`.
  - `meal [name] cal [calories] pro [protein]` $\implies$ Creates instant food log in `diet_food_log`.

### 2.2 Habit Adherence Scoring Engine (`lib/habit-scoring.ts`)
- **Evaluation States:**
  1. `Success` ($100\%$): Measurement reaches or exceeds threshold.
  2. `Tolerance` ($70\%$): Measurement falls within configurable tolerance band (default $15\%$).
  3. `Critical` ($30\%$): Measurement severely under target but recorded.
  4. `Failure` ($0\%$): Missed entry or zero adherence.
  5. `Joker`: Streak-preservation card claimed during sickness or travel (capped at `joker_days_limit`).
  6. `Not Entered`: Off-schedule day for custom frequencies (e.g. non-workout days); excluded from streak penalties.

### 2.3 Task Recurrence Scheduler (`lib/task-recurrence.ts`)
- **Interval Calculations:** Computes next due date upon completion:
  - Daily: Current Date $+ 1$ Day.
  - Weekly: Steps to next matching day in `recurrence_days` array.
  - Monthly: Advances day-of-month anchor while handling 28/30/31 day month boundaries safely.
  - Custom Interval: `anchor_date + (interval_count * interval_unit)`.

### 2.4 Kinship & Tamil Relationship Engine (`lib/relationshipEngine.ts`)
- **Graph Traversal:**
  - Builds graph from `family_members` table.
  - Discovers Lowest Common Ancestor (LCA) using breadth-first search.
  - Computes path vectors: generational difference $\Delta G$, gender sequence of intermediate connections, and relative chronological age.
  - Matches signature against `tamil_relationship_master` to output culturally exact terms (*Periyappa, Chithi, Athai, Machan, Mama, Kolunthanar*).

---

## 3. Generative AI Assistant Integration Roadmap (Group 05 · Insight & AI)

### 3.1 Model Allocation & Operational Specifications

| Feature | Proposed Model | Temperature | Context / Grounding Sources |
|---|---|---|---|
| **Natural Language Q&A ("Ask Resiliessance")** | Claude 3.5 Sonnet / GPT-4o | 0.0 | Supabase SQL Schema DDL, Semantic Dictionary, read-only PostgREST view |
| **Automated Morning Briefing** | Claude 3.5 Haiku / Gemini 1.5 Flash | 0.3 | Today's Agenda, Due Subscriptions, Habit Streaks, Weather/Calendar APIs |
| **Receipt & Invoice OCR** | Claude 3.5 Sonnet Vision / GPT-4o | 0.0 | Uploaded image blob; extracts vendor, date, line items, and taxes |
| **Second Brain Knowledge Synthesizer** | Claude 3.5 Sonnet | 0.4 | User's linked `brain_cards` text bodies, source quotes, and tags |

### 3.2 System Prompt Template: "Ask Resiliessance" Q&A Engine

```markdown
You are the Resiliessance Personal Life Intelligence Assistant.
Your sole responsibility is to translate user natural-language questions about their life, finances, habits, workouts, and tasks into accurate, deterministic, read-only SQL queries or structured analyses against their Supabase PostgreSQL database.

Grounding Context:
- Current Timestamp: {{CURRENT_TIMESTAMP}}
- User Timezone: {{USER_TIMEZONE}}
- Available Tables: liquidity, history_expenses, assets, liabilities, subscriptions, habit_data, scheduled_workout, diet_food_log, tasks, vehicle_components, inventory_items, people.

Strict Guardrails:
1. Only generate SELECT queries. NEVER propose, output, or execute INSERT, UPDATE, DELETE, DROP, TRUNCATE, or ALTER statements.
2. If the user asks a question requiring assumptions (e.g. "Am I spending too much on food?"), calculate their 90-day baseline average first, cite specific numbers, and report standard deviations.
3. Respect absolute user privacy. Never hallucinate financial balances or health metrics.
4. If a calculation is ambiguous, provide the exact methodology used.
```

### 3.3 Security Guardrails & AST Query Validation

```
[User Question]
      │
      ▼
[LLM translates to SQL Query]
      │
      ▼
[AST Parser Guardrail (lib/sqlValidator.ts)]
      ├─ Does it contain DROP / DELETE / UPDATE / TRUNCATE? ──► REJECT (Throw 403 Forbidden)
      ├─ Does it touch non-whitelisted internal tables? ───────► REJECT
      └─ Is query execution time estimated > 200ms? ──────────► CANCEL / REVISE
      │
      ▼
[Execute Safe SELECT on Read-Only Supabase Connection]
      │
      ▼
[Format Structured Visual Response & Chart]
```

---

## 4. Operational Rules for Model & Prompt Maintenance

1. **Version Control:** All prompts and rule engines must be maintained under version control in `lib/prompts/` and `lib/services/`.
2. **Eval Harness Pre-Requisite:** Any modification to prompt templates or scoring algorithms must pass the automated evaluation harness (`docs/09_eval_harness_document.md`) with 100% regression compatibility before deployment.
