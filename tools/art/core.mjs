/**
 * Shared plumbing for the Goat Mountain art generator.
 *
 * Everything is Canvas 2D raster output: no SVG, no inline vector art.
 * Modules under tools/art/ import these helpers and register their bitmaps in
 * the shared manifest; tools/gen-art.mjs orchestrates the run.
 */
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

export const SCALE = 2;
export const ROOT = path.resolve('.');
export const OUT = path.join(ROOT, 'public');
export const ART_ROOT = path.join(OUT, 'art');
export const MANIFEST_PATH = path.join(ROOT, 'src/game/assets/manifest.json');

/** Painted head canvases, reused by the PWA icon. */
export const HEAD_CANVASES = new Map();

export const manifest = {
  images: [],
  skins: {},
  env: {
    sky: {},
    ledge: {},
    campFlag: {},
    campFire: [],
    ridge: {},
    weather: {},
  },
  ui: {},
};

/** Wipe the generated art tree. Called once before the orchestrated run. */
export function prepareOutput() {
  fs.rmSync(ART_ROOT, { recursive: true, force: true });
  fs.mkdirSync(ART_ROOT, { recursive: true });
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
}

export const addImage = (key, rel, w, h, scale = SCALE) => {
  manifest.images.push({ key, path: `/${rel}`, w, h, scale });
  return key;
};

export const saveCanvas = (c, rel) => {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, c.toBuffer('image/png'));
};

export const makeCanvas = (w, h, scale = SCALE) => {
  const c = createCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { c, ctx };
};

export const rngSeed = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const hexRgb = (hex) => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};

export const rgba = (hex, a = 1) => {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export const mix = (a, b, t) => {
  const [ar, ag, ab] = hexRgb(a);
  const [br, bg, bb] = hexRgb(b);
  const to = (n) => Math.round(n).toString(16).padStart(2, '0');
  return `#${to(lerp(ar, br, t))}${to(lerp(ag, bg, t))}${to(lerp(ab, bb, t))}`;
};

export function softShadow(ctx, color = 'rgba(35,28,22,0.34)', blur = 6, x = 0, y = 3) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = x;
  ctx.shadowOffsetY = y;
}

export function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

/** Soft brush dabs clipped to the current path. */
export function textureDabs(ctx, W, H, colors, seed, count = 80, alpha = 0.08) {
  const rand = rngSeed(seed);
  for (let i = 0; i < count; i += 1) {
    const x = rand() * W;
    const y = rand() * H;
    const rw = 2 + rand() * W * 0.16;
    const rh = 0.7 + rand() * 3.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 1.4);
    ctx.fillStyle = rgba(colors[Math.floor(rand() * colors.length)], alpha * (0.35 + rand()));
    ctx.beginPath();
    ctx.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function edge(ctx, color, width = 1.4, alpha = 0.35) {
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  ctx.stroke();
}

/**
 * Load an optional externally painted source plate (tools/art-source or
 * public/art-source). Returns null when absent so the procedural painter can
 * render a fallback. Plates are never written under public/art, so a
 * regeneration cannot destroy source artwork.
 */
export function loadSourcePlate(rel) {
  const candidates = [
    path.join(ROOT, 'tools/art-source', rel),
    path.join(ROOT, 'art-source', rel),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      return { path: file, buffer: fs.readFileSync(file) };
    }
  }
  return null;
}

/** Draw a source plate into a design-sized canvas, cover-cropped. */
export async function drawSourcePlate(rel, w, h, scale = SCALE) {
  const plate = loadSourcePlate(rel);
  if (!plate) return null;
  const { loadImage } = await import('@napi-rs/canvas');
  const img = await loadImage(plate.buffer);
  const c = createCanvas(Math.round(w * scale), Math.round(h * scale));
  const ctx = c.getContext('2d');
  const cover = Math.max((w * scale) / img.width, (h * scale) / img.height);
  const dw = img.width * cover;
  const dh = img.height * cover;
  ctx.drawImage(img, ((w * scale) - dw) / 2, ((h * scale) - dh) / 2, dw, dh);
  return c;
}

/**
 * If a painted source plate exists for `rel`, publish it as the final asset and
 * return true. Otherwise return false so the caller can paint a procedural
 * fallback. This is the seam for hand-painted / AI-generated scenery.
 */
export async function savePlateIfPresent(rel, w, h, key, outRel, scale = SCALE) {
  const c = await drawSourcePlate(rel, w, h, scale);
  if (!c) return false;
  addImage(key, outRel, w, h, scale);
  saveCanvas(c, outRel);
  return true;
}
