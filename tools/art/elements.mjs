/**
 * Gameplay elements: ledges and overlays, camp flag / fire / tent / ground,
 * the rescue cage, cache chest and weather particles.
 *
 * These are gameplay sprites, so they stay procedurally painted (precise
 * anchors, clean alpha). Scene/backdrop art can come from painted plates.
 */
import {
  addImage,
  clamp,
  edge,
  makeCanvas,
  manifest,
  mix,
  rgba,
  rngSeed,
  saveCanvas,
  textureDabs,
} from './core.mjs';
import { BIOMES } from './scenery.mjs';

const quadY = (y0, yc, y1, t) =>
  (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * yc + t * t * y1;

/** Approximate the slab's wavy underside so icicles and drips hang correctly. */
function ledgeBottomY(W, x) {
  if (x >= W - 44) {
    return quadY(90, 94, 76, clamp((x - (W - 44)) / 38, 0, 1));
  }
  if (x >= W - 96) {
    return quadY(92, 104, 90, clamp((x - (W - 96)) / 52, 0, 1));
  }
  return quadY(90, 104, 92, clamp((x - 20) / 44, 0, 1));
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

  const slabPath = () => {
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
  };

  slabPath();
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

  // Top meadow / snow / crystal surface: a thick, softly lit cap.
  const topGrad = ctx.createLinearGradient(0, 8, 0, 32);
  topGrad.addColorStop(0, mix(top, '#ffffff', 0.20));
  topGrad.addColorStop(0.45, top);
  topGrad.addColorStop(1, mix(top, '#1f4a2f', 0.24));
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 8, W, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(0, 8, W, 3);

  // Soft overhang lip under the surface, tinted per biome.
  const lipColor =
    b.id === 'meadow' || b.id === 'pine'
      ? mix(top, '#1f4a2f', 0.30)
      : b.id === 'rock'
        ? mix(shade, '#6d7d48', 0.30)
        : b.id === 'snow' || b.id === 'needles'
          ? mix(shade, '#bfe0f2', 0.45)
          : mix(shade, b.accent, 0.25);
  ctx.fillStyle = rgba(lipColor, 0.90);
  ctx.beginPath();
  ctx.moveTo(0, 28);
  for (let x = 0; x <= W; x += 12) {
    const y = 28 + Math.sin(x * 0.11) * 2.5 + rand() * 3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, 40);
  ctx.lineTo(0, 40);
  ctx.closePath();
  ctx.fill();
  // Fine root hairs along the moss lip (grass biomes only).
  if (b.id === 'meadow' || b.id === 'pine') {
    ctx.strokeStyle = rgba(mix(top, '#3a5a2a', 0.4), 0.5);
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 22; i += 1) {
      const x = rand() * W;
      const y = 34 + rand() * 6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + (rand() - 0.5) * 3, y + 4, x + (rand() - 0.5) * 5, y + 7 + rand() * 5);
      ctx.stroke();
    }
  }

  // Grass / snow / crystal lip.
  if (b.id === 'meadow' || b.id === 'pine') {
    for (let x = 2; x < W - 2; x += 6 + rand() * 5) {
      const h = 6 + rand() * 13;
      ctx.fillStyle = rgba(mix(top, '#2d6b3e', 0.25), 0.95);
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.quadraticCurveTo(x + 1, 12 - h * 0.6, x + 3, 12 - h);
      ctx.quadraticCurveTo(x + 4, 12 - h * 0.4, x + 6, 12);
      ctx.fill();
    }
    // Painted daisies.
    const flowers = 4 + Math.floor(rand() * 4);
    for (let i = 0; i < flowers; i += 1) {
      const x = 14 + rand() * (W - 28);
      const y = 16 + rand() * 10;
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ctx.fillStyle = 'rgba(255,252,235,0.95)';
        ctx.beginPath();
        ctx.ellipse(x + Math.cos(a) * 2.8, y + Math.sin(a) * 2.8, 2.1, 1.3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f0c64a';
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.id === 'rock') {
    // Weathered stone: moss dabs under the lip and angular chips in the face.
    for (let i = 0; i < 7; i += 1) {
      const x = 10 + rand() * (W - 20);
      ctx.fillStyle = rgba('#6d7d48', 0.26 + rand() * 0.2);
      ctx.beginPath();
      ctx.ellipse(x, 30 + rand() * 9, 6 + rand() * 10, 2.5 + rand() * 3, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 6; i += 1) {
      const x = 14 + rand() * (W - 28);
      const y = 42 + rand() * 38;
      ctx.fillStyle = rgba(mix(body, '#ffffff', 0.24), 0.30);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8 + rand() * 8, y + 4 + rand() * 5);
      ctx.lineTo(x + 3 + rand() * 6, y + 10 + rand() * 6);
      ctx.closePath();
      ctx.fill();
    }
  } else if (b.id === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath();
    ctx.roundRect(2, 8, W - 4, 16, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(214,232,248,0.75)';
    ctx.beginPath();
    ctx.roundRect(4, 19, W - 8, 4, 2);
    ctx.fill();
    // Ice flecks frozen into the rock.
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = rgba('#bfe0f2', 0.14 + rand() * 0.14);
      ctx.beginPath();
      ctx.ellipse(10 + rand() * (W - 20), 36 + rand() * 44, 3 + rand() * 7, 1.5 + rand() * 3, rand(), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.id === 'needles') {
    // Wind-scoured stone with torn-off snow patches.
    ctx.fillStyle = 'rgba(240,248,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(2, 8, W - 4, 10, 6);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const x = 16 + rand() * (W - 32);
      ctx.fillStyle = 'rgba(240,248,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(x, 21 + rand() * 6, 10 + rand() * 12, 3 + rand() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wind striations across the face.
    ctx.strokeStyle = rgba(mix(body, '#ffffff', 0.3), 0.16);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 7; i += 1) {
      const y = 36 + rand() * 44;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.quadraticCurveTo(W * 0.5, y - 3 + rand() * 6, W - 6, y + rand() * 4);
      ctx.stroke();
    }
  } else if (b.id === 'crown') {
    for (let x = 12; x < W - 8; x += 16) {
      ctx.fillStyle = rgba(b.accent, 0.55 + rand() * 0.3);
      ctx.beginPath();
      ctx.arc(x, 12 + rand() * 6, 1 + rand() * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faint crystal veins glowing inside the rock.
    ctx.strokeStyle = rgba(b.accent, 0.22);
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 4; i += 1) {
      const x = 20 + rand() * (W - 40);
      const y = 44 + rand() * 36;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 6 + rand() * 10, y + 8 + rand() * 10);
      ctx.lineTo(x + 2 + rand() * 8, y + 18 + rand() * 12);
      ctx.stroke();
    }
  }

  // Cracks, pebbles and big embedded stones.
  ctx.strokeStyle = rgba(shade, 0.38);
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i += 1) {
    const x = 20 + rand() * (W - 40);
    const y = 44 + rand() * 38;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 + rand() * 7, y + 3 + rand() * 5);
    ctx.lineTo(x + 1 + rand() * 9, y + 9 + rand() * 7);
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

  slabPath();
  edge(ctx, shade, 1.4, 0.42);

  // Hanging roots and a fibrous fringe under the slab.
  if (b.id === 'meadow' || b.id === 'pine' || b.id === 'rock') {
    for (let i = 0; i < 6; i += 1) {
      const x = 26 + rand() * (W - 52);
      const len = 6 + rand() * 16;
      ctx.strokeStyle = rgba(mix(body, '#241812', 0.45), 0.55);
      ctx.lineWidth = 0.7 + rand() * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 84 + rand() * 8);
      ctx.bezierCurveTo(x - 1.5, 84 + len * 0.4, x + 2.5, 84 + len * 0.7, x - 1, 84 + len);
      ctx.stroke();
    }
  }

  // Protruding details: drawn outside the slab clip so they cross the silhouette.
  if (b.id === 'meadow' || b.id === 'pine') {
    for (let i = 0; i < 16; i += 1) {
      const x = 8 + rand() * (W - 16);
      const h = 3 + rand() * 6;
      ctx.strokeStyle = rgba(mix(top, '#2d6b3e', 0.3), 0.85);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, 9);
      ctx.quadraticCurveTo(x + 0.6, 9 - h * 0.7, x + 1.6, 9 - h);
      ctx.stroke();
    }
  } else if (b.id === 'rock') {
    // Sparse dry grass clinging to the stone.
    for (let i = 0; i < 5; i += 1) {
      const x = 16 + rand() * (W - 32);
      const h = 4 + rand() * 6;
      ctx.strokeStyle = rgba('#8a8a5a', 0.6);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, 9);
      ctx.quadraticCurveTo(x + (rand() - 0.5) * 3, 9 - h * 0.6, x + (rand() - 0.5) * 5, 9 - h);
      ctx.stroke();
    }
  } else if (b.id === 'snow') {
    // Drift mounds above the lip.
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    for (let i = 0; i < 4; i += 1) {
      const x = 22 + rand() * (W - 44);
      ctx.beginPath();
      ctx.ellipse(x, 9, 12 + rand() * 12, 4 + rand() * 4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    // Icicles hanging from the underside.
    for (let i = 0; i < 4; i += 1) {
      const x = 28 + rand() * (W - 56);
      const len = 8 + rand() * 14;
      const w = 2 + rand() * 1.6;
      const y = ledgeBottomY(W, x) - 2;
      const ig = ctx.createLinearGradient(0, y, 0, y + len);
      ig.addColorStop(0, 'rgba(226,244,255,0.92)');
      ig.addColorStop(1, 'rgba(190,224,246,0.25)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.quadraticCurveTo(x - w * 0.3, y + len * 0.7, x, y + len);
      ctx.quadraticCurveTo(x + w * 0.3, y + len * 0.7, x + w, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.4, y + 1);
      ctx.lineTo(x - w * 0.1, y + len * 0.7);
      ctx.stroke();
    }
  } else if (b.id === 'needles') {
    // Thin snow patches above, sharp icicles below.
    ctx.fillStyle = 'rgba(240,248,255,0.9)';
    for (let i = 0; i < 3; i += 1) {
      const x = 26 + rand() * (W - 52);
      ctx.beginPath();
      ctx.ellipse(x, 9, 9 + rand() * 9, 2.5 + rand() * 2.5, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 3; i += 1) {
      const x = 32 + rand() * (W - 64);
      const len = 10 + rand() * 16;
      const w = 1.4 + rand() * 1.2;
      const y = ledgeBottomY(W, x) - 2;
      ctx.fillStyle = 'rgba(214,236,252,0.85)';
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + (rand() - 0.5) * 1.5, y + len);
      ctx.closePath();
      ctx.fill();
    }
  } else if (b.id === 'crown') {
    // Glowing crystal shards crowning the slab and dripping beneath it.
    for (let i = 0; i < 3; i += 1) {
      const x = 34 + rand() * (W - 68);
      const len = 9 + rand() * 13;
      const w = 3 + rand() * 2.5;
      const glow = ctx.createRadialGradient(x, 8 - len * 0.4, 1, x, 8 - len * 0.4, len);
      glow.addColorStop(0, rgba(b.accent, 0.4));
      glow.addColorStop(1, rgba(b.accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, 8 - len * 0.4, len, 0, Math.PI * 2);
      ctx.fill();
      const cg = ctx.createLinearGradient(0, 8 - len, 0, 10);
      cg.addColorStop(0, 'rgba(255,255,255,0.9)');
      cg.addColorStop(1, rgba(b.accent, 0.75));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(x - w, 9);
      ctx.lineTo(x - w * 0.2, 9 - len);
      ctx.lineTo(x + w, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    for (let i = 0; i < 2; i += 1) {
      const x = 40 + rand() * (W - 80);
      const len = 6 + rand() * 9;
      const y = ledgeBottomY(W, x) - 2;
      ctx.fillStyle = rgba(b.accent, 0.7);
      ctx.beginPath();
      ctx.moveTo(x - 2, y);
      ctx.lineTo(x + 2, y);
      ctx.lineTo(x, y + len);
      ctx.closePath();
      ctx.fill();
    }
    // Sparkles along the rim.
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(16 + rand() * (W - 32), 3 + rand() * 9, 0.7 + rand() * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const key = `ledge-${b.id}`;
  manifest.env.ledge[b.id] = key;
  addImage(key, `art/env/ledge-${b.id}.png`, W, H);
  saveCanvas(c, `art/env/ledge-${b.id}.png`);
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
  // Tall, slender pole with a small finial.
  ctx.strokeStyle = '#3a332a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(W * 0.22, H);
  ctx.lineTo(W * 0.22, H * 0.08);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(W * 0.19, H * 0.94);
  ctx.lineTo(W * 0.19, H * 0.10);
  ctx.stroke();
  ctx.fillStyle = '#3a332a';
  ctx.beginPath();
  ctx.arc(W * 0.22, H * 0.07, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Pennant with a gentle wave and a stitched hem. Grass biomes fly the
  // ledge green; steeper biomes fly their pale accent.
  const flagBase = b.id === 'meadow' || b.id === 'pine' ? b.ledgeTop : b.accent;
  const flag = ctx.createLinearGradient(W * 0.24, 0, W * 0.78, 0);
  flag.addColorStop(0, mix(flagBase, '#ffffff', 0.14));
  flag.addColorStop(1, mix(flagBase, '#2a3420', 0.26));
  ctx.fillStyle = flag;
  ctx.beginPath();
  ctx.moveTo(W * 0.24, H * 0.11);
  ctx.quadraticCurveTo(W * 0.5, H * 0.10, W * 0.78, H * 0.20);
  ctx.quadraticCurveTo(W * 0.52, H * 0.30, W * 0.24, H * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,48,35,0.30)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(W * 0.29, H * 0.14);
  ctx.quadraticCurveTo(W * 0.5, H * 0.14, W * 0.72, H * 0.21);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(W * 0.46, H * 0.17, W * 0.11, H * 0.02, -0.12, 0, Math.PI * 2);
  ctx.fill();

  // Ground shadow.
  ctx.fillStyle = 'rgba(20,30,20,0.22)';
  ctx.beginPath();
  ctx.ellipse(W * 0.24, H * 0.99, W * 0.11, H * 0.015, 0, 0, Math.PI * 2);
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

    // Soft ember glow: elliptical so it reads as light, not a flat disc.
    ctx.save();
    ctx.translate(0, -20);
    ctx.scale(1, 0.82);
    const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 34);
    glow.addColorStop(0, 'rgba(255,214,120,0.50)');
    glow.addColorStop(0.55, 'rgba(255,158,66,0.16)');
    glow.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Log ends catch the firelight.
    ctx.fillStyle = '#6a4a2e';
    for (const [lx, ly] of [[-16, 2], [16, -4], [-15, -5], [15, 3]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.6, 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flames.
    const sway = Math.sin(frame * 1.7) * 3;
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.moveTo(-15, -2);
    ctx.quadraticCurveTo(-24, -32, -5 + sway, -66);
    ctx.quadraticCurveTo(2, -46, 7 + sway, -60);
    ctx.quadraticCurveTo(14, -44, 18 + sway * 0.6, -50);
    ctx.quadraticCurveTo(27, -30, 15, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8b2e';
    ctx.beginPath();
    ctx.moveTo(-11, -3);
    ctx.quadraticCurveTo(-17, -28, -2 + sway * 0.8, -54);
    ctx.quadraticCurveTo(4, -36, 9 + sway, -48);
    ctx.quadraticCurveTo(19, -28, 12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffc24e';
    ctx.beginPath();
    ctx.moveTo(-7, -4);
    ctx.quadraticCurveTo(-11, -24, 0 + sway * 0.5, -42);
    ctx.quadraticCurveTo(7, -28, 11, -20);
    ctx.quadraticCurveTo(13, -9, 8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath();
    ctx.moveTo(-3, -6);
    ctx.quadraticCurveTo(-4, -20, 2 + sway * 0.25, -31);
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
  const { c, ctx } = makeCanvas(W, H, 1);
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

export function buildElements() {
  for (const b of BIOMES) {
    drawLedge(b);
    drawCampFlag(b);
  }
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
}
