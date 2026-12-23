import { Card, ORANGE } from './kit.mjs';
import * as C from './content.mjs';
import { N } from './portrait.mjs';

/** Both tools stream squares into the fox: one desk, two inputs. */
export function deskCard(t, levels) {
  const c = new Card(1280, 230, t, `${C.tools.title}: ${C.tools.items.join(' and ')}.`);
  c.text(40, 46, C.tools.title, { size: 24, weight: 700 });
  [[40, -1], [960, 1]].forEach(([x, side], n) => {
    c.rect(x, 104, 280, 64, '#FFFFFF', { rx: 32, stroke: t.border });
    c.rect(side < 0 ? x + 244 : x + 24, 130, 12, 12, ORANGE, { rx: 3 });
    c.text(x + 140, 142, C.tools.items[n], { size: 18, weight: 700, anchor: 'middle' });
    const from = side < 0 ? 340 : 940, to = side < 0 ? 570 : 710;
    for (let k = 0; k < 15; k++) c.rect(from + ((to - from) * k) / 14 - 3, 133, 6, 6, t.shades[1], { rx: 1.5 });
    for (let k = 0; k < 3; k++) {
      const id = c.custom(`feed${side < 0 ? 'l' : 'r'}`, `0%{opacity:0;transform:translateX(0)}8%{opacity:1}42%{opacity:1;transform:translateX(${to - from}px)}46%,100%{opacity:0;transform:translateX(${to - from}px)}`);
      c.rect(from - 7, 129, 14, 14, ORANGE, { rx: 4, cls: id, extra: ` opacity="0" style="animation-duration:3s;animation-delay:${-k}s;animation-timing-function:ease-in-out"` });
    }
  });
  const fox = levels.map((v, i) => (v ? `M${590 + (i % N) * 2.5} ${86 + Math.floor(i / N) * 2.5}h2.2v2.2h-2.2z` : '')).join('');
  const breathe = c.custom('breathe', '0%,100%{transform:scale(1)}50%{transform:scale(1.07)}');
  c.add(`<path d="${fox}" fill="${ORANGE}" class="${breathe}" style="animation-duration:3s;animation-timing-function:ease-in-out"/>`);
  return c;
}

/** Fast cuts: closed, reworked, merged. */
export function cutsCard(t) {
  const c = new Card(1280, 440, t, 'Closed. Reworked. Merged. My first pull request, number 80, was closed. Number 99 was merged.');
  const word = (text, y, size, fill, cls, opacity) => {
    for (const ch of text) c.chars.serif.add(ch);
    c.add(`<g class="${cls}" opacity="${opacity}" style="animation-timing-function:step-end"><text class="serif" x="640" y="${y}" font-size="${size}" text-anchor="middle" fill="${fill}">${text}</text></g>`);
  };
  const during = (id, a, b) => c.custom(id, `0%{opacity:0;visibility:hidden}${a}%{opacity:1;visibility:visible}${b}%,100%{opacity:0;visibility:hidden}`);
  // 1: closed, then struck through.
  word('Closed.', 285, 220, t.sub, during('one', 4, 22), 0);
  c.rect(330, 222, 620, 16, t.text, { rx: 2, cls: c.custom('strike', '0%,12%{opacity:0;visibility:hidden;transform:scaleX(0)}13%{opacity:1;visibility:visible;transform:scaleX(0)}17%{opacity:1;transform:scaleX(1)}21%{opacity:1;visibility:visible}22%,100%{opacity:0;visibility:hidden}'), extra: ' opacity="0" style="transform-origin:left"' });
  // 2: reworked, built from four commits.
  word('Reworked.', 275, 200, t.text, during('two', 22, 40), 0);
  [0, 1, 2, 3].forEach((i) => c.rect(544 + i * 52, 330, 36, 36, ORANGE, { rx: 8, cls: during(`commit${i}`, 25 + i * 3, 40), extra: ' opacity="0" style="animation-timing-function:step-end"' }));
  // 3: merged. The whole card flips to orange and holds.
  const hold = during('flip', 40, 94);
  c.rect(1, 1, 1278, 438, ORANGE, { rx: 12, cls: hold, extra: ' style="animation-timing-function:step-end"' });
  word('Merged.', 285, 250, '#111111', during('three', 40, 94), 1);
  for (const ch of 'PR #80 closed. PR #99 merged. nevinshine/telos-runtime') c.chars[700].add(ch);
  c.add(`<g class="${during('foot', 46, 94)}" style="animation-timing-function:step-end"><text x="640" y="384" font-size="18" font-weight="700" text-anchor="middle" fill="#111111">PR #80 closed. PR #99 merged. nevinshine/telos-runtime</text></g>`);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2, r = 300 + (i % 4) * 70, size = 10 + (i % 3) * 7;
    const burst = c.custom(`burst${i}`, `0%,40%{opacity:0;transform:none}41%{opacity:1}56%,100%{opacity:0;transform:translate(${Math.round(Math.cos(a) * r)}px,${Math.round(Math.sin(a) * r * 0.6)}px) rotate(180deg)}`);
    c.rect(640 - size / 2, 220 - size / 2, size, size, i % 2 ? '#FFFFFF' : '#111111', { rx: 2, cls: burst, extra: ' opacity="0"' });
  }
  return c;
}
