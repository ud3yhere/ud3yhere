// One builder per card. Everything is drawn from squares.
import { createHash } from 'node:crypto';
import { Card, clamp, mulberry32, hashSeed, wrap, tw, esc } from './core.mjs';
import { pixelText } from './pixelfont.mjs';
import { N as FACE_N } from './face.mjs';
import { streaks, windowWeeks, levelFn, languageSquares, fmtDay, fmtShort } from './data.mjs';

const fmtNum = n => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : n.toLocaleString('en-US'));
const GLOW = '.glow{opacity:0}';

// 1. Header ------------------------------------------------------------------
export function header({ cfg, th, face }) {
  const W = 1280, H = 420;
  const c = new Card({ id: 'header', title: `${cfg.name} – ${cfg.role}`, w: W, h: H, theme: th, T: 13, extraCss: GLOW });
  const rng = mulberry32(hashSeed(cfg.name));

  // Photo as a 40x40 grid
  const pitch = 9, size = 7.4, px0 = 40, py0 = 30;
  for (let y = 0; y < FACE_N; y++) for (let x = 0; x < FACE_N; x++) {
    const v = face.cells[y * FACE_N + x];
    if (v < 0) { c.rect(px0 + x * pitch, py0 + y * pitch, size, size, { c: 'l0', rx: 2 }); continue; }
    const shade = th.mode === 'light' ? 6 - v : v; // flip so it reads as a face in both modes
    c.rect(px0 + x * pitch, py0 + y * pitch, size, size, { c: `f${shade}`, rx: 2, anim: 'pop', delay: ((x + y) / 78) * 2.0 });
  }

  // Name grid
  const name = (cfg.name || '').slice(0, 8);
  const txt = pixelText(name);
  const p = clamp(Math.floor(720 / Math.max(1, txt.cols)), 14, 28);
  const cols = Math.floor(800 / p), rows = Math.floor(250 / p);
  const cell = p - 4;
  const gx = 440 + (800 - cols * p) / 2;
  const gh = rows * p;
  const gy = Math.round((H - (gh + 100)) / 2);
  const c0 = Math.max(0, Math.floor((cols - txt.cols) / 2)), r0 = Math.max(0, Math.floor((rows - 7) / 2));
  const nameSet = new Set(txt.on.map(([cx, cy]) => `${cx + c0},${cy + r0}`));

  for (let r = 0; r < rows; r++) for (let col = 0; col < cols; col++) {
    const x = gx + col * p, y = gy + r * p;
    const isName = nameSet.has(`${col},${r}`);
    const v = rng();
    const lvl = isName ? 0 : v < 0.45 ? 0 : v < 0.75 ? 1 : 2;
    if (lvl === 0) c.rect(x, y, cell, cell, { c: 'l0', rx: 3 });
    else c.rect(x, y, cell, cell, { c: `l${lvl}`, rx: 3, anim: 'pop', delay: (col / cols) * 1.2 + rng() * 0.3 });
  }
  // lit name squares, left to right, then a soft light sweeps over them
  for (const [cx, cy] of txt.on) {
    const col = cx + c0, r = cy + r0;
    const frac = col / Math.max(1, cols - 1);
    c.rect(gx + col * p, gy + r * p, cell, cell, { c: 'l3', rx: 3, anim: 'pop', delay: 0.8 + frac * 1.8 });
  }
  for (const [cx, cy] of txt.on) {
    const col = cx + c0, r = cy + r0;
    const frac = (col - c0) / Math.max(1, txt.cols - 1);
    c.rect(gx + col * p, gy + r * p, cell, cell, { c: 'sw', rx: 3, anim: 'glow', delay: frac * 1.8 });
  }

  // Role + location
  const ty = gy + gh + 46;
  const roleLines = wrap(cfg.role, Math.floor(800 / (22 * 0.6)), 2);
  roleLines.forEach((l, i) => c.text(gx, ty + i * 30, l, { size: 22, weight: 700, anim: 'rise', delay: 2.6 + i * 0.15 }));
  const ly = ty + roleLines.length * 30 + 6;
  c.rect(gx, ly - 13, 13, 13, { c: 'l3', rx: 3, anim: 'pop', delay: 3.0 });
  c.text(gx + 24, ly, cfg.location, { size: 18, c: 's', anim: 'rise', delay: 3.0 });
  return c;
}

// 2. About: git log --graph ------------------------------------------------------
export function about({ cfg, th }) {
  const W = 1280, rowH = 64, n = cfg.about.length, top = 98;
  const H = top + (n - 1) * rowH + 56;
  const c = new Card({ id: 'about', title: `About ${cfg.name}, as a git log`, w: W, h: H, theme: th, T: 13 });
  [1, 2, 3].forEach((l, i) => c.rect(36 + i * 20, 28, 12, 12, { c: `l${l}`, rx: 2 }));
  c.text(112, 40, '~/profile $ git log --graph --oneline', { size: 16, c: 's' });
  c.rect(30, 58, W - 60, 2, { c: 'ln' });
  const lineH = (n - 1) * rowH;
  if (n > 1) c.rect(62.5, top, 3, lineH, { c: 'l2', anim: 'grow lin', delay: 0.3, extra: '' });
  cfg.about.forEach((a, i) => {
    const cy = top + i * rowH;
    const d = 0.35 + i * 0.5;
    const hash = createHash('sha1').update(a.message + a.date).digest('hex').slice(0, 7);
    const head = i === 0;
    c.rect(56, cy - 8, 16, 16, { c: head ? 'l3' : 'l2', rx: 3, anim: 'pop', delay: d });
    c.open('slide', d + 0.1);
    c.text(96, cy + 7, hash, { size: 20, c: 'a' });
    let mx = 96 + tw(hash, 20) + 24;
    if (head) {
      c.text(mx, cy + 7, '(HEAD -> main)', { size: 20, weight: 700, c: 'a' });
      mx += tw('(HEAD -> main)', 20) + 16;
    }
    const maxChars = Math.floor((W - 40 - tw(a.date, 20) - 32 - mx) / (20 * 0.6));
    const msg = a.message.length > maxChars ? a.message.slice(0, maxChars - 1) + '…' : a.message;
    c.text(mx, cy + 7, msg, { size: 20 });
    c.text(W - 40, cy + 7, a.date, { size: 20, c: 's', anchor: 'end' });
    c.close();
  });
  return c;
}

// 3. Stack ---------------------------------------------------------------------
export function stack({ cfg, th }) {
  const W = 1280, per = 8, gap = 16, tile = (1200 - gap * (per - 1)) / per;
  const n = cfg.stack.length, rows = Math.ceil(n / per);
  const H = 80 + rows * tile + (rows - 1) * gap + 40;
  const c = new Card({ id: 'stack', title: 'Tech stack', w: W, h: H, theme: th, T: 12 });
  c.text(40, 50, '$ ls stack/', { size: 20, c: 's' });
  cfg.stack.forEach((s, i) => {
    const x = 40 + (i % per) * (tile + gap), y = 80 + Math.floor(i / per) * (tile + gap);
    c.open('flip', 0.1 + i * 0.12);
    c.rect(x, y, tile, tile, { c: 'l0', rx: 10, stroke: `stroke="${th.border}" stroke-width="1.5"` });
    c.icon(s.icon, x + tile / 2 - 26, y + 24, 52);
    const size = tw(s.name, 17) > tile - 16 ? 14 : 17;
    c.text(x + tile / 2, y + tile - 22, s.name, { size, weight: 700, anchor: 'middle' });
    c.close();
  });
  return c;
}

// 4. Stats: towers of blocks on a log scale ------------------------------------------
export function stats({ data, th, sample }) {
  const W = 630, H = 372;
  const c = new Card({ id: 'stats', title: 'GitHub stats', w: W, h: H, theme: th, T: 12, sample });
  c.text(40, 50, '$ git shortlog', { size: 20, c: 's' });
  const items = [['commits', data.totals.commits], ['PRs', data.totals.prs], ['issues', data.totals.issues], ['stars', data.totals.stars], ['repos', data.totals.repos]];
  const max = Math.max(...items.map(i => i[1]), 1);
  const MAXB = 14, bw = 62, bh = 11, pitch = 14, colW = (W - 60) / 5, base = H - 74;
  items.forEach(([label, v], k) => {
    const nb = v <= 0 ? 0 : Math.max(1, Math.round((Math.log10(v + 1) / Math.log10(max + 1)) * MAXB));
    const cx = 30 + colW * k + colW / 2;
    for (let i = 0; i < nb; i++) {
      const ci = Math.min(4, 1 + Math.floor((i / nb) * 3.99));
      c.rect(cx - bw / 2, base - (i + 1) * pitch + (pitch - bh), bw, bh, { c: `l${ci}`, rx: 2, anim: 'drop', delay: 0.1 + k * 0.2 + i * 0.045 });
    }
    const topY = base - nb * pitch;
    c.text(cx, topY - 12, fmtNum(v), { size: 22, weight: 700, anchor: 'middle', anim: 'rise', delay: 0.3 + k * 0.2 + nb * 0.045 });
    c.text(cx, base + 28, label, { size: 15, c: 's', anchor: 'middle' });
  });
  if (sample) c.sampleBadge();
  return c;
}

// 5. Languages: 10x10 grid, 1 square = 1% ----------------------------------------------
export function languages({ data, th, sample }) {
  const W = 630, H = 372;
  const c = new Card({ id: 'languages', title: 'Most used languages', w: W, h: H, theme: th, T: 12, sample });
  c.text(40, 50, '$ git ls-files | languages', { size: 20, c: 's' });
  const parts = languageSquares(data.languages);
  const classes = ['l3', 'l4', 'l2', 'l1', 'l0'];
  const seq = [];
  parts.forEach((pt, pi) => { for (let i = 0; i < pt.squares; i++) seq.push(pi); });
  const pitch = 25, size = 21, gx = 40, gy = 76;
  seq.forEach((pi, i) => {
    const isOther = pt => pt.name === 'Other';
    const cls = isOther(parts[pi]) ? 'l0' : classes[pi];
    c.rect(gx + (i % 10) * pitch, gy + Math.floor(i / 10) * pitch, size, size, { c: cls, rx: 3, anim: 'pop', delay: 0.1 + i * 0.022, stroke: cls === 'l0' ? `stroke="${th.border}" stroke-width="1.5"` : '' });
  });
  parts.forEach((pt, pi) => {
    const y = 112 + pi * 46;
    const cls = pt.name === 'Other' ? 'l0' : classes[pi];
    c.open('slide', 0.6 + pi * 0.3);
    c.rect(330, y - 15, 18, 18, { c: cls, rx: 3, stroke: cls === 'l0' ? `stroke="${th.border}" stroke-width="1.5"` : '' });
    c.text(360, y, pt.name.length > 13 ? pt.name.slice(0, 12) + '…' : pt.name, { size: 18, weight: 700 });
    c.text(W - 40, y, `${pt.pct}%`, { size: 18, c: 's', anchor: 'end' });
    c.close();
  });
  if (sample) c.sampleBadge();
  return c;
}

// 6. Streak ---------------------------------------------------------------------------
export function streak({ data, th, sample }) {
  const W = 1280, H = 350;
  const c = new Card({ id: 'streak', title: 'Contribution graph and streaks', w: W, h: H, theme: th, T: 14, sample });
  const cal = data.calendar;
  const weeks = windowWeeks(cal);
  const level = levelFn(weeks);
  const gx = 40, gy = 112, pitch = 15, size = 12;
  c.text(40, 56, 'contributions in the last year', { size: 18, c: 's' });

  // month labels
  let lastX = -999, lastMonth = -1;
  weeks.forEach((wk, w) => {
    if (!wk.length) return;
    const m = new Date(wk[0].date + 'T00:00:00Z').getUTCMonth();
    if (m !== lastMonth && w * pitch - lastX >= 44) {
      c.text(gx + w * pitch, gy - 12, new Date(wk[0].date + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), { size: 12, c: 's' });
      lastX = w * pitch; lastMonth = m;
    }
  });
  weeks.forEach((wk, w) => wk.forEach((d, r) => {
    const l = level(d.count);
    const x = gx + w * pitch, y = gy + r * pitch;
    if (l === 0) c.rect(x, y, size, size, { c: 'l0', rx: 2 });
    else c.rect(x, y, size, size, { c: `l${l}`, rx: 2, anim: 'pop', delay: (w / 53) * 1.6 + r * 0.02 });
  }));

  // longest streak inside the graph lights up one day at a time
  const win = weeks.flat();
  const best = streaks(win).best;
  if (best.len > 0) {
    const step = Math.min(0.09, 3.2 / best.len);
    let k = 0;
    weeks.forEach((wk, w) => wk.forEach((d, r) => {
      if (d.date < best.start || d.date > best.end) return;
      c.rect(gx + w * pitch, gy + r * pitch, size, size, { c: 'l3', rx: 2, stroke: `stroke="${th.text}" stroke-width="1.5"`, anim: 'pop', delay: 1.8 + k++ * step });
    }));
  }

  // legend
  const ly = gy + 7 * pitch + 26;
  const lx = gx + 53 * pitch - (5 * 16 + 70);
  c.text(lx - 8, ly + 10, 'Less', { size: 12, c: 's', anchor: 'end' });
  for (let i = 0; i < 5; i++) c.rect(lx + i * 16, ly, size, size, { c: `l${i}`, rx: 2 });
  c.text(lx + 5 * 16 + 4, ly + 10, 'More', { size: 12, c: 's' });
  c.text(40, ly + 10, 'outlined squares: longest streak', { size: 12, c: 's' });

  // numbers
  const st = streaks(cal);
  c.rect(880, 40, 2, H - 80, { c: 'ln' });
  const blocks = [
    ['total contributions', st.total.toLocaleString('en-US'), `${fmtDay(cal[0].date)} – ${fmtDay(cal[cal.length - 1].date)}`],
    ['current streak', `${st.cur.len} ${st.cur.len === 1 ? 'day' : 'days'}`, st.cur.len ? `${fmtDay(st.cur.start)} – ${fmtDay(st.cur.end)}` : 'No active streak'],
    ['longest streak', `${st.best.len} ${st.best.len === 1 ? 'day' : 'days'}`, st.best.len ? `${fmtDay(st.best.start)} – ${fmtDay(st.best.end)}` : '–']
  ];
  blocks.forEach(([label, num, dates], k) => {
    const top = 52 + k * 94, d = 0.5 + k * 0.5;
    c.text(912, top + 14, label, { size: 14, c: 's', anim: 'rise', delay: d });
    c.text(912, top + 58, num, { size: 44, weight: 700, c: k === 0 ? 'a' : 't', anim: 'rise', delay: d + 0.1 });
    c.text(912, top + 82, dates.length > 40 ? dates.slice(0, 39) + '…' : dates, { size: 14, c: 's', anim: 'rise', delay: d + 0.2 });
  });
  if (sample) c.sampleBadge();
  return c;
}

// 7. Projects ---------------------------------------------------------------------------
export function projectsHeading({ cfg, th }) {
  const W = 1280, H = 120;
  const c = new Card({ id: 'projects-heading', title: 'Projects', w: W, h: H, theme: th, T: 12 });
  c.text(40, 66, '$ ls projects/', { size: 32, weight: 700 });
  c.text(40, 98, 'Selected work. Click a card to open the repo.', { size: 16, c: 's' });
  for (let i = 0; i < 20; i++) c.rect(W - 40 - 20 * 20 + i * 20, 52, 16, 16, { c: `l${Math.min(4, Math.floor(i / 4))}`, rx: 3, anim: 'pop', delay: 0.1 + i * 0.06 });
  return c;
}

export function projectCard(project, { data, th, idx }) {
  const W = 630, H = 250;
  const name = project.repo.split('/')[1] || project.repo;
  const live = data.projects?.[project.repo] || {};
  const desc = project.description || live.description || '';
  const lang = project.language || live.primaryLanguage?.name || '';
  const c = new Card({ id: `project-${idx + 1}`, title: `${name}: ${desc}`, w: W, h: H, theme: th, T: 12 });
  const rng = mulberry32(hashSeed(name));
  for (let i = 0; i < 16; i++) {
    const v = rng(); const l = v < 0.3 ? 0 : v < 0.55 ? 1 : v < 0.8 ? 2 : v < 0.93 ? 3 : 4;
    const x = W - 40 - 16 * 14 + i * 14;
    if (l === 0) c.rect(x, 34, 10, 10, { c: 'l0', rx: 2 });
    else c.rect(x, 34, 10, 10, { c: `l${l}`, rx: 2, anim: 'pop', delay: 0.2 + i * 0.05 });
  }
  c.text(40, 76, name.length > 18 ? name.slice(0, 17) + '…' : name, { size: 30, weight: 700, anim: 'slide', delay: 0.1 });
  wrap(desc, Math.floor(550 / (19 * 0.6)), 3).forEach((l, i) => c.text(40, 120 + i * 28, l, { size: 19, c: 's', anim: 'rise', delay: 0.5 + i * 0.15 }));
  let x = 40;
  const by = 222;
  if (lang) {
    c.rect(40, by - 13, 14, 14, { c: 'l3', rx: 3, anim: 'pop', delay: 1.1 });
    c.text(62, by, lang, { size: 17, weight: 700, anim: 'rise', delay: 1.1 });
    x = 62 + tw(lang, 17) + 28;
  }
  project.tags.slice(0, 3).forEach((tag, i) => {
    const w = tw(tag, 14) + 22;
    c.open('pop', 1.3 + i * 0.15);
    c.rect(x, by - 20, w, 28, { c: 'l0', rx: 4, stroke: `stroke="${th.border}" stroke-width="1.5"` });
    c.text(x + w / 2, by, tag, { size: 14, anchor: 'middle', c: 's' });
    c.close();
    x += w + 10;
  });
  return c;
}

// 8. Links ---------------------------------------------------------------------------------
export function linkButton(link, { th, idx }) {
  const W = 360, H = 100;
  const c = new Card({ id: `link-${idx + 1}`, title: `${link.label}: ${link.handle}`, w: W, h: H, theme: th, T: 12 });
  c.icon(link.icon, 26, 30, 40, 'flip', 0.1 + idx * 0.05);
  c.text(86, 46, link.label, { size: 22, weight: 700, anim: 'slide', delay: 0.3 });
  const maxChars = Math.floor((W - 86 - 20) / (14 * 0.6));
  c.text(86, 72, link.handle.length > maxChars ? link.handle.slice(0, maxChars - 1) + '…' : link.handle, { size: 14, c: 's', anim: 'slide', delay: 0.45 });
  for (let i = 0; i < 3; i++) c.rect(W - 28 - (2 - i) * 14, 20, 10, 10, { c: `l${i + 2}`, rx: 2, anim: 'pop', delay: 0.5 + i * 0.12 });
  return c;
}

// 9. Footer ---------------------------------------------------------------------------------
export function footer({ th }) {
  const W = 1280, H = 214;
  const c = new Card({ id: 'footer', title: 'git push origin main: Everything up-to-date', w: W, h: H, theme: th, T: 14 });
  const cmd = '$ git push origin main', size = 28, adv = size * 0.6;
  [...cmd].forEach((ch, i) => { if (ch !== ' ') c.text(40 + i * adv, 70, ch, { size, weight: 700, c: i === 0 ? 'a' : 't', anim: 'fade', delay: 0.2 + i * 0.06 }); });
  const n = 44;
  for (let i = 0; i < n; i++) c.rect(40 + i * 24, 108, 20, 20, { c: `l${1 + Math.min(3, Math.floor((i / n) * 4))}`, rx: 3, anim: 'pop', delay: 1.8 + i * 0.055 });
  c.text(40 + n * 24 + 8, 125, '100%', { size: 20, weight: 700, anim: 'fade', delay: 4.3 });
  c.rect(40, 156, 16, 16, { c: 'l3', rx: 3, anim: 'pop', delay: 4.7 });
  c.text(68, 171, 'Everything up-to-date', { size: 24, anim: 'rise', delay: 4.7 });
  return c;
}
