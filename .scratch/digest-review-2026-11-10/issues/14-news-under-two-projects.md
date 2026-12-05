# 14: One story is News under two agents

Status: resolved
Findings: 16 [medium], see `../review.md`

## Problem

On 2026-11-09 "How I Fight AI Brain Fry" was listed as News under Claude Code and under OpenAI Codex. It is a general post whose only mention is "If you work with Claude Code or Codex from the terminal, you know this one." It was the only item of the Codex section, so it alone made Codex count in `Active today: 3`.

By design: `matchProjectNews` drops an item that names 3 or more agents and lists an item that names two under both. The data pool lists a story once, under the project its text names first that has room (`FIRST_NAMED`).

## Decide

- [x] A story naming two agents: listed once (as the data pool does), or under both
- [x] A post that names a project in passing and is not about it: whether Jev should judge "is this story about <project>" before it becomes that project's News
- [x] Whether a project whose only item is such a story counts as active

## Comments

- 2026-11-16: built. Before a community story or feed post becomes a project's News, Jev answers "is this story about <project>?" for each project it names (`judgeNewsAbout`, `src/reports/news-about.ts`, cached in `digests/about-verdicts.json`, traced in `about-trace.json`). A pair under 0.65 is not that project's News. The question and the bar come from the 2026-11-15 pilot: 27 labelled pairs, every passing mention scored 0.59 or less, every real one 0.71 or more (Brain Fry under Claude Code, 0.59, was the closest passing mention). A story about two agents still shows under both; the data pool keeps its first-named rule, applied to the projects the item is about. A project whose only item is a passing mention is no longer active, because that item is no longer its News. Without a key, or when more than half the new calls fail, a pair without a saved verdict is kept. An item naming 3+ agents is dropped before any call, and a project's own trending repo is not asked.
