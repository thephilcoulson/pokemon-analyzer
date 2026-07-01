// Damage calculation — Gen 5+ formula, doubles-aware.
// Covers: level, A/D stats, base power, STAB, type effectiveness, the 0.85–1.00
// random roll spread, doubles spread-move 0.75x, and an optional crit toggle.
// Not modeled in v1: items, abilities, weather/terrain, screens (flagged in spec).
import { type PokeType, typeMultiplier } from "./typeChart";

export interface DamageInput {
  level: number;
  power: number;
  attackStat: number;   // final Atk or SpA of the attacker
  defenseStat: number;  // final Def or SpD of the defender
  moveType: PokeType;
  attackerTypes: PokeType[];
  defenderTypes: PokeType[];
  defenderHP: number;
  isSpread?: boolean;   // doubles move that hits 2+ targets
  crit?: boolean;
}

export interface DamageResult {
  minDamage: number;
  maxDamage: number;
  minPercent: number;
  maxPercent: number;
  typeMult: number;
  stab: boolean;
  rolls: number[]; // 16 damage rolls
  koChance: string; // human description e.g. "guaranteed 2HKO"
}

export function calcDamage(input: DamageInput): DamageResult {
  const {
    level, power, attackStat, defenseStat, moveType,
    attackerTypes, defenderTypes, defenderHP,
    isSpread = false, crit = false,
  } = input;

  const stab = attackerTypes.includes(moveType);
  const stabMult = stab ? 1.5 : 1;
  const typeMult = typeMultiplier(moveType, defenderTypes);

  if (power <= 0 || typeMult === 0) {
    return {
      minDamage: 0, maxDamage: 0, minPercent: 0, maxPercent: 0,
      typeMult, stab, rolls: new Array(16).fill(0),
      koChance: typeMult === 0 ? "no effect" : "no damage",
    };
  }

  // base = floor(floor(floor(2L/5 + 2) * P * A / D) / 50) + 2
  const base =
    Math.floor(
      Math.floor(
        (Math.floor((2 * level) / 5 + 2) * power * attackStat) / defenseStat
      ) / 50
    ) + 2;

  let mod = 1;
  if (isSpread) mod *= 0.75;
  if (crit) mod *= 1.5;

  const rolls: number[] = [];
  for (let r = 85; r <= 100; r++) {
    let dmg = base;
    dmg = Math.floor((dmg * r) / 100);
    // apply spread/crit, STAB, type — order roughly per cartridge
    dmg = Math.floor(dmg * mod);
    dmg = Math.floor(dmg * stabMult);
    dmg = Math.floor(dmg * typeMult);
    rolls.push(Math.max(1, dmg));
  }

  const minDamage = rolls[0];
  const maxDamage = rolls[rolls.length - 1];
  const minPercent = (minDamage / defenderHP) * 100;
  const maxPercent = (maxDamage / defenderHP) * 100;

  return {
    minDamage, maxDamage,
    minPercent: round1(minPercent),
    maxPercent: round1(maxPercent),
    typeMult, stab, rolls,
    koChance: describeKO(rolls, defenderHP),
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// Approximate KO description from the roll set.
function describeKO(rolls: number[], hp: number): string {
  const min = rolls[0];
  const max = rolls[rolls.length - 1];
  if (min >= hp) return "guaranteed OHKO";
  if (max >= hp) {
    const koRolls = rolls.filter((d) => d >= hp).length;
    const pct = Math.round((koRolls / rolls.length) * 100);
    return `possible OHKO (${pct}% rolls)`;
  }
  // n-hit KO from average
  const avg = rolls.reduce((a, b) => a + b, 0) / rolls.length;
  const hits = Math.ceil(hp / avg);
  const guaranteedHits = Math.ceil(hp / min);
  if (guaranteedHits === hits) return `guaranteed ${hits}HKO`;
  return `${hits}–${guaranteedHits}HKO`;
}
