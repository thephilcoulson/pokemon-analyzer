// Speed range analysis for an opponent species, and comparison to your team.
import { computeStat } from "./stats";
import { type Nature } from "./typeChart";

export interface SpeedBenchmark {
  label: string;
  value: number;
  detail: string;
}

const LEVEL = 50;

// Standard speed benchmarks an opponent could be running at level 50.
export function speedRange(baseSpe: number, opts?: { scarf?: boolean; tailwind?: boolean }): SpeedBenchmark[] {
  const minNeg = computeStat("spe", baseSpe, 0, 0, LEVEL, "Brave"); // 0 IV+EV, -nature
  const minZero = computeStat("spe", baseSpe, 31, 0, LEVEL, "Hardy"); // 31 IV, 0 EV, neutral
  const neutralMax = computeStat("spe", baseSpe, 31, 252, LEVEL, "Hardy");
  const posMax = computeStat("spe", baseSpe, 31, 252, LEVEL, "Timid"); // +nature

  const benches: SpeedBenchmark[] = [
    { label: "Min (0 IV, −nature)", value: minNeg, detail: "slowest viable (Trick Room build)" },
    { label: "Uninvested", value: minZero, detail: "31 IV, 0 EV, neutral" },
    { label: "Neutral max", value: neutralMax, detail: "252 EV, neutral nature" },
    { label: "Max (+nature)", value: posMax, detail: "252 EV, +Spe nature" },
  ];

  if (opts?.scarf) {
    benches.push({
      label: "Max + Choice Scarf",
      value: Math.floor(posMax * 1.5),
      detail: "252 EV, +nature, ×1.5 Scarf",
    });
  }
  if (opts?.tailwind) {
    benches.push({
      label: "Max + Tailwind",
      value: posMax * 2,
      detail: "252 EV, +nature, ×2 Tailwind",
    });
  }
  return benches;
}

export interface SpeedVerdict {
  outspeeds: boolean;       // your mon faster at this benchmark
  tie: boolean;
  benchmark: SpeedBenchmark;
}

// For one of your Pokémon's speed, compare against each opponent benchmark.
export function compareSpeed(yourSpeed: number, benches: SpeedBenchmark[]): SpeedVerdict[] {
  return benches.map((b) => ({
    benchmark: b,
    outspeeds: yourSpeed > b.value,
    tie: yourSpeed === b.value,
  }));
}

// Speed-creep helper: minimum Spe EVs (multiple of 4) for your mon to hit `target`+1.
export function evsToOutspeed(
  baseSpe: number, ivs: number, nature: Nature, target: number
): number | null {
  for (let ev = 0; ev <= 252; ev += 4) {
    const s = computeStat("spe", baseSpe, ivs, ev, LEVEL, nature);
    if (s > target) return ev;
  }
  return null; // can't outspeed even maxed
}

export interface TeamSpeedEntry {
  name: string;
  speed: number;
}
