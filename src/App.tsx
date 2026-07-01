import { useState } from "react";
import { TeamBuilder } from "./views/TeamBuilder";
import { Coverage } from "./views/Coverage";
import { Speed } from "./views/Speed";
import { Damage } from "./views/Damage";

type Tab = "team" | "coverage" | "speed" | "damage";

const TABS: { id: Tab; label: string }[] = [
  { id: "team", label: "Team Builder" },
  { id: "coverage", label: "Coverage" },
  { id: "speed", label: "Speed" },
  { id: "damage", label: "Damage Calc" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("team");

  return (
    <div className="mx-auto min-h-full max-w-7xl px-4 py-6">
      <header className="mb-6">
        <h1 className="text-2xl font-bold">
          <span className="text-indigo-400">Pokémon</span> Champion Battle Analyzer
        </h1>
        <p className="text-sm text-slate-400">Lv50 Doubles · all gens · build, analyze coverage, win the speed game.</p>
      </header>

      <nav className="mb-6 flex gap-1 border-b border-slate-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative px-4 py-2 text-sm font-medium ${
              tab === t.id ? "text-indigo-300" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.label}
            {tab === t.id && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-indigo-400" />}
          </button>
        ))}
      </nav>

      <main>
        {tab === "team" && <TeamBuilder />}
        {tab === "coverage" && <Coverage />}
        {tab === "speed" && <Speed />}
        {tab === "damage" && <Damage />}
      </main>

      <footer className="mt-12 border-t border-slate-800 pt-4 text-center text-xs text-slate-600">
        Data via PokéAPI · cached locally · Phase 1 prototype
      </footer>
    </div>
  );
}
