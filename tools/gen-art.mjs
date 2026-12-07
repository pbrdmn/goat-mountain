/**
 * Goat Mountain raster art generator.
 *
 * Produces every in-game bitmap under public/art/ plus the manifest that
 * BootScene uses to preload them. Everything here is Canvas 2D raster output:
 * no SVG, no inline vector art. Re-run with `npm run art`.
 *
 * The work is split by domain under tools/art/:
 *   core.mjs      shared helpers, manifest, painted-plate hooks
 *   goats.mjs     layered goat rig parts, portraits, minis
 *   gear.mjs      shared gear overlays
 *   scenery.mjs   skies, ridges, clouds, treeline, hills, ground
 *   elements.mjs  ledges, flags, fires, cage, cache, particles
 *   ui.mjs        HUD, buttons, chips, bars, icons
 *
 * Hybrid pipeline: gameplay sprites are procedural; static scenery can be
 * supplied as painted plates under tools/art-source/ and will be used
 * automatically (see core.mjs#savePlateIfPresent).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import {
  HEAD_CANVASES,
  MANIFEST_PATH,
  OUT,
  manifest,
  prepareOutput,
} from './art/core.mjs';
import { buildAllGoats, drawGoatShadow } from './art/goats.mjs';
import { buildScenery } from './art/scenery.mjs';
import { buildElements } from './art/elements.mjs';
import { buildUi } from './art/ui.mjs';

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
/* Reference sheet poses                                                     */
/* ------------------------------------------------------------------------- */

/** Copy clipped goat poses into public/art and register them in the manifest. */
async function copySheetPoses() {
  const dir = 'tools/art-source';
  if (!fs.existsSync(dir)) return;
  for (const file of fs.readdirSync(dir).sort()) {
    const m = file.match(/^goat-pose-(\d+)\.png$/);
    if (!m) continue;
    const src = path.join(dir, file);
    const img = await loadImage(src);
    const rel = `art/goats/${file}`;
    fs.copyFileSync(src, path.join(OUT, rel));
    manifest.images.push({
      key: `goat-pose-${m[1]}`,
      path: `/${rel}`,
      w: img.width,
      h: img.height,
      scale: 1,
    });
  }
}

/* ------------------------------------------------------------------------- */
/* Run                                                                       */
/* ------------------------------------------------------------------------- */

async function main() {
  prepareOutput();

  drawGoatShadow();
  buildAllGoats();

  await buildScenery();
  buildElements();
  buildUi();
  await copySheetPoses();

  // Reuse the painted hero head for the PWA icon.
  drawIcons(HEAD_CANVASES.get('bramble'));

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`Generated ${manifest.images.length} raster assets + manifest`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
