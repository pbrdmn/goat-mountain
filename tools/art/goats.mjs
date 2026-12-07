/**
 * The hero goat: painted layered rig parts in the storybook kid-goat style —
 * oversized head, huge catchlit eyes, stubby two-segment legs with dark
 * cloven hooves, flicked tail. One goat, no gear overlays.
 *
 * Parts are drawn at design size on transparent canvases; Goat.ts assembles
 * them around a joint hierarchy (hip -> thigh -> knee -> shin).
 */
import {
  HEAD_CANVASES,
  addImage,
  edge,
  makeCanvas,
  manifest,
  rgba,
  saveCanvas,
} from './core.mjs';

/* ------------------------------------------------------------------------- */
/* Hero definition                                                           */
/* ------------------------------------------------------------------------- */

export const GOATS = [
  {
    id: 'bramble',
    name: 'Bramble',
    body: { w: 60, h: 40 },
    head: { w: 84, h: 80 },
    thigh: { w: 16, h: 18 },
    shin: { w: 12, h: 20 },
    tail: { w: 26, h: 18 },
    coat: {
      base: '#fbf3e4',
      light: '#fffcf3',
      shade: '#eadbc0',
      deep: '#d8c2a2',
      belly: '#fdf7ea',
      horn: '#a5714a',
      hornDark: '#6f4b2a',
      hoof: '#4a3527',
      hoofDark: '#32231a',
      ear: '#e8926c',
      nose: '#d98873',
    },
    weight: 1.0,
  },
];

/* ------------------------------------------------------------------------- */
/* Part painters                                                             */
/* ------------------------------------------------------------------------- */

function drawBody(def) {
  const W = def.body.w;
  const H = def.body.h;
  const { c, ctx } = makeCanvas(W, H);
  const coat = def.coat;

  // Plump barrel: high shoulder on the right, round rump on the left.
  ctx.beginPath();
  ctx.moveTo(W * 0.10, H * 0.52);
  ctx.bezierCurveTo(W * 0.08, H * 0.26, W * 0.24, H * 0.10, W * 0.46, H * 0.10);
  ctx.bezierCurveTo(W * 0.68, H * 0.08, W * 0.88, H * 0.20, W * 0.92, H * 0.42);
  ctx.bezierCurveTo(W * 0.95, H * 0.62, W * 0.86, H * 0.84, W * 0.66, H * 0.90);
  ctx.bezierCurveTo(W * 0.44, H * 0.96, W * 0.20, H * 0.92, W * 0.13, H * 0.76);
  ctx.bezierCurveTo(W * 0.09, H * 0.68, W * 0.09, H * 0.60, W * 0.10, H * 0.52);
  ctx.closePath();

  const g = ctx.createLinearGradient(0, H * 0.08, 0, H * 0.96);
  g.addColorStop(0, coat.light);
  g.addColorStop(0.45, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();

  // Belly light and shoulder shade.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = rgba(coat.belly, 0.85);
  ctx.beginPath();
  ctx.ellipse(W * 0.52, H * 0.80, W * 0.30, H * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(coat.deep, 0.30);
  ctx.beginPath();
  ctx.ellipse(W * 0.24, H * 0.34, W * 0.16, H * 0.20, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // A few fur ticks along the back.
  ctx.strokeStyle = rgba(coat.deep, 0.35);
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i += 1) {
    const x = W * (0.30 + i * 0.11);
    ctx.beginPath();
    ctx.moveTo(x, H * 0.14);
    ctx.quadraticCurveTo(x + 2, H * 0.20, x + 1, H * 0.26);
    ctx.stroke();
  }
  ctx.restore();

  edge(ctx, coat.deep, 1.1, 0.32);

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

  const horn = (x, y, dir, len, dark) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(-len * 0.22, len * 0.34);
    ctx.bezierCurveTo(-len * 0.30, -len * 0.16, len * 0.06, -len * 0.56, len * 0.62, -len * 0.62);
    ctx.bezierCurveTo(len * 0.34, -len * 0.30, len * 0.20, len * 0.02, len * 0.18, len * 0.34);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, -len * 0.55, 0, len * 0.34);
    hg.addColorStop(0, dark ? coat.hornDark : coat.horn);
    hg.addColorStop(1, dark ? '#5b3c21' : coat.hornDark);
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.strokeStyle = rgba('#4e331d', 0.75);
    ctx.lineWidth = 1;
    ctx.stroke();
    // Ridge ticks across the horn.
    for (let i = 1; i <= 3; i += 1) {
      const t = i / 4;
      ctx.beginPath();
      ctx.moveTo(-len * 0.18 + t * len * 0.42, len * 0.24 - t * len * 0.62);
      ctx.lineTo(len * 0.02 + t * len * 0.42, len * 0.28 - t * len * 0.60);
      ctx.stroke();
    }
    ctx.restore();
  };

  const ear = (x, y, angle, flip) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(flip, 1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(W * 0.10, -H * 0.10, W * 0.24, -H * 0.10, W * 0.30, H * 0.02);
    ctx.bezierCurveTo(W * 0.22, H * 0.10, W * 0.08, H * 0.10, 0, 0);
    ctx.closePath();
    ctx.fillStyle = coat.base;
    ctx.fill();
    edge(ctx, coat.deep, 0.9, 0.3);
    ctx.beginPath();
    ctx.moveTo(W * 0.05, H * 0.005);
    ctx.bezierCurveTo(W * 0.12, -H * 0.055, W * 0.21, -H * 0.055, W * 0.25, H * 0.015);
    ctx.bezierCurveTo(W * 0.18, H * 0.06, W * 0.10, H * 0.055, W * 0.05, H * 0.005);
    ctx.closePath();
    ctx.fillStyle = rgba(coat.ear, 0.85);
    ctx.fill();
    ctx.restore();
  };

  // Horns and far ear sit behind the skull. Two distinct curved horns,
  // clearly outlined so they never merge into a smear at gameplay scale.
  horn(W * 0.30, H * 0.22, 1, H * 0.34, true);
  horn(W * 0.44, H * 0.18, 1, H * 0.38, false);
  ear(W * 0.62, H * 0.20, -0.8, 1);

  // Skull: big round dome with a soft cheek.
  ctx.beginPath();
  ctx.moveTo(W * 0.16, H * 0.46);
  ctx.bezierCurveTo(W * 0.14, H * 0.22, W * 0.30, H * 0.10, W * 0.48, H * 0.10);
  ctx.bezierCurveTo(W * 0.66, H * 0.10, W * 0.80, H * 0.22, W * 0.80, H * 0.40);
  ctx.bezierCurveTo(W * 0.80, H * 0.52, W * 0.74, H * 0.62, W * 0.64, H * 0.66);
  ctx.bezierCurveTo(W * 0.56, H * 0.74, W * 0.40, H * 0.76, W * 0.30, H * 0.70);
  ctx.bezierCurveTo(W * 0.20, H * 0.64, W * 0.17, H * 0.56, W * 0.16, H * 0.46);
  ctx.closePath();
  const sg = ctx.createLinearGradient(0, H * 0.10, 0, H * 0.76);
  sg.addColorStop(0, coat.light);
  sg.addColorStop(0.5, coat.base);
  sg.addColorStop(1, coat.shade);
  ctx.fillStyle = sg;
  ctx.fill();
  edge(ctx, coat.deep, 1.1, 0.3);

  // Muzzle bump + nose + smile.
  ctx.beginPath();
  ctx.ellipse(W * 0.68, H * 0.52, W * 0.13, H * 0.11, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = rgba(coat.belly, 0.95);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(W * 0.74, H * 0.46, W * 0.045, H * 0.035, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = coat.nose;
  ctx.fill();
  ctx.strokeStyle = rgba('#7a5a44', 0.75);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W * 0.70, H * 0.56);
  ctx.quadraticCurveTo(W * 0.66, H * 0.62, W * 0.60, H * 0.60);
  ctx.stroke();

  // Near ear over the skull edge.
  ear(W * 0.24, H * 0.24, -0.9, -1);

  // Forelock tuft.
  ctx.strokeStyle = rgba(coat.shade, 0.8);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(W * (0.42 + i * 0.04), H * 0.14);
    ctx.quadraticCurveTo(W * (0.46 + i * 0.04), H * 0.06, W * (0.52 + i * 0.04), H * 0.10);
    ctx.stroke();
  }

  // Big friendly eye: dark iris, two catchlights.
  const ex = W * 0.52;
  const ey = H * 0.40;
  ctx.beginPath();
  ctx.ellipse(ex, ey, W * 0.085, H * 0.095, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#33241c';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex - W * 0.026, ey - H * 0.032, W * 0.030, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf6';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex + W * 0.030, ey + H * 0.032, W * 0.013, 0, Math.PI * 2);
  ctx.fillStyle = rgba('#fffdf6', 0.8);
  ctx.fill();

  // Cheek blush.
  ctx.beginPath();
  ctx.ellipse(W * 0.44, H * 0.52, W * 0.06, H * 0.035, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba(coat.ear, 0.22);
  ctx.fill();

  // Beard tuft tucked under the chin.
  ctx.beginPath();
  ctx.moveTo(W * 0.52, H * 0.66);
  ctx.quadraticCurveTo(W * 0.54, H * 0.80, W * 0.48, H * 0.88);
  ctx.quadraticCurveTo(W * 0.44, H * 0.78, W * 0.43, H * 0.68);
  ctx.closePath();
  ctx.fillStyle = coat.light;
  ctx.fill();
  edge(ctx, coat.deep, 0.8, 0.25);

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
  ctx.moveTo(W * 0.5, H * 0.04);
  ctx.bezierCurveTo(W * 0.86, H * 0.08, W * 0.92, H * 0.40, W * 0.80, H * 0.66);
  ctx.bezierCurveTo(W * 0.72, H * 0.88, W * 0.60, H * 0.96, W * 0.5, H * 0.96);
  ctx.bezierCurveTo(W * 0.40, H * 0.96, W * 0.28, H * 0.88, W * 0.20, H * 0.66);
  ctx.bezierCurveTo(W * 0.08, H * 0.40, W * 0.14, H * 0.08, W * 0.5, H * 0.04);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();
  edge(ctx, coat.deep, 0.9, 0.28);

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

  // Cream upper leg narrowing into a dark cloven hoof.
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.02);
  ctx.bezierCurveTo(W * 0.80, H * 0.06, W * 0.78, H * 0.34, W * 0.70, H * 0.52);
  ctx.lineTo(W * 0.70, H * 0.62);
  ctx.lineTo(W * 0.30, H * 0.62);
  ctx.lineTo(W * 0.30, H * 0.52);
  ctx.bezierCurveTo(W * 0.22, H * 0.34, W * 0.20, H * 0.06, W * 0.5, H * 0.02);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  g.addColorStop(0, coat.base);
  g.addColorStop(1, coat.shade);
  ctx.fillStyle = g;
  ctx.fill();

  // Hoof: rounded block with a cloven split.
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.58);
  ctx.lineTo(W * 0.74, H * 0.58);
  ctx.bezierCurveTo(W * 0.80, H * 0.74, W * 0.78, H * 0.90, W * 0.62, H * 0.96);
  ctx.lineTo(W * 0.54, H * 0.96);
  ctx.lineTo(W * 0.52, H * 0.80);
  ctx.lineTo(W * 0.48, H * 0.80);
  ctx.lineTo(W * 0.46, H * 0.96);
  ctx.lineTo(W * 0.38, H * 0.96);
  ctx.bezierCurveTo(W * 0.22, H * 0.90, W * 0.20, H * 0.74, W * 0.26, H * 0.58);
  ctx.closePath();
  const hg = ctx.createLinearGradient(0, H * 0.58, 0, H);
  hg.addColorStop(0, coat.hoof);
  hg.addColorStop(1, coat.hoofDark);
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = rgba(coat.hoofDark, 0.6);
  ctx.lineWidth = 0.7;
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

  // Flicked tuft: pivot at the right edge, tip sweeping up-left.
  ctx.beginPath();
  ctx.moveTo(W * 0.92, H * 0.62);
  ctx.bezierCurveTo(W * 0.60, H * 0.66, W * 0.28, H * 0.56, W * 0.10, H * 0.30);
  ctx.bezierCurveTo(W * 0.06, H * 0.22, W * 0.10, H * 0.14, W * 0.20, H * 0.16);
  ctx.bezierCurveTo(W * 0.42, H * 0.22, W * 0.66, H * 0.34, W * 0.92, H * 0.38);
  ctx.closePath();
  const g = ctx.createLinearGradient(W * 0.9, 0, W * 0.1, H * 0.5);
  g.addColorStop(0, coat.shade);
  g.addColorStop(0.6, coat.base);
  g.addColorStop(1, coat.light);
  ctx.fillStyle = g;
  ctx.fill();
  edge(ctx, coat.deep, 0.9, 0.28);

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
