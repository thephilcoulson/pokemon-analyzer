// Coverage analysis: defensive (team weaknesses) and offensive (move coverage).
import { TYPES, type PokeType, typeMultiplier } from "./typeChart";

export interface DefensiveRow {
  name: string;
  types: PokeType[];
  // multiplier of each attacking type against this mon
  vs: Record<PokeType, number>;
}

export function buildDefensive(
  team: { name: string; types: PokeType[] }[]
): DefensiveRow[] {
  return team.map((m) => {
    const vs = {} as Record<PokeType, number>;
    for (const atk of TYPES) vs[atk] = typeMultiplier(atk, m.types);
    return { name: m.name, types: m.types, vs };
  });
}

export interface SharedWeakness {
  type: PokeType;
  count: number;        // how many team members are weak (>1x)
  superCount: number;   // weak >=2x
  members: string[];
}

export function sharedWeaknesses(rows: DefensiveRow[]): SharedWeakness[] {
  return TYPES.map((atk) => {
    const weakMembers = rows.filter((r) => r.vs[atk] > 1);
    return {
      type: atk,
      count: weakMembers.length,
      superCount: rows.filter((r) => r.vs[atk] >= 2).length,
      members: weakMembers.map((r) => r.name),
    };
  })
    .filter((w) => w.count > 0)
    .sort((a, b) => b.count - a.count);
}

// Types that NO team member resists/is immune to (a defensive blind spot).
export function unresistedTypes(rows: DefensiveRow[]): PokeType[] {
  return TYPES.filter((atk) => rows.every((r) => r.vs[atk] >= 1)) // none resist
    .filter((atk) => rows.some((r) => r.vs[atk] > 1)); // and someone is weak
}

// ---------- Offensive ----------
export interface OffensiveMove {
  owner: string;
  move: string;
  type: PokeType;
  category: "physical" | "special" | "status";
  power: number | null;
  stab: boolean;
}

export interface CoverageVsType {
  type: PokeType;             // defending type (single-type reference)
  bestMult: number;           // best multiplier any of our damaging moves achieves
  hitters: { owner: string; move: string; mult: number }[];
}

// For each defending type, what's the best effectiveness our damaging moves get?
export function offensiveCoverage(moves: OffensiveMove[]): CoverageVsType[] {
  const damaging = moves.filter((m) => m.category !== "status" && (m.power ?? 0) > 0);
  return TYPES.map((def) => {
    const hitters = damaging
      .map((m) => ({
        owner: m.owner,
        move: m.move,
        mult: typeMultiplier(m.type, [def]),
      }))
      .filter((h) => h.mult > 0)
      .sort((a, b) => b.mult - a.mult);
    const bestMult = hitters.length ? hitters[0].mult : 0;
    return { type: def, bestMult, hitters: hitters.slice(0, 4) };
  });
}

// Defending types we CANNOT hit super-effectively (coverage gaps).
export function coverageGaps(cov: CoverageVsType[]): PokeType[] {
  return cov.filter((c) => c.bestMult < 2).map((c) => c.type);
}
