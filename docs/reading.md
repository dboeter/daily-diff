# Reading the digest

Reports are Markdown files in [`digests/`](../digests/), also published as GitHub Issues and served through the channels below.

## Web UI

**[dboeter.github.io/daily-diff](https://dboeter.github.io/daily-diff)** renders the Markdown through GitHub Pages in dark or light theme. Each day opens on the **Overview** with any active security banner and the short morning edition article when available: paragraphs link to matching entries on the full topic pages (`In <Page> →`), **Coming up** (next 7 days and 8–30 days) sits beside the main column on wide screens and below on small ones, and **Full coverage** lists the day's pages and folds **Also talked about** underneath. On days without an article, or when the writer fails, the overview groups each page's highlights by domain.

Topic pages keep concise summaries inline and fold long descriptions behind `Details`. Each Highlight links its entry: clicking scrolls the entry into view and marks it. An entry has a shareable address, `#<date>/<page>/<entry>`; old page ids from before 2026-12-13 (`ai-data`, `ai-policy`) still open. A Highlight with no code-linked entry shows without a link. **Trends** keeps subsection headings in the table of contents. The sidebar groups daily pages by area (`Data`, `AI`, `Policy`) with update counts and an amber dot for confirmed security alerts or imminent deadlines (from 2026-11-18), and lists the latest Weekly Diff and Trends pages under **Latest weekly**.

## RSS feed

**[feed.xml](https://dboeter.github.io/daily-diff/feed.xml)** carries the latest 30 entries: one morning edition per day when available, plus Weekly Diff and Trends. Days without an edition have one entry per report. Each report also has `feeds/<id>.xml` (e.g. [`feeds/data-platforms.xml`](https://dboeter.github.io/daily-diff/feeds/data-platforms.xml); renamed pages also keep their old id, listed in [reports.md](reports.md#archive)).

## Latest pages and llms.txt

The last line of the morning edition says how many sources answered and names the ones that did not. A page without news that day is named there too, so a missing page is never a silent failure.

**`latest/<id>.md`** always serves a report's newest edition (e.g. [`latest/data-platforms.md`](https://dboeter.github.io/daily-diff/latest/data-platforms.md)). A specific day is at `digests/YYYY-MM-DD/<id>.md`. When available, `latest/daily.md` holds the newest morning edition and `latest/daily.json` its sources; the newest `highlights.json`, `talked-about.json` and `coming-up.json` are also under `latest/`.

**[llms.txt](https://dboeter.github.io/daily-diff/llms.txt)** lists pages, JSON files, feeds and the MCP server for AI clients in [llms.txt](https://llmstxt.org) format. It sits under `/daily-diff/`, not at the domain root.

## MCP server

**`https://daily-diff-mcp.dboeter.workers.dev`** is an HTTP [Model Context Protocol](https://modelcontextprotocol.io) server (Cloudflare Worker in `mcp/`) that reads published reports from GitHub Pages. Add it with e.g. `claude mcp add --transport http daily-diff https://daily-diff-mcp.dboeter.workers.dev`.

| Tool | Description |
| --- | --- |
| `list_reports` | Available dates and report types (last N days) |
| `get_latest` | Latest report of a type |
| `get_report` | A report by date and type |
| `search` | Keyword search across recent reports |

The `Deploy MCP` workflow deploys on pushes to `main` touching `mcp/`; new digests need no deploy. By hand: `cd mcp && pnpm install && pnpm run deploy` (not `pnpm deploy`).

## Telegram and Teams

Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for Telegram or `TEAMS_WEBHOOK_URL` for Teams. Both receive the morning edition with source links; long editions end at a paragraph break with a link to continue. Telegram carries all severe security alerts and links to weekly reports; Teams carries alerts about AI labs and data tools. An alert quotes its source on who is affected and what to do.

Each message with an edition ends by asking whether it was useful and links to the edition's GitHub issue, where a 👍, a 👎 or a comment records the answer. `gh issue list --label daily --state all --json title,reactionGroups,comments` lists the answers.

Without an article, Telegram sends page highlights and up to five upcoming dates; Teams falls back to Data Platforms and Data Stack highlights and skips days without data highlights or a relevant alert.
