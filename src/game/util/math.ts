/** Tiny numeric helpers shared across systems and the goat rigs. */

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

/** Lerp with the interpolation factor clamped to [0, 1]. */
export const lerp = (a: number, b: number, t: number): number =>
  a + (b - a) * clamp(t, 0, 1);
