// Shared helpers: SVG card frame, CSS keyframe animation, font subsetting, icons.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const require = createRequire(import.meta.url);
const fontDir = require.resolve('@fontsource/jetbrains-mono/package.json').replace('package.json', 'files/');
const fontFiles = {
  400: await readFile(fontDir + 'jetbrains-mono-latin-400-normal.woff2'),
  700: await readFile(fontDir + 'jetbrains-mono-latin-700-normal.woff2')
};
const fontCache = new Map();

async function fontCss(chars, weights) {
  const text = [...chars].sort().join('');
  const out = [];
  for (const w of [...weights].sort()) {
    const key = `${w}:${text}`;
    if (!fontCache.has(key)) {
      const buf = await subsetFont(fontFiles[w], text, { targetFormat: 'woff2' });
      fontCache.set(key, buf.toString('base64'));
    }
    out.push(`@font-face{font-family:JB;font-weight:${w};src:url(data:font/woff2;base64,${fontCache.get(key)}) format("woff2")}`);
  }
  return out.join('');
}

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r2 = n => Math.round(n * 100) / 100;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ADV = 0.6; // JetBrains Mono advance width in em
export const tw = (str, size) => str.length * size * ADV;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hashSeed = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

export function wrap(str, maxChars, maxLines = 99) {
  const words = str.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines);
    cut[maxLines - 1] = cut[maxLines - 1].replace(/.{0,2}$/, '') + '…';
    return cut;
  }
  return lines;
}

// ---- icons ----------------------------------------------------------------
const LINE_ICONS = {
  azure: 'M2.5 19.5 9.5 4.5H13L8 15l7 2zM13.5 8.5l8 11h-11l3-4',
  linkedin: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 10v7M8 7v.01M12 17v-7M12 13a3 3 0 0 1 6 0v4',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
  mail: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 7l9 6 9-6',
  fallback: 'M4 4h16v16H4zM9 9h6v6H9z'
};

export function iconMarkup(name, x, y, size) {
  const k = size / 24;
  const g = `transform="translate(${r2(x)} ${r2(y)}) scale(${r2(k)})"`;
  if (si[name]) return `<g ${g}><path class="a" d="${si[name].path}"/></g>`;
  const d = LINE_ICONS[name] || LINE_ICONS.fallback;
  return `<g ${g}><path d="${d}" class="as" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
}

// ---- card -----------------------------------------------------------------
const ANIMS = {
  pop: ['opacity:0;transform:scale(.2)', 'opacity:1;transform:scale(1)'],
  fade: ['opacity:0', 'opacity:1'],
  slide: ['opacity:0;transform:translateX(-16px)', 'opacity:1;transform:translateX(0)'],
  rise: ['opacity:0;transform:translateY(10px)', 'opacity:1;transform:translateY(0)'],
  drop: ['opacity:0;transform:translateY(-70px)', 'opacity:1;transform:translateY(0)'],
  flip: ['opacity:0;transform:scaleX(0)', 'opacity:1;transform:scaleX(1)'],
  grow: ['transform:scaleY(0)', 'transform:scaleY(1)']
};

export class Card {
  constructor({ id, title, w, h, theme, T = 12, sample = false, extraCss = '' }) {
    Object.assign(this, { id, title, w, h, theme, T, sample, extraCss });
    this.parts = [];
    this.chars = new Set('Sample data');
    this.weights = new Set([400]);
    this.delays = new Set();
  }
  raw(s) { this.parts.push(s); }
  cls(anim, delay) {
    if (!anim) return '';
    const n = Math.round(delay / 0.05);
    this.delays.add(n);
    return `${anim} an d${n}`;
  }
  rect(x, y, w, h, { c = 'l0', rx = 0, anim = '', delay = 0, stroke = '', extra = '' } = {}) {
    const cl = [c, this.cls(anim, delay)].filter(Boolean).join(' ');
    this.parts.push(`<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}"${rx ? ` rx="${rx}"` : ''} class="${cl}"${stroke ? ` ${stroke}` : ''}${extra}/>`);
  }
  text(x, y, str, { size = 20, weight = 400, c = 't', anchor = 'start', anim = '', delay = 0 } = {}) {
    for (const ch of str) this.chars.add(ch);
    this.weights.add(weight);
    const cl = [c, this.cls(anim, delay)].filter(Boolean).join(' ');
    this.parts.push(`<text x="${r2(x)}" y="${r2(y)}" font-size="${size}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''} class="${cl}">${esc(str)}</text>`);
  }
  // Animated group (never put a transform attribute on an animated element)
  open(anim, delay, c = '') { this.parts.push(`<g class="${[c, this.cls(anim, delay)].filter(Boolean).join(' ')}">`); }
  close() { this.parts.push('</g>'); }
  icon(name, x, y, size, anim = '', delay = 0) {
    if (anim) { this.open(anim, delay); this.parts.push(iconMarkup(name, x, y, size)); this.close(); } else this.parts.push(iconMarkup(name, x, y, size));
  }
  sampleBadge() {
    this.text(this.w - 24, this.h - 18, 'Sample data', { size: 12, c: 's', anchor: 'end' });
  }

  async finish() {
    const th = this.theme;
    const lv = th.levels;
    const T = this.T;
    let css = await fontCss(this.chars, this.weights);
    css += `text{font-family:JB,"JetBrains Mono",ui-monospace,monospace}`;
    css += `.bg{fill:${th.card};stroke:${th.border};stroke-width:2}.t{fill:${th.text}}.s{fill:${th.sub}}.a{fill:${lv[3]}}.as{stroke:${lv[3]}}.cc{fill:${th.card}}.bd{stroke:${th.border}}.ink{fill:${lv[4]}}.sw{fill:${th.sweep}}.ln{fill:${th.border}}`;
    lv.forEach((c, i) => { css += `.l${i}{fill:${c}}`; });
    (th.ramp || []).forEach((c, i) => { css += `.f${i}{fill:${c}}`; });
    css += this.extraCss;
    // animations only when motion is allowed: the resting state is the finished card
    let m = `.an{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:backwards;animation-timing-function:cubic-bezier(.2,.7,.2,1);transform-box:fill-box;transform-origin:center}`;
    for (const k of Object.keys(ANIMS)) m += `.${k}{animation-name:${k}}`;
    m += `.grow{transform-origin:50% 0}.lin{animation-timing-function:linear}.glow{animation-name:glow}`;
    for (const n of [...this.delays].sort((a, b) => a - b)) m += `.d${n}{animation-delay:${r2(n * 0.05)}s}`;
    for (const [k, [h, s]] of Object.entries(ANIMS)) m += `@keyframes ${k}{0%{${h}}4%{${s}}92%{${s}}97%,100%{${h}}}`;
    m += `@keyframes glow{0%,38%{opacity:0}44%{opacity:.95}52%{opacity:0}100%{opacity:0}}`;
    css += `@media (prefers-reduced-motion:no-preference){${m}}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}" role="img" aria-label="${esc(this.title)}"><title>${esc(this.title)}</title><style>${css}</style><rect x="1" y="1" width="${this.w - 2}" height="${this.h - 2}" rx="14" class="bg"/>${this.parts.join('')}</svg>`;
  }
}

// colour helpers ----------------------------------------------------------
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export function ramp(levels, n = 7) {
  const stops = levels.slice(1).map(hex); // 4 stops: lightest..darkest (light) or dimmest..brightest (dark)
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * (stops.length - 1);
    const a = Math.min(Math.floor(t), stops.length - 2);
    const f = t - a;
    out.push(toHex(stops[a].map((v, k) => v + (stops[a + 1][k] - v) * f)));
  }
  return out;
}
export function prepareTheme(raw, mode) {
  return { ...raw, mode, ramp: ramp(raw.levels), sweep: mode === 'light' ? raw.levels[2] : raw.levels[4] };
}
