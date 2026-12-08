import { SAFE_FALL_M } from '../constants';

/**
 * Fall damage in health points: free below the safe-fall threshold, then a
 * steep power curve capped at a lethal 100.
 */
export function fallDamage(fallM: number): number {
  const over = Math.max(0, fallM - SAFE_FALL_M);
  if (over <= 0) return 0;
  return Math.min(100, 8 * Math.pow(over / 10, 1.4));
}
