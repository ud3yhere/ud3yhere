// Loads fetched GitHub data, or builds clearly-labelled sample data when none exists.
import { readFile } from 'node:fs/promises';
import { mulberry32 } from './core.mjs';

export async function loadData(file) {
  try {
    const d = JSON.parse(await readFile(file, 'utf8'));
    if (d?.calendar?.length && d?.totals) return { data: d, sample: false };
  } catch { /* fall through to sample */ }
  return { data: sampleData(), sample: true };
}

const iso = d => d.toISOString().slice(0, 10);

function sampleData() {
  const rng = mulberry32(2026);
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const calendar = [];
  for (let i = 3 * 365; i >= 0; i--) {
    const d = new Date(end); d.setUTCDate(d.getUTCDate() - i);
    const wk = d.getUTCDay() % 6 !== 0;
    const burst = Math.sin(i / 23) > 0.15;
    const p = (wk ? 0.55 : 0.3) * (burst ? 1.3 : 0.7);
    calendar.push({ date: iso(d), count: rng() < p ? 1 + Math.floor(rng() ** 2 * 14) : 0 });
  }
  return {
    login: 'sample',
    totals: { commits: 1284, prs: 96, issues: 41, stars: 58, repos: 27, followers: 120 },
    languages: [
      { name: 'JavaScript', size: 480 }, { name: 'TypeScript', size: 240 }, { name: 'Python', size: 150 },
      { name: 'HTML', size: 90 }, { name: 'CSS', size: 40 }
    ],
    calendar,
    projects: {}
  };
}

export const parseDay = s => new Date(s + 'T00:00:00Z');
export const fmtDay = s => parseDay(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const fmtShort = s => parseDay(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

// Streaks over the full calendar. The current streak may still be alive if today has no contributions yet.
export function streaks(cal) {
  let best = { len: 0, start: null, end: null };
  let run = 0, start = null;
  cal.forEach((d, i) => {
    if (d.count > 0) {
      if (!run) start = i;
      run++;
      if (run > best.len) best = { len: run, start: cal[start].date, end: d.date };
    } else run = 0;
  });
  let i = cal.length - 1;
  if (i >= 0 && cal[i].count === 0) i--;
  let cur = { len: 0, start: null, end: null };
  if (i >= 0 && cal[i].count > 0) {
    const endD = cal[i].date;
    let j = i;
    while (j >= 0 && cal[j].count > 0) j--;
    cur = { len: i - j, start: cal[j + 1].date, end: endD };
  }
  return { best, cur, total: cal.reduce((s, d) => s + d.count, 0) };
}

// The 53-week window shown in the graph: columns of 7 days (Sun..Sat), ending with the last known day.
export function windowWeeks(cal) {
  const last = parseDay(cal[cal.length - 1].date);
  const start = new Date(last);
  start.setUTCDate(start.getUTCDate() - last.getUTCDay() - 52 * 7);
  const map = new Map(cal.map(d => [d.date, d.count]));
  const weeks = [];
  for (let w = 0; w < 53; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setUTCDate(start.getUTCDate() + w * 7 + d);
      if (day > last) break;
      const key = iso(day);
      col.push({ date: key, count: map.get(key) ?? 0 });
    }
    weeks.push(col);
  }
  return weeks;
}

export function levelFn(weeks) {
  const nz = weeks.flat().map(d => d.count).filter(c => c > 0).sort((a, b) => a - b);
  const q = p => nz[Math.min(nz.length - 1, Math.floor(nz.length * p))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  return c => (c <= 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);
}

// Largest-remainder split of 100 squares across the top languages (+ "Other")
export function languageSquares(langs, top = 4) {
  const total = langs.reduce((s, l) => s + l.size, 0) || 1;
  const head = langs.slice(0, top).map(l => ({ name: l.name, share: l.size / total }));
  const rest = 1 - head.reduce((s, l) => s + l.share, 0);
  if (rest > 0.0005) head.push({ name: 'Other', share: rest });
  const base = head.map(l => Math.floor(l.share * 100));
  let left = 100 - base.reduce((a, b) => a + b, 0);
  head.map((l, i) => ({ i, f: l.share * 100 - base[i] })).sort((a, b) => b.f - a.f).forEach(({ i }) => { if (left-- > 0) base[i]++; });
  return head.map((l, i) => ({ ...l, squares: base[i], pct: Math.round(l.share * 1000) / 10 }));
}
