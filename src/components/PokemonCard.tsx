import { useEffect, useState } from "react";
import { type TeamMember } from "../data/teamStore";
import { getSpecies, type SpeciesInfo, getMove, type MoveInfo, titleCase } from "../data/pokeapi";
import { computeAllStats, totalEvs, EV_MAX_TOTAL, EV_MAX_STAT } from "../data/stats";
import { NATURES, STAT_ORDER, STAT_LABELS, type StatKey, NATURE_EFFECTS } from "../data/typeChart";
import { TypeBadge } from "./TypeBadge";
import { SpeciesSelect } from "./SpeciesSelect";

export function PokemonCard({
  member,
  onChange,
  onRemove,
}: {
  member: TeamMember;
  onChange: (patch: Partial<TeamMember>) => void;
  onRemove: () => void;
}) {
  const [species, setSpecies] = useState<SpeciesInfo | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [moveInfos, setMoveInfos] = useState<Record<string, MoveInfo>>({});
  const [showAdv, setShowAdv] = useState(false);
  const [moveQuery, setMoveQuery] = useState("");

  useEffect(() => {
    if (!member.species) { setSpecies(null); return; }
    let alive = true;
    setErr(null);
    getSpecies(member.species)
      .then((s) => {
        if (!alive) return;
        setSpecies(s);
        // default ability if none
        if (!member.ability && s.abilities.length) onChange({ ability: s.abilities[0] });
      })
      .catch((e) => alive && setErr(e.message));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member.species]);

  useEffect(() => {
    member.moves.forEach((mv) => {
      if (mv && !moveInfos[mv]) {
        getMove(mv).then((mi) => setMoveInfos((p) => ({ ...p, [mv]: mi }))).catch(() => {});
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [member.moves]);

  const finalStats = species ? computeAllStats(species.baseStats, {
    evs: member.evs, ivs: member.ivs, nature: member.nature, level: member.level,
  }) : null;

  const evTotal = totalEvs(member.evs);
  const evRemaining = EV_MAX_TOTAL - evTotal;

  const setEv = (k: StatKey, raw: number) => {
    const v = Math.max(0, Math.min(EV_MAX_STAT, raw));
    const others = evTotal - member.evs[k];
    const capped = Math.min(v, EV_MAX_TOTAL - others);
    onChange({ evs: { ...member.evs, [k]: capped } });
  };
  const setIv = (k: StatKey, raw: number) => {
    const v = Math.max(0, Math.min(31, raw || 0));
    onChange({ ivs: { ...member.ivs, [k]: v } });
  };

  const moveMatches = moveQuery && species
    ? species.moves.filter((m) => m.includes(moveQuery.toLowerCase().replace(/\s+/g, "-"))).slice(0, 12)
    : [];

  return (
    <div className="rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
      <div className="mb-3 flex items-start gap-3">
        {species?.sprite && (
          <img src={species.sprite} alt={species.name} className="h-16 w-16 shrink-0" />
        )}
        <div className="flex-1">
          <SpeciesSelect value={member.species} onChange={(n) => onChange({ species: n, ability: "", moves: [] })} />
          {species && (
            <div className="mt-2 flex gap-1.5">
              {species.types.map((t) => <TypeBadge key={t} type={t} />)}
            </div>
          )}
        </div>
        <button onClick={onRemove} className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-red-400">✕</button>
      </div>

      {err && <p className="text-sm text-red-400">{err}</p>}

      {species && (
        <>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Ability</span>
              <select
                className="rounded bg-slate-800 px-2 py-1.5 ring-1 ring-slate-700"
                value={member.ability}
                onChange={(e) => onChange({ ability: e.target.value })}
              >
                {species.abilities.map((a) => (
                  <option key={a} value={a}>{titleCase(a)}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Nature</span>
              <select
                className="rounded bg-slate-800 px-2 py-1.5 ring-1 ring-slate-700"
                value={member.nature}
                onChange={(e) => onChange({ nature: e.target.value as TeamMember["nature"] })}
              >
                {NATURES.map((n) => {
                  const [up, down] = NATURE_EFFECTS[n];
                  const tag = up && down ? ` (+${STAT_LABELS[up]}/−${STAT_LABELS[down]})` : " (neutral)";
                  return <option key={n} value={n}>{n}{tag}</option>;
                })}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Item</span>
              <input
                className="rounded bg-slate-800 px-2 py-1.5 ring-1 ring-slate-700"
                value={member.item}
                placeholder="e.g. choice-scarf"
                onChange={(e) => onChange({ item: e.target.value })}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-xs text-slate-400">Level</span>
              <input
                type="number" min={1} max={100}
                className="rounded bg-slate-800 px-2 py-1.5 ring-1 ring-slate-700"
                value={member.level}
                onChange={(e) => onChange({ level: parseInt(e.target.value, 10) || 50 })}
              />
            </label>
          </div>

          {/* Moves */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs text-slate-400">Moves ({member.moves.length}/4)</span>
            </div>
            <div className="space-y-1">
              {member.moves.map((mv, i) => {
                const mi = moveInfos[mv];
                return (
                  <div key={i} className="flex items-center gap-2 rounded bg-slate-800 px-2 py-1 text-sm">
                    {mi && <TypeBadge type={mi.type} />}
                    <span className="flex-1">{titleCase(mv)}</span>
                    {mi && mi.power && <span className="text-xs text-slate-400">{mi.power}bp {mi.damageClass[0].toUpperCase()}</span>}
                    <button onClick={() => onChange({ moves: member.moves.filter((_, j) => j !== i) })} className="text-slate-500 hover:text-red-400">✕</button>
                  </div>
                );
              })}
            </div>
            {member.moves.length < 4 && (
              <div className="relative mt-1">
                <input
                  className="w-full rounded bg-slate-800 px-2 py-1.5 text-sm ring-1 ring-slate-700"
                  placeholder="Add move…"
                  value={moveQuery}
                  onChange={(e) => setMoveQuery(e.target.value)}
                />
                {moveMatches.length > 0 && (
                  <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded bg-slate-800 py-1 text-sm shadow-xl ring-1 ring-slate-700">
                    {moveMatches.map((m) => (
                      <li key={m} className="cursor-pointer px-3 py-1 hover:bg-indigo-600"
                        onClick={() => { onChange({ moves: [...member.moves, m] }); setMoveQuery(""); }}>
                        {titleCase(m)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* EVs + stats */}
          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-slate-400">EVs</span>
              <span className={evRemaining < 0 ? "text-red-400" : "text-slate-400"}>{evRemaining} left</span>
            </div>
            <div className="space-y-1.5">
              {STAT_ORDER.map((k) => (
                <div key={k} className="flex items-center gap-2 text-xs">
                  <span className="w-8 text-slate-400">{STAT_LABELS[k]}</span>
                  <input type="range" min={0} max={252} step={4}
                    className="flex-1"
                    value={member.evs[k]}
                    onChange={(e) => setEv(k, parseInt(e.target.value, 10))}
                  />
                  <input type="number" min={0} max={252}
                    className="w-14 rounded bg-slate-800 px-1 py-0.5 text-right ring-1 ring-slate-700"
                    value={member.evs[k]}
                    onChange={(e) => setEv(k, parseInt(e.target.value, 10) || 0)}
                  />
                  {finalStats && (
                    <span className="w-10 text-right font-mono text-indigo-300">{finalStats[k]}</span>
                  )}
                </div>
              ))}
            </div>
            <button onClick={() => setShowAdv((s) => !s)} className="mt-2 text-xs text-slate-500 hover:text-slate-300">
              {showAdv ? "▼" : "▶"} IVs (advanced)
            </button>
            {showAdv && (
              <div className="mt-1 grid grid-cols-3 gap-1.5 text-xs">
                {STAT_ORDER.map((k) => (
                  <label key={k} className="flex items-center gap-1">
                    <span className="w-8 text-slate-400">{STAT_LABELS[k]}</span>
                    <input type="number" min={0} max={31}
                      className="w-12 rounded bg-slate-800 px-1 py-0.5 ring-1 ring-slate-700"
                      value={member.ivs[k]}
                      onChange={(e) => setIv(k, parseInt(e.target.value, 10))}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
