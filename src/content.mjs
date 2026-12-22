export const name = 'UDAY';
export const tagline = 'Open source contributor. Full-stack builder. Azure and AI.';
export const footer = "Don't take my word for it. Check my pinned repositories and contribution activity below.";

export const process_ = {
  title: 'Not guesswork. Not a shortcut. A loop.',
  body: "I understand the problem first. I question assumptions, explore options, decide, build and verify. Each result feeds the next iteration.",
  steps: ['Problem', 'Investigate', 'Decide', 'Build', 'Verify', 'Deliver'],
};

export const openSource = {
  title: '61 merged PRs in GSSoC 2026. It started with 6 tasks.',
  body: "I started with Google Code-in in 2018. I still contribute through community programs and many repositories.",
  milestones: [
    { title: 'Google Code-in 2018', detail: 'FOSSASIA, 6 tasks', squares: 6, lit: 6 },
    { title: 'GSSoC 2026', detail: '61 merged PRs, 14 repos, top 0.5%', squares: 14, lit: 14 },
    { title: 'ECSoC 2026', detail: 'LearnHub Project Admin, rank 37/86', squares: 86, mark: 37 },
  ],
};

export const stepNames = ['Problem', 'Investigation', 'Implementation', 'Review', 'Outcome'];

export const stories = [
  {
    repo: 'nevinshine/telos-runtime', hook: 'A timer per record piles up. One bounded worker does not.', role: 'reported it and fixed it', issue: 64, pr: 99, follows: 'follows PR #80',
    title: 'Race conditions and resource exhaustion in DNS proxy TTL cleanup',
    steps: ['Timers piled up.', 'No limit. IP race.', 'One bounded worker.', 'Old timer left. Reworked.', 'Merged. 5 tests pass.'],
  },
  {
    repo: 'geturbackend/urBackend', hook: 'Sign-in works. Unless a slow provider hangs the request.', role: 'wrote the fix', issue: 208, pr: 220,
    title: 'Missing timeout handling for outbound OAuth fetch requests',
    steps: ['No OAuth timeout.', 'No AbortController.', 'Timeout. 504 on abort.', 'Fixed import style.', 'Merged. 1 file.'],
  },
  {
    repo: 'MicrosoftLearning/mslearn-fabric', hook: 'Marked fixed. Still broken.', role: 'reported it and fixed it', issue: 433, pr: 434, follows: 'follows Issue #419',
    title: 'Lab query used LIMIT, which the SQL analytics endpoint does not support',
    steps: ['LIMIT broke a lab.', 'Reproduced a regression.', 'Switched to TOP (10).', 'A reader confirmed.', 'Merged. Got thanks.'],
  },
];

export const skills = { title: 'Tools I use', subtitle: 'Skill areas, scored out of 8.' };

const g = (s) => s.split(', ').map((p) => { const i = p.lastIndexOf(' '); return [p.slice(0, i), Number(p.slice(i + 1))]; });
export const radars = [
  { id: 'radar-frontend', title: '01 / Frontend & Creative Web', count: 9, data: g('JavaScript 5.6, React 4.8, HTML 5.6, CSS 4.8, GSAP 3.2, Three.js 2.4, Lenis 3.2, Next.js 1.6, Redux 2.4') },
  { id: 'radar-backend', title: '02 / Backend & Programming', count: 9, data: g('Node.js 4.8, Express.js 4.8, MongoDB 4.0, Python 4.0, Flask 3.2, Frappe 2.4, C 2.4, Java 2.4, Rust 0.8') },
  { id: 'radar-cloud', title: '03 / Cloud & DevOps', count: 6, data: g('Microsoft Azure 4.8, Microsoft Fabric 4.8, Docker 3.2, Git 5.6, GitHub 5.6, CI/CD 2.4') },
  { id: 'radar-ai', title: '04 / AI, ML & Data', count: 10, data: g('Generative AI 4.8, AI Agents 3.2, Microsoft Foundry 4.0, Copilot Studio 4.0, LLM APIs 3.2, Embeddings 2.4, Semantic Search 2.4, Pandas 2.4, NumPy 2.4, RAG 1.6') },
];

export const tools = { title: 'Tools I use day to day', items: ['Claude Code', 'GitHub Copilot'] };
