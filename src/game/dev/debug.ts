import type { LedgeGenerator } from '../systems/LedgeGenerator';
import type { LedgeDef } from '../types';

/** Dev shortcuts live behind ?debug so players never see them. */
export function hasDebugParam(): boolean {
  return (
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).has('debug')
  );
}

/** The camp number from ?debug&camp=N, or 0 when absent/unparseable. */
export function debugCampIndex(): number {
  const camp = Number(new URLSearchParams(window.location.search).get('camp'));
  return Number.isFinite(camp) ? Math.floor(camp) : 0;
}

/** Highest (smallest topY) unbroken ledge passing an optional filter. */
export function highestLedge(
  gen: LedgeGenerator,
  filter?: (l: LedgeDef) => boolean
): LedgeDef | null {
  let best: LedgeDef | null = null;
  for (const l of gen.ledges) {
    if (l.broken) continue;
    if (filter && !filter(l)) continue;
    if (!best || l.topY < best.topY) best = l;
  }
  return best;
}
