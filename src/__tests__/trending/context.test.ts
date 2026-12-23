import { describe, it, expect } from "vitest";
import type { Candidate } from "../../reports/candidates.ts";
import { repoContext, withRepoContext } from "../../trending/context.ts";
import type { WeekDay } from "../../weekly/source.ts";

const DATE = "2026-12-21";
const item = (kind: Candidate["kind"], source: string, title: string, published: string): Candidate => ({
  page: "data-platforms",
  kind,
  source,
  title,
  url: `https://github.com/${source}/${title.replace(/\s/g, "-")}`,
  published,
  text: "",
});
/** A day whose page shows every candidate given. */
const day = (date: string, candidates: Candidate[], shown = candidates): WeekDay => ({
  date,
  candidates,
  pages: { "data-platforms": `## Releases\n\n${shown.map((c) => `- [${c.title}](${c.url})`).join("\n")}\n` },
});
const prose = (signal: string) =>
  `## Highlights\n\n- [u/cat](https://github.com/u/cat) rose.\n\n## Signals\n\n${signal}\n`;
const signal = "**[u/cat](https://github.com/U/Cat) sped up.** This suggests interest.";

describe("repoContext", () => {
  it("adds a dated line under the Signal that links the repository, and says when it was before the week", () => {
    const days = [
      day("2026-12-11", [item("release", "u/cat", "Cat 0.8.0", "2026-12-10T21:00:00Z")]),
      day("2026-12-16", [item("release", "u/cat", "Cat 0.8.1", "2026-12-15T09:00:00Z")]),
    ];
    const out = withRepoContext(prose(signal), repoContext(days, DATE), DATE);
    expect(out).toContain(
      `${signal}\n\nAlso in the digest: [Cat 0.8.1](https://github.com/u/cat/Cat-0.8.1), released 2026-12-15; ` +
        "[Cat 0.8.0](https://github.com/u/cat/Cat-0.8.0), released 2026-12-10, before these 7 days.",
    );
    // Highlights get none.
    expect(out.split("Also in the digest")).toHaveLength(2);
  });

  it("names an item once, under the first Signal that links its repository", () => {
    const days = [day("2026-12-16", [item("release", "u/cat", "Cat 0.8.1", "2026-12-15T09:00:00Z")])];
    const out = withRepoContext(prose(`${signal}\n\n${signal}`), repoContext(days, DATE), DATE);
    expect(out.split("Also in the digest")).toHaveLength(2);
  });

  it("leaves out an item the prose links itself", () => {
    const release = item("release", "u/cat", "Cat 0.8.1", "2026-12-15T09:00:00Z");
    const own = prose(`${signal} [Cat 0.8.1](${release.url}) came out on 15 December.`);
    expect(withRepoContext(own, repoContext([day("2026-12-16", [release])], DATE), DATE)).toBe(own);
  });

  it("gives each linked repository its newest item before any gets a second (2026-12-21)", () => {
    const days = [
      day("2026-12-17", [
        item("release", "u/cat", "Cat 0.8.0", "2026-12-10T00:00:00Z"),
        item("release", "o/meta", "Meta 2.1", "2026-12-16T00:00:00Z"),
        item("release", "o/meta", "Meta 2.0", "2026-12-15T00:00:00Z"),
      ]),
    ];
    const both = `${signal} [o/meta](https://github.com/o/meta) too.`;
    const line = withRepoContext(prose(both), repoContext(days, DATE), DATE).split("Also in the digest")[1]!;
    expect(line).toMatch(/Cat 0\.8\.0.*Meta 2\.1/);
    expect(line).not.toContain("Meta 2.0");
  });

  it("puts the line below the whole Signal, not between its paragraphs or list (2026-12-21)", () => {
    const days = [day("2026-12-16", [item("release", "u/cat", "Cat 0.8.1", "2026-12-15T09:00:00Z")])];
    const whole = `${signal} Others fell:\n\n- [c](https://c) fell.\n\nThis looks like one event.`;
    const next = "**[d](https://d) rose.** More.\n\nLittle moved in data tools.";
    const out = withRepoContext(prose(`${whole}\n\n${next}`), repoContext(days, DATE), DATE);
    expect(out).toContain(`${whole}\n\nAlso in the digest: [Cat 0.8.1]`);
    expect(out).toContain(next);
  });

  it("dates a hot issue by the day the digest showed it", () => {
    const days = [day("2026-12-15", [item("hot-issue", "u/cat", "It leaks", "2024-01-01T00:00:00Z")])];
    expect(withRepoContext(prose(signal), repoContext(days, DATE), DATE)).toContain(
      "a hot issue shown on 2026-12-15.",
    );
  });

  it("takes the same repository only, items a page showed, and nothing older than two weeks", () => {
    const hidden = item("release", "u/cat", "Hidden", "2026-12-16T00:00:00Z");
    const days = [
      day("2026-12-06", [item("release", "u/cat", "Old", "2026-12-05T00:00:00Z")]),
      day(
        "2026-12-16",
        [
          item("release", "other/cat", "Like name", "2026-12-16T00:00:00Z"),
          item("story", "u/cat", "A story", "2026-12-16T00:00:00Z"),
          hidden,
        ],
        [],
      ),
      day("2026-12-17", [item("release", "u/cat-cli", "Cli", "2026-12-16T00:00:00Z")]),
    ];
    expect(withRepoContext(prose(signal), repoContext(days, DATE), DATE)).toBe(prose(signal));
  });
});
