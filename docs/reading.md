# Reading the digest

The reports are Markdown files in [`digests/`](../digests/). The same files are published as GitHub Issues and served through the channels below.

## Web UI

**[dboeter.github.io/daily-diff](https://dboeter.github.io/daily-diff)** renders the Markdown files through GitHub Pages, in dark or light. Each day opens on an overview: the day's highlights, each linking the entry of its report it is based on (a release, lab post, model, vendor item, policy item, news item or Spotted row), and the dates coming up in the next 30 days. On a page, each Highlight links its entry the same way: a click scrolls the entry into view and marks it for a moment. An entry has its own address, `#<date>/<page>/<entry>`, to share; one with a page id from before the 2026-12-13 rename (`ai-data`, `ai-policy`) still opens it. A Highlight the code could not tie to an entry shows without a link. The pages of the day keep one fixed place in the page list (beside the page on a wide screen, under the day's bar on a phone), and the latest Weekly Diff and Trends pages are listed as their own group, **Latest weekly**.

## RSS feed

**[feed.xml](https://dboeter.github.io/daily-diff/feed.xml)** carries the latest 30 reports of every type. Each report also has its own feed, `feeds/<id>.xml` (e.g. [`feeds/data-platforms.xml`](https://dboeter.github.io/daily-diff/feeds/data-platforms.xml) for Data Platforms alone; a page renamed on 2026-12-13 also keeps its feed under its old id, listed in [reports.md](reports.md#archive)).

## Latest pages and llms.txt

**`latest/<id>.md`** always serves a report's newest edition, e.g. [`latest/data-platforms.md`](https://dboeter.github.io/daily-diff/latest/data-platforms.md), so a script or an AI client can fetch it without looking up the date first. A specific day is at `digests/YYYY-MM-DD/<id>.md`. The newest day's `highlights.json`, `talked-about.json` and `coming-up.json` are under `latest/` too.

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

With `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` set, each run sends a Telegram message with the day's security banner lines (🚨, a severe security event in AI or data tooling) above the reports, then every report with its highlights, then up to 5 Coming up items. With `TEAMS_WEBHOOK_URL` set, the highlights of both data pages, Data Platforms and Data Stack, go to a Teams channel as one Adaptive Card, under the banner lines about an AI lab (Anthropic, OpenAI, Google, their products included) or a data platform or tool; a skipped page is left out, and such a banner line sends the card on a day without data highlights. Either one unset is skipped silently.
