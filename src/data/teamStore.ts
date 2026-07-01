import { create } from "zustand";
import { type BaseStats, ZERO_EVS, MAX_IVS } from "./stats";
import { type Nature } from "./typeChart";

export interface TeamMember {
  uid: string;
  species: string; // api name (lowercase)
  ability: string;
  nature: Nature;
  item: string;
  level: number;
  evs: BaseStats;
  ivs: BaseStats;
  moves: string[]; // up to 4, api names
}

export function emptyMember(): TeamMember {
  return {
    uid: Math.random().toString(36).slice(2),
    species: "",
    ability: "",
    nature: "Hardy",
    item: "",
    level: 50,
    evs: { ...ZERO_EVS },
    ivs: { ...MAX_IVS },
    moves: [],
  };
}

interface TeamState {
  members: TeamMember[];
  addMember: () => void;
  removeMember: (uid: string) => void;
  updateMember: (uid: string, patch: Partial<TeamMember>) => void;
  setTeam: (members: TeamMember[]) => void;
  clear: () => void;
}

const STORAGE_KEY = "pkmn-team-v1";

function load(): TeamMember[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [];
}

function persist(members: TeamMember[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(members));
  } catch { /* ignore */ }
}

export const useTeam = create<TeamState>((set, get) => ({
  members: load(),
  addMember: () => {
    if (get().members.length >= 6) return;
    const members = [...get().members, emptyMember()];
    persist(members);
    set({ members });
  },
  removeMember: (uid) => {
    const members = get().members.filter((m) => m.uid !== uid);
    persist(members);
    set({ members });
  },
  updateMember: (uid, patch) => {
    const members = get().members.map((m) =>
      m.uid === uid ? { ...m, ...patch } : m
    );
    persist(members);
    set({ members });
  },
  setTeam: (members) => {
    const capped = members.slice(0, 6);
    persist(capped);
    set({ members: capped });
  },
  clear: () => {
    persist([]);
    set({ members: [] });
  },
}));
