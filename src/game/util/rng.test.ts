import { describe, expect, it } from 'vitest';
import { RNG } from './rng';

describe('RNG', () => {
  it('is deterministic for a seed', () => {
    const a = new RNG(1234);
    const b = new RNG(1234);
    for (let i = 0; i < 100; i += 1) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('stays in [0, 1)', () => {
    const rng = new RNG(7);
    for (let i = 0; i < 1000; i += 1) {
      const v = rng.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('range() respects its bounds', () => {
    const rng = new RNG(99);
    for (let i = 0; i < 200; i += 1) {
      const v = rng.range(-5, 5);
      expect(v).toBeGreaterThanOrEqual(-5);
      expect(v).toBeLessThanOrEqual(5);
    }
  });

  it('pick() only returns members', () => {
    const rng = new RNG(3);
    const items = ['a', 'b', 'c'];
    for (let i = 0; i < 50; i += 1) {
      expect(items).toContain(rng.pick(items));
    }
  });

  it('chance() roughly honours its probability', () => {
    const rng = new RNG(11);
    let hits = 0;
    const trials = 2000;
    for (let i = 0; i < trials; i += 1) {
      if (rng.chance(0.25)) hits += 1;
    }
    expect(hits / trials).toBeCloseTo(0.25, 1);
  });
});
