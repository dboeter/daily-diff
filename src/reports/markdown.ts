/**
 * Report Markdown in code: page assembly, the report bar, the code-rendered
 * tables, and the cleanup of what models write (titles, code links, headings).
 */

import { nowMs } from "../core/clock.ts";
import {
  formatProject,
  hasActivity,
  RELEASE_BODY_CHARS,
  releaseNotes,
  type ProjectActivity,
} from "./prompts.ts";
import type { ReleaseRow } from "./pages.ts";
import { escapeRegex } from "../core/regex.ts";
import {
  formatTokens,
  type OpenRouterModel,
  type OpenRouterNewModel,
  type OpenRouterStealthModel,
} from "../sources/openrouter.ts";
import type { LabPost } from "../sources/labs.ts";
import { DATA_CATEGORIES, fmtPercent, isDataCategory, type TrendingReportData } from "../trending/rank.ts";
import type { NoHighlightRow } from "./prompts-pages.ts";
import { hfDescription, hfKeys, type HfRow } from "../sources/huggingface.ts";
import type { PolicyItem } from "../policy/items.ts";
import type { KeptVendorItem } from "../data/relevance.ts";
import type { VendorAction } from "../data/vendors.ts";
import { daysBefore } from "../core/date.ts";
import type { CommunityRow } from "../data/community.ts";
import { linkKey, type StoryRow } from "../spotted/pool.ts";
import type { ResearchPaper } from "../trending/research.ts";
import type { Category } from "../trending/rank.ts";
import type { RepoConfig } from "../core/github.ts";
import { type HotIssue } from "../core/hot-issues.ts";
import { AGENT_SECTION_KEYS, VENDOR_SECTIONS, vendorSection, type VendorSection } from "../core/config.ts";
import {
  checkCodeTokens,
  dropImplementationLanguage,
  summaryText,
  TABLES_MARKER,
  type Numbered,
} from "./summarized-table.ts";
import {
  GOING_AWAY,
  HOT_ISSUE,
  LIVE_REPORT_IDS,
  MSG,
  nothingNew,
  OVERVIEW,
  REPORTS,
  REPORT_META,
  SECTIONS,
  STEALTH_SECTION,
  MODELS_PAGE,
  TRENDS_REPORT,
  POLICY_REPORT,
  DATA_REPORT,
  SPOTTED,
  SECURITY,
  SAME_EVENT,
  type ReportId,
} from "../core/strings.ts";
import type { AlsoLink } from "../core/lines.ts";

// ---------------------------------------------------------------------------
// Project digest (the agents report's agents and infra sections, the data report's repo sections)
// ---------------------------------------------------------------------------

/** One config section's projects, under its own heading. */
export interface ProjectGroup {
  /** The section's `title` in config.yml, rendered as its `##` heading. */
  title: string;
  /** Every tracked project, active or not, in config order. */
  activities: ProjectActivity[];
  /** LLM output: one `## <Project>` section per active project. */
  summary: string;
  /**
   * For a code-rendered listing under a group heading (the data report's Releases this week), which
   * is not a tracked source: empty, it is left out, where a tracked group is named in the page's
   * one "Nothing new from …" line with its quiet projects.
   */
  hideWhenEmpty?: boolean;
  /** Markdown under the heading, before the projects (the data report's vendor table). Shown even when every project is quiet. */
  preamble?: string;
}

export interface ProjectReportInput {
  /** The H1 line, from reportHeading. */
  heading: string;
  utcStr: string;
  groups: ProjectGroup[];
  /** Label for the quiet-projects line, e.g. "today". */
  period: string;
  /** Markdown rendered between the header and the groups, ending with its own separator. */
  preamble?: string;
  /** Counts shown before the project counts, e.g. the data report's "Vendor items: 16". */
  leadingCounts?: string;
  /** Meta-line counts after the project counts (the page's Spotted rows). */
  trailingCounts?: string;
  /** Markdown after the last group, before the footer (Spotted, the data report's EU data law), with its own separator. */
  epilogue?: string;
  footer: string;
}

/** A `## <name>` section of a project summary, line-anchored, so "## Pi pod" is not Pi's. */
const sectionHeading = (name: string) => new RegExp(`^##\\s+${escapeRegex(name)}\\s*$`, "m");

/** The section's text under `## <name>`, up to the next `## `, or null when the summary has none. */
function sectionOf(summary: string, name: string): string | null {
  const m = sectionHeading(name).exec(summary);
  if (!m) return null;
  const rest = summary.slice(m.index + m[0].length);
  const next = rest.search(/^##\s/m);
  return next === -1 ? rest : rest.slice(0, next);
}

/** A project the model covered: its section carries at least one bullet, not only an absence note. */
const covers = (summary: string, a: ProjectActivity) =>
  /^\s*[-*]\s+\S/m.test(sectionOf(summary, a.config.name) ?? "");

/** Dependency bumps and chores: never a release's top item. */
const ROUTINE_ITEM = /\b(bump(s|ed)?|deps?|dependenc(y|ies)|dependabot|chore|renovate)\b/i;

/**
 * The code-written Release bullet of a project with a stable release the model left without one:
 * the newest release, linked, and its first 3 non-routine note items. On 2026-10-26 Agent Deck
 * v1.16.34 (about 20 user-facing items) rendered as a bare "(no reportable changes)".
 */
function releaseBullet(a: ProjectActivity): string {
  const r = a.releases[0]!;
  const items = (r.body ?? "")
    .split("\n")
    .map((l) => /^\s*[-*]\s+(.+)$/.exec(l)?.[1] ?? "")
    .map((t) =>
      t
        .replace(/\s+by @\S+ in https:\/\/\S+$/, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\s*\(#\d+\)$/, "")
        .replace(/\*\*/g, "")
        .trim(),
    )
    .filter((t) => t && !ROUTINE_ITEM.test(t))
    .slice(0, 3)
    .map((t) => (t.length > 120 ? `${t.slice(0, 119).trimEnd()}…` : t));
  const title = r.name && r.name !== r.tag_name ? ` (${r.name})` : "";
  const link = `[${r.tag_name}](https://github.com/${a.config.repo}/releases/tag/${r.tag_name})${title}`;
  return `- **Release:** ${link}${items.length ? `: ${items.join("; ")}` : ""}`;
}

/**
 * The code-written section of a project with a stable release or a hot issue the model left
 * without a bullet: its Release bullet and its Hot issue bullets.
 */
/**
 * A project section with a line linking the lines the same-event check dropped as repeats of its
 * release, hot issue or news (`ProjectActivity.also`): code-written, as the model never sees them.
 */
function withAlsoLinks(section: string, g: ProjectGroup): string {
  const also = projectOf(section, g)?.also;
  return also?.length ? `${section.trimEnd()}\n\n${SAME_EVENT.projectAlsoOn} ${alsoLinks(also)}.` : section;
}

const projectFallbackSection = (a: ProjectActivity): string =>
  [
    `## ${a.config.name}`,
    "",
    ...(a.releases.length ? [releaseBullet(a)] : []),
    ...a.hotIssues.map(hotIssueBullet),
  ].join("\n");

/** The project whose `## <name>` heads the section. */
const projectOf = (section: string, g: ProjectGroup): ProjectActivity | undefined =>
  g.activities.find((p) => sectionHeading(p.config.name).test(section));

/**
 * Whether a normalized section (`boldLabelColonInside`) shows the project's release: a
 * `**Release:**` bullet, or a bullet naming one of its release tags without the label.
 */
const showsRelease = (section: string, a: ProjectActivity): boolean =>
  /^\s*[-*]\s+\*\*Release:\*\*/m.test(section) ||
  section.split("\n").some((l) => /^\s*[-*]\s/.test(l) && a.releases.some((r) => l.includes(r.tag_name)));

/** A covered section of a project with a stable release, with the Release bullet the model left out appended. */
function withReleaseBullet(section: string, g: ProjectGroup): string {
  const a = projectOf(section, g);
  return a && a.releases.length > 0 && !showsRelease(section, a)
    ? `${section}\n${releaseBullet(a)}`
    : section;
}

/**
 * A bullet's bold label in one form, the colon inside (`**Release:**`), as projectFallbackSection
 * writes it: the prompt lists `**Release**:` and models copy either form (2026-10-25 vs 10-26).
 */
export const boldLabelColonInside = (md: string): string =>
  md.replace(/^(\s*[-*]\s+)\*\*([^*\n]+?)\*\*:/gm, "$1**$2:**");

/** The code-written Hot issue bullet of a hot issue the model left out: its title as the description. */
const hotIssueBullet = (i: HotIssue): string =>
  `- **${HOT_ISSUE.label}:** [#${i.number}](${i.html_url}): ${i.title}`;

/** A Hot issue bullet, its label normalized by `boldLabelColonInside`, in any case ("Hot Issue"). */
const HOT_ISSUE_BULLET = new RegExp(`^\\s*[-*]\\s+\\*\\*${escapeRegex(HOT_ISSUE.label)}:\\*\\*`, "i");

/** A parenthetical the model wrote with counts or a gain: "(16 comments, +3 in 24h)". */
const MODEL_COUNTS = /\s*\((?=[^()\n]*(?:\bcomments?\b|👍|\breactions?\b|\+\d+\s+(?:in|since)\b))[^()\n]*\)/g;

/**
 * A section's Hot issue bullets in code's form: each bullet naming one of the project's hot issues
 * (`#N` or its URL) gets the issue linked where the model left it bare and any counts the model
 * wrote dropped. A hot issue no bullet names gets a code-written one (`hotIssueBullet`). No label,
 * count, gain or fix status is appended (removed 2026-11-20): the gain, shown as "+10 in the last
 * 24h", was copied into Highlights as a raw count, and the maintainer wants no counts on the bullet.
 */
function withHotIssueLinks(section: string, g: ProjectGroup): string {
  const a = projectOf(section, g);
  if (!a?.hotIssues.length) return section;
  const shown = new Set<HotIssue>();
  const lines = section.split("\n").map((line) => {
    if (!HOT_ISSUE_BULLET.test(line)) return line;
    const named = a.hotIssues.filter((i) => new RegExp(`(?:#|/issues/)${i.number}(?!\\d)`).test(line));
    if (!named.length) return line;
    for (const i of named) shown.add(i);
    let text = line.replace(MODEL_COUNTS, "").trimEnd();
    for (const i of named) {
      if (!text.includes(`/issues/${i.number}`)) {
        text = text.replace(new RegExp(`#${i.number}(?!\\d)`), `[#${i.number}](${i.html_url})`);
      }
    }
    return text;
  });
  const missing = a.hotIssues.filter((i) => !shown.has(i)).map(hotIssueBullet);
  return [...lines, ...missing].join("\n");
}

/**
 * A news link in one form, written by code: a bare news URL in the section becomes
 * `[<title>](<url>)`. The prompt asks for a Markdown link, but most News bullets of 2026-10-20 to
 * 10-31 ended in a bare URL (15 of 24), next to linked ones on the same page.
 */
function withNewsLinks(section: string, g: ProjectGroup): string {
  const a = projectOf(section, g);
  return (a?.news ?? []).reduce((text, n) => {
    // A trending repo's title is "owner/repo — description": the repo names the link.
    const label = (n.source === "GitHub Trending" ? n.title.split(" — ")[0]! : n.title).replace(/[[\]]/g, "");
    // Bare: not a Markdown link's text or target, an autolink or code, and not the start of a longer
    // URL ("x.html" continues "x"). A URL in plain parentheses is bare too.
    const bare = new RegExp(`(?<![[<\`]|\\]\\()${escapeRegex(n.url)}(?![\\w/?#=&%\`-]|\\.\\w)`, "g");
    return text.replace(bare, () => `[${label}](${n.url})`);
  }, section);
}

/**
 * A news bullet linking a story flagged as a security event (by `linkKey`) gets the 🔓 marker after
 * its `- `, and the claim label when the claim is unconfirmed. A flagged story the model left out
 * gets nothing.
 */
export function markSecurityBullets(
  section: string,
  news: readonly Pick<StoryRow, "url" | "security">[],
): string {
  const flagged = new Map(news.filter((n) => n.security).map((n) => [linkKey(n.url), n]));
  if (!flagged.size) return section;
  return section.replace(/^(\s*[-*] )(.*)$/gm, (line, bullet: string, rest: string) => {
    const hit = [...rest.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => flagged.get(linkKey(m[1]!))).find(Boolean);
    // Idempotent: a section marked once (the page and the Highlights input share it) is left as it is.
    return hit && !rest.startsWith(SECURITY.marker)
      ? `${bullet}${SECURITY.marker}${claimLabel(hit)}${rest}`
      : line;
  });
}

/** A model-written project section with its backticked tokens checked against that project's prompt block. */
function checkProjectTokens(section: string, g: ProjectGroup): string {
  const a = projectOf(section, g);
  if (!a) return section;
  return checkCodeTokens(new Map([[0, section]]), new Map([[0, formatProject(a)]]), g.title).get(0)!;
}

/** A project section with one blank line under its heading, however the model spaced it (2026-11-01: the agents and infra calls differed). */
const blankAfterHeading = (chunk: string): string => chunk.trim().replace(/^(##[^\n]*)\n+/, "$1\n\n");

/**
 * A project heading on a line of its own. A model can glue the section's first bullet to it
 * ("## Claude Code- **Hot issue:** …", 2026-11-08): that heading names no project, so the project
 * got a second, code-written section.
 */
const splitGluedHeadings = (summary: string, g: ProjectGroup): string =>
  g.activities.reduce(
    (text, a) =>
      text.replace(
        new RegExp(`^(##\\s+${escapeRegex(a.config.name)})[ \\t]*([-*]\\s+\\*\\*)`, "gm"),
        "$1\n\n$2",
      ),
    summary,
  );

/**
 * A group's projects as rendered: the model's summary without text outside a `##` section and
 * without a project section that has no bullet (both are absence notes the prompt forbids), plus a
 * code section for each project with a stable release or a hot issue the model did not cover, and a
 * code Release bullet appended to a covered section that does not show its release, and each Hot
 * issue bullet in code's form, a missing one code-written (`withHotIssueLinks`), and each
 * bare news URL linked with its title (`withNewsLinks`). Each project
 * section's backticked tokens are checked against the project's block in the prompt
 * (`checkCodeTokens`). `quiet` is every other checked project without a section; after a failed
 * call (MSG.summaryFailed) the data decides.
 */
function groupProjects(g: ProjectGroup): { body: string; quiet: ProjectActivity[] } {
  const failed = g.summary.trim() === MSG.summaryFailed;
  const summary = splitGluedHeadings(g.summary, g);
  const covered = g.activities.filter((a) => covers(summary, a));
  const fallback = g.activities.filter(
    (a) => (a.releases.length > 0 || a.hotIssues.length > 0) && !covered.includes(a),
  );
  const kept = failed
    ? [summary.trim()]
    : summary
        .split(/^(?=##\s)/m)
        .filter((chunk) => /^##\s/.test(chunk))
        .filter(
          (chunk) =>
            !g.activities.some((a) => sectionHeading(a.config.name).test(chunk) && !covers(chunk, a)),
        )
        .map((chunk) =>
          withAlsoLinks(
            markSecurityBullets(
              withNewsLinks(
                withHotIssueLinks(
                  withReleaseBullet(boldLabelColonInside(checkProjectTokens(blankAfterHeading(chunk), g)), g),
                  g,
                ),
                g,
              ),
              projectOf(chunk, g)?.news ?? [],
            ),
            g,
          ),
        );
  const body = [...kept, ...fallback.map((a) => withAlsoLinks(projectFallbackSection(a), g))]
    .filter(Boolean)
    .join("\n\n");
  const active = failed ? g.activities.filter(hasActivity) : [...covered, ...fallback];
  return { body, quiet: g.activities.filter((a) => !active.includes(a) && !a.fetchFailed) };
}

/**
 * The groups as a prose call reads them: each with its preamble or an active
 * project, under its `##` title, the projects' sections nested below it (no
 * quiet lines). Empty groups are left out.
 */
export function groupsMarkdown(groups: ProjectGroup[]): string[] {
  return groups
    .map((g) => {
      const body = g.activities.some(hasActivity) ? nestHeadings(groupProjects(g).body, 3) : "";
      return g.preamble || body ? `## ${g.title}\n\n${[g.preamble, body].filter(Boolean).join("\n\n")}` : "";
    })
    .filter(Boolean);
}

/**
 * Release-focused report, one `##` section per config group (coding agents,
 * agent tooling), the LLM's sections nested below it. Quiet projects are
 * listed in one line per group rather than each getting a "no activity"
 * section. Small enough to post as the GitHub issue body unchanged, so there
 * is no brief variant.
 */
export function buildProjectReportContent(r: ProjectReportInput): string {
  const all = r.groups.flatMap((g) => g.activities);
  const releases = all.reduce((n, a) => n + a.releases.length, 0);
  const prereleases = all.reduce((n, a) => n + a.prereleaseCount, 0);
  const link = (a: ProjectActivity) => `[${a.config.name}](https://github.com/${a.config.repo})`;
  let inactiveCount = 0;
  const nothingNewFrom: string[] = [];
  const sections = r.groups.flatMap((g) => {
    const { body, quiet } = groupProjects(g);
    // A project whose release fetch failed was not checked: "Quiet" would claim it shipped nothing.
    const unavailable = g.activities.filter((a) => a.fetchFailed);
    inactiveCount += quiet.length + unavailable.length;
    if (!body && !g.preamble && !unavailable.length) {
      // Not a tracked source: nothing to name.
      if (g.hideWhenEmpty) return [];
      // The quiet repos stay named: the line is the only sign they are tracked.
      nothingNewFrom.push(quiet.length ? `${g.title} (${quiet.map(link).join(", ")})` : g.title);
      return [];
    }
    const projects = [
      // The data report passes an empty summary for a group with no active project.
      nestHeadings(body, 3),
      quiet.length ? `**Quiet ${r.period}:** ${quiet.map(link).join(", ")}` : "",
      unavailable.length ? `**Unavailable ${r.period}:** ${unavailable.map(link).join(", ")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    return `## ${g.title}\n\n` + [g.preamble, projects].filter(Boolean).join("\n\n");
  });
  if (nothingNewFrom.length) sections.push(nothingNew(nothingNewFrom, r.period));

  return (
    `${r.heading}\n\n` +
    REPORT_META.line(
      [
        r.leadingCounts ?? "",
        `Projects: ${all.length}`,
        `Active ${r.period}: ${all.length - inactiveCount}`,
        `Stable releases: ${releases}`,
        REPORT_META.prereleasesSkipped(prereleases),
        r.trailingCounts ?? "",
      ],
      r.utcStr,
    ) +
    `\n\n` +
    `---\n\n` +
    (r.preamble ?? "") +
    sections.join("\n\n---\n\n") +
    (r.epilogue ?? "") +
    r.footer
  );
}

// ---------------------------------------------------------------------------
// Report bar: links between the day's reports
// ---------------------------------------------------------------------------

/**
 * One line linking the day's overview and its other reports, in REPORTS
 * order. Absolute Pages URLs, so it works in the GitHub issue copy too.
 * Before October 2026 a report linked to nothing: the sidebar was the only
 * way between reports.
 */
export function renderReportBar(
  current: ReportId,
  ids: ReportId[],
  dateStr: string,
  pagesUrl: string,
): string {
  const links = LIVE_REPORT_IDS.filter((id) => ids.includes(id)).map((id) => {
    const label = `${REPORTS[id].emoji} ${REPORTS[id].name}`;
    return id === current ? `**${label}**` : `[${label}](${pagesUrl}/#${dateStr}/${id})`;
  });
  return [`[${OVERVIEW.emoji} ${OVERVIEW.name}](${pagesUrl}/#${dateStr})`, ...links].join(" · ");
}

/** Put the report bar under the report's H1. */
export function withReportBar(content: string, bar: string): string {
  const i = content.indexOf("\n");
  return i === -1 ? `${content}\n\n${bar}` : `${content.slice(0, i)}\n\n${bar}${content.slice(i)}`;
}

// ---------------------------------------------------------------------------
// LLM body clean-up
// ---------------------------------------------------------------------------

/** A `**Date:** …` style line of a title block the model writes under its H1. */
const TITLE_BLOCK_LINE = /^\*\*[\w /]+:\*\*/;

/**
 * Remove the title the model writes at the top of a report body: code renders
 * the report's H1 and metadata line. Before October 2026 five reports carried
 * two H1s ("# Hacker News AI Community Digest 2026-10-12" from code, then the
 * model's "… — 2026-10-12"), and the web report a `**Date:**` … `**Type:**` block
 * as well. A later H1 is demoted to H2, keeping its section.
 */
export function stripModelTitle(md: string): string {
  const lines = md.split("\n");
  let i = 0;
  const skipBlank = () => {
    while (i < lines.length && lines[i]!.trim() === "") i++;
  };
  skipBlank();
  if (/^#\s/.test(lines[i] ?? "")) {
    i++;
    while (i < lines.length && (lines[i]!.trim() === "" || TITLE_BLOCK_LINE.test(lines[i]!))) i++;
    if (/^-{3,}\s*$/.test(lines[i] ?? "")) {
      i++;
      skipBlank();
    }
  }
  const body = lines.slice(i);
  const levels = headingLevels(body);
  return body.map((line, j) => (levels[j] === 1 ? `#${line}` : line)).join("\n");
}

/** A code span: a pair of single backticks on one line, matched left to right. */
const CODE_SPAN = /`([^`\n]+)`/g;
/** Nothing but web links and the dashes or commas between them: `[text](url)` in prose about Markdown is code. */
const LINKS_ONLY = /^(?:\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)[\s,–—-]*)+$/;

/**
 * Take Markdown links out of the backticks the model puts around them, where
 * they render as literal text: on 2026-10-23 every release and issue link of
 * the agents report read `[v2.1.307](…)–[v2.1.308](…)`, after the prompt's own
 * example. A code span with anything else in it stays.
 */
export function unwrapCodeLinks(md: string): string {
  return md.replace(CODE_SPAN, (span, inner: string) => (LINKS_ONLY.test(inner) ? inner : span));
}

/** A line that opens with a dash or the minus sign but no list marker. */
const UNMARKED_SIGN = /^[–—−][ \t]+/;

/**
 * Models write the gutter's minus (GOING_AWAY) as a hyphen or a dash, and `- - text` would nest a
 * list: a list item opening with one becomes the minus sign.
 *
 * A model may also drop the list marker and open every bullet with the sign, which Markdown renders
 * as one paragraph (the models page of 2026-10-24, where no item was going away). A `##` section
 * whose every unindented line opens that way gets `- ` markers. One such line among prose or list
 * items is left alone: it may be a wrapped line, and its sign cannot be told from a marker.
 */
export function signListItems(md: string): string {
  const listed = md
    .split(/^(?=## )/m)
    .map((section) => {
      const lines = section.split("\n");
      // Headings, `---` rules and comments such as TABLES_MARKER are no lines of text.
      const body = lines.filter((l) => /^\S/.test(l) && !/^(## |<!--|([-*_])\2{2,}\s*$)/.test(l));
      if (!body.length || !body.every((l) => UNMARKED_SIGN.test(l))) return section;
      return lines.map((l) => l.replace(UNMARKED_SIGN, "- ")).join("\n");
    })
    .join("");
  return listed.replace(/^(\s*[-*]\s+)[-–—−](?=\s)/gm, `$1${GOING_AWAY}`);
}

/** `signListItems` for one highlights.json entry. */
export function signHighlight(text: string): string {
  return text.replace(/^[-–—−](?=\s)/, GOING_AWAY);
}

/**
 * A reply that was to write only Highlights, cut to its Highlights under the
 * fixed heading: a section the model adds anyway would land above the page's
 * tables, and a missing heading would leave bare bullets. It also ends at TABLES_MARKER, which a
 * model used to the data page's former Highlights-then-tables layout may still write.
 */
export function highlightsOnly(reply: string): string {
  const lines = stripModelTitle(reply).trim().split("\n");
  const start = lines[0]?.startsWith("## ") ? 1 : 0;
  const end = lines.findIndex((l, j) => j >= start && (l.startsWith("## ") || l.trim() === TABLES_MARKER));
  const body = lines
    .slice(start, end === -1 ? undefined : end)
    .join("\n")
    .trim();
  return `## ${SECTIONS.highlights}\n\n${signListItems(body)}`;
}

/** The most Highlights a page shows; its prompt asks for 1–3, and the data page of 2026-11-13 had 7. */
export const MAX_HIGHLIGHTS = 3;

/**
 * A Highlights section as every page shows it: its bullets on consecutive lines (a model may put a
 * blank line between them, which renders as a loose list) and at most `max` of them, the first
 * ones (each cut is logged). A section without bullets (Data & AI Policy's prose) is returned as it is.
 * Trends passes its whole prose with no cap: its Signals lists are tightened too.
 */
export function tidyHighlights(section: string, tag: string, max: number = MAX_HIGHLIGHTS): string {
  const out: string[] = [];
  let blanks: string[] = [];
  let bullets = 0;
  let inList = false;
  let cut = false;
  for (const line of section.split("\n")) {
    const bullet = /^[-*]\s/.test(line);
    const continuation = inList && /^\s+\S/.test(line);
    if (inList && line.trim() === "") {
      blanks.push(line);
      continue;
    }
    if (bullet) {
      bullets++;
      inList = true;
      cut = bullets > max;
      if (cut) console.log(`  [${tag}] Highlight over the limit of ${max} dropped: ${line.slice(0, 80)}`);
    } else if (!continuation) {
      // Text after the list keeps its blank line.
      out.push(...blanks);
      inList = false;
      cut = false;
    }
    blanks = [];
    if (!cut) out.push(line);
  }
  return out.join("\n");
}

/** Lines with their heading level (0 = not a heading), ignoring code fences. */
function headingLevels(lines: string[]): number[] {
  let inFence = false;
  return lines.map((line) => {
    if (/^\s*```/.test(line)) inFence = !inFence;
    return inFence ? 0 : (line.match(/^(#{1,6})\s/)?.[1]?.length ?? 0);
  });
}

/**
 * Shift a body's headings so its top heading sits at `level`, for a body
 * placed under a code-rendered heading.
 */
export function nestHeadings(md: string, level: number): string {
  const lines = md.split("\n");
  const levels = headingLevels(lines);
  const top = Math.min(...levels.filter((l) => l > 0));
  const shift = Number.isFinite(top) ? Math.max(0, level - top) : 0;
  if (shift === 0) return md;
  return lines
    .map((line, i) =>
      levels[i]! > 0 ? "#".repeat(Math.min(6, levels[i]! + shift)) + line.slice(levels[i]!) : line,
    )
    .join("\n");
}

// ---------------------------------------------------------------------------
// Stealth models (daily, on the models page)
// ---------------------------------------------------------------------------

/** A stealth model listed within this many days is flagged new (2 days covers a delayed cron). */
const STEALTH_NEW_DAYS = 2;
/** A stealth model expiring within this many days is flagged — they vanish without further notice. */
const STEALTH_EXPIRING_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** A stealth model listed within STEALTH_NEW_DAYS: 🆕 in the table, and it publishes the models page. */
export function isNewStealthModel(m: OpenRouterStealthModel, now = nowMs()): boolean {
  const today = Date.parse(new Date(now).toISOString().slice(0, 10));
  return today - Date.parse(m.created) < STEALTH_NEW_DAYS * DAY_MS;
}

/**
 * Deterministic stealth-model section. Rendered from the catalog, not by the
 * LLM, so it can't be dropped or invented. "Catalog unavailable" is news too;
 * the models page names a catalog without stealth models in its "Nothing new" line.
 */
export function buildStealthSection(models: OpenRouterStealthModel[] | null, now = nowMs()): string {
  const S = STEALTH_SECTION;
  let body: string;
  if (models === null) body = S.unavailable;
  else if (models.length === 0) body = S.none;
  else {
    const today = Date.parse(new Date(now).toISOString().slice(0, 10));
    const rows = models.map((m) => {
      const status: string[] = [];
      if (isNewStealthModel(m, now)) status.push(S.isNew);
      if (m.expires) {
        const days = Math.round((Date.parse(m.expires) - today) / DAY_MS);
        if (days <= STEALTH_EXPIRING_DAYS) status.push(S.expiring(days));
      }
      const link = `[${m.name}](https://openrouter.ai/${m.id})`;
      return `| ${m.created} | ${link} \`${m.id}\` | ${m.expires ?? "—"} | ${status.join(", ") || S.live} |`;
    });
    body = `${S.header}\n${rows.join("\n")}`;
  }
  return `## ${S.title}\n\n${body}`;
}

// ---------------------------------------------------------------------------
// Code-rendered tables with LLM row summaries (summarized-table.ts)
// ---------------------------------------------------------------------------

/** Table cell text: one line, pipes escaped. */
export const cell = (s: string) => s.replace(/\r?\n/g, " ").replace(/\|/g, "\\|").trim();

/**
 * A link target with its parentheses encoded, for a link whose URL may hold an unbalanced one (the
 * banner's). A reader of a page matches an item's URL in both forms (`linkTargets`).
 */
export const linkUrl = (url: string) => cell(url).replace(/\(/g, "%28").replace(/\)/g, "%29");

/** The forms an item's link takes on a page: `](url)`, and `](encoded)` from `linkUrl`. */
export const linkTargets = (url: string): string[] => [...new Set([`](${url})`, `](${linkUrl(url)})`])];

/** The links to the lines dropped as repeats of a row, after its title: " · also on [Hacker News](…)". */
export const alsoText = (also: AlsoLink[] | undefined): string =>
  also?.length ? ` · ${SAME_EVENT.alsoOn} ${alsoLinks(also)}` : "";

const alsoLinks = (also: AlsoLink[]): string =>
  also.map((a) => `[${cell(a.label).replace(/[[\]]/g, "")}](${cell(a.url)})`).join(", ");

/** Policy table link text. EUR-Lex titles run to 500+ characters; the item keeps the full one for Jev and the prompts. */
const POLICY_TITLE_MAX_CHARS = 200;
export const policyTitleLabel = (title: string): string =>
  cell(title.length > POLICY_TITLE_MAX_CHARS ? `${title.slice(0, POLICY_TITLE_MAX_CHARS)}…` : title);

/**
 * The Radar, category and Hugging Face rows whose cell shows "—": no summary
 * and no description to fall back on. The page says nothing about them, so
 * they make no Highlight: the prose call is told, and `dropNoHighlightRows`
 * drops one it writes anyway (Strix on 2026-10-26).
 */
export function unsummarizedRows(
  report: TrendingReportData | undefined,
  summaries: Map<number, string>,
  hf: Numbered<HfRow>[] = [],
  hfSummaries: Map<number, string> = new Map(),
): NoHighlightRow[] {
  const radar = report?.radar ?? [];
  const tables = report?.categories.flatMap((c) => c.rows) ?? [];
  return [
    ...radar.filter((r) => summaryText(summaries, r) === "—").map((r) => ({ name: r.name, url: r.url })),
    ...tables.filter((r) => summaryText(summaries, r) === "—").map((r) => ({ name: r.fullName, url: r.url })),
    ...hf.filter((r) => hfSummaryText(hfSummaries, r) === "—").map((r) => ({ name: r.id, url: r.url })),
  ];
}

/**
 * The story rows that show only a title: no description, or a "—" summary cell. A Highlight about
 * one rests on the title alone ("Anthropic now requires a government ID to create an account",
 * a Tell HN title, 2026-11-08), so they make no Highlight, like `unsummarizedRows`.
 */
export function titleOnlyStories(rows: StoryRow[], summaries: Map<number, string>): NoHighlightRow[] {
  return rows
    .filter(
      (r) => !r.description?.trim() || summaryText(summaries, { n: r.n, description: r.description }) === "—",
    )
    .map((r) => ({ name: r.title, url: r.url, story: true }));
}

/**
 * The Spotted rows and project News stories flagged as a security event whose claim is not confirmed:
 * such a claim makes no Highlight. Its article and discussion links are both listed. Without `story`, so the strict rule applies: a bullet
 * linking, naming or restating it is dropped.
 */
export function unconfirmedClaims(rows: StoryRow[], groups: ProjectGroup[]): NoHighlightRow[] {
  return (
    [...rows, ...groups.flatMap((g) => g.activities.flatMap((a) => a.news))]
      .filter((r) => r.security && !r.security.confirmed)
      // A Highlight may link the discussion page instead of the article: both are caught.
      .flatMap((r) => [
        { name: r.title, url: r.url },
        ...("discussionUrl" in r && r.discussionUrl && r.discussionUrl !== r.url
          ? [{ name: r.title, url: r.discussionUrl }]
          : []),
      ])
  );
}

/**
 * The community stories matched as a project's News that show only a title: the lead agents
 * Highlight of 2026-11-09, "Goldman Sachs is pulling Claude Code from its bankers and traders",
 * was one. A news item without an `id` is the project's own repo on GitHub Trending, whose
 * title is the project's name.
 */
export function titleOnlyNews(groups: ProjectGroup[]): NoHighlightRow[] {
  return groups
    .flatMap((g) => g.activities.flatMap((a) => a.news))
    .filter((n) => n.id !== undefined && !n.description?.trim())
    .map((n) => ({ name: n.title, url: n.url, story: true }));
}

// Keep the original signals for ranking and the writer's facts. Show volume before rank.
function radarMetric(signal: string): string {
  const value = signal.replace(/^🆕 /, "");
  const stars = /^([\d,]*)\s*\(([+-][\d,]+)(?:, ([-+.\d]+%))?\)$/.exec(value);
  if (stars) {
    const [, total, gain, growth] = stars;
    return [`**${gain}** stars`, growth, total && `${total} total`].filter(Boolean).join(" · ");
  }
  if (/^week [^,]+$/.test(value)) return `OpenRouter · ${value}`;
  if (/^[\d,]+$/.test(value)) return `${value} stars total`;
  return value
    .replace(/^(week .+? \/ month [^,]+), (.+)$/, "$2 · $1")
    .replace(/^([\d.,]+[KMBT]?) (tokens|downloads)\/week/, "**$1** $2");
}

function toolDescription(name: string, text: string): string {
  // A fallback description or a model reply may still start with "owner/tool is a …".
  for (const alias of [name, name.split("/").pop()!]) {
    const lead = new RegExp(
      `^\`?${escapeRegex(alias)}\`?\\s+(?:is\\s+|(?=(?:pairs|runs|builds|combines|provides|helps|lets|supports|manages|connects|turns|offers|uses)\\s))(?=\\S)`,
      "i",
    );
    const rest = text.replace(lead, "");
    if (rest !== text) return rest.charAt(0).toUpperCase() + rest.slice(1);
  }
  return text;
}

/** One half's tables, a `##` heading each; "" when it has none. */
export function renderTrendingTables(
  report: TrendingReportData,
  summaries: Map<number, string>,
  /** "agents": the Radar and the agent category tables; "data": the data radar's tables, after its legend. */
  half: "agents" | "data" = "agents",
): string {
  const T = TRENDS_REPORT;
  const summary = (name: string, row: { n: number; description: string; language?: string }) =>
    cell(toolDescription(name, dropImplementationLanguage(summaryText(summaries, row), row.language)));
  const link = (name: string, url: string, fresh: boolean) =>
    (fresh ? "🆕 " : "") + (url ? `[${cell(name)}](${cell(url)})` : cell(name));
  const blocks: string[] = [];

  const categories = report.categories.filter((c) => isDataCategory(c.category) === (half === "data"));
  if (half === "data" && categories.length > 0) blocks.push(T.dataLegend);
  if (half === "agents" && report.radar.length > 0) {
    const rows = report.radar.map(
      (r) =>
        `| ${link(r.name, r.url, r.isNew)} | ${cell(r.signals.map(radarMetric).join("<br>"))} | ${summary(r.name, r)} |`,
    );
    blocks.push(`## ${T.radarHeading}`, T.radarLegend, `${T.radarHeader}\n${rows.join("\n")}`);
  }

  for (const { category, rows } of categories) {
    const lines = rows.map((r) => {
      const gain = r.gain === null ? "—" : `**${r.gain >= 0 ? "+" : ""}${r.gain.toLocaleString("en-US")}**`;
      const growth = r.relative === null ? "—" : fmtPercent(r.relative);
      const total = r.totalStars ? r.totalStars.toLocaleString("en-US") : "—";
      return `| ${link(r.fullName, r.url, r.isNew)} | ${gain} | ${growth} | ${total} | ${summary(r.fullName, r)} |`;
    });
    blocks.push(`## ${T.categoryTitles[category]}`, `${T.categoryHeader}\n${lines.join("\n")}`);
  }

  return blocks.join("\n\n");
}

/**
 * The policy report's tables, one `##` section per jurisdiction with items, in
 * POLICY_REPORT.headings order, then News & commentary (news-feed items), then
 * Coming up. Each
 * row shows the summary for its own number (`n`, set by fetchPolicyData).
 * Date, source, title and stage come from the data, never the model.
 */
export function renderPolicyTable(
  items: Numbered<PolicyItem>[],
  summaries: Map<number, string>,
  /** The rendered Coming up section, which goes last, after the news. */
  deadlines = "",
): string {
  const lead = (it: PolicyItem) =>
    `| ${it.published.slice(0, 10)} | [${policyTitleLabel(it.title)}](${cell(it.link)})${alsoText(it.also)} | ${cell(it.source)} | `;
  const sections = Object.entries(POLICY_REPORT.headings).map(([jurisdiction, heading]) => {
    const rows = items
      .filter((it) => !it.news && it.jurisdiction === jurisdiction)
      .map((it) => `${lead(it)}${cell(it.stage || "—")} | ${cell(summaryText(summaries, it))} |`);
    return rows.length ? `## ${heading}\n\n${POLICY_REPORT.tableHeader}\n${rows.join("\n")}` : "";
  });
  const newsRows = items
    .filter((it) => it.news)
    .map((it) => `${lead(it)}${cell(summaryText(summaries, it))} |`);
  if (newsRows.length) {
    sections.push(
      `## ${POLICY_REPORT.newsHeading}\n\n${POLICY_REPORT.newsTableHeader}\n${newsRows.join("\n")}`,
    );
  }
  sections.push(deadlines);
  // A rule between sections, as on every page.
  return sections.filter(Boolean).join("\n\n---\n\n");
}

/**
 * A vendor item's link text without the date its title opens with: Snowflake titles its notes
 * "October 23, 2026: …" or "Oct 26, 2026: …", which the Date column already shows. The stored
 * title keeps it: title + date is the item's state key.
 */
export const vendorTitleLabel = (title: string): string =>
  policyTitleLabel(title.replace(/^(?:[A-Z][a-z]+\.? \d{1,2}, \d{4}|\d{4}-\d{2}-\d{2}):\s*/, ""));

/**
 * The data report's Releases this week table; each row's summary by its own
 * number (after the vendor rows), else its release notes, truncated. Empty
 * when there are no rows.
 */
export function renderReleaseTable(rows: Numbered<ReleaseRow>[], summaries: Map<number, string>): string {
  if (!rows.length) return "";
  const lines = rows.map(({ n, project, release }) => {
    const summary = summaryText(summaries, {
      n,
      description: releaseNotes(release.body, RELEASE_BODY_CHARS),
    });
    return (
      `| ${release.published_at.slice(0, 10)} | [${cell(project.name)}](https://github.com/${project.repo}) | ` +
      `[${cell(release.tag_name)}](https://github.com/${project.repo}/releases/tag/${encodeURIComponent(release.tag_name)})${alsoText(release.also)} | ` +
      `${cell(summary)} |`
    );
  });
  return `${DATA_REPORT.releasesTableHeader}\n${lines.join("\n")}`;
}

/**
 * The data report's Action required section: the open end dates (on or after
 * `dateStr`), nearest first. Empty when none is open.
 */
export function renderVendorActions(actions: Record<string, VendorAction>, dateStr: string): string {
  const rows = Object.values(actions)
    .filter((a) => a.date >= dateStr)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
    .map(
      (a) =>
        `| ${a.date} | [${vendorTitleLabel(a.title)}](${cell(a.link)}) | ${cell(a.source)} | ${cell(a.summary ?? "—")} |`,
    );
  return rows.length
    ? `## ${DATA_REPORT.actionHeading}\n\n${DATA_REPORT.actionTableHeader}\n${rows.join("\n")}`
    : "";
}

/**
 * An Action required row ending this many days after the run is urgent: a month leaves a client
 * time to migrate, and the Genie One MCP Beta endpoint (ending 2026-11-30) went unnamed on 11-10.
 */
export const URGENT_ACTION_DAYS = 30;

/** The last days before its end date in which an Action required row is named on every data report. */
export const FINAL_ACTION_DAYS = 7;

/**
 * The open Action required rows to name to the Highlights call as urgent (`buildDataProsePrompt`),
 * nearest first, whichever report opened them: within URGENT_ACTION_DAYS of `dateStr` on the first
 * report that names it (`urgentNamed` unset, or today for a same-day re-run), then only in its last
 * FINAL_ACTION_DAYS. Named on every report for 30 days, one deadline led Highlights, Telegram and
 * Teams daily (maintainer decision, 2026-11-16).
 */
export function urgentActions(actions: Record<string, VendorAction>, dateStr: string): VendorAction[] {
  const last = daysBefore(dateStr, -URGENT_ACTION_DAYS);
  const final = daysBefore(dateStr, -FINAL_ACTION_DAYS);
  return Object.values(actions)
    .filter((a) => a.date >= dateStr && a.date <= last)
    .filter((a) => a.urgentNamed === undefined || a.urgentNamed === dateStr || a.date <= final)
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/**
 * The data report's vendor tables, one per vendor section with items. Each row
 * shows the summary for its own number (`n`, set by selectVendorItems).
 * Date, source, title and the ⚠️/🤖 markers come from the data, never the model.
 */
export function renderVendorTables(
  items: Numbered<KeptVendorItem>[],
  summaries: Map<number, string>,
  /** Over the cap: one line of links under the section's table, no summaries. */
  alsoNew: KeptVendorItem[] = [],
): Partial<Record<VendorSection, string>> {
  const tables: Partial<Record<VendorSection, string>> = {};
  for (const section of VENDOR_SECTIONS) {
    const links = alsoNew
      .filter((it) => vendorSection(it.vendor) === section)
      .map((it) => `[${vendorTitleLabel(it.title)}](${it.link})${alsoText(it.also)}`);
    const also = links.length ? `*${DATA_REPORT.alsoNew}* ${links.join(" · ")}` : "";
    // Deprecations first, then newest first (undated last); a row keeps its number, so its summary follows it.
    const sectionItems = items
      .filter((it) => vendorSection(it.vendor) === section)
      .sort(
        (a, b) => Number(b.deprecation) - Number(a.deprecation) || (b.date || "").localeCompare(a.date || ""),
      );
    const oneSource = new Set(sectionItems.map((it) => it.source)).size === 1;
    const rows = sectionItems.map(
      (it) =>
        `| ${it.date || "—"} | ` +
        `${it.deprecation ? `${DATA_REPORT.deprecationMarker} ` : ""}${it.aiInData ? `${DATA_REPORT.aiMarker} ` : ""}` +
        `[${vendorTitleLabel(it.title)}](${cell(it.link)})${alsoText(it.also)} | ${oneSource ? "" : `${cell(it.source)} | `}` +
        `${cell(summaryText(summaries, it))} |`,
    );
    const header = oneSource ? DATA_REPORT.vendorTableHeaderOneSource : DATA_REPORT.vendorTableHeader;
    const table = rows.length ? `${header}\n${rows.join("\n")}` : "";
    if (table || also) tables[section] = [table, also].filter(Boolean).join("\n\n");
  }
  return tables;
}

/**
 * A story's link: its title, or for a story linking a GitHub repo the title with the repo as the
 * link text, so the link reads what it opens ("Show HN: Agentsh" linked microsoft/Agensh, 2026-10-26).
 */
function storyLink(r: Pick<StoryRow, "title" | "url" | "security">): string {
  const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/i.exec(r.url)?.[1];
  const marker = r.security ? SECURITY.marker : "";
  return repo
    ? `${marker}${cell(r.title)} ([${cell(repo)}](${cell(r.url)}))`
    : `${marker}[${cell(r.title)}](${cell(r.url)})`;
}

/** The claim label a flagged story opens with when no vendor, researcher or press backs it; "" otherwise. */
const claimLabel = (r: Pick<StoryRow, "security">): string =>
  r.security && !r.security.confirmed ? SECURITY.unconfirmed : "";

/**
 * A page's Spotted section (or Trends' Most discussed, under `heading`): each
 * story linked to its article, its discussion linked with its counts, and the
 * summary for its own number (else its description, truncated). A Date column
 * (the publish date, UTC) opens it when every row has one: a Spotted row may be
 * up to SPOTTED_MAX_AGE_DAYS old; a Most discussed row, from the log, has none.
 * Empty when the page has no rows.
 */
export function renderSpottedTable(
  rows: StoryRow[],
  summaries: Map<number, string>,
  heading: string = SPOTTED.heading,
): string {
  if (!rows.length) return "";
  const dated = rows.every((r) => r.published);
  const lines = rows.map(
    (r) =>
      `| ${dated ? `${(r.published ?? "").slice(0, 10)} | ` : ""}${storyLink(r)}${alsoText(r.also)} | ${SPOTTED.sources[r.source]} | ` +
      `[${SPOTTED.counts(r.source, r.points, r.comments)}](${cell(r.discussionUrl)}) | ` +
      `${claimLabel(r)}${cell(summaryText(summaries, { n: r.n, description: r.description ?? "" }))} |`,
  );
  return `## ${heading}\n\n${dated ? SPOTTED.datedTableHeader : SPOTTED.tableHeader}\n${lines.join("\n")}`;
}

/**
 * The data report's News & discussion section: each community post linked, its feed, its summary by
 * its own number (else its description, truncated). "" without rows.
 */
export function renderCommunityTable(rows: CommunityRow[], summaries: Map<number, string>): string {
  if (!rows.length) return "";
  const lines = rows.map(
    (r) =>
      `| ${r.date} | [${cell(r.title)}](${cell(r.url)})${alsoText(r.also)} | ${cell(r.source)} | ` +
      `${cell(summaryText(summaries, { n: r.n, description: r.description }))} |`,
  );
  return `## ${DATA_REPORT.communityHeading}\n\n${DATA_REPORT.communityTableHeader}\n${lines.join("\n")}`;
}

/** Trends' Research section: each paper linked, its summary by its own number (else its abstract, truncated). */
export function renderResearchTable(
  papers: Numbered<ResearchPaper>[],
  summaries: Map<number, string>,
): string {
  if (!papers.length) return "";
  const T = TRENDS_REPORT;
  const lines = papers.map(
    (p) =>
      `| [${cell(p.title)}](${cell(p.url)}) | ${cell(summaryText(summaries, { n: p.n, description: p.abstract }))} |`,
  );
  return `## ${T.researchHeading}\n\n${T.researchTableHeader}\n${lines.join("\n")}`;
}

/**
 * The config.yml section a trending category fits. `infra` is sandboxes,
 * session multiplexers and context tools, so harnesses, frameworks and
 * multi-agent systems (ruflo, paperclip on 2026-10-26) fit none, nor do Other
 * Agents (a job-search bot, a vulnerability scanner on 2026-10-19). Every data
 * category fits `data_stack`, the open-source data tools; `databricks` and
 * `snowflake` hold each vendor's own repos.
 */
const CANDIDATE_SECTION: Partial<Record<Category, CandidateSection>> = {
  coding_agent: "agents",
  agent_tooling: "infra",
  ...Object.fromEntries(DATA_CATEGORIES.map((c) => [c, "data_stack"])),
};
/** The sections Candidates to track lists, in this order. */
const CANDIDATE_SECTIONS = [...AGENT_SECTION_KEYS, "data_stack"] as const;
type CandidateSection = (typeof CANDIDATE_SECTIONS)[number];

/**
 * Trends' Candidates to track: the 🔥 GitHub repos in no config.yml section
 * (`tracked`, compared case-insensitively), linked and grouped by the section
 * their category fits, then those that fit none. The config.yml lines are for
 * the maintainer, so they sit collapsed below. Empty when there are none.
 */
export function renderCandidates(
  candidates: { fullName: string; category: Category }[],
  tracked: RepoConfig[],
): string {
  const T = TRENDS_REPORT;
  const known = new Set(tracked.map((r) => r.repo.toLowerCase()));
  const fresh = candidates.filter((c) => !known.has(c.fullName.toLowerCase()));
  const reposOf = (key: CandidateSection | undefined) => [
    ...new Set(fresh.filter((c) => CANDIDATE_SECTION[c.category] === key).map((c) => c.fullName)),
  ];
  const links = (repos: string[]) => repos.map((r) => `[${r}](https://github.com/${r})`).join(", ");
  const groups = CANDIDATE_SECTIONS.map((key) => ({ key, repos: reposOf(key) })).filter(
    (g) => g.repos.length,
  );
  const unmatched = reposOf(undefined);
  if (!groups.length && !unmatched.length) return "";
  const list = [
    ...groups.map((g) => `- ${T.candidatesSection(g.key)} ${links(g.repos)}`),
    ...(unmatched.length ? [`- ${T.candidatesNoSection} ${links(unmatched)}`] : []),
  ].join("\n");
  const yaml = groups.map((g) => {
    const entries = g.repos.map((repo) => {
      const name = repo.split("/")[1] ?? repo;
      return `    - id: ${name.toLowerCase()}\n      repo: ${repo}\n      name: ${name}`;
    });
    return `${T.candidatesSection(g.key)}\n\n\`\`\`yaml\n${entries.join("\n")}\n\`\`\``;
  });
  // The blank line after </summary> lets the Markdown inside <details> render.
  const details = yaml.length
    ? `\n\n<details><summary>${T.candidatesConfig}</summary>\n\n${yaml.join("\n\n")}\n\n</details>`
    : "";
  return `## ${T.candidatesHeading}\n\n${T.candidatesIntro}\n\n${list}${details}`;
}

/**
 * Trends' OpenRouter usage, in code: on 2026-10-26 the model wrote "round out
 * the top five" after six models and picked "newcomers" by no rule. Ranks are
 * the rankings page's order; each model name links its OpenRouter page.
 */
export function renderOpenRouterUsage(
  models: OpenRouterModel[],
  date: string,
  /** The slugs, in rank order, that the previous weekly run saved; no Last week column without them. */
  lastWeek?: string[],
): string {
  if (!models.length) return "";
  const T = TRENDS_REPORT;
  const lastWeekCell = (slug: string) => {
    if (!lastWeek) return "";
    const rank = lastWeek.indexOf(slug);
    return ` ${rank === -1 ? T.openRouterNewcomer : rank + 1} |`;
  };
  const rows = models.map(
    (m, i) =>
      `| ${i + 1} | [${cell(m.slug)}](https://openrouter.ai/${m.slug}) | ${formatTokens(m.tokens)} |${lastWeekCell(m.slug)}`,
  );
  const header = lastWeek ? T.openRouterHeaderLastWeek : T.openRouterHeader;
  return `## ${T.openRouterHeading}\n\n${T.openRouterIntro(date, lastWeek !== undefined)}\n\n${header}\n${rows.join("\n")}`;
}

/**
 * A Hugging Face row's summary cell: the model's line, else its task and size. A "—" line
 * counts as none: the prompt allows it for an unknown task even when the size is known.
 */
export function hfSummaryText(summaries: Map<number, string>, r: Numbered<HfRow>): string {
  const line = summaries.get(r.n);
  return line && line !== "—" ? line : summaryText(new Map(), { n: r.n, description: hfDescription(r) });
}

/**
 * Trends' Hugging Face table, in code like OpenRouter usage: the rank is the
 * row's place in the Hub's order, 🔥 a row also on the page dated 7 days
 * earlier (`lastWeek`: `lastWeekKeys`), quantised copies follow the original's
 * link. The model writes only the summary, else the row shows its task and size.
 */
export function renderHfTable(
  rows: Numbered<HfRow>[],
  summaries: Map<number, string>,
  lastWeek: Set<string> = new Set(),
): string {
  if (!rows.length) return "";
  const T = TRENDS_REPORT;
  const lines = rows.map((r, i) => {
    const fire = hfKeys(r).some((k) => lastWeek.has(k)) ? "🔥 " : "";
    const variants = r.variants.length
      ? ` (+ ${r.variants.map((v) => `[${cell(v.id)}](${cell(v.url)})`).join(", ")})`
      : "";
    return (
      `| ${i + 1} | ${fire}[${cell(r.id)}](${cell(r.url)})${variants} | ${r.likes.toLocaleString("en-US")} | ` +
      `${r.downloads.toLocaleString("en-US")} | ${cell(hfSummaryText(summaries, r))} |`
    );
  });
  return `## ${T.hfHeading}\n\n${T.hfIntro}\n\n${T.hfHeader}\n${lines.join("\n")}`;
}

/** The models page's Lab announcements rows, each summary by its own number (else the page text, truncated, or "—"). */
export function renderLabPostsTable(posts: Numbered<LabPost>[], summaries: Map<number, string>): string {
  const lines = posts.map(
    (p) =>
      `| ${p.lastmod.slice(0, 10) || "—"} | [${policyTitleLabel(p.title || p.url)}](${cell(p.url)})${alsoText(p.also)} | ${MODELS_PAGE.labs[p.site]} | ` +
      `${cell(summaryText(summaries, { n: p.n, description: p.content }))} |`,
  );
  return `${MODELS_PAGE.labTableHeader}\n${lines.join("\n")}`;
}

/** A context length as a table cell: 262144 → "262K", 1048576 → "1M". */
function contextCell(tokens: number): string {
  if (!tokens) return "—";
  return tokens >= 1e6 ? `${Number((tokens / 1e6).toFixed(1))}M` : `${Math.round(tokens / 1e3)}K`;
}

/** A new model's other catalog entries, linked: " · also: [Pro](…), [batch](…)". */
function variantsText(variants: OpenRouterNewModel["variants"]): string {
  if (!variants.length) return "";
  const links = variants.map((v) => `[${cell(v.label)}](https://openrouter.ai/${v.id})`);
  return ` · ${MODELS_PAGE.variantsLead} ${links.join(", ")}`;
}

/** The models page's New on OpenRouter rows, each summary by its own number (else the description, truncated). */
export function renderNewModelsTable(
  models: Numbered<OpenRouterNewModel>[],
  summaries: Map<number, string>,
): string {
  const lines = models.map(
    (m) =>
      `| ${m.created} | [${cell(m.name)}](https://openrouter.ai/${m.id}) \`${m.id}\`${variantsText(m.variants)}${alsoText(m.also)} | ` +
      `${contextCell(m.contextLength)} | ` +
      `${cell(summaryText(summaries, m))} |`,
  );
  return `${MODELS_PAGE.modelsTableHeader}\n${lines.join("\n")}`;
}
