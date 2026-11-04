"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PageWrapper } from "@/components/PageWrapper";
import { PEOPLE_TABS } from "@/lib/navigation";
import { peopleService, heritageService } from "@/lib/services/people";
import { Person, FamilyMember } from "@/lib/types/people";
import {
  Cake,
  Calendar,
  Gift,
  Clock,
  Search,
  Sparkles,
  Phone,
  MessageCircle,
  Users,
  ChevronRight
} from "lucide-react";
import { differenceInDays, differenceInYears, parseISO, isValid } from "date-fns";

interface BirthdayEntry {
  id: string;
  name: string;
  dob: string;
  source: "contact" | "heritage";
  phone?: string;
  category?: string;
  job_title?: string;
  tags?: string[];
  daysUntil: number;
  turningAge: number;
  formattedDate: string;
  isToday: boolean;
  isThisMonth: boolean;
}

export default function BirthdaysPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRange, setFilterRange] = useState<"all" | "30d" | "60d" | "thisYear">("all");

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [pData, fData] = await Promise.all([
          peopleService.getPeople(),
          heritageService.getFamilyMembers()
        ]);
        setPeople(pData);
        setFamily(fData);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Compute unified birthday entries sorted by upcoming date
  const birthdayEntries = useMemo(() => {
    const list: BirthdayEntry[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const processItem = (
      id: string,
      name: string,
      dobStr: string | undefined,
      source: "contact" | "heritage",
      extra?: { phone?: string; category?: string; job_title?: string; tags?: string[] }
    ) => {
      if (!dobStr) return;
      const dob = parseISO(dobStr);
      if (!isValid(dob)) return;

      const thisYearBirthday = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
      let nextBirthday = thisYearBirthday;

      if (thisYearBirthday < today) {
        nextBirthday = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
      }

      const daysUntil = differenceInDays(nextBirthday, today);
      const turningAge = differenceInYears(nextBirthday, dob);
      const isToday = daysUntil === 0;
      const isThisMonth = nextBirthday.getMonth() === today.getMonth();

      const formattedDate = nextBirthday.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric"
      });

      list.push({
        id,
        name,
        dob: dobStr,
        source,
        daysUntil,
        turningAge,
        formattedDate,
        isToday,
        isThisMonth,
        phone: extra?.phone,
        category: extra?.category,
        job_title: extra?.job_title,
        tags: extra?.tags
      });
    };

    // Contacts with DOB
    people.forEach((p) => {
      processItem(p.id, p.name, p.dob, "contact", {
        phone: p.phone,
        category: p.category,
        job_title: p.job_title,
        tags: p.tags
      });
    });

    // Heritage members with DOB (deduplicate if person_id linked)
    family.forEach((f) => {
      if (!f.person_id) {
        processItem(`fam-${f.id}`, f.name, f.dob, "heritage");
      }
    });

    // Sort ascending by daysUntil
    return list.sort((a, b) => a.daysUntil - b.daysUntil);
  }, [people, family]);

  // Filtered by range and search
  const filteredEntries = useMemo(() => {
    return birthdayEntries.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          item.name.toLowerCase().includes(q) ||
          (item.category || "").toLowerCase().includes(q) ||
          (item.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!matches) return false;
      }

      if (filterRange === "30d" && item.daysUntil > 30) return false;
      if (filterRange === "60d" && item.daysUntil > 60) return false;

      return true;
    });
  }, [birthdayEntries, searchQuery, filterRange]);

  const upcomingNext = birthdayEntries[0];

  return (
    <PageWrapper title="Upcoming Birthdays" sectionTabs={PEOPLE_TABS}>
      <div className="space-y-4 px-4 py-3 max-w-4xl mx-auto">
        {/* Next Birthday Spotlight Card */}
        {upcomingNext && (
          <div className="bg-gradient-to-r from-rose-500/10 via-primary/10 to-amber-500/10 border border-rose-500/30 rounded-3xl p-5 shadow-xs flex items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-rose-500 flex items-center gap-1">
                <Sparkles size={12} /> Next Up
              </span>
              <h3 className="text-lg font-black text-foreground">{upcomingNext.name}</h3>
              <p className="text-xs text-muted-foreground">
                Turning <strong className="text-foreground">{upcomingNext.turningAge}</strong> on{" "}
                <span className="font-semibold text-foreground">{upcomingNext.formattedDate}</span>
              </p>
            </div>

            <div className="text-right shrink-0">
              <div
                className={`text-sm font-black px-3 py-1.5 rounded-2xl border shadow-xs inline-block ${
                  upcomingNext.isToday
                    ? "bg-rose-500 text-white animate-pulse border-rose-400"
                    : "bg-card text-rose-600 dark:text-rose-400 border-rose-500/30"
                }`}
              >
                {upcomingNext.isToday ? "🎂 TODAY!" : `in ${upcomingNext.daysUntil} days`}
              </div>
            </div>
          </div>
        )}

        {/* Search & Filter Toolbar */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search birthdays by name or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-card border border-border/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 shadow-xs"
            />
          </div>

          <div className="flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar">
            {(
              [
                { id: "all", label: "All Year" },
                { id: "30d", label: "Next 30 Days" },
                { id: "60d", label: "Next 60 Days" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setFilterRange(opt.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  filterRange === opt.id
                    ? "bg-foreground text-background font-bold shadow-xs"
                    : "bg-muted/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Birthdays List */}
        {isLoading ? (
          <div className="py-16 text-center text-xs font-medium text-muted-foreground animate-pulse">
            Loading upcoming dates...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="bg-card border border-border/40 rounded-3xl p-8 text-center space-y-2">
            <Cake size={24} className="mx-auto text-muted-foreground" />
            <h4 className="text-sm font-black text-foreground">No birthdays found</h4>
            <p className="text-xs text-muted-foreground">
              Add dates of birth to your contact directory or family tree to track celebrations here.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredEntries.map((item) => {
              const phoneClean = (item.phone || "").replace(/[^0-9+]/g, "");

              return (
                <div
                  key={item.id}
                  className="bg-card border border-border/50 hover:border-border transition rounded-2xl p-3.5 shadow-xs flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-xs shrink-0 ${
                        item.isToday
                          ? "bg-rose-500 text-white animate-pulse"
                          : item.daysUntil <= 14
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <Cake size={16} />
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-foreground">{item.name}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-muted text-muted-foreground">
                          {item.source === "heritage" ? "Family" : item.category || "Contact"}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                        <span>{item.formattedDate}</span>
                        <span>•</span>
                        <span>Turning {item.turningAge}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.phone && (
                      <div className="hidden sm:flex items-center gap-1">
                        <a
                          href={`https://wa.me/${phoneClean.replace("+", "")}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
                          title="Wish on WhatsApp"
                        >
                          <MessageCircle size={13} />
                        </a>
                      </div>
                    )}

                    <div
                      className={`text-xs font-bold px-2.5 py-1 rounded-xl ${
                        item.isToday
                          ? "bg-rose-500 text-white font-black"
                          : item.daysUntil <= 7
                          ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                          : "text-muted-foreground"
                      }`}
                    >
                      {item.isToday ? "🎂 Today!" : `in ${item.daysUntil}d`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
