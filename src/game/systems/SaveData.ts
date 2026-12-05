import type { Checkpoint } from '../types';

const KEY = 'goat-mountain-save-v1';

export interface SaveState {
  version: number;
  seed: number;
  bestAltitude: number;
  checkpoint: Checkpoint | null;
  totalPerfects: number;
  runs: number;
  sound: boolean;
  goatId: string;
  rescued: string[];
}

const DEFAULTS: SaveState = {
  version: 1,
  seed: 1,
  bestAltitude: 0,
  checkpoint: null,
  totalPerfects: 0,
  runs: 0,
  sound: true,
  goatId: 'bramble',
  rescued: [],
};

export const SaveData = {
  load(): SaveState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULTS, seed: SaveData.newSeed() };
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return {
        ...DEFAULTS,
        ...parsed,
        checkpoint: parsed.checkpoint ?? null,
        sound: parsed.sound !== false,
        goatId: parsed.goatId || 'bramble',
        rescued: Array.isArray(parsed.rescued) ? parsed.rescued : [],
      };
    } catch {
      return { ...DEFAULTS, seed: SaveData.newSeed() };
    }
  },

  write(state: SaveState): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable in private browsing; the game still runs.
    }
  },

  reset(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
  },

  newSeed(): number {
    return (Math.random() * 0xffffffff) >>> 0;
  },
};
