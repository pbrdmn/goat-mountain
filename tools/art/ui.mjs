/**
 * UI chrome: HUD / hint panels, buttons, chips, bars, ornaments and icons.
 */
import {
  addImage,
  makeCanvas,
  manifest,
  rngSeed,
  saveCanvas,
} from './core.mjs';

function panelTexture(key, W, H, opts) {
  const { c, ctx } = makeCanvas(W, H);
  const r = opts.radius ?? 22;
  // Soft vertical wash instead of a flat fill, so plates read as painted card.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, opts.fill ?? '#101c27');
  g.addColorStop(1, opts.fillBottom ?? shade(opts.fill ?? '#101c27', -14));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(2, 2, W - 4, H - 4, r);
  ctx.fill();
  // One thin gold line outside; inner hairline only for non-simple plates.
  ctx.strokeStyle = opts.border ?? 'rgba(255,255,255,0.10)';
  ctx.lineWidth = opts.borderWidth ?? 1.6;
  ctx.stroke();
  if (!opts.simple) {
    ctx.strokeStyle = opts.innerBorder ?? 'rgba(255,231,166,0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(6.5, 6.5, W - 13, H - 13, Math.max(2, r - 4));
    ctx.stroke();
  }
  // Whisper of grain so the flat areas do not look sterile.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(4, 4, W - 8, H - 8, r - 2);
  ctx.clip();
  const rand = rngSeed(3000 + key.length);
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.006 + rand() * 0.01})`;
    ctx.beginPath();
    ctx.ellipse(rand() * W, rand() * H, 10 + rand() * 40, 2 + rand() * 6, rand(), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  addImage(key, `art/ui/${key}.png`, W, H);
  saveCanvas(c, `art/ui/${key}.png`);
  manifest.ui[key] = { key, w: W, h: H };
}

/** Darken a hex or rgb() color by a small amount for gradient bottoms. */
function shade(color, amount) {
  const m = color.match(/rgba?\((\d+),(\d+),(\d+)/);
  if (m) {
    const d = (n) => Math.max(0, Math.min(255, n + amount));
    return `rgb(${d(+m[1])},${d(+m[2])},${d(+m[3])})`;
  }
  const hex = color.replace('#', '');
  const ch = (i) =>
    Math.max(0, Math.min(255, parseInt(hex.slice(i, i + 2), 16) + amount))
      .toString(16)
      .padStart(2, '0');
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

function buttonTexture(key, primary) {
  const W = 150;
  const H = 96;
  const { c, ctx } = makeCanvas(W, H);
  // Standard rounded rectangle: one soft gradient, one thin rim, no streaks.
  const r = 16;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (primary) {
    g.addColorStop(0, '#f7eeda');
    g.addColorStop(1, '#e7d8bb');
  } else {
    g.addColorStop(0, '#1b4231');
    g.addColorStop(1, '#122b20');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(2, 2, W - 4, H - 4, r);
  ctx.fill();
  ctx.strokeStyle = primary ? 'rgba(160,124,58,0.75)' : 'rgba(216,182,106,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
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
    // A little cap.
    ctx.beginPath();
    ctx.roundRect(8, 22, 24, 6, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(13, 8, 14, 16, 6);
    ctx.fill();
  } else if (slot === 'hooves') {
    // A hoofed boot.
    ctx.beginPath();
    ctx.roundRect(12, 7, 12, 20, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(10, 25, 22, 7, 3);
    ctx.fill();
  } else {
    // A body / cape.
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

export function buildUi() {
  panelTexture('ui-panel', 160, 160, {
    fill: '#10231b',
    fillBottom: '#0a1812',
    border: 'rgba(216,182,106,0.5)',
    radius: 24,
    borderWidth: 1.6,
  });
  panelTexture('ui-panel-gold', 160, 160, {
    fill: '#0b1420',
    fillBottom: '#070d16',
    border: 'rgba(255,233,168,0.55)',
    radius: 24,
    borderWidth: 1.6,
  });
  panelTexture('ui-pill', 160, 96, {
    fill: 'rgba(16,35,27,0.82)',
    border: 'rgba(216,182,106,0.28)',
    radius: 20,
  });
  panelTexture('ui-hud', 220, 180, {
    fill: 'rgba(20,52,38,0.96)',
    border: 'rgba(216,182,106,0.55)',
    radius: 18,
    borderWidth: 1.6,
    simple: true,
  });
  panelTexture('ui-hint', 220, 110, {
    fill: 'rgba(20,52,38,0.92)',
    border: 'rgba(216,182,106,0.55)',
    radius: 16,
    borderWidth: 1.4,
    simple: true,
  });

  const hudThemes = {
    meadow: { fill: 'rgba(20,52,38,0.96)', border: 'rgba(216,182,106,0.55)', inner: 'rgba(255,231,166,0.16)' },
    pine: { fill: 'rgba(17,47,38,0.96)', border: 'rgba(216,182,106,0.55)', inner: 'rgba(220,240,196,0.16)' },
    rock: { fill: 'rgba(32,43,49,0.96)', border: 'rgba(201,183,143,0.5)', inner: 'rgba(230,238,244,0.14)' },
    snow: { fill: 'rgba(28,48,70,0.96)', border: 'rgba(217,230,242,0.55)', inner: 'rgba(240,250,255,0.18)' },
    needles: { fill: 'rgba(25,33,50,0.96)', border: 'rgba(191,208,240,0.5)', inner: 'rgba(220,232,255,0.14)' },
    crown: { fill: 'rgba(40,29,58,0.96)', border: 'rgba(240,201,232,0.5)', inner: 'rgba(255,220,245,0.14)' },
  };
  for (const [id, theme] of Object.entries(hudThemes)) {
    panelTexture(`ui-hud-${id}`, 220, 180, {
      fill: theme.fill,
      fillBottom: shade(theme.fill, -12),
      border: theme.border,
      radius: 18,
      borderWidth: 1.6,
      simple: true,
    });
    panelTexture(`ui-hint-${id}`, 220, 110, {
      fill: theme.fill,
      fillBottom: shade(theme.fill, -12),
      border: theme.border,
      radius: 16,
      borderWidth: 1.4,
      simple: true,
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
  gearIcon('hooves');
  gearIcon('body');
}
