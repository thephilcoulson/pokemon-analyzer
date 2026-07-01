import { type PokeType, TYPE_COLORS } from "../data/typeChart";

export function TypeBadge({ type }: { type: PokeType }) {
  return (
    <span
      className="inline-block rounded px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white"
      style={{ background: TYPE_COLORS[type] }}
    >
      {type}
    </span>
  );
}

// Color for a type-effectiveness multiplier cell.
export function multColor(mult: number): string {
  if (mult === 0) return "#3b3f4a";       // immune - grey
  if (mult >= 4) return "#7f1d1d";          // 4x - deep red
  if (mult >= 2) return "#b91c1c";          // 2x - red
  if (mult > 1) return "#dc2626";
  if (mult === 1) return "#1f2430";         // neutral - dark
  if (mult >= 0.5) return "#15803d";        // 0.5x - green
  return "#166534";                          // 0.25x - deeper green
}

export function multLabel(mult: number): string {
  if (mult === 0) return "0";
  if (mult === 0.25) return "¼";
  if (mult === 0.5) return "½";
  if (mult === 1) return "";
  return `${mult}×`;
}
