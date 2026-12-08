import { describe, expect, it } from 'vitest';
import { isReachable } from './ballistics';

describe('isReachable', () => {
  it('accepts a short hop straight up', () => {
    // 10 m above, same column.
    expect(isReachable(360, -100, 360, -200)).toBe(true);
  });

  it('accepts a moderate diagonal hop', () => {
    expect(isReachable(360, -100, 480, -180)).toBe(true);
  });

  it('rejects a ledge far beyond the launch budget', () => {
    // 260 m up and 500 px across: no sampled arc fits.
    expect(isReachable(100, -100, 600, -2700)).toBe(false);
  });

  it('honours a reduced speed budget', () => {
    const reachable = isReachable(360, -100, 360, -200);
    const strstrained = isReachable(360, -100, 360, -200, 0.5, 1000);
    expect(reachable).toBe(true);
    expect(strstrained).toBe(false);
  });

  it('never accepts a target that needs no upward launch at all', () => {
    // Directly below and far out: every arc either misses or exceeds budget.
    expect(isReachable(360, -1000, 1900, -600)).toBe(false);
  });
});
