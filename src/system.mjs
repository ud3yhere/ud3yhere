import { spring } from 'motion';
import { Card, ORANGE } from './kit.mjs';

/** Keyframes for a drop whose bounce is sampled from Motion's spring at build time. */
function springDrop(c, id, start, height) {
  const g = spring({ keyframes: [0, 1], stiffness: 280, damping: 13 });
  const steps = [];
  for (let ms = 0; ms <= 900; ms += 45) {
    const y = ((g.next(ms).value - 1) * height).toFixed(1);
    steps.push(`${(start + ms / 120).toFixed(2)}%{opacity:1;transform:translateY(${y}px)}`);
  }
  return c.custom(id, `0%,${(start - 0.1).toFixed(2)}%{opacity:0;transform:translateY(${-height}px)}${steps.join('')}93%{opacity:1;transform:none}97%,100%{opacity:0;transform:none}`);
}

export function systemCard(t) {
  const c = new Card(1280, 440, t, 'A simplified model of the fix. Before: each DNS record starts its own cleanup timer, the timers pile up, and a shared IP can lose its rule too early. After: one bounded worker cleans a queue, and a shared IP keeps its rule until the last authorisation ends.');
  c.text(40, 50, 'I replaced per-record cleanup timers with one worker', { size: 26, weight: 700 });
  c.text(40, 78, 'nevinshine/telos-runtime, a simplified model of my fix', { size: 14, fill: t.sub });
  c.rect(640, 108, 1, 300, t.border, { rx: 0 });
  c.text(40, 126, 'Before', { size: 18, weight: 700, fill: t.sub });
  c.text(680, 126, 'After', { size: 18, weight: 700, fill: t.shades[4] });

  // Before: every record brings its own timer, and they heap up.
  for (let i = 0; i < 60; i++) {
    const col = (i * 7) % 15, row = Math.floor(i / 15);
    const x = 40 + col * 37, y = 342 - row * 37;
    c.add(`<g class="${springDrop(c, `heap${i}`, 4 + i * 0.6, y - 120)}">`);
    c.rect(x, y, 32, 32, t.shades[1 + (i % 2)], { rx: 6 });
    c.rect(x + 14, y + 7, 4, 11, t.text, { rx: 1 });
    c.rect(x + 14, y + 15, 10, 4, t.text, { rx: 1 });
    c.add('</g>');
  }
  c.text(40, 406, 'Each record started its own timer.', { size: 15, cls: c.anim(42, 'fade') });

  // After: a fixed queue and one worker that walks it.
  const X = (i) => 680 + i * 62;
  for (let i = 0; i < 9; i++) {
    const shared = i === 5;
    c.rect(X(i), 250, 48, 48, t.empty, { rx: 8 });
    const at = 46 + i * 4;
    const keep = c.custom(`q${i}`, shared
      ? `0%,${at - 2}%{opacity:1}100%{opacity:1}`
      : `0%,${at}%{opacity:1;transform:scale(1)}${at + 2}%{opacity:1;transform:scale(1.25)}${at + 5}%,93%{opacity:0;transform:scale(0)}98%,100%{opacity:1;transform:scale(1)}`);
    c.rect(X(i), 250, 48, 48, shared ? t.shades[4] : t.shades[2], { rx: 8, cls: keep });
    if (shared) [10, 28].forEach((dx) => c.rect(X(i) + dx, 269, 10, 10, '#FFFFFF', { rx: 2 }));
  }
  const pulse = c.custom('pulse', '0%,100%{opacity:0;transform:scale(1)}50%{opacity:1;transform:scale(1.2)}');
  c.rect(X(5), 250, 48, 48, 'none', { rx: 10, stroke: ORANGE, cls: pulse, extra: ' stroke-width="3" opacity="0" style="animation-duration:2.4s;animation-timing-function:ease-in-out"' });
  const hop = [[0, 0, 0]];
  for (let i = 0; i < 9; i++) hop.push([44 + i * 4, i, -26], [46 + i * 4, i, 0]);
  hop.push([92, 8, 0], [100, 0, 0]);
  const worker = c.custom('worker', hop.map(([p, i, y]) => `${p}%{transform:translate(${i * 62}px,${y}px)}`).join(''));
  c.add(`<g class="${worker}">`);
  c.rect(680, 188, 48, 48, ORANGE, { rx: 10 });
  [12, 29].forEach((dx) => c.rect(680 + dx, 204, 7, 10, '#FFFFFF', { rx: 2 }));
  c.add('</g>');
  c.text(X(5) + 24, 326, 'shared IP', { size: 13, anchor: 'middle', fill: t.sub });
  c.text(680, 376, 'Now one worker cleans up, with limits.', { size: 15, weight: 700 });
  c.text(680, 406, 'A shared IP keeps its rule until the last authorisation ends.', { size: 15, cls: c.anim(82, 'fade') });
  return c;
}
