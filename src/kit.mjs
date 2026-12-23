import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const fontFile = (w) => w === 'serif'
  ? require.resolve('@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2') : require.resolve(`@fontsource/jetbrains-mono/files/jetbrains-mono-latin-${w}-normal.woff2`);

export const themes = {
  light: { mode: 'light', bg: '#FFFFFF', border: '#E5E5E5', text: '#111111', sub: '#666666', empty: '#F5F5F5', shades: ['#F5F5F5', '#FFD9CC', '#FFB59A', '#FE6B3D', '#C4461F'] },
};
export const ORANGE = '#FE6B3D';
export const LOOP = 12; // seconds

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

export function wrap(str, max) {
  const lines = [''];
  for (const word of str.split(' ')) {
    const last = lines.at(-1);
    if (!last) lines[lines.length - 1] = word;
    else if (last.length + word.length + 1 <= max) lines[lines.length - 1] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}

/** One card: collects used characters (for font subsetting) and keyframes. */
export class Card {
  constructor(width, height, theme, label) {
    Object.assign(this, { width, height, theme, label });
    this.body = [];
    this.chars = { 400: new Set(), 700: new Set(), serif: new Set() };
    this.frames = new Map();
  }
  add(s) { this.body.push(s); }

  /** Class for an element that appears at `at`% of the loop. Without CSS it is simply visible. */
  anim(at, type = 'pop') {
    const t = Math.round(at * 2) / 2;
    const id = `${type}${String(t).replace('.', '_')}`;
    if (!this.frames.has(id)) {
      const end = t + (type === 'pop' || type === 'fade' ? 3 : 8);
      let k;
      if (type === 'pop') k = `0%,${t}%{opacity:0;transform:scale(.2)}${end}%,91%{opacity:1;transform:scale(1)}96%,100%{opacity:0;transform:scale(1)}`;
      else if (type === 'fade') k = `0%,${t}%{opacity:0}${end}%,91%{opacity:1}96%,100%{opacity:0}`;
      else if (type === 'grow') k = `0%,${t}%{opacity:0;transform:scale(0)}${end + 8}%,91%{opacity:1;transform:scale(1)}96%,100%{opacity:0;transform:scale(1)}`;
      else if (type === 'flash') k = `0%,${t}%{opacity:0}${t + 2}%{opacity:1}${t + 6}%,100%{opacity:0}`;
      else k = `0%,${t}%{opacity:1}${t + 4}%,95%{opacity:0}99%,100%{opacity:1}`; // noise: starts visible
      this.frames.set(id, k);
    }
    return `a ${id}`;
  }

  /** Custom keyframes, registered once per id. */
  custom(id, frames) { this.frames.set(id, frames); return `a ${id}`; }

  text(x, y, str, { size = 16, fill = this.theme.text, weight = 400, anchor = 'start', cls, extra = '' } = {}) {
    for (const c of str) this.chars[weight].add(c);
    this.add(`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}${extra}>${esc(str)}</text>`);
  }
  rect(x, y, w, h, fill, { rx = 2, cls, stroke, extra = '' } = {}) {
    this.add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ''}${cls ? ` class="${cls}"` : ''}${extra}/>`);
  }

  async render() {
    const faces = [];
    for (const [weight, set] of Object.entries(this.chars)) {
      if (!set.size) continue;
      const font = await subsetFont(await readFile(fontFile(weight)), [...set].join(''), { targetFormat: 'woff2' });
      faces.push(`@font-face{font-family:'${weight === 'serif' ? 'Cut' : 'JBM'}';font-weight:${weight === 'serif' ? 400 : weight};src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}`);
    }
    const css = [
      ...faces,
      "text{font-family:'JBM',ui-monospace,Menlo,Consolas,monospace}",
      "text.serif{font-family:'Cut',Georgia,serif}",
      `.a{animation-duration:${LOOP}s;animation-iteration-count:infinite;animation-timing-function:ease-out;transform-box:fill-box;transform-origin:center}`,
      '.noise{opacity:0}',
      ...[...this.frames].map(([id, k]) => `@keyframes ${id}{${k}}.${id}{animation-name:${id}}`),
      '@media (prefers-reduced-motion:reduce){.a{animation:none!important}}',
    ].join('\n');
    const { width: w, height: h, theme: t } = this;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.label)}">
<title>${esc(this.label)}</title>
<desc>${esc(this.label)}</desc>
<style>${css}</style>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${t.bg}" stroke="${t.border}"/>
${this.body.join('\n')}
</svg>
`;
  }
}
