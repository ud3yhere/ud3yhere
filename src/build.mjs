import { mkdir, writeFile } from 'node:fs/promises';
import { themes } from './kit.mjs';
import { portraitGrid } from './portrait.mjs';
import * as cards from './cards.mjs';
import { systemCard } from './system.mjs';
import { deskCard, cutsCard } from './finale.mjs';
import * as C from './content.mjs';
import { readme } from './readme.mjs';

const { source, levels } = await portraitGrid();
console.log(`Portrait source: ${source}`);
await mkdir('assets', { recursive: true });
const alts = {};
for (const theme of Object.values(themes)) {
  const all = {
    'portrait-01': cards.header(theme, levels),
    process: cards.processCard(theme),
    system: systemCard(theme),
    opensource: cards.openSourceCard(theme),
    ...Object.fromEntries(C.stories.slice(1).map((s, i) => [`story-${i + 2}`, cards.storyCard(theme, s)])),
    'skills-heading': cards.skillsHeading(theme),
    ...Object.fromEntries(C.radars.map((r) => [r.id, cards.radar(theme, r)])),
    portfolio: cards.portfolioButton(theme),
    tools: deskCard(theme, levels),
    signpost: cards.signpostCard(theme),
    ...Object.fromEntries(C.stories.flatMap((s, i) => [
      [`button-${i + 1}-issue`, cards.linkButton(theme, 'issue', s.issue)],
      [`button-${i + 1}-pr`, cards.linkButton(theme, 'pr', s.pr)],
    ])),
    aura: cutsCard(theme),
  };
  for (const [id, card] of Object.entries(all)) {
    alts[id] = card.label;
    await writeFile(`assets/${id}-${theme.mode}.svg`, await card.render());
  }
}
await writeFile('README.md', readme(alts));
console.log(`Built ${Object.keys(alts).length * 2} SVGs and README.md`);
