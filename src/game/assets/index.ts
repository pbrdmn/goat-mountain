import Phaser from 'phaser';
import raw from './manifest.json';

export interface ImageEntry {
  key: string;
  path: string;
  w: number;
  h: number;
  scale: number;
}

export interface BodyPart {
  key: string;
  w: number;
  h: number;
}

export interface HeadPart extends BodyPart {
  originX: number;
  originY: number;
  socketX: number;
  socketY: number;
  scale: number;
}

export interface Hip {
  x: number;
  y: number;
  scale: number;
  back: boolean;
  phase: number;
}

export interface LegPart extends BodyPart {
  originX: number;
  originY: number;
  hips: Hip[];
}

export interface TailPart extends BodyPart {
  originX: number;
  originY: number;
  socketX: number;
  socketY: number;
  scale: number;
}

export interface GearPart extends BodyPart {
  socketX?: number;
  socketY?: number;
  x?: number;
  y?: number;
}

export interface GearArt {
  key: string;
  w: number;
  h: number;
  /** Head-canvas anchor fractions (hat only): where the anchor point sits. */
  fx?: number;
  fy?: number;
}

export type GearArtSlot = 'hat' | 'body' | 'hooves';

export interface GoatSkin {
  id: string;
  name: string;
  scarf: string;
  weight: number;
  body: BodyPart;
  head: HeadPart;
  leg: LegPart;
  tail: TailPart;
  portraitKey: string;
  miniKey: string;
  mini: { w: number; h: number };
  gear: {
    scarf: GearPart;
    bell: GearPart;
    hat: GearPart;
    cape: GearPart;
    boot: GearPart;
  };
  shadow: { key: string; w: number; h: number };
}

export interface AssetManifest {
  images: ImageEntry[];
  skins: Record<string, GoatSkin>;
  gear: Record<GearArtSlot, Record<string, GearArt>>;
  env: {
    sky: Record<string, string>;
    ledge: Record<string, string>;
    campFlag: Record<string, string>;
    campFire: string[];
    ridge: Record<string, { far: string; near: string }>;
    weather: Record<string, string>;
  };
  ui: Record<string, { key: string; w: number; h: number }>;
}

export const MANIFEST = raw as unknown as AssetManifest;

export const SKINS = MANIFEST.skins;
export const DEFAULT_SKIN = SKINS.bramble;

export function getSkin(id: string | undefined): GoatSkin {
  return (id && SKINS[id]) || DEFAULT_SKIN;
}

/** Per-set gear art for a slot, or undefined when that set/slot has no art. */
export function gearArt(slot: GearArtSlot, setId: string | undefined): GearArt | undefined {
  if (!setId) return undefined;
  return MANIFEST.gear?.[slot]?.[setId];
}

export function imageEntry(key: string): ImageEntry | undefined {
  return MANIFEST.images.find((img) => img.key === key);
}

/** Design-pixel size for a manifest image. */
export function designSize(key: string): { w: number; h: number } {
  const entry = imageEntry(key);
  return entry ? { w: entry.w, h: entry.h } : { w: 64, h: 64 };
}

/** Scale a 2x sprite down to its design size. */
export function fitSprite(
  sprite: Phaser.GameObjects.Image,
  key: string,
  width?: number,
  height?: number
): Phaser.GameObjects.Image {
  const entry = imageEntry(key);
  if (!entry) return sprite;
  sprite.setDisplaySize(width ?? entry.w, height ?? entry.h);
  return sprite;
}
