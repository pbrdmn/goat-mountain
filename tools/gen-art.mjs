/**
 * Goat Mountain raster art generator.
 *
 * Produces every in-game bitmap under public/art/ plus the manifest that
 * BootScene uses to preload them. Everything here is Canvas 2D raster output:
 * no SVG, no inline vector art. Re-run with `npm run art`.
 */
import { createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const SCALE = 2;
const ROOT = path.resolve('.');
const OUT = path.join(ROOT, 'public');
const MANIFEST_PATH = path.join(ROOT, 'src/game/assets/manifest.json');

const HEAD_CANVASES = new Map();
const manifest = {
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

fs.rmSync(path.join(OUT, 'art'), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'art'), { recursive: true });
fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });

const addImage = (key, rel, w, h, scale = SCALE) => {
  manifest.images.push({ key, path: `/${rel}`, w, h, scale });
  return key;
};

const saveCanvas = (c, rel) => {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, c.toBuffer('image/png'));
};

const makeCanvas = (w, h, scale = SCALE) => {
  const c = createCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { c, ctx };
};

const rngSeed = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const hexRgb = (hex) => {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};
const rgba = (hex, a = 1) => {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};
const mix = (a, b, t) => {
  const [ar, ag, ab] = hexRgb(a);
  const [br, bg, bb] = hexRgb(b);
  return `rgb(${Math.round(lerp(ar, br, t))},${Math.round(lerp(ag, bg, t))},${Math.round(lerp(ab, bb, t))})`;
};

function softShadow(ctx, color = 'rgba(35,28,22,0.34)', blur = 6, x = 0, y = 3) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = x;
  ctx.shadowOffsetY = y;
}
function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

/** Soft brush dabs clipped to the current path. */
function textureDabs(ctx, W, H, colors, seed, count = 80, alpha = 0.08) {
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

function edge(ctx, color, width = 1.4, alpha = 0.35) {
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  ctx.stroke();
}

/* ------------------------------------------------------------------------- */
/* Goat definitions                                                          */
/* ------------------------------------------------------------------------- */

const GOATS = [
  {
    id: 'bramble',
    name: 'Bramble',
    scarf: '#c9524f',
    body: { w: 60, h: 46 },
    head: { w: 74, h: 74 },
    leg: { w: 18, h: 26 },
    tail: { w: 28, h: 20 },
    coat: { base: '#fff6e4', light: '#fffdf4', dark: '#e4d0b4', belly: '#f8e8cc', shade: '#b99a78', horn: '#a97145', hornDark: '#7d4d2c', hoof: '#5a3b28' },
    horn: 'short',
    ear: 1.3,
    beard: 1.0,
    fluff: 0.6,
    weight: 1.0,
  },
  {
    id: 'pip',
    name: 'Pip',
    scarf: '#4f9ec9',
    body: { w: 54, h: 40 },
    head: { w: 70, h: 70 },
    leg: { w: 16, h: 28 },
    tail: { w: 26, h: 18 },
    coat: { base: '#fdf4e4', light: '#fffdf5', dark: '#e2d2bb', belly: '#f7e8d0', shade: '#b49d82', horn: '#b98a5a', hornDark: '#8a5c35', hoof: '#4e3a2c' },
    horn: 'pip',
    ear: 1.25,
    beard: 0.7,
    fluff: 0.5,
    weight: 0.72,
  },
  {
    id: 'boulder',
    name: 'Boulder',
    scarf: '#b07a3f',
    body: { w: 80, h: 58 },
    head: { w: 86, h: 86 },
    leg: { w: 22, h: 24 },
    tail: { w: 30, h: 22 },
    coat: { base: '#756150', light: '#9a836b', dark: '#4e4035', belly: '#8d765f', shade: '#382d25', horn: '#8a5a3a', hornDark: '#5d3723', hoof: '#2d2621' },
    horn: 'boulder',
    ear: 0.95,
    beard: 1.55,
    fluff: 0.8,
    weight: 1.55,
  },
  {
    id: 'nimbus',
    name: 'Nimbus',
    scarf: '#b08ad6',
    body: { w: 68, h: 52 },
    head: { w: 80, h: 80 },
    leg: { w: 19, h: 26 },
    tail: { w: 34, h: 26 },
    coat: { base: '#d2c9da', light: '#efe9f4', dark: '#a99fb4', belly: '#e4dcea', shade: '#897d98', horn: '#c7a97a', hornDark: '#95744e', hoof: '#453e4a' },
    horn: 'swept',
    ear: 1.0,
    beard: 1.1,
    fluff: 1.35,
    weight: 1.1,
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    scarf: '#6fbf9a',
    body: { w: 60, h: 44 },
    head: { w: 78, h: 78 },
    leg: { w: 18, h: 28 },
    tail: { w: 30, h: 20 },
    coat: { base: '#9eab96', light: '#d0d9c4', dark: '#74816d', belly: '#b7c1ac', shade: '#56614d', horn: '#b7a07a', hornDark: '#8a7050', hoof: '#3f4339' },
    horn: 'zephyr',
    ear: 1.0,
    beard: 1.3,
    fluff: 0.9,
    weight: 0.95,
  },
  {
    id: 'ibex',
    name: 'Ibex',
    scarf: '#d8a34f',
    body: { w: 66, h: 52 },
    head: { w: 86, h: 96 },
    leg: { w: 19, h: 30 },
    tail: { w: 30, h: 20 },
    coat: { base: '#b58d63', light: '#e0be92', dark: '#8a6946', belly: '#cfa97b', shade: '#6a4e34', horn: '#a8794f', hornDark: '#74502f', hoof: '#3a332b' },
    horn: 'ibex',
    ear: 1.05,
    beard: 1.8,
    fluff: 0.7,
    weight: 1.2,
  },
];

/* ------------------------------------------------------------------------- */
/* Goat parts                                                                */
/* ------------------------------------------------------------------------- */

function drawBody(def) {
  const W = def.body.w;
  const H = def.body.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.58);
  ctx.bezierCurveTo(W * 0.06, H * 0.38, W * 0.20, H * 0.15, W * 0.45, H * 0.11);
  ctx.bezierCurveTo(W * 0.65, H * 0.07, W * 0.79, H * 0.14, W * 0.88, H * 0.29);
  ctx.bezierCurveTo(W * 0.98, H * 0.44, W * 0.99, H * 0.63, W * 0.91, H * 0.78);
  ctx.bezierCurveTo(W * 0.84, H * 0.94, W * 0.66, H * 0.97, W * 0.50, H * 0.95);
  ctx.bezierCurveTo(W * 0.30, H * 0.97, W * 0.15, H * 0.89, W * 0.11, H * 0.78);
  ctx.bezierCurveTo(W * 0.07, H * 0.71, W * 0.08, H * 0.64, W * 0.08, H * 0.58);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, H * 0.06, 0, H * 0.98);
  g.addColorStop(0, coat.light);
  g.addColorStop(0.28, coat.base);
  g.addColorStop(0.72, coat.base);
  g.addColorStop(1, coat.dark);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  textureDabs(ctx, W, H, [coat.light, coat.dark, coat.belly], 101 + W, 90, 0.075);

  // Belly and shoulder masses.
  ctx.fillStyle = rgba(coat.belly, 0.62);
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.74, W * 0.33, H * 0.19, 0.02, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(coat.shade, 0.18);
  ctx.beginPath();
  ctx.ellipse(W * 0.24, H * 0.50, W * 0.18, H * 0.30, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(coat.light, 0.24);
  ctx.beginPath();
  ctx.ellipse(W * 0.68, H * 0.28, W * 0.24, H * 0.18, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Back highlight.
  ctx.fillStyle = rgba(coat.light, 0.32);
  ctx.beginPath();
  ctx.ellipse(W * 0.50, H * 0.15, W * 0.33, H * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shaggy underside.
  const rand = rngSeed(404 + W);
  for (let i = 0; i < 34; i += 1) {
    const x = rand() * W;
    const y = H * (0.72 + rand() * 0.23);
    ctx.strokeStyle = rgba(rand() > 0.45 ? coat.light : coat.dark, 0.2);
    ctx.lineWidth = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y + 2.5, x + 4 + rand() * 5, y + 1);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.58);
  ctx.bezierCurveTo(W * 0.06, H * 0.38, W * 0.20, H * 0.15, W * 0.45, H * 0.11);
  ctx.bezierCurveTo(W * 0.65, H * 0.07, W * 0.79, H * 0.14, W * 0.88, H * 0.29);
  ctx.bezierCurveTo(W * 0.98, H * 0.44, W * 0.99, H * 0.63, W * 0.91, H * 0.78);
  ctx.bezierCurveTo(W * 0.84, H * 0.94, W * 0.66, H * 0.97, W * 0.50, H * 0.95);
  ctx.bezierCurveTo(W * 0.30, H * 0.97, W * 0.15, H * 0.89, W * 0.11, H * 0.78);
  edge(ctx, coat.shade, 1.35, 0.34);

  // Rump tuft.
  ctx.fillStyle = rgba(coat.dark, 0.8);
  ctx.beginPath();
  ctx.ellipse(W * 0.075, H * 0.54, 2.8, 1.7, -0.3, 0, Math.PI * 2);
  ctx.fill();

  const key = `goat-${def.id}-body`;
  addImage(key, `art/goats/${def.id}-body.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-body.png`);
  return { key, c, w: W, h: H };
}

const HORN_SHAPES = {
  short: [
    [0.45, 0.25, 0.45, 0.12, 0.37, 0.04, 0.25, 0.045],
    [0.55, 0.24, 0.60, 0.11, 0.50, 0.03, 0.38, 0.025],
  ],
  pip: [
    [0.46, 0.24, 0.46, 0.13, 0.39, 0.05, 0.30, 0.05],
    [0.56, 0.23, 0.60, 0.12, 0.52, 0.04, 0.43, 0.035],
  ],
  boulder: [
    [0.46, 0.26, 0.48, 0.10, 0.33, 0.02, 0.20, 0.10],
    [0.57, 0.25, 0.63, 0.09, 0.50, 0.02, 0.37, 0.06],
  ],
  swept: [
    [0.46, 0.24, 0.43, 0.10, 0.29, 0.02, 0.16, 0.08],
    [0.56, 0.23, 0.58, 0.09, 0.45, 0.02, 0.32, 0.04],
  ],
  zephyr: [
    [0.46, 0.24, 0.44, 0.11, 0.34, 0.03, 0.22, 0.07],
    [0.56, 0.23, 0.58, 0.10, 0.48, 0.03, 0.37, 0.04],
  ],
  ibex: [
    [0.46, 0.25, 0.47, 0.06, 0.28, 0.00, 0.12, 0.13],
    [0.56, 0.24, 0.62, 0.05, 0.46, 0.00, 0.33, 0.04],
  ],
};

function hornShape(ctx, W, H, shape, width, near, coat) {
  const [x0, y0, cx1, cy1, cx2, cy2, x1, y1] = shape;
  const sx = (x) => x * W;
  const sy = (y) => y * H;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx(x0), sy(y0));
  ctx.bezierCurveTo(sx(cx1), sy(cy1), sx(cx2), sy(cy2), sx(x1), sy(y1));
  ctx.strokeStyle = 'rgba(55,34,20,0.68)';
  ctx.lineWidth = width + (near ? 3.2 : 2.4);
  ctx.stroke();
  ctx.strokeStyle = near ? coat.horn : coat.hornDark;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = near ? 'rgba(244,217,168,0.35)' : 'rgba(244,217,168,0.16)';
  ctx.lineWidth = Math.max(1, width * 0.26);
  ctx.stroke();

  // Ridges along the horn.
  for (let i = 1; i < 6; i += 1) {
    const t = i / 7;
    const mt = 1 - t;
    const x =
      mt * mt * mt * sx(x0) +
      3 * mt * mt * t * sx(cx1) +
      3 * mt * t * t * sx(cx2) +
      t * t * t * sx(x1);
    const y =
      mt * mt * mt * sy(y0) +
      3 * mt * mt * t * sy(cy1) +
      3 * mt * t * t * sy(cy2) +
      t * t * t * sy(y1);
    ctx.strokeStyle = near ? 'rgba(62,38,22,0.40)' : 'rgba(62,38,22,0.22)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.32, y - 0.4);
    ctx.lineTo(x + width * 0.34, y + 0.8);
    ctx.stroke();
  }
}

function drawHead(def) {
  const W = def.head.w;
  const H = def.head.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Short, thick neck: the head sits on the shoulders, not on a long stalk.
  ctx.beginPath();
  ctx.moveTo(W * 0.09, H * 1.00);
  ctx.bezierCurveTo(W * 0.11, H * 0.82, W * 0.19, H * 0.70, W * 0.31, H * 0.61);
  ctx.bezierCurveTo(W * 0.43, H * 0.54, W * 0.55, H * 0.55, W * 0.62, H * 0.62);
  ctx.bezierCurveTo(W * 0.55, H * 0.78, W * 0.50, H * 0.92, W * 0.48, H * 1.00);
  ctx.closePath();
  ctx.fillStyle = coat.base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = rgba(coat.dark, 0.22);
  ctx.fillRect(W * 0.09, H * 0.62, W * 0.20, H * 0.38);
  textureDabs(ctx, W, H, [coat.light, coat.dark], 210 + W, 24, 0.055);
  ctx.restore();
  edge(ctx, coat.shade, 1.1, 0.30);

  const farEar = (x, y, angle, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = alpha ? rgba(coat.dark, 0.95) : coat.base;
    ctx.beginPath();
    ctx.ellipse(0, 0, W * 0.145 * def.ear, H * 0.045 * def.ear, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha ? 'rgba(170,100,92,0.24)' : 'rgba(214,142,132,0.62)';
    ctx.beginPath();
    ctx.ellipse(0, 0, W * 0.095 * def.ear, H * 0.026 * def.ear, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(coat.shade, 0.38);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  };

  // Far ear and far horn sit behind the skull.
  farEar(W * 0.66, H * 0.37, 0.58, true);
  const shapes = HORN_SHAPES[def.horn] ?? HORN_SHAPES.short;
  hornShape(ctx, W, H, shapes[1], def.horn === 'boulder' ? 5.6 : 4.4, false, coat);

  // Round skull with a short, rounded muzzle.
  ctx.beginPath();
  ctx.moveTo(W * 0.24, H * 0.56);
  ctx.bezierCurveTo(W * 0.23, H * 0.35, W * 0.34, H * 0.22, W * 0.50, H * 0.22);
  ctx.bezierCurveTo(W * 0.65, H * 0.22, W * 0.72, H * 0.31, W * 0.76, H * 0.40);
  ctx.bezierCurveTo(W * 0.86, H * 0.42, W * 0.92, H * 0.48, W * 0.91, H * 0.55);
  ctx.bezierCurveTo(W * 0.90, H * 0.62, W * 0.82, H * 0.66, W * 0.74, H * 0.64);
  ctx.bezierCurveTo(W * 0.68, H * 0.72, W * 0.58, H * 0.72, W * 0.51, H * 0.68);
  ctx.bezierCurveTo(W * 0.38, H * 0.70, W * 0.27, H * 0.64, W * 0.24, H * 0.56);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  const hg = ctx.createLinearGradient(0, H * 0.20, 0, H * 0.72);
  hg.addColorStop(0, coat.light);
  hg.addColorStop(0.42, coat.base);
  hg.addColorStop(1, coat.dark);
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, W, H);
  textureDabs(ctx, W, H, [coat.light, coat.dark, coat.belly], 311 + H, 30, 0.055);

  // Short muzzle wash.
  ctx.fillStyle = rgba(coat.belly, 0.82);
  ctx.beginPath();
  ctx.ellipse(W * 0.78, H * 0.53, W * 0.115, H * 0.085, -0.05, 0, Math.PI * 2);
  ctx.fill();

  if (def.id === 'ibex' || def.id === 'boulder') {
    ctx.fillStyle = rgba(coat.shade, 0.18);
    ctx.beginPath();
    ctx.ellipse(W * 0.60, H * 0.44, W * 0.12, H * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheek highlight.
  ctx.fillStyle = rgba(coat.light, 0.24);
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.39, W * 0.10, H * 0.07, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(W * 0.24, H * 0.56);
  ctx.bezierCurveTo(W * 0.23, H * 0.35, W * 0.34, H * 0.22, W * 0.50, H * 0.22);
  ctx.bezierCurveTo(W * 0.65, H * 0.22, W * 0.72, H * 0.31, W * 0.76, H * 0.40);
  ctx.bezierCurveTo(W * 0.86, H * 0.42, W * 0.92, H * 0.48, W * 0.91, H * 0.55);
  ctx.bezierCurveTo(W * 0.90, H * 0.62, W * 0.82, H * 0.66, W * 0.74, H * 0.64);
  ctx.bezierCurveTo(W * 0.68, H * 0.72, W * 0.58, H * 0.72, W * 0.51, H * 0.68);
  ctx.bezierCurveTo(W * 0.38, H * 0.70, W * 0.27, H * 0.64, W * 0.24, H * 0.56);
  edge(ctx, coat.shade, 1.1, 0.32);

  // Near horn over the forehead.
  hornShape(ctx, W, H, shapes[0], def.horn === 'boulder' ? 7.0 : 5.4, true, coat);

  // Near ear, angled out and down.
  farEar(W * 0.29, H * 0.43, -0.52, false);

  // Forelock tuft between the horns.
  ctx.fillStyle = rgba(coat.light, 0.82);
  ctx.beginPath();
  ctx.moveTo(W * 0.46, H * 0.25);
  ctx.quadraticCurveTo(W * 0.50, H * 0.16, W * 0.57, H * 0.24);
  ctx.quadraticCurveTo(W * 0.51, H * 0.215, W * 0.46, H * 0.25);
  ctx.fill();

  // Large friendly eye.
  ctx.fillStyle = 'rgba(38,29,23,0.96)';
  ctx.beginPath();
  ctx.ellipse(W * 0.60, H * 0.405, W * 0.043, H * 0.032, -0.10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  ctx.beginPath();
  ctx.arc(W * 0.613, H * 0.394, W * 0.0125, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(W * 0.588, H * 0.414, W * 0.0055, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,35,0.30)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W * 0.555, H * 0.365);
  ctx.quadraticCurveTo(W * 0.60, H * 0.348, W * 0.648, H * 0.368);
  ctx.stroke();

  // Cheek blush.
  ctx.fillStyle = 'rgba(224,150,130,0.15)';
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.49, W * 0.065, H * 0.034, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Short pink nose and a gentle smile.
  ctx.fillStyle = 'rgba(207,143,132,0.94)';
  ctx.beginPath();
  ctx.ellipse(W * 0.885, H * 0.525, W * 0.030, H * 0.023, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(80,52,40,0.70)';
  ctx.beginPath();
  ctx.ellipse(W * 0.883, H * 0.528, W * 0.010, H * 0.007, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,43,31,0.52)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W * 0.78, H * 0.60);
  ctx.quadraticCurveTo(W * 0.84, H * 0.625, W * 0.892, H * 0.575);
  ctx.stroke();

  // Long cream beard.
  ctx.save();
  ctx.translate(W * 0.62, H * 0.64);
  ctx.rotate(0.18);
  const bw = W * 0.085;
  const bh = H * 0.26 * def.beard;
  ctx.fillStyle = rgba(coat.light, 0.99);
  ctx.beginPath();
  ctx.moveTo(-bw, 0);
  ctx.quadraticCurveTo(-bw * 0.95, bh * 0.55, -bw * 0.10, bh);
  ctx.quadraticCurveTo(bw * 0.52, bh * 0.52, bw, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(coat.shade, 0.35);
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.strokeStyle = rgba(coat.dark, 0.30);
  ctx.beginPath();
  ctx.moveTo(-bw * 0.35, bh * 0.18);
  ctx.lineTo(-bw * 0.18, bh * 0.72);
  ctx.moveTo(bw * 0.25, bh * 0.20);
  ctx.lineTo(bw * 0.12, bh * 0.62);
  ctx.stroke();
  ctx.restore();

  const key = `goat-${def.id}-head`;
  addImage(key, `art/goats/${def.id}-head.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-head.png`);
  return { key, c, w: W, h: H };
}

function drawLeg(def) {
  const W = def.leg.w;
  const H = def.leg.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  ctx.beginPath();
  ctx.moveTo(W * 0.50, H * 0.05);
  ctx.bezierCurveTo(W * 0.30, H * 0.08, W * 0.28, H * 0.30, W * 0.35, H * 0.55);
  ctx.bezierCurveTo(W * 0.39, H * 0.70, W * 0.41, H * 0.80, W * 0.40, H * 0.86);
  ctx.lineTo(W * 0.60, H * 0.86);
  ctx.bezierCurveTo(W * 0.60, H * 0.76, W * 0.63, H * 0.64, W * 0.67, H * 0.52);
  ctx.bezierCurveTo(W * 0.73, H * 0.26, W * 0.68, H * 0.08, W * 0.50, H * 0.05);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(W * 0.28, 0, W * 0.72, 0);
  g.addColorStop(0, coat.dark);
  g.addColorStop(0.45, coat.base);
  g.addColorStop(1, coat.light);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  textureDabs(ctx, W, H, [coat.light, coat.dark], 66 + W, 16, 0.08);

  // Fetlock tuft.
  ctx.fillStyle = rgba(coat.light, 0.58);
  ctx.beginPath();
  ctx.ellipse(W * 0.46, H * 0.79, W * 0.19, H * 0.045, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Cloven hoof: two dark toes with a clear split.
  ctx.fillStyle = coat.hoof;
  ctx.beginPath();
  ctx.roundRect(W * 0.26, H * 0.79, W * 0.48, H * 0.20, H * 0.045);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(W * 0.30, H * 0.81, W * 0.16, H * 0.075, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,9,7,0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(W * 0.50, H * 0.815);
  ctx.lineTo(W * 0.50, H * 0.995);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(W * 0.50, H * 0.05);
  ctx.bezierCurveTo(W * 0.30, H * 0.08, W * 0.28, H * 0.30, W * 0.35, H * 0.55);
  ctx.bezierCurveTo(W * 0.39, H * 0.70, W * 0.41, H * 0.80, W * 0.40, H * 0.86);
  ctx.lineTo(W * 0.60, H * 0.86);
  ctx.bezierCurveTo(W * 0.60, H * 0.76, W * 0.63, H * 0.64, W * 0.67, H * 0.52);
  ctx.bezierCurveTo(W * 0.73, H * 0.26, W * 0.68, H * 0.08, W * 0.50, H * 0.05);
  edge(ctx, coat.shade, 0.9, 0.32);

  const key = `goat-${def.id}-leg`;
  addImage(key, `art/goats/${def.id}-leg.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-leg.png`);
  return { key, c, w: W, h: H };
}

function drawTail(def) {
  const W = def.tail.w;
  const H = def.tail.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  ctx.save();
  ctx.translate(W * 0.86, H * 0.48);
  ctx.rotate(-0.35);
  ctx.fillStyle = coat.dark;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-W * 0.30, -H * 0.20, -W * 0.68, -H * 0.10);
  ctx.quadraticCurveTo(-W * 0.88, H * 0.08, -W * 0.54, H * 0.22);
  ctx.quadraticCurveTo(-W * 0.24, H * 0.24, 0, 0);
  ctx.fill();
  ctx.fillStyle = rgba(coat.light, 0.45);
  ctx.beginPath();
  ctx.ellipse(-W * 0.46, -H * 0.02, W * 0.19, H * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const key = `goat-${def.id}-tail`;
  addImage(key, `art/goats/${def.id}-tail.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-tail.png`);
  return { key, c, w: W, h: H };
}

/* ------------------------------------------------------------------------- */
/* Shared gear overlays (neutral, tinted at runtime)                         */
/* ------------------------------------------------------------------------- */

function drawScarf() {
  const W = 50;
  const H = 36;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H * 0.34);
  ctx.fillStyle = '#f6efe2';
  ctx.beginPath();
  ctx.roundRect(-W * 0.32, -H * 0.14, W * 0.64, H * 0.24, H * 0.10);
  ctx.fill();
  ctx.fillStyle = '#e7dcc9';
  ctx.beginPath();
  ctx.moveTo(-W * 0.10, H * 0.04);
  ctx.quadraticCurveTo(-W * 0.18, H * 0.26, -W * 0.34, H * 0.48);
  ctx.quadraticCurveTo(-W * 0.02, H * 0.34, W * 0.08, H * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,65,48,0.22)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.08, W * 0.22, H * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  addImage('gear-scarf', 'art/gear/scarf.png', W, H);
  saveCanvas(c, 'art/gear/scarf.png');
}

function drawHat() {
  const W = 36;
  const H = 26;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H * 0.78);
  const g = ctx.createLinearGradient(0, -H * 0.55, 0, H * 0.2);
  g.addColorStop(0, '#fff9ec');
  g.addColorStop(1, '#dfd2bd');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.10, W * 0.30, H * 0.38, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2e7d4';
  ctx.beginPath();
  ctx.roundRect(-W * 0.40, -H * 0.10, W * 0.80, H * 0.17, H * 0.07);
  ctx.fill();
  ctx.strokeStyle = 'rgba(95,75,55,0.28)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,100,75,0.22)';
  ctx.beginPath();
  ctx.moveTo(-W * 0.11, -H * 0.38);
  ctx.quadraticCurveTo(-W * 0.05, -H * 0.16, -W * 0.10, 0);
  ctx.stroke();
  ctx.fillStyle = '#fff9ec';
  ctx.beginPath();
  ctx.arc(W * 0.22, -H * 0.50, H * 0.08, 0, Math.PI * 2);
  ctx.fill();
  addImage('gear-hat', 'art/gear/hat.png', W, H);
  saveCanvas(c, 'art/gear/hat.png');
}

function drawCape() {
  const W = 48;
  const H = 64;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H * 0.08);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#fff7e9');
  g.addColorStop(0.55, '#ece0cc');
  g.addColorStop(1, '#d4c3a9');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-W * 0.20, 0);
  ctx.bezierCurveTo(-W * 0.42, H * 0.30, -W * 0.50, H * 0.72, -W * 0.33, H * 0.95);
  ctx.quadraticCurveTo(0, H * 0.80, W * 0.31, H * 0.97);
  ctx.bezierCurveTo(W * 0.50, H * 0.70, W * 0.40, H * 0.30, W * 0.20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.28)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,95,65,0.18)';
  ctx.beginPath();
  ctx.moveTo(-W * 0.10, H * 0.08);
  ctx.quadraticCurveTo(-W * 0.19, H * 0.45, -W * 0.10, H * 0.84);
  ctx.moveTo(W * 0.08, H * 0.10);
  ctx.quadraticCurveTo(W * 0.15, H * 0.50, W * 0.06, H * 0.86);
  ctx.stroke();
  addImage('gear-cape', 'art/gear/cape.png', W, H);
  saveCanvas(c, 'art/gear/cape.png');
}

function drawBell() {
  const W = 14;
  const H = 16;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = '#d8a93c';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.58, W * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,74,18,0.65)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = '#f3cf6a';
  ctx.beginPath();
  ctx.arc(W * 0.43, H * 0.5, W * 0.10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5f16';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.24);
  ctx.lineTo(W * 0.5, H * 0.9);
  ctx.stroke();
  addImage('goat-bell', 'art/goats/bell.png', W, H);
  saveCanvas(c, 'art/goats/bell.png');
}

function drawBoot() {
  const W = 18;
  const H = 16;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H * 0.5);
  ctx.fillStyle = '#f6eedf';
  ctx.beginPath();
  ctx.roundRect(-W * 0.34, -H * 0.30, W * 0.68, H * 0.44, H * 0.10);
  ctx.fill();
  ctx.fillStyle = '#d9cbb5';
  ctx.beginPath();
  ctx.roundRect(-W * 0.40, H * 0.02, W * 0.80, H * 0.24, H * 0.08);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,60,42,0.28)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  addImage('gear-boot', 'art/gear/boot.png', W, H);
  saveCanvas(c, 'art/gear/boot.png');
}

/* ------------------------------------------------------------------------- */
/* Portrait + mini                                                           */
/* ------------------------------------------------------------------------- */

function drawPortrait(def, head) {
  const W = 96;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);

  const bg = ctx.createRadialGradient(W * 0.5, H * 0.46, 5, W * 0.5, H * 0.5, W * 0.55);
  bg.addColorStop(0, 'rgba(18,28,36,0.92)');
  bg.addColorStop(0.72, 'rgba(18,28,36,0.70)');
  bg.addColorStop(1, 'rgba(18,28,36,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, W * 0.52, 0, Math.PI * 2);
  ctx.fill();

  const fit = Math.min((W * 0.86) / head.w, (H * 0.94) / head.h);
  const dw = head.w * fit;
  const dh = head.h * fit;
  const dx = (W - dw) / 2 - W * 0.01;
  const dy = (H - dh) / 2 - H * 0.07;
  ctx.drawImage(head.c, dx, dy, dw, dh);

  // Scarf band at the neck.
  const sy = H * 0.80;
  const grd = ctx.createLinearGradient(0, sy, 0, sy + H * 0.16);
  grd.addColorStop(0, def.scarf);
  grd.addColorStop(1, mix(def.scarf, '#1b1b1b', 0.3));
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.roundRect(W * 0.18, sy, W * 0.56, H * 0.13, H * 0.05);
  ctx.fill();
  ctx.fillStyle = mix(def.scarf, '#1b1b1b', 0.18);
  ctx.beginPath();
  ctx.moveTo(W * 0.26, sy + H * 0.10);
  ctx.quadraticCurveTo(W * 0.20, sy + H * 0.28, W * 0.10, sy + H * 0.34);
  ctx.quadraticCurveTo(W * 0.32, sy + H * 0.26, W * 0.42, sy + H * 0.13);
  ctx.closePath();
  ctx.fill();

  const key = `goat-${def.id}-portrait`;
  addImage(key, `art/goats/${def.id}-portrait.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-portrait.png`);
  return { key, c, w: W, h: H };
}

function drawMini(def, parts) {
  const W = 84;
  const H = 94;
  const { c, ctx } = makeCanvas(W, H);
  const bs = 0.58;
  const bw = def.body.w * bs;
  const bh = def.body.h * bs;
  const bodyX = W * 0.46;
  const bodyY = H * 0.58;
  const legW = def.leg.w * bs;
  const legH = def.leg.h * bs;
  const hipY = bodyY + bh * 0.20;

  // Rear legs first.
  for (const hipF of [-0.30, -0.10]) {
    ctx.drawImage(
      parts.leg.c,
      bodyX + bw * hipF - legW / 2,
      hipY,
      legW,
      legH
    );
  }

  // Tail.
  ctx.drawImage(
    parts.tail.c,
    bodyX - bw * 0.46 - def.tail.w * bs * 0.5,
    bodyY - bh * 0.10,
    def.tail.w * bs,
    def.tail.h * bs
  );

  // Body.
  ctx.drawImage(parts.body.c, bodyX - bw / 2, bodyY - bh / 2, bw, bh);

  // Front legs.
  for (const hipF of [0.10, 0.30]) {
    ctx.drawImage(
      parts.leg.c,
      bodyX + bw * hipF - legW / 2,
      hipY,
      legW,
      legH
    );
  }

  // Head, anchored at its neck origin.
  const headW = def.head.w * bs;
  const headH = def.head.h * bs;
  const socketX = bodyX + bw * 0.28;
  const socketY = bodyY - bh * 0.14;
  const originX = 0.26;
  const originY = 0.86;
  ctx.drawImage(
    parts.head.c,
    socketX - headW * originX,
    socketY - headH * originY,
    headW,
    headH
  );

  // Scarf.
  ctx.fillStyle = def.scarf;
  ctx.beginPath();
  ctx.roundRect(socketX - bw * 0.10, socketY - bh * 0.03, bw * 0.38, bh * 0.17, bh * 0.05);
  ctx.fill();
  ctx.fillStyle = mix(def.scarf, '#1b1b1b', 0.2);
  ctx.beginPath();
  ctx.moveTo(socketX, socketY + bh * 0.10);
  ctx.quadraticCurveTo(socketX - bw * 0.06, socketY + bh * 0.26, socketX - bw * 0.16, socketY + bh * 0.30);
  ctx.quadraticCurveTo(socketX - bw * 0.03, socketY + bh * 0.20, socketX + bw * 0.06, socketY + bh * 0.10);
  ctx.fill();

  const key = `goat-${def.id}-mini`;
  addImage(key, `art/goats/${def.id}-mini.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-mini.png`);
  return { key, c, w: W, h: H };
}

/* ------------------------------------------------------------------------- */
/* Build skins                                                               */
/* ------------------------------------------------------------------------- */

function buildGoat(def) {
  const body = drawBody(def);
  const head = drawHead(def);
  HEAD_CANVASES.set(def.id, head.c);
  const leg = drawLeg(def);
  const tail = drawTail(def);
  const portrait = drawPortrait(def, head);
  const mini = drawMini(def, { body, head, leg, tail });

  const bw = def.body.w;
  const bh = def.body.h;
  const hw = def.head.w;
  const hh = def.head.h;
  const lw = def.leg.w;
  const lh = def.leg.h;
  const originX = 0.26;
  const originY = 0.86;

  manifest.skins[def.id] = {
    id: def.id,
    name: def.name,
    scarf: def.scarf,
    weight: def.weight,
    body: { key: body.key, w: bw, h: bh },
    head: {
      key: head.key,
      w: hw,
      h: hh,
      originX,
      originY,
      socketX: bw * 0.30,
      socketY: -bh * 0.14,
      scale: 1,
    },
    leg: {
      key: leg.key,
      w: lw,
      h: lh,
      originX: 0.5,
      originY: 0.05,
      hips: [
        { x: -bw * 0.30, y: bh * 0.20, scale: 0.92, back: true, phase: 0.0 },
        { x: -bw * 0.10, y: bh * 0.22, scale: 0.97, back: true, phase: 1.7 },
        { x: bw * 0.10, y: bh * 0.22, scale: 1.0, back: false, phase: 0.8 },
        { x: bw * 0.30, y: bh * 0.20, scale: 1.05, back: false, phase: 2.4 },
      ],
    },
    tail: {
      key: tail.key,
      w: def.tail.w,
      h: def.tail.h,
      originX: 0.86,
      originY: 0.48,
      socketX: -bw * 0.46,
      socketY: -bh * 0.08,
      scale: 1,
    },
    portraitKey: portrait.key,
    miniKey: mini.key,
    mini: { w: mini.w, h: mini.h },
    gear: {
      scarf: { key: 'gear-scarf', w: 44, h: 30, socketX: bw * 0.33, socketY: -bh * 0.22 },
      bell: { key: 'goat-bell', w: 14, h: 16, x: bw * 0.33 + 4, y: -bh * 0.22 + 10 },
      hat: { key: 'gear-hat', w: 36, h: 26, x: hw * (0.50 - originX) - hw * 0.01, y: -hh * 0.63 },
      cape: { key: 'gear-cape', w: 48, h: 64, socketX: -bw * 0.24, socketY: -bh * 0.38 },
      boot: { key: 'gear-boot', w: 18, h: 16, y: lh * 0.80 },
    },
    shadow: { key: 'goat-shadow', w: 66 + def.weight * 8, h: 18 },
  };
}

function drawGoatShadow() {
  const W = 96;
  const H = 32;
  const { c, ctx } = makeCanvas(W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 2, W * 0.5, H * 0.5, W * 0.48);
  g.addColorStop(0, 'rgba(18,15,12,0.50)');
  g.addColorStop(0.55, 'rgba(18,15,12,0.26)');
  g.addColorStop(1, 'rgba(18,15,12,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.5, W * 0.46, H * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  addImage('goat-shadow', 'art/goats/shadow.png', W, H);
  saveCanvas(c, 'art/goats/shadow.png');
}

/* ------------------------------------------------------------------------- */
/* Biomes                                                                    */
/* ------------------------------------------------------------------------- */

const BIOMES = [
  {
    id: 'meadow',
    skyTop: '#4f9fe0', skyBottom: '#d8eccb',
    far: '#8fb7ad', near: '#5f8f70',
    ledgeTop: '#7fbe5e', ledgeBody: '#5d4a38', ledgeShade: '#46382a',
    accent: '#fff3a0',
    art: { far: '#6f9ed6', near: '#4b7fa9', ground: '#2f5f45', horizon: '#ffe4b6', snow: 0.88 },
  },
  {
    id: 'pine',
    skyTop: '#447fa6', skyBottom: '#a7c6b1',
    far: '#6b8f7d', near: '#3f6350',
    ledgeTop: '#4f7c45', ledgeBody: '#54442f', ledgeShade: '#3b2f21',
    accent: '#d8e9b4',
    art: { far: '#557fa6', near: '#3e647f', ground: '#214a39', horizon: '#f5d9a9', snow: 0.62 },
  },
  {
    id: 'rock',
    skyTop: '#52657e', skyBottom: '#b8c2cc',
    far: '#66737f', near: '#424c56',
    ledgeTop: '#8a9098', ledgeBody: '#565d66', ledgeShade: '#3d434a',
    accent: '#d3dbe4',
    art: { far: '#6b7f96', near: '#4a5a6e', ground: '#2f3f4a', horizon: '#e8d8b8', snow: 0.32 },
  },
  {
    id: 'snow',
    skyTop: '#7898bf', skyBottom: '#eaf3ff',
    far: '#a9bbd1', near: '#7d90a9',
    ledgeTop: '#e9f6ff', ledgeBody: '#7f8d9f', ledgeShade: '#5f6b7b',
    accent: '#ffffff',
    art: { far: '#8faecf', near: '#6f8fb0', ground: '#4f6f8a', horizon: '#f4f0ff', snow: 1.0 },
  },
  {
    id: 'needles',
    skyTop: '#263554', skyBottom: '#7687ac',
    far: '#46556f', near: '#2b364b',
    ledgeTop: '#9aa7b8', ledgeBody: '#434b5a', ledgeShade: '#2e343f',
    accent: '#bfd0f0',
    art: { far: '#46556f', near: '#2b364b', ground: '#1f2838', horizon: '#cfd8ee', snow: 0.9 },
  },
  {
    id: 'crown',
    skyTop: '#121530', skyBottom: '#493f78',
    far: '#2a2c52', near: '#1a1b31',
    ledgeTop: '#d8d0ff', ledgeBody: '#453f60', ledgeShade: '#2e2a43',
    accent: '#ffd9f2',
    art: { far: '#3a3560', near: '#252244', ground: '#1a1730', horizon: '#7a6bb0', snow: 0.7 },
  },
];

function drawSky(b) {
  const W = 360;
  const H = 640;
  const c = createCanvas(W * 2, H * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, b.skyTop);
  g.addColorStop(0.36, mix(b.skyTop, b.skyBottom, 0.42));
  g.addColorStop(0.58, mix(b.skyTop, b.art.horizon, 0.58));
  g.addColorStop(0.72, b.art.horizon);
  g.addColorStop(1, b.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Soft atmospheric bands and grain.
  const rand = rngSeed(900 + b.id.length * 31);
  for (let i = 0; i < 30; i += 1) {
    const y = rand() * H;
    const x = rand() * W;
    const rw = 40 + rand() * 150;
    const rh = 8 + rand() * 30;
    const light = rand() > 0.4;
    ctx.fillStyle = `rgba(${light ? '255,250,235' : '20,30,40'},${0.02 + rand() * 0.03})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm glow around the sun's horizon band.
  const haze = ctx.createRadialGradient(W * 0.28, H * 0.62, 10, W * 0.28, H * 0.62, W * 0.62);
  haze.addColorStop(0, 'rgba(255,242,200,0.36)');
  haze.addColorStop(1, 'rgba(255,242,200,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);

  const key = `sky-${b.id}`;
  manifest.env.sky[b.id] = key;
  addImage(key, `art/bg/sky-${b.id}.png`, W, H, 2);
  saveCanvas(c, `art/bg/sky-${b.id}.png`);
}

function ridgeTexture(b, layer) {
  const W = 720;
  const H = 1400;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = rngSeed(1200 + b.id.length * 61 + layer * 29);
  const far = layer === 0;
  const baseY = far ? 610 : 855;
  const amp = far ? 195 : 155;
  const bigPeak = far ? 260 : 150;
  const color = far ? b.art.far : b.art.near;

  const ridge = (x, phase = 0) => {
    const n =
      Math.sin(x * 0.008 + phase + layer * 2.1) * 0.50 +
      Math.sin(x * 0.021 + phase * 1.7) * 0.30 +
      Math.sin(x * 0.055 + phase * 0.6) * 0.20;
    const peak = Math.exp(-Math.pow((x - (far ? 600 : 300)) / (far ? 140 : 190), 2)) * bigPeak;
    return baseY - amp * (0.42 + n * 0.48) - peak;
  };

  const buildPath = (offset = 0) => {
    ctx.beginPath();
    ctx.moveTo(-40, H + 40);
    ctx.lineTo(-40, ridge(-40));
    for (let x = -40; x <= W + 40; x += 10) {
      ctx.lineTo(x, ridge(x) + offset);
    }
    ctx.lineTo(W + 40, H + 40);
    ctx.closePath();
  };

  buildPath();
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, far ? 100 : 500, 0, H);
  g.addColorStop(0, mix(color, '#ffffff', far ? 0.20 : 0.10));
  g.addColorStop(0.45, color);
  g.addColorStop(1, mix(color, '#142230', far ? 0.18 : 0.32));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Painted rock texture and a few shadow faces.
  textureDabs(ctx, W, H, [mix(color, '#ffffff', 0.35), mix(color, '#0b1520', 0.35)], 1500 + layer * 11, 170, 0.10);
  for (let i = 0; i < 12; i += 1) {
    const x = rand() * W;
    const y = 700 + rand() * 600;
    ctx.fillStyle = `rgba(10,20,32,${0.025 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 20 + rand() * 80, y + 40 + rand() * 120);
    ctx.lineTo(x - 10 + rand() * 20, y + 90 + rand() * 180);
    ctx.closePath();
    ctx.fill();
  }

  // Snow caps above a soft, jagged snowline.
  if (b.art.snow > 0.05) {
    const snowY = far ? 435 : 690;
    ctx.beginPath();
    ctx.moveTo(-40, snowY);
    for (let x = -40; x <= W + 40; x += 10) {
      const y = snowY + Math.sin(x * 0.043) * 12 + Math.sin(x * 0.11) * 6;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 40, -100);
    ctx.lineTo(-40, -100);
    ctx.closePath();
    ctx.fillStyle = `rgba(255,255,255,${b.art.snow})`;
    ctx.fill();
  }
  ctx.restore();

  const key = `ridge-${b.id}-${far ? 'far' : 'near'}`;
  if (!manifest.env.ridge[b.id]) manifest.env.ridge[b.id] = {};
  manifest.env.ridge[b.id][far ? 'far' : 'near'] = key;
  addImage(key, `art/bg/${key}.png`, W, H, 1);
  saveCanvas(c, `art/bg/${key}.png`);
}

function drawClouds() {
  const W = 760;
  const H = 430;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(1717);
  const clouds = [
    { x: 120, y: 150, s: 1.1 },
    { x: 350, y: 100, s: 0.8 },
    { x: 590, y: 190, s: 1.25 },
    { x: 700, y: 80, s: 0.65 },
  ];
  for (const cloud of clouds) {
    const puffs = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < puffs; i += 1) {
      const px = cloud.x + (i - puffs / 2) * 38 * cloud.s + (rand() - 0.5) * 20;
      const py = cloud.y + (rand() - 0.5) * 18;
      const rw = (34 + rand() * 34) * cloud.s;
      const rh = (18 + rand() * 18) * cloud.s;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, rw);
      grad.addColorStop(0, 'rgba(255,248,226,0.92)');
      grad.addColorStop(0.66, 'rgba(255,241,210,0.70)');
      grad.addColorStop(1, 'rgba(255,238,205,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  addImage('bg-clouds', 'art/bg/bg-clouds.png', W, H);
  saveCanvas(c, 'art/bg/bg-clouds.png');
}

function drawTreeline() {
  const W = 760;
  const H = 360;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(1818);
  const baseY = H * 0.92;

  const pine = (x, base, h, w) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, base - h * 0.34, 6, h * 0.36);
    for (let layer = 0; layer < 4; layer += 1) {
      const ly = base - h * (0.28 + layer * 0.18);
      const lw = w * (1 - layer * 0.17);
      ctx.beginPath();
      ctx.moveTo(x - lw * 0.5, ly);
      ctx.quadraticCurveTo(x, ly - h * 0.42, x + lw * 0.5, ly);
      ctx.quadraticCurveTo(x, ly - h * 0.10, x - lw * 0.5, ly);
      ctx.fill();
    }
  };

  // Pines frame the sides, leaving the central valley/camp clearing open.
  for (let i = 0; i < 6; i += 1) {
    const x = 20 + i * 38 + rand() * 18;
    pine(x, baseY + rand() * 14, 130 + rand() * 150, 44 + rand() * 26);
  }
  for (let i = 0; i < 6; i += 1) {
    const x = 530 + i * 38 + rand() * 18;
    pine(x, baseY + rand() * 14, 130 + rand() * 150, 44 + rand() * 26);
  }
  for (let i = 0; i < 4; i += 1) {
    pine(280 + i * 58 + rand() * 16, baseY + 26, 60 + rand() * 55, 24 + rand() * 14);
  }

  addImage('bg-treeline', 'art/bg/bg-treeline.png', W, H);
  saveCanvas(c, 'art/bg/bg-treeline.png');
}

function drawHills() {
  const W = 760;
  const H = 460;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(1919);

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 120);
  ctx.bezierCurveTo(80, 62, 180, 78, 260, 158);
  ctx.bezierCurveTo(320, 218, 402, 218, 470, 148);
  ctx.bezierCurveTo(558, 58, 660, 70, W, 120);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();

  // Grass blades along the crests.
  for (let i = 0; i < 90; i += 1) {
    const x = rand() * W;
    // Approximate crest height so blades sit on the hill line.
    const y = x < 260
      ? 120 - (x / 260) * 20 + Math.sin(x * 0.05) * 10
      : x > 470
        ? 120 - ((W - x) / (W - 470)) * 20 + Math.sin(x * 0.05) * 10
        : 218 - Math.abs(x - 370) * 0.35;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - 7 - rand() * 8, x + 4, y);
    ctx.fill();
  }

  // A soft light band across the clearing.
  const glow = ctx.createLinearGradient(0, 170, 0, H);
  glow.addColorStop(0, 'rgba(255,255,255,0.24)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 160, W, H - 160);

  addImage('bg-hills', 'art/bg/bg-hills.png', W, H);
  saveCanvas(c, 'art/bg/bg-hills.png');
}

function drawSun() {
  const W = 128;
  const H = 128;
  const { c, ctx } = makeCanvas(W, H);
  const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.5);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,252,235,0.92)');
  g.addColorStop(0.72, 'rgba(255,245,210,0.38)');
  g.addColorStop(1, 'rgba(255,245,210,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, W * 0.5, 0, Math.PI * 2);
  ctx.fill();
  addImage('sun', 'art/bg/sun.png', W, H);
  saveCanvas(c, 'art/bg/sun.png');
}

/* ------------------------------------------------------------------------- */
/* Ledges                                                                    */
/* ------------------------------------------------------------------------- */

function drawLedge(b) {
  const W = 160;
  const H = 112;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(1700 + b.id.length * 19);
  const top = b.ledgeTop;
  const body = b.ledgeBody;
  const shade = b.ledgeShade;

  // Rounded top slab with a rugged bottom.
  ctx.beginPath();
  ctx.moveTo(4, 30);
  ctx.quadraticCurveTo(4, 8, 26, 8);
  ctx.lineTo(W - 26, 8);
  ctx.quadraticCurveTo(W - 4, 8, W - 4, 30);
  ctx.lineTo(W - 6, 76);
  ctx.quadraticCurveTo(W - 20, 94, W - 44, 90);
  ctx.quadraticCurveTo(W - 68, 104, W - 96, 92);
  ctx.quadraticCurveTo(W - 122, 104, W - 140, 90);
  ctx.quadraticCurveTo(W - 154, 82, W - 154, 64);
  ctx.closePath();

  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, 8, 0, 106);
  g.addColorStop(0, body);
  g.addColorStop(0.62, body);
  g.addColorStop(1, shade);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  textureDabs(ctx, W, 96, [b.ledgeShade, b.ledgeTop, b.ledgeBody], 1800 + W, 70, 0.10);

  // Layered earth / rock bands.
  for (let band = 0; band < 4; band += 1) {
    const y = 32 + band * 18;
    ctx.fillStyle = band % 2
      ? rgba(shade, 0.18)
      : rgba(mix(body, '#f6e7cd', 0.28), 0.10);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 16) {
      ctx.quadraticCurveTo(x + 8, y - 4 + Math.sin(x * 0.08 + band) * 3, x + 16, y);
    }
    ctx.lineTo(W, y + 12);
    ctx.lineTo(0, y + 12);
    ctx.closePath();
    ctx.fill();
  }

  // Darker underside.
  ctx.fillStyle = rgba(shade, 0.38);
  ctx.fillRect(0, 82, W, 30);

  // Top meadow / snow / crystal surface.
  ctx.fillStyle = top;
  ctx.fillRect(0, 8, W, 18);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.fillRect(0, 8, W, 3);

  // Soft moss overhang and a darker lip under the grass.
  ctx.fillStyle = rgba(mix(top, '#1f4a2f', 0.30), 0.90);
  ctx.beginPath();
  ctx.moveTo(0, 24);
  for (let x = 0; x <= W; x += 12) {
    const y = 24 + Math.sin(x * 0.11) * 2 + rand() * 3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, 34);
  ctx.lineTo(0, 34);
  ctx.closePath();
  ctx.fill();

  // Grass / snow / crystal lip.
  if (b.id === 'meadow' || b.id === 'pine') {
    for (let x = 2; x < W - 2; x += 6 + rand() * 5) {
      const h = 5 + rand() * 10;
      ctx.fillStyle = rgba(mix(top, '#2d6b3e', 0.25), 0.95);
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.quadraticCurveTo(x + 1, 12 - h * 0.6, x + 3, 12 - h);
      ctx.quadraticCurveTo(x + 4, 12 - h * 0.4, x + 6, 12);
      ctx.fill();
    }
    // Painted daisies.
    const flowers = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < flowers; i += 1) {
      const x = 14 + rand() * (W - 28);
      const y = 14 + rand() * 8;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = 'rgba(255,252,235,0.95)';
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.6, 1.9, 1.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f0c64a';
      ctx.beginPath();
      ctx.arc(x, y, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.id === 'snow' || b.id === 'needles') {
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.roundRect(2, 4, W - 4, 14, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,238,255,0.62)';
    ctx.beginPath();
    ctx.roundRect(4, 12, W - 8, 4, 2);
    ctx.fill();
  } else if (b.id === 'crown') {
    for (let x = 12; x < W - 8; x += 16) {
      ctx.fillStyle = rgba(b.accent, 0.55 + rand() * 0.3);
      ctx.beginPath();
      ctx.arc(x, 10 + rand() * 5, 1 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cracks, pebbles and big embedded stones.
  ctx.strokeStyle = rgba(shade, 0.55);
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 8; i += 1) {
    const x = 20 + rand() * (W - 40);
    const y = 34 + rand() * 46;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 5 + rand() * 8, y + 3 + rand() * 6);
    ctx.lineTo(x + 2 + rand() * 10, y + 10 + rand() * 8);
    ctx.stroke();
  }
  for (let i = 0; i < 14; i += 1) {
    ctx.fillStyle = rgba(rand() > 0.5 ? b.ledgeTop : shade, 0.22);
    ctx.beginPath();
    ctx.ellipse(rand() * W, 32 + rand() * 55, 2 + rand() * 8, 1 + rand() * 4, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4; i += 1) {
    const rx = 12 + rand() * (W - 24);
    const ry = 56 + rand() * 36;
    ctx.fillStyle = rgba(mix(body, '#c9bda9', 0.25), 0.72);
    ctx.beginPath();
    ctx.ellipse(rx, ry, 5 + rand() * 8, 3 + rand() * 5, rand(), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(shade, 0.4);
    ctx.lineWidth = 0.7;
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(4, 30);
  ctx.quadraticCurveTo(4, 8, 26, 8);
  ctx.lineTo(W - 26, 8);
  ctx.quadraticCurveTo(W - 4, 8, W - 4, 30);
  ctx.lineTo(W - 6, 76);
  ctx.quadraticCurveTo(W - 20, 94, W - 44, 90);
  ctx.quadraticCurveTo(W - 68, 104, W - 96, 92);
  ctx.quadraticCurveTo(W - 122, 104, W - 140, 90);
  ctx.quadraticCurveTo(W - 154, 82, W - 154, 64);
  edge(ctx, shade, 1.4, 0.42);

  const key = `ledge-${b.id}`;
  manifest.env.ledge[b.id] = key;
  addImage(key, `art/env/ledge-${b.id}.png`, W, H);
  saveCanvas(c, `art/env/ledge-${b.id}.png`);
}

function drawGroundTerrain() {
  const W = 720;
  const H = 600;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = rngSeed(2600);

  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.bezierCurveTo(120, 18, 250, 30, 360, 22);
  ctx.bezierCurveTo(470, 14, 590, 26, W, 20);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#83c456');
  g.addColorStop(0.20, '#5ca144');
  g.addColorStop(0.58, '#3f7c3b');
  g.addColorStop(1, '#254e2f');
  ctx.fillStyle = g;
  ctx.fill();

  // Grass top highlight and tufts.
  ctx.fillStyle = 'rgba(177,224,112,0.75)';
  ctx.fillRect(0, 18, W, 12);
  for (let i = 0; i < 130; i += 1) {
    const x = rand() * W;
    const y = 18 + rand() * 16;
    ctx.fillStyle = `rgba(64,130,52,${0.45 + rand() * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - 5 - rand() * 8, x + 4, y);
    ctx.fill();
  }

  // Taller grass clumps along the crest.
  for (let i = 0; i < 26; i += 1) {
    const x = 8 + rand() * (W - 16);
    const y = 22 + rand() * 22;
    const h = 12 + rand() * 24;
    ctx.strokeStyle = `rgba(47,105,43,${0.55 + rand() * 0.3})`;
    ctx.lineWidth = 1.3;
    for (let b = 0; b < 4; b += 1) {
      ctx.beginPath();
      ctx.moveTo(x + b * 2, y);
      ctx.quadraticCurveTo(x + b * 2 + (rand() - 0.5) * 6, y - h * 0.6, x + b * 2 + (rand() - 0.5) * 10, y - h);
      ctx.stroke();
    }
  }

  // Low bushes break up the meadow horizon.
  for (const bx of [70, 170, 255, 465, 555, 660]) {
    const by = 26 + Math.sin(bx * 0.05) * 3;
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = i % 2 ? '#2f6a3a' : '#3c7d43';
      ctx.beginPath();
      ctx.ellipse(
        bx + (i - 2) * 12 + rand() * 6,
        by - 6 + rand() * 8,
        16 + rand() * 12,
        12 + rand() * 8,
        rand(),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(150,205,110,0.28)';
    ctx.beginPath();
    ctx.ellipse(bx - 8, by - 16, 14, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Daisies.
  for (let i = 0; i < 28; i += 1) {
    const x = 10 + rand() * (W - 20);
    const y = 32 + rand() * 80;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.fillStyle = 'rgba(255,252,238,0.95)';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.1, 1.2, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#efc84a';
    ctx.beginPath();
    ctx.arc(x, y, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Earth bands and buried stones.
  for (let band = 0; band < 7; band += 1) {
    const y = 120 + band * 68;
    ctx.fillStyle = band % 2 ? 'rgba(33,70,40,0.10)' : 'rgba(255,239,190,0.035)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= W; x += 40) {
      ctx.quadraticCurveTo(x + 20, y - 8 + Math.sin(x * 0.03 + band) * 6, x + 40, y);
    }
    ctx.lineTo(W, y + 26);
    ctx.lineTo(0, y + 26);
    ctx.closePath();
    ctx.fill();
  }
  for (let i = 0; i < 18; i += 1) {
    const x = rand() * W;
    const y = 100 + rand() * 420;
    ctx.fillStyle = `rgba(48,86,58,${0.18 + rand() * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + rand() * 34, 5 + rand() * 12, rand(), 0, Math.PI * 2);
    ctx.fill();
  }

  // Blue-grey rocks at the edges.
  for (const [x, y, rx, ry] of [[68, 520, 54, 24], [640, 555, 62, 26]]) {
    ctx.fillStyle = '#596b7c';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#718496';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.2, y - ry * 0.25, rx * 0.55, ry * 0.42, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  addImage('ground-terrain', 'art/env/ground-terrain.png', W, H, 1);
  saveCanvas(c, 'art/env/ground-terrain.png');
}

function drawLedgeVines() {
  const W = 64;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(2323);
  // A root crown overlaps the rock bottom so the vines never look detached.
  for (let i = 0; i < 9; i += 1) {
    ctx.fillStyle = i % 3 === 0 ? '#6d7d48' : i % 2 ? '#584d32' : '#4b6b39';
    ctx.beginPath();
    ctx.ellipse(6 + i * 6 + rand() * 4, 3 + rand() * 6, 6 + rand() * 7, 3 + rand() * 4, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3; i += 1) {
    const x = 10 + i * 20 + rand() * 6;
    const len = 42 + rand() * 44;
    ctx.strokeStyle = 'rgba(72,92,45,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 3, len * 0.35, x + 5, len * 0.65, x - 2, len);
    ctx.stroke();
    for (let j = 0; j < 4; j += 1) {
      const t = 0.2 + j * 0.2;
      const lx = x + Math.sin(t * 5 + i) * 5;
      const ly = len * t;
      ctx.fillStyle = j % 2 ? '#5d8a3f' : '#446b31';
      ctx.beginPath();
      ctx.ellipse(lx + (j % 2 ? 3 : -3), ly, 4.2, 2.2, j % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  addImage('ledge-vines', 'art/env/ledge-vines.png', W, H);
  saveCanvas(c, 'art/env/ledge-vines.png');
}

function drawLedgeOverlays() {
  // Ice gloss.
  {
    const W = 96;
    const H = 48;
    const { c, ctx } = makeCanvas(W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(225,248,255,0.85)');
    g.addColorStop(0.45, 'rgba(190,235,255,0.45)');
    g.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H * 0.7, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, 7);
    ctx.lineTo(44, 7);
    ctx.stroke();
    addImage('ledge-overlay-ice', 'art/env/ledge-overlay-ice.png', W, H);
    saveCanvas(c, 'art/env/ledge-overlay-ice.png');
  }
  // Cracks.
  {
    const W = 96;
    const H = 48;
    const { c, ctx } = makeCanvas(W, H);
    const rand = rngSeed(2001);
    ctx.strokeStyle = 'rgba(38,28,20,0.62)';
    for (let i = 0; i < 4; i += 1) {
      ctx.lineWidth = 1 + rand();
      const x = rand() * W;
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x + (rand() - 0.5) * 16, 15);
      ctx.lineTo(x + (rand() - 0.5) * 22, 27);
      ctx.lineTo(x + (rand() - 0.5) * 28, 40);
      ctx.stroke();
    }
    addImage('ledge-overlay-crack', 'art/env/ledge-overlay-crack.png', W, H);
    saveCanvas(c, 'art/env/ledge-overlay-crack.png');
  }
  // Moving chevrons.
  {
    const W = 96;
    const H = 48;
    const { c, ctx } = makeCanvas(W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.lineWidth = 2;
    for (let x = 16; x < W; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x + 8, 38);
      ctx.lineTo(x, 42);
      ctx.stroke();
    }
    addImage('ledge-overlay-move', 'art/env/ledge-overlay-move.png', W, H);
    saveCanvas(c, 'art/env/ledge-overlay-move.png');
  }
  // Soft drop shadow for ledges.
  {
    const W = 128;
    const H = 64;
    const { c, ctx } = makeCanvas(W, H);
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 2, W * 0.5, H * 0.5, W * 0.5);
    g.addColorStop(0, 'rgba(7,10,12,0.32)');
    g.addColorStop(0.6, 'rgba(7,10,12,0.16)');
    g.addColorStop(1, 'rgba(7,10,12,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, H * 0.5, W * 0.48, H * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    addImage('ledge-shadow', 'art/env/ledge-shadow.png', W, H);
    saveCanvas(c, 'art/env/ledge-shadow.png');
  }
}

/* ------------------------------------------------------------------------- */
/* Camp / cage / cache objects                                               */
/* ------------------------------------------------------------------------- */

function drawCampFlag(b) {
  const W = 72;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);
  ctx.strokeStyle = '#3a332a';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.24, H);
  ctx.lineTo(W * 0.24, H * 0.10);
  ctx.stroke();
  ctx.fillStyle = b.accent;
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.13);
  ctx.quadraticCurveTo(W * 0.55, H * 0.16, W * 0.80, H * 0.25);
  ctx.quadraticCurveTo(W * 0.58, H * 0.37, W * 0.26, H * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,48,35,0.28)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  ctx.beginPath();
  ctx.ellipse(W * 0.46, H * 0.23, W * 0.13, H * 0.03, -0.15, 0, Math.PI * 2);
  ctx.fill();
  const key = `camp-flag-${b.id}`;
  manifest.env.campFlag[b.id] = key;
  addImage(key, `art/env/camp-flag-${b.id}.png`, W, H);
  saveCanvas(c, `art/env/camp-flag-${b.id}.png`);
}

function drawCampFire() {
  for (let frame = 0; frame < 4; frame += 1) {
    const W = 72;
    const H = 92;
    const { c, ctx } = makeCanvas(W, H);
    const rand = rngSeed(2100 + frame * 13);
    ctx.translate(W * 0.5, H * 0.92);

    // Ring of stones.
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#4b4945' : '#5c5953';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 22, Math.sin(a) * 6, 6, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs.
    ctx.strokeStyle = '#4b3523';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(15, -4);
    ctx.moveTo(-15, -4);
    ctx.lineTo(15, 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,180,90,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Ember glow.
    const glow = ctx.createRadialGradient(0, -16, 3, 0, -16, 34);
    glow.addColorStop(0, 'rgba(255,205,110,0.65)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -16, 34, 0, Math.PI * 2);
    ctx.fill();

    // Flames.
    const sway = Math.sin(frame * 1.7) * 3;
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.quadraticCurveTo(-20, -28, -4 + sway, -58);
    ctx.quadraticCurveTo(4, -40, 8 + sway, -52);
    ctx.quadraticCurveTo(24, -30, 13, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.quadraticCurveTo(-12, -24, 0 + sway * 0.6, -44);
    ctx.quadraticCurveTo(8, -30, 12, -22);
    ctx.quadraticCurveTo(14, -10, 8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(-4, -20, 2 + sway * 0.3, -30);
    ctx.quadraticCurveTo(8, -18, 6, -6);
    ctx.closePath();
    ctx.fill();

    // Sparks.
    for (let i = 0; i < 5; i += 1) {
      ctx.fillStyle = `rgba(255,220,140,${0.35 + rand() * 0.45})`;
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * 30, -30 - rand() * 40, 0.8 + rand() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const key = `camp-fire-${frame}`;
    manifest.env.campFire.push(key);
    addImage(key, `art/env/camp-fire-${frame}.png`, W, H);
    saveCanvas(c, `art/env/camp-fire-${frame}.png`);
  }
}

function drawCampTent() {
  const W = 260;
  const H = 210;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H);

  // Ground shadow.
  ctx.fillStyle = 'rgba(28,48,30,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -4, 110, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Right panel (in shadow).
  const right = ctx.createLinearGradient(0, -170, 0, 0);
  right.addColorStop(0, '#e0ac5e');
  right.addColorStop(1, '#b97834');
  ctx.fillStyle = right;
  ctx.beginPath();
  ctx.moveTo(10, -172);
  ctx.lineTo(108, -6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();

  // Left panel (sunlit canvas).
  const left = ctx.createLinearGradient(-90, -130, 0, 0);
  left.addColorStop(0, '#f6d48c');
  left.addColorStop(0.7, '#e8b768');
  left.addColorStop(1, '#cf9149');
  ctx.fillStyle = left;
  ctx.beginPath();
  ctx.moveTo(10, -172);
  ctx.lineTo(-108, -6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();

  // Dark opening.
  const opening = ctx.createLinearGradient(0, -120, 0, 0);
  opening.addColorStop(0, '#281b19');
  opening.addColorStop(1, '#100b0d');
  ctx.fillStyle = opening;
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.lineTo(10, 0);
  ctx.lineTo(10, -112);
  ctx.closePath();
  ctx.fill();

  // Ridge pole and guy lines.
  ctx.strokeStyle = '#5f4024';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, -176);
  ctx.lineTo(10, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(74,52,30,0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(10, -168);
  ctx.lineTo(-146, 4);
  ctx.moveTo(10, -168);
  ctx.lineTo(150, 5);
  ctx.stroke();
  ctx.strokeStyle = '#d8b66a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-8, -150);
  ctx.lineTo(-108, -10);
  ctx.stroke();

  // Canvas folds and a warm rim along the ridge.
  ctx.strokeStyle = 'rgba(120,74,34,0.28)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i += 1) {
    const t = 0.18 + i * 0.16;
    ctx.beginPath();
    ctx.moveTo(-98 + t * 96, -8 - t * 150);
    ctx.lineTo(-8 - t * 6, -4);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,235,180,0.45)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(10, -174);
  ctx.lineTo(-106, -7);
  ctx.stroke();

  // A rolled bedroll beside the tent.
  ctx.fillStyle = '#6d7d48';
  ctx.beginPath();
  ctx.roundRect(108, -34, 34, 14, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(35,45,25,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = '#c9a55c';
  ctx.beginPath();
  ctx.moveTo(116, -34);
  ctx.lineTo(116, -20);
  ctx.moveTo(126, -34);
  ctx.lineTo(126, -20);
  ctx.stroke();

  addImage('camp-tent', 'art/env/camp-tent.png', W, H);
  saveCanvas(c, 'art/env/camp-tent.png');
}

function drawCampGround() {
  const W = 720;
  const H = 360;
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = rngSeed(2200);

  // Bright foreground meadow, with a transparent top edge so the painted
  // mountains and valley remain visible behind the camp.
  const g = ctx.createLinearGradient(0, 70, 0, H);
  g.addColorStop(0, '#79b84f');
  g.addColorStop(0.45, '#5b9a3e');
  g.addColorStop(1, '#2f6a34');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 108);
  for (let x = 0; x <= W; x += 40) {
    ctx.quadraticCurveTo(x + 20, 84 + Math.sin(x * 0.02) * 12, x + 40, 106);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // A soft lighter clearing in the middle.
  const clearing = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.55, W * 0.48);
  clearing.addColorStop(0, 'rgba(166,214,111,0.42)');
  clearing.addColorStop(1, 'rgba(166,214,111,0)');
  ctx.fillStyle = clearing;
  ctx.fillRect(0, 70, W, H - 70);

  // Grass tufts along the crest.
  for (let i = 0; i < 100; i += 1) {
    const x = rand() * W;
    const y = 108 + Math.sin(x * 0.02) * 10 + rand() * 12;
    ctx.fillStyle = `rgba(58,116,50,${0.45 + rand() * 0.4})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y - 5 - rand() * 9, x + 4, y);
    ctx.fill();
  }

  // Daisies.
  for (let i = 0; i < 22; i += 1) {
    const x = 20 + rand() * (W - 40);
    const y = 130 + rand() * (H - 170);
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2;
      ctx.fillStyle = 'rgba(255,252,238,0.95)';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.2, 1.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#efc84a';
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blue-grey foreground rocks.
  for (const [x, y, rx, ry] of [
    [78, 330, 46, 22],
    [642, 344, 54, 24],
    [560, 300, 26, 13],
  ]) {
    ctx.fillStyle = '#596b7c';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#718496';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.2, y - ry * 0.25, rx * 0.55, ry * 0.42, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f4e5d';
    ctx.beginPath();
    ctx.ellipse(x + rx * 0.25, y + ry * 0.2, rx * 0.5, ry * 0.28, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  addImage('camp-ground', 'art/env/camp-ground.png', W, H, 1);
  saveCanvas(c, 'art/env/camp-ground.png');
}

function drawCampStones() {
  const W = 170;
  const H = 48;
  const { c, ctx } = makeCanvas(W, H);
  const rand = rngSeed(2222);
  // A loose ring of blue-grey fire stones.
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * Math.PI * 2;
    const x = W * 0.5 + Math.cos(a) * 54;
    const y = H * 0.56 + Math.sin(a) * 10;
    ctx.fillStyle = i % 2 ? '#596b7c' : '#465766';
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + rand() * 4, 4 + rand() * 2.5, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(x - 1, y - 1.5, 4 + rand() * 2, 1.4, a, 0, Math.PI * 2);
    ctx.fill();
  }
  addImage('camp-stones', 'art/env/camp-stones.png', W, H);
  saveCanvas(c, 'art/env/camp-stones.png');
}

function drawCage() {
  const W = 88;
  const H = 104;
  const { c, ctx } = makeCanvas(W, H);
  const iron = '#34383d';
  const light = 'rgba(130,142,155,0.7)';
  ctx.translate(W * 0.5, H);

  // Base.
  ctx.fillStyle = '#4a3524';
  ctx.beginPath();
  ctx.roundRect(-36, -11, 72, 11, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(-34, -10, 68, 2);

  // Bars.
  for (const bx of [-28, -14, 0, 14, 28]) {
    ctx.fillStyle = iron;
    ctx.fillRect(bx - 2, -78, 4, 70);
    ctx.fillStyle = light;
    ctx.fillRect(bx - 1.4, -76, 1, 66);
  }
  // Frame.
  ctx.fillStyle = iron;
  ctx.fillRect(-34, -82, 68, 5);
  ctx.fillRect(-34, -82, 5, 72);
  ctx.fillRect(29, -82, 5, 72);
  ctx.fillStyle = light;
  ctx.fillRect(-32, -80, 64, 1.4);

  // Lock.
  ctx.fillStyle = '#d9a52a';
  ctx.beginPath();
  ctx.roundRect(-6, -48, 12, 11, 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a52a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -50, 5, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-4, -46, 6, 1.5);

  addImage('cage', 'art/env/cage.png', W, H);
  saveCanvas(c, 'art/env/cage.png');
}

function drawCageFreed() {
  const W = 88;
  const H = 80;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H);

  // Broken base.
  ctx.fillStyle = 'rgba(74,53,36,0.85)';
  ctx.beginPath();
  ctx.roundRect(-36, -10, 28, 8, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(8, -9, 26, 7, 2);
  ctx.fill();

  // Bent bars on the ground.
  ctx.strokeStyle = 'rgba(52,56,61,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-32, -3);
  ctx.lineTo(-16, -12);
  ctx.moveTo(-24, -3);
  ctx.lineTo(-8, -7);
  ctx.moveTo(-4, -3);
  ctx.lineTo(12, -13);
  ctx.moveTo(10, -3);
  ctx.lineTo(27, -8);
  ctx.moveTo(2, -5);
  ctx.lineTo(17, -4);
  ctx.stroke();

  // Abandoned lock.
  ctx.fillStyle = '#d9a52a';
  ctx.beginPath();
  ctx.roundRect(16, -14, 11, 9, 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a52a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(21.5, -16, 4, Math.PI, 0);
  ctx.stroke();

  // Freed badge.
  ctx.fillStyle = '#0b1420';
  ctx.beginPath();
  ctx.arc(0, -48, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f5efe2';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, -48);
  ctx.lineTo(-1, -44);
  ctx.lineTo(5, -53);
  ctx.stroke();

  addImage('cage-freed', 'art/env/cage-freed.png', W, H);
  saveCanvas(c, 'art/env/cage-freed.png');
}

function drawCacheChest() {
  const W = 72;
  const H = 62;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.5, H);
  ctx.fillStyle = '#4a3524';
  ctx.beginPath();
  ctx.roundRect(-26, -20, 52, 20, 4);
  ctx.fill();
  ctx.fillStyle = '#5a4330';
  ctx.beginPath();
  ctx.roundRect(-28, -34, 56, 16, 5);
  ctx.fill();
  ctx.fillStyle = '#d9a52a';
  ctx.fillRect(-3, -34, 6, 34);
  ctx.beginPath();
  ctx.roundRect(-6, -10, 12, 9, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-26, -32, 52, 2);
  ctx.strokeStyle = 'rgba(30,20,12,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(-26, -20, 52, 20, 4);
  ctx.stroke();
  addImage('cache-chest', 'art/env/cache-chest.png', W, H);
  saveCanvas(c, 'art/env/cache-chest.png');
}

function drawBubble() {
  const W = 32;
  const H = 32;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = 'rgba(255,243,208,0.96)';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.46, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(W * 0.42, H * 0.7);
  ctx.lineTo(W * 0.34, H * 0.92);
  ctx.lineTo(W * 0.56, H * 0.72);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,60,35,0.25)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  addImage('bubble', 'art/env/bubble.png', W, H);
  saveCanvas(c, 'art/env/bubble.png');
}

/* ------------------------------------------------------------------------- */
/* Weather particles                                                         */
/* ------------------------------------------------------------------------- */

function drawParticles() {
  const kinds = {
    petal: { W: 24, H: 18, draw: (ctx) => {
      ctx.fillStyle = 'rgba(246,248,214,0.95)';
      ctx.beginPath();
      ctx.ellipse(12, 9, 7, 3.5, 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(10, 7, 3, 1.2, 0.6, 0, Math.PI * 2);
      ctx.fill();
    } },
    snow: { W: 20, H: 20, draw: (ctx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(10, 10, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath();
      ctx.arc(8.5, 8.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } },
    dust: { W: 20, H: 20, draw: (ctx) => {
      const g = ctx.createRadialGradient(10, 10, 1, 10, 10, 8);
      g.addColorStop(0, 'rgba(220,226,230,0.8)');
      g.addColorStop(1, 'rgba(220,226,230,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(10, 10, 8, 0, Math.PI * 2);
      ctx.fill();
    } },
    wind: { W: 28, H: 12, draw: (ctx) => {
      ctx.strokeStyle = 'rgba(232,240,220,0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2, 6);
      ctx.quadraticCurveTo(12, 1, 26, 6);
      ctx.stroke();
    } },
    spark: { W: 16, H: 16, draw: (ctx) => {
      ctx.fillStyle = 'rgba(255,225,245,0.95)';
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(10, 6);
      ctx.lineTo(16, 8);
      ctx.lineTo(10, 10);
      ctx.lineTo(8, 16);
      ctx.lineTo(6, 10);
      ctx.lineTo(0, 8);
      ctx.lineTo(6, 6);
      ctx.closePath();
      ctx.fill();
    } },
  };
  for (const [kind, cfg] of Object.entries(kinds)) {
    const { c, ctx } = makeCanvas(cfg.W, cfg.H);
    cfg.draw(ctx);
    const key = `particle-${kind}`;
    manifest.env.weather[kind] = key;
    addImage(key, `art/env/particle-${kind}.png`, cfg.W, cfg.H);
    saveCanvas(c, `art/env/particle-${kind}.png`);
  }
}

/* ------------------------------------------------------------------------- */
/* UI                                                                        */
/* ------------------------------------------------------------------------- */

function panelTexture(key, W, H, opts) {
  const { c, ctx } = makeCanvas(W, H);
  const r = opts.radius ?? 22;
  ctx.fillStyle = opts.fill ?? '#101c27';
  ctx.beginPath();
  ctx.roundRect(2, 2, W - 4, H - 4, r);
  ctx.fill();
  ctx.strokeStyle = opts.border ?? 'rgba(255,255,255,0.10)';
  ctx.lineWidth = opts.borderWidth ?? 2;
  ctx.stroke();
  // Painted texture inside the panel.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(4, 4, W - 8, H - 8, r - 2);
  ctx.clip();
  const rand = rngSeed(3000 + key.length);
  for (let i = 0; i < 16; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.012 + rand() * 0.018})`;
    ctx.beginPath();
    ctx.ellipse(rand() * W, rand() * H, 8 + rand() * 40, 2 + rand() * 8, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Inner highlight + optional second border.
  ctx.strokeStyle = opts.innerBorder ?? 'rgba(255,255,255,0.05)';
  ctx.lineWidth = opts.innerBorder ? 1.4 : 1;
  ctx.beginPath();
  ctx.roundRect(7, 7, W - 14, H - 14, Math.max(2, r - 5));
  ctx.stroke();
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function buttonTexture(key, primary) {
  const W = 150;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);
  const r = 24;
  ctx.fillStyle = primary ? '#f4ead7' : '#163528';
  ctx.beginPath();
  ctx.roundRect(4, 5, W - 8, H - 10, r);
  ctx.fill();
  ctx.strokeStyle = primary ? '#d8b66a' : 'rgba(216,182,106,0.72)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(6, 7, W - 12, H - 14, r - 3);
  ctx.clip();
  const rand = rngSeed(primary ? 4100 : 4200);
  for (let i = 0; i < 18; i += 1) {
    ctx.fillStyle = primary
      ? `rgba(120,95,60,${0.025 + rand() * 0.035})`
      : `rgba(255,255,255,${0.02 + rand() * 0.025})`;
    ctx.beginPath();
    ctx.ellipse(rand() * W, rand() * H, 10 + rand() * 50, 2 + rand() * 7, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = primary ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.roundRect(12, 10, W - 24, 10, 5);
  ctx.fill();
  ctx.restore();
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function chipTexture(key, selected) {
  const W = 96;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = selected ? 'rgba(34,68,51,0.98)' : 'rgba(14,34,26,0.96)';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W * 0.40, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffe9a8' : 'rgba(216,182,106,0.28)';
  ctx.lineWidth = selected ? 3.5 : 1.5;
  ctx.stroke();
  ctx.strokeStyle = selected ? 'rgba(255,233,168,0.26)' : 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, W * 0.35, 0, Math.PI * 2);
  ctx.stroke();
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function chipCardTexture(key, selected) {
  const W = 96;
  const H = 128;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = 'rgba(14,34,26,0.90)';
  ctx.beginPath();
  ctx.roundRect(3, 3, W - 6, H - 6, 12);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffe9a8' : 'rgba(216,182,106,0.28)';
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.stroke();
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function gearIcon(slot) {
  const W = 40;
  const H = 40;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = '#f5efe2';
  if (slot === 'head') {
    ctx.beginPath();
    ctx.roundRect(8, 22, 24, 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(13, 8, 14, 16, 6);
    ctx.fill();
  } else if (slot === 'feet') {
    ctx.beginPath();
    ctx.roundRect(12, 7, 12, 20, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(10, 25, 22, 7, 3);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(9, 8);
    ctx.lineTo(31, 8);
    ctx.lineTo(20, 32);
    ctx.closePath();
    ctx.fill();
  }
  const key = `gear-icon-${slot}`;
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function drawBar(key, fill) {
  const W = 128;
  const H = 32;
  const { c, ctx } = makeCanvas(W, H);
  ctx.fillStyle = fill ? '#ffffff' : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(0, 2, W, H - 4, (H - 4) / 2);
  ctx.fill();
  if (fill) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.roundRect(4, 5, W - 8, 7, 3);
    ctx.fill();
  }
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

function drawOrnament() {
  const W = 260;
  const H = 20;
  const { c, ctx } = makeCanvas(W, H);
  ctx.strokeStyle = 'rgba(245,239,226,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(8, H * 0.5);
  ctx.lineTo(W * 0.5 - 14, H * 0.5);
  ctx.moveTo(W * 0.5 + 14, H * 0.5);
  ctx.lineTo(W - 8, H * 0.5);
  ctx.stroke();
  ctx.fillStyle = 'rgba(245,239,226,0.5)';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 3.4, 0, Math.PI * 2);
  ctx.fill();
  addImage('ui-ornament', 'art/ui/ui-ornament.png', W, H);
  saveCanvas(c, 'art/ui/ui-ornament.png');
  manifest.ui['ui-ornament'] = { key: 'ui-ornament', w: W, h: H };
}

function drawWindArrow() {
  // A white shaft + head so both can be tinted independently and the shaft
  // can stretch without distorting the arrowhead.
  const shaftW = 80;
  const shaftH = 8;
  const shaftCanvas = makeCanvas(shaftW, shaftH);
  const sg = shaftCanvas.ctx;
  sg.fillStyle = '#ffffff';
  sg.beginPath();
  sg.roundRect(0, 2, shaftW, 4, 2);
  sg.fill();
  addImage('ui-wind-shaft', 'art/ui/ui-wind-shaft.png', shaftW, shaftH);
  saveCanvas(shaftCanvas.c, 'art/ui/ui-wind-shaft.png');

  const headW = 16;
  const headH = 16;
  const headCanvas = makeCanvas(headW, headH);
  const hg = headCanvas.ctx;
  hg.fillStyle = '#ffffff';
  hg.beginPath();
  hg.moveTo(1, 1);
  hg.lineTo(headW - 1, headH * 0.5);
  hg.lineTo(1, headH - 1);
  hg.quadraticCurveTo(4, headH * 0.5, 1, 1);
  hg.fill();
  addImage('ui-wind-head', 'art/ui/ui-wind-head.png', headW, headH);
  saveCanvas(headCanvas.c, 'art/ui/ui-wind-head.png');
  manifest.ui['ui-wind-shaft'] = { key: 'ui-wind-shaft', w: shaftW, h: shaftH };
  manifest.ui['ui-wind-head'] = { key: 'ui-wind-head', w: headW, h: headH };
}

function drawLeaf() {
  const W = 64;
  const H = 92;
  const { c, ctx } = makeCanvas(W, H);
  ctx.translate(W * 0.52, H * 0.92);
  ctx.strokeStyle = '#d8b66a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-4, -H * 0.38, 2, -H * 0.82);
  ctx.stroke();

  const leaf = (x, y, rx, ry, angle) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#d8b66a';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,58,20,0.35)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,241,194,0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.5, 0);
    ctx.lineTo(rx * 0.5, 0);
    ctx.stroke();
    ctx.restore();
  };
  leaf(-18, -48, 15, 7, -0.55);
  leaf(20, -62, 16, 7, 0.55);
  leaf(-14, -22, 13, 6, -0.75);
  leaf(18, -30, 14, 6, 0.70);
  leaf(2, -78, 11, 5, 0.05);

  addImage('ui-leaf', 'art/ui/ui-leaf.png', W, H);
  saveCanvas(c, 'art/ui/ui-leaf.png');
  manifest.ui['ui-leaf'] = { key: 'ui-leaf', w: W, h: H };
}

function drawUi() {
  panelTexture('ui-panel', 160, 160, {
    fill: '#10231b',
    border: 'rgba(216,182,106,0.48)',
    radius: 24,
    borderWidth: 2,
  });
  panelTexture('ui-panel-gold', 160, 160, {
    fill: '#0b1420',
    border: 'rgba(255,233,168,0.55)',
    radius: 24,
    borderWidth: 2,
  });
  panelTexture('ui-pill', 160, 96, {
    fill: 'rgba(16,35,27,0.82)',
    border: 'rgba(216,182,106,0.28)',
    radius: 20,
  });
  panelTexture('ui-hud', 220, 180, {
    fill: 'rgba(20,52,38,0.96)',
    border: '#d8b66a',
    radius: 30,
    borderWidth: 2.6,
    innerBorder: 'rgba(255,231,166,0.22)',
  });
  panelTexture('ui-hint', 220, 110, {
    fill: 'rgba(20,52,38,0.92)',
    border: '#d8b66a',
    radius: 26,
    borderWidth: 2.4,
    innerBorder: 'rgba(255,231,166,0.20)',
  });

  const hudThemes = {
    meadow: { fill: 'rgba(20,52,38,0.96)', border: '#d8b66a', inner: 'rgba(255,231,166,0.22)' },
    pine: { fill: 'rgba(17,47,38,0.96)', border: '#d8b66a', inner: 'rgba(220,240,196,0.22)' },
    rock: { fill: 'rgba(32,43,49,0.96)', border: '#c9b78f', inner: 'rgba(230,238,244,0.20)' },
    snow: { fill: 'rgba(28,48,70,0.96)', border: '#d9e6f2', inner: 'rgba(240,250,255,0.28)' },
    needles: { fill: 'rgba(25,33,50,0.96)', border: '#bfd0f0', inner: 'rgba(220,232,255,0.20)' },
    crown: { fill: 'rgba(40,29,58,0.96)', border: '#f0c9e8', inner: 'rgba(255,220,245,0.22)' },
  };
  for (const [id, theme] of Object.entries(hudThemes)) {
    panelTexture(`ui-hud-${id}`, 220, 180, {
      fill: theme.fill,
      border: theme.border,
      radius: 30,
      borderWidth: 2.6,
      innerBorder: theme.inner,
    });
    panelTexture(`ui-hint-${id}`, 220, 110, {
      fill: theme.fill,
      border: theme.border,
      radius: 26,
      borderWidth: 2.4,
      innerBorder: theme.inner,
    });
  }
  drawLeaf();
  drawWindArrow();
  buttonTexture('ui-button-primary', true);
  buttonTexture('ui-button-secondary', false);
  chipTexture('ui-chip', false);
  chipTexture('ui-chip-selected', true);
  chipCardTexture('ui-chip-card', false);
  chipCardTexture('ui-chip-card-selected', true);
  drawBar('ui-bar-bg', false);
  drawBar('ui-bar-fill', true);
  drawOrnament();
  gearIcon('head');
  gearIcon('feet');
  gearIcon('back');
}

/* ------------------------------------------------------------------------- */
/* PWA icons                                                                 */
/* ------------------------------------------------------------------------- */

function drawIcons(headCanvas) {
  const makeIcon = (size, maskable, file) => {
    const c = createCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14202e';
    ctx.fillRect(0, 0, size, size);
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.05, size * 0.5, size * 0.5, size * 0.7);
    bg.addColorStop(0, '#294257');
    bg.addColorStop(1, '#0d1720');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    const inset = maskable ? size * 0.18 : size * 0.10;
    const avail = size - inset * 2;
    const fit = Math.min(avail / headCanvas.width, avail / headCanvas.height) * 0.94;
    const dw = headCanvas.width * fit;
    const dh = headCanvas.height * fit;
    ctx.drawImage(
      headCanvas,
      (size - dw) / 2,
      (size - dh) / 2 - size * 0.02,
      dw,
      dh
    );
    // A small scarf band makes the icon read as the Goat Mountain climber.
    ctx.fillStyle = '#c9524f';
    ctx.beginPath();
    ctx.roundRect(size * 0.36, size * 0.72, size * 0.28, size * 0.055, size * 0.02);
    ctx.fill();
    fs.writeFileSync(path.join(OUT, file), c.toBuffer('image/png'));
  };
  makeIcon(192, false, 'icons/icon-192.png');
  makeIcon(512, false, 'icons/icon-512.png');
  makeIcon(512, true, 'icons/icon-maskable-512.png');
  makeIcon(180, false, 'icons/apple-touch-icon.png');
  makeIcon(32, false, 'icons/favicon-32.png');
}

/* ------------------------------------------------------------------------- */
/* Run                                                                       */
/* ------------------------------------------------------------------------- */

drawGoatShadow();
for (const def of GOATS) buildGoat(def);
drawScarf();
drawHat();
drawCape();
drawBoot();
drawBell();
for (const b of BIOMES) {
  drawSky(b);
  ridgeTexture(b, 0);
  ridgeTexture(b, 1);
  drawLedge(b);
  drawCampFlag(b);
}
drawClouds();
drawTreeline();
drawHills();
drawSun();
drawGroundTerrain();
drawLedgeVines();
drawLedgeOverlays();
drawCampFire();
drawCampTent();
drawCampGround();
drawCampStones();
drawCage();
drawCageFreed();
drawCacheChest();
drawBubble();
drawParticles();
drawUi();

// Reuse the painted bramble head for the PWA icon.
drawIcons(HEAD_CANVASES.get('ibex') ?? HEAD_CANVASES.get('bramble'));

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
console.log(`Generated ${manifest.images.length} raster assets + manifest`);
