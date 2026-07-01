import { useEffect, useRef, useState } from "react";
import { getAllSpeciesNames, titleCase } from "../data/pokeapi";

// Autocomplete species selector backed by the full national dex name list.
export function SpeciesSelect({
  value,
  onChange,
  placeholder = "Search Pokémon…",
}: {
  value: string;
  onChange: (apiName: string) => void;
  placeholder?: string;
}) {
  const [names, setNames] = useState<string[]>([]);
  const [query, setQuery] = useState(value ? titleCase(value) : "");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getAllSpeciesNames().then(setNames).catch(() => setNames([]));
  }, []);

  useEffect(() => {
    setQuery(value ? titleCase(value) : "");
  }, [value]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const q = query.toLowerCase().replace(/\s+/g, "-");
  const matches = q
    ? names.filter((n) => n.includes(q)).slice(0, 30)
    : [];

  return (
    <div ref={ref} className="relative">
      <input
        className="w-full rounded bg-slate-800 px-3 py-2 text-sm outline-none ring-1 ring-slate-700 focus:ring-indigo-500"
        value={query}
        placeholder={placeholder}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && matches.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded bg-slate-800 py-1 text-sm shadow-xl ring-1 ring-slate-700">
          {matches.map((n) => (
            <li
              key={n}
              className="cursor-pointer px-3 py-1.5 hover:bg-indigo-600"
              onClick={() => {
                onChange(n);
                setQuery(titleCase(n));
                setOpen(false);
              }}
            >
              {titleCase(n)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
