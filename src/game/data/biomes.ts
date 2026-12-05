import type { Biome, BiomeId } from '../types';

export const BIOMES: Biome[] = [
  {
    id: 'meadow',
    name: 'Meadow',
    startM: 0,
    endM: 200,
    skyTop: 0x6aa9d6,
    skyBottom: 0xd8eccb,
    sun: 0xfff1c4,
    far: 0x8fb7ad,
    near: 0x5f8f70,
    ledgeTop: 0x7fbe5e,
    ledgeBody: 0x5d4a38,
    ledgeShade: 0x46382a,
    accent: 0xfff3a0,
    weather: 'petals',
    weatherColor: 0xf3f7c8,
    ambient: 0.012,
    wind: 0,
    set: 'Clover Set',
    ledgeTypes: ['normal'],
  },
  {
    id: 'pine',
    name: 'Pine Ridge',
    startM: 200,
    endM: 800,
    skyTop: 0x3e6f8f,
    skyBottom: 0xa7c6b1,
    sun: 0xf7e3b0,
    far: 0x6b8f7d,
    near: 0x3f6350,
    ledgeTop: 0x4f7c45,
    ledgeBody: 0x54442f,
    ledgeShade: 0x3b2f21,
    accent: 0xd8e9b4,
    weather: 'wind',
    weatherColor: 0xd8e9b4,
    ambient: 0.02,
    wind: 35,
    set: 'Timber Set',
    ledgeTypes: ['normal', 'normal', 'crumbly'],
  },
  {
    id: 'rock',
    name: 'The Rock',
    startM: 800,
    endM: 1700,
    skyTop: 0x4a5a70,
    skyBottom: 0xa9b4c0,
    sun: 0xf5e2b5,
    far: 0x66737f,
    near: 0x424c56,
    ledgeTop: 0x8a9098,
    ledgeBody: 0x565d66,
    ledgeShade: 0x3d434a,
    accent: 0xd3dbe4,
    weather: 'dust',
    weatherColor: 0xd3dbe4,
    ambient: 0.03,
    wind: 45,
    set: 'Scree Set',
    ledgeTypes: ['normal', 'crumbly', 'moving'],
  },
  {
    id: 'snow',
    name: 'Frostline',
    startM: 1700,
    endM: 2900,
    skyTop: 0x7898bf,
    skyBottom: 0xeaf3ff,
    sun: 0xffffff,
    far: 0xa9bbd1,
    near: 0x7d90a9,
    ledgeTop: 0xe9f6ff,
    ledgeBody: 0x7f8d9f,
    ledgeShade: 0x5f6b7b,
    accent: 0xffffff,
    weather: 'snow',
    weatherColor: 0xffffff,
    ambient: 0.045,
    wind: 60,
    set: 'Frost Set',
    ledgeTypes: ['normal', 'ice', 'moving'],
  },
  {
    id: 'needles',
    name: 'The Needles',
    startM: 2900,
    endM: 4400,
    skyTop: 0x263554,
    skyBottom: 0x7687ac,
    sun: 0xe8e6ff,
    far: 0x46556f,
    near: 0x2b364b,
    ledgeTop: 0x9aa7b8,
    ledgeBody: 0x434b5a,
    ledgeShade: 0x2e343f,
    accent: 0xbfd0f0,
    weather: 'snow',
    weatherColor: 0xcfd8ee,
    ambient: 0.05,
    wind: 75,
    set: 'Spire Set',
    ledgeTypes: ['normal', 'crumbly', 'ice'],
  },
  {
    id: 'crown',
    name: 'The Crown',
    startM: 4400,
    endM: Number.POSITIVE_INFINITY,
    skyTop: 0x121530,
    skyBottom: 0x493f78,
    sun: 0xffd9f2,
    far: 0x2a2c52,
    near: 0x1a1b31,
    ledgeTop: 0xd8d0ff,
    ledgeBody: 0x453f60,
    ledgeShade: 0x2e2a43,
    accent: 0xffd9f2,
    weather: 'sparks',
    weatherColor: 0xffd9f2,
    ambient: 0.03,
    wind: 55,
    set: 'Cloud Set',
    ledgeTypes: ['normal', 'ice', 'moving'],
  },
];

export const BIOME_BY_ID: Record<BiomeId, Biome> = BIOMES.reduce(
  (acc, b) => {
    acc[b.id] = b;
    return acc;
  },
  {} as Record<BiomeId, Biome>
);

export function biomeAtAltitude(altitudeM: number): Biome {
  for (const b of BIOMES) {
    if (altitudeM < b.endM) return b;
  }
  return BIOMES[BIOMES.length - 1];
}

export function biomeIndexAtAltitude(altitudeM: number): number {
  const b = biomeAtAltitude(altitudeM);
  return BIOMES.indexOf(b);
}

export function nextCampAltitude(altitudeM: number): number | null {
  const i = biomeIndexAtAltitude(altitudeM);
  const next = BIOMES[i];
  if (!next || !Number.isFinite(next.endM)) return null;
  return next.endM;
}
