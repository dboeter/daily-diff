import { describe, it, expect } from "vitest";
import type { Candidate } from "../../reports/candidates.ts";
import { trendsNews } from "../../trending/news.ts";
import type { WeekDay } from "../../weekly/source.ts";

const DATE = "2026-12-21";
const FACTS =
  "- [u/cat](https://github.com/u/cat), +9; [pi](https://pi.dev/) 1T → 2T; [Claude Code](https://claude.ai/code) 2T; [@m/agent](https://npm/@m/agent) 5; " +
  "[deepseek/deepseek-v4.1-flash-20261214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-20261214) 3T.";
let n = 0;
const item = (kind: Candidate["kind"], source: string, title: string, day = "2026-12-16", text = "") =>
  ({
    page: "ai-models",
    kind,
    source,
    title,
    url: `https://x/${n++}`,
    published: `${day}T09:00:00Z`,
    text,
  }) as Candidate;
const news = (...candidates: Candidate[]) => {
  const pages = {
    "ai-models": `## New\n\n${candidates.map((c) => `- [${c.title}](${c.url})`).join("\n")}\n`,
  };
  const days: WeekDay[] = [{ date: "2026-12-17", candidates, pages }];
  return trendsNews(days, DATE, FACTS);
};

describe("trendsNews", () => {
  it("gives a maker's item with its date and text, and a story by its title only", () => {
    const release = item("release", "u/cat", "Cat 2", "2026-12-10", "Adds\n a  planner.");
    const story = item(
      "story",
      "Hacker News",
      "New DeepSeek V4.1 Flash beats all",
      "2026-12-16",
      "Its own text",
    );
    expect(news(release, story)).toBe(
      `- 2026-12-16 · story on Hacker News: [New DeepSeek V4.1 Flash beats all](${story.url})\n` +
        `- 2026-12-10, before these 7 days · release: [Cat 2](${release.url}) — Adds a planner.`,
    );
  });

  it("matches a repository exactly and a name whole, and a short name only where a release opens with it", () => {
    expect(news(item("release", "o/cat", "Other 2"), item("story", "Dev.to", "My agent and a pi"))).toBe("");
    expect(news(item("story", "Dev.to", "DeepSeek V4.1 Flashcards"), item("model", "Z", "DeepSeek V4"))).toBe(
      "",
    );
    // A fork's release under the same name.
    expect(news(item("release", "o/cat-fork", "Cat 3.0"))).toBe("");
    expect(news(item("release", "earendil/pi", "pi v2.1"))).toContain("[pi v2.1]");
    expect(news(item("hot-issue", "o/x", "Claude Code breaks x"))).toBe("");
  });

  it("keeps three items of one name, the maker's before a story, and nothing older than two weeks", () => {
    const releases = ["12", "13", "14"].map((d) =>
      item("release", "a/cc", `Claude Code v${d}`, `2026-12-${d}`),
    );
    const out = news(...releases, item("story", "Dev.to", "Claude Code tips", "2026-12-16"));
    expect(out.match(/Claude Code v\d+/g)).toEqual(["Claude Code v14", "Claude Code v13", "Claude Code v12"]);
    expect(out).not.toContain("tips");
    expect(news(item("release", "u/cat", "Cat 1", "2026-12-01"))).toBe("");
  });

  it("dates an issue by the day the digest showed it, and leaves policy items out", () => {
    expect(news(item("hot-issue", "u/cat", "It leaks", "2024-01-01"))).toContain(
      "- 2026-12-17 · issue reported at u/cat: [It leaks]",
    );
    expect(news(item("policy-item", "EU", "Claude Code guidance"))).toBe("");
  });
});
