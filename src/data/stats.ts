// Stat calculation per the Gen 3+ formula. Champions ranked = level 50.
import { type StatKey, type Nature, natureMultiplier } from "./typeChart";

export interface BaseStats {
  hp: number; atk: number; def: number; spa: number; spd: number; spe: number;
}

export interface StatSpread {
  evs: BaseStats;
  ivs: BaseStats;
  nature: Nature;
  level: number;
}

export function calcHP(base: number, iv: number, ev: number, level: number): number {
  if (base === 1) return 1; // Shedinja
  return Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
}

export function calcStat(
  base: number, iv: number, ev: number, level: number, natureMod: number
): number {
  const inner = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5;
  return Math.floor(inner * natureMod);
}

export function computeStat(
  key: StatKey, base: number, iv: number, ev: number, level: number, nature: Nature
): number {
  if (key === "hp") return calcHP(base, iv, ev, level);
  return calcStat(base, iv, ev, level, natureMultiplier(nature, key));
}

export function computeAllStats(baseStats: BaseStats, spread: StatSpread): BaseStats {
  const { evs, ivs, nature, level } = spread;
  const out = {} as BaseStats;
  (Object.keys(baseStats) as StatKey[]).forEach((k) => {
    out[k] = computeStat(k, baseStats[k], ivs[k], evs[k], level, nature);
  });
  return out;
}

export const EV_MAX_TOTAL = 508;
export const EV_MAX_STAT = 252;

export function totalEvs(evs: BaseStats): number {
  return Object.values(evs).reduce((a, b) => a + b, 0);
}

export const ZERO_EVS: BaseStats = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
export const MAX_IVS: BaseStats = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
