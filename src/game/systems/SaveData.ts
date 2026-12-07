import type { Checkpoint } from '../types';

const KEY = 'goat-mountain-save-v1';
const VERSION = 4;

export interface SaveState {
  version: number;
  seed: number;
  bestAltitude: number;
  checkpoint: Checkpoint | null;
  totalPerfects: number;
  runs: number;
  sound: boolean;
}

function freshSave(): SaveState {
  return {
    version: VERSION,
    seed: SaveData.newSeed(),
    bestAltitude: 0,
    checkpoint: null,
    totalPerfects: 0,
    runs: 0,
    sound: true,
  };
}

export const SaveData = {
  /** v4 dropped gear, rescues and goat selection; legacy fields are ignored. */
  load(): SaveState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return freshSave();
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return {
        version: VERSION,
        seed: typeof parsed.seed === 'number' ? parsed.seed : freshSave().seed,
        bestAltitude: parsed.bestAltitude ?? 0,
        checkpoint: parsed.checkpoint ?? null,
        totalPerfects: parsed.totalPerfects ?? 0,
        runs: parsed.runs ?? 0,
        sound: parsed.sound !== false,
      };
    } catch {
      return freshSave();
    }
  },

  write(save: SaveState): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      // Storage unavailable: the session simply isn't persisted.
    }
  },

  reset(): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Nothing to clear.
    }
  },

  newSeed(): number {
    return Math.floor(Math.random() * 0x7fffffff);
  },
};
