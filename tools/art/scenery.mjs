/**
 * Biome scenery: skies, ridge layers, clouds, treeline, hills, sun and the
 * foreground ground terrain.
 *
 * Each painter first looks for an optional painted plate under art-source/
 * (hybrid pipeline) and falls back to deterministic Canvas painting when the
 * plate is absent.
 */
import { createCanvas } from '@napi-rs/canvas';
import {
  addImage,
  manifest,
  mix,
  rgba,
  rngSeed,
  saveCanvas,
  savePlateIfPresent,
} from './core.mjs';

async function plate(rel, w, h, key, outRel, scale) {
  try {
    return await savePlateIfPresent(rel, w, h, key, outRel, scale);
  } catch (err) {
    console.warn(`art: could not use plate ${rel} (${err.message}); painting fallback`);
    return false;
  }
}

export const BIOMES = [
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

async function drawSky(b) {
  const W = 360;
  const H = 640;
  const key = `sky-${b.id}`;
  const rel = `art/bg/sky-${b.id}.png`;
  if (await plate(`biomes/${b.id}/sky.png`, W, H, key, rel, 2)) {
    manifest.env.sky[b.id] = key;
    return;
  }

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
    ctx.fillStyle = `rgba(${light ? '255,250,235' : '20,30,40'},${0.008 + rand() * 0.016})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm glow around the sun's horizon band (sun sits upper-right in game).
  const haze = ctx.createRadialGradient(W * 0.78, H * 0.24, 10, W * 0.78, H * 0.24, W * 0.72);
  haze.addColorStop(0, 'rgba(255,246,214,0.42)');
  haze.addColorStop(0.5, 'rgba(255,238,196,0.16)');
  haze.addColorStop(1, 'rgba(255,242,200,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H);

  // Soft warm band along the horizon, then a gentle top vignette.
  const band = ctx.createLinearGradient(0, H * 0.52, 0, H * 0.78);
  band.addColorStop(0, 'rgba(255,236,190,0)');
  band.addColorStop(0.55, 'rgba(255,232,178,0.18)');
  band.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, H * 0.52, W, H * 0.26);

  const vignette = ctx.createLinearGradient(0, 0, 0, H * 0.26);
  vignette.addColorStop(0, 'rgba(20,40,70,0.12)');
  vignette.addColorStop(1, 'rgba(20,40,70,0)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H * 0.26);

  // Faint stars for the night-side biomes.
  if (b.id === 'needles' || b.id === 'crown') {
    const starRand = rngSeed(700 + b.id.length * 7);
    const count = b.id === 'crown' ? 90 : 60;
    for (let i = 0; i < count; i += 1) {
      const x = starRand() * W;
      const y = starRand() * H * 0.5;
      const r = 0.4 + starRand() * 1.2;
      ctx.fillStyle = `rgba(255,255,255,${0.2 + starRand() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (b.id === 'crown') {
      // A few brighter stars with a cross-glint.
      for (let i = 0; i < 6; i += 1) {
        const x = starRand() * W;
        const y = starRand() * H * 0.4;
        ctx.strokeStyle = 'rgba(255,255,255,0.5)';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x, y + 3);
        ctx.stroke();
      }
    }
  }

  manifest.env.sky[b.id] = key;
  addImage(key, rel, W, H, 2);
  saveCanvas(c, rel);
}

async function ridgeTexture(b, layer) {
  const W = 720;
  const H = 1400;
  const far = layer === 0;
  const key = `ridge-${b.id}-${far ? 'far' : 'near'}`;
  const rel = `art/bg/${key}.png`;
  if (await plate(`biomes/${b.id}/ridge-${far ? 'far' : 'near'}.png`, W, H, key, rel, 1)) {
    if (!manifest.env.ridge[b.id]) manifest.env.ridge[b.id] = {};
    manifest.env.ridge[b.id][far ? 'far' : 'near'] = key;
    return;
  }

  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  const rand = rngSeed(1200 + b.id.length * 61 + layer * 29);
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

  // Fine painted rock grain (kept small so it reads as texture, not streaks).
  const grain = rngSeed(1500 + layer * 11);
  for (let i = 0; i < 320; i += 1) {
    const x = grain() * W;
    const y = grain() * H;
    ctx.fillStyle = `rgba(${grain() > 0.5 ? '235,244,255' : '12,22,34'},${0.02 + grain() * 0.05})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 3 + grain() * 18, 0.8 + grain() * 2.4, (grain() - 0.5) * 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 14; i += 1) {
    const x = rand() * W;
    const y = 700 + rand() * 600;
    ctx.fillStyle = `rgba(10,20,32,${0.015 + rand() * 0.02})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + rand() * 24, y + 20 + rand() * 44);
    ctx.lineTo(x - 5 + rand() * 10, y + 40 + rand() * 60);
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

  // Warm atmospheric haze across the lower slopes so ranges recede in layers.
  const baseHaze = ctx.createLinearGradient(0, H * 0.52, 0, H);
  baseHaze.addColorStop(0, rgba(b.art.horizon, 0));
  baseHaze.addColorStop(0.55, rgba(b.art.horizon, 0.10));
  baseHaze.addColorStop(1, rgba(b.art.horizon, 0.30));
  ctx.fillStyle = baseHaze;
  ctx.fillRect(0, H * 0.52, W, H * 0.48);
  ctx.restore();

  if (!manifest.env.ridge[b.id]) manifest.env.ridge[b.id] = {};
  manifest.env.ridge[b.id][far ? 'far' : 'near'] = key;
  addImage(key, rel, W, H, 1);
  saveCanvas(c, rel);
}

async function drawClouds() {
  const W = 760;
  const H = 430;
  if (await plate('shared/clouds.png', W, H, 'bg-clouds', 'art/bg/bg-clouds.png')) return;

  const { c, ctx } = makeCtx(W, H);
  const rand = rngSeed(1717);
  const clouds = [
    { x: 100, y: 150, s: 1.1 },
    { x: 300, y: 90, s: 0.85 },
    { x: 470, y: 180, s: 0.7 },
    { x: 600, y: 190, s: 1.3 },
    { x: 700, y: 80, s: 0.6 },
  ];
  for (const cloud of clouds) {
    const puffs = 5 + Math.floor(rand() * 3);
    // Flat warm base, then rounded lit crowns.
    for (let i = 0; i < puffs; i += 1) {
      const px = cloud.x + (i - puffs / 2) * 36 * cloud.s + (rand() - 0.5) * 16;
      const py = cloud.y + (rand() - 0.5) * 12 + 6 * cloud.s;
      const rw = (30 + rand() * 32) * cloud.s;
      const rh = (16 + rand() * 14) * cloud.s;
      const grad = ctx.createRadialGradient(px, py - rh * 0.4, 2, px, py, rw);
      grad.addColorStop(0, 'rgba(255,251,235,0.82)');
      grad.addColorStop(0.6, 'rgba(255,243,214,0.5)');
      grad.addColorStop(1, 'rgba(255,238,205,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bright crowns.
    for (let i = 0; i < puffs - 1; i += 1) {
      const px = cloud.x + (i - (puffs - 1) / 2) * 30 * cloud.s + (rand() - 0.5) * 14;
      const py = cloud.y - (6 + rand() * 18) * cloud.s;
      const r = (18 + rand() * 18) * cloud.s;
      const grad = ctx.createRadialGradient(px, py - r * 0.4, 1, px, py, r);
      grad.addColorStop(0, 'rgba(255,253,244,0.8)');
      grad.addColorStop(0.7, 'rgba(255,246,224,0.42)');
      grad.addColorStop(1, 'rgba(255,240,210,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  addImage('bg-clouds', 'art/bg/bg-clouds.png', W, H);
  saveCanvas(c, 'art/bg/bg-clouds.png');
}

async function drawTreeline() {
  const W = 760;
  const H = 360;
  if (await plate('shared/treeline.png', W, H, 'bg-treeline', 'art/bg/bg-treeline.png')) return;

  const { c, ctx } = makeCtx(W, H);
  const rand = rngSeed(1818);
  const baseY = H * 0.92;

  const pine = (x, base, h, w) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 2.5, base - h * 0.30, 5, h * 0.31);
    for (let layer = 0; layer < 5; layer += 1) {
      const ly = base - h * (0.20 + layer * 0.155);
      const lw = w * (1 - layer * 0.15) * (layer % 2 ? 0.94 : 1);
      const droop = h * 0.035;
      ctx.beginPath();
      ctx.moveTo(x - lw * 0.5, ly);
      ctx.quadraticCurveTo(x - lw * 0.16, ly - h * 0.10, x, ly - h * 0.46);
      ctx.quadraticCurveTo(x + lw * 0.16, ly - h * 0.10, x + lw * 0.5, ly);
      ctx.quadraticCurveTo(x + lw * 0.12, ly + droop * 0.4, x, ly + droop);
      ctx.quadraticCurveTo(x - lw * 0.12, ly + droop * 0.4, x - lw * 0.5, ly);
      ctx.fill();
    }
  };

  // Pines frame the sides, leaving the central valley/camp clearing open.
  for (let i = 0; i < 6; i += 1) {
    const x = 20 + i * 38 + rand() * 18;
    pine(x, baseY + rand() * 14, 100 + rand() * 115, 50 + rand() * 30);
  }
  for (let i = 0; i < 6; i += 1) {
    const x = 530 + i * 38 + rand() * 18;
    pine(x, baseY + rand() * 14, 100 + rand() * 115, 50 + rand() * 30);
  }
  for (let i = 0; i < 4; i += 1) {
    pine(280 + i * 58 + rand() * 16, baseY + 26, 52 + rand() * 42, 28 + rand() * 16);
  }

  // Low bush mounds tie the trunks into the ground line.
  for (let i = 0; i < 10; i += 1) {
    const x = rand() * W;
    const r = 14 + rand() * 26;
    ctx.beginPath();
    ctx.ellipse(x, baseY + 16 + rand() * 8, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  addImage('bg-treeline', 'art/bg/bg-treeline.png', W, H);
  saveCanvas(c, 'art/bg/bg-treeline.png');
}

async function drawHills() {
  const W = 760;
  const H = 460;
  if (await plate('shared/hills.png', W, H, 'bg-hills', 'art/bg/bg-hills.png')) return;

  const { c, ctx } = makeCtx(W, H);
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

async function drawSun() {
  const W = 128;
  const H = 128;
  if (await plate('shared/sun.png', W, H, 'sun', 'art/bg/sun.png')) return;

  const { c, ctx } = makeCtx(W, H);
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

async function drawGroundTerrain() {
  const W = 720;
  const H = 600;
  if (await plate('shared/ground.png', W, H, 'ground-terrain', 'art/env/ground-terrain.png', 1)) return;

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

/** Local helper so this module only needs createCanvas + scale setup. */
function makeCtx(W, H, scale = 2) {
  const c = createCanvas(Math.round(W * scale), Math.round(H * scale));
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  return { c, ctx };
}

export async function buildScenery() {
  for (const b of BIOMES) {
    await drawSky(b);
    await ridgeTexture(b, 0);
    await ridgeTexture(b, 1);
  }
  await drawClouds();
  await drawTreeline();
  await drawHills();
  await drawSun();
  await drawGroundTerrain();
}
