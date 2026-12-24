# Coding standards

How code in this repo should be written. These rules describe the target: when existing code differs, follow the rule in new code and fix old code while working in it. `AGENTS.md` and `docs/agents/` cover architecture and report behavior; this file covers code.

## Before every commit

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
pnpm readme --check
```

The pre-commit hook runs every check except tests. Don't skip it with `--no-verify`.

## TypeScript

- Strict mode with `noUncheckedIndexedAccess`; narrow possibly-missing values with checks, defaults or early returns, never `!` or `as`.
- No `any`. Validate external data (API responses, JSON, YAML, model output) once at the boundary into typed values.
- Model closed sets as string-literal unions (stages, outcomes, topics) and give every shape passed between modules a named type.
- ES modules with explicit `.ts` extensions and `node:` prefixes (`node:fs`, `node:path`). Import types with `type`.
- Prefer `const` and pure functions; return new values instead of mutating arguments.

## Module structure

- One responsibility per module under `src/`, grouped by area with the area prefix dropped (`policy/relevance.ts`).
- Separate decisions from I/O: ranking, selection, rendering and state transitions are pure functions over plain data; fetching and saving are thin wrappers.
- One thing per function at one abstraction level; split at natural part boundaries.
- ESLint limits a function's complexity to 20. `eslint-suppressions.json` counts the older functions above it, per file. When you simplify one, lint fails until you run `pnpm lint --prune-suppressions`; commit the lower count. Never raise a count or suppress a new function.
- Export only what other modules use.
- Reuse shared helpers: `fetchOk`, `githubGet`, `callLlm`, `judgeItems`, `ReportedState`, `parseFeedItems`, `escapeRegex`. Don't write second versions.

## Errors and failure

- A fetcher never throws: catch, log, return its empty value with `fetchSuccess: false`. One broken source degrades one section, never the run.
- Make failures visible: distinguish "could not be checked" ("Unavailable today") from nothing new ("Quiet").
- Catch only where you can handle; don't rethrow or swallow without logging.
- A missing or malformed state/cache file reads as empty and is logged; it never crashes the run.
- Log lines start with the area in brackets (`[policy] ...`, `[github] ...`). Never log API keys, tokens or credential-bearing URLs.

## LLMs and Jev

- Every chat-model call goes through `callLlm`; never call SDK clients directly (bypasses limiter, retries, health gate).
- Models write only prose and row summaries. Code renders facts: numbers, dates, legal stages, links, ranks, labels.
- Parse model output against its contract (`N: text`), drop rule breakers, and keep a code-written fallback for required content.
- Every Jev judgment goes through `judgeItems` with a committed verdict cache and trace; each judgment has a keyword fallback.
- Prompts live in `src/reports/prompts.ts` and `prompts-pages.ts`; shared rules are written once.

## State and idempotence

- Same input, same output: a same-day re-run reports the same items. Write state transitions as pure `next...State` functions; save only after the recorded step succeeds.
- Write committed JSON state one item per line for readable diffs.
- Prune state at a named age constant.

## Constants, config and strings

- No magic numbers. Thresholds, caps, windows and timeouts are named `UPPER_SNAKE_CASE` constants with units (`FETCH_TIMEOUT_MS`, `SPOTTED_MAX_AGE_DAYS`), with a comment on why.
- Maintainer-tuned per-source/per-section values (repos, feeds, keywords, watchlists) go in `config.yml`, validated in `src/core/config.ts`, with no hidden defaults.
- Fixed user-facing strings live in `src/core/strings.ts`.

## Naming

- Use domain terms from `GLOSSARY.md` and `docs/agents/` (Spotted, hot issue, stage, verdict).
- Name functions after what they return or do (`selectHotIssues`, `nextDeadlines`, `renderHfTable`); booleans read as questions (`isPrerelease`).
- No abbreviations except well-known ones (`id`, `url`, `llm`).

## Comments

- Comments explain why: API quirks, threshold reasons, the case a filter handles. Code explains what.
- Every exported function gets one-line JSDoc stating its contract (returns, throws, logs).
- Modules talking to an external API open with a header comment on that API's details and limits.
- Comments describe current code: no history, commented-out code or TODOs without a `.scratch/` issue.

## Tests

- Vitest tests live in `src/__tests__/` mirroring `src/`, fixtures in `src/__tests__/fixtures/`.
- Test behavior through public functions, not internals; names are sentences about behavior.
- Never touch the network or real API keys; use fixtures or stub `fetch` at the boundary.
- A bug fix includes a test that fails without it. New logic tests edge cases: empty input, missing fields, the threshold itself.

## Dependencies

- Use Node's stdlib and existing dependencies first; add a package only when it removes real complexity, and say why in the commit.
- Don't add speculative abstractions, options or extension points.

## Changes and docs

- Keep changes small and single-topic; don't mix refactors into behavior changes.
- Update `AGENTS.md`, `README.md`, `GLOSSARY.md`, `docs/` or comments in the same change when behavior described there changes. Docs describe current state, not changelog.
- Commit messages: `<area>: <what changed>`, lowercase, present tense (e.g. `data: gate community posts on Jev's post kind`).
