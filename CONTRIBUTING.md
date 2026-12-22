# Contributing

Thanks for helping. Daily Diff has one maintainer, so a short pull request with a clear reason is easiest to review.

## Before you start

- **GitHub Issues hold published digests.** You can still open an issue for a bug or proposal with a clear title.
- **Tracked projects live in `config.yml`.** Add a repo with a comment on why it fits, then run `pnpm readme`.
- **Security problems go through the [security policy](SECURITY.md)**, never a public issue.

## Set up

Needs Node.js 22 and pnpm (version in `package.json`).

```bash
pnpm install
export GITHUB_TOKEN=ghp_xxxxx            # required
export ANTHROPIC_API_KEY=sk-ant-xxxxx    # or another provider's key; see docs/configuration.md
pnpm start                               # run the full digest locally
```

No `.env` loading: export variables in your shell. A run needs `GITHUB_TOKEN` and a model provider key; optional source keys degrade gracefully. [AGENTS.md](AGENTS.md) maps the details.

A local run writes reports and changes state under `digests/`. Leave `DIGEST_REPO` unset to skip issue creation. Undo with `git restore digests/` and `git clean -fd digests/`.

## Make a change

1. Branch from `main`.
2. Follow [CODING_STANDARDS.md](CODING_STANDARDS.md).
3. Add or update tests. Tests mirror `src/` under `src/__tests__/`.
4. Update docs/comments in the same change when behavior changes.
5. Run the checks (the pre-commit hook runs most):

   ```bash
   pnpm lint
   pnpm format:check
   pnpm typecheck
   pnpm test
   pnpm readme --check
   ```

6. Open a PR against `main` explaining what changed and why; CI runs the same checks.

## Do not commit

- `.env` or API keys.
- `digests/` files from local runs (the daily workflow writes them).

## Conduct

Everyone follows the [code of conduct](CODE_OF_CONDUCT.md).
