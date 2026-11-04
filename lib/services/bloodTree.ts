import { FamilyMember } from "@/lib/types/people";

export interface HiddenInfo {
  count: number;
  hasHiddenParents: boolean;
  hasHiddenChildren: boolean;
  hasHiddenSpouse: boolean;
}

export interface BloodTreeResult {
  bloodMemberIds: Set<string>;
  visibleMemberIds: Set<string>;
  visibleMembers: FamilyMember[];
  hiddenInfoMap: Map<string, HiddenInfo>;
}

export interface LayoutCard {
  id: string;
  member: FamilyMember;
  x: number;
  y: number;
  width: number;
  height: number;
  isPrimary: boolean;
  partnerId?: string | null;
  hiddenInfo: HiddenInfo;
}

export interface LayoutPartnerLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  ringX: number;
  ringY: number;
  primaryId: string;
  spouseId: string;
}

export interface ChildDropper {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  childId: string;
}

export interface LayoutLineageBus {
  id: string;
  dropLine: { x1: number; y1: number; x2: number; y2: number };
  busLine: { x1: number; y1: number; x2: number; y2: number };
  childDroppers: ChildDropper[];
}

export interface LayoutHiddenStub {
  id: string;
  memberId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  direction: "up" | "down" | "right";
}

export interface TreeLayoutResult {
  cards: LayoutCard[];
  partnerLines: LayoutPartnerLine[];
  lineageBuses: LayoutLineageBus[];
  hiddenStubs: LayoutHiddenStub[];
  bounds: {
    width: number;
    height: number;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
}

export const CARD_WIDTH = 160;
export const CARD_HEIGHT = 92;
export const PARTNER_GAP = 48;
export const VERTICAL_GAP = 70;
export const SIBLING_GAP = 32;

/**
 * 1. Blood Tree Visibility Rules:
 * - F and F's spouse(s)/partner(s)
 * - All of F's ancestors through both parents (parents, grandparents, great-grandparents...)
 * - Every descendant of each of those ancestors (siblings, aunts/uncles, cousins, their children...)
 * - F's own children and all their descendants
 * - Spouses of blood members are shown as partners, but spouse's own family (parents, siblings, ancestors) is hidden.
 */
export function getBloodTree(focusId: string, allMembers: FamilyMember[]): BloodTreeResult {
  const memberMap = new Map<string, FamilyMember>(allMembers.map((m) => [m.id, m]));

  if (!memberMap.has(focusId)) {
    const allIds = new Set(allMembers.map((m) => m.id));
    return {
      bloodMemberIds: allIds,
      visibleMemberIds: allIds,
      visibleMembers: [...allMembers],
      hiddenInfoMap: new Map()
    };
  }

  // 1. Collect all blood ancestors of focus person F
  const bloodMemberIds = new Set<string>();
  bloodMemberIds.add(focusId);

  const ancestorQueue = [focusId];
  const visitedAncestors = new Set<string>([focusId]);

  while (ancestorQueue.length > 0) {
    const currId = ancestorQueue.shift()!;
    const curr = memberMap.get(currId);
    if (!curr) continue;

    if (curr.father_id && memberMap.has(curr.father_id) && !visitedAncestors.has(curr.father_id)) {
      visitedAncestors.add(curr.father_id);
      bloodMemberIds.add(curr.father_id);
      ancestorQueue.push(curr.father_id);
    }
    if (curr.mother_id && memberMap.has(curr.mother_id) && !visitedAncestors.has(curr.mother_id)) {
      visitedAncestors.add(curr.mother_id);
      bloodMemberIds.add(curr.mother_id);
      ancestorQueue.push(curr.mother_id);
    }
  }

  // 2. Collect all descendants of every blood member found so far (ancestors + F)
  const descQueue = Array.from(bloodMemberIds);
  const visitedDesc = new Set<string>(bloodMemberIds);

  while (descQueue.length > 0) {
    const currId = descQueue.shift()!;
    const children = allMembers.filter(
      (m) => m.father_id === currId || m.mother_id === currId
    );
    for (const ch of children) {
      if (!visitedDesc.has(ch.id)) {
        visitedDesc.add(ch.id);
        bloodMemberIds.add(ch.id);
        descQueue.push(ch.id);
      }
    }
  }

  // 3. Visible members: bloodMemberIds + direct spouses of blood members
  const visibleMemberIds = new Set<string>(bloodMemberIds);
  for (const bId of bloodMemberIds) {
    const b = memberMap.get(bId);
    if (!b) continue;

    if (b.spouse_id && memberMap.has(b.spouse_id)) {
      visibleMemberIds.add(b.spouse_id);
    }
    allMembers.forEach((other) => {
      if (other.spouse_id === bId) {
        visibleMemberIds.add(other.id);
      }
    });
  }

  const visibleMembers = allMembers.filter((m) => visibleMemberIds.has(m.id));

  // 4. Calculate Hidden-lineage indicator for each visible member
  const hiddenMembers = allMembers.filter((m) => !visibleMemberIds.has(m.id));
  const hiddenSet = new Set<string>(hiddenMembers.map((m) => m.id));

  const hiddenInfoMap = new Map<string, HiddenInfo>();

  for (const visId of visibleMemberIds) {
    const vis = memberMap.get(visId);
    if (!vis) continue;

    const directHidden = new Set<string>();
    let hasHiddenParents = false;
    let hasHiddenChildren = false;
    let hasHiddenSpouse = false;

    if (vis.father_id && hiddenSet.has(vis.father_id)) {
      directHidden.add(vis.father_id);
      hasHiddenParents = true;
    }
    if (vis.mother_id && hiddenSet.has(vis.mother_id)) {
      directHidden.add(vis.mother_id);
      hasHiddenParents = true;
    }

    allMembers.forEach((other) => {
      if ((other.father_id === visId || other.mother_id === visId) && hiddenSet.has(other.id)) {
        directHidden.add(other.id);
        hasHiddenChildren = true;
      }
      if (
        (other.spouse_id === visId || vis.spouse_id === other.id) &&
        hiddenSet.has(other.id)
      ) {
        directHidden.add(other.id);
        hasHiddenSpouse = true;
      }
    });

    if (directHidden.size === 0) {
      hiddenInfoMap.set(visId, {
        count: 0,
        hasHiddenParents: false,
        hasHiddenChildren: false,
        hasHiddenSpouse: false
      });
      continue;
    }

    // Traverse connected hidden components starting from direct hidden relatives
    const reachableHidden = new Set<string>(directHidden);
    const hQueue = Array.from(directHidden);

    while (hQueue.length > 0) {
      const hId = hQueue.shift()!;
      const h = memberMap.get(hId);
      if (!h) continue;

      const neighbors: string[] = [];
      if (h.father_id) neighbors.push(h.father_id);
      if (h.mother_id) neighbors.push(h.mother_id);
      if (h.spouse_id) neighbors.push(h.spouse_id);

      allMembers.forEach((other) => {
        if (other.father_id === hId || other.mother_id === hId || other.spouse_id === hId) {
          neighbors.push(other.id);
        }
      });

      for (const n of neighbors) {
        if (hiddenSet.has(n) && !reachableHidden.has(n)) {
          reachableHidden.add(n);
          hQueue.push(n);
        }
      }
    }

    hiddenInfoMap.set(visId, {
      count: reachableHidden.size,
      hasHiddenParents,
      hasHiddenChildren,
      hasHiddenSpouse
    });
  }

  return {
    bloodMemberIds,
    visibleMemberIds,
    visibleMembers,
    hiddenInfoMap
  };
}

interface InternalUnit {
  primary: FamilyMember;
  spouse?: FamilyMember | null;
  children: InternalUnit[];
  depth: number;
  unitWidth: number;
  connectionOffsetX: number;
  subtreeWidth: number;
  x: number;
  y: number;
}

/**
 * 2. Deterministic Family Tree Tidy Layout
 * - Fixed card dimensions
 * - Couple laid out as a unit with ring at midpoint
 * - Children ordered by birth date (oldest left)
 * - Kids lineage drops from ring midpoint to horizontal bus line, then to top center of each child
 * - Right angles, no crossed lines, whole pixel snap
 */
export function computeTreeLayout(
  visibleMembers: FamilyMember[],
  hiddenInfoMap: Map<string, HiddenInfo>,
  bloodMemberIds: Set<string>
): TreeLayoutResult {
  const memberMap = new Map<string, FamilyMember>(visibleMembers.map((m) => [m.id, m]));
  const processed = new Set<string>();

  function hasParentsInVisible(m: FamilyMember): boolean {
    return !!(
      (m.father_id && memberMap.has(m.father_id)) ||
      (m.mother_id && memberMap.has(m.mother_id))
    );
  }

  function getSpouse(m: FamilyMember): FamilyMember | null {
    if (m.spouse_id && memberMap.has(m.spouse_id)) {
      return memberMap.get(m.spouse_id) || null;
    }
    const rev = visibleMembers.find((other) => other.spouse_id === m.id);
    return rev || null;
  }

  function isDualMarriageSpouse(m: FamilyMember, sp: FamilyMember): boolean {
    return !!(sp && hasParentsInVisible(m) && hasParentsInVisible(sp));
  }

  // 1. Generation depth map using database generation & topological DAG relaxation
  const genMap = new Map<string, number>();
  for (const m of visibleMembers) genMap.set(m.id, m.generation ?? 0);
  for (let iter = 0; iter < 10; iter++) {
    for (const m of visibleMembers) {
      const g = genMap.get(m.id)!;
      if (m.father_id && memberMap.has(m.father_id)) {
        const fg = genMap.get(m.father_id)!;
        if (g <= fg) genMap.set(m.id, fg + 1);
      }
      if (m.mother_id && memberMap.has(m.mother_id)) {
        const mg = genMap.get(m.mother_id)!;
        if (g <= mg) genMap.set(m.id, mg + 1);
      }
      if (m.spouse_id && memberMap.has(m.spouse_id)) {
        const sg = genMap.get(m.spouse_id)!;
        const maxG = Math.max(g, sg);
        genMap.set(m.id, maxG);
        genMap.set(m.spouse_id, maxG);
      }
    }
  }
  const minGen = Math.min(...visibleMembers.map((m) => genMap.get(m.id)!));
  const depthMap = new Map<string, number>();
  for (const m of visibleMembers) {
    depthMap.set(m.id, genMap.get(m.id)! - minGen);
  }

  function getChildren(p1: FamilyMember, p2?: FamilyMember | null): FamilyMember[] {
    return visibleMembers.filter((m) => {
      if (m.id === p1.id || (p2 && m.id === p2.id)) return false;
      const matchP1 =
        (m.father_id && m.father_id === p1.id) ||
        (m.mother_id && m.mother_id === p1.id);
      const matchP2 =
        p2 &&
        ((m.father_id && m.father_id === p2.id) ||
          (m.mother_id && m.mother_id === p2.id));
      return matchP1 || matchP2;
    });
  }

  function createUnit(primary: FamilyMember): InternalUnit {
    processed.add(primary.id);
    let spouse = getSpouse(primary);

    // If both primary and spouse have parents in visible, DO NOT bundle spouse into primary unit!
    // Spouse will be created under spouse's own parents.
    if (spouse && isDualMarriageSpouse(primary, spouse)) {
      spouse = null;
    } else if (spouse) {
      processed.add(spouse.id);
      if (!bloodMemberIds.has(primary.id) && bloodMemberIds.has(spouse.id)) {
        const temp = primary;
        primary = spouse;
        spouse = temp;
      }
    }

    const rawChildren = getChildren(primary, spouse);
    rawChildren.sort((a, b) => {
      // Keep dual marriage partner on edge closest to spouse
      const spA = getSpouse(a);
      const spB = getSpouse(b);
      const aIsDual = !!(spA && isDualMarriageSpouse(a, spA));
      const bIsDual = !!(spB && isDualMarriageSpouse(b, spB));
      if (aIsDual && !bIsDual) return 1;
      if (!aIsDual && bIsDual) return -1;
      if (a.dob && b.dob) return a.dob.localeCompare(b.dob);
      if (a.dob) return -1;
      if (b.dob) return 1;
      return a.name.localeCompare(b.name);
    });

    const childUnits: InternalUnit[] = [];
    for (const ch of rawChildren) {
      if (!processed.has(ch.id)) {
        childUnits.push(createUnit(ch));
      }
    }

    const isCouple = !!spouse;
    const unitWidth = isCouple ? CARD_WIDTH * 2 + PARTNER_GAP : CARD_WIDTH;
    const connectionOffsetX = isCouple ? CARD_WIDTH + PARTNER_GAP / 2 : CARD_WIDTH / 2;
    const depth = depthMap.get(primary.id) ?? 0;

    return {
      primary,
      spouse,
      children: childUnits,
      depth,
      unitWidth,
      connectionOffsetX,
      subtreeWidth: 0,
      x: 0,
      y: depth * (CARD_HEIGHT + VERTICAL_GAP)
    };
  }

  const roots: InternalUnit[] = [];
  const sortedVisible = [...visibleMembers].sort((a, b) => {
    const genA = depthMap.get(a.id) ?? 0;
    const genB = depthMap.get(b.id) ?? 0;
    if (genA !== genB) return genA - genB;
    if (a.dob && b.dob) return a.dob.localeCompare(b.dob);
    return a.name.localeCompare(b.name);
  });

  // Find root units (people with no parent in visible members)
  for (const m of sortedVisible) {
    if (processed.has(m.id)) continue;
    if (!hasParentsInVisible(m)) {
      roots.push(createUnit(m));
    }
  }

  // Any remaining disconnected units
  for (const m of sortedVisible) {
    if (!processed.has(m.id)) {
      roots.push(createUnit(m));
    }
  }

  // Pass 1: Compute subtree widths bottom-up
  function computeSubtreeWidth(unit: InternalUnit): number {
    if (unit.children.length === 0) {
      unit.subtreeWidth = unit.unitWidth;
      return unit.subtreeWidth;
    }

    let childrenTotalWidth = 0;
    unit.children.forEach((child, idx) => {
      computeSubtreeWidth(child);
      childrenTotalWidth += child.subtreeWidth;
      if (idx > 0) childrenTotalWidth += SIBLING_GAP;
    });

    unit.subtreeWidth = Math.max(unit.unitWidth, childrenTotalWidth);
    return unit.subtreeWidth;
  }

  roots.forEach((r) => computeSubtreeWidth(r));

  // Pass 2: Position units top-down
  function positionUnit(unit: InternalUnit, leftX: number) {
    unit.y = unit.depth * (CARD_HEIGHT + VERTICAL_GAP);

    if (unit.children.length === 0) {
      unit.x = leftX + (unit.subtreeWidth - unit.unitWidth) / 2;
      return;
    }

    let currentChildLeft = leftX;
    let childrenTotalWidth = 0;
    unit.children.forEach((c, idx) => {
      childrenTotalWidth += c.subtreeWidth;
      if (idx > 0) childrenTotalWidth += SIBLING_GAP;
    });

    // If unit is wider than its children, center children block under unit
    if (unit.unitWidth > childrenTotalWidth) {
      currentChildLeft += (unit.unitWidth - childrenTotalWidth) / 2;
    }

    const childConnectionXPositions: number[] = [];
    unit.children.forEach((child) => {
      positionUnit(child, currentChildLeft);
      childConnectionXPositions.push(child.x + child.connectionOffsetX);
      currentChildLeft += child.subtreeWidth + SIBLING_GAP;
    });

    // Center parent unit over children connection midpoints
    const firstConn = childConnectionXPositions[0];
    const lastConn = childConnectionXPositions[childConnectionXPositions.length - 1];
    const childrenMidX = (firstConn + lastConn) / 2;

    unit.x = childrenMidX - unit.connectionOffsetX;

    // Boundary check: ensure unit does not overflow left boundary
    if (unit.x < leftX) {
      const shift = leftX - unit.x;
      unit.x += shift;
      function shiftSubtree(u: InternalUnit, dx: number) {
        u.x += dx;
        u.children.forEach((c) => shiftSubtree(c, dx));
      }
      unit.children.forEach((c) => shiftSubtree(c, shift));
    }
  }

  // Position roots
  let rootLeft = 40; // 40px margin
  if (roots.length > 0) {
    positionUnit(roots[0], rootLeft);
    rootLeft += roots[0].subtreeWidth + SIBLING_GAP * 2;
  }

  // Position any subsequent roots (e.g. maternal side like appa)
  for (let i = 1; i < roots.length; i++) {
    const root = roots[i];
    let partnerCardUnit: InternalUnit | null = null;
    let myCardUnit: InternalUnit | null = null;

    function findDualCouplesInTrees(u: InternalUnit) {
      const sp = getSpouse(u.primary);
      if (sp) {
        function searchTree(r: InternalUnit): InternalUnit | null {
          if (r.primary.id === sp!.id) return r;
          for (const c of r.children) {
            const found = searchTree(c);
            if (found) return found;
          }
          return null;
        }
        for (let j = 0; j < i; j++) {
          const found = searchTree(roots[j]);
          if (found) {
            partnerCardUnit = found;
            myCardUnit = u;
            break;
          }
        }
      }
      for (const c of u.children) {
        findDualCouplesInTrees(c);
      }
    }
    findDualCouplesInTrees(root);

    function shiftSubtree(u: InternalUnit, delta: number) {
      u.x += delta;
      u.children.forEach((c) => shiftSubtree(c, delta));
    }

    if (partnerCardUnit && myCardUnit) {
      // Position root initially at 0
      positionUnit(root, 0);
      const targetX = (partnerCardUnit as InternalUnit).x + CARD_WIDTH + PARTNER_GAP;
      const dx = targetX - (myCardUnit as InternalUnit).x;
      shiftSubtree(root, dx);
      rootLeft = Math.max(rootLeft, root.x + root.subtreeWidth + SIBLING_GAP * 2);

      // If partnerCardUnit has children (e.g. Ashok has hi with dharsh),
      // center those children under the couple ring between partnerCardUnit and myCardUnit!
      const pUnit = partnerCardUnit as InternalUnit;
      const mUnit = myCardUnit as InternalUnit;
      if (pUnit.children.length > 0) {
        const ringX = (pUnit.x + CARD_WIDTH + mUnit.x) / 2;
        let childrenTotalW = 0;
        pUnit.children.forEach((c, idx) => {
          childrenTotalW += c.subtreeWidth;
          if (idx > 0) childrenTotalW += SIBLING_GAP;
        });
        const targetChildrenLeft = ringX - childrenTotalW / 2;
        const currentChildrenLeft = pUnit.children[0].x;
        const cShift = targetChildrenLeft - currentChildrenLeft;
        pUnit.children.forEach((c) => shiftSubtree(c, cShift));
      }
    } else {
      positionUnit(root, rootLeft);
      rootLeft += root.subtreeWidth + SIBLING_GAP * 2;
    }
  }

  // Collect Cards, Partner Lines, and Lineage Buses
  const cards: LayoutCard[] = [];
  const cardMap = new Map<string, LayoutCard>();
  const partnerLines: LayoutPartnerLine[] = [];
  const lineageBuses: LayoutLineageBus[] = [];
  const hiddenStubs: LayoutHiddenStub[] = [];

  function collectElements(unit: InternalUnit) {
    const primaryX = Math.round(unit.x);
    const primaryY = Math.round(unit.y);
    const pInfo = hiddenInfoMap.get(unit.primary.id) || {
      count: 0,
      hasHiddenParents: false,
      hasHiddenChildren: false,
      hasHiddenSpouse: false
    };

    const primaryCard: LayoutCard = {
      id: unit.primary.id,
      member: unit.primary,
      x: primaryX,
      y: primaryY,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      isPrimary: true,
      partnerId: unit.spouse ? unit.spouse.id : null,
      hiddenInfo: pInfo
    };
    cards.push(primaryCard);
    cardMap.set(primaryCard.id, primaryCard);

    // Stubs for primary
    if (pInfo.count > 0) {
      if (pInfo.hasHiddenParents) {
        hiddenStubs.push({
          id: `stub-p-up-${unit.primary.id}`,
          memberId: unit.primary.id,
          x1: primaryX + Math.round(CARD_WIDTH / 2),
          y1: primaryY,
          x2: primaryX + Math.round(CARD_WIDTH / 2),
          y2: primaryY - 18,
          direction: "up"
        });
      }
      if (pInfo.hasHiddenChildren) {
        hiddenStubs.push({
          id: `stub-p-down-${unit.primary.id}`,
          memberId: unit.primary.id,
          x1: primaryX + Math.round(CARD_WIDTH / 2),
          y1: primaryY + CARD_HEIGHT,
          x2: primaryX + Math.round(CARD_WIDTH / 2),
          y2: primaryY + CARD_HEIGHT + 18,
          direction: "down"
        });
      }
      if (pInfo.hasHiddenSpouse && !unit.spouse) {
        hiddenStubs.push({
          id: `stub-p-right-${unit.primary.id}`,
          memberId: unit.primary.id,
          x1: primaryX + CARD_WIDTH,
          y1: primaryY + Math.round(CARD_HEIGHT / 2),
          x2: primaryX + CARD_WIDTH + 18,
          y2: primaryY + Math.round(CARD_HEIGHT / 2),
          direction: "right"
        });
      }
    }

    if (unit.spouse) {
      const spouseX = Math.round(unit.x + CARD_WIDTH + PARTNER_GAP);
      const spouseY = Math.round(unit.y);
      const sInfo = hiddenInfoMap.get(unit.spouse.id) || {
        count: 0,
        hasHiddenParents: false,
        hasHiddenChildren: false,
        hasHiddenSpouse: false
      };

      const spouseCard: LayoutCard = {
        id: unit.spouse.id,
        member: unit.spouse,
        x: spouseX,
        y: spouseY,
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        isPrimary: false,
        partnerId: unit.primary.id,
        hiddenInfo: sInfo
      };
      cards.push(spouseCard);
      cardMap.set(spouseCard.id, spouseCard);

      // Partner Line
      const yMid = Math.round(unit.y + CARD_HEIGHT / 2);
      const ringX = Math.round(unit.x + CARD_WIDTH + PARTNER_GAP / 2);

      partnerLines.push({
        id: `partner-${unit.primary.id}-${unit.spouse.id}`,
        x1: primaryX + CARD_WIDTH,
        y1: yMid,
        x2: spouseX,
        y2: yMid,
        ringX,
        ringY: yMid,
        primaryId: unit.primary.id,
        spouseId: unit.spouse.id
      });

      // Stubs for spouse (e.g. spouse's parents hidden)
      if (sInfo.count > 0) {
        if (sInfo.hasHiddenParents) {
          hiddenStubs.push({
            id: `stub-s-up-${unit.spouse.id}`,
            memberId: unit.spouse.id,
            x1: spouseX + Math.round(CARD_WIDTH / 2),
            y1: spouseY,
            x2: spouseX + Math.round(CARD_WIDTH / 2),
            y2: spouseY - 18,
            direction: "up"
          });
        }
        if (sInfo.hasHiddenChildren) {
          hiddenStubs.push({
            id: `stub-s-down-${unit.spouse.id}`,
            memberId: unit.spouse.id,
            x1: spouseX + Math.round(CARD_WIDTH / 2),
            y1: spouseY + CARD_HEIGHT,
            x2: spouseX + Math.round(CARD_WIDTH / 2),
            y2: spouseY + CARD_HEIGHT + 18,
            direction: "down"
          });
        }
      }
    }

    // Children Lineage Bus
    if (unit.children.length > 0) {
      const parentMidX = Math.round(unit.x + unit.connectionOffsetX);
      const parentBottomY = Math.round(unit.y + CARD_HEIGHT);
      const busY = Math.round(parentBottomY + VERTICAL_GAP / 2);

      const childDroppers: ChildDropper[] = [];
      const childTopXPositions: number[] = [];

      unit.children.forEach((child) => {
        const cTopX = Math.round(child.x + CARD_WIDTH / 2);
        const cTopY = Math.round(child.y);

        childTopXPositions.push(cTopX);
        childDroppers.push({
          x1: cTopX,
          y1: busY,
          x2: cTopX,
          y2: cTopY,
          childId: child.primary.id
        });
      });

      const minX = Math.min(parentMidX, ...childTopXPositions);
      const maxX = Math.max(parentMidX, ...childTopXPositions);

      const dropStartY = unit.spouse
        ? Math.round(unit.y + CARD_HEIGHT / 2 + 12)
        : parentBottomY;

      lineageBuses.push({
        id: `bus-${unit.primary.id}`,
        dropLine: {
          x1: parentMidX,
          y1: dropStartY,
          x2: parentMidX,
          y2: busY
        },
        busLine: {
          x1: minX,
          y1: busY,
          x2: maxX,
          y2: busY
        },
        childDroppers
      });
    }

    unit.children.forEach((child) => collectElements(child));
  }

  roots.forEach((r) => collectElements(r));

  // Connect dual marriage partner lines and route lineage buses from their shared ring
  const processedDual = new Set<string>();
  for (const m of visibleMembers) {
    const sp = getSpouse(m);
    if (sp && isDualMarriageSpouse(m, sp) && !processedDual.has(m.id)) {
      processedDual.add(m.id);
      processedDual.add(sp.id);

      const card1 = cardMap.get(m.id);
      const card2 = cardMap.get(sp.id);
      if (card1 && card2) {
        const left = card1.x <= card2.x ? card1 : card2;
        const right = card1.x <= card2.x ? card2 : card1;

        const yMid = Math.round(left.y + CARD_HEIGHT / 2);
        const ringX = Math.round((left.x + CARD_WIDTH + right.x) / 2);

        left.partnerId = right.id;
        right.partnerId = left.id;

        partnerLines.push({
          id: `partner-${left.id}-${right.id}`,
          x1: left.x + CARD_WIDTH,
          y1: yMid,
          x2: right.x,
          y2: yMid,
          ringX,
          ringY: yMid,
          primaryId: left.id,
          spouseId: right.id
        });

        // Update the dropLine for their children to originate from this partner ring
        const sharedBus = lineageBuses.find(
          (b) => b.id === `bus-${left.id}` || b.id === `bus-${right.id}`
        );
        if (sharedBus) {
          sharedBus.dropLine.x1 = ringX;
          sharedBus.dropLine.x2 = ringX;
          sharedBus.dropLine.y1 = yMid + 12;
          sharedBus.busLine.x1 = Math.min(sharedBus.busLine.x1, ringX);
          sharedBus.busLine.x2 = Math.max(sharedBus.busLine.x2, ringX);
        }
      }
    }
  }

  // Compute bounding box
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  if (cards.length === 0) {
    minX = minY = 0;
    maxX = maxY = 400;
  } else {
    cards.forEach((c) => {
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + c.width);
      maxY = Math.max(maxY, c.y + c.height);
    });
  }

  const width = Math.max(800, maxX + 80);
  const height = Math.max(480, maxY + 80);

  return {
    cards,
    partnerLines,
    lineageBuses,
    hiddenStubs,
    bounds: {
      width,
      height,
      minX,
      minY,
      maxX,
      maxY
    }
  };
}
