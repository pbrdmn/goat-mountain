import { MAX_HEALTH, PERFECT_HEAL, PERFECT_WINDOW_MS } from '../constants';
import {
  GEAR_ITEM_BY_ID,
  GEAR_SET_BY_ID,
  setCounts,
  type GearMods,
  type GearSetId,
} from '../data/gear';
import { getGoat } from '../data/goats';
import type { SaveState } from './SaveData';

export interface Modifiers {
  launch: number;
  grip: number;
  maxHealth: number;
  preview: number;
  fallDamage: number;
  safeFall: number;
  perfectWindow: number;
  perfectHeal: number;
  crumbleTime: number;
  iceSlide: number;
  windResist: number;
  windPreview: boolean;
  glide: boolean;
  fallSave: boolean;
}

export interface ActiveSetBonus {
  setId: GearSetId;
  name: string;
  pieces: number;
  color: number;
  bonus2Text: string;
  bonus3Text: string;
}

function applyMods(mods: Modifiers, m: GearMods): void {
  if (m.launch !== undefined) mods.launch *= m.launch;
  if (m.grip !== undefined) mods.grip *= m.grip;
  if (m.maxHealth !== undefined) mods.maxHealth += m.maxHealth;
  if (m.preview !== undefined) mods.preview *= m.preview;
  if (m.fallDamage !== undefined) mods.fallDamage *= m.fallDamage;
  if (m.safeFall !== undefined) mods.safeFall += m.safeFall;
  if (m.perfectWindow !== undefined) mods.perfectWindow += m.perfectWindow;
  if (m.perfectHeal !== undefined) mods.perfectHeal += m.perfectHeal;
  if (m.crumbleTime !== undefined) mods.crumbleTime *= m.crumbleTime;
  if (m.iceSlide !== undefined) {
    mods.iceSlide = m.iceSlide === 0 ? 0 : mods.iceSlide * m.iceSlide;
  }
  if (m.windResist !== undefined) mods.windResist += m.windResist;
  if (m.windPreview) mods.windPreview = true;
  if (m.glide) mods.glide = true;
  if (m.fallSave) mods.fallSave = true;
}

export function activeSetBonuses(save: SaveState): ActiveSetBonus[] {
  const counts = setCounts(save.equipped);
  const result: ActiveSetBonus[] = [];
  for (const [setId, pieces] of counts) {
    if (pieces < 2) continue;
    const set = GEAR_SET_BY_ID[setId];
    if (!set) continue;
    result.push({
      setId,
      name: set.name,
      pieces,
      color: set.color,
      bonus2Text: set.bonus2Text,
      bonus3Text: set.bonus3Text,
    });
  }
  return result.sort((a, b) => b.pieces - a.pieces);
}

export function computeModifiers(save: SaveState): Modifiers {
  const goat = getGoat(save.goatId);
  const mods: Modifiers = {
    launch: goat.power,
    grip: goat.grip,
    maxHealth: MAX_HEALTH,
    preview: 1,
    fallDamage: 1,
    safeFall: 0,
    perfectWindow: PERFECT_WINDOW_MS,
    perfectHeal: PERFECT_HEAL,
    crumbleTime: 1,
    iceSlide: 0.65,
    windResist: 0,
    windPreview: false,
    glide: false,
    fallSave: false,
  };

  for (const slot of ['head', 'feet', 'back'] as const) {
    const id = save.equipped[slot];
    if (!id) continue;
    const item = GEAR_ITEM_BY_ID[id];
    if (item) applyMods(mods, item.mods);
  }

  for (const bonus of activeSetBonuses(save)) {
    const set = GEAR_SET_BY_ID[bonus.setId];
    if (!set) continue;
    applyMods(mods, set.bonus2);
    if (bonus.pieces >= 3) applyMods(mods, set.bonus3);
  }

  mods.windResist = Math.min(0.85, Math.max(0, mods.windResist));
  mods.iceSlide = Math.min(1, Math.max(0, mods.iceSlide));
  mods.fallDamage = Math.max(0.35, mods.fallDamage);
  return mods;
}
