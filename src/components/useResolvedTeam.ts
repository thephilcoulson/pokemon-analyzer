import { useEffect, useState } from "react";
import { type TeamMember } from "../data/teamStore";
import { getSpecies, getMoves, type SpeciesInfo, type MoveInfo, titleCase } from "../data/pokeapi";
import { computeAllStats, type BaseStats } from "../data/stats";
import { type PokeType } from "../data/typeChart";

export interface ResolvedMember {
  uid: string;
  name: string;
  species: SpeciesInfo;
  member: TeamMember;
  finalStats: BaseStats;
  moveInfos: MoveInfo[];
  types: PokeType[];
}

// Resolves a team's species + move data into a fully computed form.
export function useResolvedTeam(members: TeamMember[]): { resolved: ResolvedMember[]; loading: boolean } {
  const [resolved, setResolved] = useState<ResolvedMember[]>([]);
  const [loading, setLoading] = useState(false);

  const key = members.map((m) => `${m.species}|${m.moves.join(",")}|${m.nature}|${Object.values(m.evs).join("")}|${Object.values(m.ivs).join("")}|${m.level}`).join(";");

  useEffect(() => {
    let alive = true;
    const withSpecies = members.filter((m) => m.species);
    if (!withSpecies.length) { setResolved([]); return; }
    setLoading(true);
    Promise.all(
      withSpecies.map(async (m) => {
        const species = await getSpecies(m.species);
        const moveInfos = await getMoves(m.moves.filter(Boolean));
        const finalStats = computeAllStats(species.baseStats, {
          evs: m.evs, ivs: m.ivs, nature: m.nature, level: m.level,
        });
        return {
          uid: m.uid,
          name: titleCase(species.name),
          species, member: m, finalStats, moveInfos,
          types: species.types,
        } as ResolvedMember;
      })
    )
      .then((r) => { if (alive) setResolved(r); })
      .catch(() => { if (alive) setResolved([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { resolved, loading };
}
