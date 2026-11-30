import { RNG } from "../rng";
import { getAllDates } from "../dates";

export interface SkillItemRow {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  status: "focus" | "queued" | "archived";
  focus_month: string | null;
  queue_order: number | null;
  target_sessions_per_month: number;
}

export interface SkillLogRow {
  id: string;
  skill_id: string;
  date: string;
  duration_minutes: number;
  notes: string | null;
  mood: "great" | "good" | "okay" | "hard";
  time: string | null;
}

export function generateSkillsData(rng: RNG) {
  const dates = getAllDates();

  const skillItems: SkillItemRow[] = [
    {
      id: "a8000000-0000-0000-0000-000000000001",
      name: "Rust Systems Programming",
      icon: "🦀",
      color: "#f97316",
      description: "Low-level memory safety, concurrency, and async networking in Rust",
      status: "focus",
      focus_month: "2026-11-01",
      queue_order: null,
      target_sessions_per_month: 20
    },
    {
      id: "a8000000-0000-0000-0000-000000000002",
      name: "Classical Acoustic Guitar",
      icon: "🎸",
      color: "#eab308",
      description: "Fingerstyle techniques, chord inversions, and Carnatic acoustic fusion",
      status: "focus",
      focus_month: "2026-10-01",
      queue_order: null,
      target_sessions_per_month: 16
    },
    {
      id: "a8000000-0000-0000-0000-000000000003",
      name: "Tamil Calligraphy & Script",
      icon: "✍️",
      color: "#8b5cf6",
      description: "Traditional Tamil letterforms, palm leaf manuscript ink penmanship",
      status: "queued",
      focus_month: null,
      queue_order: 1,
      target_sessions_per_month: 12
    },
    {
      id: "a8000000-0000-0000-0000-000000000004",
      name: "Brazilian Jiu-Jitsu",
      icon: "🥋",
      color: "#ef4444",
      description: "Ground grappling, guard passing, and submission defense",
      status: "queued",
      focus_month: null,
      queue_order: 2,
      target_sessions_per_month: 12
    },
    {
      id: "a8000000-0000-0000-0000-000000000005",
      name: "German Language B1",
      icon: "🇩🇪",
      color: "#6b7280",
      description: "European CEFR grammar and conversational proficiency",
      status: "archived", // Archived!
      focus_month: "2026-06-01",
      queue_order: null,
      target_sessions_per_month: 15
    },
    {
      id: "a8000000-0000-0000-0000-000000000006",
      name: "Sourdough Bread Baking", // NEVER PRACTICED EDGE CASE!
      icon: "🍞",
      color: "#d97706",
      description: "Artisan fermentation and high-hydration dough baking",
      status: "queued",
      focus_month: null,
      queue_order: 3,
      target_sessions_per_month: 8
    }
  ];

  const skillLogs: SkillLogRow[] = [];
  const moods: ("great" | "good" | "okay" | "hard")[] = ["great", "good", "okay", "hard"];
  let logCounter = 1;

  for (const dateStr of dates) {
    // Rust (Focus Skill: practiced ~4 times a week)
    if (rng.boolean(0.55)) {
      const mood = rng.pick(moods);
      skillLogs.push({
        id: `ad000000-0000-0000-0000-${String(logCounter++).padStart(12, "0")}`,
        skill_id: skillItems[0].id,
        date: dateStr,
        duration_minutes: rng.randInt(45, 90),
        notes: `Built Tokio actor pipeline milestone. Mood: ${mood}`,
        mood,
        time: "07:30"
      });
    }

    // Guitar (Practiced ~3 times a week)
    if (rng.boolean(0.4)) {
      const mood = rng.pick(moods);
      skillLogs.push({
        id: `ad000000-0000-0000-0000-${String(logCounter++).padStart(12, "0")}`,
        skill_id: skillItems[1].id,
        date: dateStr,
        duration_minutes: rng.randInt(30, 60),
        notes: `Practiced fingerstyle arpeggios and metronome drills.`,
        mood,
        time: "20:00"
      });
    }

    // German (Archived skill: only logged in June & July)
    if (dateStr <= "2026-07-31" && rng.boolean(0.35)) {
      const mood = rng.pick(moods);
      skillLogs.push({
        id: `ad000000-0000-0000-0000-${String(logCounter++).padStart(12, "0")}`,
        skill_id: skillItems[4].id,
        date: dateStr,
        duration_minutes: rng.randInt(25, 45),
        notes: `Grammar review: Akkusativ and Dativ prepositions.`,
        mood,
        time: "18:45"
      });
    }

    // Tamil Calligraphy (Queued skill: bursty practice on occasional weekends)
    if (rng.boolean(0.08)) {
      const mood = rng.pick(moods);
      skillLogs.push({
        id: `ad000000-0000-0000-0000-${String(logCounter++).padStart(12, "0")}`,
        skill_id: skillItems[2].id,
        date: dateStr,
        duration_minutes: rng.randInt(20, 40),
        notes: `Ink calligraphy practice on handmade rice paper.`,
        mood,
        time: "16:00"
      });
    }
  }

  return {
    skillItems,
    skillLogs
  };
}
