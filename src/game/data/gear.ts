import { BIOMES } from './biomes';
import type { BiomeId } from '../types';

export type GearSlot = 'head' | 'feet' | 'back';

export interface GearMods {
  launch?: number;
  grip?: number;
  maxHealth?: number;
  preview?: number;
  fallDamage?: number;
  safeFall?: number;
  perfectWindow?: number;
  perfectHeal?: number;
  crumbleTime?: number;
  iceSlide?: number;
  windResist?: number;
  windPreview?: boolean;
  glide?: boolean;
  fallSave?: boolean;
}

export interface GearItem {
  id: string;
  setId: GearSetId;
  slot: GearSlot;
  name: string;
  desc: string;
  tier: number;
  biomeId: BiomeId;
  mods: GearMods;
}

export type GearSetId = 'clover' | 'timber' | 'scree' | 'frost' | 'spire' | 'cloud';

export interface GearSet {
  id: GearSetId;
  name: string;
  biomeId: BiomeId;
  tier: number;
  color: number;
  items: Record<GearSlot, GearItem>;
  bonus2: GearMods;
  bonus3: GearMods;
  bonus2Text: string;
  bonus3Text: string;
}

export const SLOT_LABELS: Record<GearSlot, string> = {
  head: 'HEAD',
  feet: 'FEET',
  back: 'BACK',
};

export const SLOT_ORDER: GearSlot[] = ['head', 'feet', 'back'];

const setSpecs: Array<{
  id: GearSetId;
  name: string;
  names: Record<GearSlot, string>;
  color: number;
  itemMods: Record<GearSlot, GearMods>;
  descs: Record<GearSlot, string>;
  bonus2: GearMods;
  bonus3: GearMods;
  bonus2Text: string;
  bonus3Text: string;
}> = [
  {
    id: 'clover',
    name: 'Clover',
    names: { head: 'Clover Cap', feet: 'Soft Boots', back: 'Picnic Cape' },
    color: 0x7fbe5e,
    itemMods: {
      head: { preview: 1.2 },
      feet: { fallDamage: 0.9 },
      back: { perfectHeal: 2 },
    },
    descs: {
      head: 'A little more look-ahead on the arc.',
      feet: 'Softer landings.',
      back: 'A friendlier perfect landing.',
    },
    bonus2: { fallDamage: 0.85 },
    bonus3: { safeFall: 10 },
    bonus2Text: '-15% fall damage',
    bonus3Text: 'Safe falls +10 m',
  },
  {
    id: 'timber',
    name: 'Timber',
    names: { head: 'Timber Hood', feet: 'Bark Boots', back: 'Leaf Cloak' },
    color: 0x4f9c62,
    itemMods: {
      head: { preview: 1.15 },
      feet: { grip: 1.08 },
      back: { windResist: 0.15 },
    },
    descs: {
      head: 'A clearer read of the next ledge.',
      feet: 'A firmer catch on the edge.',
      back: 'The wind finds less to grab.',
    },
    bonus2: { windResist: 0.25 },
    bonus3: { windPreview: true },
    bonus2Text: '-25% wind push',
    bonus3Text: 'Aim preview includes wind',
  },
  {
    id: 'scree',
    name: 'Scree',
    names: { head: 'Scree Goggles', feet: 'Iron Hooves', back: 'Boulder Shell' },
    color: 0x8a9098,
    itemMods: {
      head: { preview: 1.18 },
      feet: { grip: 1.1 },
      back: { fallDamage: 0.9 },
    },
    descs: {
      head: 'Reads the rock before you commit.',
      feet: 'Hooks into the smallest holds.',
      back: 'Heavy, but it takes the impact.',
    },
    bonus2: { grip: 1.15 },
    bonus3: { crumbleTime: 2 },
    bonus2Text: '+15% grip',
    bonus3Text: 'Crumble ledges last 2× longer',
  },
  {
    id: 'frost',
    name: 'Frost',
    names: { head: 'Frost Hood', feet: 'Snowshoes', back: 'Fur Cape' },
    color: 0xbfe9ff,
    itemMods: {
      head: { preview: 1.15 },
      feet: { iceSlide: 0.5 },
      back: { maxHealth: 10 },
    },
    descs: {
      head: 'Keeps the snow out of your eyes.',
      feet: 'Teeth for the ice.',
      back: 'Warm enough to keep going.',
    },
    bonus2: { iceSlide: 0.5 },
    bonus3: { iceSlide: 0, maxHealth: 10 },
    bonus2Text: '-50% ice slide',
    bonus3Text: 'No ice slide · +10 vigor',
  },
  {
    id: 'spire',
    name: 'Spire',
    names: { head: 'Spire Goggles', feet: 'Spike Boots', back: 'Rope Harness' },
    color: 0x9aa7b8,
    itemMods: {
      head: { preview: 1.15, perfectWindow: 20 },
      feet: { perfectWindow: 40 },
      back: { grip: 1.08 },
    },
    descs: {
      head: 'The ledge arrives in sharp focus.',
      feet: 'A wide, forgiving catch.',
      back: 'One last chance on the long fall.',
    },
    bonus2: { perfectWindow: 40 },
    bonus3: { grip: 1.25, fallSave: true },
    bonus2Text: '+40 ms perfect window',
    bonus3Text: '+25% grip · one fall save',
  },
  {
    id: 'cloud',
    name: 'Cloud',
    names: { head: 'Cloud Cap', feet: 'Cloud Boots', back: 'Aether Cape' },
    color: 0xd8d0ff,
    itemMods: {
      head: { preview: 1.2 },
      feet: { launch: 1.05 },
      back: { fallDamage: 0.85 },
    },
    descs: {
      head: 'Wide horizons, clear arcs.',
      feet: 'A little lighter at the launch.',
      back: 'Catches more than just wind.',
    },
    bonus2: { fallDamage: 0.85 },
    bonus3: { glide: true },
    bonus2Text: '-15% fall damage',
    bonus3Text: 'Hold in the air to glide',
  },
];

export const GEAR_SETS: GearSet[] = setSpecs.map((spec, index) => {
  const biome = BIOMES[index];
  const tier = index + 1;
  const items = {} as Record<GearSlot, GearItem>;
  for (const slot of SLOT_ORDER) {
    items[slot] = {
      id: `${spec.id}-${slot}`,
      setId: spec.id,
      slot,
      name: spec.names[slot],
      desc: spec.descs[slot],
      tier,
      biomeId: biome.id,
      mods: spec.itemMods[slot],
    };
  }
  return {
    id: spec.id,
    name: spec.name,
    biomeId: biome.id,
    tier,
    color: spec.color,
    items,
    bonus2: spec.bonus2,
    bonus3: spec.bonus3,
    bonus2Text: spec.bonus2Text,
    bonus3Text: spec.bonus3Text,
  };
});

export const GEAR_SET_BY_ID: Record<GearSetId, GearSet> = GEAR_SETS.reduce(
  (acc, set) => {
    acc[set.id] = set;
    return acc;
  },
  {} as Record<GearSetId, GearSet>
);

export const GEAR_ITEMS: GearItem[] = GEAR_SETS.flatMap((set) =>
  SLOT_ORDER.map((slot) => set.items[slot])
);

export const GEAR_ITEM_BY_ID: Record<string, GearItem> = GEAR_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, GearItem>
);

export interface CacheTarget {
  itemId: string;
  altitude: number;
}

/** One cache per set piece, spread through its biome. */
export const CACHE_TARGETS: CacheTarget[] = GEAR_SETS.flatMap((set) => {
  const biome = BIOMES[set.tier - 1];
  const span = biome.endM - biome.startM;
  const fractions = [0.25, 0.55, 0.85];
  const slots: GearSlot[] = ['head', 'feet', 'back'];
  return slots.map((slot, i) => ({
    itemId: set.items[slot].id,
    altitude: Number.isFinite(span)
      ? biome.startM + span * fractions[i]
      : biome.startM + 150 + i * 300,
  }));
}).sort((a, b) => a.altitude - b.altitude);

export function gearLook(equipped: Record<GearSlot, string | null>): {
  hat?: number;
  cape?: number;
  boots?: number;
} {
  const head = equipped.head ? GEAR_ITEM_BY_ID[equipped.head] : undefined;
  const feet = equipped.feet ? GEAR_ITEM_BY_ID[equipped.feet] : undefined;
  const back = equipped.back ? GEAR_ITEM_BY_ID[equipped.back] : undefined;
  return {
    hat: head ? GEAR_SET_BY_ID[head.setId].color : undefined,
    cape: back ? GEAR_SET_BY_ID[back.setId].color : undefined,
    boots: feet ? GEAR_SET_BY_ID[feet.setId].color : undefined,
  };
}

export function setCounts(
  equipped: Record<GearSlot, string | null>
): Map<GearSetId, number> {
  const counts = new Map<GearSetId, number>();
  for (const slot of SLOT_ORDER) {
    const id = equipped[slot];
    if (!id) continue;
    const item = GEAR_ITEM_BY_ID[id];
    if (!item) continue;
    counts.set(item.setId, (counts.get(item.setId) ?? 0) + 1);
  }
  return counts;
}
