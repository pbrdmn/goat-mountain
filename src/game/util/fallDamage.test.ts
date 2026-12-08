import { describe, expect, it } from 'vitest';
import { SAFE_FALL_M } from '../constants';
import { fallDamage } from './fallDamage';

describe('fallDamage', () => {
  it('is free below the safe-fall threshold', () => {
    expect(fallDamage(0)).toBe(0);
    expect(fallDamage(SAFE_FALL_M)).toBe(0);
    expect(fallDamage(SAFE_FALL_M - 0.1)).toBe(0);
  });

  it('grows with distance past the threshold', () => {
    const near = fallDamage(SAFE_FALL_M + 5);
    const far = fallDamage(SAFE_FALL_M + 20);
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThan(near);
  });

  it('matches the published curve at one doubling', () => {
    // over = 10 m -> 8 * (10/10)^1.4 = 8
    expect(fallDamage(SAFE_FALL_M + 10)).toBeCloseTo(8, 5);
  });

  it('never exceeds the lethal cap', () => {
    expect(fallDamage(1000)).toBe(100);
  });

  it('stays finite and within [0, 100] for any input', () => {
    for (const m of [0, 1, 15, 100, 1e6]) {
      const d = fallDamage(m);
      expect(Number.isFinite(d)).toBe(true);
      expect(d).toBeGreaterThanOrEqual(0);
      expect(d).toBeLessThanOrEqual(100);
    }
  });
});
