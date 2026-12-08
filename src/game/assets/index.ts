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

export interface LegParts {
  /** Upper leg segment; rotates at the hip. */
  thigh: BodyPart;
  /** Lower leg + hoof; rotates at the knee (child of the thigh). */
  shin: BodyPart;
  hips: Hip[];
}

export interface TailPart extends BodyPart {
  originX: number;
  originY: number;
  socketX: number;
  socketY: number;
  scale: number;
}

export interface GoatSkin {
  id: string;
  name: string;
  weight: number;
  body: BodyPart;
  head: HeadPart;
  leg: LegParts;
  tail: TailPart;
  shadow: { key: string; w: number; h: number };
}

export interface AssetManifest {
  images: ImageEntry[];
  skins: Record<string, GoatSkin>;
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

