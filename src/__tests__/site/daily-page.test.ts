import fs from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  COMING_UP,
  DATA_REPORT,
  GOING_AWAY,
  MODELS_PAGE,
  nothingNew,
  POLICY_REPORT,
  SECTIONS,
  SPOTTED,
  STEALTH_SECTION,
} from "../../core/strings.ts";

// The daily pages' layout rules (site/daily.js): the part without a DOM.
const source = fs.readFileSync("site/daily.js", "utf8");
const html = fs.readFileSync("site/index.html", "utf8");
const page: {
  kind?: (name: string) => string;
  about?: RegExp;
  end?: (text: string, canCut: (i: number) => boolean) => number;
  sign?: (text: string) => { gone: boolean; text: string };
  goingAway?: string;
  redundant?: (title: string) => [number, number][];
  form?: (title: string, sentence: string, column?: string, missingStage?: boolean) => string;
} = {};
vm.runInNewContext(
  `const HIGHLIGHTS_HEADING = ${JSON.stringify(SECTIONS.highlights)};
const COMING_UP_HEADING = ${JSON.stringify(COMING_UP.heading)};
${source}
kind = sectionKind; about = ABOUT_LINE; end = headlineEnd; sign = splitSign; goingAway = GOING_AWAY;
redundant = redundantParts; form = summaryForm;`,
  page,
);
const split = (text: string, canCut: (i: number) => boolean = () => true) => {
  const at = page.end!(text, canCut);
  return at === -1 ? [text] : [text.slice(0, at), text.slice(at)];
};

describe("the page's scripts", () => {
  it("load daily.js first, and compile in the one scope they share", () => {
    const local = [...html.matchAll(/<script src="\.\/([\w-]+\.js)"><\/script>/g)].map((m) => m[1]!);
    expect(local).toContain("daily.js");
    expect(local).toContain("overview.js");
    const inline = /\n<script>\n([\s\S]*?)\n<\/script>/.exec(html);
    expect(html.indexOf('src="./daily.js"')).toBeLessThan(inline!.index);
    // A name declared in two of them is a SyntaxError that leaves the page blank.
    const all = [...local.map((f) => fs.readFileSync(`site/${f}`, "utf8")), inline![1]!].join("\n");
    expect(() => new vm.Script(all)).not.toThrow();
  });

  it("exposes raised fold limits and preserves H3 headings in addToc up to 28 headings", () => {
    expect(source).toContain("const UPDATES_SHOWN = 6;");
    expect(source).toContain("const PRODUCTS_SHOWN = 10;");
    expect(source).toContain("const STORIES_SHOWN = 8;");
    expect(html).toContain("if (listed.length > 16) listed = listed.filter((h) => h.tagName !== 'H4');");
    expect(html).toContain("if (listed.length > 28) listed = listed.filter((h) => h.tagName !== 'H3');");
  });
});

describe("a Highlight", () => {
  it("loses its going-away sign, the one the reports write, and nothing else", () => {
    expect(page.goingAway).toBe(GOING_AWAY.trim());
    expect(page.sign!("− Explorations is retired.")).toEqual({
      gone: true,
      text: "Explorations is retired.",
    });
    expect(page.sign!("Codex −5% tokens")).toEqual({ gone: false, text: "Codex −5% tokens" });
  });
});

describe("a vendor's title", () => {
  const tidy = (title: string) =>
    page.redundant!(title).reduceRight((t, [from, to]) => t.slice(0, from) + t.slice(to), title);

  it("is shown without what it says twice", () => {
    expect(tidy("The BigQuery Pipelines & Connections page is generally available ( GA ) (GA)")).toBe(
      "The BigQuery Pipelines & Connections page is generally available (GA)",
    );
    expect(tidy("Tables support the GEOGRAPHY data type ( Preview )")).toBe(
      "Tables support the GEOGRAPHY data type (Preview)",
    );
    expect(tidy("[Launched] Generally Available: Azure Database for PostgreSQL storage autogrow")).toBe(
      "Generally Available: Azure Database for PostgreSQL storage autogrow",
    );
    expect(tidy("DeepSeek: DeepSeek V4.1 Flash 1214")).toBe("DeepSeek V4.1 Flash 1214");
  });

  it("keeps every stage, status and qualification it states once", () => {
    for (const title of [
      "Upcoming breaking change: array_contains with a constant empty array will return NULL for a NULL value",
      "[In development] Azure Monitor pipeline",
      "[Launched] Azure Files vaulted backup",
      "[In preview] Generally Available: status disputed",
      "[Launched] Private Preview: status disputed",
      "UUIDv7 support (General availability)",
      "Custom constraints (Preview) for routines (GA)",
      "Anthropic: Claude Opus 5.5",
    ])
      expect(tidy(title), title).toBe(title);
  });

  it("gives way to its summary's first sentence when it does not say what happened", () => {
    const change =
      "Genie Agents now allow selecting a specific model per conversation and use an LLM judge to rate benchmark responses holistically.";
    for (const title of [
      "Genie Agents enhancements",
      "Upcoming change for Genie model selection",
      "Upcoming behavior changes for Delta table writes",
      "Databricks Runtime 19: December 14, 2026",
      "Tokenization policies (General availability)",
      "Starting January 31, 2027, the connector will no longer support the following fields",
    ])
      expect(page.form!(title, change), title).toBe("lead");
    for (const title of [
      "Twilio connector is available in Beta",
      "Zhipu AI GLM 5.2 is scheduled for retirement",
      "Upcoming change: 14-day default lifetime for personal access tokens and OAuth secrets",
      "Send Lakewatch alerts to Slack",
    ])
      expect(page.form!(title, change), title).toBe("folded");
  });

  it("explains short lab titles and policy items without a stage while preserving project names", () => {
    expect(page.form!("Meet Skydive", "OpenAI announced Skydive for Mac.", "Post")).toBe("lead");
    expect(page.form!("Data en AI in de zorg", "The ministry sent a letter.", "Item", true)).toBe("lead");
    expect(page.form!("DuckDB", "The release adds a new flag.", "Project")).toBe("folded");
  });

  it("keeps its place over an instruction or a sentence too long for a headline", () => {
    for (const sentence of [
      "Migrate any queries you want to keep before January 1, 2027: the query page is retired then.",
      "Recommended: rotate these tokens before February 25, 2027.",
      `Explorations ${"keeps results and ".repeat(12)}ends.`,
    ])
      expect(page.form!("Lakewatch Explorations", sentence), sentence).toBe("explained");
    expect(page.form!("Lakewatch Explorations", "Users can save results.")).toBe("lead");
  });
});

describe("a daily page's sections", () => {
  it("are placed by the headings the reports write", () => {
    expect(page.kind!(SECTIONS.highlights)).toBe("highlights");
    expect(page.kind!(DATA_REPORT.actionHeading)).toBe("action");
    for (const name of [DATA_REPORT.communityHeading, POLICY_REPORT.newsHeading, SPOTTED.heading])
      expect(page.kind!(name), name).toBe("community");
    expect(page.kind!(POLICY_REPORT.deadlinesHeading)).toBe("dates");
    for (const name of [DATA_REPORT.headings.databricks, MODELS_PAGE.labHeading, "A section of a later day"])
      expect(page.kind!(name), name).toBe("updates");
  });

  it("leave the lines about the run to About this digest, not a failed check", () => {
    for (const line of [
      nothingNew(["Agent tooling (herdr)", "Snowflake"]),
      "Quiet today: Delta Lake, delta-rs",
      MODELS_PAGE.noPosts,
      MODELS_PAGE.noModels,
      STEALTH_SECTION.none,
      "This digest is auto-generated by Daily Diff.",
    ])
      expect(page.about!.test(line), line).toBe(true);
    for (const line of [
      "Unavailable today: Codex",
      MODELS_PAGE.siteFailed("OpenAI"),
      STEALTH_SECTION.unavailable,
      "Also new: a note",
    ])
      expect(page.about!.test(line), line).toBe(false);
  });
});

describe("an update's headline", () => {
  const tail =
    " It also adds a setting for the interval, a log line for each retry and a command to clear the cache of a project.";

  it("is its first sentence, the rest its details", () => {
    expect(split(`Release: v2.1 fixes the gateway error on newer models.${tail}`)).toEqual([
      "Release: v2.1 fixes the gateway error on newer models.",
      tail,
    ]);
  });

  it("does not end at an abbreviation or a version", () => {
    expect(split(`The U.S. House passed the bill, vs. No. 2385 in v1.2 form.${tail}`)[0]).toBe(
      "The U.S. House passed the bill, vs. No. 2385 in v1.2 form.",
    );
  });

  it("is whole when the item is short", () => {
    expect(split("Release: v1 adds a flag. It is off by default.")).toHaveLength(1);
  });

  it("keeps a long sentence and its qualifications together", () => {
    const long =
      "Release: v7.9.0 removes autocomplete because Mistral is retiring Codestral on December 31, and enforces organization policy in VS Code, including managed approvals, provider credentials and telemetry.";
    expect(split(long)).toEqual([long]);
    const qualified = `Release: v8 turns the sandbox on for every project in the workspace by default${" and its children".repeat(5)}, but not on Windows.`;
    expect(split(qualified)).toEqual([qualified]);
  });

  it("does not divide a link or code, and loses no text", () => {
    const text = `Release: v3 drops the old option. Use the new one.${tail}`;
    const inCode = text.indexOf(" Use");
    const parts = split(text, (i) => i !== inCode);
    expect(parts[0]).toBe("Release: v3 drops the old option. Use the new one.");
    expect(parts.join("")).toBe(text);
  });
});
