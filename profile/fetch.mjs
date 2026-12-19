// Reads public profile data from the GitHub GraphQL API and saves profile/data/github.json.
// With no GITHUB_TOKEN it prints a message and exits cleanly (render.mjs then uses labelled sample data).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(await readFile(path.join(here, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. render.mjs will use labelled sample data.');
  process.exit(0);
}

const login = process.env.PROFILE_USER || config.username;

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables })
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map(e => e.message).join('; '));
  return json.data;
}

try {
  // 1. Account basics
  const base = await gql(
    `query($login:String!){ user(login:$login){
       createdAt
       followers{ totalCount }
       pullRequests{ totalCount }
       issues{ totalCount }
     } }`, { login });
  const user = base.user;
  if (!user) throw new Error(`User "${login}" not found`);

  // 2. Repos (owned, non-fork): count, stars, language sizes
  let repoCount = 0, stars = 0, cursor = null;
  const langSize = new Map();
  for (;;) {
    const page = await gql(
      `query($login:String!,$after:String){ user(login:$login){
         repositories(ownerAffiliations:OWNER,isFork:false,first:100,after:$after,privacy:PUBLIC){
           totalCount
           pageInfo{ hasNextPage endCursor }
           nodes{ stargazerCount languages(first:12,orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } }
         } } }`, { login, after: cursor });
    const repos = page.user.repositories;
    repoCount = repos.totalCount;
    for (const r of repos.nodes) {
      stars += r.stargazerCount;
      for (const e of r.languages.edges) {
        const cur = langSize.get(e.node.name) || { name: e.node.name, color: e.node.color, size: 0 };
        cur.size += e.size;
        langSize.set(e.node.name, cur);
      }
    }
    if (!repos.pageInfo.hasNextPage) break;
    cursor = repos.pageInfo.endCursor;
  }

  // 3. Contributions, one calendar year at a time (API limit is one year per request)
  const startYear = new Date(user.createdAt).getUTCFullYear();
  const now = new Date();
  const days = new Map();
  let commits = 0;
  for (let y = startYear; y <= now.getUTCFullYear(); y++) {
    const from = `${y}-01-01T00:00:00Z`;
    const to = y === now.getUTCFullYear() ? now.toISOString() : `${y}-12-31T23:59:59Z`;
    const d = await gql(
      `query($login:String!,$from:DateTime!,$to:DateTime!){ user(login:$login){
         contributionsCollection(from:$from,to:$to){
           totalCommitContributions
           contributionCalendar{ weeks{ contributionDays{ date contributionCount } } }
         } } }`, { login, from, to });
    const cc = d.user.contributionsCollection;
    commits += cc.totalCommitContributions;
    for (const w of cc.contributionCalendar.weeks)
      for (const day of w.contributionDays) days.set(day.date, day.contributionCount);
  }
  const calendar = [...days.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));

  // 4. Project repos (description, language) so the cards stay in sync
  const projects = {};
  for (const p of config.projects) {
    const [owner, name] = p.repo.split('/');
    try {
      const d = await gql(
        `query($o:String!,$n:String!){ repository(owner:$o,name:$n){ description primaryLanguage{ name color } stargazerCount } }`,
        { o: owner, n: name });
      if (d.repository) projects[p.repo] = d.repository;
    } catch (e) { console.warn(`Could not read ${p.repo}: ${e.message}`); }
  }

  const out = {
    login,
    fetchedAt: new Date().toISOString(),
    totals: { commits, prs: user.pullRequests.totalCount, issues: user.issues.totalCount, stars, repos: repoCount, followers: user.followers.totalCount },
    languages: [...langSize.values()].sort((a, b) => b.size - a.size),
    calendar,
    projects
  };
  await mkdir(path.join(here, 'data'), { recursive: true });
  await writeFile(path.join(here, 'data', 'github.json'), JSON.stringify(out));
  console.log(`Saved profile/data/github.json for ${login}: ${calendar.length} days, ${out.languages.length} languages.`);
} catch (err) {
  // A real API failure should fail the workflow loudly rather than quietly publish stale or sample cards.
  console.error(`Fetch failed: ${err.message}`);
  process.exit(1);
}
