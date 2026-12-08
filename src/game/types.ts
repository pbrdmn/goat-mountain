export type BiomeId = 'meadow' | 'pine' | 'rock' | 'snow' | 'needles' | 'crown';

export type LedgeType =
  | 'normal'
  | 'crumbly'
  | 'ice'
  | 'moving'
  | 'camp'
  | 'ground';

export type WeatherKind = 'petals' | 'wind' | 'dust' | 'snow' | 'sparks';

export interface Biome {
  id: BiomeId;
  name: string;
  /** Flavour line shown under the banner when the biome starts. */
  subtitle: string;
  startM: number;
  endM: number;
  skyTop: number;
  skyBottom: number;
  sun: number;
  far: number;
  near: number;
  accent: number;
  weather: WeatherKind;
  weatherColor: number;
  ambient: number;
  wind: number;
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
