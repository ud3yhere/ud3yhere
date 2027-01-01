# UDAY

Open Source Contributor · Full-Stack Builder · Azure & AI

## Featured Contributions

### Replaced per-record cleanup timers with one worker
nevinshine/telos-runtime, follows PR #80
- Role: I reported and fixed it
- Problem: Timers piled up. No limit. IP race.
- Implementation: One bounded worker.
- Review: Old timer left. Reworked.
- Outcome: Merged. 5 tests pass.
- Issue #64: https://github.com/nevinshine/telos-runtime/issues/64
- Pull request #99: https://github.com/nevinshine/telos-runtime/pull/99

### Added a timeout to urBackend's OAuth requests
geturbackend/urBackend
- Role: I wrote the fix
- Problem: No OAuth timeout.
- Investigation: No AbortController.
- Implementation: Added one, returns 504.
- Review: Fixed import style.
- Outcome: Merged. 1 file.
- Issue #208: https://github.com/geturbackend/urBackend/issues/208
- Pull request #220: https://github.com/geturbackend/urBackend/pull/220

### Fixed a Fabric lab query that used LIMIT
MicrosoftLearning/mslearn-fabric, follows Issue #419
- Role: I reported and fixed it
- Problem: LIMIT broke a lab.
- Investigation: Reproduced a regression.
- Implementation: Switched to TOP (10).
- Review: A reader confirmed.
- Outcome: Merged with thanks.
- Issue #433: https://github.com/MicrosoftLearning/mslearn-fabric/issues/433
- Pull request #434: https://github.com/MicrosoftLearning/mslearn-fabric/pull/434

## Open Source

Contributing since Google Code-in 2018.
- Google Code-in 2018: FOSSASIA, 6 tasks
- GSSoC 2026: 61 merged PRs, 14 repos, top 0.5%
- ECSoC 2026: LearnHub Project Admin, rank 37/86

## How I Work

Problem, then Investigate, then Decide, then Build, then Verify, then Deliver.
If verification fails, return to Investigate. After Deliver, learn and return to Problem.

## Tools

Frontend & Creative Web: JavaScript, React, HTML, CSS, GSAP, Three.js, Lenis, Next.js, Redux
Backend & Programming: Node.js, Express.js, MongoDB, Python, Flask, Frappe, C, Java, Rust
Cloud & DevOps: Microsoft Azure, Microsoft Fabric, Docker, Git, GitHub, CI/CD
AI, ML & Data: Generative AI, AI Agents, Microsoft Foundry, Copilot Studio, LLM APIs, Embeddings, Semantic Search, Pandas, NumPy, RAG
Day to day: Claude and GitHub Copilot

```
Short by design. That's the end of it. Everything the profile can't cover is already on GitHub.
``` 