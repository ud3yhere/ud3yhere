import * as C from './content.mjs';
import { esc } from './kit.mjs';

const pic = (id, alt, width = '100%') =>
  `<img src="./assets/${id}-light.svg" width="${width}" alt="${esc(alt)}">`;

export function readme(alts) {
  const img = (id, w) => pic(id, alts[id], w);
  const url = (s, type, n) => `https://github.com/${s.repo}/${type}/${n}`;
  const stories = C.stories.map((s, i) => {
    return `${img(`story-${i + 1}`)}

<p><a href="${url(s, 'issues', s.issue)}">${img(`button-${i + 1}-issue`, '150')}</a> <a href="${url(s, 'pull', s.pr)}">${img(`button-${i + 1}-pr`, '150')}</a></p>`;
  });
  stories[0] += `\n\n${img('messy')}`;
  const row = (a) => `<p>${a.map((r) => img(r.id, '49%')).join('\n')}</p>`;
  return `${img('portrait-01')}

${stories.join('\n\n')}

${img('opensource')}

${img('process')}

${img('skills-heading')}

${row(C.radars.slice(0, 2))}
${row(C.radars.slice(2))}

${img('tools')}

${img('aura')}

${C.footer}
`;
}
