import { useTeam } from "../data/teamStore";
import { useResolvedTeam } from "../components/useResolvedTeam";
import { TYPES } from "../data/typeChart";
import { TypeBadge, multColor, multLabel } from "../components/TypeBadge";
import {
  buildDefensive, sharedWeaknesses, unresistedTypes,
  offensiveCoverage, coverageGaps, type OffensiveMove,
} from "../data/coverage";

export function Coverage() {
  const { members } = useTeam();
  const { resolved, loading } = useResolvedTeam(members);

  if (!members.some((m) => m.species)) {
    return <p className="text-slate-400">Build a team first to see coverage analysis.</p>;
  }
  if (loading && !resolved.length) {
    return <p className="text-slate-400">Loading team data…</p>;
  }

  const rows = buildDefensive(resolved.map((r) => ({ name: r.name, types: r.types })));
  const shared = sharedWeaknesses(rows);
  const blindspots = unresistedTypes(rows);

  const offMoves: OffensiveMove[] = resolved.flatMap((r) =>
    r.moveInfos.map((mi) => ({
      owner: r.name, move: mi.name, type: mi.type,
      category: mi.damageClass, power: mi.power,
      stab: r.types.includes(mi.type),
    }))
  );
  const cov = offensiveCoverage(offMoves);
  const gaps = coverageGaps(cov);

  return (
    <div className="space-y-8">
      {/* Defensive heatmap */}
      <section>
        <h2 className="mb-2 text-lg font-semibold">Defensive Type Matchups</h2>
        <p className="mb-3 text-sm text-slate-400">How each attacking type fares against your team. Red = you're weak, green = you resist.</p>
        <div className="overflow-x-auto">
          <table className="border-separate" style={{ borderSpacing: 2 }}>
            <thead>
              <tr>
                <th className="sticky left-0 bg-[#0f1117] px-2 text-left text-xs text-slate-400">Atk ↓ / Mon →</th>
                {rows.map((r) => (
                  <th key={r.name} className="px-1 text-xs font-medium" style={{ writingMode: "vertical-rl" }}>{r.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TYPES.map((atk) => (
                <tr key={atk}>
                  <td className="sticky left-0 bg-[#0f1117] pr-2"><TypeBadge type={atk} /></td>
                  {rows.map((r) => {
                    const mult = r.vs[atk];
                    return (
                      <td key={r.name}
                        className="h-8 w-10 text-center text-xs font-semibold"
                        style={{ background: multColor(mult), color: mult <= 0.5 ? "#bbf7d0" : "#fee2e2" }}
                        title={`${atk} vs ${r.name}: ${mult}×`}>
                        {multLabel(mult)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Shared weaknesses */}
      <section className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold">Shared Weaknesses</h3>
          <div className="space-y-1.5">
            {shared.slice(0, 8).map((w) => (
              <div key={w.type} className="flex items-center gap-2 text-sm">
                <TypeBadge type={w.type} />
                <span className={w.count >= 3 ? "font-semibold text-red-400" : "text-slate-300"}>
                  {w.count} of {rows.length} weak{w.superCount ? ` (${w.superCount} ≥2×)` : ""}
                </span>
                <span className="truncate text-xs text-slate-500">{w.members.join(", ")}</span>
              </div>
            ))}
            {!shared.length && <p className="text-sm text-slate-500">No shared weaknesses — solid defensive spread.</p>}
          </div>
        </div>
        <div>
          <h3 className="mb-2 font-semibold">Defensive Blind Spots</h3>
          <p className="mb-2 text-xs text-slate-500">Types nobody on your team resists, and someone is weak to:</p>
          <div className="flex flex-wrap gap-1.5">
            {blindspots.length
              ? blindspots.map((t) => <TypeBadge key={t} type={t} />)
              : <span className="text-sm text-slate-500">None — every threatening type is resisted somewhere.</span>}
          </div>
        </div>
      </section>

      {/* Offensive coverage */}
      <section>
        <h2 className="mb-2 text-lg font-semibold">Offensive Move Coverage</h2>
        <p className="mb-3 text-sm text-slate-400">Best effectiveness your damaging moves achieve against each defending type.</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {cov.map((c) => (
            <div key={c.type}
              className="rounded p-2 text-center ring-1 ring-slate-800"
              style={{ background: c.bestMult >= 2 ? "#14532d" : c.bestMult === 0 ? "#3b3f4a" : c.bestMult < 1 ? "#5b1d1d" : "#1f2430" }}>
              <TypeBadge type={c.type} />
              <div className="mt-1 text-sm font-semibold">
                {c.bestMult === 0 ? "can't hit" : `${c.bestMult}× best`}
              </div>
              {c.hitters[0] && c.bestMult >= 2 && (
                <div className="truncate text-[10px] text-slate-400">{c.hitters[0].move}</div>
              )}
            </div>
          ))}
        </div>
        <div className="mt-3">
          <h3 className="mb-1 font-semibold">Coverage Gaps</h3>
          <p className="mb-2 text-xs text-slate-500">Defending types you can't hit super-effectively:</p>
          <div className="flex flex-wrap gap-1.5">
            {gaps.length
              ? gaps.map((t) => <TypeBadge key={t} type={t} />)
              : <span className="text-sm text-emerald-400">None — you hit every type super-effectively. 🔥</span>}
          </div>
        </div>
      </section>
    </div>
  );
}
