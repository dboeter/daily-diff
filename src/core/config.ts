/**
 * Loads and validates Daily Diff configuration from config.yml, the only list
 * of tracked repos. There are no built-in defaults: a missing file or section
 * throws, so a typo cannot silently swap in a stale list.
 */

import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import type { RepoConfig } from "./github.ts";

// ---------------------------------------------------------------------------
// Schema types
// ---------------------------------------------------------------------------

interface RawRepoEntry {
  id: string;
  repo: string;
  name: string;
  keywords?: string[];
  releases?: unknown;
}

interface RawSection {
  title?: unknown;
  subject?: unknown;
  repos?: unknown;
}

/** The agents report's sections (ai-agents). */
export const AGENT_SECTION_KEYS = ["agents", "agent_tooling"] as const;
export type AgentSectionKey = (typeof AGENT_SECTION_KEYS)[number];
/** The data pages' repo sections, in report order. */
export const DATA_SECTION_KEYS = ["databricks", "snowflake", "data_stack"] as const;
export type DataSectionKey = (typeof DATA_SECTION_KEYS)[number];

/**
 * The two data pages (`.scratch/data-and-ai/spec.md`): Data Platforms and Data Stack. Each config.yml data section and community feed names one.
 */
export const DATA_PAGE_IDS = ["data-platforms", "data-stack"] as const;
export type DataPageId = (typeof DATA_PAGE_IDS)[number];

/** The page each repo section is on: the vendor-owned repos on Data Platforms, the open-source stack on Data Stack. */
export const DATA_PAGE_OF_SECTION: Record<DataSectionKey, DataPageId> = {
  databricks: "data-platforms",
  snowflake: "data-platforms",
  data_stack: "data-stack",
};

/**
 * The config.yml sections that are reports over a list of repos. Adding one here
 * adds it to the loader, `RadarConfig` and the README tables (`src/cli/readme.ts`);
 * each report builds only its own keys.
 */
export const SECTION_KEYS = [...AGENT_SECTION_KEYS, ...DATA_SECTION_KEYS] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

type RawConfig = Partial<Record<SectionKey, RawSection>> & {
  policy?: unknown;
  data?: unknown;
};

/** A group of tracked repos: a section of the agents or the data report. */
export interface SectionConfig {
  /** The section's heading in README.md; for the agents sections, also its heading in the report (data pages use DATA_REPORT's fixed headings). */
  title: string;
  /** What the projects are, for the LLM prompt and README.md. */
  subject: string;
  repos: RepoConfig[];
}

/** A news feed of the policy report. */
export const JURISDICTIONS = ["eu", "nl", "us_federal", "us_states", "other"] as const;
export type Jurisdiction = (typeof JURISDICTIONS)[number];

export interface PolicyFeed {
  name: string;
  url: string;
  /** Whose policy the feed covers; US items also get the impact question. */
  jurisdiction: Jurisdiction;
  /**
   * A low-volume feed whose items need not name AI (a fine for automated
   * decision-making), so every item goes to Jev. Without Jev it is dropped for the run.
   */
  jevOnly: boolean;
  /** `kind: news`: news and commentary, reported in its own section, not the jurisdiction tables. */
  news: boolean;
  /**
   * `keywords: true`: a general news feed, of which only the items naming AI or a data subject in their
   * title, description or categories are judged; the others would cost Jev tokens for nothing.
   */
  keywords: boolean;
}

/** A dated milestone for the policy report's Coming up section. */
export interface PolicyCalendarEntry {
  /** ISO date. */
  date: string;
  label: string;
  link: string;
}

/** The policy report (config.yml `policy`). */
export interface PolicyConfig {
  /** Who the report is for; the relevance questions read it. */
  readerProfile: string;
  /** Files that always appear when they move, per jurisdiction. Lists may be empty. */
  watchlist: { eu: string[]; nl: string[]; usFederal: string[]; usStates: string[] };
  /** Tokens that mark an item as EU data law, matched like the watchlist; linked from the data report. May be empty. */
  dataLaw: string[];
  feeds: PolicyFeed[];
  /** May be empty. */
  calendar: PolicyCalendarEntry[];
}

export const VENDORS = ["databricks", "snowflake", "azure", "aws", "gcp"] as const;
export type Vendor = (typeof VENDORS)[number];
/** The data report's vendor sections, in report order: Azure, AWS and GCP share one. */
export const VENDOR_SECTIONS = ["databricks", "snowflake", "cloud"] as const;
export type VendorSection = (typeof VENDOR_SECTIONS)[number];
export const vendorSection = (v: Vendor): VendorSection =>
  v === "databricks" || v === "snowflake" ? v : "cloud";
/** How a feed is read: `rss` by src/core/rss.ts, the others by their own module. */
export const FEED_PARSERS = ["rss", "snowflake", "snowflake-bcr", "bigquery"] as const;
export type FeedParser = (typeof FEED_PARSERS)[number];

/** A vendor release-notes feed of the data report (config.yml `data.feeds`). */
export interface DataFeed {
  name: string;
  vendor: Vendor;
  url: string;
  parser: FeedParser;
  /** `rss` only: keep an item only when one of its `<category>` values is listed. */
  categories?: string[];
  /**
   * config `stable_id: true`: the feed's guid stays put when a post's date or
   * title is edited, so the state keys an item on it instead of title + date.
   */
  stableId?: boolean;
}

/** What a community feed publishes; a newsletter's items are issues, summarized as one row each. */
export const COMMUNITY_KINDS = ["blog", "newsletter"] as const;
export type CommunityKind = (typeof COMMUNITY_KINDS)[number];

/** Rows a community feed may take in one report unless its config says otherwise. */
export const COMMUNITY_DEFAULT_CAP = 1;

/**
 * An engineering blog or newsletter of the data report (config.yml
 * `data.community`): RSS 2.0 or Atom, read by src/core/rss.ts. Its posts are
 * project news when they name a tracked project, else News & discussion rows.
 */
export interface CommunityFeed {
  name: string;
  url: string;
  kind: CommunityKind;
  /** Rows the feed may take in one report (config `cap`, default COMMUNITY_DEFAULT_CAP). */
  cap: number;
  /** The data page whose News & discussion its posts go to (config `page`, required). */
  page: DataPageId;
}

/** A package whose security advisories a data page lists (config.yml `data.advisories`). */
export interface AdvisoryPackage {
  /** As GitHub's advisory database names it: pip, npm, maven, go, … */
  ecosystem: string;
  name: string;
  page: DataPageId;
}

/** The data report's non-repo sources (config.yml `data`). */
export interface DataConfig {
  feeds: DataFeed[];
  /** May be empty. */
  community: CommunityFeed[];
  /** May be empty. */
  advisories: AdvisoryPackage[];
}

export interface RadarConfig extends Record<SectionKey, SectionConfig> {
  policy: PolicyConfig;
  data: DataConfig;
}

// ---------------------------------------------------------------------------
// Loader
// ---------------------------------------------------------------------------

export function toRepoConfig(e: RawRepoEntry): RepoConfig {
  if (e.releases !== undefined && e.releases !== "tags") {
    throw new Error(
      `config.yml: ${e.id}.releases must be "tags" or absent, not ${JSON.stringify(e.releases)}`,
    );
  }
  return {
    id: e.id,
    repo: e.repo,
    name: e.name,
    ...(e.keywords?.length ? { keywords: e.keywords.map(String) } : {}),
    ...(e.releases === "tags" ? { releases: "tags" as const } : {}),
  };
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function toSection(raw: RawSection | undefined, key: string, file: string): SectionConfig {
  if (!raw || typeof raw !== "object") throw new Error(`${file}: missing section "${key}"`);
  const { title, subject, repos } = raw;
  if (!nonEmptyString(title)) throw new Error(`${file}: ${key}.title must be a non-empty string`);
  if (!nonEmptyString(subject)) throw new Error(`${file}: ${key}.subject must be a non-empty string`);
  if (!Array.isArray(repos) || repos.length === 0) {
    throw new Error(`${file}: ${key}.repos must be a non-empty list`);
  }
  const entries: RawRepoEntry[] = repos;
  entries.forEach((e, i) => {
    if (!nonEmptyString(e?.id) || !nonEmptyString(e.repo) || !nonEmptyString(e.name)) {
      throw new Error(`${file}: ${key}.repos[${i}] needs id, repo and name`);
    }
  });
  return { title: title.trim(), subject: subject.trim(), repos: entries.map(toRepoConfig) };
}

const WATCHLIST_KEYS = { eu: "eu", nl: "nl", usFederal: "us_federal", usStates: "us_states" } as const;

function toPolicy(raw: unknown, file: string): PolicyConfig {
  if (!raw || typeof raw !== "object") throw new Error(`${file}: missing section "policy"`);
  const { reader_profile, watchlist, data_law, feeds, calendar } = raw as Record<string, unknown>;
  if (!nonEmptyString(reader_profile)) {
    throw new Error(`${file}: policy.reader_profile must be a non-empty string`);
  }
  const lists = (watchlist ?? {}) as Record<string, unknown>;
  const entries = Object.entries(WATCHLIST_KEYS).map(([key, yamlKey]) => {
    const list = lists[yamlKey];
    if (!Array.isArray(list)) throw new Error(`${file}: policy.watchlist.${yamlKey} must be a list`);
    return [key, list.map(String)];
  });
  if (!Array.isArray(data_law)) throw new Error(`${file}: policy.data_law must be a list`);
  if (!Array.isArray(feeds)) throw new Error(`${file}: policy.feeds must be a list`);
  const rawFeeds: {
    name?: string;
    url?: string;
    jurisdiction?: string;
    jev_only?: unknown;
    kind?: unknown;
    keywords?: unknown;
    query?: unknown;
  }[] = feeds;
  rawFeeds.forEach((f, i) => {
    if (!nonEmptyString(f?.name) || !nonEmptyString(f.url)) {
      throw new Error(`${file}: policy.feeds[${i}] needs name and url`);
    }
    if (!(JURISDICTIONS as readonly unknown[]).includes(f.jurisdiction)) {
      throw new Error(`${file}: policy.feeds[${i}].jurisdiction must be one of ${JURISDICTIONS.join(", ")}`);
    }
    if (f.kind !== undefined && f.kind !== "news")
      throw new Error(`${file}: policy.feeds[${i}].kind must be news`);
  });
  if (!Array.isArray(calendar)) throw new Error(`${file}: policy.calendar must be a list`);
  // js-yaml reads an unquoted 2026-12-02 as a Date.
  const day = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? ""));
  const rawCalendar: { date?: unknown; label?: unknown; link?: unknown }[] = calendar;
  const calendarEntries = rawCalendar.map((c, i) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day(c?.date)) || !nonEmptyString(c.label) || !nonEmptyString(c.link)) {
      throw new Error(`${file}: policy.calendar[${i}] needs date (YYYY-MM-DD), label and link`);
    }
    return { date: day(c.date), label: c.label.trim(), link: c.link.trim() };
  });
  return {
    readerProfile: reader_profile.trim(),
    watchlist: Object.fromEntries(entries) as PolicyConfig["watchlist"],
    dataLaw: data_law.map(String),
    feeds: rawFeeds.map((f) => ({
      name: f.name!.trim(),
      // `query` is kept as JSON in config.yml so the Rijksoverheid-platform feeds stay readable.
      url:
        f.query === undefined
          ? f.url!.trim()
          : `${f.url!.trim()}?query=${encodeURIComponent(JSON.stringify(f.query))}`,
      jurisdiction: f.jurisdiction as Jurisdiction,
      jevOnly: f.jev_only === true,
      news: f.kind === "news",
      keywords: f.keywords === true,
    })),
    calendar: calendarEntries,
  };
}

/** `<ecosystem>/<package>`; a package name can hold slashes (go) and colons (maven). */
const ADVISORY_PACKAGE_RE = /^([a-z]+)\/(\S+)$/;

function toAdvisoryPackages(raw: unknown, file: string): AdvisoryPackage[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`${file}: data.advisories must map each data page to a list of packages`);
  }
  return Object.entries(raw).flatMap(([pageKey, entries]: [string, unknown]) => {
    const page = DATA_PAGE_IDS.find((id) => id === pageKey);
    if (!page || !Array.isArray(entries)) {
      throw new Error(`${file}: data.advisories needs a list under ${DATA_PAGE_IDS.join(" or ")}`);
    }
    return entries.map((entry: unknown): AdvisoryPackage => {
      const [, ecosystem, name] = ADVISORY_PACKAGE_RE.exec(String(entry)) ?? [];
      if (!ecosystem || !name) {
        throw new Error(`${file}: data.advisories.${page}: "${entry}" is not <ecosystem>/<package>`);
      }
      return { ecosystem, name, page };
    });
  });
}

function toData(raw: unknown, file: string): DataConfig {
  if (!raw || typeof raw !== "object") throw new Error(`${file}: missing section "data"`);
  const { feeds, community, advisories } = raw as Record<string, unknown>;
  if (!Array.isArray(feeds)) throw new Error(`${file}: data.feeds must be a list`);
  if (!Array.isArray(community)) throw new Error(`${file}: data.community must be a list`);
  const rawCommunity: { name?: unknown; url?: unknown; kind?: unknown; cap?: unknown; page?: unknown }[] =
    community;
  const communityFeeds = rawCommunity.map((f, i): CommunityFeed => {
    if (!nonEmptyString(f?.name) || !nonEmptyString(f.url)) {
      throw new Error(`${file}: data.community[${i}] needs name and url`);
    }
    const kind = f.kind ?? "blog";
    if (!(COMMUNITY_KINDS as readonly unknown[]).includes(kind)) {
      throw new Error(`${file}: data.community[${i}].kind must be one of ${COMMUNITY_KINDS.join(", ")}`);
    }
    if (f.cap !== undefined && (!Number.isInteger(f.cap) || (f.cap as number) < 1)) {
      throw new Error(`${file}: data.community[${i}].cap must be a positive integer`);
    }
    if (!(DATA_PAGE_IDS as readonly unknown[]).includes(f.page)) {
      throw new Error(`${file}: data.community[${i}].page must be one of ${DATA_PAGE_IDS.join(", ")}`);
    }
    return {
      name: f.name.trim(),
      url: f.url.trim(),
      kind: kind as CommunityKind,
      cap: (f.cap as number | undefined) ?? COMMUNITY_DEFAULT_CAP,
      page: f.page as DataPageId,
    };
  });
  const rawFeeds: {
    name?: unknown;
    vendor?: unknown;
    url?: unknown;
    parser?: unknown;
    categories?: unknown;
    stable_id?: unknown;
  }[] = feeds;
  return {
    feeds: rawFeeds.map((f, i) => {
      if (!nonEmptyString(f?.name) || !nonEmptyString(f.url)) {
        throw new Error(`${file}: data.feeds[${i}] needs name and url`);
      }
      if (!(VENDORS as readonly unknown[]).includes(f.vendor)) {
        throw new Error(`${file}: data.feeds[${i}].vendor must be one of ${VENDORS.join(", ")}`);
      }
      if (!(FEED_PARSERS as readonly unknown[]).includes(f.parser)) {
        throw new Error(`${file}: data.feeds[${i}].parser must be one of ${FEED_PARSERS.join(", ")}`);
      }
      if (f.categories !== undefined && (f.parser !== "rss" || !Array.isArray(f.categories))) {
        throw new Error(`${file}: data.feeds[${i}].categories must be a list, on an rss feed`);
      }
      if (f.stable_id !== undefined && typeof f.stable_id !== "boolean") {
        throw new Error(`${file}: data.feeds[${i}].stable_id must be true or false`);
      }
      return {
        name: f.name.trim(),
        vendor: f.vendor as Vendor,
        url: f.url.trim(),
        parser: f.parser as FeedParser,
        ...(Array.isArray(f.categories) ? { categories: f.categories.map(String) } : {}),
        ...(f.stable_id ? { stableId: true } : {}),
      };
    }),
    community: communityFeeds,
    advisories: toAdvisoryPackages(advisories, file),
  };
}

export function loadConfig(configPath = "config.yml"): RadarConfig {
  const resolved = path.resolve(configPath);
  if (!fs.existsSync(resolved)) throw new Error(`${configPath} not found`);

  const raw = (yaml.load(fs.readFileSync(resolved, "utf-8")) ?? {}) as RawConfig;

  const sections = Object.fromEntries(
    SECTION_KEYS.map((key) => [key, toSection(raw[key], key, configPath)]),
  ) as Record<SectionKey, SectionConfig>;
  const policy = toPolicy(raw.policy, configPath);
  const data = toData(raw.data, configPath);

  const counts = SECTION_KEYS.map((key) => `${sections[key].repos.length} ${key}`).join(", ");
  console.log(`[config] Loaded from ${configPath}: ${counts}`);

  return { ...sections, policy, data };
}
