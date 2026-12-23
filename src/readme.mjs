import * as C from './content.mjs';
import { esc } from './kit.mjs';

const pic = (id, alt, width = '100%') =>
  `<img src="./assets/${id}-light.svg" width="${width}" alt="${esc(alt)}">`;

export function readme(alts) {
  const img = (id, w) => pic(id, alts[id], w);
  const url = (s, type, n) => `https://github.com/${s.repo}/${type}/${n}`;
  const stories = C.stories.map((s, i) => {
    return `${img(i ? `story-${i + 1}` : 'system')}

<p><a href="${url(s, 'issues', s.issue)}"><img src="./assets/button-${i + 1}-issue-light.svg" height="44" alt="Open issue #${s.issue}"></a> <a href="${url(s, 'pull', s.pr)}"><img src="./assets/button-${i + 1}-pr-light.svg" height="44" alt="Open pull request #${s.pr}"></a></p>`;
  });
  const row = (a) => `<p>${a.map((r) => img(r.id, '410')).join('\n')}</p>`;
  return `${img('portrait-01')}

<p><a href="https://udayworks.me"><img src="./assets/portfolio-light.svg" height="44" alt="See my portfolio at udayworks.me"></a></p>

${stories.join('\n\n')}

${img('opensource')}

${img('process')}

${img('skills-heading')}

${row(C.radars.slice(0, 2))}
${row(C.radars.slice(2))}

${img('tools')}

${img('aura')}

${img('signpost')}
`;
}
