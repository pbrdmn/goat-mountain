import { describe, expect, it } from 'vitest';
import { BIOMES } from '../data/biomes';
import { isReachable } from '../util/ballistics';
import { LedgeGenerator } from './LedgeGenerator';

describe('LedgeGenerator', () => {
  it('starts on connected ground with a first floating ledge', () => {
    const gen = new LedgeGenerator(42);
    const [ground, start] = gen.ledges;
    expect(ground.type).toBe('ground');
    expect(start.type).toBe('normal');
    expect(start.topY).toBeLessThan(ground.topY);
  });

  it('keeps the opening ledges hazard-free', () => {
    const gen = new LedgeGenerator(5);
    gen.ensureAhead(0, 3000);
    expect(gen.ledges[0].type).toBe('ground');
    for (const l of gen.ledges.slice(2, 6)) {
      expect(l.type).toBe('normal');
    }
  });

  it('generates a reachable staircase: every ledge launchable from the one below', () => {
    const gen = new LedgeGenerator(1234);
    gen.ensureAhead(0, 6000);
    expect(gen.ledges.length).toBeGreaterThan(20);
    for (let i = 1; i < gen.ledges.length; i += 1) {
      const from = gen.ledges[i - 1];
      const to = gen.ledges[i];
      expect(isReachable(from.x, from.topY, to.x, to.topY)).toBe(true);
    }
  });

  it('always climbs: each ledge sits above the one below', () => {
    const gen = new LedgeGenerator(88);
    gen.ensureAhead(0, 6000);
    for (let i = 1; i < gen.ledges.length; i += 1) {
      expect(gen.ledges[i].topY).toBeLessThan(gen.ledges[i - 1].topY);
    }
  });

  it('is deterministic: same seed, same mountain', () => {
    const a = new LedgeGenerator(777);
    const b = new LedgeGenerator(777);
    a.ensureAhead(0, 5000);
    b.ensureAhead(0, 5000);
    expect(a.ledges.length).toBe(b.ledges.length);
    for (let i = 0; i < a.ledges.length; i += 1) {
      expect(a.ledges[i]).toEqual(b.ledges[i]);
    }
  });

  it('places a camp at every biome boundary', () => {
    const gen = new LedgeGenerator(2024);
    gen.generateUntilCamp(BIOMES.length - 1);
    for (let i = 1; i < BIOMES.length; i += 1) {
      const camp = gen.findCamp(i);
      expect(camp).not.toBeNull();
      expect(camp!.type).toBe('camp');
      expect(camp!.campIndex).toBe(i);
    }
  });

  it('gives moving ledges a base position and phase to oscillate around', () => {
    const gen = new LedgeGenerator(31337);
    gen.ensureAhead(0, 12000);
    const moving = gen.ledges.filter((l) => l.type === 'moving');
    expect(moving.length).toBeGreaterThan(0);
    for (const l of moving) {
      expect(l.baseX).toBeDefined();
      expect(l.movePhase).toBeDefined();
    }
  });
});
