export interface GoatDef {
  id: string;
  name: string;
  tagline: string;
  blurb: string;
  /** Launch speed multiplier. */
  power: number;
  /** Ledge-grab radius multiplier. */
  grip: number;
  /** Bandana colour, also used for the rescue marker. */
  scarf: number;
  /** Altitude where this goat is stranded, or null for the starter. */
  rescueAtM: number | null;
}

export const GOATS: GoatDef[] = [
  {
    id: 'bramble',
    name: 'Bramble',
    tagline: 'steady hooves',
    blurb: 'The reliable one. A good goat for a long climb.',
    power: 1,
    grip: 1,
    scarf: 0xc9524f,
    rescueAtM: null,
  },
  {
    id: 'pip',
    name: 'Pip',
    tagline: 'springy and light',
    blurb: 'Small goat, big launch. Grips a little less firmly.',
    power: 1.08,
    grip: 0.93,
    scarf: 0x4f9ec9,
    rescueAtM: 500,
  },
  {
    id: 'boulder',
    name: 'Boulder',
    tagline: 'built for the big jumps',
    blurb: 'Tremendous power, clumsy hooves.',
    power: 1.15,
    grip: 0.88,
    scarf: 0x8a6a4f,
    rescueAtM: 1250,
  },
  {
    id: 'nimbus',
    name: 'Nimbus',
    tagline: 'at home in the wind',
    blurb: 'A careful climber with an excellent grip.',
    power: 0.96,
    grip: 1.12,
    scarf: 0xb08ad6,
    rescueAtM: 2300,
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    tagline: 'quick as weather',
    blurb: 'Balanced and sure-footed above the frostline.',
    power: 1.02,
    grip: 1.02,
    scarf: 0x6fbf9a,
    rescueAtM: 3650,
  },
  {
    id: 'ibex',
    name: 'Ibex',
    tagline: 'cliffdancer',
    blurb: 'The old master of the needles. Nothing slips past Ibex.',
    power: 1,
    grip: 1.3,
    scarf: 0xd8a34f,
    rescueAtM: 4650,
  },
];

export const GOAT_BY_ID: Record<string, GoatDef> = GOATS.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<string, GoatDef>
);

export const DEFAULT_GOAT = GOATS[0];

export const RESCUE_GOATS = GOATS.filter(
  (g): g is GoatDef & { rescueAtM: number } => g.rescueAtM !== null
).sort((a, b) => a.rescueAtM - b.rescueAtM);

export function getGoat(id: string | undefined): GoatDef {
  return (id && GOAT_BY_ID[id]) || DEFAULT_GOAT;
}
