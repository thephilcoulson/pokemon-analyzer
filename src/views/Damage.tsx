import { useMemo, useState } from "react";
import { useTeam } from "../data/teamStore";
import { useResolvedTeam } from "../components/useResolvedTeam";
import { getSpecies, type SpeciesInfo, titleCase } from "../data/pokeapi";
import { calcDamage } from "../data/damage";
import { computeAllStats } from "../data/stats";
import { SpeciesSelect } from "../components/SpeciesSelect";
import { TypeBadge } from "../components/TypeBadge";

export function Damage() {
  const { members } = useTeam();
  const { resolved } = useResolvedTeam(members);

  const [attackerUid, setAttackerUid] = useState<string>("");
  const [moveIdx, setMoveIdx] = useState(0);
  const [defName, setDefName] = useState("");
  const [defSpecies, setDefSpecies] = useState<SpeciesInfo | null>(null);
  const [spread, setSpread] = useState(false);
  const [crit, setCrit] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const attacker = resolved.find((r) => r.uid === attackerUid) || resolved[0];

  const loadDef = async (name: string) => {
    setDefName(name);
    setErr(null);
    try {
      setDefSpecies(await getSpecies(name));
    } catch (e) {
      setErr((e as Error).message);
      setDefSpecies(null);
    }
  };

  const result = useMemo(() => {
    if (!attacker || !defSpecies) return null;
    const mv = attacker.moveInfos[moveIdx];
    if (!mv || mv.damageClass === "status" || !mv.power) return null;
    // defender: assume neutral 0-EV spread (worst case for attacker / typical bulk reference)
    const defStats = computeAllStats(defSpecies.baseStats, {
      evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
      nature: "Hardy", level: attacker.member.level,
    });
    const isPhysical = mv.damageClass === "physical";
    return calcDamage({
      level: attacker.member.level,
      power: mv.power,
      attackStat: isPhysical ? attacker.finalStats.atk : attacker.finalStats.spa,
      defenseStat: isPhysical ? defStats.def : defStats.spd,
      moveType: mv.type,
      attackerTypes: attacker.types,
      defenderTypes: defSpecies.types,
      defenderHP: defStats.hp,
      isSpread: spread,
      crit,
    });
  }, [attacker, moveIdx, defSpecies, spread, crit]);

  if (!members.some((m) => m.species)) {
    return <p className="text-slate-400">Build a team first to run damage calcs.</p>;
  }

  const mv = attacker?.moveInfos[moveIdx];

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">Damage Calculator</h2>
      <p className="text-sm text-slate-400">Defender is modeled at a neutral 0-EV / 31-IV spread (standard reference). Items, abilities, weather & screens are not yet modeled (Phase 2).</p>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Attacker */}
        <div className="rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
          <h3 className="mb-2 font-semibold">Attacker (your team)</h3>
          <select className="mb-3 w-full rounded bg-slate-800 px-2 py-1.5 text-sm ring-1 ring-slate-700"
            value={attacker?.uid || ""}
            onChange={(e) => { setAttackerUid(e.target.value); setMoveIdx(0); }}>
            {resolved.map((r) => <option key={r.uid} value={r.uid}>{r.name}</option>)}
          </select>
          {attacker && (
            <>
              <div className="mb-2 flex gap-1.5">{attacker.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
              <div className="mb-3 text-xs text-slate-400">Atk {attacker.finalStats.atk} · SpA {attacker.finalStats.spa}</div>
              <div className="space-y-1">
                {attacker.moveInfos.map((m, i) => (
                  <button key={i} onClick={() => setMoveIdx(i)}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1 text-sm ${i === moveIdx ? "bg-indigo-600" : "bg-slate-800 hover:bg-slate-700"}`}>
                    <TypeBadge type={m.type} />
                    <span className="flex-1 text-left">{titleCase(m.name)}</span>
                    <span className="text-xs text-slate-300">{m.power ?? "—"}bp</span>
                  </button>
                ))}
                {!attacker.moveInfos.length && <p className="text-xs text-slate-500">No moves set on this Pokémon.</p>}
              </div>
            </>
          )}
        </div>

        {/* Defender */}
        <div className="rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
          <h3 className="mb-2 font-semibold">Defender (opponent)</h3>
          <SpeciesSelect value={defName} onChange={loadDef} placeholder="Enter defending Pokémon…" />
          {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
          {defSpecies && (
            <div className="mt-3 flex items-center gap-2 text-sm">
              {defSpecies.sprite && <img src={defSpecies.sprite} className="h-12 w-12" alt={defSpecies.name} />}
              <div>
                <div className="font-semibold">{titleCase(defSpecies.name)}</div>
                <div className="flex gap-1.5">{defSpecies.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
              </div>
            </div>
          )}
          <div className="mt-3 flex gap-4 text-sm">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={spread} onChange={(e) => setSpread(e.target.checked)} /> Spread move (doubles ×0.75)</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={crit} onChange={(e) => setCrit(e.target.checked)} /> Critical hit</label>
          </div>
        </div>
      </div>

      {/* Result */}
      {result && mv && (
        <div className="rounded-lg bg-slate-900 p-4 ring-1 ring-slate-800">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="text-sm text-slate-400">{titleCase(attacker!.name)}'s</span>
            <span className="font-semibold">{titleCase(mv.name)}</span>
            <span className="text-sm text-slate-400">vs {titleCase(defSpecies!.name)}</span>
            {result.stab && <span className="rounded bg-amber-700 px-1.5 text-xs">STAB</span>}
            <span className="rounded bg-slate-700 px-1.5 text-xs">{result.typeMult}× type</span>
          </div>
          <div className="mt-3 text-3xl font-bold text-indigo-300">
            {result.minPercent}% – {result.maxPercent}%
          </div>
          <div className="text-sm text-slate-400">
            {result.minDamage}–{result.maxDamage} damage · <span className="font-semibold text-amber-300">{result.koChance}</span>
          </div>
        </div>
      )}
      {attacker && mv && mv.damageClass === "status" && (
        <p className="text-sm text-slate-500">Selected move is a status move — no damage.</p>
      )}
    </div>
  );
}
