// Draws every animated SVG card into profile/cards/ and writes README.md.
// Content lives in profile/config.json. Everything is static: no GitHub API, no Action.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CARD_DIR = path.join(__dirname, 'cards');
const cfg = JSON.parse(await fs.readFile(path.join(__dirname, 'config.json'), 'utf8'));

// ---------------------------------------------------------------- palette
const C = {
  bg: '#000000',
  surface: '#0A0A0A',
  border: '#1F1F1F',
  text: '#FFFFFF',
  sec: '#A3A3A3',
  accent: '#FE6B3D',
  shades: ['#1A0F0A', '#5C2713', '#A5421F', '#FE6B3D', '#FF9A74'],
  ring: '#2A2A2A',
};
const [S0, S1, S2, S3, S4] = C.shades;

// ---------------------------------------------------------------- font
const FONT_DIR = path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files');
const FONT = {
  400: await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2')),
  700: await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2')),
};
const ADV = 0.6; // JetBrains Mono advance width, in em

// ---------------------------------------------------------------- helpers
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r2 = (n) => +Number(n).toFixed(2);

function wrapText(text, maxChars) {
  const lines = [];
  let cur = '';
  for (const word of text.split(/\s+/)) {
    let w = word;
    while (w.length > maxChars) {
      if (cur) { lines.push(cur); cur = ''; }
      lines.push(w.slice(0, maxChars - 1) + '-');
      w = w.slice(maxChars - 1);
    }
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------- animation kinds
// Every element's base style is its FINISHED state, so prefers-reduced-motion
// (animation: none) shows the finished card.
const KINDS = {
  pop:  { H: 'opacity:0;transform:scale(.2)', V: 'opacity:1;transform:scale(1)', C: 'opacity:0;transform:scale(.6)', ease: 'cubic-bezier(.2,.9,.3,1.15)' },
  rise: { H: 'opacity:0;transform:translateY(10px)', V: 'opacity:1;transform:translateY(0)', C: 'opacity:0;transform:translateY(0)', ease: 'ease-out' },
  fade: { H: 'opacity:0', V: 'opacity:1', C: 'opacity:0', ease: 'ease-out' },
  grow: { H: 'opacity:0;transform:scale(0)', V: 'opacity:1;transform:scale(1)', C: 'opacity:0;transform:scale(1)', ease: 'cubic-bezier(.16,1,.3,1)' },
  draw: { H: 'stroke-dasharray:1;stroke-dashoffset:1;opacity:1', V: 'stroke-dasharray:1;stroke-dashoffset:0;opacity:1', C: 'stroke-dasharray:1;stroke-dashoffset:0;opacity:0', ease: 'ease-in-out' },
};

class Card {
  constructor(name, w, h, L = 12, title = '') {
    Object.assign(this, { name, w, h, L, title });
    this.body = [];
    this.defs = [];
    this.used = { 400: new Set([' ']), 700: new Set([' ']) };
    this.anims = new Map();
    this.kf = [];
    this.cls = [];
    this.extraCss = [];
    this.boxes = [];
    this.clearAt = L - 1.6;
    this.clearDur = 0.6;
  }

  add(s) { this.body.push(s); return this; }

  pc(t) { return +Math.max(0, Math.min(100, (t / this.L) * 100)).toFixed(3); }

  // returns class names for an element that builds at t0 (s) over dur (s), holds, clears, loops
  anim(kind, t0, dur, o = {}) {
    const clear = o.clear ?? this.clearAt;
    const cdur = o.clearDur ?? this.clearDur;
    if (t0 + dur > clear) throw new Error(`${this.name}: build (${t0}+${dur}) runs past clear (${clear})`);
    if (clear + cdur >= this.L) throw new Error(`${this.name}: clear runs past loop`);
    const key = [kind, t0, dur, clear, cdur].join('|');
    let n = this.anims.get(key);
    if (!n) {
      n = 'a' + this.anims.size;
      this.anims.set(key, n);
      const k = KINDS[kind];
      let f = `0%{${k.H}}`;
      if (t0 > 0) f += `${this.pc(t0)}%{${k.H}}`;
      f += `${this.pc(t0 + dur)}%{${k.V}}${this.pc(clear)}%{${k.V}}${this.pc(clear + cdur)}%{${k.C}}100%{${k.C}}`;
      this.kf.push(`@keyframes ${n}{${f}}`);
      this.cls.push(`.${n}{animation:${n} ${this.L}s ${k.ease} infinite both}`);
    }
    return `an ${n}`;
  }

  custom(name, frames, ease = 'ease-in-out') {
    this.kf.push(`@keyframes ${name}{${frames}}`);
    this.cls.push(`.${name}{animation:${name} ${this.L}s ${ease} infinite both}`);
    return `an ${name}`;
  }

  // returns a <text> string; registers glyphs for subsetting and a box for overlap checks
  text(x, y, str, o = {}) {
    const { size = 16, weight = 400, fill = C.text, anchor = 'start', cls = '', check = true } = o;
    for (const ch of str) {
      if (ch.codePointAt(0) > 126) throw new Error(`${this.name}: non-ASCII character in "${str}"`);
      this.used[weight].add(ch);
    }
    const wd = str.length * ADV * size;
    const x0 = anchor === 'middle' ? x - wd / 2 : anchor === 'end' ? x - wd : x;
    if (check) this.boxes.push({ x0, x1: x0 + wd, y0: y - size * 0.78, y1: y + size * 0.25, label: str });
    return `<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${cls ? ` class="${cls}"` : ''}>${esc(str)}</text>`;
  }

  check(margin = 6) {
    const errs = [];
    for (const b of this.boxes) {
      if (b.x0 < margin || b.x1 > this.w - margin || b.y0 < margin || b.y1 > this.h - margin)
        errs.push(`CLIPPED  ${this.name}: "${b.label}"`);
    }
    for (let i = 0; i < this.boxes.length; i++) {
      for (let j = i + 1; j < this.boxes.length; j++) {
        const a = this.boxes[i], b = this.boxes[j];
        if (!(a.x1 <= b.x0 + 0.5 || b.x1 <= a.x0 + 0.5 || a.y1 <= b.y0 + 0.5 || b.y1 <= a.y0 + 0.5))
          errs.push(`OVERLAP  ${this.name}: "${a.label}" x "${b.label}"`);
      }
    }
    return errs;
  }

  async write() {
    let faces = '';
    for (const wgt of [400, 700]) {
      if (this.used[wgt].size <= 1) continue;
      const buf = await subsetFont(FONT[wgt], [...this.used[wgt]].join(''), { targetFormat: 'woff2' });
      faces += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${wgt};src:url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2')}`;
    }
    const css = [
      faces,
      `text{font-family:'JetBrains Mono',monospace;font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0}`,
      `.an{transform-box:fill-box;transform-origin:center}`,
      ...this.cls,
      ...this.kf,
      ...this.extraCss,
      `@media (prefers-reduced-motion:reduce){.an{animation:none!important}}`,
    ].join('\n');
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.title)}">\n` +
      `<title>${esc(this.title)}</title>\n<defs>${this.defs.join('')}</defs>\n<style>\n${css}\n</style>\n` +
      this.body.join('\n') +
      `\n</svg>\n`;
    const file = path.join(CARD_DIR, this.name + '.svg');
    await fs.writeFile(file, svg);
    return { file, bytes: Buffer.byteLength(svg) };
  }
}

// shared bits ---------------------------------------------------------
const arrowPath = (x1, x2, y, head = 8) => {
  const d = Math.sign(x2 - x1) || 1;
  return `M${r2(x1)} ${r2(y)}L${r2(x2)} ${r2(y)}M${r2(x2 - d * head)} ${r2(y - head * 0.6)}L${r2(x2)} ${r2(y)}L${r2(x2 - d * head)} ${r2(y + head * 0.6)}`;
};

const registry = []; // { card, alt }
const warnings = [];
const problems = [];

async function emit(card, alt) {
  problems.push(...card.check());
  const out = await card.write();
  registry.push({ name: card.name, alt, ...out });
  return card.name;
}

// ================================================================ SECTION 1: pixel portrait
const N = 40;
const CELL = 10;
const GRID_X = (1280 - N * CELL) / 2;
const GRID_Y = 10;

async function gridFromPhoto(file) {
  const base = await sharp(file).rotate().toBuffer();
  const meta = await sharp(base).metadata();
  let img = sharp(base);
  const crop = cfg.portrait?.crop;
  if (crop) {
    const side = Math.round(crop.size * Math.min(meta.width, meta.height));
    img = img.extract({ left: Math.round(crop.x * meta.width), top: Math.round(crop.y * meta.height), width: side, height: side });
    img = sharp(await img.toBuffer());
  }
  const cropped = await img.resize(N * 4, N * 4, { fit: 'cover', position: sharp.strategy.attention }).toBuffer();
  const small = (s) => s.resize(N, N, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  const data = await small(sharp(cropped));                                          // original pixels: background detection
  const dataC = await small(sharp(cropped).clahe({ width: 40, height: 40, maxSlope: 2 })); // local contrast: facial features
  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  // background colour = median of the two outer rings
  const border = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.min(x, y, N - 1 - x, N - 1 - y) < 2) border.push(px(y * N + x));
  const med = (k) => border.map((p) => p[k]).sort((a, b) => a - b)[Math.floor(border.length / 2)];
  const bgc = [med(0), med(1), med(2)];
  const dist = (i) => { const p = px(i); return Math.hypot(p[0] - bgc[0], p[1] - bgc[1], p[2] - bgc[2]); };
  // flood fill the plain background inward from the border
  const isBg = new Uint8Array(N * N);
  const queue = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (Math.min(x, y, N - 1 - x, N - 1 - y) === 0 && dist(y * N + x) < 38) { isBg[y * N + x] = 1; queue.push([x, y]); }
  }
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || isBg[ny * N + nx]) continue;
      if (dist(ny * N + nx) < 38) { isBg[ny * N + nx] = 1; queue.push([nx, ny]); }
    }
  }
  // luminance of the subject, stretched between its 5th and 95th percentile
  const lum = (i) => 0.2126 * dataC[i * 3] + 0.7152 * dataC[i * 3 + 1] + 0.0722 * dataC[i * 3 + 2];
  const fg = [];
  for (let i = 0; i < N * N; i++) if (!isBg[i]) fg.push(lum(i));
  fg.sort((a, b) => a - b);
  const lo = fg[Math.floor(fg.length * 0.05)] ?? 0;
  const hi = fg[Math.floor(fg.length * 0.95)] ?? 255;
  const out = [];
  for (let i = 0; i < N * N; i++) {
    if (isBg[i]) { out.push(S0); continue; }
    const t = Math.max(0, Math.min(1, (lum(i) - lo) / Math.max(1, hi - lo)));
    out.push(t < 0.2 ? S1 : t < 0.5 ? S2 : t < 0.8 ? S3 : S4);
  }
  return out;
}

async function gridFromMark() {
  const { data, info } = await sharp(path.join(__dirname, 'fallback.svg'), { density: 600 })
    .resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }) // keeps the ~3:2 proportions
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cov = new Float32Array(N * N);
  const cs = info.width / N;
  for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
    let sum = 0;
    for (let y = 0; y < cs; y++) for (let x = 0; x < cs; x++) sum += data[((cy * cs + y) * info.width + (cx * cs + x)) * 4 + 3];
    cov[cy * N + cx] = sum / (cs * cs * 255);
  }
  const filled = (x, y) => x >= 0 && y >= 0 && x < N && y < N && cov[y * N + x] >= 0.5;
  const out = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = cov[y * N + x];
    if (c >= 0.5) {
      const litEdge = !filled(x, y - 1) || !filled(x - 1, y);   // top / left edge catches the light
      const darkEdge = !filled(x, y + 1) || !filled(x + 1, y);  // bottom / right edge
      out.push(litEdge ? S4 : darkEdge ? S2 : S3);
    } else out.push(c >= 0.2 ? S1 : S0);
  }
  return out;
}

async function portraitCard() {
  const photo = process.env.AVATAR_PATH || path.join(__dirname, 'avatar.jpg');
  let grid, source;
  try {
    await fs.access(photo);
    grid = await gridFromPhoto(photo);
    source = 'photo';
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn(`portrait: could not read ${photo}: ${e.message}`);
    grid = await gridFromMark();
    source = 'fallback mark';
  }
  console.log(`PORTRAIT: ${source}`);

  const L = 12;
  const alt = source === 'photo'
    ? 'Pixel-art portrait of me, redrawn as a 40 by 40 grid of orange squares on black.'
    : 'Pixel-art orange mark on black, drawn as a 40 by 40 grid of orange squares.';
  const c = new Card('portrait', 1280, 420, L, alt);
  c.clearAt = 10.4;
  c.add(`<rect width="1280" height="420" fill="${C.bg}"/>`);
  const cells = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const band = Math.round(Math.hypot(x - 19.5, y - 19.5));
    const cls = c.anim('pop', 0.15 + band * 0.065, 0.45);
    cells.push(`<rect class="${cls}" x="${GRID_X + x * CELL + 1}" y="${GRID_Y + y * CELL + 1}" width="8" height="8" rx="2" fill="${grid[y * N + x]}"/>`);
  }
  c.add(`<g>${cells.join('')}</g>`);
  // soft orange sweep, clipped to the grid
  c.defs.push(`<clipPath id="gc"><rect x="${GRID_X}" y="${GRID_Y}" width="${N * CELL}" height="${N * CELL}"/></clipPath>`);
  c.defs.push(`<linearGradient id="sw" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${C.accent}" stop-opacity="0"/><stop offset=".5" stop-color="${C.accent}" stop-opacity=".32"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></linearGradient>`);
  const tS = 3.4;
  const sweep = c.custom('sweepk',
    `0%{opacity:0;transform:translateX(-240px)}${c.pc(tS)}%{opacity:0;transform:translateX(-240px)}${c.pc(tS + 0.3)}%{opacity:1;transform:translateX(-160px)}` +
    `${c.pc(tS + 2.0)}%{opacity:1;transform:translateX(380px)}${c.pc(tS + 2.3)}%{opacity:0;transform:translateX(400px)}100%{opacity:0;transform:translateX(-240px)}`, 'linear');
  c.extraCss.push('.sweep{opacity:0}');
  c.add(`<g clip-path="url(#gc)"><rect class="${sweep} sweep" x="${GRID_X}" y="${GRID_Y}" width="240" height="${N * CELL}" fill="url(#sw)"/></g>`);
  await emit(c, alt);
  return source;
}

// ================================================================ headings
function underlineSquares(c, x, y, t0) {
  const shades = [S3, S3, S3, S3, S3, S3, S3, S3, S2, S1];
  return shades.map((s, i) =>
    `<rect class="${c.anim('pop', t0 + i * 0.07, 0.35)}" x="${x + i * 16}" y="${y}" width="10" height="10" rx="2" fill="${s}"/>`).join('');
}

async function headingCard(name, heading, paragraph, alt) {
  const L = 12;
  const size = 21;
  const maxChars = Math.floor(1200 / (ADV * size));
  const lines = paragraph ? wrapText(paragraph, maxChars) : [];
  const h = paragraph ? 160 + lines.length * 34 + 14 : 150;
  const c = new Card(name, 1280, h, L, alt);
  c.add(`<rect width="1280" height="${h}" fill="${C.bg}"/>`);
  c.add(`<g class="${c.anim('rise', 0.1, 0.5)}">${c.text(40, 78, heading, { size: 46, weight: 700 })}</g>`);
  c.add(underlineSquares(c, 40, 104, 0.5));
  lines.forEach((ln, i) => {
    c.add(`<g class="${c.anim('rise', 0.9 + i * 0.15, 0.5)}">${c.text(40, 168 + i * 34, ln, { size, fill: C.sec })}</g>`);
  });
  return emit(c, alt);
}

async function subHeadingCard(name, label) {
  const c = new Card(name, 1280, 76, 12, label);
  c.add(`<rect width="1280" height="76" fill="${C.bg}"/>`);
  c.add(`<rect class="${c.anim('pop', 0.1, 0.4)}" x="40" y="26" width="12" height="12" rx="2" fill="${C.accent}"/>`);
  c.add(`<g class="${c.anim('rise', 0.25, 0.5)}">${c.text(66, 40, label, { size: 28, weight: 700 })}</g>`);
  return emit(c, label);
}

// ================================================================ SECTION 2: process sequence diagram
async function processDiagram() {
  const steps = cfg.process.steps;
  const L = 14;
  const H = 450;
  const alt = `Sequence diagram: ${steps.join(', then ')}. A dashed arrow labelled "${cfg.process.failLabel}" goes from ${steps[4]} back to ${steps[1]}, and an arrow labelled "${cfg.process.loopLabel}" goes from ${steps[5]} back to ${steps[0]}.`;
  const c = new Card('process-diagram', 1280, H, L, alt);
  c.clearAt = 12.6;
  const X = (i) => 120 + 208 * i;
  const msgs = [
    { a: 0, b: 1, y: 118 },
    { a: 1, b: 2, y: 164 },
    { a: 2, b: 3, y: 210 },
    { a: 3, b: 4, y: 256 },
    { a: 4, b: 1, y: 302, kind: 'fail', label: cfg.process.failLabel },
    { a: 4, b: 5, y: 348 },
    { a: 5, b: 0, y: 394, kind: 'loop', label: cfg.process.loopLabel },
  ];
  const t0 = (k) => 0.9 + 0.4 * k;

  c.add(`<rect x=".5" y=".5" width="1279" height="${H - 1}" rx="14" fill="${C.surface}" stroke="${C.border}"/>`);

  // lifelines
  c.add(`<g class="${c.anim('fade', 0.5, 0.6)}" stroke="${C.ring}" stroke-width="1.5" stroke-dasharray="4 6">` +
    steps.map((_, i) => `<line x1="${X(i)}" y1="76" x2="${X(i)}" y2="${H - 22}"/>`).join('') + `</g>`);

  // activation bars at both ends of each message
  msgs.forEach((m, k) => {
    for (const p of [m.a, m.b]) {
      c.add(`<rect class="${c.anim('fade', t0(k), 0.3)}" x="${X(p) - 5}" y="${m.y - 12}" width="10" height="24" rx="2" fill="${S0}" stroke="${S2}"/>`);
    }
  });

  // participants
  steps.forEach((name, i) => {
    c.add(`<g class="${c.anim('pop', 0.1 + i * 0.08, 0.4)}">` +
      `<rect x="${X(i) - 84}" y="28" width="168" height="46" rx="8" fill="${C.bg}" stroke="${C.ring}"/>` +
      `<rect x="${X(i) - 84 + 14}" y="47" width="8" height="8" rx="2" fill="${C.accent}"/>` +
      c.text(X(i) - 84 + 32, 57, name, { size: 18, weight: 700 }) + `</g>`);
  });

  // messages
  const tPulse = t0(msgs.length) + 0.2;
  msgs.forEach((m, k) => {
    const d = Math.sign(X(m.b) - X(m.a));
    const x1 = X(m.a) + d * 5, x2 = X(m.b) - d * 5;
    const full = arrowPath(x1, x2, m.y);
    if (m.kind === 'fail') {
      c.defs.push(`<mask id="mf" maskUnits="userSpaceOnUse" x="0" y="0" width="1280" height="${H}"><path class="${c.anim('draw', t0(k), 0.4)}" pathLength="1" d="${full}" fill="none" stroke="#fff" stroke-width="16"/></mask>`);
      const pulse = c.custom('pulsek',
        `0%{stroke-width:2}${c.pc(tPulse)}%{stroke-width:2}${c.pc(tPulse + 0.4)}%{stroke-width:5}${c.pc(tPulse + 0.8)}%{stroke-width:2}100%{stroke-width:2}`);
      const head = `M${r2(x2 - d * 8)} ${m.y - 4.8}L${r2(x2)} ${m.y}L${r2(x2 - d * 8)} ${m.y + 4.8}`;
      c.add(`<g mask="url(#mf)"><g class="${pulse}" fill="none" stroke="${C.accent}" stroke-width="2" stroke-linejoin="round">` +
        `<path d="M${r2(x1)} ${m.y}L${r2(x2)} ${m.y}" stroke-dasharray="8 6"/><path d="${head}"/></g></g>`);
    } else {
      const col = m.kind === 'loop' ? S4 : C.accent;
      c.add(`<path class="${c.anim('draw', t0(k), 0.4)}" pathLength="1" d="${full}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`);
    }
    if (m.label) {
      c.add(`<g class="${c.anim('fade', t0(k) + 0.3, 0.3)}">${c.text(640, m.y - 12, m.label, { size: 17, weight: 700, anchor: 'middle' })}</g>`);
    }
  });
  return emit(c, alt);
}

// ================================================================ SECTION 3: milestones + stories
async function milestoneCard(i, m) {
  const W = 420, H = 200, L = 12;
  const alt = `${m.title}: ${m.detail}`;
  const c = new Card(`milestone-${i + 1}`, W, H, L, alt);
  c.clearAt = 10.4;
  c.add(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.surface}" stroke="${C.border}"/>`);
  C.shades.forEach((s, j) => {
    c.add(`<rect class="${c.anim('pop', 0.1 + j * 0.08, 0.35)}" x="${28 + j * 16}" y="28" width="10" height="10" rx="2" fill="${s}"/>`);
  });
  c.add(`<g class="${c.anim('rise', 0.5, 0.5)}">${c.text(28, 92, m.title, { size: 24, weight: 700 })}</g>`);
  const lines = wrapText(m.detail, Math.floor((W - 56) / (ADV * 18)));
  lines.forEach((ln, j) => {
    c.add(`<g class="${c.anim('rise', 0.7 + j * 0.12, 0.5)}">${c.text(28, 132 + j * 27, ln, { size: 18, fill: C.sec })}</g>`);
  });
  return emit(c, alt);
}

// Step texts are used verbatim from config.json, so columns are packed tightly to keep cards near 300px tall.
const STORY = { size: 16, lh: 24, pad: 32, gap: 16, labels: ['Problem', 'Investigation', 'Implementation', 'Review', 'Outcome'] };
STORY.colW = (1280 - 2 * STORY.pad - 4 * STORY.gap) / 5;
const storyColX = (i) => STORY.pad + i * (STORY.colW + STORY.gap);
const storyChars = Math.floor(STORY.colW / (ADV * STORY.size));

function storyProblems(s) {
  const out = [];
  for (const k of ['repo', 'issueUrl', 'prUrl', 'title'])
    if (!s[k] || typeof s[k] !== 'string') out.push(k);
  if (!Array.isArray(s.steps) || s.steps.length !== 5 || s.steps.some((x) => !x || typeof x !== 'string')) out.push('steps (need 5 strings)');
  return out;
}

async function storyCard(i, s, H) {
  const miss = storyProblems(s);
  const name = `story-${i + 1}`;
  const L = 13;
  const W = 1280;
  if (miss.length) {
    const msg = `PLACEHOLDER: story ${i + 1} is missing ${miss.join(', ')}`;
    warnings.push(msg);
    const c = new Card(name, W, H, L, msg);
    c.clearAt = 11.4;
    c.add(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.surface}" stroke="${C.accent}" stroke-dasharray="6 6"/>`);
    c.add(c.text(40, 70, `STORY ${i + 1}: NOT SET`, { size: 26, weight: 700 }));
    c.add(c.text(40, 110, `Missing in profile/config.json: ${miss.join(', ')}`, { size: 18, fill: C.sec }));
    await emit(c, msg);
    return { name, placeholder: true };
  }
  const alt = `${s.repo}, Issue #${s.issueUrl.split('/').pop()} to PR #${s.prUrl.split('/').pop()}: ${s.title}. ` +
    STORY.labels.map((l, k) => `${l}: ${s.steps[k]}`).join(' ');
  const c = new Card(name, W, H, L, alt);
  c.clearAt = 11.4;
  const issueNo = s.issueUrl.split('/').pop();
  const prNo = s.prUrl.split('/').pop();

  c.add(`<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.surface}" stroke="${C.border}"/>`);

  // header: repo, Issue -> PR, Merged chip
  const t1 = `Issue #${issueNo}`;
  const P = STORY.pad;
  const ax1 = P + t1.length * ADV * 18 + 12;
  const ax2 = ax1 + 30;
  c.add(`<g class="${c.anim('rise', 0.1, 0.5)}">` +
    c.text(P, 56, s.repo, { size: 24, weight: 700 }) +
    c.text(P, 88, t1, { size: 18, fill: C.sec }) +
    `<path d="${arrowPath(ax1, ax2, 82, 7)}" fill="none" stroke="${C.accent}" stroke-width="2" stroke-linejoin="round"/>` +
    c.text(ax2 + 12, 88, `PR #${prNo}`, { size: 18, fill: C.sec }) + `</g>`);
  const cw = 106;
  c.add(`<g class="${c.anim('pop', 0.3, 0.4)}"><rect x="${W - P - cw}" y="30" width="${cw}" height="34" rx="8" fill="${C.accent}" fill-opacity=".14" stroke="${C.accent}"/>` +
    `<circle cx="${W - P - cw + 18}" cy="47" r="4" fill="${C.accent}"/>` +
    c.text(W - P - cw + 32, 53, 'Merged', { size: 16, weight: 700 }) + `</g>`);
  c.add(`<line class="${c.anim('fade', 0.3, 0.4)}" x1="${P}" y1="112" x2="${W - P}" y2="112" stroke="${C.border}"/>`);

  // five steps + arrows
  const labelY = 152;
  s.steps.forEach((txt, k) => {
    const x = storyColX(k);
    const lines = wrapText(txt, storyChars);
    const t = 0.7 + k * 0.5;
    c.add(`<g class="${c.anim('rise', t, 0.4)}">` +
      `<rect x="${x}" y="${labelY - 9}" width="8" height="8" rx="2" fill="${C.accent}"/>` +
      c.text(x + 18, labelY, STORY.labels[k], { size: 15, weight: 700, fill: C.accent }) +
      lines.map((ln, j) => c.text(x, labelY + 32 + j * STORY.lh, ln, { size: STORY.size })).join('') + `</g>`);
    if (k < 4) {
      const ax = x + 18 + STORY.labels[k].length * ADV * 15 + 12;
      const bx = storyColX(k + 1) - 8;
      c.add(`<path class="${c.anim('draw', t + 0.3, 0.35)}" pathLength="1" d="${arrowPath(ax, bx, labelY - 5, 7)}" fill="none" stroke="${C.accent}" stroke-width="2" stroke-linejoin="round"/>`);
    }
  });
  await emit(c, alt);
  return { name, placeholder: false };
}

// ================================================================ SECTION 4: radar charts
const RAD = { W: 630, H: 540, CX: 315, CY: 290, R: 176, GAP: 16, LH: 18, TAGLH: 14 };

function splitLabel(s) {
  if (s.length <= 10 || !s.includes(' ')) return [s];
  let best = -1, bd = Infinity;
  [...s].forEach((ch, i) => { if (ch === ' ') { const d = Math.abs(i - s.length / 2); if (d < bd) { bd = d; best = i; } } });
  return [s.slice(0, best), s.slice(best + 1)];
}

async function radarCard(key, idx) {
  const { W, H, CX, CY, R, GAP, LH, TAGLH } = RAD;
  const data = cfg.radar[key];
  const axes = Object.keys(data);
  const n = axes.length;
  if (n < 6 || n > 10) throw new Error(`radar ${key}: ${n} axes (supported: 6 to 10)`);
  const title = cfg.radarMeta.titles[key];
  const secondary = new Set(cfg.radarMeta.secondary);
  const tags = cfg.radar.tags || {};
  const L = 12;
  const stagger = idx * 0.3;

  const vals = axes.map((a) => {
    const v = data[a];
    if (v === null || v === undefined) { warnings.push(`SET VALUE: radar.${key}.${a} is null (plotted at the centre)`); return 0; }
    if (typeof v !== 'number' || v < 1 || v > 5) throw new Error(`radar.${key}.${a} must be null or a number from 1 to 5 (got ${v})`);
    return v;
  });

  const alt = `Radar chart ${title}. ` + axes.map((a, i) => `${a}: ${data[a] === null ? 'value not set' : data[a] + ' of 5'}`).join(', ') + '.';
  const c = new Card(`radar-${idx + 1}`, W, H, L, alt);
  c.clearAt = 10.2 + stagger;
  c.clearDur = 0.5;

  const ang = (i) => (2 * Math.PI * i) / n;
  const pt = (i, rad) => [CX + rad * Math.sin(ang(i)), CY - rad * Math.cos(ang(i))];
  const poly = (rad) => axes.map((_, i) => pt(i, rad).map(r2).join(',')).join(' ');

  c.defs.push(`<radialGradient id="glow"><stop offset="0" stop-color="${C.accent}" stop-opacity=".12"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>`);
  c.defs.push(`<filter id="blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="10"/></filter>`);
  c.extraCss.push(`.gv{transform-box:view-box;transform-origin:${CX}px ${CY}px}`);

  c.add(`<rect width="${W}" height="${H}" fill="${C.bg}"/>`);
  c.add(`<circle cx="${CX}" cy="${CY + 25}" r="${W * 0.35}" fill="url(#glow)" filter="url(#blur)"/>`);
  // dividers on the inner edges
  if (idx % 2 === 0) c.add(`<line x1="${W - 0.5}" y1="0" x2="${W - 0.5}" y2="${H}" stroke="${C.border}" stroke-width="1"/>`);
  if (idx < 2) c.add(`<line x1="0" y1="${H - 0.5}" x2="${W}" y2="${H - 0.5}" stroke="${C.border}" stroke-width="1"/>`);

  // title
  c.add(`<g class="${c.anim('fade', stagger, 0.4)}">${c.text(CX, 42, title, { size: 26, fill: C.sec, anchor: 'middle' })}</g>`);

  // rings (polygons), dashed
  for (let k = 1; k <= 5; k++) {
    c.add(`<polygon class="${c.anim('fade', stagger + 0.05 + k * 0.06, 0.35)}" points="${poly((R * k) / 5)}" fill="none" stroke="${C.ring}" stroke-width="1" stroke-dasharray="4 4"/>`);
  }
  // spokes + centre dot
  c.add(`<g class="${c.anim('fade', stagger + 0.1, 0.4)}">` +
    axes.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${CX}" y1="${CY}" x2="${r2(x)}" y2="${r2(y)}" stroke="${C.ring}" stroke-width="1" stroke-dasharray="4 4"/>`; }).join('') +
    `<circle cx="${CX}" cy="${CY}" r="2" fill="#5A5A5A"/></g>`);

  // data polygon
  const shape = vals.map((v, i) => pt(i, (R * v) / 5).map(r2).join(',')).join(' ');
  c.add(`<polygon class="${c.anim('grow', stagger + 0.6, 1.2)} gv" points="${shape}" fill="${C.accent}" fill-opacity=".18" stroke="${C.accent}" stroke-width="3" stroke-linejoin="round"/>`);

  // labels, clockwise from the top axis
  const ringKeepOut = [];
  axes.forEach((name, i) => {
    const lines = splitLabel(name);
    const tag = tags[name];
    const isSec = secondary.has(name);
    const hBlock = lines.length * LH + (tag ? TAGLH : 0);
    const s = Math.sin(ang(i)), co = Math.cos(ang(i));
    const [px, py] = pt(i, R + GAP);
    const anchor = Math.abs(s) < 0.2 ? 'middle' : s > 0 ? 'start' : 'end';
    const top = py + -co * (hBlock / 2) - hBlock / 2;
    let g = '';
    lines.forEach((ln, j) => {
      g += c.text(px, top + j * LH + 13.5, ln, { size: 15, weight: isSec ? 400 : 700, fill: isSec ? C.sec : C.text, anchor });
    });
    if (tag) g += c.text(px, top + lines.length * LH + 10.5, tag, { size: 11, fill: C.accent, anchor });
    c.add(`<g class="${c.anim('fade', stagger + 1.9 + i * 0.06, 0.3)}">${g}</g>`);
    // keep-out: label boxes (the last 1 + lines (+tag) boxes just pushed) must sit outside the outer ring
    const count = lines.length + (tag ? 1 : 0);
    ringKeepOut.push(...c.boxes.slice(-count));
  });
  // label boxes must clear the outer ring (circle R circumscribes the polygon)
  for (const b of ringKeepOut) {
    const nx = Math.max(b.x0, Math.min(CX, b.x1)), ny = Math.max(b.y0, Math.min(CY, b.y1));
    if (Math.hypot(nx - CX, ny - CY) < R + 6) problems.push(`RING     ${c.name}: label "${b.label}" touches the outer ring`);
  }
  // title must clear the top label
  await emit(c, alt);
}

// ================================================================ tools row
async function toolsCard() {
  const label = cfg.tools.label;
  const alt = `${label}: ${cfg.tools.chips.join(', ')}`;
  const c = new Card('tools', 1280, 100, 12, alt);
  c.add(`<rect width="1280" height="100" fill="${C.bg}"/>`);
  c.add(`<g class="${c.anim('rise', 0.1, 0.5)}">${c.text(40, 59, label, { size: 22, weight: 700 })}</g>`);
  let x = 40 + label.length * ADV * 22 + 36;
  cfg.tools.chips.forEach((chip, i) => {
    const w = 16 + 10 + 12 + chip.length * ADV * 20 + 18;
    c.add(`<g class="${c.anim('pop', 0.4 + i * 0.15, 0.4)}"><rect x="${r2(x)}" y="28" width="${r2(w)}" height="44" rx="8" fill="${C.surface}" stroke="${C.border}"/>` +
      `<circle cx="${r2(x + 21)}" cy="50" r="5" fill="${C.accent}"/>` +
      c.text(x + 38, 57, chip, { size: 20 }) + `</g>`);
    x += w + 16;
  });
  return emit(c, alt);
}

// ================================================================ build
await fs.mkdir(CARD_DIR, { recursive: true });
for (const f of await fs.readdir(CARD_DIR)) if (f.endsWith('.svg')) await fs.unlink(path.join(CARD_DIR, f));

const source = await portraitCard();
await headingCard('process-heading', cfg.process.heading, cfg.process.paragraph, `${cfg.process.heading} ${cfg.process.paragraph}`);
await processDiagram();
await headingCard('open-source-heading', cfg.openSource.heading, cfg.openSource.paragraph, `${cfg.openSource.heading} ${cfg.openSource.paragraph}`);
for (const [i, m] of cfg.openSource.milestones.entries()) await milestoneCard(i, m);
await subHeadingCard('stories-heading', cfg.openSource.storiesHeading);

// all story cards share one height (tallest wins)
const maxLines = Math.max(
  1,
  ...cfg.stories.filter((s) => !storyProblems(s).length).flatMap((s) => s.steps.map((t) => wrapText(t, storyChars).length)),
);
const STORY_H = 152 + 32 + (maxLines - 1) * STORY.lh + 34;
const storyInfo = [];
for (const [i, s] of cfg.stories.entries()) storyInfo.push(await storyCard(i, s, STORY_H));

await headingCard('areas-heading', cfg.areas.heading, null, cfg.areas.heading);
const radarKeys = ['frontend', 'backend', 'cloud', 'ai'];
for (const [i, k] of radarKeys.entries()) await radarCard(k, i);
await toolsCard();

// ---------------------------------------------------------------- README
const alt = (name) => esc(registry.find((r) => r.name === name).alt);
const img = (name, w = '100%') => `<img src="profile/cards/${name}.svg" width="${w}" alt="${alt(name)}">`;
const md = [];
md.push(img('portrait'));
md.push(img('process-heading'));
md.push(img('process-diagram'));
md.push(img('open-source-heading'));
md.push(`<p align="center">\n${cfg.openSource.milestones.map((_, i) => img(`milestone-${i + 1}`, '32%')).join('\n')}\n</p>`);
md.push(img('stories-heading'));
cfg.stories.forEach((s, i) => {
  const info = storyInfo[i];
  if (info.placeholder) {
    md.push(img(`story-${i + 1}`));
    return;
  }
  md.push(`<a href="${s.prUrl}">${img(`story-${i + 1}`)}</a>`);
  md.push(`[Issue #${s.issueUrl.split('/').pop()}](${s.issueUrl}) · [PR #${s.prUrl.split('/').pop()}](${s.prUrl})`);
});
md.push(img('areas-heading'));
md.push(`<p align="center">\n${img('radar-1', '49%')}${img('radar-2', '49%')}\n</p>`);
md.push(`<p align="center">\n${img('radar-3', '49%')}${img('radar-4', '49%')}\n</p>`);
md.push(img('tools'));
md.push(cfg.closingNote);
await fs.writeFile(path.join(ROOT, 'README.md'), md.join('\n\n') + '\n');

// ---------------------------------------------------------------- report
console.log('');
for (const w of warnings) console.warn(w);
if (problems.length) {
  console.error('\nLAYOUT PROBLEMS:');
  for (const p of problems) console.error('  ' + p);
}
console.log(`\n${registry.length} cards written to profile/cards/ (${(registry.reduce((a, r) => a + r.bytes, 0) / 1024).toFixed(0)} KB total)`);
for (const r of registry) console.log(`  ${r.name.padEnd(22)} ${(r.bytes / 1024).toFixed(1)} KB`);
console.log(`README.md written.  PORTRAIT: ${source}`);
if (problems.length) process.exit(1);
