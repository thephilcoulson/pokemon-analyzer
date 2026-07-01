// Pokémon Showdown teambuilder paste format: import & export.
import { type TeamMember, emptyMember } from "./teamStore";
import { type BaseStats, ZERO_EVS, MAX_IVS } from "./stats";
import { NATURES, type Nature, type StatKey } from "./typeChart";

const STAT_KEYS: Record<string, StatKey> = {
  HP: "hp", Atk: "atk", Def: "def", SpA: "spa", SpD: "spd", Spe: "spe",
};
const STAT_OUT: [StatKey, string][] = [
  ["hp", "HP"], ["atk", "Atk"], ["def", "Def"],
  ["spa", "SpA"], ["spd", "SpD"], ["spe", "Spe"],
];

function toApiName(displayName: string): string {
  return displayName.toLowerCase().replace(/[.'’:]/g, "").replace(/\s+/g, "-");
}
function toDisplay(apiName: string): string {
  return apiName.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// Parse a multi-Pokémon Showdown paste into TeamMembers.
export function parseShowdown(text: string): TeamMember[] {
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const members: TeamMember[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim());
    if (!lines.length) continue;
    const m = emptyMember();
    const evs: BaseStats = { ...ZERO_EVS };
    const ivs: BaseStats = { ...MAX_IVS };

    // First line: "Nickname (Species) (Gender) @ Item" or "Species @ Item"
    const first = lines[0];
    const atIdx = first.lastIndexOf(" @ ");
    let head = first;
    if (atIdx >= 0) {
      m.item = first.slice(atIdx + 3).trim();
      head = first.slice(0, atIdx).trim();
    }
    // strip gender
    head = head.replace(/\s*\((M|F)\)\s*$/i, "").trim();
    // species in parens?
    const paren = head.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    const speciesDisplay = paren ? paren[2].trim() : head;
    m.species = toApiName(speciesDisplay);

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("Ability:")) {
        m.ability = toApiName(line.slice(8).trim());
      } else if (line.startsWith("Level:")) {
        m.level = parseInt(line.slice(6).trim(), 10) || 50;
      } else if (line.startsWith("EVs:")) {
        parseStatLine(line.slice(4), evs);
      } else if (line.startsWith("IVs:")) {
        parseStatLine(line.slice(4), ivs);
      } else if (/ Nature$/.test(line)) {
        const nat = line.replace(/ Nature$/, "").trim();
        if ((NATURES as readonly string[]).includes(nat)) m.nature = nat as Nature;
      } else if (line.startsWith("- ")) {
        if (m.moves.length < 4) {
          // strip hidden power type etc; keep base move name
          const mv = line.slice(2).trim().split("/")[0].trim();
          m.moves.push(toApiName(mv));
        }
      }
    }
    m.evs = evs;
    m.ivs = ivs;
    members.push(m);
  }
  return members.slice(0, 6);
}

function parseStatLine(s: string, target: BaseStats) {
  // "252 Atk / 4 Def / 252 Spe"
  for (const part of s.split("/")) {
    const mt = part.trim().match(/^(\d+)\s+(HP|Atk|Def|SpA|SpD|Spe)$/);
    if (mt) {
      const key = STAT_KEYS[mt[2]];
      target[key] = parseInt(mt[1], 10);
    }
  }
}

// Export TeamMembers back to a Showdown paste.
export function toShowdown(members: TeamMember[]): string {
  return members
    .filter((m) => m.species)
    .map((m) => {
      const lines: string[] = [];
      let head = toDisplay(m.species);
      if (m.item) head += ` @ ${toDisplay(m.item)}`;
      lines.push(head);
      if (m.ability) lines.push(`Ability: ${toDisplay(m.ability)}`);
      if (m.level && m.level !== 100) lines.push(`Level: ${m.level}`);
      const evStr = formatStats(m.evs, 0);
      if (evStr) lines.push(`EVs: ${evStr}`);
      lines.push(`${m.nature} Nature`);
      const ivStr = formatStats(m.ivs, 31);
      if (ivStr) lines.push(`IVs: ${ivStr}`);
      for (const mv of m.moves) {
        if (mv) lines.push(`- ${toDisplay(mv)}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");
}

function formatStats(stats: BaseStats, skipValue: number): string {
  return STAT_OUT
    .filter(([k]) => stats[k] !== skipValue)
    .map(([k, label]) => `${stats[k]} ${label}`)
    .join(" / ");
}
