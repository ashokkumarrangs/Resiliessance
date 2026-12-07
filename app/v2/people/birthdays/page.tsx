"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { differenceInDays, differenceInYears, isValid, parseISO } from "date-fns";
import { Cake, Search } from "lucide-react";
import { heritageService, peopleService } from "@/lib/services/people";
import {
  Avatar,
  Card,
  CardHeader,
  Input,
  KpiTile,
  Pill,
  SegmentedControl,
  v2Toast,
} from "@/components/v2/ui";
import { V2Page } from "@/components/v2/shell/PageContext";
import { PeopleRouteTabs } from "@/components/v2/rs/PeopleNav";
import { formatDate } from "@/lib/v2/format";

interface BirthdayItem {
  id: string;
  name: string;
  dob: string;
  source: "Contact" | "Heritage";
  daysUntil: number;
  turningAge: number;
  isToday: boolean;
}

export default function V2PeopleBirthdaysPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [items, setItems] = useState<BirthdayItem[]>([]);
  const [search, setSearch] = useState("");
  const [range, setRange] = useState<"all" | "30d" | "90d">("all");

  const loadBirthdays = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [people, family] = await Promise.all([
        peopleService.getPeople(),
        heritageService.getFamilyMembers(),
      ]);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const list: BirthdayItem[] = [];

      const pushEntry = (
        id: string,
        name: string,
        dobStr: string | undefined,
        source: "Contact" | "Heritage"
      ) => {
        if (!dobStr) return;
        const dob = parseISO(dobStr);
        if (!isValid(dob)) return;
        let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
        if (next < today) {
          next = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
        }
        const daysUntil = differenceInDays(next, today);
        list.push({
          id: `${source}-${id}`,
          name,
          dob: dobStr,
          source,
          daysUntil,
          turningAge: differenceInYears(next, dob),
          isToday: daysUntil === 0,
        });
      };

      people.forEach((p) => pushEntry(p.id, p.name, p.dob, "Contact"));
      family.forEach((f) => pushEntry(f.id, f.name, f.dob, "Heritage"));

      list.sort((a, b) => a.daysUntil - b.daysUntil);
      setItems(list);
    } catch {
      setError(true);
      v2Toast.error("Could not load birthdays");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBirthdays();
  }, [loadBirthdays]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      if (range === "30d" && b.daysUntil > 30) return false;
      if (range === "90d" && b.daysUntil > 90) return false;
      if (q && !b.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, range, search]);

  const spotlight = items.slice(0, 3);

  return (
    <V2Page
      title="People"
      breadcrumb="Life"
      viewState={loading ? "loading" : error ? "error" : "normal"}
      onRetry={loadBirthdays}
    >
      <div className="space-y-4">
        <PeopleRouteTabs />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiTile label="Tracked birthdays" value={items.length} />
          <KpiTile
            label="Today"
            value={items.filter((i) => i.isToday).length}
            valueTone="brand"
          />
          <KpiTile
            label="Next 30 days"
            value={items.filter((i) => i.daysUntil <= 30).length}
          />
          <KpiTile
            label="Next upcoming"
            value={items[0] ? `${items[0].daysUntil}d` : "—"}
            sub={items[0]?.name || "None"}
          />
        </div>

        {spotlight.length > 0 && (
          <Card>
            <CardHeader title="Coming up next" overline="Spotlight" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {spotlight.map((s) => (
                <div
                  key={s.id}
                  className="bg-surface-2 rounded-[var(--rs-r-lg)] p-3.5 flex items-center gap-3"
                >
                  <Avatar name={s.name} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-ink truncate">
                      {s.name}
                    </div>
                    <div className="text-[12px] text-subtle">
                      {s.isToday
                        ? `Today · Turning ${s.turningAge}`
                        : `In ${s.daysUntil}d · Turning ${s.turningAge}`}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl
            value={range}
            onChange={setRange}
            options={[
              { value: "all", label: "All year", count: items.length },
              {
                value: "30d",
                label: "30 days",
                count: items.filter((i) => i.daysUntil <= 30).length,
              },
              {
                value: "90d",
                label: "90 days",
                count: items.filter((i) => i.daysUntil <= 90).length,
              },
            ]}
          />
          <div className="w-[240px]">
            <Input
              leading={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name..."
            />
          </div>
        </div>

        <Card padding="none">
          <div className="p-4 sm:p-5 pb-0">
            <CardHeader title="Birthday calendar" overline={`${filtered.length} entries`} />
          </div>
          {filtered.length === 0 ? (
            <div className="px-4 sm:px-5 pb-5 text-[13px] text-subtle flex items-center gap-2">
              <Cake className="w-4 h-4" />
              No matching birthdays found.
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {filtered.map((b) => (
                <div
                  key={b.id}
                  className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-[13px]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={b.name} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-ink">{b.name}</span>
                        <Pill variant="neutral">{b.source}</Pill>
                      </div>
                      <div className="text-[12px] text-subtle">
                        {formatDate(b.dob)} · Turning {b.turningAge}
                      </div>
                    </div>
                  </div>
                  <Pill variant={b.isToday ? "ok" : b.daysUntil <= 14 ? "warn" : "neutral"}>
                    {b.isToday ? "Today!" : `${b.daysUntil}d`}
                  </Pill>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </V2Page>
  );
}
