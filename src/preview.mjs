import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { marked } from 'marked';

const body = marked.parse(await readFile('README.md', 'utf8'));
await writeFile('preview.html', `<!doctype html><meta charset="utf-8"><title>README preview</title>
<style>body{margin:0;font:16px/1.5 system-ui,sans-serif;background:#fff;color:#1f2328}main{width:980px;max-width:100%;margin:auto;padding:16px 0}img{max-width:100%;vertical-align:top}a{color:#0969da}h1,h2{border-bottom:1px solid #d1d9e0;padding-bottom:.3em}</style>
<main>${body}</main>`);

if (!process.argv.includes('--no-serve')) {
  const types = { html: 'text/html; charset=utf-8', svg: 'image/svg+xml' };
  createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    const file = path === '/' ? 'preview.html' : path.slice(1);
    if (!/^(preview\.html|assets\/[\w-]+\.svg)$/.test(file)) return res.writeHead(404).end();
    try {
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': types[file.split('.').pop()] }).end(data);
    } catch { res.writeHead(404).end(); }
  }).listen(4173, () => console.log('Preview: http://localhost:4173'));
}
