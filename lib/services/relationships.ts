import { supabase } from "@/lib/supabase";
import { RelationshipMasterRecord } from "@/lib/types/people";
import { fetchQuery, mutateQuery } from "./base";

const LOCAL_STORAGE_KEY = "tamil_relationship_master";

function getStoredLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const item = localStorage.getItem(`resiliessance_${key}`);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    return parsed as T;
  } catch {
    return fallback;
  }
}

export const INITIAL_RELATIONSHIP_MASTER: RelationshipMasterRecord[] = [
  // ─── Father's side ────────────────────────────────────────────────────────
  {
    id: "f1000000-0000-0000-0000-000000000001",
    code: "FAT_ELDER_BRO",
    relationship_term: "Periyappa",
    tamil_script: "பெரியப்பா",
    english_meaning: "Father's elder brother",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "elder",
    is_active: true,
    notes: "Father's brother older than father"
  },
  {
    id: "f1000000-0000-0000-0000-000000000002",
    code: "FAT_ELDER_BRO_WIFE",
    relationship_term: "Periyamma",
    tamil_script: "பெரியம்மா",
    english_meaning: "Father's elder brother's wife",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "elder",
    is_active: true,
    notes: "Wife of father's elder brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000003",
    code: "FAT_YOUNGER_BRO",
    relationship_term: "Chithappa",
    tamil_script: "சித்தப்பா",
    english_meaning: "Father's younger brother",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "younger",
    is_active: true,
    notes: "Father's brother younger than father"
  },
  {
    id: "f1000000-0000-0000-0000-000000000004",
    code: "FAT_YOUNGER_BRO_WIFE",
    relationship_term: "Chithi",
    tamil_script: "சித்தி",
    english_meaning: "Father's younger brother's wife",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "younger",
    is_active: true,
    notes: "Wife of father's younger brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000005",
    code: "FAT_SIS",
    relationship_term: "Athai",
    tamil_script: "அத்தை",
    english_meaning: "Father's sister",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Sister of father (elder or younger)"
  },
  {
    id: "f1000000-0000-0000-0000-000000000006",
    code: "FAT_SIS_HUSBAND",
    relationship_term: "Mama",
    tamil_script: "மாமா",
    english_meaning: "Father's sister's husband",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Husband of father's sister (Athai's husband)"
  },
  {
    id: "f1000000-0000-0000-0000-000000000007",
    code: "FAT_ELDER_BRO_SON",
    relationship_term: "Cousin Brother",
    tamil_script: "அண்ணன் / தம்பி (பெரியப்பா மகன்)",
    english_meaning: "Father's elder brother's son",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel male cousin via father's elder brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000008",
    code: "FAT_ELDER_BRO_DAUGHTER",
    relationship_term: "Cousin Sister",
    tamil_script: "அக்கா / தங்கை (பெரியப்பா மகள்)",
    english_meaning: "Father's elder brother's daughter",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel female cousin via father's elder brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000009",
    code: "FAT_YOUNGER_BRO_SON",
    relationship_term: "Cousin Brother",
    tamil_script: "அண்ணன் / தம்பி (சித்தப்பா மகன்)",
    english_meaning: "Father's younger brother's son",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel male cousin via father's younger brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000010",
    code: "FAT_YOUNGER_BRO_DAUGHTER",
    relationship_term: "Cousin Sister",
    tamil_script: "அக்கா / தங்கை (சித்தப்பா மகள்)",
    english_meaning: "Father's younger brother's daughter",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel female cousin via father's younger brother"
  },
  {
    id: "f1000000-0000-0000-0000-000000000011",
    code: "FAT_SIS_SON",
    relationship_term: "Athai Magan",
    tamil_script: "அத்தை மகன்",
    english_meaning: "Father's sister's son",
    category: "paternal",
    side: "father_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Cross cousin (male) on father's side"
  },
  {
    id: "f1000000-0000-0000-0000-000000000012",
    code: "FAT_SIS_DAUGHTER",
    relationship_term: "Athai Magal",
    tamil_script: "அத்தை மகள்",
    english_meaning: "Father's sister's daughter",
    category: "paternal",
    side: "father_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Cross cousin (female) on father's side"
  },

  // ─── Mother's side ────────────────────────────────────────────────────────
  {
    id: "m1000000-0000-0000-0000-000000000013",
    code: "MOT_BRO",
    relationship_term: "Mama",
    tamil_script: "மாமா",
    english_meaning: "Mother's brother",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Maternal uncle (brother of mother)"
  },
  {
    id: "m1000000-0000-0000-0000-000000000014",
    code: "MOT_BRO_WIFE",
    relationship_term: "Mami",
    tamil_script: "மாமி",
    english_meaning: "Mother's brother's wife",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Maternal aunt (wife of mother's brother)"
  },
  {
    id: "m1000000-0000-0000-0000-000000000015",
    code: "MOT_ELDER_SIS",
    relationship_term: "Periyamma",
    tamil_script: "பெரியம்மா",
    english_meaning: "Mother's elder sister",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "elder",
    is_active: true,
    notes: "Mother's sister older than mother"
  },
  {
    id: "m1000000-0000-0000-0000-000000000016",
    code: "MOT_YOUNGER_SIS",
    relationship_term: "Chithi",
    tamil_script: "சித்தி",
    english_meaning: "Mother's younger sister",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "younger",
    is_active: true,
    notes: "Mother's sister younger than mother"
  },
  {
    id: "m1000000-0000-0000-0000-000000000017",
    code: "MOT_ELDER_SIS_HUSBAND",
    relationship_term: "Periyappa",
    tamil_script: "பெரியப்பா",
    english_meaning: "Mother's elder sister's husband",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "elder",
    is_active: true,
    notes: "Husband of mother's elder sister"
  },
  {
    id: "m1000000-0000-0000-0000-000000000018",
    code: "MOT_YOUNGER_SIS_HUSBAND",
    relationship_term: "Chitappa",
    tamil_script: "சித்தப்பா",
    english_meaning: "Mother's younger sister's husband",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "younger",
    is_active: true,
    notes: "Husband of mother's younger sister (using Chitappa transliteration)"
  },
  {
    id: "m1000000-0000-0000-0000-000000000019",
    code: "MOT_BRO_SON",
    relationship_term: "Mama Magan",
    tamil_script: "மாமா மகன்",
    english_meaning: "Mother's brother's son",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Cross cousin (male) on mother's side"
  },
  {
    id: "m1000000-0000-0000-0000-000000000020",
    code: "MOT_BRO_DAUGHTER",
    relationship_term: "Mama Magal",
    tamil_script: "மாமா மகள்",
    english_meaning: "Mother's brother's daughter",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Cross cousin (female) on mother's side"
  },
  {
    id: "m1000000-0000-0000-0000-000000000021",
    code: "MOT_ELDER_SIS_SON",
    relationship_term: "Cousin Brother",
    tamil_script: "அண்ணன் / தம்பி (பெரியம்மா மகன்)",
    english_meaning: "Mother's elder sister's son",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel male cousin via mother's elder sister"
  },
  {
    id: "m1000000-0000-0000-0000-000000000022",
    code: "MOT_ELDER_SIS_DAUGHTER",
    relationship_term: "Cousin Sister",
    tamil_script: "அக்கா / தங்கை (பெரியம்மா மகள்)",
    english_meaning: "Mother's elder sister's daughter",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel female cousin via mother's elder sister"
  },
  {
    id: "m1000000-0000-0000-0000-000000000023",
    code: "MOT_YOUNGER_SIS_SON",
    relationship_term: "Cousin Brother",
    tamil_script: "அண்ணன் / தம்பி (சித்தி மகன்)",
    english_meaning: "Mother's younger sister's son",
    category: "maternal",
    side: "mother_side",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel male cousin via mother's younger sister"
  },
  {
    id: "m1000000-0000-0000-0000-000000000024",
    code: "MOT_YOUNGER_SIS_DAUGHTER",
    relationship_term: "Cousin Sister",
    tamil_script: "அக்கா / தங்கை (சித்தி மகள்)",
    english_meaning: "Mother's younger sister's daughter",
    category: "maternal",
    side: "mother_side",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Parallel female cousin via mother's younger sister"
  },

  // ─── Siblings and their families ───────────────────────────────────────────
  {
    id: "s1000000-0000-0000-0000-000000000025",
    code: "SIB_ELDER_BRO",
    relationship_term: "Annan",
    tamil_script: "அண்ணன்",
    english_meaning: "Elder brother",
    category: "sibling",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "elder",
    is_active: true,
    notes: "Older brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000026",
    code: "SIB_YOUNGER_BRO",
    relationship_term: "Thambi",
    tamil_script: "தம்பி",
    english_meaning: "Younger brother",
    category: "sibling",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "younger",
    is_active: true,
    notes: "Younger brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000027",
    code: "SIB_ELDER_SIS",
    relationship_term: "Akka",
    tamil_script: "அக்கா",
    english_meaning: "Elder sister",
    category: "sibling",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "elder",
    is_active: true,
    notes: "Older sister"
  },
  {
    id: "s1000000-0000-0000-0000-000000000028",
    code: "SIB_YOUNGER_SIS",
    relationship_term: "Thangai",
    tamil_script: "தங்கை",
    english_meaning: "Younger sister",
    category: "sibling",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "younger",
    is_active: true,
    notes: "Younger sister"
  },
  {
    id: "s1000000-0000-0000-0000-000000000029",
    code: "ELDER_BRO_WIFE",
    relationship_term: "Anni",
    tamil_script: "அண்ணி",
    english_meaning: "Elder brother's wife",
    category: "in_law",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "elder",
    is_active: true,
    notes: "Wife of elder brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000030",
    code: "SIS_HUSBAND_MACHAN",
    relationship_term: "Machan",
    tamil_script: "மச்சான்",
    english_meaning: "Sister's husband",
    category: "in_law",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Mandatory Rule 1: Use Machan ONLY for Sister's Husband"
  },
  {
    id: "s1000000-0000-0000-0000-000000000031",
    code: "YOUNGER_BRO_WIFE",
    relationship_term: "Thambi Manaivi",
    tamil_script: "தம்பி மனைவி",
    english_meaning: "Younger brother's wife",
    category: "in_law",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 0,
    relative_age_order: "younger",
    is_active: true,
    notes: "Wife of younger brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000032",
    code: "ELDER_BRO_SON",
    relationship_term: "Annan Magan",
    tamil_script: "அண்ணன் மகன்",
    english_meaning: "Elder brother's son",
    category: "sibling",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Son of elder brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000033",
    code: "ELDER_BRO_DAUGHTER",
    relationship_term: "Annan Magal",
    tamil_script: "அண்ணன் மகள்",
    english_meaning: "Elder brother's daughter",
    category: "sibling",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Daughter of elder brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000034",
    code: "YOUNGER_BRO_SON",
    relationship_term: "Thambi Magan",
    tamil_script: "தம்பி மகன்",
    english_meaning: "Younger brother's son",
    category: "sibling",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Son of younger brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000035",
    code: "YOUNGER_BRO_DAUGHTER",
    relationship_term: "Thambi Magal",
    tamil_script: "தம்பி மகள்",
    english_meaning: "Younger brother's daughter",
    category: "sibling",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Daughter of younger brother"
  },
  {
    id: "s1000000-0000-0000-0000-000000000036",
    code: "ELDER_SIS_SON",
    relationship_term: "Akka Magan",
    tamil_script: "அக்கா மகன்",
    english_meaning: "Elder sister's son",
    category: "sibling",
    side: "siblings",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Son of elder sister"
  },
  {
    id: "s1000000-0000-0000-0000-000000000037",
    code: "ELDER_SIS_DAUGHTER",
    relationship_term: "Akka Magal",
    tamil_script: "அக்கா மகள்",
    english_meaning: "Elder sister's daughter",
    category: "sibling",
    side: "siblings",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Daughter of elder sister"
  },

  // ─── Marriage and in-laws ──────────────────────────────────────────────────
  {
    id: "i1000000-0000-0000-0000-000000000038",
    code: "DAUGHTER_HUSBAND_MAAPILLAI",
    relationship_term: "Maapillai",
    tamil_script: "மாப்பிள்ளை (மகள் கணவர்)",
    english_meaning: "Daughter's husband",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Mandatory Rule 2: Use Maapillai for Daughter's Husband"
  },
  {
    id: "i1000000-0000-0000-0000-000000000039",
    code: "HUSBAND_BRO_MAAPILLAI",
    relationship_term: "Maapillai",
    tamil_script: "மாப்பிள்ளை (கணவரின் சகோதரர்)",
    english_meaning: "Husband's brother",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "female",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Mandatory Rule 3: Use Maapillai for Husband's Brother"
  },
  {
    id: "i1000000-0000-0000-0000-000000000040",
    code: "SON_IN_LAW_MARUMAGAN",
    relationship_term: "Marumagan",
    tamil_script: "மருமகன்",
    english_meaning: "Son-in-law",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Son-in-law / nephew by marriage"
  },
  {
    id: "i1000000-0000-0000-0000-000000000041",
    code: "DAUGHTER_IN_LAW_MARUMAGAL",
    relationship_term: "Marumagal",
    tamil_script: "மருமகள்",
    english_meaning: "Daughter-in-law",
    category: "in_law",
    side: "in_laws",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Daughter-in-law / niece by marriage"
  },
  {
    id: "i1000000-0000-0000-0000-000000000042",
    code: "FATHER_IN_LAW_MAMANAR",
    relationship_term: "Mamanar",
    tamil_script: "மாமனார்",
    english_meaning: "Father-in-law",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Spouse's father"
  },
  {
    id: "i1000000-0000-0000-0000-000000000043",
    code: "MOTHER_IN_LAW_MAMIYAR",
    relationship_term: "Mamiyar",
    tamil_script: "மாமியார்",
    english_meaning: "Mother-in-law",
    category: "in_law",
    side: "in_laws",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Spouse's mother"
  },
  {
    id: "i1000000-0000-0000-0000-000000000044",
    code: "HUSBAND_SIS_NAATHANAAR",
    relationship_term: "Naathanaar",
    tamil_script: "நாத்தனார்",
    english_meaning: "Husband's sister, from a woman's perspective",
    category: "in_law",
    side: "in_laws",
    relative_gender: "female",
    speaker_gender: "female",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Sister of husband, used specifically from a woman's perspective"
  },
  {
    id: "i1000000-0000-0000-0000-000000000045",
    code: "HUSBAND_YOUNGER_BRO",
    relationship_term: "Kozhundhan",
    tamil_script: "கொழுந்தன்",
    english_meaning: "Husband's younger brother",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "female",
    generation_offset: 0,
    relative_age_order: "younger",
    is_active: true,
    notes: "Younger brother of husband"
  },
  {
    id: "i1000000-0000-0000-0000-000000000046",
    code: "WIFE_YOUNGER_SIS",
    relationship_term: "Kozhundhiyaal",
    tamil_script: "கொழுந்தியாள்",
    english_meaning: "Wife's younger sister",
    category: "in_law",
    side: "in_laws",
    relative_gender: "female",
    speaker_gender: "male",
    generation_offset: 0,
    relative_age_order: "younger",
    is_active: true,
    notes: "Younger sister of wife"
  },
  {
    id: "i1000000-0000-0000-0000-000000000047",
    code: "CO_BROTHER_SAGALAI",
    relationship_term: "Sagalai",
    tamil_script: "சகலை",
    english_meaning: "Co-brother-in-law, such as the husband of one's wife's sister",
    category: "in_law",
    side: "in_laws",
    relative_gender: "male",
    speaker_gender: "male",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Husband of wife's sister"
  },

  // ─── Grandparents and descendants ──────────────────────────────────────────
  {
    id: "g1000000-0000-0000-0000-000000000048",
    code: "GRANDFATHER_THATHA",
    relationship_term: "Thatha",
    tamil_script: "தாத்தா",
    english_meaning: "Grandfather",
    category: "lineal",
    side: "grandparents_descendants",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -2,
    relative_age_order: "any",
    is_active: true,
    notes: "Grandfather (maternal or paternal)"
  },
  {
    id: "g1000000-0000-0000-0000-000000000049",
    code: "GRANDMOTHER_PAATI",
    relationship_term: "Paati",
    tamil_script: "பாட்டி",
    english_meaning: "Grandmother",
    category: "lineal",
    side: "grandparents_descendants",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -2,
    relative_age_order: "any",
    is_active: true,
    notes: "Grandmother (maternal or paternal)"
  },
  {
    id: "g1000000-0000-0000-0000-000000000050",
    code: "GRANDSON_PERAN",
    relationship_term: "Peran",
    tamil_script: "பேரன்",
    english_meaning: "Grandson",
    category: "descendant",
    side: "grandparents_descendants",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 2,
    relative_age_order: "any",
    is_active: true,
    notes: "Son's son or daughter's son"
  },
  {
    id: "g1000000-0000-0000-0000-000000000051",
    code: "GRANDDAUGHTER_PETHI",
    relationship_term: "Pethi",
    tamil_script: "பேத்தி",
    english_meaning: "Granddaughter",
    category: "descendant",
    side: "grandparents_descendants",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 2,
    relative_age_order: "any",
    is_active: true,
    notes: "Son's daughter or daughter's daughter"
  },
  {
    id: "g1000000-0000-0000-0000-000000000052",
    code: "GREAT_GRANDFATHER",
    relationship_term: "Kollu Thatha",
    tamil_script: "கொள்ளு தாத்தா",
    english_meaning: "Great-grandfather",
    category: "lineal",
    side: "grandparents_descendants",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -3,
    relative_age_order: "any",
    is_active: true,
    notes: "Father or mother of grandparent"
  },
  {
    id: "g1000000-0000-0000-0000-000000000053",
    code: "GREAT_GRANDMOTHER",
    relationship_term: "Kollu Paati",
    tamil_script: "கொள்ளு பாட்டி",
    english_meaning: "Great-grandmother",
    category: "lineal",
    side: "grandparents_descendants",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -3,
    relative_age_order: "any",
    is_active: true,
    notes: "Mother of grandparent"
  },
  {
    id: "g1000000-0000-0000-0000-000000000054",
    code: "GRANDSON_WIFE",
    relationship_term: "Peran Manaivi",
    tamil_script: "பேரன் மனைவி",
    english_meaning: "Grandson's wife",
    category: "descendant",
    side: "grandparents_descendants",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 2,
    relative_age_order: "any",
    is_active: true,
    notes: "Wife of grandson"
  },
  {
    id: "g1000000-0000-0000-0000-000000000055",
    code: "GRANDDAUGHTER_HUSBAND",
    relationship_term: "Pethi Kanavar",
    tamil_script: "பேத்தி கணவர்",
    english_meaning: "Granddaughter's husband",
    category: "descendant",
    side: "grandparents_descendants",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 2,
    relative_age_order: "any",
    is_active: true,
    notes: "Husband of granddaughter"
  },

  // ─── General family ────────────────────────────────────────────────────────
  {
    id: "gen10000-0000-0000-0000-000000000056",
    code: "FATHER_APPA",
    relationship_term: "Appa",
    tamil_script: "அப்பா",
    english_meaning: "Father",
    category: "lineal",
    side: "general",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Male parent"
  },
  {
    id: "gen10000-0000-0000-0000-000000000057",
    code: "MOTHER_AMMA",
    relationship_term: "Amma",
    tamil_script: "அம்மா",
    english_meaning: "Mother",
    category: "lineal",
    side: "general",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: -1,
    relative_age_order: "any",
    is_active: true,
    notes: "Female parent"
  },
  {
    id: "gen10000-0000-0000-0000-000000000058",
    code: "SON_MAGAN",
    relationship_term: "Magan",
    tamil_script: "மகன்",
    english_meaning: "Son",
    category: "lineal",
    side: "general",
    relative_gender: "male",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Male child"
  },
  {
    id: "gen10000-0000-0000-0000-000000000059",
    code: "DAUGHTER_MAGAL",
    relationship_term: "Magal",
    tamil_script: "மகள்",
    english_meaning: "Daughter",
    category: "lineal",
    side: "general",
    relative_gender: "female",
    speaker_gender: "any",
    generation_offset: 1,
    relative_age_order: "any",
    is_active: true,
    notes: "Female child"
  },
  {
    id: "gen10000-0000-0000-0000-000000000060",
    code: "HUSBAND_KANAVAR",
    relationship_term: "Kanavar",
    tamil_script: "கணவர்",
    english_meaning: "Husband",
    category: "general",
    side: "general",
    relative_gender: "male",
    speaker_gender: "female",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Male spouse"
  },
  {
    id: "gen10000-0000-0000-0000-000000000061",
    code: "WIFE_MANAIVI",
    relationship_term: "Manaivi",
    tamil_script: "மனைவி",
    english_meaning: "Wife",
    category: "general",
    side: "general",
    relative_gender: "female",
    speaker_gender: "male",
    generation_offset: 0,
    relative_age_order: "any",
    is_active: true,
    notes: "Female spouse"
  }
];

export interface ValidationIssue {
  type: "error" | "warning" | "info";
  recordId: string;
  field: string;
  message: string;
}

export const relationshipService = {
  /**
   * Fetch all relationship records from Supabase (or localStorage fallback).
   */
  async getRelationships(): Promise<RelationshipMasterRecord[]> {
    return fetchQuery<RelationshipMasterRecord[]>(
      async () => {
        const { data, error } = await supabase
          .from("tamil_relationship_master")
          .select("*")
          .order("generation_offset", { ascending: true });
        return { data, error };
      },
      LOCAL_STORAGE_KEY,
      getStoredLocal(LOCAL_STORAGE_KEY, INITIAL_RELATIONSHIP_MASTER)
    );
  },

  /**
   * Save (insert or update) a relationship master record.
   */
  async saveRelationship(record: RelationshipMasterRecord): Promise<boolean> {
    const existingList = getStoredLocal<RelationshipMasterRecord[]>(
      LOCAL_STORAGE_KEY,
      INITIAL_RELATIONSHIP_MASTER
    );
    const index = existingList.findIndex((r) => r.id === record.id);
    let updatedList: RelationshipMasterRecord[];
    if (index >= 0) {
      updatedList = [...existingList];
      updatedList[index] = record;
    } else {
      updatedList = [record, ...existingList];
    }

    return mutateQuery(
      async () => {
        return await supabase.from("tamil_relationship_master").upsert([record]);
      },
      LOCAL_STORAGE_KEY,
      updatedList
    );
  },

  /**
   * Delete a relationship record by ID.
   */
  async deleteRelationship(id: string): Promise<boolean> {
    const existingList = getStoredLocal<RelationshipMasterRecord[]>(
      LOCAL_STORAGE_KEY,
      INITIAL_RELATIONSHIP_MASTER
    );
    const updatedList = existingList.filter((r) => r.id !== id);

    return mutateQuery(
      async () => {
        return await supabase.from("tamil_relationship_master").delete().eq("id", id);
      },
      LOCAL_STORAGE_KEY,
      updatedList
    );
  },

  /**
   * Toggle the active status of a record.
   */
  async toggleActive(id: string): Promise<boolean> {
    const list = await this.getRelationships();
    const record = list.find((r) => r.id === id);
    if (!record) return false;

    const updated = { ...record, is_active: !record.is_active };
    return this.saveRelationship(updated);
  },

  /**
   * Reset master records back to the default pristine 61-item master.
   */
  async resetToDefault(): Promise<RelationshipMasterRecord[]> {
    const updatedList = INITIAL_RELATIONSHIP_MASTER;

    await mutateQuery(
      async () => {
        return await supabase.from("tamil_relationship_master").upsert(INITIAL_RELATIONSHIP_MASTER);
      },
      LOCAL_STORAGE_KEY,
      updatedList
    );

    return updatedList;
  },

  /**
   * Run validation on the relationship master records to flag duplicates,
   * missing definitions, or ambiguities.
   */
  validateRecords(records: RelationshipMasterRecord[]): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const termMap = new Map<string, string[]>(); // term -> list of meanings
    const codeMap = new Map<string, string>(); // code -> id

    for (const r of records) {
      // Check required fields
      if (!r.relationship_term?.trim()) {
        issues.push({
          type: "error",
          recordId: r.id,
          field: "relationship_term",
          message: "Relationship term cannot be empty."
        });
      }
      if (!r.english_meaning?.trim()) {
        issues.push({
          type: "error",
          recordId: r.id,
          field: "english_meaning",
          message: `Record '${r.relationship_term}' has missing English meaning.`
        });
      }
      if (!r.code?.trim()) {
        issues.push({
          type: "error",
          recordId: r.id,
          field: "code",
          message: `Record '${r.relationship_term}' has missing unique code.`
        });
      } else {
        // Check duplicate code
        if (codeMap.has(r.code) && codeMap.get(r.code) !== r.id) {
          issues.push({
            type: "error",
            recordId: r.id,
            field: "code",
            message: `Duplicate code detected: '${r.code}'.`
          });
        } else {
          codeMap.set(r.code, r.id);
        }
      }

      // Check duplicate term + meaning collision
      const normTerm = r.relationship_term.trim().toLowerCase();
      const normMeaning = r.english_meaning.trim().toLowerCase();
      const existingMeanings = termMap.get(normTerm) || [];

      if (existingMeanings.includes(normMeaning)) {
        issues.push({
          type: "warning",
          recordId: r.id,
          field: "relationship_term",
          message: `Duplicate record: '${r.relationship_term}' with identical meaning '${r.english_meaning}'.`
        });
      } else {
        existingMeanings.push(normMeaning);
        termMap.set(normTerm, existingMeanings);
      }
    }

    return issues;
  },

  /**
   * Find terms that have multiple distinct meanings (e.g. Maapillai, Mama, Periyappa).
   */
  getMultiMeaningTerms(records: RelationshipMasterRecord[]): Map<string, RelationshipMasterRecord[]> {
    const map = new Map<string, RelationshipMasterRecord[]>();
    for (const r of records) {
      const term = r.relationship_term.trim();
      const list = map.get(term) || [];
      list.push(r);
      map.set(term, list);
    }

    const multi = new Map<string, RelationshipMasterRecord[]>();
    for (const [term, list] of map.entries()) {
      if (list.length > 1) {
        multi.set(term, list);
      }
    }
    return multi;
  }
};
