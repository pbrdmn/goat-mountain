export interface GoatDef {
  id: string;
  name: string;
  tagline: string;
  blurb: string;
  /** Launch speed multiplier. */
  power: number;
  /** Ledge-grab radius multiplier. */
  grip: number;
  /** Scarf colour. */
  scarf: number;
}

/** The single hero goat of the climb. */
export const HERO_GOAT: GoatDef = {
  id: 'bramble',
  name: 'Bramble',
  tagline: 'steady hooves',
  blurb: 'The reliable one. A good goat for a long climb.',
  power: 1,
  grip: 1,
  scarf: 0xc9524f,
};

export const GOATS: GoatDef[] = [HERO_GOAT];

export const GOAT_BY_ID: Record<string, GoatDef> = { bramble: HERO_GOAT };

export const DEFAULT_GOAT = HERO_GOAT;

export function getGoat(_id?: string): GoatDef {
  return HERO_GOAT;
}
