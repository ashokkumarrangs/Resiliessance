import { supabase } from "@/lib/supabase";
import { Person, FamilyMember } from "@/lib/types/people";
import { fetchQuery, mutateQuery } from "./base";

const LOCAL_STORAGE_PEOPLE_KEY = "people";
const LOCAL_STORAGE_HERITAGE_KEY = "heritage_members";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id?: string | null): boolean {
  if (!id || typeof id !== "string") return false;
  return UUID_REGEX.test(id.trim());
}

export function ensureValidUuid(id?: string | null): string {
  if (id && isValidUuid(id)) return id.trim();
  return crypto.randomUUID();
}

// Initial sample data with RFC4122 compliant UUIDs
const DEFAULT_PEOPLE: Person[] = [
  {
    id: "00000000-0000-0000-0000-000000000001",
    name: "Alex Morgan",
    phone: "+1 555-0192",
    dob: "1994-07-02",
    category: "SquareShift",
    job_title: "Product Designer",
    notes: "Plays winger in weekend football league. Loves UI animations.",
    tags: ["football", "design", "colleague"],
    avatar_color: "emerald"
  },
  {
    id: "00000000-0000-0000-0000-000000000002",
    name: "Sarah Chen",
    phone: "+1 555-0143",
    dob: "1991-11-18",
    category: "SquareShift",
    job_title: "Tech Lead",
    notes: "Coordinates Tuesday 5-a-side football games. Vegetarian.",
    tags: ["football", "tech", "colleague"],
    avatar_color: "blue"
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    name: "David Miller",
    phone: "+1 555-0812",
    dob: "1988-03-24",
    category: "Personal",
    job_title: "Architect",
    notes: "College roommate, keen photographer and avid runner.",
    tags: ["college", "running", "friend"],
    avatar_color: "amber"
  }
];

const DEFAULT_FAMILY: FamilyMember[] = [
  {
    id: "10000000-0000-0000-0000-000000000001",
    name: "Me",
    dob: "1993-05-15",
    generation: 0,
    relation_type: "self",
    gender: "male",
    father_id: "10000000-0000-0000-0000-000000000002",
    mother_id: "10000000-0000-0000-0000-000000000003",
    spouse_id: null
  },
  {
    id: "10000000-0000-0000-0000-000000000002",
    name: "Father",
    dob: "1965-08-20",
    generation: -1,
    relation_type: "father",
    gender: "male",
    father_id: "10000000-0000-0000-0000-000000000004",
    mother_id: "10000000-0000-0000-0000-000000000005",
    spouse_id: "10000000-0000-0000-0000-000000000003"
  },
  {
    id: "10000000-0000-0000-0000-000000000003",
    name: "Mother",
    dob: "1968-12-10",
    generation: -1,
    relation_type: "mother",
    gender: "female",
    father_id: "10000000-0000-0000-0000-000000000006",
    mother_id: "10000000-0000-0000-0000-000000000007",
    spouse_id: "10000000-0000-0000-0000-000000000002"
  },
  {
    id: "10000000-0000-0000-0000-000000000004",
    name: "Paternal Grandfather",
    dob: "1938-04-12",
    generation: -2,
    relation_type: "paternal_grandfather",
    gender: "male"
  },
  {
    id: "10000000-0000-0000-0000-000000000005",
    name: "Paternal Grandmother",
    dob: "1942-09-05",
    generation: -2,
    relation_type: "paternal_grandmother",
    gender: "female"
  },
  {
    id: "10000000-0000-0000-0000-000000000006",
    name: "Maternal Grandfather",
    dob: "1940-01-19",
    generation: -2,
    relation_type: "maternal_grandfather",
    gender: "male"
  },
  {
    id: "10000000-0000-0000-0000-000000000007",
    name: "Maternal Grandmother",
    dob: "1944-06-30",
    generation: -2,
    relation_type: "maternal_grandmother",
    gender: "female"
  }
];

function getStoredLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const item = localStorage.getItem(`resiliessance_${key}`);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    if (!Array.isArray(parsed)) return parsed;

    // Migrate any legacy non-UUID items to valid UUIDs
    let hasLegacy = false;
    const legacyMap: Record<string, string> = {
      "sample-1": "00000000-0000-0000-0000-000000000001",
      "sample-2": "00000000-0000-0000-0000-000000000002",
      "sample-3": "00000000-0000-0000-0000-000000000003",
      "fam-self": "10000000-0000-0000-0000-000000000001",
      "fam-father": "10000000-0000-0000-0000-000000000002",
      "fam-mother": "10000000-0000-0000-0000-000000000003",
      "fam-pat-gf": "10000000-0000-0000-0000-000000000004",
      "fam-pat-gm": "10000000-0000-0000-0000-000000000005",
      "fam-mat-gf": "10000000-0000-0000-0000-000000000006",
      "fam-mat-gm": "10000000-0000-0000-0000-000000000007"
    };

    const sanitized = parsed.map((entry: any) => {
      let updated = { ...entry };
      if (entry.id && !isValidUuid(entry.id)) {
        hasLegacy = true;
        updated.id = legacyMap[entry.id] || crypto.randomUUID();
      }
      if (entry.father_id && !isValidUuid(entry.father_id)) {
        hasLegacy = true;
        updated.father_id = legacyMap[entry.father_id] || null;
      }
      if (entry.mother_id && !isValidUuid(entry.mother_id)) {
        hasLegacy = true;
        updated.mother_id = legacyMap[entry.mother_id] || null;
      }
      if (entry.spouse_id && !isValidUuid(entry.spouse_id)) {
        hasLegacy = true;
        updated.spouse_id = legacyMap[entry.spouse_id] || null;
      }
      return updated;
    });

    if (hasLegacy) {
      try {
        localStorage.setItem(`resiliessance_${key}`, JSON.stringify(sanitized));
      } catch {}
    }

    return sanitized as unknown as T;
  } catch {
    return fallback;
  }
}

function setStoredLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`resiliessance_${key}`, JSON.stringify(value));
  } catch (err) {
    console.error("Local storage sync error:", err);
  }
}

export const peopleService = {
  async getPeople(): Promise<Person[]> {
    return fetchQuery<Person[]>(
      async () => {
        const { data, error } = await supabase
          .from("people")
          .select("*")
          .order("name", { ascending: true });
        return { data, error };
      },
      LOCAL_STORAGE_PEOPLE_KEY,
      getStoredLocal(LOCAL_STORAGE_PEOPLE_KEY, DEFAULT_PEOPLE)
    );
  },

  async savePerson(person: Partial<Person>): Promise<boolean> {
    const existingList = getStoredLocal<Person[]>(LOCAL_STORAGE_PEOPLE_KEY, DEFAULT_PEOPLE);
    const id = ensureValidUuid(person.id);
    const cleanDob = person.dob && typeof person.dob === "string" && person.dob.trim() !== "" ? person.dob.trim() : null;

    const personRecord: Person = {
      id,
      created_at: person.created_at || new Date().toISOString(),
      name: (person.name || "").trim() || "Unnamed",
      phone: (person.phone || "").trim(),
      email: (person.email || "").trim(),
      dob: cleanDob || undefined,
      category: (person.category || "").trim() || "Personal",
      job_title: (person.job_title || "").trim(),
      notes: (person.notes || "").trim(),
      tags: person.tags || [],
      avatar_color: person.avatar_color || "indigo",
      ...person
    };

    let updatedList: Person[];
    if (existingList.some((p) => p.id === id)) {
      updatedList = existingList.map((p) => (p.id === id ? personRecord : p));
    } else {
      updatedList = [personRecord, ...existingList];
    }

    const dbPayload = {
      id: personRecord.id,
      name: personRecord.name,
      phone: personRecord.phone || null,
      email: personRecord.email || null,
      dob: cleanDob,
      category: personRecord.category,
      job_title: personRecord.job_title || null,
      notes: personRecord.notes || null,
      tags: personRecord.tags || [],
      avatar_color: personRecord.avatar_color
    };

    return mutateQuery(
      async () => {
        return await supabase.from("people").upsert([dbPayload]);
      },
      LOCAL_STORAGE_PEOPLE_KEY,
      updatedList
    );
  },

  async deletePerson(id: string): Promise<boolean> {
    const existingList = getStoredLocal<Person[]>(LOCAL_STORAGE_PEOPLE_KEY, DEFAULT_PEOPLE);
    const updatedList = existingList.filter((p) => p.id !== id);

    return mutateQuery(
      async () => {
        return await supabase.from("people").delete().eq("id", id);
      },
      LOCAL_STORAGE_PEOPLE_KEY,
      updatedList
    );
  }
};

export const heritageService = {
  async getFamilyMembers(): Promise<FamilyMember[]> {
    return fetchQuery<FamilyMember[]>(
      async () => {
        const { data, error } = await supabase
          .from("family_members")
          .select("*")
          .order("generation", { ascending: true });
        return { data, error };
      },
      LOCAL_STORAGE_HERITAGE_KEY,
      getStoredLocal(LOCAL_STORAGE_HERITAGE_KEY, DEFAULT_FAMILY)
    );
  },

  async saveFamilyMember(member: Partial<FamilyMember>): Promise<boolean> {
    return this.saveMultipleMembers([member]);
  },

  async saveMultipleMembers(membersToSave: Partial<FamilyMember>[]): Promise<boolean> {
    const existingList = getStoredLocal<FamilyMember[]>(LOCAL_STORAGE_HERITAGE_KEY, DEFAULT_FAMILY);
    let updatedList = [...existingList];
    const dbPayloads: any[] = [];
    const touchedIds = new Set<string>();

    for (const mem of membersToSave) {
      const id = ensureValidUuid(mem.id);
      mem.id = id;
      touchedIds.add(id);

      const existingMember = updatedList.find((m) => m.id === id);

      const nameVal = (mem.name !== undefined ? mem.name : existingMember?.name || "Family Member").trim() || "Family Member";

      const cleanDob = mem.dob !== undefined
        ? (mem.dob && typeof mem.dob === "string" && mem.dob.trim() !== "" ? mem.dob.trim() : null)
        : (existingMember?.dob && typeof existingMember.dob === "string" && existingMember.dob.trim() !== "" ? existingMember.dob.trim() : null);

      const rawFather = mem.father_id !== undefined ? mem.father_id : existingMember?.father_id;
      const cleanFatherId = isValidUuid(rawFather) ? rawFather!.trim() : null;

      const rawMother = mem.mother_id !== undefined ? mem.mother_id : existingMember?.mother_id;
      const cleanMotherId = isValidUuid(rawMother) ? rawMother!.trim() : null;

      const rawSpouse = mem.spouse_id !== undefined ? mem.spouse_id : existingMember?.spouse_id;
      const cleanSpouseId = isValidUuid(rawSpouse) ? rawSpouse!.trim() : null;

      const rawPerson = mem.person_id !== undefined ? mem.person_id : existingMember?.person_id;
      const cleanPersonId = isValidUuid(rawPerson) ? rawPerson!.trim() : null;

      // 1. If previous spouse was changed or removed, unlink the old spouse
      const oldSpouseId = existingMember?.spouse_id;
      if (oldSpouseId && oldSpouseId !== cleanSpouseId) {
        const oldSpouse = updatedList.find((m) => m.id === oldSpouseId);
        if (oldSpouse && oldSpouse.spouse_id === id) {
          oldSpouse.spouse_id = null;
          if (!touchedIds.has(oldSpouseId)) {
            touchedIds.add(oldSpouseId);
            dbPayloads.push({
              id: oldSpouse.id,
              name: oldSpouse.name,
              dob: oldSpouse.dob || null,
              generation: oldSpouse.generation ?? 0,
              gender: oldSpouse.gender || "other",
              relation_type: oldSpouse.relation_type || null,
              father_id: oldSpouse.father_id || null,
              mother_id: oldSpouse.mother_id || null,
              spouse_id: null,
              person_id: oldSpouse.person_id || null
            });
          }
        }
      }

      // 2. If a new spouse is assigned, ensure reverse link and clear any conflicting third-party marriage
      if (cleanSpouseId) {
        const newSpouse = updatedList.find((m) => m.id === cleanSpouseId);
        if (newSpouse) {
          const prevSpouseOfNew = newSpouse.spouse_id;
          if (prevSpouseOfNew && prevSpouseOfNew !== id) {
            const prevThirdParty = updatedList.find((m) => m.id === prevSpouseOfNew);
            if (prevThirdParty) {
              prevThirdParty.spouse_id = null;
              if (!touchedIds.has(prevThirdParty.id)) {
                touchedIds.add(prevThirdParty.id);
                dbPayloads.push({
                  id: prevThirdParty.id,
                  name: prevThirdParty.name,
                  dob: prevThirdParty.dob || null,
                  generation: prevThirdParty.generation ?? 0,
                  gender: prevThirdParty.gender || "other",
                  relation_type: prevThirdParty.relation_type || null,
                  father_id: prevThirdParty.father_id || null,
                  mother_id: prevThirdParty.mother_id || null,
                  spouse_id: null,
                  person_id: prevThirdParty.person_id || null
                });
              }
            }
          }

          newSpouse.spouse_id = id;
          if (!touchedIds.has(cleanSpouseId)) {
            touchedIds.add(cleanSpouseId);
            dbPayloads.push({
              id: newSpouse.id,
              name: newSpouse.name,
              dob: newSpouse.dob || null,
              generation: newSpouse.generation ?? 0,
              gender: newSpouse.gender || "other",
              relation_type: newSpouse.relation_type || null,
              father_id: newSpouse.father_id || null,
              mother_id: newSpouse.mother_id || null,
              spouse_id: id,
              person_id: newSpouse.person_id || null
            });
          }
        }
      }

      const fullMember: FamilyMember = {
        id,
        created_at: mem.created_at || existingMember?.created_at || new Date().toISOString(),
        name: nameVal,
        dob: cleanDob || undefined,
        generation: mem.generation !== undefined ? Number(mem.generation) : existingMember?.generation ?? 0,
        relation_type: mem.relation_type || existingMember?.relation_type || "other",
        gender: mem.gender || existingMember?.gender || "other",
        father_id: cleanFatherId,
        mother_id: cleanMotherId,
        spouse_id: cleanSpouseId,
        sibling_ids: mem.sibling_ids !== undefined ? mem.sibling_ids : (existingMember?.sibling_ids || []),
        person_id: cleanPersonId
      };

      if (existingMember) {
        updatedList = updatedList.map((m) => (m.id === id ? fullMember : m));
      } else {
        updatedList.push(fullMember);
      }

      // Upsert this primary member in dbPayloads
      const existingIdx = dbPayloads.findIndex((p) => p.id === id);
      const payloadItem = {
        id: fullMember.id,
        name: fullMember.name,
        dob: cleanDob,
        generation: fullMember.generation,
        gender: fullMember.gender,
        relation_type: fullMember.relation_type || null,
        father_id: cleanFatherId,
        mother_id: cleanMotherId,
        spouse_id: cleanSpouseId,
        person_id: cleanPersonId
      };

      if (existingIdx >= 0) {
        dbPayloads[existingIdx] = payloadItem;
      } else {
        dbPayloads.push(payloadItem);
      }
    }

    return mutateQuery(
      async () => {
        return await supabase.from("family_members").upsert(dbPayloads);
      },
      LOCAL_STORAGE_HERITAGE_KEY,
      updatedList
    );
  },

  async deleteFamilyMember(id: string): Promise<boolean> {
    const existingList = getStoredLocal<FamilyMember[]>(LOCAL_STORAGE_HERITAGE_KEY, DEFAULT_FAMILY);
    const updatedList = existingList
      .filter((m) => m.id !== id)
      .map((m) => ({
        ...m,
        father_id: m.father_id === id ? null : m.father_id,
        mother_id: m.mother_id === id ? null : m.mother_id,
        spouse_id: m.spouse_id === id ? null : m.spouse_id,
        sibling_ids: (m.sibling_ids || []).filter((sId) => sId !== id)
      }));

    return mutateQuery(
      async () => {
        return await supabase.from("family_members").delete().eq("id", id);
      },
      LOCAL_STORAGE_HERITAGE_KEY,
      updatedList
    );
  },

  async resetToDefault(): Promise<boolean> {
    setStoredLocal(LOCAL_STORAGE_HERITAGE_KEY, DEFAULT_FAMILY);
    return true;
  }
};
