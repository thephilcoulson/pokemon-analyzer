# Pokémon Champion Battle Analyzer

Phase 1 prototype. Lv50 doubles (Champions ranked), all generations via PokéAPI.

## Run it

```bash
cd pokemon-analyzer
npm install      # first time only
npm run dev      # dev server (http://localhost:5173)
# or
npm run build && npm run preview   # production build
```

## Features

### 1. Team Builder
- Add up to 6 Pokémon (autocomplete over the full national dex).
- Per Pokémon: ability, nature (shows +/− stat), item, level, 4 moves (from legal learnset), EVs (sliders with 508 total / 252 per-stat caps enforced + live remaining counter), IVs (advanced section).
- Live-computed final stats update as you tweak.
- **Showdown paste import/export** (top buttons). Team auto-saves to localStorage.

### 2. Coverage
- **Defensive heatmap:** every attacking type × your team, color-coded by multiplier. Dual typing handled (4× weaknesses show).
- **Shared weaknesses** ranked by how many members are weak.
- **Defensive blind spots:** types nobody resists.
- **Offensive coverage:** best effectiveness your damaging moves hit each type for, plus **coverage gaps** you can't hit super-effectively.

### 3. Speed
- Input an opponent → min / uninvested / neutral-max / +nature-max speed benchmarks, with **Choice Scarf** and **Tailwind** toggles.
- Per-team-member outspeed verdicts vs each benchmark.
- **Speed-creep helper:** exact Spe EVs needed to outspeed the fastest build.
- Visual speed tier ladder.

### 4. Damage Calc
- Pick attacker (your team) + move, enter defender → damage % range + KO chance (OHKO/2HKO etc.).
- Gen 5+ formula: STAB, type effectiveness, the 16 damage rolls, doubles spread (×0.75) and crit toggles.
- Defender modeled at neutral 0-EV/31-IV reference (standard).

## Tech
React + Vite + TypeScript + Tailwind + Zustand. PokéAPI for data, cached to localStorage so repeat loads are instant. Fully static — deploy anywhere.

## Not yet modeled (Phase 2 candidates)
Items / abilities / weather / terrain / screens in damage calc; opponent EV "common sets" auto-fill; multiple saved teams; threat analysis.

## Architecture
- `src/data/` — engines: type chart, stat math, damage, speed, coverage, PokéAPI client, Showdown parser, team store.
- `src/components/` — shared UI (species autocomplete, Pokémon editor card, type badges).
- `src/views/` — the four tabs.
