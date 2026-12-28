import { describe, it, expect } from "vitest";
import { trendsFacts, type FactsGithubRow, type TrendsFactsInput } from "../../trending/facts.ts";

const DATE = "2026-12-21";
const PREVIOUS = "2026-12-14";
const repo = (
  fullName: string,
  gain: number | null,
  relative: number | null,
  before: number | null = null,
): FactsGithubRow => ({ fullName, url: `https://github.com/${fullName}`, gain, relative, before });
const app = (
  name: string,
  now: number,
  before: number | null,
  source: "OpenRouter" | "npm" = "OpenRouter",
) => ({
  name,
  url: `https://${name}.dev`,
  source,
  now,
  before,
});
const input = (over: Partial<TrendsFactsInput> = {}): TrendsFactsInput => ({
  date: DATE,
  previousDate: PREVIOUS,
  apps: [],
  tables: [],
  openrouter: { models: [], date: "" },
  hf: [],
  ...over,
});
const T = 1e12;

describe("trendsFacts: star gains", () => {
  it("gives a half's largest gain with its gain a week ago, its lead and its share", () => {
    const facts = trendsFacts(
      input({
        tables: [
          {
            title: "🧭 Quality",
            data: true,
            rows: [repo("u/catalog", 600, 0.2, 7), repo("d/duck", 200, 0.02)],
          },
        ],
      }),
    );
    expect(facts).toContain(
      "- Data tools: largest star gain: [u/catalog](https://github.com/u/catalog), +600 (+20%) stars in the 7 days to 2026-12-21, " +
        "against +7 in the 7 days to 2026-12-14; 3.0× the next largest, [d/duck](https://github.com/d/duck), +200; " +
        "75% of all stars gained by the projects compared there.",
    );
  });

  it("names the repos that gain at twice or half the pace, and none without an earlier figure", () => {
    const facts = trendsFacts(
      input({
        tables: [
          {
            title: "🧰 Harnesses",
            rows: [
              repo("a/lead", 9000, 0.1, 8900),
              repo("a/fast", 5000, 0.5, 2000),
              repo("a/slow", 1000, 0.1, 4000),
              repo("a/steady", 900, 0.1, 850),
              repo("a/small", 40, 0.1, 5),
              repo("a/unknown", 800, 0.1),
            ],
          },
        ],
      }),
    );
    expect(facts).toMatch(
      /gained more stars in the 7 days to 2026-12-21 than in the 7 days to 2026-12-14: \[a\/fast\]\([^)]*\), \+5,000 against \+2,000\.\n/,
    );
    expect(facts).toMatch(
      /gained fewer stars in the 7 days to 2026-12-21 than in the 7 days to 2026-12-14: \[a\/slow\]\([^)]*\), \+1,000 against \+4,000\.$/,
    );
    expect(facts).not.toMatch(/a\/(unknown|small|steady)/);
  });

  it("names the fastest growth with its window when that repo is not the largest gainer", () => {
    const facts = trendsFacts(
      input({ tables: [{ title: "A", rows: [repo("a/lead", 9000, 0.1), repo("a/small", 90, 0.9)] }] }),
    );
    expect(facts).toContain(
      "fastest growth of the projects listed in the 7 days to 2026-12-21: [a/small](https://github.com/a/small), +90 (+90%).",
    );
    expect(trendsFacts(input({ tables: [{ title: "A", rows: [repo("a/lead", 9000, 0.9)] }] }))).not.toContain(
      "fastest growth",
    );
  });

  it("marks a half where no project gained stars, and still names what slowed", () => {
    const rows = [repo("q/a", 0, 0, 400), repo("q/b", -3, -0.001)];
    expect(trendsFacts(input({ tables: [{ title: "Streaming", data: true, rows }] }))).toBe(
      "- Data tools: gained fewer stars in the 7 days to 2026-12-21 than in the 7 days to 2026-12-14: " +
        "[q/a](https://github.com/q/a), +0 against +400.\n" +
        "- QUIET: Data tools: no project compared there gained stars in the 7 days to 2026-12-21.",
    );
  });

  it("calls nothing quiet that holds a project whose gain was not measured", () => {
    const table = (...rows: FactsGithubRow[]) => [{ title: "🌊 Streaming", data: true, rows }];
    const unknown = repo("q/unknown", null, null);
    for (const known of [repo("q/a", 10, 0.001), repo("q/a", 0, 0)]) {
      expect(trendsFacts(input({ tables: table(known) }))).toContain("QUIET");
      expect(trendsFacts(input({ tables: table(known, unknown) }))).not.toContain("QUIET");
    }
    // Another group of the half, measured whole, is still quiet.
    const both = [...table(repo("q/a", 10, 0.001)), { title: "Catalogs", data: true, rows: [unknown] }];
    const facts = trendsFacts(input({ tables: both }));
    expect(facts).toContain("Streaming (largest gain in this group: [q/a]");
    expect(facts).not.toContain("the median project");
  });

  it("names a group without any gain in a half that has one", () => {
    const tables = [
      { title: "A", rows: [repo("a/a", 900, 0.1)] },
      { title: "🌊 Streaming", rows: [repo("s/a", 0, 0)] },
    ];
    expect(trendsFacts(input({ tables }))).toContain("Streaming (no project gained stars)");
  });

  it("keeps the agents' and the data tools' projects apart", () => {
    const facts = trendsFacts(
      input({
        tables: [
          { title: "A", rows: [repo("a/one", 900, 0.1), repo("a/two", 10, 0.2)] },
          { title: "D", rows: [repo("d/one", 300, 0.05), repo("d/two", 40, 0.3)], data: true },
        ],
      }),
    );
    for (const line of facts.split("\n"))
      expect(/a\/(one|two)/.test(line) && /d\/(one|two)/.test(line)).toBe(false);
  });

  it("marks a quiet half with its exceptions, or its largest gain, and a quiet group", () => {
    const quiet = [repo("q/a", 30, 0.002), repo("q/b", 20, 0.001), repo("q/c", 10, 0.001)];
    const one = trendsFacts(
      input({ tables: [{ title: "🌊 Streaming", data: true, rows: [...quiet, repo("q/up", 90, 0.2)] }] }),
    );
    expect(one).toMatch(
      /QUIET: Data tools: the median project's stars grew 0.2% in the 7 days to 2026-12-21; of the projects listed, only these grew 5% or more: \[q\/up\]/,
    );
    const none = trendsFacts(input({ tables: [{ title: "🌊 Streaming", data: true, rows: quiet }] }));
    expect(none).toMatch(/none of the projects listed grew 5% or more; largest gain: \[q\/a\]/);
    expect(none).toMatch(
      /Also groups where little moved \(.*never "elsewhere"\): Streaming \(largest gain in this group: \[q\/a\]\([^)]*\), \+30\)/,
    );
    expect(trendsFacts(input({ tables: [{ title: "A", rows: [repo("b/a", 900, 0.2)] }] }))).not.toContain(
      "QUIET",
    );
  });

  it("counts a project left off the page for a small gain, and never names it", () => {
    const off = (...of: Parameters<typeof repo>): FactsGithubRow => ({ ...repo(...of), unlisted: true });
    const small = [off("slow/tiny", 40, 0.04, 2), off("slow/drop", 5, 0.002, 300)];
    const facts = trendsFacts(
      input({
        tables: [
          { title: "Engines", data: true, rows: [repo("d/big", 400, 0.01), ...small] },
          { title: "🌊 Streaming", data: true, rows: [off("slow/flink", 9, 0.0003)] },
        ],
      }),
    );
    expect(facts).not.toContain("slow/");
    expect(facts).toContain("[d/big](https://github.com/d/big), +400 (+1%) stars");
    expect(facts).toContain("; 88% of all stars gained by the projects compared there.");
    expect(facts).toContain("the median project's stars grew 0.6%");
    expect(facts).toContain("Streaming (no project gained 50 stars)");
    expect(facts).toContain(
      "- Data tools: the page leaves out the projects compared there that gained fewer than 50 stars",
    );
    // A half with nothing else on the page.
    expect(trendsFacts(input({ tables: [{ title: "Engines", data: true, rows: small }] }))).toBe(
      "- QUIET: Data tools: no project compared there gained 50 stars in the 7 days to 2026-12-21.",
    );
  });

  it("carries no row numbers or row counts, which the prose would repeat", () => {
    const facts = trendsFacts(
      input({ tables: [{ title: "A", rows: [repo("a/a", 900, 0.1), repo("a/b", 90, 0.4)] }] }),
    );
    expect(facts).not.toMatch(/\brow \d|\d rows|category table/);
  });

  it("says when the previous page's 7 days overlap this page's, and skips the note at 7 days", () => {
    const tables = [{ title: "A", rows: [repo("a/a", 900, 0.1, 500)] }];
    expect(trendsFacts(input({ tables, previousDate: "2026-12-17" }))).toMatch(
      /^- .*page of 2026-12-17: its 7 days and this page's share 3 days/,
    );
    expect(trendsFacts(input({ tables }))).not.toContain("share 3 days");
    // A missed Monday: the older page's own dates stand in the fact.
    expect(trendsFacts(input({ tables, previousDate: "2026-12-07" }))).toContain(
      "against +500 in the 7 days to 2026-12-07",
    );
  });
});

describe("trendsFacts: apps", () => {
  it("lists what grew, fell and stayed, and how the gap between the two largest changed", () => {
    const facts = trendsFacts(
      input({
        apps: [
          app("cc", 15.88 * T, 20.74 * T),
          app("hermes", 14.71 * T, 12.57 * T),
          app("claw", 1.791 * T, 1.79 * T),
          app("new", T, null),
        ],
      }),
    );
    expect(facts).toContain(
      "tokens in the 7 days to 2026-12-14 → in the 7 days to 2026-12-21: grew: [hermes](https://hermes.dev) 12.57T → 14.71T (+17%); fell: [cc](https://cc.dev) 20.74T → 15.88T (-23%); about the same: [claw]",
    );
    expect(facts).toContain(
      "[cc](https://cc.dev) is ahead of [hermes](https://hermes.dev) by 1.17T in the 7 days to 2026-12-21; the same gap was 8.17T in the 7 days to 2026-12-14.",
    );
    expect(facts).toContain("never call one of them the largest on OpenRouter");
  });

  // The regenerated page of 2026-12-14 called Kilo Code "the one followed tool that lost tokens":
  // three of the nine tools had no earlier figure, and the facts did not say so.
  it("names the tools without an earlier figure apart from the compared ones", () => {
    const apps = [app("cc", 5 * T, 4 * T), app("codex", 2 * T, null), app("goose", 3 * T, null)];
    const lines = trendsFacts(input({ apps })).split("\n");
    expect(lines.find((l) => l.includes("grew: "))).not.toMatch(/codex|goose/);
    expect(lines).toContainEqual(
      expect.stringContaining(
        "without a figure for their tokens in the 7 days to 2026-12-14: [goose](https://goose.dev), [codex](https://codex.dev). Whether they grew or fell is not known",
      ),
    );
    expect(trendsFacts(input({ apps: apps.slice(0, 1) }))).not.toContain("without a figure");
  });

  it("says when the order turned, and gives no gap when one of the two has no earlier figure", () => {
    expect(trendsFacts(input({ apps: [app("b", 5 * T, 3 * T), app("a", 4 * T, 6 * T)] }))).toContain(
      "[b](https://b.dev) is ahead of [a](https://a.dev) by 1.00T in the 7 days to 2026-12-21; [a](https://a.dev) was ahead by 3.00T in the 7 days to 2026-12-14.",
    );
    expect(trendsFacts(input({ apps: [app("b", 5 * T, null), app("a", 4 * T, 6 * T)] }))).not.toContain(
      "ahead",
    );
  });

  it("never mixes tokens and downloads, and says nothing without a previous page", () => {
    const apps = [app("a", 5 * T, 4 * T), app("p", 20_549, 10_000, "npm")];
    const facts = trendsFacts(input({ apps }));
    expect(facts).toContain("npm tools with figures, downloads");
    for (const line of facts.split("\n")) expect(line.includes("[a]") && line.includes("[p]")).toBe(false);
    expect(trendsFacts({ ...input({ apps }), previousDate: undefined })).toBe("");
  });
});

describe("trendsFacts: models", () => {
  const now = [
    { slug: "ds/new", tokens: 110 * T },
    { slug: "ds/old", tokens: 50 * T },
    { slug: "z/up", tokens: 20 * T },
    ...["b", "c", "d", "e"].map((s) => ({ slug: `x/${s}`, tokens: 5 * T })),
    { slug: "m/down", tokens: 0 },
  ];
  const before = [
    { slug: "ds/old", tokens: 84 * T },
    { slug: "m/down", tokens: 40 * T },
    ...["b", "c", "d", "e"].map((s) => ({ slug: `x/${s}`, tokens: 6 * T })),
    { slug: "g/gone", tokens: 6 * T },
    { slug: "z/up", tokens: 6 * T },
  ];

  it("states the provider's share now and before, its new model beside its older one, moves and departures", () => {
    const facts = trendsFacts(
      input({
        openrouter: { models: now, date: "2026-12-20", previous: { date: "2026-12-13", models: before } },
      }),
    );
    expect(facts).toContain("one day's snapshot, on 2026-12-20; the previous one is of 2026-12-13");
    expect(facts).toContain(
      "ds's models hold 80% of the tokens of the models listed on 2026-12-20, against 53% on 2026-12-13.",
    );
    expect(facts).toContain(
      "all listed models together, tokens on 2026-12-13 → on 2026-12-20: 160.00T → 200.00T; without ds's models: 76.00T → 40.00T; 6.00T of the earlier figure is of models no longer listed, which are not necessarily less used.",
    );
    expect(facts).toContain(
      "ds, on 2026-12-13 → on 2026-12-20: newly listed: [ds/new](https://openrouter.ai/ds/new) at 110.00T; all its listed models together: 84.00T → 160.00T.",
    );
    expect(facts).toContain(
      "up five places or more, on 2026-12-13 → on 2026-12-20: [z/up](https://openrouter.ai/z/up) #8 → #3.",
    );
    expect(facts).toContain('never "for the first time"): [ds/new]');
    expect(facts).toContain("down five places or more, on 2026-12-13 → on 2026-12-20: [m/down]");
    expect(facts).toContain(
      "listed on 2026-12-13, no longer on 2026-12-20: [g/gone](https://openrouter.ai/g/gone) (6.00T then).",
    );
  });

  it("states the token change of every model listed both times, moved or not, and of the most used", () => {
    const facts = trendsFacts(
      input({
        openrouter: {
          models: [
            { slug: "a/top", tokens: 83.79 * T },
            { slug: "z/steady", tokens: 9.17 * T },
            { slug: "n/new", tokens: 2 * T },
          ],
          date: "2026-12-20",
          previous: {
            date: "2026-12-13",
            models: [
              { slug: "a/top", tokens: 71.72 * T },
              { slug: "z/steady", tokens: 14.72 * T },
            ],
          },
        },
      }),
    );
    expect(facts).toContain(
      "the most used on 2026-12-20 is [a/top](https://openrouter.ai/a/top), 83.79T tokens, against 71.72T on 2026-12-13, 9.1×",
    );
    expect(facts).toContain(
      "OpenRouter models listed both times, tokens on 2026-12-13 → on 2026-12-20: grew: [a/top](https://openrouter.ai/a/top) 71.72T → 83.79T (+17%); " +
        "fell: [z/steady](https://openrouter.ai/z/steady) 14.72T → 9.17T (-38%).",
    );
  });

  it("compares no provider with 0% when the earlier snapshot listed none of its models", () => {
    const facts = trendsFacts(
      input({
        openrouter: {
          models: [
            { slug: "n/new", tokens: 9 * T },
            { slug: "a/old", tokens: 4 * T },
          ],
          date: "2026-12-20",
          previous: { date: "2026-12-13", models: [{ slug: "a/old", tokens: 5 * T }] },
        },
      }),
    );
    expect(facts).toContain("n's models hold 69% of the tokens of the models listed on 2026-12-20.");
    expect(facts).not.toMatch(/against|\b0%|0\.00T/);
  });

  it("groups slugs without a provider prefix under that name", () => {
    const models = [{ slug: "auto", tokens: 5 * T }];
    expect(trendsFacts(input({ openrouter: { models, date: "2026-12-20" } }))).toContain(
      "no provider prefix's models hold 100%",
    );
  });

  it("gives this snapshot only without an earlier one, and no ratio against 0 tokens", () => {
    const facts = trendsFacts(
      input({
        openrouter: {
          models: [
            { slug: "~ds/a", tokens: 5 * T },
            { slug: "ds/b", tokens: 0 },
          ],
          date: "2026-12-20",
        },
      }),
    );
    expect(facts).toContain("ds's models hold 100% of the tokens of the models listed on 2026-12-20.");
    expect(facts).not.toMatch(/Infinity|×|previous/);
  });
});

describe("trendsFacts: Hugging Face", () => {
  it("marks likes and downloads as totals and splits new from returning models", () => {
    const facts = trendsFacts(
      input({
        hf: [
          { id: "a/n", url: "https://h/n", returning: false },
          { id: "a/r", url: "https://h/r", returning: true },
        ],
      }),
    );
    expect(facts).toContain("neither is a gain");
    expect(facts).toContain("on the page of 2026-12-21, not on the page of 2026-12-14: [a/n](https://h/n).");
    expect(facts).toContain("on the pages of 2026-12-14 and 2026-12-21: [a/r](https://h/r).");
  });

  it("is empty without rows", () => {
    expect(trendsFacts(input())).toBe("");
  });
});
