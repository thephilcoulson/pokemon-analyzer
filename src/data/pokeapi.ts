// PokéAPI client with localStorage caching. "All gens" — we fetch on demand
// and cache, so the whole national dex is reachable without a giant bundle.
import { type BaseStats } from "./stats";
import { type PokeType } from "./typeChart";

const API = "https://pokeapi.co/api/v2";
const CACHE_PREFIX = "pkmn-cache:";

function cacheGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function cacheSet(key: string, val: unknown) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(val));
  } catch {
    /* quota — ignore */
  }
}

export interface MoveInfo {
  name: string;
  type: PokeType;
  damageClass: "physical" | "special" | "status";
  power: number | null;
  accuracy: number | null;
  pp: number | null;
}

export interface SpeciesInfo {
  id: number;
  name: string;
  types: PokeType[];
  baseStats: BaseStats;
  abilities: string[];
  moves: string[]; // learnable move names
  sprite: string | null;
}

let nameListPromise: Promise<string[]> | null = null;

// Full list of species names for autocomplete (cached forever after first load).
export function getAllSpeciesNames(): Promise<string[]> {
  const cached = cacheGet<string[]>("species-names");
  if (cached) return Promise.resolve(cached);
  if (nameListPromise) return nameListPromise;
  nameListPromise = fetch(`${API}/pokemon?limit=100000`)
    .then((r) => r.json())
    .then((j: { results: { name: string }[] }) => {
      const names = j.results.map((x) => x.name);
      cacheSet("species-names", names);
      return names;
    });
  return nameListPromise;
}

function titleCase(s: string): string {
  return s.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
export { titleCase };

const speciesCache = new Map<string, SpeciesInfo>();

export async function getSpecies(name: string): Promise<SpeciesInfo> {
  const key = name.toLowerCase().trim();
  if (speciesCache.has(key)) return speciesCache.get(key)!;
  const stored = cacheGet<SpeciesInfo>("species:" + key);
  if (stored) {
    speciesCache.set(key, stored);
    return stored;
  }
  const res = await fetch(`${API}/pokemon/${key}`);
  if (!res.ok) throw new Error(`Pokémon "${name}" not found`);
  const j = await res.json();
  const stats: Record<string, number> = {};
  for (const s of j.stats) {
    const map: Record<string, keyof BaseStats> = {
      hp: "hp", attack: "atk", defense: "def",
      "special-attack": "spa", "special-defense": "spd", speed: "spe",
    };
    const k = map[s.stat.name];
    if (k) stats[k] = s.base_stat;
  }
  const info: SpeciesInfo = {
    id: j.id,
    name: j.name,
    types: j.types.map((t: { type: { name: string } }) => t.type.name as PokeType),
    baseStats: {
      hp: stats.hp ?? 0, atk: stats.atk ?? 0, def: stats.def ?? 0,
      spa: stats.spa ?? 0, spd: stats.spd ?? 0, spe: stats.spe ?? 0,
    },
    abilities: j.abilities.map((a: { ability: { name: string } }) => a.ability.name),
    moves: j.moves.map((m: { move: { name: string } }) => m.move.name).sort(),
    sprite:
      j.sprites?.front_default ??
      j.sprites?.other?.["official-artwork"]?.front_default ??
      null,
  };
  speciesCache.set(key, info);
  cacheSet("species:" + key, info);
  return info;
}

const moveCache = new Map<string, MoveInfo>();

export async function getMove(name: string): Promise<MoveInfo> {
  const key = name.toLowerCase().trim();
  if (moveCache.has(key)) return moveCache.get(key)!;
  const stored = cacheGet<MoveInfo>("move:" + key);
  if (stored) {
    moveCache.set(key, stored);
    return stored;
  }
  const res = await fetch(`${API}/move/${key}`);
  if (!res.ok) throw new Error(`Move "${name}" not found`);
  const j = await res.json();
  const info: MoveInfo = {
    name: j.name,
    type: j.type.name as PokeType,
    damageClass: j.damage_class.name,
    power: j.power,
    accuracy: j.accuracy,
    pp: j.pp,
  };
  moveCache.set(key, info);
  cacheSet("move:" + key, info);
  return info;
}

// Batch-fetch moves, ignoring failures.
export async function getMoves(names: string[]): Promise<MoveInfo[]> {
  const out: MoveInfo[] = [];
  for (const n of names) {
    try {
      out.push(await getMove(n));
    } catch {
      /* skip */
    }
  }
  return out;
}
