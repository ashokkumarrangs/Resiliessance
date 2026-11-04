export interface Person {
  id: string;
  created_at?: string;
  name: string;
  phone?: string;
  email?: string;
  dob?: string; // YYYY-MM-DD
  category: string; // e.g. "SquareShift", "Personal", "Vendors", etc.
  job_title?: string; // e.g. "Software Engineer"
  notes?: string;
  tags: string[]; // e.g. ["football", "college", "badminton"]
  avatar_color?: string;
}

export type RelationType =
  | "self"
  | "father"
  | "mother"
  | "spouse"
  | "brother"
  | "sister"
  | "son"
  | "daughter"
  | "paternal_grandfather"
  | "paternal_grandmother"
  | "maternal_grandfather"
  | "maternal_grandmother"
  | "uncle"
  | "aunt"
  | "cousin"
  | "other";

export interface FamilyMember {
  id: string;
  created_at?: string;
  name: string;
  dob?: string; // YYYY-MM-DD
  is_deceased?: boolean;
  dod?: string; // YYYY-MM-DD
  gender?: "male" | "female" | "other";
  generation: number; // 0 = Self/Siblings/Spouse, -1 = Parents, -2 = Grandparents, -3 = Great-Grandparents, 1 = Children, 2 = Grandchildren
  relation_type?: RelationType;
  father_id?: string | null;
  mother_id?: string | null;
  spouse_id?: string | null;
  sibling_ids?: string[];
  person_id?: string | null; // optional link to a person in the directory
}

export type RelationshipCategory =
  | "paternal"
  | "maternal"
  | "sibling"
  | "in_law"
  | "lineal"
  | "descendant"
  | "general";

export type RelationshipSide =
  | "father_side"
  | "mother_side"
  | "siblings"
  | "in_laws"
  | "grandparents_descendants"
  | "general";

export interface RelationshipMasterRecord {
  id: string;
  code: string;
  relationship_term: string;
  tamil_script?: string;
  english_meaning: string;
  category: RelationshipCategory;
  side: RelationshipSide;
  relative_gender: "male" | "female" | "any";
  speaker_gender?: "male" | "female" | "any";
  generation_offset: number;
  relative_age_order?: "elder" | "younger" | "any";
  is_active: boolean;
  notes?: string;
  created_at?: string;
}
