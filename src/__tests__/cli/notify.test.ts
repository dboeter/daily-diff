import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import {
  bannerOf,
  buildDailyCard,
  buildDailyMessage,
  buildMessage,
  buildTeamsCard,
  feedbackUrl,
  resolvePagesUrl,
  sendTeams,
  sendTelegram,
} from "../../cli/notify.ts";
import type { BannerLine } from "../../security/banner.ts";
import type { ReportHighlights } from "../../reports/prompts-pages.ts";
import type { ComingUpEntry } from "../../reports/coming-up.ts";
import { DAILY_EDITION, REPORT_LABELS } from "../../core/strings.ts";

const BASE_URL = "https://example.com/radar";

describe("resolvePagesUrl", () => {
  const origPagesUrl = process.env["PAGES_URL"];
  const origGhaRepo = process.env["GITHUB_REPOSITORY"];

  afterEach(() => {
    if (origPagesUrl !== undefined) process.env["PAGES_URL"] = origPagesUrl;
    else delete process.env["PAGES_URL"];
    if (origGhaRepo !== undefined) process.env["GITHUB_REPOSITORY"] = origGhaRepo;
    else delete process.env["GITHUB_REPOSITORY"];
  });

  it("prioritizes explicit argument override", () => {
    process.env["PAGES_URL"] = "https://env.example.com/";
    process.env["GITHUB_REPOSITORY"] = "owner/repo";
    expect(resolvePagesUrl("https://override.example.com/")).toBe("https://override.example.com");
  });

  it("reads PAGES_URL environment variable when override is omitted", () => {
    delete process.env["GITHUB_REPOSITORY"];
    process.env["PAGES_URL"] = "https://env.example.com/";
    expect(resolvePagesUrl()).toBe("https://env.example.com");
  });

  it("derives GitHub Pages URL from GITHUB_REPOSITORY if PAGES_URL is not set", () => {
    delete process.env["PAGES_URL"];
    process.env["GITHUB_REPOSITORY"] = "octocat/hello-world";
    expect(resolvePagesUrl()).toBe("https://octocat.github.io/hello-world");
  });

  it("falls back to default URL when neither is set", () => {
    delete process.env["PAGES_URL"];
    delete process.env["GITHUB_REPOSITORY"];
    expect(resolvePagesUrl()).toBe("https://dboeter.github.io/daily-diff");
  });
});

describe("buildMessage", () => {
  const origPagesUrl = process.env["PAGES_URL"];

  afterEach(() => {
    if (origPagesUrl !== undefined) {
      process.env["PAGES_URL"] = origPagesUrl;
    } else {
      delete process.env["PAGES_URL"];
    }
  });

  it("lists both data pages, each with its mark and highlights", () => {
    const msg = buildMessage("2026-12-14", ["data-platforms", "data-stack"], BASE_URL, {
      "data-platforms": ["Snowflake retires a driver."],
      "data-stack": ["DuckDB 2.0 reads Iceberg."],
    });
    expect(msg).toContain(`🟨 <a href="${BASE_URL}/#2026-12-14/data-platforms">Data Platforms</a>`);
    expect(msg).toContain(`🟡 <a href="${BASE_URL}/#2026-12-14/data-stack">Data Stack</a>`);
    expect(msg.indexOf("Data Platforms")).toBeLessThan(msg.indexOf("Data Stack"));
    expect(msg).toContain("+ DuckDB 2.0 reads Iceberg.");
  });

  it("builds a daily message with report links", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents", "ai-models"], BASE_URL);
    expect(msg.split("\n")[0]).toBe("<b>daily diff</b> · 2026-03-09");
    expect(msg).toContain(`🟪 <a href="${BASE_URL}/#2026-03-09/ai-agents">AI Agents</a>`);
    expect(msg).toContain(`${BASE_URL}/#2026-03-09/ai-agents`);
    expect(msg).toContain("AI Agents");
    expect(msg).toContain(`${BASE_URL}/#2026-03-09/ai-models`);
    expect(msg).toContain("AI Models &amp; Labs");
  });

  it("escapes a report label in its link", () => {
    expect(buildMessage("2026-03-09", ["ai-models"], BASE_URL)).toContain(">AI Models &amp; Labs</a>");
  });

  it("includes Web UI and RSS links", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL);
    expect(msg).toContain(">Web UI</a>");
    expect(msg).toContain("RSS");
    expect(msg).toContain(`${BASE_URL}/feed.xml`);
  });

  it("strips trailing slash from pagesUrl", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL + "/");
    expect(msg).not.toContain("//feed.xml");
    expect(msg).toContain(`${BASE_URL}/feed.xml`);
  });

  it("includes highlights when provided", () => {
    const highlights: ReportHighlights = {
      "ai-agents": ["Claude Code releases v1.2.0", "Gemini CLI fixes streaming"],
      "ai-models": ["OpenClaw adds MCP support"],
    };
    const msg = buildMessage("2026-03-09", ["ai-agents", "ai-models"], BASE_URL, highlights);
    expect(msg).toContain("  + Claude Code releases v1.2.0");
    expect(msg).toContain("  + Gemini CLI fixes streaming");
    expect(msg).toContain("  + OpenClaw adds MCP support");
  });

  it("puts − before a highlight about something going away, + before the rest", () => {
    const highlights: ReportHighlights = { "data-platforms": ["− Snowflake retires X", "DuckDB 2.0 ships"] };
    const lines = buildMessage("2026-03-09", ["data-platforms"], BASE_URL, highlights).split("\n");
    expect(lines).toContain("  − Snowflake retires X");
    expect(lines).toContain("  + DuckDB 2.0 ships");
  });

  it("escapes HTML in highlights", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL, { "ai-agents": ["a <b> & c"] });
    expect(msg).toContain("+ a &lt;b&gt; &amp; c");
  });

  it("works without highlights (null)", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL, null);
    expect(msg).toContain("AI Agents");
    expect(msg).not.toMatch(/^ {2}[+−] /m);
  });

  it("works without highlights (undefined)", () => {
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL);
    expect(msg).toContain("AI Agents");
    expect(msg).not.toMatch(/^ {2}[+−] /m);
  });

  const entry = (n: number): ComingUpEntry => ({
    date: `2026-03-${String(10 + n).padStart(2, "0")}`,
    title: `Deadline ${n}`,
    link: `https://example.com/d?n=${n}&x=1`,
    source: "Calendar",
    page: "policy",
  });

  it("adds Coming up after the highlights, at most 5 entries", () => {
    const comingUp = [1, 2, 3, 4, 5, 6].map(entry);
    comingUp[0] = { ...comingUp[0]!, title: "AI Act <GPAI> rules" };
    const msg = buildMessage("2026-03-09", ["ai-agents"], BASE_URL, { "ai-agents": ["x"] }, comingUp);
    expect(msg).toContain("<b>Coming up</b>");
    expect(msg.indexOf("+ x")).toBeLessThan(msg.indexOf("Coming up"));
    expect(msg.indexOf("Coming up")).toBeLessThan(msg.indexOf(">Web UI</a>"));
    expect(msg).toContain(
      `• 2026-03-11 · <a href="https://example.com/d?n=1&amp;x=1">AI Act &lt;GPAI&gt; rules</a> (Data &amp; AI Policy)`,
    );
    expect(msg).toContain("Deadline 5");
    expect(msg).not.toContain("Deadline 6");
  });

  it("leaves Coming up out without entries", () => {
    expect(buildMessage("2026-03-09", ["ai-agents"], BASE_URL, null, [])).not.toContain("Coming up");
    expect(buildMessage("2026-03-09", ["ai-agents"], BASE_URL, null, null)).not.toContain("Coming up");
  });
});

describe("buildTeamsCard on a day before the page-id rename (2026-12-13)", () => {
  it("finds Data Platforms' highlights under its old id, and links the page by its id now", () => {
    const card = buildTeamsCard(
      "2026-12-12",
      { "ai-data": ["Old key."], "data-stack": ["Stack."] },
      BASE_URL,
    );
    const content = card.attachments[0]!.content;
    expect(JSON.stringify(content.body)).toContain("+ Old key.");
    expect(content.actions.map((a) => a.url)).toEqual([
      `${BASE_URL}/#2026-12-12/data-platforms`,
      `${BASE_URL}/#2026-12-12/data-stack`,
    ]);
  });
});

describe("buildTeamsCard", () => {
  const card = buildTeamsCard(
    "2026-10-17",
    {
      "ai-agents": ["Not a data page."],
      "data-platforms": ["Spark *4.1* drops `_legacy_` [API](x)", "- not a list"],
      "data-stack": ["DuckDB 2.0 reads Iceberg."],
    },
    BASE_URL,
  );
  const attachment = card.attachments[0]!;
  const texts = JSON.stringify(attachment.content.body);

  it("wraps one Adaptive Card in a message envelope", () => {
    expect(card.type).toBe("message");
    expect(card.attachments).toHaveLength(1);
    expect(attachment.contentType).toBe("application/vnd.microsoft.card.adaptive");
    expect(attachment.contentUrl).toBeNull();
    expect(attachment.content.type).toBe("AdaptiveCard");
    expect(attachment.content.version).toBe("1.2");
  });

  // The data report is two pages since 2026-12: both names, Data Platforms first, and no other page.
  it("shows the data report's name and the date", () => {
    expect(texts.indexOf(REPORT_LABELS["data-platforms"]!)).toBeGreaterThan(-1);
    expect(texts.indexOf(REPORT_LABELS["data-platforms"]!)).toBeLessThan(
      texts.indexOf(REPORT_LABELS["data-stack"]!),
    );
    expect(texts).toContain("2026-10-17");
    expect(texts).not.toContain("Not a data page");
  });

  it("puts highlights in plain-text runs, so Markdown in them is not parsed", () => {
    const runs = attachment.content.body
      .filter((b) => b.type === "RichTextBlock")
      .map((b) => (b as { inlines: { type: string; text: string }[] }).inlines[0]!);
    expect(runs.map((r) => r.type)).toEqual(["TextRun", "TextRun", "TextRun"]);
    expect(runs.map((r) => r.text)).toEqual([
      "+ Spark *4.1* drops `_legacy_` [API](x)",
      "+ - not a list",
      "+ DuckDB 2.0 reads Iceberg.",
    ]);
    expect(texts.indexOf("not a list")).toBeLessThan(texts.indexOf(REPORT_LABELS["data-stack"]!));
  });

  it("links the report on Pages", () => {
    expect(attachment.content.actions).toEqual([
      { type: "Action.OpenUrl", title: "Open Data Platforms", url: `${BASE_URL}/#2026-10-17/data-platforms` },
      { type: "Action.OpenUrl", title: "Open Data Stack", url: `${BASE_URL}/#2026-10-17/data-stack` },
    ]);
  });

  it("leaves out a data page without highlights (a skipped page)", () => {
    const one = buildTeamsCard("2026-10-17", { "data-stack": ["S."] }, BASE_URL).attachments[0]!.content;
    expect(JSON.stringify(one.body)).not.toContain(REPORT_LABELS["data-platforms"]!);
    expect(one.actions.map((a) => a.url)).toEqual([`${BASE_URL}/#2026-10-17/data-stack`]);
  });
});

describe("sendTelegram", () => {
  const dropped = () =>
    Object.assign(new TypeError("fetch failed"), {
      cause: Object.assign(new Error(), { code: "ETIMEDOUT" }),
    });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends again after a dropped connection and a 5xx", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(dropped())
      .mockResolvedValueOnce(new Response("bad gateway", { status: 502 }))
      .mockResolvedValueOnce(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await sendTelegram("hi", [0, 0, 0]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(log.mock.calls[0]![0]).toContain("fetch failed, ETIMEDOUT");
  });

  it("fails with the reason once its retries are used up", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.reject(dropped()));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendTelegram("hi", [0, 0])).rejects.toThrow("fetch failed, ETIMEDOUT");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry an answer that would fail again", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("chat not found", { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(sendTelegram("hi", [0, 0])).rejects.toThrow("Telegram API 400: chat not found");
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe("sendTeams", () => {
  const origWebhook = process.env["TEAMS_WEBHOOK_URL"];
  const origSummary = process.env["GITHUB_STEP_SUMMARY"];
  const highlights: ReportHighlights = { "data-platforms": ["Snowflake ships a thing."] };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    if (origWebhook !== undefined) process.env["TEAMS_WEBHOOK_URL"] = origWebhook;
    else delete process.env["TEAMS_WEBHOOK_URL"];
    if (origSummary !== undefined) process.env["GITHUB_STEP_SUMMARY"] = origSummary;
    else delete process.env["GITHUB_STEP_SUMMARY"];
  });

  it("does nothing when TEAMS_WEBHOOK_URL is unset", async () => {
    delete process.env["TEAMS_WEBHOOK_URL"];
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await sendTeams("2026-10-17", highlights);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not post when the data report has no highlights", async () => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-10-17", { "ai-agents": ["x"] });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("posts a day before the page-id rename whose only data highlights are under ai-data", async () => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-12-12", { "ai-data": ["Old key."] });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0]![1].body)).toContain("+ Old key.");
  });

  it("logs a non-2xx answer and writes a step-summary warning without throwing", async () => {
    const summary = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "teams-")), "summary.md");
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    process.env["GITHUB_STEP_SUMMARY"] = summary;
    const fetchMock = vi.fn().mockResolvedValue(new Response("bad card", { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendTeams("2026-10-17", highlights)).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(errorSpy).toHaveBeenCalled();
    expect(fs.readFileSync(summary, "utf-8")).toContain("**Teams notification failed** — HTTP 400: bad card");
  });
});

describe("sendTeams with one data page", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env["TEAMS_WEBHOOK_URL"];
  });

  it("posts when only Data Stack has highlights", async () => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-10-17", { "data-stack": ["DuckDB 2.0."] });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0]![1].body)).toContain("DuckDB 2.0.");
  });
});

const line = (over: Partial<BannerLine>): BannerLine => ({
  id: "hn:1",
  title: "CVE-2026-6460 in Postgres",
  url: "https://postgresql.org/support/security/CVE-2026-6460/",
  source: "postgresql.org",
  date: "2026-11-14",
  about: "data_tool",
  ...over,
});
const postgres = line({});
const character = line({
  id: "hn:2",
  title: "Character.ai auctions <21M> users' conversations",
  url: "https://chosun.com/x?a=1&b=2",
  source: "chosun.com",
  about: "ai_tool",
});
const claude = line({
  id: "hn:3",
  title: "Claude Code extension backdoored",
  url: "https://wiz.io/b",
  source: "wiz.io",
  about: "ai_lab",
});

describe("bannerOf", () => {
  it("reads highlights.json's banner lines and drops a malformed one", () => {
    expect(bannerOf({ "ai-agents": ["x"], banner: [postgres, { title: 1 }, character] })).toEqual([
      postgres,
      character,
    ]);
    expect(bannerOf({ "ai-agents": ["x"] })).toEqual([]);
    expect(bannerOf(null)).toEqual([]);
    expect(bannerOf({ banner: "nope" })).toEqual([]);
    const advised = line({ advice: "What to do: “Update.”" });
    expect(bannerOf({ banner: [advised, { ...postgres, advice: 1 }] })).toEqual([advised]);
  });
});

describe("buildMessage with banner lines", () => {
  it("shows every banner line once, above the reports, linked and escaped", () => {
    const lines = buildMessage("2026-11-14", ["ai-agents", "data-stack"], BASE_URL, {}, null, [
      postgres,
      character,
    ]).split("\n");
    const first = lines.findIndex((l) => l.startsWith("🚨 "));
    expect(first).toBe(2);
    expect(lines[first]).toBe(
      '🚨 <a href="https://postgresql.org/support/security/CVE-2026-6460/">CVE-2026-6460 in Postgres</a> · postgresql.org · 2026-11-14',
    );
    expect(lines[first + 1]).toBe(
      '🚨 <a href="https://chosun.com/x?a=1&amp;b=2">Character.ai auctions &lt;21M&gt; users\' conversations</a> · chosun.com · 2026-11-14',
    );
    expect(lines.findIndex((l) => l.includes(`#2026-11-14/ai-agents`))).toBeGreaterThan(first + 1);
    expect(lines.filter((l) => l.startsWith("🚨 "))).toHaveLength(2);
  });

  it("shows what to do under its line", () => {
    const text = buildMessage("2026-11-14", ["ai-agents"], BASE_URL, {}, null, [
      line({ advice: "What to do: “Update to <18.3>.”" }),
      character,
    ]);
    expect(text).toContain(
      '</a> · postgresql.org · 2026-11-14\nWhat to do: “Update to &lt;18.3&gt;.”\n🚨 <a href="https://chosun.com',
    );
  });

  it("is the message it was without banner lines", () => {
    expect(buildMessage("2026-11-14", ["ai-agents"], BASE_URL, {}, null, [])).toBe(
      buildMessage("2026-11-14", ["ai-agents"], BASE_URL, {}),
    );
  });
});

describe("buildTeamsCard with banner lines", () => {
  const content = (banner: BannerLine[], highlights: ReportHighlights = { "data-stack": ["DuckDB 2.0."] }) =>
    buildTeamsCard("2026-11-14", highlights, BASE_URL, banner).attachments[0]!.content;

  it("shows the lines about an AI lab or a data tool above the pages, each title a link", () => {
    const c = content([postgres, character, claude]);
    const banners = c.body.filter((b) => b.type === "RichTextBlock" && JSON.stringify(b).includes("🚨")) as {
      inlines: { text: string; selectAction?: { type: string; url: string } }[];
    }[];
    expect(banners.map((b) => b.inlines[1]!.text)).toEqual([
      "CVE-2026-6460 in Postgres",
      "Claude Code extension backdoored",
    ]);
    expect(banners[0]!.inlines[1]!.selectAction).toEqual({
      type: "Action.OpenUrl",
      url: "https://postgresql.org/support/security/CVE-2026-6460/",
    });
    expect(banners[0]!.inlines[2]!.text).toBe(" · postgresql.org · 2026-11-14");
    const texts = JSON.stringify(c.body);
    expect(texts).not.toContain("Character.ai");
    expect(texts.indexOf("🚨")).toBeLessThan(texts.indexOf(REPORT_LABELS["data-stack"]!));
  });

  it("shows what to do in a block of its own under its line", () => {
    const { body } = content([line({ advice: "What to do: “Update to 18.3.”" }), claude]);
    const at = body.findIndex((b) => JSON.stringify(b).includes("CVE-2026-6460 in Postgres"));
    expect(body[at + 1]).toEqual({
      type: "RichTextBlock",
      spacing: "None",
      inlines: [{ type: "TextRun", text: "What to do: “Update to 18.3.”" }],
    });
    expect(JSON.stringify(body[at + 2])).toContain("Claude Code extension backdoored");
  });

  it("is the card it was without banner lines", () => {
    expect(content([])).toEqual(content([character]));
  });

  it("builds a card on a day without a data report, opening the Overview", () => {
    const c = content([postgres], {});
    expect(JSON.stringify(c.body)).toContain("CVE-2026-6460 in Postgres");
    expect(JSON.stringify(c.body)).not.toContain(REPORT_LABELS["data-platforms"]!);
    expect(c.actions).toEqual([
      { type: "Action.OpenUrl", title: "Open the Overview", url: `${BASE_URL}/#2026-11-14` },
    ]);
  });
});

describe("sendTeams with banner lines", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env["TEAMS_WEBHOOK_URL"];
  });

  it("posts a banner on a day without a data report", async () => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-11-14", { "ai-agents": ["x"] }, [postgres]);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(String(fetchMock.mock.calls[0]![1].body)).toContain("CVE-2026-6460 in Postgres");
  });

  it("does not post for a banner line Teams does not carry alone", async () => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-11-14", {}, [character]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

const DAILY = `# Spark & friends

Azure [retires **Lakewatch**](https://x.example/a?b=1&c=2) on <date>,
with a [bad link](javascript:alert).

> 🚨 [Banner copy](https://b.example) · b.example

## Policy

- The *House* passed [a bill](#2026-12-16/policy).
`;
const ISSUE_URL = "https://github.com/owner/repo/issues/9";
/** The text Telegram counts. */
const visible = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&(amp|lt|gt|quot);/g, "x");
const paragraphs = (n: number) =>
  Array.from({ length: n }, (_, i) => `## S${i}\n\nP${i} ${"word & ".repeat(40)}[l](https://x.example/${i})`);

describe("buildDailyMessage", () => {
  it("shows the edition with its links under the banner, then the overview and the weekly reports", () => {
    const msg = buildDailyMessage("2026-12-21", DAILY, ["policy", "weekly", "trends"], BASE_URL, [character]);
    expect(msg?.split("\n\n")).toEqual([
      "<b>daily diff</b> · 2026-12-21\n<b>Spark &amp; friends</b>",
      `🚨 <a href="https://chosun.com/x?a=1&amp;b=2">Character.ai auctions &lt;21M&gt; users' conversations</a> · chosun.com · 2026-11-14`,
      'Azure <a href="https://x.example/a?b=1&amp;c=2">retires </a><a href="https://x.example/a?b=1&amp;c=2"><b>Lakewatch</b></a> on &lt;date&gt;, with a bad link.',
      "<b>Policy</b>",
      `• The <i>House</i> passed <a href="${BASE_URL}/#2026-12-16/policy">a bill</a>.`,
      `<a href="${BASE_URL}/#2026-12-21">All pages of the day</a>  ·  <a href="${BASE_URL}/#2026-12-21/weekly">Weekly Diff</a>  ·  <a href="${BASE_URL}/#2026-12-21/trends">Trends</a>  ·  <a href="${BASE_URL}/feed.xml">RSS</a>`,
    ]);
  });

  it("cuts a long edition after a whole paragraph and keeps the banner and the overview link", () => {
    const msg = buildDailyMessage("2026-12-16", paragraphs(40).join("\n\n"), [], BASE_URL, [postgres]) ?? "";
    expect(visible(msg).length).toBeLessThanOrEqual(4096);
    expect(visible(msg).length).toBeGreaterThan(3000);
    expect(msg).toContain("🚨 ");
    expect(msg).toContain(`<a href="${BASE_URL}/#2026-12-16">Read the rest and all pages</a>`);
    expect(msg.match(/<a /g)).toHaveLength(msg.match(/<\/a>/g)?.length ?? 0);
    expect(msg.split("\n\n").at(-2)).toMatch(/^P\d+ .*<\/a>$/);
  });

  it("ends with the question whether it was useful, linked to the edition's issue", () => {
    const msg = buildDailyMessage("2026-12-21", DAILY, [], BASE_URL, [], ISSUE_URL) ?? "";
    expect(msg.split("\n\n").at(-1)).toBe(
      `${DAILY_EDITION.feedback.question} <a href="${ISSUE_URL}">${DAILY_EDITION.feedback.link}</a>`,
    );
    expect(buildDailyMessage("2026-12-21", DAILY, [], BASE_URL)).not.toContain(
      DAILY_EDITION.feedback.question,
    );
  });

  it("is null without a paragraph that can be shown, so the caller falls back", () => {
    expect(buildDailyMessage("2026-12-16", "# Only a title\n\n## And a heading", [], BASE_URL)).toBeNull();
    expect(buildDailyMessage("2026-12-16", "x".repeat(5000), [], BASE_URL)).toBeNull();
  });
});

describe("buildDailyCard", () => {
  it("shows the edition in plain-text runs with links, under the lines Teams carries", () => {
    const content = buildDailyCard("2026-12-16", DAILY, BASE_URL, [postgres, character])?.attachments[0]
      ?.content;
    const body = JSON.stringify(content?.body);
    expect(body).toContain("CVE-2026-6460 in Postgres");
    expect(body).not.toContain("Character.ai");
    expect(body).not.toContain("Banner copy");
    expect(body).not.toContain("javascript:");
    expect(body.indexOf("🚨")).toBeLessThan(body.indexOf("Spark & friends"));
    expect(content?.body).toContainEqual(
      expect.objectContaining({
        type: "RichTextBlock",
        inlines: expect.arrayContaining([
          expect.objectContaining({
            text: "a bill",
            selectAction: { type: "Action.OpenUrl", url: `${BASE_URL}/#2026-12-16/policy` },
          }),
        ]),
      }),
    );
    expect(content?.actions).toEqual([
      { type: "Action.OpenUrl", title: "All pages of the day", url: `${BASE_URL}/#2026-12-16` },
    ]);
  });

  it("has a button to the edition's issue that asks whether it was useful", () => {
    const actions = buildDailyCard("2026-12-16", DAILY, BASE_URL, [], ISSUE_URL)?.attachments[0]?.content
      .actions;
    expect(actions?.[1]).toEqual({
      type: "Action.OpenUrl",
      title: `${DAILY_EDITION.feedback.question} ${DAILY_EDITION.feedback.link}`,
      url: ISSUE_URL,
    });
  });

  it("stays under the webhook's size limit", () => {
    const card = buildDailyCard("2026-12-16", paragraphs(200).join("\n\n"), BASE_URL, [postgres]);
    expect(Buffer.byteLength(JSON.stringify(card))).toBeLessThan(28_000);
    expect(card?.attachments[0]?.content.actions[0]?.title).toBe("Read the rest and all pages");
  });
});

describe("sendTeams with a daily edition", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env["TEAMS_WEBHOOK_URL"];
  });

  const sentBody = async (daily: string) => {
    process.env["TEAMS_WEBHOOK_URL"] = "https://teams.example.com/hook";
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "log").mockImplementation(() => {});
    await sendTeams("2026-12-16", { "data-stack": ["DuckDB 2.0."] }, [], daily);
    return String(fetchMock.mock.calls[0]?.[1].body);
  };

  it("posts the edition in place of the data pages' highlights", async () => {
    const body = await sentBody(DAILY);
    expect(body).toContain("Lakewatch");
    expect(body).not.toContain("DuckDB 2.0.");
  });

  it("posts the highlights when the edition has nothing to show", async () => {
    expect(await sentBody("# Only a title")).toContain("DuckDB 2.0.");
  });
});

describe("feedbackUrl", () => {
  const originalRepo = process.env["DIGEST_REPO"];

  beforeEach(() => {
    process.env["DIGEST_REPO"] = "owner/repo";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalRepo === undefined) delete process.env["DIGEST_REPO"];
    else process.env["DIGEST_REPO"] = originalRepo;
  });

  it("is the day's edition issue", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json([
        { number: 9, title: DAILY_EDITION.issueTitle("2026-12-21"), html_url: ISSUE_URL },
        { number: 8, title: DAILY_EDITION.issueTitle("2026-12-20"), html_url: "https://x.example/8" },
      ]),
    );
    expect(await feedbackUrl("2026-12-21")).toBe(ISSUE_URL);
  });

  it("is null when the search fails: the message goes out without the question", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("no", { status: 401 }));
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await feedbackUrl("2026-12-21")).toBeNull();
    expect(errors).toHaveBeenCalledOnce();
  });
});
