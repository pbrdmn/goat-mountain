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
  gearIcon('hooves');
  gearIcon('body');
}
