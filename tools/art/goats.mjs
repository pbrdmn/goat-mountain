/**
 * The hero goat: painted layered rig parts chasing the storybook reference —
 * warm cream watercolour volumes, oversized head with a protruding muzzle,
 * huge catchlit eyes, leaf ears with hot-orange linings, thick ridged horns
 * swept back, and stubby legs ending in big dark cloven hooves.
 *
 * Parts are drawn at design size on transparent canvases; Goat.ts hangs them
 * off its hip -> thigh -> knee -> shin hierarchy.
 */
import {
  HEAD_CANVASES,
  addImage,
  makeCanvas,
  manifest,
  rgba,
  saveCanvas,
  textureDabs,
} from './core.mjs';

/* ------------------------------------------------------------------------- */
/* Hero definition                                                           */
/* ------------------------------------------------------------------------- */

export const GOATS = [
  {
    id: 'bramble',
    name: 'Bramble',
    body: { w: 66, h: 44 },
    head: { w: 76, h: 72 },
    thigh: { w: 17, h: 17 },
    shin: { w: 13, h: 21 },
    tail: { w: 24, h: 18 },
    coat: {
      base: '#fdf6e9',
      light: '#fffcf4',
      shade: '#f0dcc2',
      deep: '#dcC0A0',
      belly: '#fff9ee',
      horn: '#96653c',
      hornDark: '#5e3d20',
      hoof: '#4b3626',
      hoofLight: '#6a4c33',
      ear: '#ef9d7e',
      nose: '#e2907c',
    },
    weight: 1.0,
  },
];

/* Shared soft-edge helpers -------------------------------------------------- */

/** Warm contour: a translucent deepen pass plus a lighter inner kiss. */
function outline(ctx, color, w = 1.1) {
  ctx.strokeStyle = rgba(color, 0.34);
  ctx.lineWidth = w;
  ctx.stroke();
}

function shadeLobe(ctx, x, y, rx, ry, color, alpha, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function highlightArc(ctx, x, y, rx, ry, rot, color, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, Math.max(rx, ry));
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------------- */
/* Part painters                                                             */
/* ------------------------------------------------------------------------- */

function drawBody(def) {
  const W = def.body.w;
  const H = def.body.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Barrel: round rump left, deep chest right, belly sag below.
  ctx.beginPath();
  ctx.moveTo(W * 0.10, H * 0.46);
  ctx.bezierCurveTo(W * 0.10, H * 0.24, W * 0.24, H * 0.12, W * 0.42, H * 0.12);
  ctx.bezierCurveTo(W * 0.52, H * 0.06, W * 0.68, H * 0.06, W * 0.78, H * 0.16);
  ctx.bezierCurveTo(W * 0.92, H * 0.26, W * 0.96, H * 0.44, W * 0.92, H * 0.58);
  ctx.bezierCurveTo(W * 0.88, H * 0.78, W * 0.72, H * 0.92, W * 0.50, H * 0.92);
  ctx.bezierCurveTo(W * 0.28, H * 0.92, W * 0.12, H * 0.74, W * 0.10, H * 0.46);
  ctx.closePath();

  const g = ctx.createLinearGradient(0, H * 0.08, 0, H * 0.95);
  g.addColorStop(0, coat.light);
  g.addColorStop(0.42, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Belly glow, back shadow, shoulder light.
  shadeLobe(ctx, W * 0.52, H * 0.80, W * 0.30, H * 0.18, coat.belly, 0.75);
  shadeLobe(ctx, W * 0.26, H * 0.40, W * 0.16, H * 0.26, coat.deep, 0.30);
  highlightArc(ctx, W * 0.66, H * 0.26, W * 0.20, H * 0.12, -0.3, coat.light, 0.65);
  // Watercolour grain.
  textureDabs(ctx, W, H, [coat.light, coat.shade], 71, 46, 0.05);
  ctx.restore();

  outline(ctx, coat.deep, 1.1);
  // Soft top-light kiss along the spine.
  ctx.strokeStyle = rgba(coat.light, 0.5);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.34, H * 0.16);
  ctx.quadraticCurveTo(W * 0.56, H * 0.08, W * 0.74, H * 0.16);
  ctx.stroke();

  const key = `goat-${def.id}-body`;
  addImage(key, `art/goats/${def.id}-body.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-body.png`);
  return { key, w: W, h: H, c };
}

function drawHead(def) {
  const W = def.head.w;
  const H = def.head.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  const horn = (bx, by, cx, cy, tx, ty, dark) => {
    // Tapered sweep built from stacked discs along a quadratic arc: robust
    // thick-at-base, pointed-at-tip horns with a scimitar curve.
    const N = 16;
    for (let i = 0; i <= N; i += 1) {
      const t = i / N;
      const mt = 1 - t;
      const x = mt * mt * bx + 2 * mt * t * cx + t * t * tx;
      const y = mt * mt * by + 2 * mt * t * cy + t * t * ty;
      const r = (dark ? 5.2 : 6.0) * (1 - t * 0.62);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.6, r), 0, Math.PI * 2);
      const mixT = t;
      const rr = Math.round(
        (dark ? 94 : 150) + ((dark ? 74 : 94) - (dark ? 94 : 150)) * mixT
      );
      const gg = Math.round(
        (dark ? 61 : 101) + ((dark ? 47 : 61) - (dark ? 61 : 101)) * mixT
      );
      const bb = Math.round(
        (dark ? 32 : 60) + ((dark ? 24 : 32) - (dark ? 32 : 60)) * mixT
      );
      ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
      ctx.fill();
    }
    // Ridge notches across the sweep.
    ctx.strokeStyle = rgba('#3a2612', 0.55);
    ctx.lineWidth = 0.9;
    for (const t of [0.3, 0.55, 0.78]) {
      const mt = 1 - t;
      const x = mt * mt * bx + 2 * mt * t * cx + t * t * tx;
      const y = mt * mt * by + 2 * mt * t * cy + t * t * ty;
      const nx = 2 * (mt * (cx - bx) + t * (tx - cx));
      const ny = 2 * (mt * (cy - by) + t * (ty - cy));
      const nl = Math.hypot(nx, ny) || 1;
      const half = 4.2 * (1 - t * 0.7);
      ctx.beginPath();
      ctx.moveTo(x - (ny / nl) * half, y + (nx / nl) * half);
      ctx.lineTo(x + (ny / nl) * half, y - (nx / nl) * half);
      ctx.stroke();
    }
  };

  const ear = (x, y, angle, mirror) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(mirror, 1);
    // Leaf petal pointing out and up.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(W * 0.10, -H * 0.16, W * 0.26, -H * 0.20, W * 0.34, -H * 0.10);
    ctx.bezierCurveTo(W * 0.30, H * 0.02, W * 0.14, H * 0.08, 0, 0);
    ctx.closePath();
    const eg = ctx.createLinearGradient(0, 0, W * 0.34, -H * 0.12);
    eg.addColorStop(0, coat.shade);
    eg.addColorStop(1, coat.base);
    ctx.fillStyle = eg;
    ctx.fill();
    outline(ctx, coat.deep, 0.9);
    // Hot inner lining.
    ctx.beginPath();
    ctx.moveTo(W * 0.05, -H * 0.01);
    ctx.bezierCurveTo(W * 0.12, -H * 0.11, W * 0.23, -H * 0.14, W * 0.28, -H * 0.08);
    ctx.bezierCurveTo(W * 0.24, H * 0.00, W * 0.12, H * 0.04, W * 0.05, -H * 0.01);
    ctx.closePath();
    ctx.fillStyle = rgba(coat.ear, 0.9);
    ctx.fill();
    ctx.restore();
  };

  // Horns first (behind skull): thick ribbed scimitars sweeping back-up.
  horn(W * 0.36, H * 0.26, W * 0.18, H * 0.10, W * 0.24, H * 0.00, true);
  horn(W * 0.50, H * 0.24, W * 0.32, H * 0.08, W * 0.40, H * 0.00, false);
  // Far ear peeks over the skull.
  ear(W * 0.56, H * 0.26, -0.35, 1);

  // Skull dome.
  ctx.beginPath();
  ctx.moveTo(W * 0.14, H * 0.46);
  ctx.bezierCurveTo(W * 0.13, H * 0.24, W * 0.26, H * 0.12, W * 0.44, H * 0.12);
  ctx.bezierCurveTo(W * 0.62, H * 0.12, W * 0.74, H * 0.24, W * 0.74, H * 0.42);
  ctx.bezierCurveTo(W * 0.74, H * 0.58, W * 0.62, H * 0.70, W * 0.44, H * 0.70);
  ctx.bezierCurveTo(W * 0.26, H * 0.70, W * 0.15, H * 0.62, W * 0.14, H * 0.46);
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, H * 0.12, 0, H * 0.72);
  sg.addColorStop(0, coat.light);
  sg.addColorStop(0.5, coat.base);
  sg.addColorStop(1, coat.shade);
  ctx.fillStyle = sg;
  ctx.fill();
  ctx.save();
  ctx.clip();
  shadeLobe(ctx, W * 0.26, H * 0.52, W * 0.12, H * 0.14, coat.deep, 0.28);
  highlightArc(ctx, W * 0.40, H * 0.22, W * 0.16, H * 0.08, -0.2, coat.light, 0.6);
  textureDabs(ctx, W, H, [coat.light, coat.shade], 83, 26, 0.045);
  ctx.restore();
  outline(ctx, coat.deep, 1.0);

  // Muzzle bump protruding past the cheek, with nose and smile.
  ctx.beginPath();
  ctx.ellipse(W * 0.68, H * 0.50, W * 0.15, H * 0.13, 0.12, 0, Math.PI * 2);
  const mg = ctx.createLinearGradient(0, H * 0.38, 0, H * 0.62);
  mg.addColorStop(0, coat.belly);
  mg.addColorStop(1, coat.shade);
  ctx.fillStyle = mg;
  ctx.fill();
  outline(ctx, coat.deep, 0.9);
  ctx.beginPath();
  ctx.ellipse(W * 0.76, H * 0.44, W * 0.045, H * 0.034, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = coat.nose;
  ctx.fill();
  ctx.strokeStyle = rgba('#8a5a44', 0.7);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(W * 0.74, H * 0.52);
  ctx.quadraticCurveTo(W * 0.68, H * 0.58, W * 0.60, H * 0.55);
  ctx.stroke();

  // Near ear over the skull edge, angled up-left.
  ear(W * 0.24, H * 0.30, -0.55, -1);

  // Forelock curls.
  ctx.strokeStyle = rgba(coat.shade, 0.9);
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(W * (0.42 + i * 0.05), H * 0.16);
    ctx.quadraticCurveTo(W * (0.46 + i * 0.05), H * 0.06, W * (0.53 + i * 0.05), H * 0.11);
    ctx.stroke();
  }

  // Big chocolate eye with two catchlights.
  const ex = W * 0.52;
  const ey = H * 0.42;
  ctx.beginPath();
  ctx.ellipse(ex, ey, W * 0.082, H * 0.10, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#2f2018';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex - W * 0.028, ey - H * 0.036, W * 0.032, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex + W * 0.030, ey + H * 0.034, W * 0.014, 0, Math.PI * 2);
  ctx.fillStyle = rgba('#fffdf6', 0.85);
  ctx.fill();

  // Cheek blush.
  shadeLobe(ctx, W * 0.42, H * 0.54, W * 0.07, H * 0.04, coat.ear, 0.25);

  // Beard tuft tucked under the chin.
  ctx.beginPath();
  ctx.moveTo(W * 0.56, H * 0.64);
  ctx.quadraticCurveTo(W * 0.58, H * 0.78, W * 0.52, H * 0.88);
  ctx.quadraticCurveTo(W * 0.47, H * 0.76, W * 0.46, H * 0.66);
  ctx.closePath();
  ctx.fillStyle = coat.light;
  ctx.fill();
  outline(ctx, coat.deep, 0.7);

  HEAD_CANVASES.set(def.id, c);
  const key = `goat-${def.id}-head`;
  addImage(key, `art/goats/${def.id}-head.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-head.png`);
  return { key, w: W, h: H };
}

function drawThigh(def) {
  const W = def.thigh.w;
  const H = def.thigh.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.02);
  ctx.bezierCurveTo(W * 0.88, H * 0.06, W * 0.94, H * 0.42, W * 0.78, H * 0.70);
  ctx.bezierCurveTo(W * 0.68, H * 0.90, W * 0.58, H * 0.98, W * 0.5, H * 0.98);
  ctx.bezierCurveTo(W * 0.42, H * 0.98, W * 0.32, H * 0.90, W * 0.22, H * 0.70);
  ctx.bezierCurveTo(W * 0.06, H * 0.42, W * 0.12, H * 0.06, W * 0.5, H * 0.02);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ctx.clip();
  highlightArc(ctx, W * 0.38, H * 0.30, W * 0.16, H * 0.22, 0, coat.light, 0.5);
  shadeLobe(ctx, W * 0.72, H * 0.60, W * 0.14, H * 0.24, coat.deep, 0.25);
  ctx.restore();
  outline(ctx, coat.deep, 0.9);

  const key = `goat-${def.id}-thigh`;
  addImage(key, `art/goats/${def.id}-thigh.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-thigh.png`);
  return { key, w: W, h: H };
}

function drawShin(def) {
  const W = def.shin.w;
  const H = def.shin.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Slim cream shank flaring into a big cloven hoof boot.
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.02);
  ctx.bezierCurveTo(W * 0.76, H * 0.06, W * 0.72, H * 0.26, W * 0.66, H * 0.40);
  ctx.lineTo(W * 0.34, H * 0.40);
  ctx.bezierCurveTo(W * 0.28, H * 0.26, W * 0.24, H * 0.06, W * 0.5, H * 0.02);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.5);
  g.addColorStop(0, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();

  // Fur cuff where leg meets hoof.
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.40);
  for (let i = 0; i < 4; i += 1) {
    const x0 = W * (0.26 + i * 0.12);
    ctx.quadraticCurveTo(x0 + W * 0.06, H * 0.48, x0 + W * 0.12, H * 0.40);
  }
  ctx.lineTo(W * 0.74, H * 0.36);
  ctx.lineTo(W * 0.26, H * 0.36);
  ctx.closePath();
  ctx.fillStyle = coat.light;
  ctx.fill();

  // Hoof boot: flared, rounded, with a cloven split and wet highlight.
  ctx.beginPath();
  ctx.moveTo(W * 0.22, H * 0.42);
  ctx.lineTo(W * 0.78, H * 0.42);
  ctx.bezierCurveTo(W * 0.88, H * 0.62, W * 0.86, H * 0.88, W * 0.66, H * 0.97);
  ctx.lineTo(W * 0.55, H * 0.97);
  ctx.lineTo(W * 0.52, H * 0.76);
  ctx.lineTo(W * 0.48, H * 0.76);
  ctx.lineTo(W * 0.45, H * 0.97);
  ctx.lineTo(W * 0.34, H * 0.97);
  ctx.bezierCurveTo(W * 0.14, H * 0.88, W * 0.12, H * 0.62, W * 0.22, H * 0.42);
  ctx.closePath();
  const hg = ctx.createLinearGradient(0, H * 0.48, 0, H);
  hg.addColorStop(0, coat.hoofLight);
  hg.addColorStop(0.5, coat.hoof);
  hg.addColorStop(1, '#33241a');
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = rgba('#2a1d14', 0.5);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = rgba('#8a6a4c', 0.5);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W * 0.30, H * 0.56);
  ctx.quadraticCurveTo(W * 0.28, H * 0.72, W * 0.34, H * 0.84);
  ctx.stroke();

  const key = `goat-${def.id}-shin`;
  addImage(key, `art/goats/${def.id}-shin.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-shin.png`);
  return { key, w: W, h: H };
}

function drawTail(def) {
  const W = def.tail.w;
  const H = def.tail.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Comma flick: pivot right, body sweeping up-left, tip curling right.
  ctx.beginPath();
  ctx.moveTo(W * 0.94, H * 0.66);
  ctx.bezierCurveTo(W * 0.62, H * 0.74, W * 0.30, H * 0.62, W * 0.14, H * 0.38);
  ctx.bezierCurveTo(W * 0.06, H * 0.26, W * 0.10, H * 0.12, W * 0.22, H * 0.14);
  ctx.bezierCurveTo(W * 0.30, H * 0.16, W * 0.32, H * 0.26, W * 0.26, H * 0.32);
  ctx.bezierCurveTo(W * 0.40, H * 0.44, W * 0.66, H * 0.44, W * 0.94, H * 0.40);
  ctx.closePath();
  const g = ctx.createLinearGradient(W * 0.9, H * 0.6, W * 0.1, H * 0.2);
  g.addColorStop(0, coat.shade);
  g.addColorStop(0.55, coat.base);
  g.addColorStop(1, coat.light);
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, coat.deep, 0.8);
  highlightArc(ctx, W * 0.30, H * 0.30, W * 0.12, H * 0.08, -0.6, coat.light, 0.5);

  const key = `goat-${def.id}-tail`;
  addImage(key, `art/goats/${def.id}-tail.png`, W, H);
  saveCanvas(c, `art/goats/${def.id}-tail.png`);
  return { key, w: W, h: H };
}

/* ------------------------------------------------------------------------- */
/* Shadow                                                                    */
/* ------------------------------------------------------------------------- */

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

/* ------------------------------------------------------------------------- */
/* Build skin                                                                */
/* ------------------------------------------------------------------------- */

export function buildGoat(def) {
  const body = drawBody(def);
  const head = drawHead(def);
  const thigh = drawThigh(def);
  const shin = drawShin(def);
  const tail = drawTail(def);

  const bw = def.body.w;
  const bh = def.body.h;
  const hw = def.head.w;
  const hh = def.head.h;

  manifest.skins[def.id] = {
    id: def.id,
    name: def.name,
    weight: def.weight,
    body: { key: body.key, w: bw, h: bh },
    head: {
      key: head.key,
      w: hw,
      h: hh,
      originX: 0.34,
      originY: 0.78,
      socketX: bw * 0.30,
      socketY: -bh * 0.16,
      scale: 1,
    },
    leg: {
      thigh: { key: thigh.key, w: def.thigh.w, h: def.thigh.h },
      shin: { key: shin.key, w: def.shin.w, h: def.shin.h },
      hips: [
        { x: -bw * 0.28, y: bh * 0.22, scale: 0.92, back: true, phase: 0.0 },
        { x: -bw * 0.10, y: bh * 0.26, scale: 0.97, back: true, phase: 1.7 },
        { x: bw * 0.12, y: bh * 0.26, scale: 1.0, back: false, phase: 0.8 },
        { x: bw * 0.30, y: bh * 0.22, scale: 1.05, back: false, phase: 2.4 },
      ],
    },
    tail: {
      key: tail.key,
      w: def.tail.w,
      h: def.tail.h,
      originX: 0.86,
      originY: 0.5,
      socketX: -bw * 0.42,
      socketY: -bh * 0.12,
      scale: 1,
    },
    shadow: { key: 'goat-shadow', w: 66 + def.weight * 8, h: 18 },
  };
}

export function buildAllGoats() {
  for (const def of GOATS) buildGoat(def);
}
