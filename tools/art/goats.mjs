/**
 * Goats: painted layered rig parts, portraits, minis and the shadow.
 *
 * Each goat is assembled at runtime from body / head / leg / tail sprites plus
 * gear overlays. The manifest contract (origins + sockets) is unchanged by the
 * restyle, so Goat.ts animation keeps working as-is.
 */
import {
  HEAD_CANVASES,
  addImage,
  edge,
  makeCanvas,
  manifest,
  rgba,
  rngSeed,
  saveCanvas,
  textureDabs,
} from './core.mjs';

/* ------------------------------------------------------------------------- */
/* Goat definitions                                                          */
/* ------------------------------------------------------------------------- */

export const GOATS = [
  {
    id: 'bramble',
    name: 'Bramble',
    scarf: '#c9524f',
    body: { w: 60, h: 46 },
    head: { w: 74, h: 74 },
    leg: { w: 18, h: 26 },
    tail: { w: 28, h: 20 },
    coat: { base: '#fff6e4', light: '#fffdf4', dark: '#e9d5b7', belly: '#fbeccf', shade: '#b08c66', horn: '#a97145', hornDark: '#7d4d2c', hoof: '#5a3b28' },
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
    coat: { base: '#fdf4e4', light: '#fffdf5', dark: '#e6d5bd', belly: '#f9ead2', shade: '#ab916f', horn: '#b98a5a', hornDark: '#8a5c35', hoof: '#4e3a2c' },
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
    coat: { base: '#7d6852', light: '#a08a70', dark: '#534638', belly: '#94806a', shade: '#3f332a', horn: '#8a5a3a', hornDark: '#5d3723', hoof: '#2d2621' },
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
    coat: { base: '#d8cfe0', light: '#f3edf8', dark: '#b0a5bc', belly: '#e8e1ef', shade: '#8d809d', horn: '#c7a97a', hornDark: '#95744e', hoof: '#453e4a' },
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
    coat: { base: '#a6b29d', light: '#d8e0cb', dark: '#7d8a74', belly: '#bcc6b0', shade: '#5c6753', horn: '#b7a07a', hornDark: '#8a7050', hoof: '#3f4339' },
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
    coat: { base: '#bd9468', light: '#e6c69b', dark: '#916e4a', belly: '#d6b184', shade: '#6f5237', horn: '#a8794f', hornDark: '#74502f', hoof: '#3a332b' },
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

function bodyPath(ctx, W, H) {
  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.58);
  ctx.bezierCurveTo(W * 0.06, H * 0.38, W * 0.20, H * 0.15, W * 0.45, H * 0.11);
  ctx.bezierCurveTo(W * 0.65, H * 0.07, W * 0.79, H * 0.14, W * 0.88, H * 0.29);
  ctx.bezierCurveTo(W * 0.98, H * 0.44, W * 0.99, H * 0.63, W * 0.91, H * 0.78);
  ctx.bezierCurveTo(W * 0.84, H * 0.94, W * 0.66, H * 0.97, W * 0.50, H * 0.95);
  ctx.bezierCurveTo(W * 0.30, H * 0.97, W * 0.15, H * 0.89, W * 0.11, H * 0.78);
  ctx.bezierCurveTo(W * 0.07, H * 0.71, W * 0.08, H * 0.64, W * 0.08, H * 0.58);
  ctx.closePath();
}

function drawBody(def) {
  const W = def.body.w;
  const H = def.body.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  bodyPath(ctx, W, H);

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
  ctx.fillStyle = rgba(coat.belly, 0.66);
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.74, W * 0.33, H * 0.19, 0.02, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(coat.shade, 0.17);
  ctx.beginPath();
  ctx.ellipse(W * 0.24, H * 0.50, W * 0.18, H * 0.30, -0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = rgba(coat.light, 0.28);
  ctx.beginPath();
  ctx.ellipse(W * 0.68, H * 0.28, W * 0.24, H * 0.18, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Back rim light, then a darker underbelly so the body reads round.
  ctx.fillStyle = rgba(coat.light, 0.36);
  ctx.beginPath();
  ctx.ellipse(W * 0.50, H * 0.15, W * 0.33, H * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shaggy underside wisps.
  const rand = rngSeed(404 + W);
  for (let i = 0; i < 40; i += 1) {
    const x = rand() * W;
    const y = H * (0.70 + rand() * 0.25);
    ctx.strokeStyle = rgba(rand() > 0.45 ? coat.light : coat.dark, 0.22);
    ctx.lineWidth = 0.6 + rand() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 2, y + 2.5, x + 4 + rand() * 5, y + 1);
    ctx.stroke();
  }

  // Shoulder crease and haunch highlight.
  ctx.strokeStyle = rgba(coat.shade, 0.16);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(W * 0.62, H * 0.34);
  ctx.quadraticCurveTo(W * 0.66, H * 0.56, W * 0.60, H * 0.76);
  ctx.stroke();
  ctx.fillStyle = rgba(coat.light, 0.20);
  ctx.beginPath();
  ctx.ellipse(W * 0.20, H * 0.34, W * 0.14, H * 0.10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  bodyPath(ctx, W, H);
  edge(ctx, coat.shade, 1.5, 0.42);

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
  ctx.strokeStyle = 'rgba(52,32,18,0.72)';
  ctx.lineWidth = width + (near ? 3.2 : 2.4);
  ctx.stroke();
  ctx.strokeStyle = near ? coat.horn : coat.hornDark;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = near ? 'rgba(248,222,174,0.40)' : 'rgba(248,222,174,0.18)';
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
    ctx.strokeStyle = near ? 'rgba(58,34,20,0.42)' : 'rgba(58,34,20,0.24)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.32, y - 0.4);
    ctx.lineTo(x + width * 0.34, y + 0.8);
    ctx.stroke();
  }
}

function headPath(ctx, W, H) {
  ctx.beginPath();
  ctx.moveTo(W * 0.24, H * 0.56);
  ctx.bezierCurveTo(W * 0.23, H * 0.35, W * 0.34, H * 0.22, W * 0.50, H * 0.22);
  ctx.bezierCurveTo(W * 0.65, H * 0.22, W * 0.72, H * 0.31, W * 0.76, H * 0.40);
  ctx.bezierCurveTo(W * 0.86, H * 0.42, W * 0.92, H * 0.48, W * 0.91, H * 0.55);
  ctx.bezierCurveTo(W * 0.90, H * 0.62, W * 0.82, H * 0.66, W * 0.74, H * 0.64);
  ctx.bezierCurveTo(W * 0.68, H * 0.72, W * 0.58, H * 0.72, W * 0.51, H * 0.68);
  ctx.bezierCurveTo(W * 0.38, H * 0.70, W * 0.27, H * 0.64, W * 0.24, H * 0.56);
  ctx.closePath();
}

function drawHead(def) {
  const W = def.head.w;
  const H = def.head.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Short, thick neck: the head sits on the shoulders, not on a long stalk.
  // The neck carries the same light-to-base wash as the body's top so the
  // shoulder junction reads as one animal, not a stacked sticker.
  ctx.beginPath();
  ctx.moveTo(W * 0.07, H * 1.00);
  ctx.bezierCurveTo(W * 0.10, H * 0.82, W * 0.19, H * 0.70, W * 0.31, H * 0.61);
  ctx.bezierCurveTo(W * 0.43, H * 0.54, W * 0.55, H * 0.55, W * 0.62, H * 0.62);
  ctx.bezierCurveTo(W * 0.55, H * 0.78, W * 0.50, H * 0.92, W * 0.52, H * 1.00);
  ctx.closePath();
  const neckG = ctx.createLinearGradient(0, H * 0.55, 0, H);
  neckG.addColorStop(0, coat.light);
  neckG.addColorStop(1, coat.base);
  ctx.fillStyle = neckG;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = rgba(coat.dark, 0.22);
  ctx.fillRect(W * 0.09, H * 0.62, W * 0.20, H * 0.38);
  textureDabs(ctx, W, H, [coat.light, coat.dark], 210 + W, 24, 0.055);
  ctx.restore();
  edge(ctx, coat.shade, 1.1, 0.30);

  const ear = (x, y, angle, far) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = far ? rgba(coat.dark, 0.95) : coat.base;
    ctx.beginPath();
    ctx.ellipse(0, 0, W * 0.145 * def.ear, H * 0.045 * def.ear, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warm peach inner ear, like the reference art.
    ctx.fillStyle = far ? 'rgba(178,104,88,0.30)' : 'rgba(232,146,114,0.74)';
    ctx.beginPath();
    ctx.ellipse(-W * 0.01, 0, W * 0.095 * def.ear, H * 0.027 * def.ear, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = far ? 'rgba(255,210,196,0.10)' : 'rgba(255,222,206,0.34)';
    ctx.beginPath();
    ctx.ellipse(-W * 0.03, -H * 0.012, W * 0.045 * def.ear, H * 0.012 * def.ear, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(coat.shade, 0.42);
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  };

  // Far ear and far horn sit behind the skull.
  ear(W * 0.66, H * 0.37, 0.58, true);
  const shapes = HORN_SHAPES[def.horn] ?? HORN_SHAPES.short;
  hornShape(ctx, W, H, shapes[1], def.horn === 'boulder' ? 5.6 : 4.4, false, coat);

  // Round skull with a short, rounded muzzle.
  headPath(ctx, W, H);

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
  ctx.fillStyle = rgba(coat.belly, 0.86);
  ctx.beginPath();
  ctx.ellipse(W * 0.78, H * 0.53, W * 0.115, H * 0.085, -0.05, 0, Math.PI * 2);
  ctx.fill();

  if (def.id === 'ibex' || def.id === 'boulder') {
    ctx.fillStyle = rgba(coat.shade, 0.18);
    ctx.beginPath();
    ctx.ellipse(W * 0.60, H * 0.44, W * 0.12, H * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheek highlight and a soft warm shadow under the jaw.
  ctx.fillStyle = rgba(coat.light, 0.26);
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.39, W * 0.10, H * 0.07, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(coat.shade, 0.10);
  ctx.beginPath();
  ctx.ellipse(W * 0.52, H * 0.66, W * 0.16, H * 0.05, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  headPath(ctx, W, H);
  edge(ctx, coat.shade, 1.2, 0.40);

  // Near horn over the forehead.
  hornShape(ctx, W, H, shapes[0], def.horn === 'boulder' ? 7.0 : 5.4, true, coat);

  // Near ear, angled out and down.
  ear(W * 0.29, H * 0.43, -0.52, false);

  // Forelock tuft between the horns.
  ctx.fillStyle = rgba(coat.light, 0.86);
  ctx.beginPath();
  ctx.moveTo(W * 0.46, H * 0.25);
  ctx.quadraticCurveTo(W * 0.50, H * 0.15, W * 0.58, H * 0.24);
  ctx.quadraticCurveTo(W * 0.51, H * 0.21, W * 0.46, H * 0.25);
  ctx.fill();

  // Large friendly eye: warm iris, dark pupil, two catchlights, soft lid.
  const ex = W * 0.605;
  const ey = H * 0.405;
  const erx = W * 0.055;
  const ery = H * 0.043;
  ctx.fillStyle = 'rgba(60,38,24,0.95)';
  ctx.beginPath();
  ctx.ellipse(ex, ey, erx, ery, -0.08, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(ex - erx * 0.2, ey - ery * 0.3, 1, ex, ey, erx);
  iris.addColorStop(0, '#8a5a34');
  iris.addColorStop(0.72, '#4b2f1d');
  iris.addColorStop(1, '#241611');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.ellipse(ex, ey, erx * 0.82, ery * 0.86, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18,11,8,0.98)';
  ctx.beginPath();
  ctx.ellipse(ex + erx * 0.04, ey + ery * 0.04, erx * 0.44, ery * 0.50, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,253,246,0.98)';
  ctx.beginPath();
  ctx.arc(ex + erx * 0.34, ey - ery * 0.36, W * 0.016, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath();
  ctx.arc(ex - erx * 0.34, ey + ery * 0.18, W * 0.0068, 0, Math.PI * 2);
  ctx.fill();
  // Upper lid and a hint of lower lash.
  ctx.strokeStyle = 'rgba(62,40,26,0.55)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(ex - erx * 1.15, ey - ery * 0.62);
  ctx.quadraticCurveTo(ex, ey - ery * 1.5, ex + erx * 1.12, ey - ery * 0.52);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(62,40,26,0.28)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(ex - erx * 0.95, ey + ery * 0.85);
  ctx.quadraticCurveTo(ex, ey + ery * 1.18, ex + erx * 0.9, ey + ery * 0.7);
  ctx.stroke();

  // Cheek blush.
  ctx.fillStyle = 'rgba(230,150,128,0.18)';
  ctx.beginPath();
  ctx.ellipse(W * 0.55, H * 0.49, W * 0.068, H * 0.036, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Short pink nose and a gentle smile.
  ctx.fillStyle = 'rgba(208,138,126,0.96)';
  ctx.beginPath();
  ctx.ellipse(W * 0.885, H * 0.525, W * 0.032, H * 0.024, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,206,196,0.45)';
  ctx.beginPath();
  ctx.ellipse(W * 0.878, H * 0.518, W * 0.012, H * 0.008, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(80,52,40,0.72)';
  ctx.beginPath();
  ctx.ellipse(W * 0.883, H * 0.529, W * 0.010, H * 0.007, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,43,31,0.55)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W * 0.78, H * 0.60);
  ctx.quadraticCurveTo(W * 0.84, H * 0.628, W * 0.892, H * 0.575);
  ctx.stroke();

  // Long cream beard.
  ctx.save();
  ctx.translate(W * 0.62, H * 0.64);
  ctx.rotate(0.18);
  const bw = W * 0.085;
  const bh = H * 0.26 * def.beard;
  const beardG = ctx.createLinearGradient(0, 0, 0, bh);
  beardG.addColorStop(0, rgba(coat.base, 0.99));
  beardG.addColorStop(1, rgba(coat.light, 0.99));
  ctx.fillStyle = beardG;
  ctx.beginPath();
  ctx.moveTo(-bw, 0);
  ctx.quadraticCurveTo(-bw * 0.95, bh * 0.55, -bw * 0.10, bh);
  ctx.quadraticCurveTo(bw * 0.52, bh * 0.52, bw, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(coat.shade, 0.38);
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

  const legPath = () => {
    ctx.beginPath();
    ctx.moveTo(W * 0.50, H * 0.05);
    ctx.bezierCurveTo(W * 0.30, H * 0.08, W * 0.28, H * 0.30, W * 0.35, H * 0.55);
    ctx.bezierCurveTo(W * 0.39, H * 0.70, W * 0.41, H * 0.80, W * 0.40, H * 0.86);
    ctx.lineTo(W * 0.60, H * 0.86);
    ctx.bezierCurveTo(W * 0.60, H * 0.76, W * 0.63, H * 0.64, W * 0.67, H * 0.52);
    ctx.bezierCurveTo(W * 0.73, H * 0.26, W * 0.68, H * 0.08, W * 0.50, H * 0.05);
    ctx.closePath();
  };

  legPath();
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
  ctx.fillStyle = rgba(coat.light, 0.60);
  ctx.beginPath();
  ctx.ellipse(W * 0.46, H * 0.79, W * 0.19, H * 0.045, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Cloven hoof: two dark toes with a clear split.
  ctx.fillStyle = coat.hoof;
  ctx.beginPath();
  ctx.roundRect(W * 0.26, H * 0.79, W * 0.48, H * 0.20, H * 0.045);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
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

  legPath();
  edge(ctx, coat.shade, 0.9, 0.36);

  // A warm rim light down the outer edge.
  ctx.strokeStyle = rgba(coat.light, 0.35);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W * 0.66, H * 0.16);
  ctx.quadraticCurveTo(W * 0.70, H * 0.42, W * 0.59, H * 0.74);
  ctx.stroke();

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
  ctx.fillStyle = rgba(coat.light, 0.50);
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
  grd.addColorStop(1, mixHex(def.scarf, '#1b1b1b', 0.3));
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.roundRect(W * 0.18, sy, W * 0.56, H * 0.13, H * 0.05);
  ctx.fill();
  ctx.fillStyle = mixHex(def.scarf, '#1b1b1b', 0.18);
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
    ctx.drawImage(parts.leg.c, bodyX + bw * hipF - legW / 2, hipY, legW, legH);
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
    ctx.drawImage(parts.leg.c, bodyX + bw * hipF - legW / 2, hipY, legW, legH);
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
  ctx.fillStyle = mixHex(def.scarf, '#1b1b1b', 0.2);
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

function mixHex(a, b, t) {
  const pa = a.replace('#', '');
  const pb = b.replace('#', '');
  const ch = (s, i) => parseInt(s.slice(i, i + 2), 16);
  const out = [0, 2, 4]
    .map((i) => Math.round(ch(pa, i) + (ch(pb, i) - ch(pa, i)) * t))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('');
  return `#${out}`;
}

/* ------------------------------------------------------------------------- */
/* Build skins                                                               */
/* ------------------------------------------------------------------------- */

export function buildGoat(def) {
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
      originX: 0.72,
      originY: 0.5,
      socketX: -bw * 0.44,
      socketY: -bh * 0.10,
      scale: 1,
    },
    portraitKey: portrait.key,
    miniKey: mini.key,
    mini: { w: mini.w, h: mini.h },
    gear: {
      scarf: { key: 'gear-scarf', w: 44, h: 26, socketX: bw * 0.28, socketY: -bh * 0.30 },
      bell: { key: 'goat-bell', w: 14, h: 16, x: bw * 0.28 + 12, y: -bh * 0.30 + 6 },
      hat: { key: 'gear-hat', w: 36, h: 26, x: hw * (0.50 - originX) - hw * 0.01, y: -hh * 0.58 },
      cape: { key: 'gear-cape', w: 48, h: 64, socketX: bw * 0.02, socketY: -bh * 0.46 },
      boot: { key: 'gear-boot', w: 18, h: 16, y: lh * 0.72 },
    },
    shadow: { key: 'goat-shadow', w: 66 + def.weight * 8, h: 18 },
  };
}

export function drawGoatShadow() {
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

export function drawBell() {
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

export function buildAllGoats() {
  for (const def of GOATS) buildGoat(def);
}
