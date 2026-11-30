import { RNG } from "../rng";
import { format, addDays, parseISO } from "date-fns";

export interface PeopleRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  dob: string | null;
  category: string;
  job_title: string | null;
  notes: string | null;
  tags: string[];
  avatar_color: string;
}

export interface FamilyMemberRow {
  id: string;
  name: string;
  dob: string | null;
  is_deceased: boolean;
  dod: string | null;
  gender: string;
  generation: number;
  relation_type: string | null;
  father_id: string | null;
  mother_id: string | null;
  spouse_id: string | null;
  person_id: string | null;
}

export function generatePeopleData(rng: RNG) {
  const people: PeopleRow[] = [];
  const familyMembers: FamilyMemberRow[] = [];

  // 1. PEOPLE DIRECTORY (~46 people)
  const categories = ["Personal", "SquareShift", "Client", "Family", "Service"];
  const avatarColors = ["indigo", "purple", "rose", "emerald", "amber", "cyan", "blue"];

  const names = [
    { name: "Rangasamy K.", cat: "Family", role: "Retired Officer", bday: "1965-12-03" }, // Birthday in 3 days!
    { name: "Alamelu R.", cat: "Family", role: "Homemaker", bday: "1968-07-14" },
    { name: "Deepa R.", cat: "Family", role: "Software Engineer", bday: "1997-11-30" }, // Birthday TODAY!
    { name: "Karthik Sundaram", cat: "Family", role: "Product Manager", bday: "1993-04-18" },
    { name: "Suresh Periyappa", cat: "Family", role: "Civil Contractor", bday: "1962-09-25" },
    { name: "Arun Kumar", cat: "Personal", role: "Senior Frontend Lead", bday: "1994-11-28" }, // Birthday 2 days ago!
    { name: "Vigneshwaran P.", cat: "Personal", role: "UI Designer", bday: "1993-01-20" },
    { name: "Pradeep S.", cat: "Personal", role: "DevOps Engineer", bday: "1992-08-11" },
    { name: "Naveen Raj", cat: "Personal", role: "Architect", bday: "1995-12-05" }, // Birthday in 5 days!
    { name: "Dr. K. Senthil", cat: "Service", role: "Consultant Physician", bday: "1975-03-12" },
    { name: "Lakshmi Amma", cat: "Service", role: "Domestic Cook", bday: null }, // Missing dob
    { name: "Murugan Vet", cat: "Service", role: "Chief Veterinarian", bday: "1980-06-22" },
    { name: "Sathish Slavia Service", cat: "Service", role: "Skoda Service Advisor", bday: null },
    { name: "Sundar Pichai", cat: "Client", role: "Client Executive", bday: "1978-10-10" },
    { name: "Meera Krishnan", cat: "SquareShift", role: "VP of Engineering", bday: "1988-02-14" },
    { name: "Anand Mahindra", cat: "SquareShift", role: "Staff Platform Engineer", bday: "1991-05-30" },
    { name: "Gautam Adani", cat: "SquareShift", role: "Head of Infrastructure", bday: "1989-11-15" },
    { name: "Pooja Venkatesh", cat: "SquareShift", role: "Senior QA Architect", bday: "1996-03-08" },
    { name: "Rajesh Kannan", cat: "SquareShift", role: "Backend Engineer", bday: "1995-09-02" },
    { name: "Swetha Ram", cat: "Personal", role: "Content Strategist", bday: "1994-04-12" },
    { name: "Balaji V.", cat: "Personal", role: "Gym Partner / Lifter", bday: "1993-08-30" }
  ];

  // Populate first 21 people
  for (let i = 0; i < names.length; i++) {
    const item = names[i];
    const pid = `p1000000-0000-0000-0000-${String(i + 1).padStart(12, "0")}`;
    people.push({
      id: pid,
      name: item.name,
      phone: i === 10 ? null : `+91 9840${String(rng.randInt(100000, 999999))}`,
      email: i === 10 ? null : `${item.name.toLowerCase().replace(/[^a-z0-9]/g, "")}@example.com`,
      dob: item.bday,
      category: item.cat,
      job_title: item.role,
      notes: `${item.cat} contact in Chennai/Tamil Nadu`,
      tags: [item.cat.toLowerCase(), item.role ? item.role.toLowerCase().split(" ")[0] : "contact"],
      avatar_color: avatarColors[i % avatarColors.length]
    });
  }

  // Populate remaining people to hit ~46
  for (let i = 22; i <= 46; i++) {
    const pid = `p1000000-0000-0000-0000-${String(i).padStart(12, "0")}`;
    const cat = categories[i % categories.length];
    people.push({
      id: pid,
      name: `Contact Person ${i}`,
      phone: i % 4 === 0 ? null : `+91 9841${String(rng.randInt(100000, 999999))}`,
      email: i % 3 === 0 ? null : `person${i}@example.com`,
      dob: `199${i % 10}-0${(i % 9) + 1}-${String((i % 27) + 1).padStart(2, "0")}`,
      category: cat,
      job_title: `Professional ${i}`,
      notes: `Active directory entry for ${cat} communication`,
      tags: [cat.toLowerCase()],
      avatar_color: avatarColors[i % avatarColors.length]
    });
  }

  // 2. TAMIL FAMILY TREE (~35 members across 5 generations: -2 to 2)
  // Generation -2: Great-Grandparents (Deceased)
  const g2_pat_father: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000001",
    name: "Kandasamy Thatha (Kollu Thatha)",
    dob: "1910-04-12",
    is_deceased: true,
    dod: "1988-06-15",
    gender: "male",
    generation: -2,
    relation_type: "paternal_great_grandfather",
    father_id: null,
    mother_id: null,
    spouse_id: "f1000000-0000-0000-0000-000000000002",
    person_id: null
  };
  const g2_pat_mother: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000002",
    name: "Meenakshi Paatti (Kollu Paatti)",
    dob: "1915-08-20",
    is_deceased: true,
    dod: "1994-11-02",
    gender: "female",
    generation: -2,
    relation_type: "paternal_great_grandmother",
    father_id: null,
    mother_id: null,
    spouse_id: "f1000000-0000-0000-0000-000000000001",
    person_id: null
  };
  familyMembers.push(g2_pat_father, g2_pat_mother);

  // Generation -1: Grandparents
  // Paternal Grandfather & Grandmother
  const g1_pat_thatha: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000003",
    name: "Muthusamy (Thatha)",
    dob: "1938-03-10",
    is_deceased: true,
    dod: "2015-08-14",
    gender: "male",
    generation: -1,
    relation_type: "paternal_grandfather",
    father_id: g2_pat_father.id,
    mother_id: g2_pat_mother.id,
    spouse_id: "f1000000-0000-0000-0000-000000000004",
    person_id: null
  };
  const g1_pat_paatti: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000004",
    name: "Chellammal (Paatti)",
    dob: "1942-06-18",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: -1,
    relation_type: "paternal_grandmother",
    father_id: null,
    mother_id: null,
    spouse_id: g1_pat_thatha.id,
    person_id: null
  };
  // Maternal Grandfather & Grandmother
  const g1_mat_thatha: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000005",
    name: "Subramanian (Thaatha)",
    dob: "1940-01-25",
    is_deceased: true,
    dod: "2018-02-10",
    gender: "male",
    generation: -1,
    relation_type: "maternal_grandfather",
    father_id: null,
    mother_id: null,
    spouse_id: "f1000000-0000-0000-0000-000000000006",
    person_id: null
  };
  const g1_mat_paatti: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000006",
    name: "Kamalam (Ammachi)",
    dob: "1945-09-12",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: -1,
    relation_type: "maternal_grandmother",
    father_id: null,
    mother_id: null,
    spouse_id: g1_mat_thatha.id,
    person_id: null
  };
  familyMembers.push(g1_pat_thatha, g1_pat_paatti, g1_mat_thatha, g1_mat_paatti);

  // Generation 0: Parents, Uncles, Aunts
  // Father (linked to people[0] Rangasamy)
  const g0_father: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000007",
    name: "Rangasamy (Appa)",
    dob: "1965-10-08",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 0,
    relation_type: "father",
    father_id: g1_pat_thatha.id,
    mother_id: g1_pat_paatti.id,
    spouse_id: "f1000000-0000-0000-0000-000000000008",
    person_id: people[0].id
  };
  // Mother (linked to people[1] Alamelu)
  const g0_mother: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000008",
    name: "Alamelu (Amma)",
    dob: "1968-07-14",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: 0,
    relation_type: "mother",
    father_id: g1_mat_thatha.id,
    mother_id: g1_mat_paatti.id,
    spouse_id: g0_father.id,
    person_id: people[1].id
  };
  // Father's Elder Brother (Periyappa)
  const g0_periyappa: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000009",
    name: "Suresh (Periyappa)",
    dob: "1962-09-25",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 0,
    relation_type: "paternal_uncle_elder",
    father_id: g1_pat_thatha.id,
    mother_id: g1_pat_paatti.id,
    spouse_id: "f1000000-0000-0000-0000-000000000010",
    person_id: people[4].id
  };
  const g0_periyamma: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000010",
    name: "Vaidehi (Periyamma)",
    dob: "1966-04-15",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: 0,
    relation_type: "paternal_aunt_elder",
    father_id: null,
    mother_id: null,
    spouse_id: g0_periyappa.id,
    person_id: null
  };
  // Father's Younger Brother (Chithappa)
  const g0_chithappa: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000011",
    name: "Sundaram (Chithappa)",
    dob: "1970-12-05",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 0,
    relation_type: "paternal_uncle_younger",
    father_id: g1_pat_thatha.id,
    mother_id: g1_pat_paatti.id,
    spouse_id: "f1000000-0000-0000-0000-000000000012",
    person_id: null
  };
  const g0_chithi: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000012",
    name: "Bhuvaneswari (Chithi)",
    dob: "1974-05-18",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: 0,
    relation_type: "paternal_aunt_younger",
    father_id: null,
    mother_id: null,
    spouse_id: g0_chithappa.id,
    person_id: null
  };
  // Mother's Brother (Maama)
  const g0_maama: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000013",
    name: "Kannan (Maama)",
    dob: "1971-08-30",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 0,
    relation_type: "maternal_uncle",
    father_id: g1_mat_thatha.id,
    mother_id: g1_mat_paatti.id,
    spouse_id: "f1000000-0000-0000-0000-000000000014",
    person_id: null
  };
  // Childless couple edge case! (Kannan Maama & Geetha Maami have no children)
  const g0_maami: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000014",
    name: "Geetha (Maami)",
    dob: "1975-02-14",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: 0,
    relation_type: "maternal_aunt",
    father_id: null,
    mother_id: null,
    spouse_id: g0_maama.id,
    person_id: null
  };
  familyMembers.push(g0_father, g0_mother, g0_periyappa, g0_periyamma, g0_chithappa, g0_chithi, g0_maama, g0_maami);

  // Generation 1: Self, Sister, Cousins
  // Self (Ashok, 32 years old, born 1994)
  const g1_self: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000015",
    name: "Ashok Kumar (Self)",
    dob: "1994-05-15",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 1,
    relation_type: "self",
    father_id: g0_father.id,
    mother_id: g0_mother.id,
    spouse_id: null, // Single!
    person_id: null
  };
  // Sister Deepa (linked to people[2])
  const g1_sister: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000016",
    name: "Deepa (Thangachi)",
    dob: "1997-11-30",
    is_deceased: false,
    dod: null,
    gender: "female",
    generation: 1,
    relation_type: "sister",
    father_id: g0_father.id,
    mother_id: g0_mother.id,
    spouse_id: "f1000000-0000-0000-0000-000000000017",
    person_id: people[2].id
  };
  // Sister's Husband (Machan / Brother-in-law)
  const g1_machan: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000017",
    name: "Venkatesh (Machan)",
    dob: "1995-03-22",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 1,
    relation_type: "brother_in_law",
    father_id: null,
    mother_id: null,
    spouse_id: g1_sister.id,
    person_id: null
  };
  // Paternal Cousins (children of Periyappa Suresh)
  const g1_cousin1: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000018",
    name: "Karthik (Periyappa Son)",
    dob: "1993-04-18",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 1,
    relation_type: "paternal_cousin_elder",
    father_id: g0_periyappa.id,
    mother_id: g0_periyamma.id,
    spouse_id: null,
    person_id: people[3].id
  };
  // Paternal Cousin with SAME NAME edge case ("Karthik" son of Chithappa Sundaram)
  const g1_cousin2: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000019",
    name: "Karthik (Chithappa Son)",
    dob: "2001-09-10",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 1,
    relation_type: "paternal_cousin_younger",
    father_id: g0_chithappa.id,
    mother_id: g0_chithi.id,
    spouse_id: null,
    person_id: null
  };
  familyMembers.push(g1_self, g1_sister, g1_machan, g1_cousin1, g1_cousin2);

  // Generation 2: Nephews / Nieces (children of Sister Deepa & Venkatesh)
  const g2_nephew: FamilyMemberRow = {
    id: "f1000000-0000-0000-0000-000000000020",
    name: "Aarav (Marumagan / Nephew)",
    dob: "2024-06-15",
    is_deceased: false,
    dod: null,
    gender: "male",
    generation: 2,
    relation_type: "nephew",
    father_id: g1_machan.id,
    mother_id: g1_sister.id,
    spouse_id: null,
    person_id: null
  };
  familyMembers.push(g2_nephew);

  // Additional extended family members across generations to hit ~35 members
  for (let i = 21; i <= 35; i++) {
    const isMale = i % 2 === 0;
    familyMembers.push({
      id: `f1000000-0000-0000-0000-${String(i).padStart(12, "0")}`,
      name: isMale ? `Extended Relative Male ${i}` : `Extended Relative Female ${i}`,
      dob: `198${i % 10}-0${(i % 9) + 1}-15`,
      is_deceased: i % 7 === 0,
      dod: i % 7 === 0 ? "2022-04-10" : null,
      gender: isMale ? "male" : "female",
      generation: i > 30 ? 2 : 1,
      relation_type: isMale ? "cousin" : "cousin",
      father_id: null, // missing parents edge case!
      mother_id: null,
      spouse_id: null,
      person_id: null
    });
  }

  return {
    people,
    familyMembers
  };
}
