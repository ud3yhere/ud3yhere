// Turns a photo into a 40x40 grid: -1 = plain background (empty square), 0..6 = shade (0 lightest, 6 darkest/most intense by luminance rank).
import sharp from 'sharp';
import { access } from 'node:fs/promises';
import { clamp } from './core.mjs';

export const N = 40;
const SRC = 120; // work at 3x then average down

async function exists(p) { try { await access(p); return true; } catch { return false; } }

export async function faceGrid(photoPath, crop) {
  if (!photoPath || !(await exists(photoPath))) return { cells: placeholder(), placeholder: true };

  let img = sharp(photoPath).rotate().flatten({ background: '#ffffff' });
  if (crop) {
    const m = await sharp(photoPath).rotate().metadata();
    const size = Math.round(crop.size * Math.min(m.width, m.height));
    const left = clamp(Math.round(crop.left * m.width), 0, m.width - size);
    const top = clamp(Math.round(crop.top * m.height), 0, m.height - size);
    img = img.extract({ left, top, width: size, height: size }).resize(SRC, SRC);
  } else {
    // Default crop: let sharp centre on the most "interesting" (detailed, saturated) area, which is usually the face.
    img = img.resize(SRC, SRC, { fit: 'cover', position: sharp.strategy.attention });
  }
  const { data } = await img.removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { const i = (y * SRC + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };

  // Background colour = what the border looks like
  const ring = [];
  for (let i = 0; i < SRC; i++) for (let k = 0; k < 3; k++) { ring.push(px(i, k), px(i, SRC - 1 - k), px(k, i), px(SRC - 1 - k, i)); }
  const mean = [0, 1, 2].map(c => ring.reduce((s, p) => s + p[c], 0) / ring.length);
  const varSum = [0, 1, 2].reduce((s, c) => s + ring.reduce((a, p) => a + (p[c] - mean[c]) ** 2, 0) / ring.length, 0);
  const thr = clamp(2.6 * Math.sqrt(varSum / 3) * 1.7, 34, 72);
  const dist = p => Math.hypot(p[0] - mean[0], p[1] - mean[1], p[2] - mean[2]);

  // Flood fill from the border through similar pixels
  const bg = new Uint8Array(SRC * SRC);
  const stack = [];
  const push = (x, y) => { if (x < 0 || y < 0 || x >= SRC || y >= SRC) return; const i = y * SRC + x; if (bg[i] || dist(px(x, y)) > thr) return; bg[i] = 1; stack.push(i); };
  for (let i = 0; i < SRC; i++) { push(i, 0); push(i, SRC - 1); push(0, i); push(SRC - 1, i); }
  while (stack.length) { const i = stack.pop(); const x = i % SRC, y = (i / SRC) | 0; push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }

  // Average each 3x3 block
  const B = SRC / N;
  const lum = new Array(N * N).fill(-1);
  const vals = [];
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    let bgN = 0, l = 0, n = 0;
    for (let dy = 0; dy < B; dy++) for (let dx = 0; dx < B; dx++) {
      const x = cx * B + dx, y = cy * B + dy;
      if (bg[y * SRC + x]) { bgN++; continue; }
      const p = px(x, y); l += 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]; n++;
    }
    if (bgN >= (B * B) / 2 || n === 0) continue;
    const v = l / n; lum[cy * N + cx] = v; vals.push(v);
  }
  vals.sort((a, b) => a - b);
  const lo = vals[Math.floor(vals.length * 0.03)] ?? 0, hi = vals[Math.floor(vals.length * 0.97)] ?? 255;
  const cells = lum.map(v => (v < 0 ? -1 : Math.min(6, Math.floor(clamp((v - lo) / Math.max(1, hi - lo), 0, 0.999) * 7))));
  return { cells, placeholder: false };
}

// A drawn head-and-shoulders avatar used until a photo is provided.
function placeholder() {
  const cells = new Array(N * N).fill(-1);
  const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    let v = -1;
    if (ell(px, py, 20, 40, 17, 12) < 1) v = 2 + Math.round((px - 20) / 12); // shoulders, light from the left
    if (ell(px, py, 20, 27, 3.6, 5) < 1) v = 2; // neck
    const head = ell(px, py, 20, 15.5, 8.6, 11);
    if (head < 1) {
      v = clamp(Math.round(5.4 - ((px - 20) / 8.6) * 1.6 - head * 1.2), 3, 6); // skin, brighter on the left
      if (py < 9 + Math.abs(px - 20) * 0.18) v = 0; // hair
      if (ell(px, py, 16.3, 15, 1.7, 1.2) < 1 || ell(px, py, 23.7, 15, 1.7, 1.2) < 1) v = 0; // eyes
      if (Math.abs(py - 22) < 0.7 && Math.abs(px - 20) < 3) v = 1; // mouth
      if (Math.abs(px - 20) < 0.8 && py > 16 && py < 19.5) v = Math.max(3, v - 1); // nose
    }
    cells[y * N + x] = v;
  }
  return cells;
}
