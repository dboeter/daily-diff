/**
 * Security advisories for the packages in config.yml `data.advisories`, from GitHub's advisory
 * database: one request a run for all of them.
 * https://docs.github.com/en/rest/security-advisories/global-advisories
 */

import type { AdvisoryPackage, DataPageId } from "../core/config.ts";
import { daysBefore } from "../core/date.ts";
import { githubGet } from "../core/github.ts";
import { warnStep } from "../core/llm.ts";

/** Most severe first. Without medium and low: 8 of Airflow's 12 advisories of 2026-08-12 were medium. */
export const ADVISORY_SEVERITIES = ["critical", "high"] as const;
export type AdvisorySeverity = (typeof ADVISORY_SEVERITIES)[number];

export interface Advisory {
  /** `advisory:<GHSA id>`, its key in the page's reported state. */
  id: string;
  /** The data page of the first configured package it affects. */
  page: DataPageId;
  title: string;
  url: string;
  /** Its CVE number, which a scanner's report names; else the GHSA id. */
  number: string;
  /** The UTC date GitHub reviewed it: it names no package before that. orjson's of 2026-12-08 did on 12-22. */
  date: string;
  severity: AdvisorySeverity;
  /** What to update, then what is wrong in the advisory's own words. Markdown on one line. */
  step: string;
}

/** The fields read of an entry of `GET /advisories`. */
interface GitHubAdvisory {
  ghsa_id: string;
  cve_id: string | null;
  html_url: string;
  summary: string;
  description: string | null;
  severity: string;
  github_reviewed_at: string | null;
  /** Set on a duplicate. */
  withdrawn_at: string | null;
  vulnerabilities:
    | {
        package: { ecosystem: string; name: string } | null;
        vulnerable_version_range: string | null;
        first_patched_version: string | null;
      }[]
    | null;
}

/** As the vendor feeds: a longer gap between runs is not made up for. */
const ADVISORY_MAX_AGE_DAYS = 7;
/** GitHub's largest page. The 35 packages of config.yml had 15 updated in the week to 2026-12-28. */
const PAGE_SIZE = 100;
const DESCRIPTION_MAX_CHARS = 400;

const ALL_OF = new Intl.ListFormat("en", { type: "conjunction" });
const ONE_OF = new Intl.ListFormat("en", { type: "disjunction" });
const SENTENCES = new Intl.Segmenter("en", { granularity: "sentence" });

const isShownSeverity = (severity: string): severity is AdvisorySeverity =>
  (ADVISORY_SEVERITIES as readonly string[]).includes(severity);

/** The section that says what is wrong, in an advisory a maintainer wrote with headings. */
const SUMMARY_SECTION =
  /^#+[ \t]*(?:Summary|Description|Impact)\b[^\n]*\n([\s\S]*?)(?=^#+[ \t]|(?![\s\S]))/im;

/** The first whole sentences of an advisory's description that fit DESCRIPTION_MAX_CHARS, on one line. */
function whatIsWrong(description: string): string {
  const section = SUMMARY_SECTION.exec(description)?.[1]?.trim();
  const text = (section || description)
    .replace(/(```|~~~)[\s\S]*?(\1|$)/g, " ")
    .replace(/^#+[ \t].*$/gm, " ")
    .replace(/!?\[([^\]]*)\]\([^)\s]*\)/g, "$1")
    // Tags only: "< 3.18.0" is a version range.
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
  let kept = "";
  for (const { segment } of SENTENCES.segment(text)) {
    if (kept.length + segment.trimEnd().length > DESCRIPTION_MAX_CHARS) break;
    kept += segment;
  }
  return kept.trim();
}

interface Affected {
  name: string;
  range: string;
  fixed: string | null;
}

/** The package names under what `say` makes of a package's own ranges: equal texts share one line. */
function namesByText(
  affected: Affected[],
  say: (own: Affected[]) => string,
): [names: string, text: string][] {
  const byText = new Map<string, string[]>();
  for (const name of new Set(affected.map((a) => a.name))) {
    const text = say(affected.filter((a) => a.name === name));
    byText.set(text, [...(byText.get(text) ?? []), name]);
  }
  return [...byText].map(([text, names]) => [ALL_OF.format(names), text]);
}

/**
 * "Update a and b to 1.2 (affected: `< 1.2`).", and a sentence for the packages that have no fix yet.
 * By package first: two ranges of one package are two release lines, and a reader is on one of them.
 */
function updateStep(affected: Affected[]): string {
  const updates = namesByText(
    affected.filter((a) => a.fixed),
    (own) => ONE_OF.format(new Set(own.map((a) => `${a.fixed} (affected: \`${a.range}\`)`))),
  ).map(([names, versions]) => `${names} to ${versions}`);
  const open = namesByText(
    affected.filter((a) => !a.fixed),
    (own) => ALL_OF.format(new Set(own.map((a) => `\`${a.range}\``))),
  ).map(([names, ranges]) => `No fixed version of ${names} yet (affected: ${ranges}).`);
  return [...(updates.length ? [`Update ${ALL_OF.format(updates)}.`] : []), ...open].join(" ");
}

function toAdvisory(a: GitHubAdvisory, packages: AdvisoryPackage[], oldest: string): Advisory | null {
  const date = (a.github_reviewed_at ?? "").slice(0, 10);
  if (!isShownSeverity(a.severity) || a.withdrawn_at || date < oldest) return null;
  // By ecosystem too: `affects` takes names only, and npm has other packages called mlflow or duckdb.
  const listed = packages.flatMap((p) =>
    (a.vulnerabilities ?? [])
      .filter((v) => v.package?.name === p.name && v.package.ecosystem === p.ecosystem)
      .map((v) => ({ p, v })),
  );
  const [first] = listed;
  if (!first) return null;
  const step = updateStep(
    listed.map(({ p, v }) => ({
      // Maven's group says nothing the artifact does not.
      name: p.name.split(":").at(-1) ?? p.name,
      range: v.vulnerable_version_range ?? "all versions",
      fixed: v.first_patched_version,
    })),
  );
  return {
    id: `advisory:${a.ghsa_id}`,
    page: first.p.page,
    title: a.summary.trim(),
    url: a.html_url,
    number: a.cve_id ?? a.ghsa_id,
    date,
    severity: a.severity,
    step: [step, whatIsWrong(a.description ?? "")].filter(Boolean).join(" "),
  };
}

/**
 * The high and critical advisories GitHub reviewed in the last ADVISORY_MAX_AGE_DAYS that affect a
 * configured package, most severe first, then newest first. Never throws.
 */
export async function fetchAdvisories(
  packages: AdvisoryPackage[],
  dateStr: string,
): Promise<{ advisories: Advisory[]; fetchSuccess: boolean }> {
  if (!packages.length) return { advisories: [], fetchSuccess: true };
  const oldest = daysBefore(dateStr, ADVISORY_MAX_AGE_DAYS);
  try {
    // By update, as the query has no filter on the review date.
    const found = await githubGet<GitHubAdvisory[]>("https://api.github.com/advisories", {
      affects: packages.map((p) => p.name).join(","),
      updated: `>=${oldest}`,
      sort: "updated",
      per_page: String(PAGE_SIZE),
    });
    const rank = (a: Advisory): number => ADVISORY_SEVERITIES.indexOf(a.severity);
    const advisories = found
      .flatMap((a) => toAdvisory(a, packages, oldest) ?? [])
      .sort((a, b) => rank(a) - rank(b) || b.date.localeCompare(a.date));
    console.log(`  [advisories] ${advisories.length} high or critical of ${found.length} updated`);
    if (found.length >= PAGE_SIZE)
      warnStep(
        `[advisories] WARN GitHub gave ${found.length}, its most for one request: some may be missing`,
      );
    return { advisories, fetchSuccess: true };
  } catch (err) {
    warnStep(`[advisories] WARN not read: ${err instanceof Error ? err.message : err}`);
    return { advisories: [], fetchSuccess: false };
  }
}

/** The advisories no earlier report showed; one shown today stays, so a same-day re-run shows it again. */
export const unshownAdvisories = (
  advisories: Advisory[],
  reported: Record<string, string>,
  dateStr: string,
): Advisory[] => advisories.filter((a) => (reported[a.id] ?? dateStr) === dateStr);
