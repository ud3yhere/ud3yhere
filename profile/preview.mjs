// Builds preview/index.html (light and dark at GitHub's README width) and serves it locally.
// Usage: node profile/preview.mjs [--no-serve]   (default port 4173)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const manifest = JSON.parse(await readFile(path.join(here, 'cards', 'manifest.json'), 'utf8'));
const README_WIDTH = 888; // content width of a README on github.com (desktop)

const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const section = (mode, src) => {
  const rows = [];
  for (let i = 0; i < manifest.length; ) {
    const it = manifest[i];
    const group = [];
    const kind = it.link ? 'link' : it.pair ? 'pair' : 'one';
    do { group.push(manifest[i++]); } while (kind !== 'one' && i < manifest.length && (kind === 'link' ? manifest[i].link : manifest[i].pair));
    const imgs = group.map(g => {
      const img = `<img src="${src(g.id, mode)}" alt="${esc(g.alt)}" width="${g.width}">`;
      return g.href ? `<a href="${esc(g.href)}" target="_blank">${img}</a>` : img;
    }).join('\n');
    rows.push(`<p align="center">${imgs}</p>`);
  }
  return `<section class="${mode}"><h2>${mode === 'light' ? 'Light mode' : 'Dark mode'}</h2><div class="readme">${rows.join('\n')}</div></section>`;
};

export async function buildPreview({ inline = false } = {}) {
  let src = (id, mode) => `../profile/cards/${id}-${mode}.svg`;
  if (inline) {
    const cache = {};
    for (const m of manifest) for (const mode of ['light', 'dark']) cache[`${m.id}-${mode}`] = 'data:image/svg+xml;base64,' + (await readFile(path.join(here, 'cards', `${m.id}-${mode}.svg`))).toString('base64');
    src = (id, mode) => cache[`${id}-${mode}`];
  }
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Profile preview</title>
<style>
body{margin:0;font:14px/1.5 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;background:#eef0f3}
h1{font-size:16px;margin:0;padding:16px 24px;background:#24292f;color:#fff}
h1 small{opacity:.7;font-weight:400;margin-left:8px}
section{padding:24px 0}
section h2{max-width:${README_WIDTH}px;margin:0 auto 12px;padding:0 16px;font-size:13px;text-transform:uppercase;letter-spacing:.08em}
.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3}
.readme{width:${README_WIDTH}px;max-width:100%;margin:0 auto;padding:0 16px;box-sizing:content-box}
.readme p{margin:0 0 6px;text-align:center}
.readme img{vertical-align:top}
.readme a{text-decoration:none}
</style></head><body>
<h1>Profile README preview<small>${README_WIDTH}px wide, like a GitHub README. Cards loop every 10 to 14 seconds.</small></h1>
${section('light', src)}
${section('dark', src)}
</body></html>`;
}

await mkdir(path.join(root, 'preview'), { recursive: true });
await writeFile(path.join(root, 'preview', 'index.html'), await buildPreview());
await writeFile(path.join(root, 'preview', 'standalone.html'), await buildPreview({ inline: true }));
console.log('Wrote preview/index.html and preview/standalone.html');

if (!process.argv.includes('--no-serve')) {
  const port = Number(process.env.PORT) || 4173;
  const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.json': 'application/json' };
  createServer(async (req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const file = path.join(root, url === '/' ? '/preview/index.html' : url);
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('Not found'); }
  }).listen(port, () => console.log(`Preview: http://localhost:${port}/`));
}
