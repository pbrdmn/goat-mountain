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
const raw = ctx.getImageData(0, 0, W, H).data;

/* Chroma-key a solid background (e.g. magenta) when the corners agree. */
const cornerIdx = [0, (W - 1) * 4, (H - 1) * W * 4, (H * W - 1) * 4];
const corners = cornerIdx.map((i) => [raw[i], raw[i + 1], raw[i + 2]]);
const sameColor = corners.every(
  (c) =>
    Math.abs(c[0] - corners[0][0]) < 24 &&
    Math.abs(c[1] - corners[0][1]) < 24 &&
    Math.abs(c[2] - corners[0][2]) < 24
);
const KEY_TOL = 90;
const opaque = new Uint8Array(W * H);
if (sameColor) {
  console.log(`chroma-keying background rgb(${corners[0].join(',')})`);
  for (let i = 0; i < W * H; i += 1) {
    const r = raw[i * 4];
    const g = raw[i * 4 + 1];
    const b = raw[i * 4 + 2];
    const d =
      Math.abs(r - corners[0][0]) +
      Math.abs(g - corners[0][1]) +
      Math.abs(b - corners[0][2]);
    opaque[i] = d <= KEY_TOL ? 0 : 1;
  }
} else {
  for (let i = 0; i < W * H; i += 1) {
    opaque[i] = raw[i * 4 + 3] > 24 ? 1 : 0;
  }
}

/* Bake the keyed alpha back so crops keep transparency. */
const keyed = ctx.getImageData(0, 0, W, H);
for (let i = 0; i < W * H; i += 1) {
  keyed.data[i * 4 + 3] = opaque[i] * 255;
}
ctx.putImageData(keyed, 0, 0);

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

/* Grid sheets: group clusters into rows by vertical overlap, then read
   rows top-to-bottom and columns left-to-right so pose indices match the
   sheet layout. */
const rows = [];
const byY = [...clusters].sort((a, b) => a.y0 - b.y0);
for (const cl of byY) {
  const last = rows[rows.length - 1];
  if (last && cl.y0 <= last.y1) {
    last.items.push(cl);
    last.y1 = Math.max(last.y1, cl.y1);
  } else {
    rows.push({ y0: cl.y0, y1: cl.y1, items: [cl] });
  }
}
const ordered = rows.flatMap((r) => r.items.sort((a, b) => a.x0 - b.x0));

const PAD = 4;
fs.mkdirSync(OUT_DIR, { recursive: true });
const _outCanvas = createCanvas(1, 1);
ordered.forEach((cl, i) => {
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
console.log(`${ordered.length} sprites clipped from ${W}x${H} sheet`);
