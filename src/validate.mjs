import { readdir, readFile } from 'node:fs/promises';
import { XMLValidator } from 'fast-xml-parser';

const files = (await readdir('assets')).filter((f) => f.endsWith('.svg'));
const problems = [];
for (const f of files) {
  const s = await readFile(`assets/${f}`, 'utf8');
  if (XMLValidator.validate(s) !== true) problems.push(`${f}: invalid XML`);
  if (/<script|<foreignObject|:hover|(href|src)=["']https?:|url\((?!data:)/i.test(s)) problems.push(`${f}: script, hover or outside file`);
  if (s.includes('<text') && !s.includes('data:font/woff2;base64,')) problems.push(`${f}: font not embedded`);
  if (!s.includes('prefers-reduced-motion')) problems.push(`${f}: no reduced-motion rule`);
}
const md = await readFile('README.md', 'utf8');
for (const [, path] of md.matchAll(/(?:src|srcset)="\.\/([^"]+)"/g))
  if (!files.includes(path.replace('assets/', ''))) problems.push(`README: missing ${path}`);
for (const [tag] of md.matchAll(/<img [^>]*>/g)) if (!/alt="[^"]+"/.test(tag)) problems.push('README: image without alt');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`OK: ${files.length} SVGs and README.md passed`);
