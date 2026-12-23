export const name = 'UDAY';
export const tagline = 'Open Source Contributor. Full-Stack Builder. Azure and AI.';
export const footer = "Good UX doesn’t say things twice. My profile is on the left, and my pinned repos and contribution activity are below.";

export const process_ = {
  title: 'How I work through a problem',
  body: "I understand the problem first. I question assumptions, explore options, decide, build and verify. Each result feeds the next iteration.",
  steps: ['Problem', 'Investigate', 'Decide', 'Build', 'Verify', 'Deliver'],
};

export const openSource = {
  title: "I've been contributing since Google Code-in 2018",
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
    repo: 'nevinshine/telos-runtime', hook: 'I replaced per-record cleanup timers with one worker', role: 'I reported and fixed it', issue: 64, pr: 99, follows: 'follows PR #80',
    title: 'Race conditions and resource exhaustion in DNS proxy TTL cleanup',
    steps: ['Timers piled up.', 'No limit. IP race.', 'One bounded worker.', 'Old timer left. Reworked.', 'Merged. 5 tests pass.'],
  },
  {
    repo: 'geturbackend/urBackend', hook: "I added a timeout to urBackend's OAuth requests", role: 'I wrote the fix', issue: 208, pr: 220,
    title: 'Missing timeout handling for outbound OAuth fetch requests',
    steps: ['No OAuth timeout.', 'No AbortController.', 'Added one, returns 504.', 'Fixed import style.', 'Merged. 1 file.'],
  },
  {
    repo: 'MicrosoftLearning/mslearn-fabric', hook: 'I fixed a Fabric lab query that used LIMIT', role: 'I reported and fixed it', issue: 433, pr: 434, follows: 'follows Issue #419',
    title: 'Lab query used LIMIT, which the SQL analytics endpoint does not support',
    steps: ['LIMIT broke a lab.', 'Reproduced a regression.', 'Switched to TOP (10).', 'A reader confirmed.', 'Merged with thanks.'],
  },
];

export const skills = { title: 'Tools I use', subtitle: '' };

export const BUFF = 1; // set to 0 to show the plain rescaled scores
const g = (s) => s.split(', ').map((p) => { const i = p.lastIndexOf(' '); return [p.slice(0, i), Math.round((Number(p.slice(i + 1)) * 1.25 + BUFF) * 10) / 10]; });
export const radars = [
  { id: 'radar-frontend', title: '01 / Frontend & Creative Web', count: 9, data: g('JavaScript 5.6, React 4.8, HTML 5.6, CSS 4.8, GSAP 3.2, Three.js 2.4, Lenis 3.2, Next.js 1.6, Redux 2.4') },
  { id: 'radar-backend', title: '02 / Backend & Programming', count: 9, data: g('Node.js 4.8, Express.js 4.8, MongoDB 4.0, Python 4.0, Flask 3.2, Frappe 2.4, C 2.4, Java 2.4, Rust 0.8') },
  { id: 'radar-cloud', title: '03 / Cloud & DevOps', count: 6, data: g('Microsoft Azure 4.8, Microsoft Fabric 4.8, Docker 3.2, Git 5.6, GitHub 5.6, CI/CD 2.4') },
  { id: 'radar-ai', title: '04 / AI, ML & Data', count: 10, data: g('Generative AI 4.8, AI Agents 3.2, Microsoft Foundry 4.0, Copilot Studio 4.0, LLM APIs 3.2, Embeddings 2.4, Semantic Search 2.4, Pandas 2.4, NumPy 2.4, RAG 1.6') },
];

export const tools = { title: 'Tools I use day to day', items: ['Claude', 'GitHub Copilot'] };
