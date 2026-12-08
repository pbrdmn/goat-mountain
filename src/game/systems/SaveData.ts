import { sfx } from '../util/audio';
import type { Checkpoint } from '../types';

const KEY = 'goat-mountain-save-v1';

export interface SaveState {
  seed: number;
  bestAltitude: number;
  checkpoint: Checkpoint | null;
  totalPerfects: number;
  sound: boolean;
}

function freshSave(): SaveState {
  return {
    seed: SaveData.newSeed(),
    bestAltitude: 0,
    checkpoint: null,
    totalPerfects: 0,
    sound: true,
  };
}

export const SaveData = {
  /** Unknown legacy fields (gear, rescues, goat selection) are ignored. */
  load(): SaveState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return freshSave();
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return {
        seed: typeof parsed.seed === 'number' ? parsed.seed : freshSave().seed,
        bestAltitude: parsed.bestAltitude ?? 0,
        checkpoint: parsed.checkpoint ?? null,
        totalPerfects: parsed.totalPerfects ?? 0,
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

/** Flip the sound preference, persist it and apply it to the synth. */
export function toggleSound(save: SaveState): boolean {
  save.sound = !save.sound;
  SaveData.write(save);
  sfx.unlock();
  sfx.setEnabled(save.sound);
  if (save.sound) sfx.click();
  return save.sound;
}
