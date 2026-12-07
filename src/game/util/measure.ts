/**
 * Runtime texture probes. Contact geometry (ledge surface line, goat foot
 * span) is derived from the actual painted pixels instead of hard-coded
 * constants, so art changes can never silently break alignment.
 */
import type Phaser from 'phaser';

interface Probe {
  w: number;
  h: number;
  /** First row with any painted pixel (includes stray blades). */
  top: number;
  /** First row painted across most of the width (the solid cap / slab top). */
  topWide: number;
  bottom: number;
}

const cache = new Map<string, Probe>();

function probe(scene: Phaser.Scene, key: string): Probe | null {
  const hit = cache.get(key);
  if (hit) return hit;
  const tex = scene.textures.get(key);
  const src = tex?.getSourceImage() as
    | HTMLImageElement
    | HTMLCanvasElement
    | undefined;
  if (!src || typeof document === 'undefined') return null;
  const w = src.width;
  const h = src.height;
  if (!w || !h) return null;
  try {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(src, 0, 0);
    const data = ctx.getImageData(0, 0, w, h).data;
    let top = -1;
    let topWide = -1;
    let bottom = -1;
    for (let y = 0; y < h; y += 1) {
      let opaque = 0;
      for (let x = 0; x < w; x += 2) {
        if (data[(y * w + x) * 4 + 3] > 8) opaque += 1;
      }
      if (opaque > 0) {
        if (top < 0) top = y;
        bottom = y;
      }
      if (topWide < 0 && opaque >= w / 4) topWide = y;
    }
    const found = { w, h, top, topWide, bottom };
    cache.set(key, found);
    return found;
  } catch {
    return null;
  }
}

/** First row containing painted pixels (the ledge cap top). */
export function measureTop(scene: Phaser.Scene, key: string): Probe | null {
  const p = probe(scene, key);
  return p && p.top >= 0 ? p : null;
}

/**
 * Transparent rows below the last painted pixel — the clipper's padding under
 * a pose's hooves. Goat sprites shift down by this so hooves meet the ground.
 */
export function measureFootGap(scene: Phaser.Scene, key: string): number {
  const p = probe(scene, key);
  return p ? Math.max(0, p.h - 1 - p.bottom) : 0;
}
