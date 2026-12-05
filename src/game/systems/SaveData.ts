import type { Checkpoint } from '../types';
import type { GearSlot } from '../data/gear';

const KEY = 'goat-mountain-save-v1';
const VERSION = 2;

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
  ownedGear: string[];
  equipped: Record<GearSlot, string | null>;
}

const DEFAULTS: SaveState = {
  version: VERSION,
  seed: 1,
  bestAltitude: 0,
  checkpoint: null,
  totalPerfects: 0,
  runs: 0,
  sound: true,
  goatId: 'bramble',
  rescued: [],
  ownedGear: [],
  equipped: { head: null, feet: null, back: null },
};

function emptyEquipped(): Record<GearSlot, string | null> {
  return { head: null, feet: null, back: null };
}

export const SaveData = {
  load(): SaveState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...DEFAULTS, seed: SaveData.newSeed(), equipped: emptyEquipped() };

      const parsed = JSON.parse(raw) as Partial<SaveState> & { version?: number };
      const v = parsed.version ?? 1;
      const checkpoint = parsed.checkpoint ? { ...parsed.checkpoint } : null;

      const state: SaveState = {
        ...DEFAULTS,
        ...parsed,
        version: VERSION,
        checkpoint,
        sound: parsed.sound !== false,
        goatId: parsed.goatId || 'bramble',
        rescued: Array.isArray(parsed.rescued) ? parsed.rescued : [],
        ownedGear: v >= 2 && Array.isArray(parsed.ownedGear) ? parsed.ownedGear : [],
        equipped: {
          head: null,
          feet: null,
          back: null,
          ...(v >= 2 && parsed.equipped ? parsed.equipped : {}),
        },
      };

      if (v < VERSION) SaveData.write(state);
      return state;
    } catch {
      return { ...DEFAULTS, seed: SaveData.newSeed(), equipped: emptyEquipped() };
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
