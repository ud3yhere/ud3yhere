import { Card, ORANGE, wrap } from './kit.mjs';
import * as C from './content.mjs';
import { N } from './portrait.mjs';

const GLYPHS = {
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
};
const rand = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

export function header(t, levels) {
  const c = new Card(1280, 420, t, `${C.name}. ${C.tagline} Portrait made of small orange squares.`);
  levels.forEach((level, i) => {
    const col = i % N, row = Math.floor(i / N), x = 40 + col * 9, y = 30 + row * 9;
    c.rect(x, y, 8, 8, t.empty, { rx: 1.5 });
    if (level) {
      const d = Math.floor(rand(i) * 16), a = (d / 16) * Math.PI * 2, start = (d % 6) * 2;
      const from = `translate(${Math.round(Math.cos(a) * 160)}px,${Math.round(Math.sin(a) * 110)}px) rotate(180deg)`;
      c.rect(x, y, 8, 8, t.shades[level], { rx: 1.5, cls: c.custom(`fly${d}`, `0%,${start}%{opacity:0;transform:${from}}${start + 16}%,91%{opacity:1;transform:none}97%,100%{opacity:0;transform:${from}}`) });
    }
    // Blink: the fox logo's eye cut-outs close twice per loop.
    const ux = 220 + (col + 0.5) * 16, uy = 220 + (row + 0.5) * 16;
    if (!level && [470, 610].some((ex) => Math.hypot(ux - ex, uy - 593) < 37))
      c.rect(x, y, 8, 8, ORANGE, { rx: 1.5, cls: c.custom('blink', '0%,44%,48%,70%,74%,100%{opacity:0}45%,47%,71%,73%{opacity:1}'), extra: ' opacity="0"' });
  });
  const cell = 28, size = 24, x0 = 520, y0 = 80;
  const cols = [...C.name].flatMap((ch, n) => [...(n ? [null] : []), ...[0, 1, 2, 3, 4].map((k) => GLYPHS[ch].map((r) => r[k] === '1'))]);
  cols.forEach((column, col) => {
    for (let row = 0; row < 7; row++) {
      const x = x0 + col * cell, y = y0 + row * cell;
      const lightAt = 10 + col;
      c.rect(x, y, size, size, t.empty, { rx: 4 });
      c.rect(x, y, size, size, t.shades[1 + Math.floor(rand(col * 7 + row) * 3)], { rx: 4, cls: `noise ${c.anim(column?.[row] ? lightAt : 8 + rand(col + row * 31) * 8, 'noise')}` });
      if (column?.[row]) {
        c.rect(x, y, size, size, ORANGE, { rx: 4, cls: c.custom(`drop${col}`, `0%,${lightAt}%{opacity:0;transform:translateY(-70px)}${lightAt + 5}%{opacity:1;transform:translateY(5px)}${lightAt + 8}%,91%{opacity:1;transform:none}97%,100%{opacity:0;transform:translateY(40px)}`) });
        c.rect(x, y, size, size, t.shades[4], { rx: 4, cls: c.anim(38 + col * 0.8, 'flash'), extra: ' opacity="0"' });
      }
    }
  });
  c.text(x0, 340, C.tagline, { size: 20, fill: t.sub, cls: c.anim(36, 'fade') });
  return c;
}

export function processCard(t) {
  const P = C.process_;
  const c = new Card(1280, 370, t, `${P.title} ${P.steps.join(', then ')}. If verification fails, return to Investigate. After Deliver, learn and return to Problem.`);
  c.text(40, 58, P.title, { size: 30, weight: 700 });
  c.add('<g transform="translate(0 -90)">');
  const w = 170, gap = 36, y = 200, h = 96, X = (i) => 40 + i * (w + gap);
  P.steps.forEach((s, i) => {
    const x = X(i), at = 4 + i * 5;
    c.rect(x, y, w, h, 'none', { rx: 8, stroke: t.border });
    c.text(x + 16, y + 28, `0${i + 1}`, { size: 13, fill: ORANGE, weight: 700, cls: c.anim(at, 'fade') });
    c.text(x + 16, y + 54, s, { size: 17, weight: 700, cls: c.anim(at, 'fade') });
    for (let k = 0; k < 6; k++) {
      c.rect(x + 16 + k * 14, y + 70, 10, 10, t.empty);
      if (k <= i) c.rect(x + 16 + k * 14, y + 70, 10, 10, ORANGE, { cls: c.anim(at + k * 0.5) });
    }
    if (i < 5) [[6, 0], [14, 0], [22, -7], [22, 7], [27, 0]].forEach(([dx, dy], k) =>
      c.rect(x + w + dx - 2.5, y + h / 2 + dy - 2.5, 6, 6, ORANGE, { rx: 1, cls: c.anim(at + 2.5 + k * 0.5) }));
  });
  const mid = (i) => X(i) + w / 2, base = y + h;
  const loop = (from, to, depth, label, stroke, dash, at) => {
    const cls = c.anim(at, 'fade');
    c.add(`<g class="${cls}"><path d="M${mid(from)} ${base}V${depth}H${mid(to)}V${base + 10}" fill="none" stroke="${stroke}" stroke-width="2"${dash}/><path d="M${mid(to) - 6} ${base + 11}L${mid(to)} ${base + 1}L${mid(to) + 6} ${base + 11}Z" fill="${stroke}"/></g>`);
    const lx = (mid(from) + mid(to)) / 2;
    c.rect(lx - 34, depth - 12, 68, 24, t.bg, { cls });
    c.text(lx, depth + 5, label, { size: 14, fill: stroke, anchor: 'middle', cls });
  };
  loop(4, 1, 350, 'fails', ORANGE, ' stroke-dasharray="7 6"', 36);
  loop(5, 0, 420, 'learn', t.sub, '', 42);
  // Runner: reaches Verify, fails, retries from Investigate, delivers, learns.
  const top = y - 14, P0 = [mid(0), top];
  const path = [[0, P0], [6, P0], [12, [mid(1), top]], [18, [mid(2), top]], [24, [mid(3), top]], [30, [mid(4), top]], [34, [mid(4), top]],
    [35, [mid(4), base]], [39, [mid(4), 350]], [47, [mid(1), 350]], [51, [mid(1), base]], [52, [mid(1), top]],
    [58, [mid(2), top]], [64, [mid(3), top]], [70, [mid(4), top]], [76, [mid(5), top]], [79, [mid(5), top]],
    [80, [mid(5), base]], [83, [mid(5), 420]], [92, [mid(0), 420]], [96, [mid(0), base]], [100, P0]];
  const run = c.custom('run', path.map(([p, [px, py]]) => `${p}%{opacity:1;transform:translate(${px - P0[0]}px,${py - P0[1]}px)}`).join(''));
  c.rect(P0[0] - 9, P0[1] - 9, 18, 18, t.shades[4], { rx: 3, cls: run, extra: ' opacity="0" style="animation-timing-function:ease-in-out"' });
  c.add('</g>');
  return c;
}

export function openSourceCard(t) {
  const O = C.openSource;
  const c = new Card(1280, 290, t, `${O.title}. ${O.milestones.map((m) => `${m.title}: ${m.detail}`).join('. ')}.`);
  c.text(40, 56, O.title, { size: 28, weight: 700 });
  O.milestones.forEach((m, n) => {
    const x = 40 + n * 408, y = 90, at = 6 + n * 9;
    c.rect(x, y, 384, 176, 'none', { rx: 8, stroke: t.border });
    c.text(x + 20, y + 34, m.title, { size: 19, weight: 700, cls: c.anim(at, 'fade') });
    wrap(m.detail, 36).forEach((l, i) => c.text(x + 20, y + 64 + i * 22, l, { size: 15, fill: t.sub, cls: c.anim(at + 1, 'fade') }));
    const many = m.squares > 20, per = many ? 29 : 14, step = many ? 12 : 24, size = many ? 9 : 18;
    for (let k = 0; k < m.squares; k++) {
      const sx = x + 20 + (k % per) * step, sy = y + (many ? 122 : 130) + Math.floor(k / per) * step;
      const fill = m.mark ? (k + 1 === m.mark ? ORANGE : t.shades[1]) : ORANGE;
      c.rect(sx, sy, size, size, fill, { cls: c.anim(at + 3 + (k / m.squares) * 8) });
    }
  });
  return c;
}

export function storyCard(t, s) {
  const refs = `Issue #${s.issue} to PR #${s.pr}${s.follows ? `, ${s.follows}` : ''}`;
  const c = new Card(1280, 230, t, `${s.repo}, ${refs}. ${s.hook} ${s.title}. My role: ${s.role}. ${s.steps.map((x, i) => `${C.stepNames[i]}: ${x}`).join(' ')}`);
  c.text(40, 46, s.hook, { size: 26, weight: 700 });
  c.text(40, 74, `${s.repo}, my role: ${s.role}`, { size: 14, fill: t.sub });
  s.steps.forEach((body, i) => {
    const x = 40 + i * 244, at = 4 + i * 8;
    if (i < 4) for (let k = 1; k <= 14; k++) c.rect(x + 14 + k * 15.5, 117, 6, 6, ORANGE, { rx: 1, cls: c.anim(at + k * 0.5) });
    c.rect(x, 111, 18, 18, ORANGE, { rx: 3, cls: c.anim(at) });
    c.rect(x - 4, 107, 26, 26, 'none', { rx: 5, stroke: t.shades[4], cls: c.custom(`ping${i}`, `0%,${30 + i * 11}%{opacity:0;transform:scale(.4)}${33 + i * 11}%{opacity:1;transform:scale(1)}${41 + i * 11}%,100%{opacity:0;transform:scale(1.7)}`), extra: ' opacity="0" stroke-width="2"' });
    c.text(x, 166, C.stepNames[i], { size: 17, weight: 700, cls: c.anim(at + 1, 'fade') });
    c.text(x, 194, body, { size: 14, fill: t.sub, cls: c.anim(at + 2, 'fade') });
  });
  return c;
}

export function auraCard(t, levels) {
  const c = new Card(1280, 420, t, 'The pixel fox powers up: sunglasses drop on, flames of squares rise around it and a wave of squares spreads across the card.');
  const px = 7, fx = 640 - 20 * px, fy = 70;
  // Ripple: the whole grid charges outward from the fox when the glasses land.
  for (let col = 0; col < 54; col++) for (let row = 0; row < 17; row++) {
    const x = 46 + col * 22, y = 24 + row * 22, d = Math.hypot(x + 9 - 640, (y + 9 - 210) * 1.6);
    const at = Math.round(30 + d / 45);
    c.rect(x, y, 18, 18, t.empty, { rx: 3 });
    c.rect(x, y, 18, 18, t.shades[d < 250 ? 2 : 1], { rx: 3, cls: c.custom(`ripple${at}`, `0%,${at}%{opacity:0}${at + 3}%{opacity:1}${at + 16}%,100%{opacity:0}`), extra: ' opacity="0"' });
  }
  // Flames: many short independent loops behind the fox.
  c.custom('rise', '0%{opacity:0;transform:translateY(40px) scale(1)}15%{opacity:1}65%{opacity:.9}100%{opacity:0;transform:translateY(-190px) scale(.3)}');
  for (let i = 0; i < 340; i++) {
    const u = rand(i) * 2 - 1, x = 640 + u * 270, y = 290 - rand(i + 500) * 230 * (1 - Math.abs(u)), size = 8 + Math.floor(rand(i + 900) * 3) * 7;
    const dur = (1 + rand(i + 77) * 1.2).toFixed(2);
    c.rect(x.toFixed(1), y.toFixed(1), size, size, t.shades[1 + (i % 3)], { rx: 2, cls: 'a rise', extra: ` style="animation-duration:${dur}s;animation-delay:-${(rand(i + 33) * 2).toFixed(2)}s"` });
  }
  // Shockwaves when the glasses land.
  for (let k = 0; k < 3; k++) {
    const at = 30 + k * 3;
    c.rect(500, 70, 280, 280, 'none', { rx: 24, stroke: ORANGE, cls: c.custom(`wave${k}`, `0%,${at}%{opacity:0;transform:scale(.3)}${at + 1}%{opacity:1}${at + 12}%,100%{opacity:0;transform:scale(2.8)}`), extra: ' stroke-width="4" opacity="0"' });
  }
  const shake = c.custom('shake', '0%,29%,36%,100%{transform:none}30%{transform:translate(-9px,4px)}31%{transform:translate(8px,-3px)}32%{transform:translate(-6px,-2px)}33%{transform:translate(4px,3px)}34%{transform:translate(-2px,0)}');
  c.add(`<g class="${shake}">`);
  levels.forEach((v, i) => { if (v) c.rect(fx + (i % N) * px, fy + Math.floor(i / N) * px, px - 1, px - 1, t.shades[4], { rx: 1 }); });
  // Sunglasses, built on the same grid, over the eye cut-outs (rows 22-24).
  const shades = c.custom('glasses', '0%,16%{opacity:0;transform:translateY(-200px)}17%{opacity:1}30%,91%{opacity:1;transform:none}97%,100%{opacity:0;transform:none}');
  c.add(`<g class="${shades}">`);
  [[9, 21, 22, 1], [11, 22, 8, 3], [21, 22, 8, 3], [12, 25, 6, 1], [22, 25, 6, 1]].forEach(([x, y, w, h]) =>
    c.rect(fx + x * px, fy + y * px, w * px, h * px, '#111111', { rx: 1 }));
  [[12, 22], [22, 22]].forEach(([x, y]) => c.rect(fx + x * px, fy + y * px, px * 2, px, '#FFFFFF', { rx: 0 }));
  c.add('</g></g>');
  return c;
}

export function messyCard(t) {
  const c = new Card(1280, 340, t, 'My first PR was closed. The second one merged. Issue 64 opened on 26 May 2026. PR 80, one commit, left the old timer path active and was closed. PR 99, four commits, merged on 27 May with 5 tests passing.');
  c.text(40, 54, 'My first PR was closed. The second one merged.', { size: 26, weight: 700 });
  c.text(40, 82, 'nevinshine/telos-runtime, May 2026', { size: 14, fill: t.sub });
  // Draws a line of small squares between points, one after another.
  const trail = (pts, from, to, fill) => {
    const cells = [];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.round(Math.hypot(bx - ax, by - ay) / 16);
      for (let k = 0; k < n; k++) cells.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
    }
    cells.forEach(([x, y], k) => c.rect((x - 5).toFixed(1), (y - 5).toFixed(1), 10, 10, fill, { cls: c.anim(from + ((to - from) * k) / cells.length) }));
  };
  const node = (x, y, fill, at) => c.rect(x - 11, y - 11, 22, 22, fill, { rx: 4, cls: c.anim(at) });
  const label = (x, y, a, b, at) => {
    c.text(x, y, a, { size: 15, weight: 700, anchor: 'middle', cls: c.anim(at, 'fade') });
    c.text(x, y + 20, b, { size: 13, fill: t.sub, anchor: 'middle', cls: c.anim(at, 'fade') });
  };
  trail([[140, 200], [1140, 200]], 4, 20, t.shades[1]);
  node(140, 200, ORANGE, 4); label(96, 156, 'Issue #64', '26 May', 5);
  trail([[152, 200], [260, 130], [520, 130]], 12, 24, t.sub);
  [[-1, -1], [0, 0], [1, 1], [-1, 1], [1, -1]].forEach(([dx, dy]) => c.rect(540 + dx * 9 - 4, 130 + dy * 9 - 4, 8, 8, t.text, { rx: 1, cls: c.anim(26) }));
  label(700, 126, 'PR #80: closed', 'Old timer path still active', 28);
  trail([[152, 200], [260, 280], [500, 280]], 34, 42, ORANGE);
  trail([[500, 280], [1000, 280], [1128, 208]], 42, 60, ORANGE);
  [520, 640, 760, 880].forEach((x, i) => node(x, 280, t.shades[4], 44 + i * 4));
  label(700, 310, 'PR #99: 4 smaller commits', '', 50);
  node(1140, 200, ORANGE, 62); label(1140, 150, 'Merged 27 May', '5 tests pass', 64);
  return c;
}

export function skillsHeading(t) {
  const c = new Card(1280, 100, t, `${C.skills.title}. ${C.skills.subtitle}`);
  c.text(40, 46, C.skills.title, { size: 28, weight: 700 });
  c.text(40, 76, C.skills.subtitle, { size: 15, fill: t.sub });
  [1].forEach((side) => {
    for (let col = 0; col < 20; col++) for (let row = 0; row < 3; row++) {
      const x = 635 + side * (220 + col * 14), y = 30 + row * 14, level = Math.max(1, 3 - Math.floor(col / 7));
      c.rect(x, y, 10, 10, t.shades[level], { cls: c.anim(3 + col + row) });
    }
  });
  return c;
}

export function radarPoints(data) {
  const n = data.length;
  return data.map(([skill, score], i) => {
    const a = (((i * 360) / n - 90) * Math.PI) / 180;
    const at = (d) => [315 + d * Math.cos(a), 304 + d * Math.sin(a)];
    return { skill, score, cos: Math.cos(a), sin: Math.sin(a), at, point: at((score / 8) * 142) };
  });
}

export function radar(t, r) {
  if (r.data.length !== r.count) throw new Error(`${r.id}: expected ${r.count} skills, got ${r.data.length}`);
  const c = new Card(630, 540, t, `${r.title}. Scores out of 8: ${r.data.map(([s, v]) => `${s} ${v.toFixed(1)}`).join(', ')}.`);
  const pts = radarPoints(r.data), f = (p) => p.map((v) => v.toFixed(2)).join(',');
  // Grid colour is #2A2A2A in dark mode; the light border grey is used in light mode.
  const grid = t.mode === 'dark' ? '#2A2A2A' : t.border;
  c.text(315, 50, r.title, { size: 25, fill: t.mode === 'dark' ? '#A3A3A3' : t.sub, anchor: 'middle' });
  for (let ring = 1; ring <= 5; ring++)
    c.add(`<polygon points="${pts.map((p) => f(p.at((ring / 8) * 142))).join(' ')}" fill="none" stroke="${grid}" stroke-width="1" stroke-dasharray="4 4"/>`);
  for (const p of pts) {
    const [x, y] = p.at(142);
    c.add(`<line x1="315" y1="304" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}" stroke="${grid}" stroke-width="1"/>`);
  }
  c.add(`<polygon class="${c.anim(5, 'grow')}" points="${pts.map((p) => f(p.point)).join(' ')}" fill="${ORANGE}" fill-opacity="0.18" stroke="${ORANGE}" stroke-width="3" stroke-linejoin="round" style="transform-box:view-box;transform-origin:315px 304px"/>`);
  c.add('<circle cx="315" cy="304" r="1" fill="#5A5A5A"/>');
  pts.forEach((p, i) => {
    c.rect((p.point[0] - 3.5).toFixed(2), (p.point[1] - 3.5).toFixed(2), 7, 7, ORANGE, { rx: 1, cls: c.anim(22 + i) });
    const [x, y] = p.at(158), strong = p.score >= 4;
    const anchor = Math.abs(p.cos) < 0.1 ? 'middle' : p.cos > 0 ? 'start' : 'end';
    c.text(x.toFixed(2), (y + 5).toFixed(2), p.skill, { size: 14.5, anchor, weight: strong ? 700 : 400, fill: strong ? t.text : t.sub, cls: c.anim(12 + i, 'fade') });
  });
  return c;
}

export function toolsCard(t) {
  const c = new Card(1280, 340, t, `${C.tools.title}: ${C.tools.items.join(' and ')}. Two square characters drop in, bounce and change expressions.`);
  c.text(640, 46, C.tools.title, { size: 24, weight: 700, anchor: 'middle' });
  // Gravity: fall, squash on impact, two smaller bounces, then hop for joy.
  const drop = c.custom('body', [
    [0, -300, 1, 1], [6, -300, 1, 1], [14, 0, .9, 1.12], [16, 0, 1.22, .76], [21, -54, .94, 1.07], [26, 0, 1.12, .88], [29, -18, .98, 1.02], [32, 0, 1, 1],
    [55, 0, 1, 1], [57, 0, 1.15, .82], [61, -40, .9, 1.12], [65, 0, 1.18, .8], [68, 0, 1, 1], [92, 0, 1, 1], [97, 320, .9, 1.1], [100, -300, 1, 1],
  ].map(([p, y, sx, sy]) => `${p}%{transform:translateY(${y}px) scale(${sx},${sy});animation-timing-function:${y < 0 ? 'ease-in' : 'ease-out'}}`).join(''));
  // Faces cut from one expression to the next, with no fade.
  const FACES = {
    calm: ['.........', '.##...##.', '.##...##.', '.........', '.........', '..#####..', '.........'],
    wow: ['.##...##.', '#..#.#..#', '.##...##.', '.........', '...###...', '...#.#...', '...###...'],
    joy: ['.........', '..#...#..', '.#.#.#.#.', '.........', '.#######.', '..#...#..', '...###...'],
    wink: ['.........', '.##......', '.##..###.', '.........', '.......#.', '..#####..', '.........'],
  };
  const cuts = { calm: [[0, 16], [34, 44], [86, 100]], wow: [[16, 34]], joy: [[44, 72]], wink: [[72, 86]] };
  const face = (name) => {
    const on = cuts[name];
    const frames = [[0, on.some(([a]) => a === 0) ? 1 : 0], ...on.flatMap(([a, b]) => [[a, 1], [b, b === 100 ? 1 : 0]])];
    return c.custom(`face_${name}`, frames.map(([p, v]) => `${p}%{opacity:${v};animation-timing-function:step-end}`).join('') + `100%{opacity:${frames.at(-1)[1]}}`);
  };
  [360, 920].forEach((cx, side) => {
    const mirror = side === 1;
    c.rect(cx - 80, 244, 160, 8, t.shades[1], { rx: 4, cls: c.anim(14, 'fade') });
    c.add(`<g class="${drop}" style="transform-box:view-box;transform-origin:${cx}px 240px">`);
    c.rect(cx - 72, 96, 144, 144, mirror ? t.shades[4] : ORANGE, { rx: 22 });
    for (const [name, rows] of Object.entries(FACES)) {
      c.add(`<g class="${face(name)}" opacity="${name === 'joy' ? 1 : 0}">`);
      rows.forEach((row, y) => [...row].forEach((bit, x) => {
        if (bit === '#') c.rect(cx - 54 + (mirror ? 8 - x : x) * 12, 126 + y * 12, 11, 11, '#FFFFFF', { rx: 2 });
      }));
      c.add('</g>');
    }
    c.add('</g>');
    c.text(cx, 298, C.tools.items[side], { size: 20, weight: 700, anchor: 'middle', cls: c.anim(30, 'fade') });
  });
  // Squares thrown from both sides meet in the middle and burst.
  [-1, 1].forEach((dir) => {
    for (let k = 0; k < 4; k++) {
      const at = 36 + k * 4, x = 640 + dir * 190;
      const throwIt = c.custom(`throw${dir < 0 ? 'l' : 'r'}${k}`, `0%,${at}%{opacity:0;transform:none}${at + 1}%{opacity:1}${at + 6}%{opacity:1;transform:translate(${-dir * 95}px,-60px) rotate(180deg)}${at + 12}%{opacity:1;transform:translate(${-dir * 190}px,0) rotate(360deg)}${at + 14}%,100%{opacity:0;transform:translate(${-dir * 190}px,0)}`);
      c.rect(x - 8, 164, 16, 16, t.shades[2 + (k % 3)], { rx: 3, cls: throwIt, extra: ' opacity="0" style="animation-timing-function:linear"' });
    }
  });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, at = 62;
    const pop = c.custom(`pop${k}`, `0%,${at}%{opacity:0;transform:none}${at + 1}%{opacity:1}${at + 9}%,100%{opacity:0;transform:translate(${Math.round(Math.cos(a) * 75)}px,${Math.round(Math.sin(a) * 75)}px)}`);
    c.rect(633, 165, 14, 14, ORANGE, { rx: 3, cls: pop, extra: ' opacity="0"' });
  }
  return c;
}

/** Small link button with a square-pixel icon: an issue (ring and dot) or a pull request (branches). */
export function linkButton(t, kind, number) {
  const label = `${kind === 'issue' ? 'Issue' : 'PR'} #${number}`;
  const c = new Card(150, 44, t, label);
  const icon = kind === 'issue'
    ? ['.###.', '#...#', '#.#.#', '#...#', '.###.']
    : ['##.##', '.#..#', '.#..#', '.#..#', '##.##'];
  icon.forEach((row, y) => [...row].forEach((bit, x) => {
    if (bit === '#') c.rect(16 + x * 4, 12 + y * 4, 3.5, 3.5, ORANGE, { rx: 0.5 });
  }));
  c.text(46, 28, label, { size: 15, weight: 700 });
  return c;
}
