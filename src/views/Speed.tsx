import { useState } from "react";
import { useTeam } from "../data/teamStore";
import { useResolvedTeam } from "../components/useResolvedTeam";
import { getSpecies, type SpeciesInfo, titleCase } from "../data/pokeapi";
import { speedRange, compareSpeed, evsToOutspeed, type SpeedBenchmark } from "../data/speed";
import { SpeciesSelect } from "../components/SpeciesSelect";
import { TypeBadge } from "../components/TypeBadge";

export function Speed() {
  const { members } = useTeam();
  const { resolved } = useResolvedTeam(members);

  const [oppName, setOppName] = useState("");
  const [opp, setOpp] = useState<SpeciesInfo | null>(null);
  const [scarf, setScarf] = useState(false);
  const [tailwind, setTailwind] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const loadOpp = async (name: string) => {
    setOppName(name);
    setErr(null);
    try {
      setOpp(await getSpecies(name));
    } catch (e) {
      setErr((e as Error).message);
      setOpp(null);
    }
  };

  const benches: SpeedBenchmark[] = opp
    ? speedRange(opp.baseStats.spe, { scarf, tailwind })
    : [];

  // build a sorted ladder of your team + opp benchmarks
  const ladder = [
    ...resolved.map((r) => ({ label: r.name, value: r.finalStats.spe, kind: "you" as const })),
    ...benches.map((b) => ({ label: `${opp ? titleCase(opp.name) : "Opp"} — ${b.label}`, value: b.value, kind: "opp" as const })),
  ].sort((a, b) => b.value - a.value);
  const maxSpeed = ladder.length ? Math.max(...ladder.map((l) => l.value), 1) : 1;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-2 text-lg font-semibold">Opponent Speed Analysis</h2>
        <div className="max-w-sm">
          <SpeciesSelect value={oppName} onChange={loadOpp} placeholder="Enter opponent Pokémon…" />
        </div>
        {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
        {opp && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {opp.sprite && <img src={opp.sprite} className="h-12 w-12" alt={opp.name} />}
            <div>
              <div className="font-semibold">{titleCase(opp.name)}</div>
              <div className="flex gap-1.5">{opp.types.map((t) => <TypeBadge key={t} type={t} />)}</div>
            </div>
            <div className="text-slate-400">Base Speed: <span className="font-mono text-indigo-300">{opp.baseStats.spe}</span></div>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={scarf} onChange={(e) => setScarf(e.target.checked)} /> Choice Scarf</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={tailwind} onChange={(e) => setTailwind(e.target.checked)} /> Tailwind</label>
          </div>
        )}
      </section>

      {opp && (
        <>
          <section>
            <h3 className="mb-2 font-semibold">Opponent Speed Benchmarks (Lv50)</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {benches.map((b) => (
                <div key={b.label} className="rounded bg-slate-900 p-3 ring-1 ring-slate-800">
                  <div className="text-2xl font-bold text-indigo-300">{b.value}</div>
                  <div className="text-xs font-medium">{b.label}</div>
                  <div className="text-[10px] text-slate-500">{b.detail}</div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-2 font-semibold">Your Team vs Opponent</h3>
            <div className="space-y-3">
              {resolved.map((r) => {
                const verdicts = compareSpeed(r.finalStats.spe, benches);
                const maxBench = benches[benches.length - 1];
                const evNeeded = maxBench.value >= r.finalStats.spe
                  ? evsToOutspeed(r.species.baseStats.spe, r.member.ivs.spe, r.member.nature, maxBench.value)
                  : null;
                return (
                  <div key={r.uid} className="rounded bg-slate-900 p-3 ring-1 ring-slate-800">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-semibold">{r.name}</span>
                      <span className="font-mono text-indigo-300">{r.finalStats.spe} Spe</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {verdicts.map((v) => (
                        <span key={v.benchmark.label}
                          className="rounded px-2 py-0.5"
                          style={{ background: v.outspeeds ? "#14532d" : v.tie ? "#854d0e" : "#5b1d1d" }}>
                          {v.outspeeds ? "✓" : v.tie ? "=" : "✗"} {v.benchmark.label}
                        </span>
                      ))}
                    </div>
                    {evNeeded !== null && evNeeded > r.member.evs.spe && (
                      <div className="mt-1 text-xs text-amber-400">
                        Need {evNeeded} Spe EVs ({r.member.nature} nature) to outspeed the fastest build.
                      </div>
                    )}
                    {evNeeded === null && (
                      <div className="mt-1 text-xs text-red-400">Can't outspeed the fastest build even maxed — consider a Scarf or Trick Room.</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Speed ladder */}
          <section>
            <h3 className="mb-2 font-semibold">Speed Tier Ladder</h3>
            <div className="space-y-1">
              {ladder.map((l, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-44 truncate" style={{ color: l.kind === "you" ? "#a5b4fc" : "#fca5a5" }}>{l.label}</span>
                  <div className="h-4 flex-1 rounded bg-slate-800">
                    <div className="h-4 rounded"
                      style={{ width: `${(l.value / maxSpeed) * 100}%`, background: l.kind === "you" ? "#6366f1" : "#dc2626" }} />
                  </div>
                  <span className="w-10 text-right font-mono">{l.value}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
