# Configuration and running

How to configure the digest, run it locally and when the scheduled run starts.

## `config.yml`

`config.yml` (fully commented) holds tracked repos, Data & AI Policy sources, watchlists and calendar, vendor/community feeds, and the packages whose security advisories are read. A missing section or field stops the pipeline. After edits, run `pnpm readme` to refresh [README](../README.md#what-it-tracks)'s repo tables; pre-commit and CI fail while they are stale.

```yaml
agents:
  repos:
    - id: my-agent
      repo: owner/my-agent
      name: My Agent
      keywords: [my agent] # optional: news match terms; overrides name and repo name
```

## Secrets

Repository secrets (**Settings → Secrets and variables → Actions**); Actions provides `GITHUB_TOKEN`. Unset optional keys skip their source and the run continues.

| Secret | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Weekly writer (Claude Opus): Weekly Diff's article (~$0.80) and Trends' five calls. Each call's use and cost is in `llm-trace.json`. Without it: no Weekly Diff, and the run's model writes Trends |
| `OPENROUTER_API_KEY` | The scheduled run's fallback model provider (without it: no fallback, and an OpenCode outage aborts the run) |
| `TYPESAFE_API_KEY` | Jev judgments (without it: keyword fallbacks and no Trends Research) |
| `USA_GOV_API_KEY` | [api.data.gov](https://api.data.gov/signup/) key for Congress.gov and Regulations.gov |
| `PLURAL_API_KEY` | [Open States](https://open.pluralpolicy.com) key for US state bills |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Telegram notifications |
| `TEAMS_WEBHOOK_URL` | Power Automate Workflows webhook for the Teams card |
| `CLOUDFLARE_API_TOKEN` | `Deploy MCP` workflow only |

## LLM providers

| Provider | `LLM_PROVIDER` | Key | Default model | Override |
| --- | --- | --- | --- | --- |
| Anthropic | `anthropic` (default) | `ANTHROPIC_API_KEY` | `claude-sonnet-5-5` | `ANTHROPIC_MODEL` |
| OpenAI | `openai` | `OPENAI_API_KEY` | `gpt-4o` | `OPENAI_MODEL` |
| GitHub Copilot | `github-copilot` | `GITHUB_TOKEN` | `gpt-4o` | `GITHUB_COPILOT_MODEL` |
| OpenRouter | `openrouter` | `OPENROUTER_API_KEY` | `anthropic/claude-sonnet-5.5` | `OPENROUTER_MODEL` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-v4-flash` | `DEEPSEEK_MODEL` |
| Qwen | `qwen` | `DASHSCOPE_API_KEY` | `qwen-flash` | `QWEN_MODEL` |
| OpenCode Go | `opencode-go` | `OPENCODE_API_KEY` | `deepseek-v4.1-flash` | `OPENCODE_MODEL` |

`ANTHROPIC_BASE_URL`, `OPENAI_BASE_URL` and `DASHSCOPE_BASE_URL` override endpoints. The scheduled run uses `deepseek-v4.1-flash` on OpenCode Go with `OPENCODE_REASONING_EFFORT=high`; its workflow step trades the job's GitHub identity token for an OpenCode token, so no key is stored. A fork needs its own OpenCode service account (`client_id`) or another provider and key in both workflows. At least half the LLM calls failing aborts the run before publishing.

`LLM_FALLBACK_PROVIDER` (optional) names a second provider from the table, with its own key and model variables. It answers each call `LLM_PROVIDER` fails after its retries, and the rest of the run once that provider is down or has no key. The scheduled run falls back to the same model on OpenRouter (`deepseek/deepseek-v4.1-flash-1214`), billed per token. The run page shows a warning when it takes over.

## Running locally

```bash
pnpm install
export GITHUB_TOKEN=ghp_xxxxx
export ANTHROPIC_API_KEY=sk-ant-xxxxx   # or LLM_PROVIDER + its key
# export DIGEST_FOOTER_REPO=dboeter/daily-diff  # the repo the page footer links; omit for no footer
# export DIGEST_FORCE_WEEKLY=1           # build Trends and Weekly Diff on a non-Monday
pnpm start
```

Without `DIGEST_FORCE_WEEKLY`, the weekly pages are built on Mondays; Weekly Diff uses Claude Opus via `ANTHROPIC_API_KEY`. A local run writes reports and state under `digests/`; [CONTRIBUTING.md](../CONTRIBUTING.md#set-up) shows how to undo it.

### Publishing a local run

`pnpm start` never publishes. Set `DIGEST_FOOTER_REPO` for a run you may publish, so its pages carry the footer. Review the run with `git status digests/` and `git diff digests/`, then on an up-to-date `main`:

1. Commit all of `digests/`: the next run builds on the state files, so they belong with the pages.
2. Run `pnpm manifest`, commit `site/` and push. The push deploys the site.
3. Run `DIGEST_REPO=dboeter/daily-diff pnpm publish-issues`, which edits the day's issues or opens the missing ones.

The day's messages and issue cleanup come from the scheduled run, which builds nothing for a day whose folder is on `main` and delivers what is missing. To have them now, run the workflow with **deliver_only**. After a `pnpm notify` of your own, commit `digests/delivery-state.json`, or the next run sends the messages again.

## Schedule

The workflow cron is `7 0 * * *` (00:07 UTC); GitHub often starts runs 4.5–8 hours late. Report dates, digest folders and the Monday run use the UTC date.

**Actions → Daily Diff → Run workflow** regenerates a day; tick **force_weekly** to build Trends and Weekly Diff too. After a missed Monday, the weekly window reaches back to the previous Trends page (at most 14 days). A scheduled run builds nothing for a day whose `digests/YYYY-MM-DD` folder is already committed, so a late run opens no duplicate issues.

### When a delivery fails

The digest is saved before it is delivered, so no failed delivery needs a new digest. Open the failed run and choose **Re-run failed jobs**: the `deliver` job edits the issues, deploys the site and sends the messages a channel did not get yet. It always delivers the newest digest: re-running an older day's failed job does nothing for that day once the next one is saved. The run page names the day and what it has not reached. **Run workflow** with **deliver_only** does the same for the newest digest without an older run. Tick **send_again** to send Telegram and Teams a day they already got, for example after you built it again.
