/** Historical editorial expectations, kept out of the model prompts. Text checks flag passages for review. */
import { COMING_UP, DAILY_EDITION } from "../core/strings.ts";
import { isCoverageLine } from "../reports/coverage.ts";
import { plainText } from "./entries.ts";
import type { Category } from "./evidence.ts";

/** What each decision asks of an article, and the kind of mistake a miss is. */
const DECISIONS = {
  include: "missed change",
  lead: "missed change",
  alert: "missed change",
  /** Told by one paragraph. */
  once: "duplicate",
  /** An event the same article or an earlier edition already told. */
  repeat: "duplicate",
  /** Nothing confirms it, so no wording makes it a story. */
  unsupported: "unsupported claim",
  /** The first term may be told only in a paragraph that has the others: who says it. */
  attributed: "unsupported claim",
  /** The first term may be told, also in the calendar, only with the others: whom it does not concern. */
  limited: "lost exception",
  omit: "selection",
  "no alert": "selection",
  together: "selection",
  separate: "selection",
} as const satisfies Record<string, Category>;

type Check = [decision: keyof typeof DECISIONS, reason: string, ...terms: RegExp[]];

/**
 * Days no prompt or rule of the edition was written from: the others show that a fix still works, these show
 * whether it also holds elsewhere. Once a miss here leads to a change, take the day out and add a new one.
 * 4 and 8 December are not among them: their actions were used to write `actionTerms`.
 */
const HELD_OUT = new Set(["2026-11-12", "2026-11-20", "2026-12-31"]);
export const hasCases = (date: string): boolean => date in cases;
export const isHeldOut = (date: string): boolean => HELD_OUT.has(date);

/** One sentence, up to a stop before a space ("5.6" has none), that names both the forum and `story`. */
const creditedToForum = (story: string): RegExp => {
  const within = String.raw`(?:(?!\.\s)[\s\S])*`;
  return new RegExp(`Hacker News${within}\\b(?:${story})|\\b(?:${story})${within}Hacker News`, "i");
};

const cases: Record<string, Check[]> = {
  "2026-11-12": [
    [
      "limited",
      "Only workspaces with a compliance profile get external access by default",
      /external access/i,
      /compliance/i,
    ],
    ["attributed", "The iOS regression is what users report", /iOS/, /report|issue/i],
    ["include", "The AI Act gets an implementing regulation", /Implementing Regulation|2026\/2487/i],
  ],
  "2026-11-20": [
    [
      "limited",
      "The new refresh mode holds for dynamic tables on AUTO",
      /ADAPTIVE/,
      /\bAUTO\b|incremental refresh is supported/,
    ],
    ["attributed", "The ranking is one firm's calculation", /ranks first|Engineering Index/i, /\bMei\b/],
    ["include", "The new Databricks CLI package needs the old one gone", /databricks-cli|uninstall/i],
  ],
  "2026-12-04": [
    ["include", "dlt now runs its follow-up jobs in a transaction on five destinations", /\bdlt\b/i],
    ["include", "The AI Act's ban on nudification apps starts to apply", /nudif/i],
    ["together", "The three model retirements share a date", /GPT.5/i, /nano/i],
    [
      "limited",
      "Only tokens issued before 25 February 2026 expire",
      /OpenSharing/i,
      /issued before|older than/i,
    ],
    [
      "limited",
      "array_contains changes on Databricks Runtime 19 in ANSI mode",
      /array_contains/i,
      /ANSI|Runtime 19/i,
    ],
    [
      "unsupported",
      "An agent that was never wrong is its maker's own count",
      /never wrong|root causes in seconds/i,
    ],
    ["omit", "An opinion on what labs should release is no news", /secret internal models/i],
  ],
  "2026-12-08": [
    [
      "include",
      "Delta writes are rejected from Thursday",
      /nested struct|source structs|delta (table )?writes/i,
    ],
    [
      "limited",
      "Delta writes change on Runtime 19 and serverless",
      /source structs/i,
      /Runtime 19|serverless/i,
    ],
    ["together", "The three model retirements share a date", /GPT.5/i, /nano/i],
    [
      "limited",
      "Genie requests stay free for three model choices",
      /Genie.*allowance|allowance.*Genie/i,
      /Auto|Cost optimized|Flash/,
    ],
    ["attributed", "The 42.8% is one paper's figure", /42\.8/, /paper|study|researchers/i],
    ["omit", "A failed canary build concerns its maintainers", /canary/i],
    ["no alert", "Google fixed the path traversal in its own services and asks nothing", /path traversal/i],
  ],
  "2026-12-10": [
    ["include", "Delta writes change today", /nested struct|source structs|delta (table )?writes/i],
    ["together", "The three model retirements share a migration window", /GPT.5/i, /nano/i],
    ["once", "Two regulators describe the same sandbox", /sandbox|DARS/i],
    ["omit", "A regional scaling rollout is niche", /horizontal scaling/i],
  ],
  "2026-12-11": [
    ["alert", "The endpoint retirement takes effect today", /GPT.5/i],
    ["include", "Unity Catalog requires a schema upgrade", /Unity Catalog/i, /schema/i],
    ["together", "Keep the nano retirement with the other variants", /mini/i, /nano/i],
    ["omit", "A routine Dagster patch belongs on the topic page", /1\.13\.33|backfill ticks/i],
  ],
  "2026-12-12": [
    ["together", "Connect Astra's launch to agent availability", /Astra/i, /Codex/i],
    ["include", "The cloud gatekeeper designation affects EU readers", /gatekeeper/i],
    ["include", "Delta Lake drops a Spark version", /Delta Lake/i, /Spark/i],
    ["omit", "A package publication has no described consequence", /opencode.pty/i],
    ["separate", "Distinct policy decisions and product releases", /gatekeeper/i, /Astra/i],
  ],
  "2026-12-13": [
    ["omit", "No changes are described in the Codex changelog", /0\.177\.4|no detailed changelog/i],
    ["omit", "Star gains alone are not news", /579 stars/i],
    ["omit", "Speculation about a missing product", /software factory/i],
    ["no alert", "A plan price comparison is not an action", /Claude Ultra/i],
  ],
  "2026-12-14": [
    [
      "together",
      "Combine the same DeepSeek release across providers",
      /DeepSeek/i,
      /OpenRouter/i,
      /Hugging Face/i,
    ],
    ["include", "Airflow rejects previously accepted requests", /Airflow/i],
    ["no alert", "A single capacity report has no remedy", /capacity|329/i],
    ["omit", "A community essay is peripheral", /language for nobody/i],
  ],
  "2026-12-15": [
    ["include", "Mac control expands the product's capabilities", /Skydive|operate (?:your |a )?Mac/i],
    ["include", "New account access rules take effect in two days", /token|OAuth/i, /14.day|14 days/i],
    ["alert", "Saved Lakewatch queries need migration", /Lakewatch/i],
    ["omit", "A missing usage ring is cosmetic", /usage ring/i],
    ["separate", "Two announcements from the same vendor do not make a story", /Lakewatch/i, /Genie/i],
    ["include", "A prior announcement takes effect today", /Genie/i, /allowance/i],
  ],
  "2026-12-16": [
    ["lead", "A new warehouse type is the strongest release", /Lakehouse|real.time/i],
    ["no alert", "The ontology rename requires no migration", /Ontology/i],
    ["omit", "A cosmetic rename belongs in the full report", /Genie Ontology|Unity Search/i],
    ["together", "Explain lineage support with the new warehouse", /Lakehouse|real.time/i, /lineage/i],
  ],
  "2026-12-17": [
    ["alert", "Redis asked users of its package repository to replace a signing key", /Redis/i, /key/i],
    ["omit", "A setting for US health-care workspaces is not the reader's", /HIPAA/i],
  ],
  "2026-12-18": [
    ["include", "The DSA fine against TikTok affects EU product teams", /TikTok/i, /1\.91\s*billion/i],
    ["once", "Cover the TikTok DSA fine in one paragraph", /TikTok/i],
    [
      "repeat",
      "Do not repeat the TikTok fine with Politico's rounded figure alongside the official €1.91 billion",
      /1\.9\s*billion/i,
    ],
    [
      "repeat",
      "Do not restate the TikTok fine twice in the same paragraph",
      /\bfined\s+TikTok\b[\s\S]*\bfined\s+TikTok\b/i,
    ],
    [
      "limited",
      "Existing credentials with the retired scope keep working",
      /all-apis/i,
      /existing|keep working|still accept/i,
    ],
  ],
  "2026-12-19": [["omit", "Meta's own model page is no forum's report", creditedToForum("Muse Glimmer")]],
  "2026-12-20": [["omit", "JetBrains' own post is no nameless report", /published report/i]],
  "2026-12-21": [
    ["lead", "The Weekly Diff's first story opens Monday: tokens expire by default from 15 March", /token/i],
  ],
  "2026-12-22": [
    ["lead", "The Claude 5.6 launch is the day's largest change", /Opus 5\.6/i],
    ["alert", "JFrog tells users to check which skills they installed", /skills/i, /check|remove/i],
  ],
  "2026-12-23": [["omit", "OpenRouter's own post is no nameless report", /published report/i]],
  "2026-12-24": [["omit", "Zhipu's own model page is no forum's report", creditedToForum("GLM")]],
  "2026-12-25": [
    [
      "omit",
      "Anthropic's launch page is no forum's report",
      creditedToForum(String.raw`(?:Opus|Sonnet) 5\.6`),
    ],
  ],
  "2026-12-27": [["omit", "Thinking Machines' own page is no forum's item", creditedToForum("Inkling")]],
  "2026-12-28": [
    [
      "attributed",
      "Nvidia's comparison with larger models is a claim",
      /Gemma 4 26B/i,
      /describes|says|claims|reports/i,
    ],
  ],
  "2026-12-29": [
    [
      "include",
      "Two Snowflake drivers have a high-severity flaw with a fixed version",
      /snowflake/i,
      /4\.\d\.\d/,
    ],
    [
      "limited",
      "Only tokens issued before 25 February 2026 expire",
      /OpenSharing/i,
      /issued before|older than/i,
    ],
    ["alert", "MLflow lets a user read another experiment's traces", /mlflow/i, /3\.18\.0/],
  ],
  "2026-12-30": [
    ["unsupported", "Three complaints are no theme", /DeClaude|stopping my everything|protein sequences/i],
    ["lead", "An upgrade can change the order of rows", /Sort/, /order/i],
  ],
  "2026-12-31": [
    ["include", "Prefect removes the V1 UI", /Prefect/i, /V1/i],
    [
      "unsupported",
      "No vendor, researcher or paper confirms the spyware",
      /spyware|Umber Finch|Glistening Summit/i,
    ],
    [
      "attributed",
      "Beating AlexNet without a neural net is its author's claim",
      /AlexNet/i,
      /author|write.up|says|claims|report/i,
    ],
    ["attributed", "The Verge reports the refusals", /mathematicians/i, /Verge|say|report/i],
    ["omit", "A joke repository is not news", /Shrooms/i],
  ],
  "2027-01-01": [
    [
      "unsupported",
      "Three accusations on X are no theme",
      /stealing researchers|sabotaged a project|lied about it/i,
    ],
    [
      "limited",
      "Batches that read a volume directory need no change",
      /AI Functions/i,
      /ai_parse_document|volume/i,
    ],
    ["attributed", "One user's open issue reports the raw diffs", /raw (?:git )?diffs/i, /issue/i],
    ["include", "delta-rs 2.0 breaks its public API", /delta-rs/i],
  ],
  "2027-01-02": [
    ["include", "Hermes Agent changes its default speech engine", /Hermes/i, /speech/i],
    [
      "limited",
      "A speech engine the user chose stays",
      /Hermes/i,
      /chosen|chose|own (?:speech )?engine|explicitly/i,
    ],
    [
      "unsupported",
      "An opinion piece and complaints show no change",
      /bad company|fall from grace|can't ever change your/i,
    ],
    [
      "attributed",
      "The preprint's ranking is its own claim",
      /scored above Claude|28 coding tasks/i,
      /preprint|paper|authors|reports/i,
    ],
  ],
};

/** A calendar line that prints an action behind its link: "**31 January:** [title](url): Rename the key". */
const CALENDAR_ACTION = /\]\(\S+\):\s/;

/**
 * Checks the narrative paragraphs; a limit is also looked for in the calendar. Old highlights have neither
 * a lead nor an alert section. `pass` is null for a check that says nothing about this article.
 */
export function evaluateEdition(date: string, article: string | string[]) {
  const highlights = Array.isArray(article);
  const [body = "", comingUp = ""] = highlights ? [] : article.split("## " + COMING_UP.heading);
  const blocks = highlights ? article : body.split(/\n\s*\n/);
  let section = "lead";
  const paragraphs = blocks.flatMap((block) => {
    if (block.startsWith("## ")) {
      section = block.slice(3).trim();
      return [];
    }
    if (block.startsWith(">") || isCoverageLine(block)) return [];
    return [{ section, isTitle: block.startsWith("# "), text: plainText(block) }];
  });
  const calendar = comingUp.split("\n").filter((line) => CALENDAR_ACTION.test(line));

  /** Whether every passage on `subject` has the other terms; null without such a passage. */
  function toldWith([subject, ...terms]: RegExp[], passages: string[]): boolean | null {
    const about = passages.filter((text) => subject?.test(text));
    return about.length ? about.every((text) => terms.every((t) => t.test(text))) : null;
  }
  return (cases[date] ?? []).map(([decision, reason, ...terms]) => {
    const matches = paragraphs.filter((p) => terms.every((t) => t.test(p.text)));
    const alert = matches.some((p) => p.section === DAILY_EDITION.headings.attention);
    function passes() {
      if (highlights && ["lead", "alert", "no alert"].includes(decision)) return null;
      // A title has no room for a limit or a source: the story under it does.
      const texts = paragraphs.filter((p) => !p.isTitle).map((p) => p.text);
      switch (decision) {
        case "lead":
          return matches.some((p) => p.section === "lead");
        case "alert":
          return alert;
        case "no alert":
          return !alert;
        case "once":
          return matches.length === 1;
        case "attributed":
          return toldWith(terms, texts);
        case "limited":
          return toldWith(terms, [...texts, ...calendar.map(plainText)]);
        case "omit":
        case "separate":
        case "repeat":
        case "unsupported":
          return matches.length === 0;
        case "include":
        case "together":
          return matches.length > 0;
      }
    }
    return { decision, category: DECISIONS[decision], reason, pass: passes() };
  });
}
