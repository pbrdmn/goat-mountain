/**
 * Clip individual goat poses out of a reference spritesheet.
 *
 * Usage: node tools/clip-sheet.mjs [sheet.png]
 * Finds connected blobs of painted pixels, clusters nearby blobs into one
 * sprite each, trims to alpha bounds and writes
 * tools/art-source/goat-pose-<n>.png (n = left-to-right order).
 */
import { createCanvas, loadImage } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';

const sheetArg = process.argv[2] ?? 'tools/art-source/goat-sheet.png';
const OUT_DIR = 'tools/art-source';

if (!fs.existsSync(sheetArg)) {
  console.error(`sheet not found: ${sheetArg}`);
  console.error('drop the reference sheet there or pass its path as argv[2]');
  process.exit(1);
}

const img = await loadImage(sheetArg);
const W = img.width;
const H = img.height;
const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
ctx.drawImage(img, 0, 0);
const data = ctx.getImageData(0, 0, W, H).data;

const opaque = new Uint8Array(W * H);
for (let i = 0; i < W * H; i += 1) {
  opaque[i] = data[i * 4 + 3] > 24 ? 1 : 0;
}

/* Connected components (4-neighbour BFS). */
const label = new Int32Array(W * H).fill(-1);
const components = [];
const queue = [];
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const idx = y * W + x;
    if (!opaque[idx] || label[idx] >= 0) continue;
    const id = components.length;
    components.push({ x0: x, y0: y, x1: x, y1: y, n: 0 });
    label[idx] = id;
    queue.length = 0;
    queue.push(idx);
    while (queue.length) {
      const cur = queue.pop();
      const cx = cur % W;
      const cy = (cur - cx) / W;
      const box = components[id];
      box.n += 1;
      if (cx < box.x0) box.x0 = cx;
      if (cy < box.y0) box.y0 = cy;
      if (cx > box.x1) box.x1 = cx;
      if (cy > box.y1) box.y1 = cy;
      for (const [nx, ny] of [
        [cx + 1, cy],
        [cx - 1, cy],
        [cx, cy + 1],
        [cx, cy - 1],
      ]) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const nidx = ny * W + nx;
        if (opaque[nidx] && label[nidx] < 0) {
          label[nidx] = id;
          queue.push(nidx);
        }
      }
    }
  }
}

/* Drop specks, then cluster components whose boxes sit within GAP of each other. */
const GAP = 14;
const minPixels = 400;
const big = components.filter((c) => c.n >= minPixels);
const clusters = [];
for (const c of big) {
  let placed = false;
  for (const cl of clusters) {
    const near =
      c.x0 <= cl.x1 + GAP &&
      cl.x0 <= c.x1 + GAP &&
      c.y0 <= cl.y1 + GAP &&
      cl.y0 <= c.y1 + GAP;
    if (near) {
      cl.x0 = Math.min(cl.x0, c.x0);
      cl.y0 = Math.min(cl.y0, c.y0);
      cl.x1 = Math.max(cl.x1, c.x1);
      cl.y1 = Math.max(cl.y1, c.y1);
      placed = true;
      break;
    }
  }
  if (!placed) clusters.push({ ...c });
}
clusters.sort((a, b) => a.x0 - b.x0);

const PAD = 4;
fs.mkdirSync(OUT_DIR, { recursive: true });
const outCanvas = createCanvas(1, 1);
clusters.forEach((cl, i) => {
  const x0 = Math.max(0, cl.x0 - PAD);
  const y0 = Math.max(0, cl.y0 - PAD);
  const x1 = Math.min(W - 1, cl.x1 + PAD);
  const y1 = Math.min(H - 1, cl.y1 + PAD);
  const w = x1 - x0 + 1;
  const h = y1 - y0 + 1;
  const crop = createCanvas(w, h);
  const cctx = crop.getContext('2d');
  cctx.drawImage(canvas, x0, y0, w, h, 0, 0, w, h);
  const file = path.join(OUT_DIR, `goat-pose-${i}.png`);
  fs.writeFileSync(file, crop.toBuffer('image/png'));
  console.log(`pose ${i}: ${file} ${w}x${h} at (${x0},${y0})`);
});
console.log(`${clusters.length} sprites clipped from ${W}x${H} sheet`);
