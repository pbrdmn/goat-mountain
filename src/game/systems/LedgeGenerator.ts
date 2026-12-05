import {
  GAME_WIDTH,
  PPM,
  START_LEDGE_WIDTH,
  START_LEDGE_X,
  START_LEDGE_Y,
  WORLD_LEFT,
  WORLD_RIGHT,
} from '../constants';
import { BIOMES, biomeAtAltitude } from '../data/biomes';
import { CACHE_PLAN } from '../data/gear';
import { RESCUE_GOATS } from '../data/goats';
import type { LedgeDef, LedgeType } from '../types';
import { isReachable } from '../util/ballistics';
import { RNG } from '../util/rng';

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/**
 * Generates a deterministic, always-reachable staircase of ledges.
 * Seed + call order fully define the mountain, which lets camps act as
 * save points without persisting the whole ledge list.
 */
export class LedgeGenerator {
  readonly rng: RNG;
  readonly ledges: LedgeDef[] = [];

  private nextId = 1;
  private highest: LedgeDef;
  private nextCampIndex = 1;
  private campsPlaced = 0;
  private nextRescueIndex = 0;
  private cachesPlaced = new Set<string>();
  private readonly cachePlan: Map<string, string>;

  constructor(seed: number, cachePlan: Map<string, string> = new Map()) {
    this.cachePlan = cachePlan;
    this.rng = new RNG(seed);

    const ground: LedgeDef = {
      id: this.nextId++,
      x: GAME_WIDTH / 2,
      topY: 0,
      width: GAME_WIDTH + 260,
      type: 'ground',
      biomeId: 'meadow',
    };

    const start: LedgeDef = {
      id: this.nextId++,
      x: START_LEDGE_X,
      topY: START_LEDGE_Y,
      width: START_LEDGE_WIDTH,
      type: 'normal',
      biomeId: 'meadow',
    };

    this.ledges.push(ground, start);
    this.highest = start;
  }

  /** New runs begin on the connected ground at 0 m. */
  get startLedge(): LedgeDef {
    return this.ledges[0];
  }

  /** Next biome boundary that will become a camp, in metres. */
  get nextCampAltitude(): number | null {
    if (this.nextCampIndex > BIOMES.length - 1) return null;
    return BIOMES[this.nextCampIndex - 1].endM;
  }

  get campsReached(): number {
    return this.campsPlaced;
  }

  ensureAhead(goatY: number, lookAheadPx = 3000): void {
    let guard = 0;
    while (this.highest.topY > goatY - lookAheadPx && guard < 120) {
      this.generateNext();
      guard += 1;
    }
  }

  generateUntilCamp(campIndex: number): LedgeDef | null {
    let guard = 0;
    while (this.campsPlaced < campIndex && guard < 400) {
      this.generateNext();
      guard += 1;
    }
    return this.findCamp(campIndex);
  }

  findCamp(campIndex: number): LedgeDef | null {
    return this.ledges.find((l) => l.campIndex === campIndex && !l.broken) ?? null;
  }

  private generateNext(): void {
    const prev = this.highest;
    const prevAltM = -prev.topY / PPM;
    const prevBiome = biomeAtAltitude(prevAltM);
    const prevBiomeIndex = BIOMES.indexOf(prevBiome);
    const prevBiomeSpan = prevBiome.endM - prevBiome.startM;
    const prevBiomeProgress =
      Number.isFinite(prevBiomeSpan) && prevBiomeSpan > 0
        ? clamp((prevAltM - prevBiome.startM) / prevBiomeSpan, 0, 1)
        : 0;
    const difficulty = clamp(
      (prevBiomeIndex + prevBiomeProgress) / (BIOMES.length - 1),
      0,
      1
    );

    const boundary =
      this.nextCampIndex <= BIOMES.length - 1 ? BIOMES[this.nextCampIndex - 1].endM : Infinity;

    let width = clamp(this.rng.range(150, 205) - difficulty * 78, 64, 215);
    let rise = this.rng.range(92, 132 + difficulty * 118);

    let offset = this.rng.range(-(92 + difficulty * 150), 92 + difficulty * 150);
    if (Math.abs(offset) < 58) {
      const sign = this.rng.chance(0.5) ? 1 : -1;
      offset = sign * this.rng.range(58, 92 + difficulty * 150);
    }
    let x = clamp(prev.x + offset, WORLD_LEFT + width / 2, WORLD_RIGHT - width / 2);

    const nextAltM = prevAltM + rise / PPM;
    const placeCamp =
      this.nextCampIndex <= BIOMES.length - 1 && nextAltM >= boundary;
    let campIndex: number | undefined;
    let rescueId: string | undefined;
    let cacheId: string | undefined;

    if (placeCamp) {
      width = 300;
      x = clamp(prev.x + this.rng.range(-90, 90), 160, GAME_WIDTH - 160);
      campIndex = this.nextCampIndex;
      this.nextCampIndex += 1;
      this.campsPlaced += 1;
    } else {
      const rescue = RESCUE_GOATS[this.nextRescueIndex];
      if (rescue && nextAltM >= rescue.rescueAtM) {
        rescueId = rescue.id;
        this.nextRescueIndex += 1;
        width = Math.max(width, 240);
        x = clamp(x, WORLD_LEFT + width / 2, WORLD_RIGHT - width / 2);
      } else {
        // One chest per biome: the first free ledge past the biome's mid-span
        // that the run's plan gives it.
        const nextBiomeId = biomeAtAltitude(-nextAltM / PPM).id;
        const target = CACHE_PLAN.find((c) => c.biomeId === nextBiomeId);
        const itemId = this.cachePlan.get(nextBiomeId);
        if (
          target &&
          itemId &&
          !this.cachesPlaced.has(nextBiomeId) &&
          nextAltM >= target.altitude
        ) {
          cacheId = itemId;
          this.cachesPlaced.add(nextBiomeId);
          width = Math.max(width, 220);
          x = clamp(x, WORLD_LEFT + width / 2, WORLD_RIGHT - width / 2);
        }
      }
    }

    let topY = prev.topY - rise;
    let candidate: LedgeDef = {
      id: this.nextId++,
      x,
      topY,
      width,
      type: 'normal',
      biomeId: biomeAtAltitude(-topY / PPM).id,
      campIndex,
    };

    // Pull the candidate in until a legal launch arc exists.
    let tries = 0;
    while (!isReachable(prev.x, prev.topY, candidate.x, candidate.topY) && tries < 24) {
      tries += 1;
      rise = Math.max(72, rise * 0.88);
      const maxOffset = (92 + difficulty * 150) * Math.max(0.15, 1 - tries / 22);
      const dx = clamp(candidate.x - prev.x, -maxOffset, maxOffset);
      x = clamp(prev.x + dx, WORLD_LEFT + width / 2, WORLD_RIGHT - width / 2);
      topY = prev.topY - rise;
      candidate.x = x;
      candidate.topY = topY;
    }

    if (!isReachable(prev.x, prev.topY, candidate.x, candidate.topY)) {
      candidate.x = clamp(prev.x, WORLD_LEFT + width / 2, WORLD_RIGHT - width / 2);
      candidate.topY = prev.topY - 78;
    }

    const biome = biomeAtAltitude(-candidate.topY / PPM);
    candidate.biomeId = biome.id;

    if (campIndex !== undefined) {
      candidate.type = 'camp';
    } else if (rescueId) {
      candidate.type = 'rescue';
      candidate.rescueId = rescueId;
    } else if (cacheId) {
      candidate.type = 'cache';
      candidate.cacheId = cacheId;
    } else if (this.ledges.length < 6) {
      candidate.type = 'normal';
    } else {
      candidate.type = this.pickLedgeType(biome.ledgeTypes);
    }

    if (candidate.type === 'moving') {
      candidate.baseX = candidate.x;
      candidate.movePhase = this.rng.range(0, Math.PI * 2);
    }

    this.ledges.push(candidate);
    this.highest = candidate;
  }

  private pickLedgeType(types: LedgeType[]): LedgeType {
    if (!types.length) return 'normal';
    return this.rng.pick(types);
  }
}
