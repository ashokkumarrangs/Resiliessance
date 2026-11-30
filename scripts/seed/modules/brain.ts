import { RNG } from "../rng";
import { getAllDates } from "../dates";
import { format, parseISO, addDays, subDays } from "date-fns";

export interface BrainCardRow {
  id: string;
  title: string;
  type: "fleeting" | "idea" | "book_note" | "quote" | "article" | "insight" | "concept";
  body: string;
  source: string | null;
  tags: string[];
  icon: string;
  next_review_date: string;
  review_interval_days: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export interface BrainLinkRow {
  from_card_id: string;
  to_card_id: string;
}

export function generateBrainData(rng: RNG) {
  const dates = getAllDates();
  const cards: BrainCardRow[] = [];

  const rawTopics = [
    {
      title: "Antifragility in Personal Software Architecture",
      type: "concept" as const,
      icon: "🛡️",
      tags: ["architecture", "antifragility", "systems"],
      source: "Nassim Taleb - Antifragile",
      body: `### Core Principle\nSystems that gain from disorder rather than merely resisting shock.\n\n- **Redundancy:** Dual database fallbacks (Postgres + localStorage)\n- **Optionality:** Modular microservices and loosely-coupled domain services\n- **Barbell Strategy:** Ultra-safe offline caches combined with cutting-edge AI streaming engines.`
    },
    {
      title: "Local-First Software: You Own Your Data",
      type: "article" as const,
      icon: "💾",
      tags: ["local-first", "offline", "data-ownership"],
      source: "Ink & Switch Research",
      body: `Seven ideals for software that lasts decades:\n1. No spinners: work has to be local\n2. Multi-device sync seamlessly\n3. Network is optional\n4. Seamless collaboration across nodes\n5. Long-term preservation without remote SaaS dependence.`
    },
    {
      title: "Progressive Overload & Muscular Hypertrophy Mechanics",
      type: "insight" as const,
      icon: "🏋️",
      tags: ["fitness", "hypertrophy", "training"],
      source: "Dr. Brad Schoenfeld - Science of Muscle Growth",
      body: `Mechanical tension is the primary driver of hypertrophy.\n\n- Add 2.5 kg or 1 rep every 2-3 microcycles\n- Volume landmarks: 10-20 hard sets per muscle group weekly\n- Deload every 6-8 weeks to dissipate systemic central nervous fatigue.`
    },
    {
      title: "Zettelkasten Atomic Note Principle",
      type: "idea" as const,
      icon: "🗂️",
      tags: ["pkm", "productivity", "zettelkasten"],
      source: "Niklas Luhmann",
      body: `Each card must contain exactly one idea and one idea only. If two ideas belong on the same card, split them and create a bidirectional link instead.`
    },
    {
      title: "Marcus Aurelius on Morning Discipline",
      type: "quote" as const,
      icon: "🏛️",
      tags: ["stoicism", "mindset", "philosophy"],
      source: "Meditations Book 5.1",
      body: `> At dawn, when you have trouble getting out of bed, tell yourself: 'I have to go to work—as a human being. What do I have to complain of, if I'm going to do what I was born for?'`
    },
    {
      title: "Zero-Knowledge Encryption Vaults in Web Apps",
      type: "concept" as const,
      icon: "🔐",
      tags: ["security", "crypto", "privacy"],
      source: "Web Cryptography API (W3C)",
      body: `Derive 256-bit AES-GCM keys on the client using PBKDF2 with SHA-256 and a random salt.\n\n- Server stores only ciphertext and salt\n- Never transmits or logs the master PIN\n- Automatic session clear after 30 seconds of inactivity.`
    },
    {
      title: "Tamil Sangam Poetry: Kuruntokai 40",
      type: "quote" as const,
      icon: "📜",
      tags: ["tamil", "literature", "heritage"],
      source: "Kuruntokai (செம்புலப் பெயல் நீர் போல)",
      body: `> யாயும் ஞாயும் யாராகியரோ,\n> எந்தையும் நுந்தையும் எம்முறைக் கேளிர்...\n\nLike red earth and pouring rain, hearts in love mingle into one inseparable stream.`
    },
    {
      title: "PostgreSQL B-Tree Index Mechanics and VACUUM Tuning",
      type: "concept" as const,
      icon: "🐘",
      tags: ["postgres", "database", "backend"],
      source: "PostgreSQL Internal Documentation",
      body: `B-Tree indexes maintain sorted leaf pages with double-linked lists. High-write tables require aggressive autovacuum scale factors to prevent bloat.`
    },
    {
      title: "Fleeting thought: Micro-SaaS for Chennai apartment maintenance",
      type: "fleeting" as const,
      icon: "💡",
      tags: ["startup", "ideas", "chennai"],
      source: "Apartment AGM Meeting",
      body: `WhatsApp bot for water tank level alerts, security guard shift logs, and UPI maintenance collection.`
    },
    {
      title: "Parkinson's Law of Bureaucracy and Meetings",
      type: "idea" as const,
      icon: "⏳",
      tags: ["productivity", "work", "management"],
      source: "C. Northcote Parkinson",
      body: `Work expands so as to fill the time available for its completion. Cap tasks at strict 45-minute sprint boxes.`
    }
  ];

  // Generate 72 cards with variety
  const intervals = [1, 3, 7, 16, 35, 90];
  const types: ("fleeting" | "idea" | "book_note" | "quote" | "article" | "insight" | "concept")[] = [
    "fleeting", "idea", "book_note", "quote", "article", "insight", "concept"
  ];

  for (let i = 0; i < 72; i++) {
    const cardId = `b1000000-0000-0000-0000-${String(i + 1).padStart(12, "0")}`;
    const baseTopic = rawTopics[i % rawTopics.length];
    const type = types[i % types.length];
    const createdDate = dates[Math.floor((i / 72) * dates.length)];
    const interval = intervals[i % intervals.length];
    const reviewCount = (i % 6) * 2;

    // Distribute next_review_date:
    // some overdue (< today), some today (2026-11-30), some future
    let nextReview: string;
    if (i % 5 === 0) {
      nextReview = "2026-11-24"; // Overdue!
    } else if (i % 5 === 1) {
      nextReview = "2026-11-30"; // Due TODAY!
    } else {
      nextReview = format(addDays(parseISO("2026-11-30"), (i % 14) + 1), "yyyy-MM-dd"); // Future!
    }

    cards.push({
      id: cardId,
      title: `${baseTopic.title} ${i >= 10 ? `(Part ${Math.floor(i / 10) + 1})` : ""}`.trim(),
      type,
      body: baseTopic.body,
      source: baseTopic.source,
      tags: baseTopic.tags,
      icon: baseTopic.icon,
      next_review_date: nextReview,
      review_interval_days: interval,
      review_count: reviewCount,
      created_at: `${createdDate}T10:00:00Z`,
      updated_at: `${createdDate}T14:30:00Z`
    });
  }

  // 42 Brain Links (Hubs + Spokes, no self links, no duplicate pairs)
  const links: BrainLinkRow[] = [];
  const linkSet = new Set<string>();

  function addLink(from: string, to: string) {
    if (from === to) return;
    const key = `${from}->${to}`;
    const rev = `${to}->${from}`;
    if (!linkSet.has(key) && !linkSet.has(rev)) {
      linkSet.add(key);
      links.push({ from_card_id: from, to_card_id: to });
    }
  }

  // Hub 1: Card 1 (Antifragility) links to 8 cards
  for (let i = 2; i <= 9; i++) {
    addLink(cards[0].id, cards[i].id);
  }

  // Hub 2: Card 2 (Local-First) links to 6 cards
  for (let i = 10; i <= 15; i++) {
    addLink(cards[1].id, cards[i].id);
  }

  // Hub 3: Card 6 (Zero-Knowledge) links to 5 cards
  for (let i = 16; i <= 20; i++) {
    addLink(cards[5].id, cards[i].id);
  }

  // Inter-card cross links
  for (let i = 21; i < 50; i += 2) {
    addLink(cards[i].id, cards[i + 1].id);
  }

  // Cards 65-71 remain unlinked orphans!

  return {
    cards,
    links
  };
}
