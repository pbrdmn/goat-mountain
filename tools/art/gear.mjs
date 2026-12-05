/**
 * Gear art.
 *
 * Two layers of assets live here:
 *  1. Neutral shared overlays (scarf / bell / fallback hat, cape, boot) that are
 *     anchored per skin and tinted at runtime by the goat's scarf colour.
 *  2. Distinct per-set artwork for all six sets × three slots (18 pieces),
 *     registered in manifest.gear and chosen by Goat#applyLook.
 *
 * Anchors stay in the skin manifest; sizes/keys come from manifest.gear.
 */
import { addImage, makeCanvas, manifest, mix, rgba, saveCanvas } from './core.mjs';

/* ------------------------------------------------------------------------- */
/* Set palettes                                                              */
/* ------------------------------------------------------------------------- */

const SET_PALETTES = {
  clover: { main: '#7fbe5e', dark: '#4f8a42', light: '#cfeab4', accent: '#f3e3a8', metal: '#c9b98f', fur: '#f7f0dd' },
  timber: { main: '#7a5a3a', dark: '#4a3524', light: '#c9a06a', accent: '#6f9c4e', metal: '#8d7a5c', fur: '#e8d6b4' },
  scree: { main: '#8a9098', dark: '#565d66', light: '#cdd4dc', accent: '#b9c2cc', metal: '#6b737d', fur: '#d9dde2' },
  frost: { main: '#cfeaff', dark: '#8fb6d6', light: '#ffffff', accent: '#a9cfe8', metal: '#9ab6c9', fur: '#ffffff' },
  spire: { main: '#9aa7b8', dark: '#4b5566', light: '#e3e9f2', accent: '#6d7f99', metal: '#59677a', fur: '#c7d1de' },
  cloud: { main: '#ece7ff', dark: '#b8aee0', light: '#ffffff', accent: '#d8d0ff', metal: '#cfc6ef', fur: '#ffffff' },
};

/* ------------------------------------------------------------------------- */
/* Shared neutral overlays                                                   */
/* ------------------------------------------------------------------------- */

export function drawScarf() {
  const W = 50;
  const H = 36;
  const { c, ctx } = makeCanvas(W, H);
  // Collar wraps the neck: a band that spans the neck width, knot at the
  // front end, tail hanging from the knot down the chest.
  ctx.fillStyle = '#f6efe2';
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.26, W * 0.72, H * 0.34, H * 0.17);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.40)';
  ctx.beginPath();
  ctx.ellipse(W * 0.40, H * 0.34, W * 0.20, H * 0.07, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,65,48,0.22)';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.26, W * 0.72, H * 0.34, H * 0.17);
  ctx.stroke();
  // Hanging tail from the knot, falling down the chest.
  ctx.fillStyle = '#e7dcc9';
  ctx.beginPath();
  ctx.moveTo(W * 0.74, H * 0.54);
  ctx.quadraticCurveTo(W * 0.66, H * 0.72, W * 0.52, H * 0.90);
  ctx.quadraticCurveTo(W * 0.64, H * 0.80, W * 0.72, H * 0.68);
  ctx.quadraticCurveTo(W * 0.78, H * 0.60, W * 0.78, H * 0.54);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,65,48,0.20)';
  ctx.lineWidth = 0.5;
  ctx.stroke();
  // Knot at the front end of the band.
  ctx.fillStyle = '#e7dcc9';
  ctx.beginPath();
  ctx.ellipse(W * 0.78, H * 0.46, W * 0.08, H * 0.11, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,65,48,0.25)';
  ctx.lineWidth = 0.6;
  ctx.stroke();
  addImage('gear-scarf', 'art/gear/scarf.png', W, H);
  saveCanvas(c, 'art/gear/scarf.png');
}

export function drawHat() {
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

export function drawCape() {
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

export function drawBoot() {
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
/* Per-set hats                                                              */
/* ------------------------------------------------------------------------- */

function hatCap(ctx, W, H, p) {
  // Clover Cap: soft rounded cap with a little leaf.
  const g = ctx.createLinearGradient(0, H * 0.16, 0, H * 0.9);
  g.addColorStop(0, p.light);
  g.addColorStop(0.5, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.5, W * 0.34, H * 0.40, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.60, W * 0.72, H * 0.22, H * 0.11);
  ctx.fill();
  ctx.fillStyle = rgba(p.light, 0.5);
  ctx.beginPath();
  ctx.roundRect(W * 0.18, H * 0.62, W * 0.64, H * 0.06, H * 0.03);
  ctx.fill();
  // Leaf sprig.
  ctx.save();
  ctx.translate(W * 0.72, H * 0.44);
  ctx.rotate(0.5);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 0.09, H * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(p.dark, 0.45);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}

function hatHood(ctx, W, H, p) {
  // Timber Hood: pointed hood with a bark trim.
  const g = ctx.createLinearGradient(0, H * 0.1, 0, H * 0.95);
  g.addColorStop(0, p.light);
  g.addColorStop(0.45, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.04);
  ctx.bezierCurveTo(W * 0.82, H * 0.22, W * 0.88, H * 0.58, W * 0.82, H * 0.74);
  ctx.lineTo(W * 0.18, H * 0.74);
  ctx.bezierCurveTo(W * 0.12, H * 0.58, W * 0.18, H * 0.22, W * 0.5, H * 0.04);
  ctx.closePath();
  ctx.fill();
  // Bark trim.
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.68, W * 0.72, H * 0.20, H * 0.08);
  ctx.fill();
  ctx.strokeStyle = rgba('#2f2116', 0.35);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 5; i += 1) {
    const x = W * (0.22 + i * 0.14);
    ctx.beginPath();
    ctx.moveTo(x, H * 0.70);
    ctx.lineTo(x + 0.6, H * 0.86);
    ctx.stroke();
  }
  ctx.fillStyle = rgba(p.light, 0.35);
  ctx.beginPath();
  ctx.ellipse(W * 0.46, H * 0.26, W * 0.12, H * 0.10, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function hatGoggles(ctx, W, H, p, angular = false) {
  // Scree / Spire goggles: strap band plus two lenses.
  const bandY = H * 0.5;
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.06, bandY - H * 0.10, W * 0.88, H * 0.20, H * 0.09);
  ctx.fill();
  ctx.strokeStyle = rgba(p.light, 0.35);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  for (const cx of [W * 0.34, W * 0.66]) {
    const lensW = angular ? W * 0.18 : W * 0.16;
    const lensH = angular ? H * 0.20 : H * 0.24;
    const lg = ctx.createLinearGradient(cx - lensW, bandY - lensH, cx + lensW, bandY + lensH);
    lg.addColorStop(0, p.light);
    lg.addColorStop(0.45, p.main);
    lg.addColorStop(1, p.metal);
    ctx.fillStyle = lg;
    ctx.beginPath();
    if (angular) {
      ctx.moveTo(cx - lensW, bandY - lensH * 0.55);
      ctx.lineTo(cx + lensW, bandY - lensH);
      ctx.lineTo(cx + lensW * 0.92, bandY + lensH * 0.7);
      ctx.lineTo(cx - lensW * 0.9, bandY + lensH * 0.5);
      ctx.closePath();
    } else {
      ctx.ellipse(cx, bandY, lensW, lensH, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.strokeStyle = rgba(p.dark, 0.85);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - lensW * 0.3, bandY - lensH * 0.32, lensW * 0.34, lensH * 0.22, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bridge + rivets.
  ctx.strokeStyle = p.metal;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.46, bandY);
  ctx.lineTo(W * 0.54, bandY);
  ctx.stroke();
  for (const x of [W * 0.12, W * 0.88]) {
    ctx.fillStyle = p.metal;
    ctx.beginPath();
    ctx.arc(x, bandY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function hatFurHood(ctx, W, H, p) {
  // Frost Hood: deep hood ringed with fur.
  const g = ctx.createLinearGradient(0, H * 0.06, 0, H * 0.95);
  g.addColorStop(0, p.light);
  g.addColorStop(0.5, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.03);
  ctx.bezierCurveTo(W * 0.85, H * 0.2, W * 0.92, H * 0.62, W * 0.86, H * 0.76);
  ctx.lineTo(W * 0.14, H * 0.76);
  ctx.bezierCurveTo(W * 0.08, H * 0.62, W * 0.15, H * 0.2, W * 0.5, H * 0.03);
  ctx.closePath();
  ctx.fill();
  // Fur trim.
  ctx.fillStyle = p.fur;
  for (let i = 0; i < 11; i += 1) {
    const x = W * (0.12 + i * 0.076);
    ctx.beginPath();
    ctx.arc(x, H * 0.78 + Math.sin(i) * H * 0.02, H * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgba('#dfe9f2', 0.5);
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(W * (0.2 + i * 0.1), H * 0.80, H * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  // Inner shadow.
  ctx.fillStyle = rgba(p.dark, 0.35);
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.52, W * 0.24, H * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hatCloudCap(ctx, W, H, p) {
  // Cloud Cap: three soft puffs and a pale brim.
  const puff = (cx, cy, r) => {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 1, cx, cy, r);
    g.addColorStop(0, p.light);
    g.addColorStop(0.7, p.main);
    g.addColorStop(1, p.accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  puff(W * 0.32, H * 0.52, H * 0.26);
  puff(W * 0.68, H * 0.52, H * 0.26);
  puff(W * 0.5, H * 0.40, H * 0.30);
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.70, W * 0.72, H * 0.16, H * 0.08);
  ctx.fill();
  ctx.fillStyle = rgba(p.light, 0.6);
  ctx.beginPath();
  ctx.roundRect(W * 0.18, H * 0.71, W * 0.64, H * 0.05, H * 0.025);
  ctx.fill();
  // Tiny sparkle.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(W * 0.6, H * 0.34, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

/* ------------------------------------------------------------------------- */
/* Per-set body pieces                                                       */
/* ------------------------------------------------------------------------- */

function bodyCapeBase(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(0.45, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 0);
  ctx.bezierCurveTo(W * 0.08, H * 0.28, W * 0.02, H * 0.66, W * 0.1, H * 0.92);
  ctx.quadraticCurveTo(W * 0.5, H * 0.78, W * 0.9, H * 0.92);
  ctx.bezierCurveTo(W * 0.98, H * 0.66, W * 0.92, H * 0.28, W * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(p.dark, 0.6);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Collar.
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.28, -H * 0.01, W * 0.44, H * 0.10, H * 0.04);
  ctx.fill();
  ctx.fillStyle = rgba(p.light, 0.4);
  ctx.beginPath();
  ctx.roundRect(W * 0.31, 0, W * 0.38, H * 0.035, H * 0.02);
  ctx.fill();
}

function bodyPicnicCape(ctx, W, H, p) {
  bodyCapeBase(ctx, W, H, p);
  // Gingham checks.
  ctx.save();
  ctx.globalAlpha = 0.30;
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 1.1;
  for (let i = 1; i < 6; i += 1) {
    const y = H * (0.12 + i * 0.13);
    ctx.beginPath();
    ctx.moveTo(W * 0.16, y);
    ctx.quadraticCurveTo(W * 0.5, y + H * 0.03, W * 0.84, y);
    ctx.stroke();
  }
  for (let i = 1; i < 5; i += 1) {
    const x = W * (0.14 + i * 0.18);
    ctx.beginPath();
    ctx.moveTo(x, H * 0.1);
    ctx.quadraticCurveTo(x + W * 0.03, H * 0.5, x - W * 0.02, H * 0.9);
    ctx.stroke();
  }
  ctx.restore();
  // Scalloped hem.
  ctx.fillStyle = p.light;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.arc(W * (0.16 + i * 0.14), H * 0.9, W * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bodyLeafCloak(ctx, W, H, p) {
  // Layered leaf cloak.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(p.accent, p.light, 0.4));
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.32, 0);
  ctx.bezierCurveTo(W * 0.08, H * 0.3, W * 0.06, H * 0.7, W * 0.14, H * 0.94);
  ctx.quadraticCurveTo(W * 0.5, H * 0.8, W * 0.86, H * 0.94);
  ctx.bezierCurveTo(W * 0.94, H * 0.7, W * 0.92, H * 0.3, W * 0.68, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(p.dark, 0.55);
  ctx.lineWidth = 0.8;
  ctx.stroke();
  // Leaf rows.
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 4; i += 1) {
      const x = W * (0.2 + i * 0.2) + (row % 2 ? W * 0.05 : 0);
      const y = H * (0.2 + row * 0.18);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((i % 2 ? 1 : -1) * 0.5);
      ctx.fillStyle = row % 2 ? p.accent : p.main;
      ctx.beginPath();
      ctx.ellipse(0, 0, W * 0.07, H * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(p.dark, 0.4);
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.28, 0, W * 0.44, H * 0.08, H * 0.03);
  ctx.fill();
}

function bodyRockShell(ctx, W, H, p) {
  // Faceted boulder shell.
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.moveTo(W * 0.34, H * 0.04);
  ctx.lineTo(W * 0.66, H * 0.04);
  ctx.lineTo(W * 0.94, H * 0.42);
  ctx.lineTo(W * 0.82, H * 0.9);
  ctx.lineTo(W * 0.18, H * 0.9);
  ctx.lineTo(W * 0.06, H * 0.42);
  ctx.closePath();
  ctx.fill();
  const faces = [
    [0.5, 0.08, 0.78, 0.4, 0.5, 0.62],
    [0.5, 0.08, 0.22, 0.4, 0.5, 0.62],
    [0.5, 0.62, 0.78, 0.4, 0.8, 0.84],
    [0.5, 0.62, 0.22, 0.4, 0.2, 0.84],
    [0.5, 0.62, 0.8, 0.84, 0.2, 0.84],
  ];
  const shades = [p.main, p.light, p.metal, p.main, p.dark];
  faces.forEach((f, i) => {
    ctx.fillStyle = i === 1 ? rgba(p.light, 0.55) : i === 4 ? rgba(p.dark, 0.55) : shades[i];
    ctx.beginPath();
    ctx.moveTo(W * f[0], H * f[1]);
    ctx.lineTo(W * f[2], H * f[3]);
    ctx.lineTo(W * f[4], H * f[5]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(p.dark, 0.35);
    ctx.lineWidth = 0.6;
    ctx.stroke();
  });
  // Rivets on the collar.
  ctx.fillStyle = p.metal;
  for (const x of [0.36, 0.5, 0.64]) {
    ctx.beginPath();
    ctx.arc(W * x, H * 0.07, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bodyFurCape(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(0.6, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 0);
  ctx.bezierCurveTo(W * 0.04, H * 0.3, W * 0.02, H * 0.7, W * 0.14, H * 0.92);
  ctx.quadraticCurveTo(W * 0.5, H * 0.8, W * 0.86, H * 0.92);
  ctx.bezierCurveTo(W * 0.98, H * 0.7, W * 0.96, H * 0.3, W * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  // Fluffy silhouette.
  ctx.fillStyle = p.fur;
  const rand = (n) => (Math.sin(n * 12.9898) * 43758.5453) % 1;
  const edgePts = [];
  for (let i = 0; i < 9; i += 1) edgePts.push([W * (0.13 + i * 0.0925), H * (0.9 + Math.sin(i * 1.7) * 0.02)]);
  for (let i = 0; i < 7; i += 1) edgePts.push([W * (0.09 + i * 0.014), H * (0.84 - i * 0.1)]);
  for (let i = 0; i < 7; i += 1) edgePts.push([W * (0.91 - i * 0.014), H * (0.84 - i * 0.1)]);
  edgePts.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, H * (0.045 + Math.abs(rand(i + 1)) * 0.015), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = rgba(p.dark, 0.55);
  ctx.beginPath();
  ctx.roundRect(W * 0.28, 0, W * 0.44, H * 0.08, H * 0.03);
  ctx.fill();
  ctx.fillStyle = p.fur;
  ctx.beginPath();
  ctx.roundRect(W * 0.3, 0, W * 0.4, H * 0.055, H * 0.025);
  ctx.fill();
}

function bodyRopeHarness(ctx, W, H, p) {
  // Chest harness with crossed rope and a carabiner.
  const strap = (x0, y0, x1, y1, w) => {
    ctx.strokeStyle = p.dark;
    ctx.lineWidth = w + 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = p.main;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = rgba(p.light, 0.45);
    ctx.lineWidth = w * 0.35;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };
  strap(W * 0.32, H * 0.06, W * 0.68, H * 0.88, H * 0.06);
  strap(W * 0.68, H * 0.06, W * 0.32, H * 0.88, H * 0.06);
  strap(W * 0.34, H * 0.06, W * 0.66, H * 0.06, H * 0.05);
  strap(W * 0.34, H * 0.86, W * 0.66, H * 0.86, H * 0.05);
  // Rope coil texture.
  ctx.strokeStyle = rgba(p.light, 0.35);
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 10; i += 1) {
    const t = i / 10;
    ctx.beginPath();
    ctx.moveTo(W * (0.32 + 0.36 * t) - 2, H * (0.06 + 0.82 * t));
    ctx.lineTo(W * (0.32 + 0.36 * t) + 2, H * (0.06 + 0.82 * t));
    ctx.stroke();
  }
  // Carabiner.
  ctx.strokeStyle = p.metal;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, H * 0.48, W * 0.05, H * 0.075, 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.light;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.48, 1.2, 0, Math.PI * 2);
  ctx.fill();
}

function bodyAetherCape(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, rgba(p.light, 0.95));
  g.addColorStop(0.5, rgba(p.main, 0.8));
  g.addColorStop(1, rgba(p.dark, 0.55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(W * 0.3, 0);
  ctx.bezierCurveTo(W * 0.06, H * 0.28, W * 0.0, H * 0.62, W * 0.12, H * 0.86);
  ctx.quadraticCurveTo(W * 0.26, H * 0.8, W * 0.36, H * 0.94);
  ctx.quadraticCurveTo(W * 0.5, H * 0.84, W * 0.64, H * 0.94);
  ctx.quadraticCurveTo(W * 0.74, H * 0.8, W * 0.88, H * 0.86);
  ctx.bezierCurveTo(W * 1.0, H * 0.62, W * 0.94, H * 0.28, W * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(p.accent, 0.7);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  // Wisps.
  ctx.strokeStyle = rgba(p.light, 0.6);
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 4; i += 1) {
    const y = H * (0.32 + i * 0.16);
    ctx.beginPath();
    ctx.moveTo(W * 0.14, y);
    ctx.bezierCurveTo(W * 0.36, y - H * 0.05, W * 0.64, y + H * 0.05, W * 0.86, y);
    ctx.stroke();
  }
  // Sparkles.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y] of [[0.3, 0.3], [0.68, 0.42], [0.44, 0.66], [0.76, 0.74]]) {
    ctx.beginPath();
    ctx.arc(W * x, H * y, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgba(p.dark, 0.4);
  ctx.beginPath();
  ctx.roundRect(W * 0.3, 0, W * 0.4, H * 0.06, H * 0.025);
  ctx.fill();
}

/* ------------------------------------------------------------------------- */
/* Per-set hooves                                                            */
/* ------------------------------------------------------------------------- */

function hoofSoft(ctx, W, H, p) {
  // Rounded soft boot with a cuff.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(1, p.main);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(W * 0.18, H * 0.22, W * 0.64, H * 0.62, H * 0.22);
  ctx.fill();
  ctx.fillStyle = p.dark;
  ctx.beginPath();
  ctx.roundRect(W * 0.16, H * 0.12, W * 0.68, H * 0.22, H * 0.09);
  ctx.fill();
  ctx.strokeStyle = rgba('#3a2a1e', 0.4);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.36);
  ctx.lineTo(W * 0.5, H * 0.82);
  ctx.stroke();
  ctx.fillStyle = rgba(p.light, 0.5);
  ctx.beginPath();
  ctx.ellipse(W * 0.38, H * 0.3, W * 0.14, H * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
}

function hoofBark(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(0.5, p.main);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(W * 0.16, H * 0.18, W * 0.68, H * 0.68, H * 0.14);
  ctx.fill();
  // Bark texture.
  ctx.strokeStyle = rgba(p.dark, 0.6);
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i += 1) {
    const x = W * (0.24 + i * 0.13);
    ctx.beginPath();
    ctx.moveTo(x, H * 0.24);
    ctx.quadraticCurveTo(x + 1.5, H * 0.5, x - 1, H * 0.82);
    ctx.stroke();
  }
  // Cuff.
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.12, W * 0.72, H * 0.16, H * 0.07);
  ctx.fill();
  // Split toe.
  ctx.strokeStyle = 'rgba(20,14,10,0.8)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.64);
  ctx.lineTo(W * 0.5, H * 0.86);
  ctx.stroke();
}

function hoofIron(ctx, W, H, p) {
  // Iron hoof plate with rivets.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(0.45, p.metal);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(W * 0.14, H * 0.16, W * 0.72, H * 0.7, H * 0.12);
  ctx.fill();
  ctx.strokeStyle = rgba('#1f242a', 0.8);
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Rivets.
  ctx.fillStyle = p.light;
  for (const [x, y] of [[0.26, 0.28], [0.74, 0.28], [0.26, 0.74], [0.74, 0.74]]) {
    ctx.beginPath();
    ctx.arc(W * x, H * y, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Split toe and wear line.
  ctx.strokeStyle = 'rgba(15,18,22,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.46);
  ctx.lineTo(W * 0.5, H * 0.86);
  ctx.stroke();
  ctx.strokeStyle = rgba(p.light, 0.35);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, H * 0.4);
  ctx.lineTo(W * 0.8, H * 0.4);
  ctx.stroke();
}

function hoovesSnowshoe(ctx, W, H, p) {
  // Widened woven snowshoe.
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.fillStyle = p.light;
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 0.44, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, W * 0.44, H * 0.34, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Lacing.
  ctx.strokeStyle = rgba(p.dark, 0.55);
  ctx.lineWidth = 0.8;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * W * 0.12, -H * 0.3);
    ctx.lineTo(i * W * 0.12, H * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-W * 0.4, i * H * 0.1);
    ctx.lineTo(W * 0.4, i * H * 0.1);
    ctx.stroke();
  }
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.roundRect(-W * 0.16, -H * 0.06, W * 0.32, H * 0.12, H * 0.04);
  ctx.fill();
  ctx.restore();
}

function hoofSpike(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.light);
  g.addColorStop(0.5, p.metal);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(W * 0.2, H * 0.14, W * 0.6, H * 0.6, H * 0.1);
  ctx.fill();
  ctx.strokeStyle = rgba('#151b24', 0.8);
  ctx.lineWidth = 1;
  ctx.stroke();
  // Spikes along the sole.
  ctx.fillStyle = p.dark;
  for (let i = 0; i < 4; i += 1) {
    const x = W * (0.24 + i * 0.17);
    ctx.beginPath();
    ctx.moveTo(x - W * 0.045, H * 0.74);
    ctx.lineTo(x + W * 0.045, H * 0.74);
    ctx.lineTo(x, H * 0.94);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = rgba(p.light, 0.55);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W * 0.26, H * 0.3);
  ctx.lineTo(W * 0.74, H * 0.3);
  ctx.stroke();
}

function hoofCloud(ctx, W, H, p) {
  // Puffy cloud boot.
  const puff = (cx, cy, r) => {
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 1, cx, cy, r);
    g.addColorStop(0, p.light);
    g.addColorStop(0.75, p.main);
    g.addColorStop(1, p.accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  puff(W * 0.34, H * 0.5, H * 0.28);
  puff(W * 0.66, H * 0.5, H * 0.28);
  puff(W * 0.5, H * 0.36, H * 0.3);
  puff(W * 0.5, H * 0.68, H * 0.24);
  ctx.strokeStyle = rgba(p.dark, 0.5);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H * 0.5);
  ctx.lineTo(W * 0.5, H * 0.84);
  ctx.stroke();
}

/* ------------------------------------------------------------------------- */
/* Registration                                                              */
/* ------------------------------------------------------------------------- */

const HAT_KIND = {
  clover: (ctx, W, H, p) => hatCap(ctx, W, H, p),
  timber: (ctx, W, H, p) => hatHood(ctx, W, H, p),
  scree: (ctx, W, H, p) => hatGoggles(ctx, W, H, p, false),
  frost: (ctx, W, H, p) => hatFurHood(ctx, W, H, p),
  spire: (ctx, W, H, p) => hatGoggles(ctx, W, H, p, true),
  cloud: (ctx, W, H, p) => hatCloudCap(ctx, W, H, p),
};

const BODY_KIND = {
  clover: bodyPicnicCape,
  timber: bodyLeafCloak,
  scree: bodyRockShell,
  frost: bodyFurCape,
  spire: bodyRopeHarness,
  cloud: bodyAetherCape,
};

const HOOF_KIND = {
  clover: hoofSoft,
  timber: hoofBark,
  scree: hoofIron,
  frost: hoovesSnowshoe,
  spire: hoofSpike,
  cloud: hoofCloud,
};

const SLOT_SIZES = {
  hat: { clover: [40, 30], timber: [42, 34], scree: [44, 22], frost: [44, 34], spire: [44, 22], cloud: [42, 30] },
  body: { clover: [52, 36], timber: [52, 38], scree: [54, 34], frost: [54, 38], spire: [44, 32], cloud: [54, 38] },
  hooves: { clover: [20, 18], timber: [20, 18], scree: [20, 18], frost: [28, 18], spire: [20, 18], cloud: [22, 18] },
};

/**
 * Where each hat's anchor point (0.5, 0.85 of its canvas) sits on the head
 * canvas, as fractions of head width/height. Caps and hoods perch on the skull
 * top; goggles sit on the eye line.
 */
const HAT_ANCHOR = {
  clover: [0.52, 0.34],
  timber: [0.52, 0.30],
  scree: [0.58, 0.51],
  frost: [0.52, 0.30],
  spire: [0.58, 0.51],
  cloud: [0.52, 0.30],
};

const SLOT_DRAW = { hat: HAT_KIND, body: BODY_KIND, hooves: HOOF_KIND };

/** Publish manifest.gear[slot][set] = { key, w, h }. */
function registerGearArt() {
  manifest.gear = { hat: {}, body: {}, hooves: {} };
  for (const slot of ['hat', 'body', 'hooves']) {
    for (const [setId, draw] of Object.entries(SLOT_DRAW[slot])) {
      const [w, h] = SLOT_SIZES[slot][setId];
      const key = `gear-${slot}-${setId}`;
      const palette = SET_PALETTES[setId];
      const { c, ctx } = makeCanvas(w, h);
      draw(ctx, w, h, palette);
      addImage(key, `art/gear/${slot}-${setId}.png`, w, h);
      saveCanvas(c, `art/gear/${slot}-${setId}.png`);
      const [fx, fy] = HAT_ANCHOR[setId] ?? [0.52, 0.32];
      manifest.gear[slot][setId] =
        slot === 'hat' ? { key, w, h, fx, fy } : { key, w, h };
    }
  }
}

export function buildGear() {
  drawScarf();
  drawHat();
  drawCape();
  drawBoot();
  registerGearArt();
}
