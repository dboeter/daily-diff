# Reading the digest

The reports are Markdown files in [`digests/`](../digests/). The same files are published as GitHub Issues and served through the channels below.

## Web UI

**[dboeter.github.io/daily-diff](https://dboeter.github.io/daily-diff)** renders the Markdown files through GitHub Pages, in dark or light. Each day opens with a short article that groups related developments across data, AI and policy. Follow its source links for details, open a topic page for full coverage, or check the calendar for the next 30 days. On archive days without an article or if the writer fails, the overview shows each page's highlights. On a page, each Highlight links its entry the same way: a click scrolls the entry into view and marks it for a moment. An entry has its own address, `#<date>/<page>/<entry>`, to share; one with a page id from before the 2026-12-13 rename (`ai-data`, `ai-policy`) still opens it. A Highlight the code could not tie to an entry shows without a link. The pages of the day keep one fixed place in the page list (beside the page on a wide screen, under the day's bar on a phone), and the latest Weekly Diff and Trends pages are listed as their own group, **Latest weekly**.

## RSS feed

**[feed.xml](https://dboeter.github.io/daily-diff/feed.xml)** carries the latest 30 entries. The morning edition gets one entry, and the Weekly Diff and Trends keep their own. Days without a morning edition have one entry per report. Each report also has its own feed, `feeds/<id>.xml` (e.g. [`feeds/data-platforms.xml`](https://dboeter.github.io/daily-diff/feeds/data-platforms.xml) for Data Platforms alone; a page renamed on 2026-12-13 also keeps its feed under its old id, listed in [reports.md](reports.md#archive)).

## Latest pages and llms.txt

**`latest/<id>.md`** always serves a report's newest edition, e.g. [`latest/data-platforms.md`](https://dboeter.github.io/daily-diff/latest/data-platforms.md), so a script or an AI client can fetch it without looking up the date first. A specific day is at `digests/YYYY-MM-DD/<id>.md`. When available, `latest/daily.md` holds the newest day's morning edition and `latest/daily.json` records its sources. The newest day's `highlights.json`, `talked-about.json` and `coming-up.json` are under `latest/` too.

**[llms.txt](https://dboeter.github.io/daily-diff/llms.txt)** lists those pages and JSON files, the feeds and the MCP server for an AI client, in the [llms.txt](https://llmstxt.org) format. It sits under `/daily-diff/`, not at the domain root, so a crawler that only checks the root does not find it.

## MCP server

**`https://daily-diff-mcp.dboeter.workers.dev`** is a [Model Context Protocol](https://modelcontextprotocol.io) server (a Cloudflare Worker in `mcp/`) that reads the reports from GitHub Pages. Add it to any client as an HTTP MCP server, e.g. `claude mcp add --transport http daily-diff https://daily-diff-mcp.dboeter.workers.dev`.

| Tool           | Description                                         |
| -------------- | --------------------------------------------------- |
| `list_reports` | List available dates and report types (last N days) |
| `get_latest`   | Fetch the most recent report of a given type        |
| `get_report`   | Fetch a specific report by date and type            |
| `search`       | Keyword search across recent reports                |

The `Deploy MCP` workflow deploys it on pushes to `main` that touch `mcp/`; new digests need no deploy. By hand: `cd mcp && pnpm install && pnpm run deploy` (not `pnpm deploy`, which is pnpm's workspace command).

## Telegram and Teams

Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for Telegram or `TEAMS_WEBHOOK_URL` for Teams. Both receive the morning edition with source links. Long editions end at a paragraph break with a link to continue reading. Telegram carries all severe security alerts and links to the day's weekly reports. Teams carries alerts about AI labs and data tools.

If the article is missing, Telegram sends page highlights and up to five upcoming dates. Teams falls back to Data Platforms and Data Stack highlights and skips days without data highlights or a relevant security alert.
