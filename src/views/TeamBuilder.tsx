import { useTeam } from "../data/teamStore";
import { PokemonCard } from "../components/PokemonCard";
import { parseShowdown, toShowdown } from "../data/showdown";
import { useState } from "react";

export function TeamBuilder() {
  const { members, addMember, removeMember, updateMember, setTeam, clear } = useTeam();
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");

  const doImport = () => {
    try {
      const parsed = parseShowdown(pasteText);
      if (parsed.length) {
        setTeam(parsed);
        setPasteOpen(false);
        setPasteText("");
      } else {
        alert("Couldn't parse any Pokémon from that paste.");
      }
    } catch {
      alert("Parse error — check the paste format.");
    }
  };

  const doExport = () => {
    const text = toShowdown(members);
    navigator.clipboard?.writeText(text);
    setPasteText(text);
    setPasteOpen(true);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button onClick={addMember} disabled={members.length >= 6}
          className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium disabled:opacity-40 hover:bg-indigo-500">
          + Add Pokémon ({members.length}/6)
        </button>
        <button onClick={() => setPasteOpen((o) => !o)}
          className="rounded bg-slate-700 px-3 py-1.5 text-sm hover:bg-slate-600">
          Import Showdown
        </button>
        <button onClick={doExport} disabled={!members.length}
          className="rounded bg-slate-700 px-3 py-1.5 text-sm disabled:opacity-40 hover:bg-slate-600">
          Export Showdown
        </button>
        <button onClick={() => { if (confirm("Clear the whole team?")) clear(); }}
          className="ml-auto rounded px-3 py-1.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-red-400">
          Clear
        </button>
      </div>

      {pasteOpen && (
        <div className="mb-4 rounded-lg bg-slate-900 p-3 ring-1 ring-slate-800">
          <textarea
            className="h-40 w-full rounded bg-slate-800 p-2 font-mono text-xs ring-1 ring-slate-700"
            placeholder="Paste a Pokémon Showdown team export here…"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
          />
          <div className="mt-2 flex gap-2">
            <button onClick={doImport} className="rounded bg-indigo-600 px-3 py-1.5 text-sm hover:bg-indigo-500">Import this</button>
            <button onClick={() => { navigator.clipboard?.writeText(pasteText); }} className="rounded bg-slate-700 px-3 py-1.5 text-sm hover:bg-slate-600">Copy</button>
          </div>
        </div>
      )}

      {!members.length && (
        <p className="text-slate-400">No Pokémon yet. Add one or import a Showdown paste to get started.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {members.map((m) => (
          <PokemonCard
            key={m.uid}
            member={m}
            onChange={(patch) => updateMember(m.uid, patch)}
            onRemove={() => removeMember(m.uid)}
          />
        ))}
      </div>
    </div>
  );
}
