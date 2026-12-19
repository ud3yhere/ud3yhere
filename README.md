<img src="profile/cards/portrait.svg" width="100%" alt="Pixel-art orange mark on black, drawn as a 40 by 40 grid of orange squares.">

<img src="profile/cards/process-heading.svg" width="100%" alt="A process, not a shortcut. I start by understanding the problem, not by jumping into implementation. I question assumptions, explore possible approaches, make a decision, execute, verify and correct where needed. Every result becomes input for the next iteration.">

<img src="profile/cards/process-diagram.svg" width="100%" alt="Sequence diagram: Problem, then Investigate, then Decide, then Build, then Verify, then Deliver. A dashed arrow labelled &quot;fails&quot; goes from Verify back to Investigate, and an arrow labelled &quot;learn&quot; goes from Deliver back to Problem.">

<img src="profile/cards/open-source-heading.svg" width="100%" alt="Beyond my own repositories. My open-source journey started with Google Code-in in 2018. Since then, I've continued exploring collaborative development through community programs, contributor-driven projects and work across multiple repositories.">

<p align="center">
<img src="profile/cards/milestone-1.svg" width="32%" alt="Google Code-in 2018: FOSSASIA, 6 tasks">
<img src="profile/cards/milestone-2.svg" width="32%" alt="GSSoC 2026: contributions across 14 repositories">
<img src="profile/cards/milestone-3.svg" width="32%" alt="ECSoC 2026: LearnHub Project Admin, Rank 37/86">
</p>

<img src="profile/cards/stories-heading.svg" width="100%" alt="Contribution stories">

<a href="https://github.com/nevinshine/telos-runtime/pull/99"><img src="profile/cards/story-1.svg" width="100%" alt="nevinshine/telos-runtime, Issue #64 to PR #99: Race conditions and resource exhaustion in DNS proxy TTL cleanup. Problem: Per-record cleanup timers could pile up, and a shared IP could lose its rule early. Investigation: Found it while reviewing an earlier PR: unbounded timers, shared-IP race, no TTL cap. Implementation: One bounded cleanup worker, TTL normalisation, preserved final-auth-only removal for shared IPs. Review: My first PR left the old timer path active. Reworked into smaller commits. Outcome: Merged. 5 regression tests passing."></a>

[Issue #64](https://github.com/nevinshine/telos-runtime/issues/64) · [PR #99](https://github.com/nevinshine/telos-runtime/pull/99)

<a href="https://github.com/geturbackend/urBackend/pull/220"><img src="profile/cards/story-2.svg" width="100%" alt="geturbackend/urBackend, Issue #208 to PR #220: Missing timeout handling for outbound OAuth fetch requests. Problem: OAuth calls to providers had no timeout, so a slow provider could hang requests. Investigation: Confirmed the fetch helper had no AbortController. It is a reliability risk, not a classic exploit. Implementation: AbortController timeout in the fetch helper, timer cleanup, abort mapped to a 504 error. Review: Maintainer asked me to follow the repo's import convention. Fixed. Outcome: Merged. One file, existing auth flow unchanged."></a>

[Issue #208](https://github.com/geturbackend/urBackend/issues/208) · [PR #220](https://github.com/geturbackend/urBackend/pull/220)

<a href="https://github.com/MicrosoftLearning/mslearn-fabric/pull/434"><img src="profile/cards/story-3.svg" width="100%" alt="MicrosoftLearning/mslearn-fabric, Issue #433 to PR #434: Lab query used LIMIT, which the SQL analytics endpoint does not support. Problem: A lab step failed with &quot;Incorrect syntax near 'LIMIT'&quot; in the SQL endpoint. Investigation: Reproduced it in the current lab. An older issue was marked fixed, so this was a regression. Implementation: Replaced LIMIT 10 with T-SQL TOP (10) and added a compatibility note. Review: Another reader confirmed the new query works. Outcome: Merged. The maintainer thanked me for catching it."></a>

[Issue #433](https://github.com/MicrosoftLearning/mslearn-fabric/issues/433) · [PR #434](https://github.com/MicrosoftLearning/mslearn-fabric/pull/434)

<img src="profile/cards/areas-heading.svg" width="100%" alt="Areas I explore &amp; build.">

<p align="center">
<img src="profile/cards/radar-1.svg" width="49%" alt="Radar chart 01 / Frontend &amp; Creative Web. JavaScript: value not set, React: value not set, HTML: value not set, CSS: value not set, GSAP: value not set, Three.js: value not set, Lenis: value not set, Redux: value not set, Next.js: value not set."><img src="profile/cards/radar-2.svg" width="49%" alt="Radar chart 02 / Backend &amp; Programming. Node.js: value not set, Express.js: value not set, MongoDB: value not set, Python: value not set, Flask: value not set, Frappe: value not set, C: value not set, Java: value not set, Rust: value not set.">
</p>

<p align="center">
<img src="profile/cards/radar-3.svg" width="49%" alt="Radar chart 03 / Cloud &amp; DevOps. Microsoft Azure: value not set, Microsoft Fabric: value not set, Docker: value not set, CI/CD: value not set, Git: value not set, GitHub: value not set."><img src="profile/cards/radar-4.svg" width="49%" alt="Radar chart 04 / AI, ML &amp; Data. Generative AI: value not set, AI Agents: value not set, Microsoft Foundry: value not set, Copilot Studio: value not set, RAG: value not set, LLM APIs: value not set, Embeddings: value not set, Semantic Search: value not set, NumPy: value not set, Pandas: value not set.">
</p>

<img src="profile/cards/tools.svg" width="100%" alt="Developer tools: Claude Code, GitHub Copilot">

Explore beyond this README. I've intentionally avoided repeating information GitHub already provides. Take a look at my pinned repositories, contribution activity and profile achievements below. They show the work, collaborations and progress behind this profile.
