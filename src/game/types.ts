export type BiomeId = 'meadow' | 'pine' | 'rock' | 'snow' | 'needles' | 'crown';

export type LedgeType =
  | 'normal'
  | 'crumbly'
  | 'ice'
  | 'moving'
  | 'spring'
  | 'camp'
  | 'rescue'
  | 'cache'
  | 'ground';

export type WeatherKind = 'petals' | 'wind' | 'dust' | 'snow' | 'sparks';

export interface Biome {
  id: BiomeId;
  name: string;
  startM: number;
  endM: number;
  skyTop: number;
  skyBottom: number;
  sun: number;
  far: number;
  near: number;
  ledgeTop: number;
  ledgeBody: number;
  ledgeShade: number;
  accent: number;
  weather: WeatherKind;
  weatherColor: number;
  ambient: number;
  wind: number;
  set: string;
  ledgeTypes: LedgeType[];
}

export interface LedgeDef {
  id: number;
  x: number;
  topY: number;
  width: number;
  type: LedgeType;
  biomeId: BiomeId;
  campIndex?: number;
  campUsed?: boolean;
  rescueId?: string;
  rescueUsed?: boolean;
  cacheId?: string;
  broken?: boolean;
  crumbleT?: number;
  movePhase?: number;
  baseX?: number;
}

export interface Checkpoint {
  campIndex: number;
  altitude: number;
  biomeIndex: number;
}
