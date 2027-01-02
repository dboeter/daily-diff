import { describe, expect, it } from "vitest";
import {
  buildCoverage,
  coverageLineOf,
  isCoverageLine,
  missingPages,
  sourceChecks,
  withCoverage,
  type SourceCheck,
} from "../../reports/coverage.ts";

const answered = (count: number): SourceCheck[] =>
  Array.from({ length: count }, (_, i) => ({ name: `Source ${i}`, page: "ai-agents", ok: true }));
const failed = (name: string, page?: SourceCheck["page"]): SourceCheck => ({ name, page, ok: false });

describe("buildCoverage", () => {
  it("tells a day on which everything answered from one on which a source did not", () => {
    expect(buildCoverage(answered(3), []).line).toBe("All 3 sources answered.");
    // 1 January: no policy page, and nothing said that two of its sources had failed.
    const checks = [...answered(2), failed("EUR-Lex", "policy"), failed("European Parliament", "policy")];
    const day = buildCoverage(checks, [
      { id: "data-stack", reason: "quiet" },
      { id: "policy", reason: "quiet" },
    ]);
    expect(day.line).toBe(
      "2 of 4 sources answered. Not checked: EUR-Lex, European Parliament (Data & AI Policy). " +
        "Nothing new: Data Stack. Nothing new in the sources that answered: Data & AI Policy.",
    );
    expect(day).toMatchObject({ answered: 2, total: 4, failed: [{ name: "EUR-Lex" }, { page: "policy" }] });
  });

  it("names a page that had items and could not be written", () => {
    expect(buildCoverage(answered(1), [{ id: "policy", reason: "not_written" }]).line).toBe(
      "All 1 sources answered. New items, but the page could not be written: Data & AI Policy.",
    );
  });

  it("names six failed sources at most, a page's together", () => {
    const checks = [
      failed("Hacker News"),
      ...[1, 2, 3, 4, 5, 6].map((n) => failed(`Feed ${n}`, "data-stack")),
      failed("dbt", "data-stack"),
    ];
    expect(buildCoverage(checks, []).line).toBe(
      "0 of 8 sources answered. Not checked: Hacker News; Feed 1, Feed 2, Feed 3, Feed 4, Feed 5 (Data Stack); 2 more.",
    );
  });
});

describe("sourceChecks", () => {
  const RUN: Parameters<typeof sourceChecks>[0] = {
    projects: [{ page: "ai-agents", fetches: [{ config: { name: "Codex" } }] }],
    labs: [{ site: "meta", fetchSuccess: true }],
    hasCatalog: true,
    stories: { hn: true, lobsters: true, devto: true },
    policy: { fetchSuccess: true, counts: { "EUR-Lex": 0 } },
    vendor: { fetchSuccess: true, counts: { Databricks: 3 } },
    community: { counts: { DuckDB: 2 }, pageOf: () => "data-stack" },
    advisoriesRead: true,
    securityJudged: true,
  };
  const namesOfFailed = (over: Partial<typeof RUN>) =>
    sourceChecks({ ...RUN, ...over }).flatMap((c) => (c.ok ? [] : [c.name]));

  it("counts a source that had nothing new as checked", () => {
    expect(namesOfFailed({})).toEqual([]);
    expect(sourceChecks(RUN)).toHaveLength(11);
  });

  it("finds each kind of failure", () => {
    expect(
      namesOfFailed({
        projects: [{ page: "ai-agents", fetches: [{ config: { name: "Codex" }, fetchFailed: true }] }],
        labs: [{ site: "meta", fetchSuccess: false }],
        hasCatalog: false,
        stories: { hn: false, lobsters: true, devto: true },
        policy: { fetchSuccess: true, counts: { "EUR-Lex": null, RDI: 1 } },
        community: { counts: { DuckDB: null }, pageOf: () => "data-stack" },
        advisoriesRead: false,
        securityJudged: false,
      }),
    ).toEqual([
      "Codex",
      "Meta AI",
      "OpenRouter",
      "EUR-Lex",
      "DuckDB",
      "Hacker News",
      "GitHub security advisories",
      "security alerts from community stories",
    ]);
  });

  it("counts a fetch that broke before it knew its sources as one failure", () => {
    expect(namesOfFailed({ policy: { fetchSuccess: false, counts: {} } })).toEqual([
      "every source of Data & AI Policy",
    ]);
  });
});

describe("a source that answered in part", () => {
  const RUN = {
    projects: [{ page: "ai-agents" as const, fetches: [{ config: { name: "Codex" }, issuesFailed: true }] }],
    labs: [{ site: "anthropic" as const, fetchSuccess: true, changelogFailed: true }],
    hasCatalog: true,
    stories: { hn: true, lobsters: true, devto: true },
    policy: { fetchSuccess: false, counts: { "EUR-Lex": 4 } },
    vendor: { fetchSuccess: true, counts: {} },
    community: { counts: {}, pageOf: () => "data-stack" as const },
    advisoriesRead: true,
    securityJudged: true,
  };

  it("is named: the issues of a project, the changelog of a lab, and the selection of a page whose feeds did answer", () => {
    const failures = sourceChecks(RUN).filter((c) => !c.ok);
    expect(failures.map((c) => c.name)).toEqual([
      "issues of Codex",
      "changelog of Anthropic",
      "the selection of new items",
    ]);
    expect(buildCoverage(sourceChecks(RUN), [{ id: "policy", reason: "quiet" }]).line).toContain(
      "the selection of new items (Data & AI Policy)",
    );
  });
});

describe("missingPages", () => {
  it("tells a quiet page from one whose items could not be written, and leaves the weekly pages out", () => {
    const saved = new Set(["ai-agents", "ai-models", "data-platforms"] as const);
    expect(missingPages(saved, { hasPolicyItems: true })).toEqual([
      { id: "data-stack", reason: "quiet" },
      { id: "policy", reason: "not_written" },
    ]);
    expect(missingPages(saved, { hasPolicyItems: false })).toContainEqual({ id: "policy", reason: "quiet" });
  });
});

describe("the line in an edition", () => {
  it("stands last and is told from a story", () => {
    const edition = withCoverage("# Title\n\nA story.\n", { line: "All 9 sources answered." });
    expect(edition).toBe("# Title\n\nA story.\n\n*All 9 sources answered.*\n");
    expect(edition.split("\n\n").map(isCoverageLine)).toEqual([false, false, true]);
  });

  it("is read from coverage.json, and missing from a malformed one", () => {
    expect(coverageLineOf({ line: "All 9 sources answered." })).toBe("All 9 sources answered.");
    expect([null, [], { line: 3 }, { line: "" }].map(coverageLineOf)).toEqual([null, null, null, null]);
  });
});
