import { createHash } from "node:crypto";
import fs from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AskJev } from "../../core/jev.ts";
import { SECURITY } from "../../core/strings.ts";
import { withAdvice } from "../../security/advice.ts";
import type { BannerLine } from "../../security/banner.ts";

const DATE = "2026-12-22";

/** The three banner stories of December 2026: their pages of 27 December, cut to the parts that matter. */
const PAGES = JSON.parse(fs.readFileSync("src/__tests__/fixtures/security-articles.json", "utf8")) as Record<
  string,
  string
>;
const REDIS = "https://redis.io/blog/security-incident-redis-development-systems-122026/";
const JFROG = "https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/";
const PLUTO = "https://pluto.security/blog/ai-ides-zero-click-rce/";

const line = (url: string, title: string, over: Partial<BannerLine> = {}): BannerLine => ({
  id: `hn:${title.length}`,
  title,
  url,
  source: new URL(url).hostname,
  date: "2026-12-21",
  about: "data_tool",
  ...over,
});
const redis = line(REDIS, "Redis confirms breach: 8.4 MB of backups from 26 customer databases taken");
const jfrog = line(JFROG, "4k malicious agent skills on skills.sh deliver a Windows infostealer");
const pluto = line(PLUTO, "Cursor, Antigravity and Positron vulnerable to zero-click RCE on folder open");

const REPLACE_KEY =
  "If you install or update Redis from packages.redis.io, remove the old key and configure the replacement before your next install or update.";
const CHECK_SKILLS =
  "Removing a skill from a listing does not remove it from your machine, so check what you have installed.";
const MAY_BE_INFECTED =
  "But if you installed one of these skills before, your machine may still be infected.";
const READ_ELSEWHERE =
  "Until your editor ships the fix, opening a folder you don’t know can mean running it, so read unfamiliar repositories in a browser or a disposable VM instead.";

function serve(pages: Record<string, string>) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const html = pages[String(input)];
    return html === undefined
      ? new Response("", { status: 404 })
      : new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  });
}
afterEach(() => vi.restoreAllMocks());

type Options = Record<string, unknown>;
const optionsOf = (questions: object, id: string): Options =>
  (questions as Record<string, { criteria: Options } | undefined>)[id]?.criteria ?? {};
const textOf = (option: unknown): string =>
  typeof option === "object" && option !== null && "text" in option ? String(option.text) : "";
const picked = (choice: string) => ({ choice, confidence: 0.8, probabilities: { [choice]: 0.8 } });

/** A stub Jev that picks the option holding the wanted sentence, else `none`. */
const picks = (want: { affected?: string; step?: string }): AskJev =>
  vi.fn(async (_state, questions) => {
    const answer = (id: "affected" | "step") => {
      const hit = Object.entries(optionsOf(questions, id)).find(
        ([, option]) => textOf(option) && textOf(option) === want[id],
      );
      return picked(hit?.[0] ?? "none");
    };
    const asked = Object.keys(questions).filter((id) => id === "affected" || id === "step");
    return { model: "jev-test", answers: Object.fromEntries(asked.map((id) => [id, answer(id)])) };
  });

const opts = (ask: AskJev) => ({ apiKey: "k", cache: { items: {} }, dateStr: DATE, ask });

describe("withAdvice", () => {
  it.each([
    ["Redis", redis, REPLACE_KEY],
    ["JFrog", jfrog, CHECK_SKILLS],
    ["Pluto", pluto, READ_ELSEWHERE],
  ])("offers Jev the sentence of %s that says what to do", async (_name, item, sentence) => {
    serve(PAGES);
    const ask = picks({ step: sentence });
    const { lines } = await withAdvice([item], opts(ask));
    expect(lines[0]!.advice).toBe(SECURITY.step(sentence));
  });

  it("quotes who is affected before what to do", async () => {
    serve(PAGES);
    const ask = picks({ affected: MAY_BE_INFECTED, step: CHECK_SKILLS });
    const { lines } = await withAdvice([jfrog], opts(ask));
    expect(lines[0]!.advice).toBe(`${SECURITY.affected(MAY_BE_INFECTED)} ${SECURITY.step(CHECK_SKILLS)}`);
  });

  // 28 December: "Vulnerable in 3.34.14", about one of three editors, was picked at 0.12.
  it.each([
    [0.12, false],
    [0.299, false],
    [0.3, true],
  ])("quotes who is affected only when Jev is sure enough: %d", async (confidence, quoted) => {
    serve(PAGES);
    const sure = picks({ affected: MAY_BE_INFECTED, step: CHECK_SKILLS });
    const ask: AskJev = async (state, questions, key) => {
      const { model, answers } = await sure(state, questions, key);
      const { affected, step } = answers as Record<"affected" | "step", object>;
      return { model, answers: { affected: { ...affected, confidence }, step } };
    };
    const { lines } = await withAdvice([jfrog], opts(ask));
    expect(lines[0]!.advice).toBe(
      (quoted ? `${SECURITY.affected(MAY_BE_INFECTED)} ` : "") + SECURITY.step(CHECK_SKILLS),
    );
  });

  it("quotes a sentence that answers both questions once", async () => {
    serve(PAGES);
    const { lines } = await withAdvice([redis], opts(picks({ affected: REPLACE_KEY, step: REPLACE_KEY })));
    expect(lines[0]!.advice).toBe(SECURITY.step(REPLACE_KEY));
  });

  it("offers each sentence with its heading, and none from the menu or the footer", async () => {
    serve(PAGES);
    const seen: Options[] = [];
    const ask: AskJev = async (_state, questions) => {
      seen.push(optionsOf(questions, "step"));
      return { model: "jev-test", answers: { step: picked("none"), affected: picked("none") } };
    };
    await withAdvice([redis, jfrog], opts(ask));
    const [redisOptions, jfrogOptions] = seen.map((o) => Object.values(o));
    expect(jfrogOptions).toContainEqual({
      under: "Remediation",
      text: "Remove anything in your .agents, .claude and .cursor skill folders that was installed from a surge.sh host or from the repositories above.",
    });
    const redisTexts = redisOptions!.map(textOf);
    expect(redisTexts).toContain(REPLACE_KEY);
    expect(redisTexts.some((t) => t.includes("your browser") || t.includes("sales team"))).toBe(false);
  });

  it("says so when the source gives no step, without asking when no sentence could be one", async () => {
    const quiet = "https://example.com/quiet";
    serve({
      ...PAGES,
      [quiet]: "<title>A leak</title><article><p>A provider leaked 12 prompts in November.</p></article>",
    });
    const ask = picks({});
    const { lines } = await withAdvice([redis, line(quiet, "A provider leaked prompts")], opts(ask));
    expect(lines.map((l) => l.advice)).toEqual([SECURITY.noStep, SECURITY.noStep]);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("says the source could not be checked when its page or Jev does not answer", async () => {
    serve(PAGES);
    const gone = line("https://example.com/gone", "A page that answers 404");
    const failing: AskJev = async () => {
      throw new Error("HTTP 529");
    };
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { lines } = await withAdvice([gone, redis], opts(failing));
    expect(lines.map((l) => l.advice)).toEqual([SECURITY.unreadStep, SECURITY.unreadStep]);
  });

  it("does not throw on a link that is no URL", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken: BannerLine = { ...redis, url: "redis.io/incident" };
    const { lines } = await withAdvice([broken], opts(picks({})));
    expect(lines).toEqual([{ ...broken, advice: SECURITY.unreadStep }]);
  });

  it("keeps what an earlier run of the day showed when the page cannot be read again", async () => {
    serve({});
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const quoted = { ...redis, title: "Redis: a security incident", advice: SECURITY.step(REPLACE_KEY) };
    const unread = { ...jfrog, advice: SECURITY.unreadStep };
    const { lines } = await withAdvice([redis, jfrog, pluto], {
      ...opts(picks({})),
      published: [quoted, unread],
    });
    expect(lines).toEqual([quoted, unread, { ...pluto, advice: SECURITY.unreadStep }]);
  });

  it("keeps the page's own title when Jev does not answer", async () => {
    serve(PAGES);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const failing: AskJev = async () => {
      throw new Error("HTTP 529");
    };
    const wrong = line(JFROG, "99,999 malicious agent skills on skills.sh");
    const [kept] = (await withAdvice([wrong], opts(failing))).lines;
    expect(kept?.title).not.toContain("99,999");
    expect(kept?.advice).toBe(SECURITY.unreadStep);
  });

  // 28 December's alert linked a tweet: "enable JavaScript or switch to a supported browser" was the step on offer.
  it("does not take a script's empty page for the article", async () => {
    const tweet = line("https://twitter.com/a/status/1", "Engineer confirms a trojan in 3 desktop apps");
    serve({
      [tweet.url]:
        "<title>X</title><body><h1>JavaScript is not available.</h1><p>We’ve detected that JavaScript is disabled in this browser. " +
        "Please enable JavaScript or switch to a supported browser to continue using x.com.</p><p>Something went wrong, " +
        "but don’t fret — let’s give it another shot.</p></body>",
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ask = picks({});
    const { lines } = await withAdvice([tweet], opts(ask));
    expect(lines).toEqual([{ ...tweet, advice: SECURITY.unreadStep }]);
    expect(ask).not.toHaveBeenCalled();
  });

  it("takes no advice from the comments under a text post", async () => {
    const post = "https://news.ycombinator.com/item?id=1";
    const fetched = serve({
      [post]: "<body><div>You should remove the old key before your next install.</div></body>",
    });
    const { lines } = await withAdvice(
      [line(post, "Tell HN: a leak", { source: SECURITY.bannerPost("Hacker News") })],
      opts(picks({})),
    );
    expect(lines[0]!.advice).toBe(SECURITY.unreadStep);
    expect(fetched).not.toHaveBeenCalled();
  });

  // 22 December: the banner said "4k" and the morning edition "more than 8,000", on one event.
  it("takes the page's own title when the submitted one has a figure the page lacks", async () => {
    serve(PAGES);
    const { lines } = await withAdvice([redis, jfrog, pluto], opts(picks({})));
    expect(lines.map((l) => l.title)).toEqual([
      redis.title,
      "LeaderboardCoup - Massive skills.sh campaign uses 8,000+ “top rated” malicious skills to deliver a Windows infostealer",
      pluto.title,
    ]);
  });

  // 17 December: Redis' page has no heading of its own, and the alert read "… development systems | Redis".
  it("leaves the site's name out of the page's own title", async () => {
    const url = "https://redis.io/blog/incident";
    const page = (site: string) =>
      `<meta property="og:title" content="Security Incident: Redis development systems | Redis"/>${site}` +
      "<article><p>Development systems were accessed.</p></article>";
    const titleWith = async (site: string) => {
      serve({ [url]: page(site) });
      const { lines } = await withAdvice([line(url, "Redis breached, 99 systems")], opts(picks({})));
      return lines[0]!.title;
    };
    for (const name of ["Redis", "redis"]) {
      expect(await titleWith(`<meta property="og:site_name" content="${name}"/>`)).toBe(
        "Security Incident: Redis development systems",
      );
    }
    expect(await titleWith("")).toBe("Security Incident: Redis development systems | Redis");
  });

  it("reads 4k and 4,000 as one figure", async () => {
    const url = "https://example.com/skills";
    serve({ [url]: "<title>Skills</title><article><p>We found 4,000 malicious skills.</p></article>" });
    const { lines } = await withAdvice([line(url, "4k malicious skills")], opts(picks({})));
    expect(lines[0]!.title).toBe("4k malicious skills");
  });

  it("asks once a day: a re-run reads the saved answer, and a changed page or title is asked again", async () => {
    serve(PAGES);
    const ask = picks({ step: REPLACE_KEY });
    const first = await withAdvice([redis], opts(ask));
    const again = await withAdvice([redis], { ...opts(ask), cache: first.nextCache });
    expect(ask).toHaveBeenCalledTimes(1);
    expect(again.lines).toEqual(first.lines);

    serve({
      [REDIS]: PAGES[REDIS]!.replace(
        "<h2>Updates</h2>",
        "<h2>Updates</h2><p>You must update to 8.8.4 now.</p>",
      ),
    });
    await withAdvice([redis], { ...opts(ask), cache: first.nextCache });
    expect(ask).toHaveBeenCalledTimes(2);

    serve(PAGES);
    await withAdvice([{ ...redis, title: "Redis was breached" }], { ...opts(ask), cache: first.nextCache });
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("saves a pick with all that Jev was sent, the wording of the questions too", async () => {
    serve(PAGES);
    const sent: object[] = [];
    const pick = picks({ step: REPLACE_KEY });
    const ask: AskJev = async (state, questions, key) => {
      sent.push({ state, questions });
      return pick(state, questions, key);
    };
    const { nextCache } = await withAdvice([redis], opts(ask));
    expect(nextCache?.items[`${redis.id}#advice`]?.fingerprint).toBe(
      createHash("sha256").update(JSON.stringify(sent[0])).digest("hex").slice(0, 16),
    );
  });

  it("traces what was read and picked for a banner story only", async () => {
    serve(PAGES);
    const { traceFields } = await withAdvice([redis], opts(picks({ step: REPLACE_KEY })));
    expect(traceFields(redis.id)).toMatchObject({
      advice: { read: true, quoted: { affected: null, step: REPLACE_KEY }, decided: null },
    });
    expect(traceFields("hn:none")).toEqual({});
  });

  it("does nothing on a day without a banner", async () => {
    const fetched = serve(PAGES);
    const cache = { items: {} };
    const result = await withAdvice([], { ...opts(picks({})), cache });
    expect(result.lines).toEqual([]);
    expect(result.nextCache).toBe(cache);
    expect(fetched).not.toHaveBeenCalled();
  });
});
