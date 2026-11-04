import type { FamilyMember } from "@/lib/types/people";

export type RelationshipCategory =
  | "self"
  | "immediate"
  | "grandparent"
  | "grandchild"
  | "maternal"
  | "paternal"
  | "sibling_family"
  | "in_law"
  | "extended"
  | "unknown";

export interface ResolvedRelationship {
  term: string;
  englishLabel: string;
  tamilScript?: string;
  category: RelationshipCategory;
  side?: "father_side" | "mother_side" | "in_law" | "direct";
  badgeColor: string;
  generationOffset: number;
}

/**
 * Helper to determine if personA is older/elder than personB.
 */
function isOlder(a: FamilyMember, b: FamilyMember): boolean {
  if (a.dob && b.dob) {
    return a.dob < b.dob;
  }
  if (a.generation !== undefined && b.generation !== undefined && a.generation !== b.generation) {
    return a.generation < b.generation;
  }
  return (a.name || "").localeCompare(b.name || "") < 0;
}

/**
 * Helper to check if two members are siblings.
 */
function areSiblings(a: FamilyMember, b: FamilyMember): boolean {
  if (a.id === b.id) return false;
  const sharesFather = !!(a.father_id && b.father_id && a.father_id === b.father_id);
  const sharesMother = !!(a.mother_id && b.mother_id && a.mother_id === b.mother_id);
  const explicitA = !!(a.sibling_ids && a.sibling_ids.includes(b.id));
  const explicitB = !!(b.sibling_ids && b.sibling_ids.includes(a.id));
  return sharesFather || sharesMother || explicitA || explicitB;
}

/**
 * Helper to check if two members are spouses.
 */
function areSpouses(a: FamilyMember, b: FamilyMember): boolean {
  if (a.id === b.id) return false;
  return a.spouse_id === b.id || b.spouse_id === a.id;
}

/**
 * Core engine to calculate the dynamic relationship between selected person and target person.
 */
export function calculateRelationship(
  selected: FamilyMember,
  target: FamilyMember,
  allMembers: FamilyMember[]
): ResolvedRelationship {
  // 1. Self
  if (selected.id === target.id) {
    return {
      term: "Selected",
      englishLabel: "Selected",
      category: "self",
      side: "direct",
      badgeColor: "bg-amber-500 text-black border-amber-500",
      generationOffset: 0
    };
  }

  const memberMap = new Map<string, FamilyMember>(allMembers.map((m) => [m.id, m]));

  const getFather = (m: FamilyMember): FamilyMember | null =>
    m.father_id ? memberMap.get(m.father_id) || null : null;
  const getMother = (m: FamilyMember): FamilyMember | null =>
    m.mother_id ? memberMap.get(m.mother_id) || null : null;
  const getSpouse = (m: FamilyMember): FamilyMember | null => {
    if (m.spouse_id && memberMap.has(m.spouse_id)) return memberMap.get(m.spouse_id)!;
    return allMembers.find((other) => other.spouse_id === m.id) || null;
  };
  const getChildren = (m: FamilyMember): FamilyMember[] =>
    allMembers.filter((other) => other.father_id === m.id || other.mother_id === m.id);
  const getSiblings = (m: FamilyMember): FamilyMember[] =>
    allMembers.filter((other) => areSiblings(m, other));

  const sFather = getFather(selected);
  const sMother = getMother(selected);
  const sSpouse = getSpouse(selected);
  const sChildren = getChildren(selected);
  const sSiblings = getSiblings(selected);

  // 2. Spouse
  if (areSpouses(selected, target)) {
    if (target.gender === "male") {
      return {
        term: "Kanavar",
        englishLabel: "Kanavar",
        tamilScript: "கணவர்",
        category: "immediate",
        side: "direct",
        badgeColor: "bg-rose-500 text-white border-rose-500",
        generationOffset: 0
      };
    }
    return {
      term: "Manaivi",
      englishLabel: "Manaivi",
      tamilScript: "மனைவி",
      category: "immediate",
      side: "direct",
      badgeColor: "bg-rose-500 text-white border-rose-500",
      generationOffset: 0
    };
  }

  // 3. Direct Parents
  if (sFather && sFather.id === target.id) {
    return {
      term: "Appa",
      englishLabel: "Appa",
      tamilScript: "அப்பா",
      category: "immediate",
      side: "direct",
      badgeColor: "bg-blue-600 text-white border-blue-600",
      generationOffset: -1
    };
  }
  if (sMother && sMother.id === target.id) {
    return {
      term: "Amma",
      englishLabel: "Amma",
      tamilScript: "அம்மா",
      category: "immediate",
      side: "direct",
      badgeColor: "bg-blue-600 text-white border-blue-600",
      generationOffset: -1
    };
  }

  // 4. Direct Children
  if (sChildren.some((c) => c.id === target.id)) {
    if (target.gender === "female") {
      return {
        term: "Magal",
        englishLabel: "Magal",
        tamilScript: "மகள்",
        category: "immediate",
        side: "direct",
        badgeColor: "bg-emerald-600 text-white border-emerald-600",
        generationOffset: 1
      };
    }
    return {
      term: "Magan",
      englishLabel: "Magan",
      tamilScript: "மகன்",
      category: "immediate",
      side: "direct",
      badgeColor: "bg-emerald-600 text-white border-emerald-600",
      generationOffset: 1
    };
  }

  // 5. Siblings (Brother / Sister)
  if (sSiblings.some((s) => s.id === target.id)) {
    const elder = isOlder(target, selected);
    if (target.gender === "female") {
      return elder
        ? {
            term: "Akka",
            englishLabel: "Akka",
            tamilScript: "அக்கா",
            category: "immediate",
            side: "direct",
            badgeColor: "bg-purple-600 text-white border-purple-600",
            generationOffset: 0
          }
        : {
            term: "Thangai",
            englishLabel: "Thangai",
            tamilScript: "தங்கை",
            category: "immediate",
            side: "direct",
            badgeColor: "bg-purple-600 text-white border-purple-600",
            generationOffset: 0
          };
    } else {
      // male or other default to brother (Annan / Thambi)
      return elder
        ? {
            term: "Annan",
            englishLabel: "Annan",
            tamilScript: "அண்ணன்",
            category: "immediate",
            side: "direct",
            badgeColor: "bg-purple-600 text-white border-purple-600",
            generationOffset: 0
          }
        : {
            term: "Thambi",
            englishLabel: "Thambi",
            tamilScript: "தம்பி",
            category: "immediate",
            side: "direct",
            badgeColor: "bg-purple-600 text-white border-purple-600",
            generationOffset: 0
          };
    }
  }

  // 6. Grandparents (Thatha / Paati)
  if (sFather) {
    if (sFather.father_id === target.id) {
      return {
        term: "Thatha",
        englishLabel: "Thatha",
        tamilScript: "தாத்தா",
        category: "grandparent",
        side: "direct",
        badgeColor: "bg-teal-600 text-white border-teal-600",
        generationOffset: -2
      };
    }
    if (sFather.mother_id === target.id) {
      return {
        term: "Paati",
        englishLabel: "Paati",
        tamilScript: "பாட்டி",
        category: "grandparent",
        side: "direct",
        badgeColor: "bg-teal-600 text-white border-teal-600",
        generationOffset: -2
      };
    }
  }

  if (sMother) {
    if (sMother.father_id === target.id) {
      return {
        term: "Thatha",
        englishLabel: "Thatha",
        tamilScript: "தாத்தா",
        category: "grandparent",
        side: "direct",
        badgeColor: "bg-teal-600 text-white border-teal-600",
        generationOffset: -2
      };
    }
    if (sMother.mother_id === target.id) {
      return {
        term: "Paati",
        englishLabel: "Paati",
        tamilScript: "பாட்டி",
        category: "grandparent",
        side: "direct",
        badgeColor: "bg-teal-600 text-white border-teal-600",
        generationOffset: -2
      };
    }
  }

  // 7. Great-Grandparents
  const grandparents = [
    sFather ? getFather(sFather) : null,
    sFather ? getMother(sFather) : null,
    sMother ? getFather(sMother) : null,
    sMother ? getMother(sMother) : null
  ].filter(Boolean) as FamilyMember[];

  for (const gp of grandparents) {
    if (gp.father_id === target.id) {
      return {
        term: "Kollu Thatha",
        englishLabel: "Kollu Thatha",
        tamilScript: "கொள்ளு தாத்தா",
        category: "grandparent",
        badgeColor: "bg-cyan-700 text-white border-cyan-700",
        generationOffset: -3
      };
    }
    if (gp.mother_id === target.id) {
      return {
        term: "Kollu Paati",
        englishLabel: "Kollu Paati",
        tamilScript: "கொள்ளு பாட்டி",
        category: "grandparent",
        badgeColor: "bg-cyan-700 text-white border-cyan-700",
        generationOffset: -3
      };
    }
  }

  // 8. Grandchildren
  for (const child of sChildren) {
    const grandchildren = getChildren(child);
    if (grandchildren.some((gc) => gc.id === target.id)) {
      if (target.gender === "female") {
        return {
          term: "Pethi",
          englishLabel: "Pethi",
          tamilScript: "பேத்தி",
          category: "grandchild",
          badgeColor: "bg-emerald-700 text-white border-emerald-700",
          generationOffset: 2
        };
      }
      return {
        term: "Peran",
        englishLabel: "Peran",
        tamilScript: "பேரன்",
        category: "grandchild",
        badgeColor: "bg-emerald-700 text-white border-emerald-700",
        generationOffset: 2
      };
    }
    for (const gc of grandchildren) {
      if (areSpouses(gc, target)) {
        if (target.gender === "female") {
          return {
            term: "Peran Manaivi",
            englishLabel: "Peran Manaivi",
            category: "grandchild",
            badgeColor: "bg-emerald-700 text-white border-emerald-700",
            generationOffset: 2
          };
        }
        return {
          term: "Pethi Kanavar",
          englishLabel: "Pethi Kanavar",
          category: "grandchild",
          badgeColor: "bg-emerald-700 text-white border-emerald-700",
          generationOffset: 2
        };
      }
    }
  }

  // 9. Mother's Siblings & Spouses (Mama, Mami, Periyamma, Chithi, Periyappa, Chithappa)
  if (sMother) {
    const mSiblings = getSiblings(sMother);

    // Target is Mother's sibling
    if (mSiblings.some((ms) => ms.id === target.id)) {
      if (target.gender === "male") {
        return {
          term: "Mama",
          englishLabel: "Mama",
          tamilScript: "மாமா",
          category: "maternal",
          badgeColor: "bg-indigo-600 text-white border-indigo-600",
          generationOffset: -1
        };
      } else {
        // female or other
        const elderThanMother = isOlder(target, sMother);
        if (elderThanMother) {
          return {
            term: "Periyamma",
            englishLabel: "Periyamma",
            tamilScript: "பெரியம்மா",
            category: "maternal",
            badgeColor: "bg-indigo-600 text-white border-indigo-600",
            generationOffset: -1
          };
        } else {
          return {
            term: "Chithi",
            englishLabel: "Chithi",
            tamilScript: "சித்தி",
            category: "maternal",
            badgeColor: "bg-indigo-600 text-white border-indigo-600",
            generationOffset: -1
          };
        }
      }
    }

    // Target is married to a Mother's sibling
    for (const ms of mSiblings) {
      if (areSpouses(ms, target)) {
        if (ms.gender === "male") {
          return {
            term: "Mami",
            englishLabel: "Mami",
            tamilScript: "மாமி",
            category: "maternal",
            badgeColor: "bg-indigo-600 text-white border-indigo-600",
            generationOffset: -1
          };
        } else {
          const elder = isOlder(ms, sMother);
          if (elder) {
            return {
              term: "Periyappa",
              englishLabel: "Periyappa",
              tamilScript: "பெரியப்பா",
              category: "maternal",
              badgeColor: "bg-indigo-600 text-white border-indigo-600",
              generationOffset: -1
            };
          } else {
            return {
              term: "Chithappa",
              englishLabel: "Chithappa",
              tamilScript: "சித்தப்பா",
              category: "maternal",
              badgeColor: "bg-indigo-600 text-white border-indigo-600",
              generationOffset: -1
            };
          }
        }
      }
    }

    // Target is child of Mother's sibling (Cousins)
    for (const ms of mSiblings) {
      const msChildren = getChildren(ms);
      if (msChildren.some((c) => c.id === target.id)) {
        if (ms.gender === "male") {
          if (target.gender === "female") {
            return {
              term: "Mama Magal",
              englishLabel: "Mama Magal",
              tamilScript: "மாமா மகள்",
              category: "maternal",
              badgeColor: "bg-sky-600 text-white border-sky-600",
              generationOffset: 0
            };
          }
          return {
            term: "Mama Magan",
            englishLabel: "Mama Magan",
            tamilScript: "மாமா மகன்",
            category: "maternal",
            badgeColor: "bg-sky-600 text-white border-sky-600",
            generationOffset: 0
          };
        } else {
          if (target.gender === "female") {
            return {
              term: "Cousin Sister",
              englishLabel: "Cousin Sister",
              category: "maternal",
              badgeColor: "bg-sky-600 text-white border-sky-600",
              generationOffset: 0
            };
          }
          return {
            term: "Cousin Brother",
            englishLabel: "Cousin Brother",
            category: "maternal",
            badgeColor: "bg-sky-600 text-white border-sky-600",
            generationOffset: 0
          };
        }
      }
    }
  }

  // 10. Father's Siblings & Spouses (Periyappa, Chithappa, Athai, Mama)
  if (sFather) {
    const fSiblings = getSiblings(sFather);

    // Target is Father's sibling
    if (fSiblings.some((fs) => fs.id === target.id)) {
      if (target.gender === "male") {
        const elderThanFather = isOlder(target, sFather);
        if (elderThanFather) {
          return {
            term: "Periyappa",
            englishLabel: "Periyappa",
            tamilScript: "பெரியப்பா",
            category: "paternal",
            badgeColor: "bg-orange-600 text-white border-orange-600",
            generationOffset: -1
          };
        } else {
          return {
            term: "Chithappa",
            englishLabel: "Chithappa",
            tamilScript: "சித்தப்பா",
            category: "paternal",
            badgeColor: "bg-orange-600 text-white border-orange-600",
            generationOffset: -1
          };
        }
      } else {
        // female or other
        return {
          term: "Athai",
          englishLabel: "Athai",
          tamilScript: "அத்தை",
          category: "paternal",
          badgeColor: "bg-orange-600 text-white border-orange-600",
          generationOffset: -1
        };
      }
    }

    // Target is married to Father's sibling
    for (const fs of fSiblings) {
      if (areSpouses(fs, target)) {
        if (fs.gender === "female") {
          return {
            term: "Mama",
            englishLabel: "Mama",
            tamilScript: "மாமா",
            category: "paternal",
            badgeColor: "bg-orange-600 text-white border-orange-600",
            generationOffset: -1
          };
        } else {
          const elder = isOlder(fs, sFather);
          if (elder) {
            return {
              term: "Periyamma",
              englishLabel: "Periyamma",
              tamilScript: "பெரியம்மா",
              category: "paternal",
              badgeColor: "bg-orange-600 text-white border-orange-600",
              generationOffset: -1
            };
          } else {
            return {
              term: "Chithi",
              englishLabel: "Chithi",
              tamilScript: "சித்தி",
              category: "paternal",
              badgeColor: "bg-orange-600 text-white border-orange-600",
              generationOffset: -1
            };
          }
        }
      }
    }

    // Target is child of Father's sibling (Cousins)
    for (const fs of fSiblings) {
      const fsChildren = getChildren(fs);
      if (fsChildren.some((c) => c.id === target.id)) {
        if (fs.gender === "female") {
          if (target.gender === "female") {
            return {
              term: "Athai Magal",
              englishLabel: "Athai Magal",
              tamilScript: "அத்தை மகள்",
              category: "paternal",
              badgeColor: "bg-amber-600 text-white border-amber-600",
              generationOffset: 0
            };
          }
          return {
            term: "Athai Magan",
            englishLabel: "Athai Magan",
            tamilScript: "அத்தை மகன்",
            category: "paternal",
            badgeColor: "bg-amber-600 text-white border-amber-600",
            generationOffset: 0
          };
        } else {
          if (target.gender === "female") {
            return {
              term: "Cousin Sister",
              englishLabel: "Cousin Sister",
              category: "paternal",
              badgeColor: "bg-amber-600 text-white border-amber-600",
              generationOffset: 0
            };
          }
          return {
            term: "Cousin Brother",
            englishLabel: "Cousin Brother",
            category: "paternal",
            badgeColor: "bg-amber-600 text-white border-amber-600",
            generationOffset: 0
          };
        }
      }
    }
  }

  // 11. Sibling's Family (Spouse and Children)
  for (const sib of sSiblings) {
    if (areSpouses(sib, target)) {
      if (sib.gender === "male") {
        const elder = isOlder(sib, selected);
        if (elder) {
          return {
            term: "Anni",
            englishLabel: "Anni",
            tamilScript: "அண்ணி",
            category: "sibling_family",
            badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
            generationOffset: 0
          };
        }
        return {
          term: "Thambi Manaivi",
          englishLabel: "Thambi Manaivi",
          category: "sibling_family",
          badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
          generationOffset: 0
        };
      } else {
        return {
          term: "Machan",
          englishLabel: "Machan",
          tamilScript: "மச்சான்",
          category: "sibling_family",
          badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
          generationOffset: 0
        };
      }
    }

    const sibChildren = getChildren(sib);
    if (sibChildren.some((c) => c.id === target.id)) {
      if (sib.gender === "male") {
        const elder = isOlder(sib, selected);
        if (elder) {
          return target.gender === "female"
            ? {
                term: "Annan Magal",
                englishLabel: "Annan Magal",
                tamilScript: "அண்ணன் மகள்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              }
            : {
                term: "Annan Magan",
                englishLabel: "Annan Magan",
                tamilScript: "அண்ணன் மகன்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              };
        } else {
          return target.gender === "female"
            ? {
                term: "Thambi Magal",
                englishLabel: "Thambi Magal",
                tamilScript: "தம்பி மகள்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              }
            : {
                term: "Thambi Magan",
                englishLabel: "Thambi Magan",
                tamilScript: "தம்பி மகன்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              };
        }
      } else {
        const elder = isOlder(sib, selected);
        if (elder) {
          return target.gender === "female"
            ? {
                term: "Akka Magal",
                englishLabel: "Akka Magal",
                tamilScript: "அக்கா மகள்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              }
            : {
                term: "Akka Magan",
                englishLabel: "Akka Magan",
                tamilScript: "அக்கா மகன்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              };
        } else {
          return target.gender === "female"
            ? {
                term: "Thangai Magal",
                englishLabel: "Thangai Magal",
                tamilScript: "தங்கை மகள்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              }
            : {
                term: "Thangai Magan",
                englishLabel: "Thangai Magan",
                tamilScript: "தங்கை மகன்",
                category: "sibling_family",
                badgeColor: "bg-fuchsia-600 text-white border-fuchsia-600",
                generationOffset: 1
              };
        }
      }
    }
  }

  // 12. In-Laws (Through Spouse or Children)
  if (sSpouse) {
    if (sSpouse.father_id === target.id) {
      return {
        term: "Mamanar",
        englishLabel: "Mamanar",
        tamilScript: "மாமனார்",
        category: "in_law",
        side: "in_law",
        badgeColor: "bg-pink-600 text-white border-pink-600",
        generationOffset: -1
      };
    }
    if (sSpouse.mother_id === target.id) {
      return {
        term: "Mamiyar",
        englishLabel: "Mamiyar",
        tamilScript: "மாமியார்",
        category: "in_law",
        side: "in_law",
        badgeColor: "bg-pink-600 text-white border-pink-600",
        generationOffset: -1
      };
    }

    const spouseSiblings = getSiblings(sSpouse);
    if (spouseSiblings.some((ss) => ss.id === target.id)) {
      if (selected.gender === "female") {
        if (target.gender === "male") {
          const youngerThanHusband = isOlder(sSpouse, target);
          return youngerThanHusband
            ? {
                term: "Kozhundhan",
                englishLabel: "Kozhundhan",
                tamilScript: "கொழுந்தன்",
                category: "in_law",
                side: "in_law",
                badgeColor: "bg-pink-600 text-white border-pink-600",
                generationOffset: 0
              }
            : {
                term: "Maapillai",
                englishLabel: "Maapillai",
                tamilScript: "மாப்பிள்ளை",
                category: "in_law",
                side: "in_law",
                badgeColor: "bg-pink-600 text-white border-pink-600",
                generationOffset: 0
              };
        } else {
          return {
            term: "Naathanaar",
            englishLabel: "Naathanaar",
            tamilScript: "நாத்தனார்",
            category: "in_law",
            side: "in_law",
            badgeColor: "bg-pink-600 text-white border-pink-600",
            generationOffset: 0
          };
        }
      } else {
        if (target.gender === "male") {
          return {
            term: "Machan",
            englishLabel: "Machan",
            tamilScript: "மச்சான்",
            category: "in_law",
            side: "in_law",
            badgeColor: "bg-pink-600 text-white border-pink-600",
            generationOffset: 0
          };
        } else {
          const youngerThanWife = isOlder(sSpouse, target);
          return youngerThanWife
            ? {
                term: "Kozhundhiyaal",
                englishLabel: "Kozhundhiyaal",
                tamilScript: "கொழுந்தியாள்",
                category: "in_law",
                side: "in_law",
                badgeColor: "bg-pink-600 text-white border-pink-600",
                generationOffset: 0
              }
            : {
                term: "Sister-in-law",
                englishLabel: "Sister-in-law",
                category: "in_law",
                side: "in_law",
                badgeColor: "bg-pink-600 text-white border-pink-600",
                generationOffset: 0
              };
        }
      }
    }

    if (selected.gender === "male") {
      for (const ss of spouseSiblings) {
        if (ss.gender === "female" && areSpouses(ss, target)) {
          return {
            term: "Sagalai",
            englishLabel: "Sagalai",
            tamilScript: "சகலை",
            category: "in_law",
            side: "in_law",
            badgeColor: "bg-pink-600 text-white border-pink-600",
            generationOffset: 0
          };
        }
      }
    }
  }

  // Children's spouses
  for (const child of sChildren) {
    if (areSpouses(child, target)) {
      if (child.gender === "female") {
        return {
          term: "Maapillai",
          englishLabel: "Maapillai",
          tamilScript: "மாப்பிள்ளை",
          category: "in_law",
          side: "in_law",
          badgeColor: "bg-pink-600 text-white border-pink-600",
          generationOffset: 1
        };
      }
      return {
        term: "Marumagal",
        englishLabel: "Marumagal",
        tamilScript: "மருமகள்",
        category: "in_law",
        side: "in_law",
        badgeColor: "bg-pink-600 text-white border-pink-600",
        generationOffset: 1
      };
    }
  }

  // Fallback
  const targetGen = target.generation ?? 0;
  const selectedGen = selected.generation ?? 0;
  const genDiff = targetGen - selectedGen;

  return {
    term: "Relative",
    englishLabel: "Relative",
    category: "extended",
    badgeColor: "bg-slate-600 text-white border-slate-600",
    generationOffset: genDiff
  };
}

export function calculateAllRelationships(
  selected: FamilyMember,
  allMembers: FamilyMember[]
): Map<string, ResolvedRelationship> {
  const map = new Map<string, ResolvedRelationship>();
  for (const member of allMembers) {
    map.set(member.id, calculateRelationship(selected, member, allMembers));
  }
  return map;
}

export function groupRelativesByCategory(
  selected: FamilyMember,
  allMembers: FamilyMember[],
  relMap: Map<string, ResolvedRelationship>
) {
  const groups = {
    immediate: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    grandparents: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    grandchildren: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    maternal: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    paternal: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    inLaws: [] as { member: FamilyMember; rel: ResolvedRelationship }[],
    extended: [] as { member: FamilyMember; rel: ResolvedRelationship }[]
  };

  for (const m of allMembers) {
    if (m.id === selected.id) continue;
    const rel = relMap.get(m.id);
    if (!rel) continue;

    if (rel.category === "immediate") {
      groups.immediate.push({ member: m, rel });
    } else if (rel.category === "grandparent") {
      groups.grandparents.push({ member: m, rel });
    } else if (rel.category === "grandchild") {
      groups.grandchildren.push({ member: m, rel });
    } else if (rel.category === "maternal") {
      groups.maternal.push({ member: m, rel });
    } else if (rel.category === "paternal") {
      groups.paternal.push({ member: m, rel });
    } else if (rel.category === "in_law" || rel.category === "sibling_family") {
      groups.inLaws.push({ member: m, rel });
    } else {
      groups.extended.push({ member: m, rel });
    }
  }

  return groups;
}
