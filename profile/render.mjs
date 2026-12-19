import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";
import subsetFont from "subset-font";

const ROOT = process.cwd();
const PROFILE_DIR = join(ROOT, "profile");
const CARDS_DIR = join(PROFILE_DIR, "cards");
const CONFIG_PATH = join(PROFILE_DIR, "config.json");

mkdirSync(CARDS_DIR, { recursive: true });

const config = JSON.parse(readFileSync(CONFIG_PATH, "utf8"));
const T = config.theme;

function loadJetBrainsFontBuffer(weight) {
  const base = join(ROOT, "node_modules", "@fontsource", "jetbrains-mono", "files");
  const candidates = [
    `jetbrains-mono-latin-${weight}-normal.woff2`,
    `jetbrains-mono-latin-${weight}-normal.woff`,
    `jetbrains-mono-all-${weight}-normal.woff`,
  ];
  for (const name of candidates) {
    const p = join(base, name);
    if (existsSync(p)) return readFileSync(p);
  }
  throw new Error(
    `JetBrains Mono (${weight}) not found in ${base}. Run "npm install" first.`
  );
}

const FONT_REG_BUF = loadJetBrainsFontBuffer(400);
const FONT_BOLD_BUF = loadJetBrainsFontBuffer(700);

async function buildFontFaceCss(textUsed, weights = [400, 700]) {
  const uniqueChars = [...new Set(textUsed.replace(/\s+/g, " "))].join("");
  if (!uniqueChars) return "";
  const rules = [];
  for (const w of weights) {
    const src = w === 700 ? FONT_BOLD_BUF : FONT_REG_BUF;
    const subsetBuf = await subsetFont(src, uniqueChars, { targetFormat: "woff2" });
    const b64 = subsetBuf.toString("base64");
    rules.push(
      `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:${w};src:url(data:font/woff2;base64,${b64}) format('woff2');}`
    );
  }
  return rules.join("\n");
}

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapText(text, maxChars) {
  const words = String(text).trim().split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length > maxChars && line) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function extractTrailingNumber(url) {
  const m = String(url || "").match(/\/(\d+)\/?$/);
  return m ? m[1] : null;
}

function squareUnderlineSvg(x, y, count = 10, classPrefix = "sq") {
  const palette = [T.accent, T.shades[4], T.accent, T.accent, T.shades[2], T.accent, T.shades[4], T.accent, T.shades[2], T.shades[1]];
  let out = "";
  for (let i = 0; i < count; i++) {
    out += `<rect class="${classPrefix} ${classPrefix}-${i}" x="${x + i * 12}" y="${y}" width="8" height="8" rx="2" fill="${palette[i % palette.length]}"/>`;
  }
  return out;
}

function squareUnderlineCss(count = 10, classPrefix = "sq", startPct = 2, stepPct = 0.7) {
  let css = "";
  for (let i = 0; i < count; i++) {
    const s = (startPct + i * stepPct).toFixed(2);
    const e = (startPct + i * stepPct + 2.2).toFixed(2);
    const clearS = (86 + i * 0.5).toFixed(2);
    const clearE = (89 + i * 0.5).toFixed(2);
    css += `@keyframes ${classPrefix}k${i}{0%,${s}%{opacity:0;transform:scale(0.4)}${e}%,${clearS}%{opacity:1;transform:scale(1)}${clearE}%,100%{opacity:0;transform:scale(0.4)}}`;
    css += `.${classPrefix}-${i}{transform-box:fill-box;transform-origin:center;animation:${classPrefix}k${i} 12s ease-out infinite;}`;
  }
  return css;
}

async function sampleAvatarGrid(avatarPath, gridSize) {
  const { data, info } = await sharp(avatarPath)
    .rotate()
    .resize(400, 400, { fit: "cover", position: sharp.strategy.attention })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const cellW = width / gridSize;
  const cellH = height / gridSize;

  const cornerSamples = [];
  const samplePatch = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const idx = (y * width + x) * channels;
        cornerSamples.push([data[idx], data[idx + 1], data[idx + 2]]);
      }
    }
  };
  samplePatch(0, 0, 32, 32);
  samplePatch(width - 32, 0, width, 32);
  samplePatch(0, height - 32, 32, height);
  samplePatch(width - 32, height - 32, width, height);

  const bgRgb = cornerSamples
    .reduce((acc, c) => [acc[0] + c[0], acc[1] + c[1], acc[2] + c[2]], [0, 0, 0])
    .map((v) => v / cornerSamples.length);

  const cells = Array.from({ length: gridSize }, () => new Array(gridSize));
  const fgLum = [];

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      let rSum = 0, gSum = 0, bSum = 0, n = 0;
      const yStart = Math.floor(r * cellH);
      const yEnd = Math.floor((r + 1) * cellH);
      const xStart = Math.floor(c * cellW);
      const xEnd = Math.floor((c + 1) * cellW);
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = (y * width + x) * channels;
          rSum += data[idx];
          gSum += data[idx + 1];
          bSum += data[idx + 2];
          n++;
        }
      }
      const mr = rSum / n, mg = gSum / n, mb = bSum / n;
      const lum = 0.299 * mr + 0.587 * mg + 0.114 * mb;
      const dist = Math.hypot(mr - bgRgb[0], mg - bgRgb[1], mb - bgRgb[2]);
      const rad = Math.hypot((c - (gridSize - 1) / 2) / (gridSize / 2), (r - (gridSize - 1) / 2) / (gridSize / 2));
      const isBg = dist < 34 && rad > 0.62;
      cells[r][c] = { lum, isBg };
      if (!isBg) fgLum.push(lum);
    }
  }

  fgLum.sort((a, b) => a - b);
  const p = (q) => fgLum[Math.min(fgLum.length - 1, Math.floor(fgLum.length * q))] ?? 128;
  const t1 = p(0.18), t2 = p(0.45), t3 = p(0.75);

  const grid = Array.from({ length: gridSize }, () => new Array(gridSize));
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const { lum, isBg } = cells[r][c];
      if (isBg) grid[r][c] = T.shades[0];
      else if (lum < t1) grid[r][c] = T.shades[1];
      else if (lum < t2) grid[r][c] = T.shades[2];
      else if (lum < t3) grid[r][c] = T.shades[3];
      else grid[r][c] = T.shades[4];
    }
  }
  return grid;
}

async function sampleFallbackGrid(fallbackPath, gridSize) {
  const { data, info } = await sharp(fallbackPath, { density: 300 })
    .resize(400, 400, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height, channels } = info;
  const cellW = width / gridSize;
  const cellH = height / gridSize;

  const cov = Array.from({ length: gridSize }, () => new Array(gridSize).fill(0));
  let minR = gridSize, maxR = 0;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      let sum = 0, n = 0;
      const yStart = Math.floor(r * cellH);
      const yEnd = Math.floor((r + 1) * cellH);
      const xStart = Math.floor(c * cellW);
      const xEnd = Math.floor((c + 1) * cellW);
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const alpha = data[(y * width + x) * channels + 3];
          sum += alpha > 90 ? 1 : 0;
          n++;
        }
      }
      cov[r][c] = sum / n;
      if (cov[r][c] >= 0.25) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
      }
    }
  }

  const grid = Array.from({ length: gridSize }, () => new Array(gridSize));
  const spanR = Math.max(1, maxR - minR);

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const v = cov[r][c];
      if (v < 0.25) {
        grid[r][c] = T.shades[0];
        continue;
      }
      let isEdge = v < 0.85;
      if (!isEdge) {
        const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dr, dc] of dirs) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= gridSize || nc < 0 || nc >= gridSize || cov[nr][nc] < 0.25) {
            isEdge = true;
            break;
          }
        }
      }
      if (isEdge) {
        grid[r][c] = T.shades[2];
      } else {
        const topLight = 1 - (r - minR) / spanR;
        const centerLight = 1 - Math.abs(c - (gridSize - 1) / 2) / (gridSize / 2);
        const light = topLight * 0.72 + centerLight * 0.28;
        grid[r][c] = light > 0.72 ? T.shades[4] : T.shades[3];
      }
    }
  }
  return grid;
}

async function buildPortraitCard() {
  const { width, height, gridSize, avatarPath, fallbackPath } = config.portrait;
  const absAvatar = resolve(ROOT, avatarPath);
  const absFallback = resolve(ROOT, fallbackPath);

  let grid;
  let portraitSource = "fallback mark";

  if (existsSync(absAvatar)) {
    try {
      grid = await sampleAvatarGrid(absAvatar, gridSize);
      portraitSource = "photo";
    } catch (err) {
      console.warn(`Could not read ${avatarPath} (${err.message}); falling back.`);
      grid = await sampleFallbackGrid(absFallback, gridSize);
      portraitSource = "fallback mark";
    }
  } else {
    grid = await sampleFallbackGrid(absFallback, gridSize);
    portraitSource = "fallback mark";
  }

  console.log(`PORTRAIT: ${portraitSource}`);

  const pitch = 9;
  const sqSize = 7.2;
  const gridPx = gridSize * pitch;
  const x0 = Math.round((width - gridPx) / 2);
  const y0 = Math.round((height - gridPx) / 2);
  const center = (gridSize - 1) / 2;
  const maxDist = Math.hypot(center, center);
  const buckets = 16;

  let kfCss = "";
  for (let b = 0; b < buckets; b++) {
    const start = (b * 1.15).toFixed(2);
    const end = (b * 1.15 + 3.2).toFixed(2);
    const clearStart = (85 + (buckets - 1 - b) * 0.55).toFixed(2);
    const clearEnd = (88 + (buckets - 1 - b) * 0.55).toFixed(2);
    kfCss += `@keyframes pr${b}{0%,${start}%{opacity:0}${end}%,${clearStart}%{opacity:1}${clearEnd}%,100%{opacity:0}}`;
    kfCss += `.b${b}{animation:pr${b} 12s ease-out infinite;}`;
  }

  const rects = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const dist = Math.hypot(c - center, r - center);
      const bucket = Math.min(buckets - 1, Math.floor((dist / maxDist) * buckets));
      const x = (x0 + c * pitch + 0.9).toFixed(1);
      const y = (y0 + r * pitch + 0.9).toFixed(1);
      rects.push(`<rect class="px b${bucket}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="1.6" fill="${grid[r][c]}"/>`);
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(config.portrait.alt)}">
<defs>
  <radialGradient id="bgGlow" cx="50%" cy="50%" r="36%">
    <stop offset="0%" stop-color="${T.accent}" stop-opacity="0.10"/>
    <stop offset="100%" stop-color="${T.bg}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="25%">
    <stop offset="0%" stop-color="${T.accent}" stop-opacity="0"/>
    <stop offset="45%" stop-color="${T.accent}" stop-opacity="0.22"/>
    <stop offset="52%" stop-color="${T.shades[4]}" stop-opacity="0.34"/>
    <stop offset="60%" stop-color="${T.accent}" stop-opacity="0.18"/>
    <stop offset="100%" stop-color="${T.accent}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="gridClip">
    <rect x="${x0}" y="${y0}" width="${gridPx}" height="${gridPx}" rx="8"/>
  </clipPath>
</defs>
<style>
${kfCss}
@keyframes sweepMove{0%,28%{transform:translateX(-220px);opacity:0}32%{opacity:1}54%{opacity:1}58%,100%{transform:translateX(${gridPx + 220}px);opacity:0}}
.sweep{animation:sweepMove 12s ease-in-out infinite;}
@media (prefers-reduced-motion: reduce){
  .px{animation:none!important;opacity:1!important;}
  .sweep{animation:none!important;opacity:0!important;}
}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.bg}" stroke="${T.border}"/>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="15" fill="url(#bgGlow)"/>
<g>${rects.join("")}</g>
<g clip-path="url(#gridClip)">
  <rect class="sweep" x="${x0}" y="${y0 - 20}" width="180" height="${gridPx + 40}" fill="url(#sweepGrad)"/>
</g>
</svg>`;

  return { svg, portraitSource };
}

async function buildProcessCard() {
  const width = 1280;
  const height = 470;
  const { heading, paragraph, steps, failureBranch, feedbackLoop, alt } = config.process;
  const paraLines = wrapText(paragraph, 102);

  const boxW = 154;
  const boxH = 66;
  const gap = 52;
  const startX = 48;
  const boxY = 216;
  const boxCy = boxY + boxH / 2;

  const nodes = steps.map((label, i) => {
    const x = startX + i * (boxW + gap);
    return { label, index: i, num: String(i + 1).padStart(2, "0"), x, cx: x + boxW / 2, right: x + boxW };
  });

  const findNode = (name) => nodes.find((n) => n.label === name);
  const nFailFrom = findNode(failureBranch.from);
  const nFailTo = findNode(failureBranch.to);
  const nLearnFrom = findNode(feedbackLoop.from);
  const nLearnTo = findNode(feedbackLoop.to);

  const failY = 344;
  const failPath = `M ${nFailFrom.cx} ${boxY + boxH} L ${nFailFrom.cx} ${failY - 10} Q ${nFailFrom.cx} ${failY} ${nFailFrom.cx - 10} ${failY} L ${nFailTo.cx + 10} ${failY} Q ${nFailTo.cx} ${failY} ${nFailTo.cx} ${failY - 10} L ${nFailTo.cx} ${boxY + boxH + 8}`;
  const failMidX = (nFailFrom.cx + nFailTo.cx) / 2;

  const learnY = 408;
  const learnPath = `M ${nLearnFrom.cx} ${boxY + boxH} L ${nLearnFrom.cx} ${learnY - 10} Q ${nLearnFrom.cx} ${learnY} ${nLearnFrom.cx - 10} ${learnY} L ${nLearnTo.cx + 10} ${learnY} Q ${nLearnTo.cx} ${learnY} ${nLearnTo.cx} ${learnY - 10} L ${nLearnTo.cx} ${boxY + boxH + 8}`;
  const learnMidX = (nLearnFrom.cx + nLearnTo.cx) / 2;
  const learnLen = Math.round((learnY - (boxY + boxH)) * 2 + (nLearnFrom.cx - nLearnTo.cx) + 40);

  const textUsed = [heading, ...paraLines, ...nodes.map((n) => n.num + n.label), failureBranch.label, feedbackLoop.label].join(" ");
  const fontCss = await buildFontFaceCss(textUsed, [400, 700]);

  let animCss = squareUnderlineCss(10, "psq", 1.5, 0.55);
  nodes.forEach((_, i) => {
    const s = (5 + i * 3.0).toFixed(2);
    const e = (8 + i * 3.0).toFixed(2);
    animCss += `@keyframes nd${i}{0%,${s}%{opacity:0;transform:translateY(6px)}${e}%,86%{opacity:1;transform:translateY(0)}93%,100%{opacity:0;transform:translateY(0)}}`;
    animCss += `.nd-${i}{animation:nd${i} 12s ease-out infinite;}`;
  });
  for (let i = 0; i < nodes.length - 1; i++) {
    const s = (7 + i * 3.0).toFixed(2);
    const e = (10 + i * 3.0).toFixed(2);
    animCss += `@keyframes ar${i}{0%,${s}%{stroke-dashoffset:48;opacity:0}${(Number(s) + 0.5).toFixed(2)}%{opacity:1}${e}%,86%{stroke-dashoffset:0;opacity:1}93%,100%{stroke-dashoffset:0;opacity:0}}`;
    animCss += `.ar-${i}{stroke-dasharray:48;stroke-dashoffset:48;animation:ar${i} 12s ease-out infinite;}`;
    animCss += `@keyframes ah${i}{0%,${(Number(e) - 0.5).toFixed(2)}%{opacity:0}${e}%,86%{opacity:1}93%,100%{opacity:0}}`;
    animCss += `.ah-${i}{animation:ah${i} 12s ease-out infinite;}`;
  }

  animCss += `
    @keyframes failAnim{0%,20%{opacity:0}24%{opacity:1;stroke-width:2}29%{opacity:0.35;stroke-width:2}33%{opacity:1;stroke-width:3.2}38%,86%{opacity:1;stroke-width:2}93%,100%{opacity:0}}
    .fail-line{animation:failAnim 12s ease-in-out infinite;}
    @keyframes failLabelAnim{0%,22%{opacity:0}26%,86%{opacity:1}93%,100%{opacity:0}}
    .fail-meta{animation:failLabelAnim 12s ease-out infinite;}
    @keyframes learnLineAnim{0%,24%{stroke-dashoffset:${learnLen};opacity:0}25%{opacity:1}34%,86%{stroke-dashoffset:0;opacity:1}93%,100%{stroke-dashoffset:0;opacity:0}}
    .learn-line{stroke-dasharray:${learnLen};stroke-dashoffset:${learnLen};animation:learnLineAnim 12s ease-out infinite;}
    @keyframes learnMetaAnim{0%,32%{opacity:0}36%,86%{opacity:1}93%,100%{opacity:0}}
    .learn-meta{animation:learnMetaAnim 12s ease-out infinite;}
  `;

  let arrowsSvg = "";
  for (let i = 0; i < nodes.length - 1; i++) {
    const x1 = nodes[i].right + 6;
    const x2 = nodes[i + 1].x - 10;
    arrowsSvg += `<line class="ar-${i}" x1="${x1}" y1="${boxCy}" x2="${x2}" y2="${boxCy}" stroke="${T.accent}" stroke-width="2" stroke-linecap="round"/>`;
    arrowsSvg += `<polygon class="ah-${i}" points="${x2 + 6},${boxCy} ${x2 - 2},${boxCy - 4.5} ${x2 - 2},${boxCy + 4.5}" fill="${T.accent}"/>`;
  }

  const nodesSvg = nodes
    .map(
      (n) => `<g class="nd-${n.index}">
  <rect x="${n.x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="10" fill="${T.bg}" stroke="${T.border}" stroke-width="1.2"/>
  <rect x="${n.x + 12}" y="${boxY + 12}" width="6" height="6" rx="1.5" fill="${T.accent}"/>
  <text x="${n.x + 24}" y="${boxY + 19}" fill="${T.secondary}" font-size="11" font-weight="400">${n.num}</text>
  <text x="${n.cx}" y="${boxY + 46}" text-anchor="middle" fill="${T.text}" font-size="15" font-weight="700">${esc(n.label)}</text>
</g>`
    )
    .join("\n");

  const paraSvg = paraLines
    .map((line, idx) => `<text x="48" y="${114 + idx * 24}" fill="${T.secondary}" font-size="14" font-weight="400">${esc(line)}</text>`)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(alt)}">
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
${animCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.surface}" stroke="${T.border}"/>
<text x="48" y="58" fill="${T.text}" font-size="28" font-weight="700">${esc(heading)}</text>
${squareUnderlineSvg(48, 70, 10, "psq")}
${paraSvg}
${arrowsSvg}
${nodesSvg}
<path class="fail-line" d="${failPath}" fill="none" stroke="${T.accent}" stroke-width="2" stroke-dasharray="6 5" stroke-linecap="round"/>
<g class="fail-meta">
  <polygon points="${nFailTo.cx},${boxY + boxH + 1} ${nFailTo.cx - 4.5},${boxY + boxH + 10} ${nFailTo.cx + 4.5},${boxY + boxH + 10}" fill="${T.accent}"/>
  <rect x="${failMidX - 36}" y="${failY - 12}" width="72" height="24" rx="6" fill="${T.surface}" stroke="${T.accent}" stroke-width="1.2"/>
  <text x="${failMidX}" y="${failY + 4}" text-anchor="middle" fill="${T.text}" font-size="12" font-weight="700">${esc(failureBranch.label)}</text>
</g>
<path class="learn-line" d="${learnPath}" fill="none" stroke="${T.shades[2]}" stroke-width="1.8" stroke-linecap="round"/>
<g class="learn-meta">
  <polygon points="${nLearnTo.cx},${boxY + boxH + 1} ${nLearnTo.cx - 4.5},${boxY + boxH + 10} ${nLearnTo.cx + 4.5},${boxY + boxH + 10}" fill="${T.accent}"/>
  <rect x="${learnMidX - 36}" y="${learnY - 12}" width="72" height="24" rx="6" fill="${T.surface}" stroke="${T.shades[2]}" stroke-width="1.2"/>
  <text x="${learnMidX}" y="${learnY + 4}" text-anchor="middle" fill="${T.text}" font-size="12" font-weight="700">${esc(feedbackLoop.label)}</text>
</g>
</svg>`;
}

async function buildOpenSourceCard() {
  const width = 1280;
  const height = 356;
  const { heading, paragraph, milestones, storiesSubheading, alt } = config.openSource;
  const paraLines = wrapText(paragraph, 98);

  const textUsed = [heading, ...paraLines, ...milestones.flatMap((m) => [m.title, m.detail]), storiesSubheading].join(" ");
  const fontCss = await buildFontFaceCss(textUsed, [400, 700]);

  let animCss = squareUnderlineCss(10, "osq", 1.5, 0.55);
  milestones.forEach((_, i) => {
    const s = (7 + i * 4.0).toFixed(2);
    const e = (11 + i * 4.0).toFixed(2);
    animCss += `@keyframes ms${i}{0%,${s}%{opacity:0;transform:translateY(8px)}${e}%,86%{opacity:1;transform:translateY(0)}93%,100%{opacity:0;transform:translateY(0)}}`;
    animCss += `.ms-${i}{animation:ms${i} 12s ease-out infinite;}`;
  });
  animCss += `@keyframes subAnim{0%,19%{opacity:0}24%,86%{opacity:1}93%,100%{opacity:0}}.sub-head{animation:subAnim 12s ease-out infinite;}`;

  const cardW = 380, cardGap = 22, cardY = 176, cardH = 98;
  const milestonesSvg = milestones
    .map((m, i) => {
      const x = 48 + i * (cardW + cardGap);
      return `<g class="ms-${i}">
  <rect x="${x}" y="${cardY}" width="${cardW}" height="${cardH}" rx="12" fill="${T.bg}" stroke="${T.border}"/>
  <rect x="${x + 20}" y="${cardY + 20}" width="7" height="7" rx="1.5" fill="${T.accent}"/>
  <rect x="${x + 31}" y="${cardY + 20}" width="7" height="7" rx="1.5" fill="${T.shades[2]}"/>
  <text x="${x + 20}" y="${cardY + 52}" fill="${T.text}" font-size="16" font-weight="700">${esc(m.title)}</text>
  <text x="${x + 20}" y="${cardY + 76}" fill="${T.secondary}" font-size="13" font-weight="400">${esc(m.detail)}</text>
</g>`;
    })
    .join("\n");

  const paraSvg = paraLines
    .map((line, idx) => `<text x="48" y="${112 + idx * 23}" fill="${T.secondary}" font-size="14" font-weight="400">${esc(line)}</text>`)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(alt)}">
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
${animCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.surface}" stroke="${T.border}"/>
<text x="48" y="56" fill="${T.text}" font-size="28" font-weight="700">${esc(heading)}</text>
${squareUnderlineSvg(48, 68, 10, "osq")}
${paraSvg}
${milestonesSvg}
<g class="sub-head">
  <rect x="48" y="311" width="8" height="8" rx="2" fill="${T.accent}"/>
  <text x="66" y="321" fill="${T.text}" font-size="18" font-weight="700">${esc(storiesSubheading)}</text>
</g>
</svg>`;
}

const STORY_LABELS = ["Problem", "Investigation", "Implementation", "Review", "Outcome"];

async function buildStoryCard(story, index) {
  const width = 1280;
  const height = 320;
  const issueNum = extractTrailingNumber(story?.issueUrl);
  const prNum = extractTrailingNumber(story?.prUrl);
  const stepsOk = Array.isArray(story?.steps) && story.steps.length === 5 && story.steps.every((s) => typeof s === "string" && s.trim().length > 0);
  const valid = Boolean(story?.repo && story?.title && issueNum && prNum && stepsOk);

  if (!valid) {
    const warnTitle = `PLACEHOLDER STORY CARD #${index + 1}`;
    const warnDetail = "Missing repo, issueUrl, prUrl, title, or one of the 5 steps in profile/config.json.";
    const fontCss = await buildFontFaceCss(warnTitle + warnDetail, [400, 700]);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(warnTitle)}">
<style>${fontCss} text{font-family:'JetBrains Mono',monospace;}</style>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${T.surface}" stroke="${T.accent}" stroke-width="2" stroke-dasharray="8 6"/>
<text x="640" y="148" text-anchor="middle" fill="${T.accent}" font-size="20" font-weight="700">${esc(warnTitle)}</text>
<text x="640" y="182" text-anchor="middle" fill="${T.secondary}" font-size="14">${esc(warnDetail)}</text>
</svg>`;
  }

  const refText = `Issue #${issueNum} -> PR #${prNum}`;
  const wrappedSteps = story.steps.map((s) => wrapText(s, 26));
  const textUsed = [story.repo, refText, story.title, "Merged", ...STORY_LABELS, ...wrappedSteps.flat()].join(" ");
  const fontCss = await buildFontFaceCss(textUsed, [400, 700]);

  const boxW = 224, boxH = 180, arrowGap = 22, startX = 36, boxY = 108, arrowY = boxY + boxH / 2;

  let animCss = `@keyframes stHead{0%,1%{opacity:0}5%,87%{opacity:1}94%,100%{opacity:0}}.st-head{animation:stHead 12s ease-out infinite;}`;
  for (let i = 0; i < 5; i++) {
    const s = (4 + i * 4.2).toFixed(2);
    const e = (8 + i * 4.2).toFixed(2);
    animCss += `@keyframes stBox${i}{0%,${s}%{opacity:0;transform:translateY(6px)}${e}%,87%{opacity:1;transform:translateY(0)}94%,100%{opacity:0;transform:translateY(0)}}`;
    animCss += `.st-box-${i}{animation:stBox${i} 12s ease-out infinite;}`;
  }
  for (let i = 0; i < 4; i++) {
    const s = (7 + i * 4.2).toFixed(2);
    const e = (10 + i * 4.2).toFixed(2);
    animCss += `@keyframes stArr${i}{0%,${s}%{stroke-dashoffset:18;opacity:0}${(Number(s) + 0.5).toFixed(2)}%{opacity:1}${e}%,87%{stroke-dashoffset:0;opacity:1}94%,100%{stroke-dashoffset:0;opacity:0}}`;
    animCss += `.st-arr-${i}{stroke-dasharray:18;stroke-dashoffset:18;animation:stArr${i} 12s ease-out infinite;}`;
    animCss += `@keyframes stAh${i}{0%,${(Number(e) - 0.5).toFixed(2)}%{opacity:0}${e}%,87%{opacity:1}94%,100%{opacity:0}}`;
    animCss += `.st-ah-${i}{animation:stAh${i} 12s ease-out infinite;}`;
  }

  let boxesSvg = "";
  let arrowsSvg = "";
  for (let i = 0; i < 5; i++) {
    const x = startX + i * (boxW + arrowGap);
    const linesSvg = wrappedSteps[i]
      .map((line, li) => `<text x="${x + 14}" y="${boxY + 60 + li * 19}" fill="${T.text}" font-size="11.5" font-weight="400">${esc(line)}</text>`)
      .join("");
    boxesSvg += `<g class="st-box-${i}">
  <rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="10" fill="${T.bg}" stroke="${T.border}"/>
  <text x="${x + 14}" y="${boxY + 26}" fill="${T.accent}" font-size="12" font-weight="700">${STORY_LABELS[i]}</text>
  <rect x="${x + 14}" y="${boxY + 35}" width="24" height="2" rx="1" fill="${T.accent}"/>
  ${linesSvg}
</g>\n`;
    if (i < 4) {
      const x1 = x + boxW + 3;
      const x2 = x + boxW + arrowGap - 7;
      arrowsSvg += `<line class="st-arr-${i}" x1="${x1}" y1="${arrowY}" x2="${x2}" y2="${arrowY}" stroke="${T.accent}" stroke-width="1.8" stroke-linecap="round"/>`;
      arrowsSvg += `<polygon class="st-ah-${i}" points="${x2 + 5},${arrowY} ${x2 - 1.5},${arrowY - 4} ${x2 - 1.5},${arrowY + 4}" fill="${T.accent}"/>`;
    }
  }

  const refX = Math.round(36 + story.repo.length * 10.8 + 18);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(`${story.repo} ${refText}: ${story.title}`)}">
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
${animCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;stroke-dashoffset:0!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.surface}" stroke="${T.border}"/>
<g class="st-head">
  <text x="36" y="42" fill="${T.text}" font-size="18" font-weight="700">${esc(story.repo)}</text>
  <text x="${refX}" y="42" fill="${T.secondary}" font-size="14" font-weight="400">${esc(refText)}</text>
  <text x="36" y="68" fill="${T.secondary}" font-size="13.5" font-weight="400">${esc(story.title)}</text>
  <rect x="1146" y="23" width="98" height="28" rx="14" fill="${T.shades[1]}" stroke="${T.accent}" stroke-width="1.2"/>
  <circle cx="1164" cy="37" r="3.5" fill="${T.accent}"/>
  <text x="1176" y="41.5" fill="${T.text}" font-size="12" font-weight="700">Merged</text>
  <line x1="36" y1="88" x2="1244" y2="88" stroke="${T.border}" stroke-width="1"/>
</g>
${arrowsSvg}
${boxesSvg}
</svg>`;
}

async function buildSkillsHeadingCard() {
  const width = 1280, height = 104;
  const { title, alt } = config.skillsHeading;
  const fontCss = await buildFontFaceCss(title, [700]);
  const animCss = squareUnderlineCss(10, "skq", 1.5, 0.55);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(alt)}">
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
${animCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.surface}" stroke="${T.border}"/>
<text x="48" y="56" fill="${T.text}" font-size="28" font-weight="700">${esc(title)}</text>
${squareUnderlineSvg(48, 70, 10, "skq")}
</svg>`;
}

const RADAR_WRAP_MAP = {
  "Microsoft Azure": ["Microsoft", "Azure"],
  "Microsoft Fabric": ["Microsoft", "Fabric"],
  "Microsoft Foundry": ["Microsoft", "Foundry"],
  "Copilot Studio": ["Copilot", "Studio"],
  "Generative AI": ["Generative", "AI"],
  "Semantic Search": ["Semantic", "Search"],
};

async function buildRadarCard(chartMeta, chartIndex) {
  const width = 630, height = 540, cx = 315, cy = 304, R = 142, labelR = R + 24;
  const skillObj = config.radar[chartMeta.key] || {};
  const skills = Object.keys(skillObj);
  const N = skills.length;
  const secondarySet = new Set(config.radar.secondary || []);
  const tagsMap = config.radar.tags || {};

  const values = skills.map((skill) => {
    const raw = skillObj[skill];
    if (raw === null || raw === undefined) {
      console.warn(`SET VALUE: radar.${chartMeta.key}["${skill}"] is null -> plotted at centre`);
      return 0;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > 5) {
      console.warn(`SET VALUE: radar.${chartMeta.key}["${skill}"] (${raw}) out of 1..5 -> plotted at centre`);
      return 0;
    }
    return num;
  });

  const angles = skills.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / N);

  const ringsSvg = [1, 2, 3, 4, 5]
    .map((level) => {
      const r = (R * level) / 5;
      const pts = angles.map((a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="#2A2A2A" stroke-width="1" stroke-dasharray="4 4"/>`;
    })
    .join("\n");

  const spokesSvg = angles
    .map((a) => `<line x1="${cx}" y1="${cy}" x2="${(cx + R * Math.cos(a)).toFixed(1)}" y2="${(cy + R * Math.sin(a)).toFixed(1)}" stroke="#2A2A2A" stroke-width="1" stroke-dasharray="4 4"/>`)
    .join("\n");

  const dataPts = angles
    .map((a, i) => {
      const r = (R * values[i]) / 5;
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    })
    .join(" ");

  const labelTextPieces = [chartMeta.title];
  const labelsSvg = skills
    .map((skill, i) => {
      const a = angles[i], cosA = Math.cos(a), sinA = Math.sin(a);
      const lines = RADAR_WRAP_MAP[skill] || [skill];
      const tag = tagsMap[skill] || null;
      const isSecondary = secondarySet.has(skill);
      labelTextPieces.push(...lines);
      if (tag) labelTextPieces.push(tag);

      let anchor = "middle";
      if (cosA < -0.15) anchor = "end";
      else if (cosA > 0.15) anchor = "start";

      const lx = cx + labelR * cosA;
      let ly = cy + labelR * sinA;
      const totalLines = lines.length + (tag ? 1 : 0);
      if (sinA < -0.85) ly = cy - R - 20 - (totalLines - 1) * 17;
      else if (sinA > 0.85) ly = cy + R + 28;
      else ly = ly - ((totalLines - 1) * 16) / 2 + 5;

      const fill = isSecondary ? T.secondary : T.text;
      const weight = isSecondary ? 400 : 700;
      const tspans = lines.map((ln, li) => `<tspan x="${lx.toFixed(1)}" dy="${li === 0 ? 0 : 17}">${esc(ln)}</tspan>`).join("");
      const tagSvg = tag ? `<text x="${lx.toFixed(1)}" y="${(ly + lines.length * 17 - 1).toFixed(1)}" text-anchor="${anchor}" fill="${T.accent}" font-size="11" font-weight="400">${esc(tag)}</text>` : "";

      return `<g class="rl-${i}">
  <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="${fill}" font-size="14.5" font-weight="${weight}">${tspans}</text>
  ${tagSvg}
</g>`;
    })
    .join("\n");

  const fontCss = await buildFontFaceCss(labelTextPieces.join(" "), [400, 700]);

  const shift = chartIndex * 2.5;
  const gridS = (0 + shift).toFixed(2), gridE = (5.5 + shift).toFixed(2);
  const polyS = (5 + shift).toFixed(2), polyE = (15 + shift).toFixed(2);
  const holdEnd = (85 + shift * 0.3).toFixed(2), fadeEnd = (93 + shift * 0.3).toFixed(2);

  let labelAnimCss = "";
  for (let i = 0; i < N; i++) {
    const ls = (14 + shift + i * 0.5).toFixed(2);
    const le = (17 + shift + i * 0.5).toFixed(2);
    labelAnimCss += `@keyframes rlk${i}{0%,${ls}%{opacity:0}${le}%,${holdEnd}%{opacity:1}${fadeEnd}%,100%{opacity:0}}`;
    labelAnimCss += `.rl-${i}{animation:rlk${i} 12s ease-out infinite;}`;
  }

  const isLeft = chartIndex % 2 === 0;
  const isTop = chartIndex < 2;
  const vDivider = isLeft
    ? `<line x1="${width - 0.5}" y1="20" x2="${width - 0.5}" y2="${height - 20}" stroke="${T.border}" stroke-width="1"/>`
    : `<line x1="0.5" y1="20" x2="0.5" y2="${height - 20}" stroke="${T.border}" stroke-width="1"/>`;
  const hDivider = isTop
    ? `<line x1="20" y1="${height - 0.5}" x2="${width - 20}" y2="${height - 0.5}" stroke="${T.border}" stroke-width="1"/>`
    : `<line x1="20" y1="0.5" x2="${width - 20}" y2="0.5" stroke="${T.border}" stroke-width="1"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(`${chartMeta.title} radar chart`)}">
<defs>
  <radialGradient id="glow${chartIndex}" cx="50%" cy="54%" r="50%">
    <stop offset="0%" stop-color="${T.accent}" stop-opacity="0.12"/>
    <stop offset="60%" stop-color="${T.accent}" stop-opacity="0.04"/>
    <stop offset="100%" stop-color="${T.accent}" stop-opacity="0"/>
  </radialGradient>
  <filter id="blur${chartIndex}" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur stdDeviation="24"/>
  </filter>
</defs>
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
@keyframes gridFade{0%,${gridS}%{opacity:0}${gridE}%,${holdEnd}%{opacity:1}${fadeEnd}%,100%{opacity:0}}
.radar-grid{animation:gridFade 12s ease-out infinite;}
@keyframes polyGrow{0%,${polyS}%{opacity:0;transform:scale(0)}${(Number(polyS) + 1).toFixed(2)}%{opacity:1}${polyE}%,${holdEnd}%{opacity:1;transform:scale(1)}${fadeEnd}%,100%{opacity:0;transform:scale(0.85)}}
.radar-poly{transform-origin:${cx}px ${cy}px;animation:polyGrow 12s cubic-bezier(0.16,1,0.3,1) infinite;}
${labelAnimCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:scale(1)!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="12" fill="${T.surface}" stroke="${T.border}"/>
<ellipse cx="${cx}" cy="${cy + 20}" rx="220" ry="175" fill="url(#glow${chartIndex})" filter="url(#blur${chartIndex})"/>
<text x="${cx}" y="52" text-anchor="middle" fill="${T.secondary}" font-size="25" font-weight="400">${esc(chartMeta.title)}</text>
<g class="radar-grid">
  ${ringsSvg}
  ${spokesSvg}
  <circle cx="${cx}" cy="${cy}" r="2" fill="#5A5A5A"/>
</g>
<polygon class="radar-poly" points="${dataPts}" fill="${T.accent}" fill-opacity="0.18" stroke="${T.accent}" stroke-width="3" stroke-linejoin="round"/>
${labelsSvg}
${vDivider}
${hDivider}
</svg>`;
}

async function buildDevToolsCard() {
  const width = 1280, height = 88;
  const { label, items, alt } = config.developerTools;
  const fontCss = await buildFontFaceCss([label, ...items].join(" "), [400, 700]);

  let cursorX = 224;
  const chipsSvg = items
    .map((item, i) => {
      const chipW = Math.max(146, Math.round(item.length * 9.2 + 52));
      const x = cursorX;
      cursorX += chipW + 16;
      return `<g class="dt-${i}">
  <rect x="${x}" y="24" width="${chipW}" height="40" rx="20" fill="${T.bg}" stroke="${T.border}" stroke-width="1.2"/>
  <circle cx="${x + 22}" cy="44" r="4" fill="${T.accent}"/>
  <text x="${x + 36}" y="49" fill="${T.text}" font-size="14" font-weight="700">${esc(item)}</text>
</g>`;
    })
    .join("\n");

  let animCss = `@keyframes dtLbl{0%,2%{opacity:0}8%,87%{opacity:1}94%,100%{opacity:0}}.dt-lbl{animation:dtLbl 12s ease-out infinite;}`;
  items.forEach((_, i) => {
    const s = (8 + i * 3.5).toFixed(2), e = (13 + i * 3.5).toFixed(2);
    animCss += `@keyframes dtc${i}{0%,${s}%{opacity:0;transform:translateX(-6px)}${e}%,87%{opacity:1;transform:translateX(0)}94%,100%{opacity:0;transform:translateX(0)}}`;
    animCss += `.dt-${i}{animation:dtc${i} 12s ease-out infinite;}`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(alt)}">
<style>
${fontCss}
text{font-family:'JetBrains Mono',monospace;}
${animCss}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important;}}
</style>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${T.surface}" stroke="${T.border}"/>
<text class="dt-lbl" x="48" y="49" fill="${T.secondary}" font-size="15" font-weight="400">${esc(label)}</text>
${chipsSvg}
</svg>`;
}

function buildReadmeMarkdown() {
  const lines = [];
  lines.push(`<p><img src="profile/cards/01-portrait.svg" width="100%" alt="${esc(config.portrait.alt)}" /></p>`);
  lines.push("");
  lines.push(`<p><img src="profile/cards/02-process.svg" width="100%" alt="${esc(config.process.alt)}" /></p>`);
  lines.push("");
  lines.push(`<p><img src="profile/cards/03-opensource.svg" width="100%" alt="${esc(config.openSource.alt)}" /></p>`);
  lines.push("");
  config.stories.forEach((story, idx) => {
    const file = `profile/cards/0${idx + 4}-story-${idx + 1}.svg`;
    const issueNum = extractTrailingNumber(story.issueUrl);
    const prNum = extractTrailingNumber(story.prUrl);
    const alt = `${story.repo} Issue #${issueNum} to PR #${prNum}: ${story.title}`;
    lines.push(`<p><a href="${story.prUrl}"><img src="${file}" width="100%" alt="${esc(alt)}" /></a></p>`);
    lines.push("");
    lines.push(`[Issue #${issueNum}](${story.issueUrl}) · [PR #${prNum}](${story.prUrl})`);
    lines.push("");
  });
  lines.push(`<p><img src="profile/cards/07-skills-heading.svg" width="100%" alt="${esc(config.skillsHeading.alt)}" /></p>`);
  lines.push("");
  const [c1, c2, c3, c4] = config.radar.charts;
  lines.push(`<p><img src="profile/cards/${c1.file}" width="49%" alt="${esc(c1.title)}" /><img src="profile/cards/${c2.file}" width="49%" alt="${esc(c2.title)}" /></p>`);
  lines.push("");
  lines.push(`<p><img src="profile/cards/${c3.file}" width="49%" alt="${esc(c3.title)}" /><img src="profile/cards/${c4.file}" width="49%" alt="${esc(c4.title)}" /></p>`);
  lines.push("");
  lines.push(`<p><img src="profile/cards/12-dev-tools.svg" width="100%" alt="${esc(config.developerTools.alt)}" /></p>`);
  lines.push("");
  lines.push(config.closingNote);
  lines.push("");
  return lines.join("\n");
}

function buildPreviewHtml() {
  const storyBlocks = config.stories
    .map((story, idx) => {
      const file = `profile/cards/0${idx + 4}-story-${idx + 1}.svg`;
      const issueNum = extractTrailingNumber(story.issueUrl);
      const prNum = extractTrailingNumber(story.prUrl);
      return `<p><a href="${story.prUrl}" target="_blank" rel="noreferrer"><img src="${file}" width="100%" alt="${esc(story.repo)}"/></a></p>
<p class="story-links"><a href="${story.issueUrl}" target="_blank" rel="noreferrer">Issue #${issueNum}</a> &middot; <a href="${story.prUrl}" target="_blank" rel="noreferrer">PR #${prNum}</a></p>`;
    })
    .join("\n");
  const [c1, c2, c3, c4] = config.radar.charts;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>GitHub Profile README Preview</title>
<style>
  body { margin: 0; padding: 32px 16px 64px; background: #0D1117; color: #E6EDF3; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
  main { max-width: 900px; margin: 0 auto; border: 1px solid #30363D; border-radius: 6px; padding: 32px; background: #0D1117; }
  p { margin: 0 0 14px; }
  img { display: inline-block; vertical-align: top; }
  .pair { display: flex; justify-content: space-between; gap: 2%; }
  .pair img { width: 49%; }
  .story-links { font-size: 14px; margin: -6px 0 18px; }
  .story-links a { color: #58A6FF; text-decoration: none; }
  .story-links a:hover { text-decoration: underline; }
  .closing { font-size: 16px; line-height: 1.6; color: #E6EDF3; margin-top: 20px; }
</style>
</head>
<body>
<main>
  <p><img src="profile/cards/01-portrait.svg" width="100%" alt="${esc(config.portrait.alt)}" /></p>
  <p><img src="profile/cards/02-process.svg" width="100%" alt="${esc(config.process.alt)}" /></p>
  <p><img src="profile/cards/03-opensource.svg" width="100%" alt="${esc(config.openSource.alt)}" /></p>
  ${storyBlocks}
  <p><img src="profile/cards/07-skills-heading.svg" width="100%" alt="${esc(config.skillsHeading.alt)}" /></p>
  <p class="pair"><img src="profile/cards/${c1.file}" width="49%" alt="${esc(c1.title)}" /><img src="profile/cards/${c2.file}" width="49%" alt="${esc(c2.title)}" /></p>
  <p class="pair"><img src="profile/cards/${c3.file}" width="49%" alt="${esc(c3.title)}" /><img src="profile/cards/${c4.file}" width="49%" alt="${esc(c4.title)}" /></p>
  <p><img src="profile/cards/12-dev-tools.svg" width="100%" alt="${esc(config.developerTools.alt)}" /></p>
  <p class="closing">${esc(config.closingNote)}</p>
</main>
</body>
</html>
`;
}

function validateOutputs(cardMap, readme) {
  const errors = [];
  for (const [name, svg] of Object.entries(cardMap)) {
    if (!svg.trim().startsWith("<svg") || !svg.trim().endsWith("</svg>")) errors.push(`${name}: missing root <svg> tags`);
    if (/<script\b/i.test(svg)) errors.push(`${name}: contains forbidden <script>`);
    if (/:hover\b/i.test(svg)) errors.push(`${name}: contains forbidden :hover`);
    if (/@import\b|https?:\/\//i.test(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, ""))) errors.push(`${name}: contains external URL reference`);
    if (!svg.includes("prefers-reduced-motion")) errors.push(`${name}: missing prefers-reduced-motion rule`);
  }
  for (const story of config.stories) {
    if (!readme.includes(story.issueUrl)) errors.push(`README missing exact issueUrl: ${story.issueUrl}`);
    if (!readme.includes(story.prUrl)) errors.push(`README missing exact prUrl: ${story.prUrl}`);
  }
  if (errors.length) {
    console.error("VALIDATION FAILED:\n" + errors.map((e) => ` - ${e}`).join("\n"));
    process.exitCode = 1;
  } else {
    console.log(`VALIDATION PASSED: ${Object.keys(cardMap).length} SVGs and all README links verified.`);
  }
}

async function main() {
  const cards = {};
  const { svg: portraitSvg } = await buildPortraitCard();
  cards["01-portrait.svg"] = portraitSvg;
  cards["02-process.svg"] = await buildProcessCard();
  cards["03-opensource.svg"] = await buildOpenSourceCard();
  for (let i = 0; i < config.stories.length; i++) {
    cards[`0${i + 4}-story-${i + 1}.svg`] = await buildStoryCard(config.stories[i], i);
  }
  cards["07-skills-heading.svg"] = await buildSkillsHeadingCard();
  for (let i = 0; i < config.radar.charts.length; i++) {
    const chart = config.radar.charts[i];
    cards[chart.file] = await buildRadarCard(chart, i);
  }
  cards["12-dev-tools.svg"] = await buildDevToolsCard();

  for (const [file, svg] of Object.entries(cards)) {
    writeFileSync(join(CARDS_DIR, file), svg, "utf8");
  }
  const readme = buildReadmeMarkdown();
  writeFileSync(join(ROOT, "README.md"), readme, "utf8");
  writeFileSync(join(ROOT, "preview.html"), buildPreviewHtml(), "utf8");
  validateOutputs(cards, readme);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
