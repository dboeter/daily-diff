/**
 * The Claude changelog (claude.com/changelog): about 50 entries a week over every Claude product, most of
 * them features of the chat apps. An entry's page tags its product and its readers, so code keeps the ones
 * a developer or administrator may have to act on: the Claude Platform's (the API), and a change with a
 * date ahead to Claude Code or to what administrators manage. Before it was read (December 2026), no page
 * said that structured outputs no longer guarantee the schema on Opus 5.6.
 */

import { plainText } from "../core/rss.ts";
import { dateCandidates } from "../data/relevance.ts";
import type { LabPost } from "./labs.ts";

export const CHANGELOG_FEED = "https://claude.com/changelog/rss.xml";
const CHANGELOG_URL = "https://claude.com/changelog/";

export const isChangelogEntry = (url: string): boolean => url.startsWith(CHANGELOG_URL);

/** Like a lab post's page text (`MAX_CONTENT_LENGTH`, labs.ts). */
const MAX_TEXT_CHARS = 1_500;

/** A changelog entry as the feed gives it: no text, which only its page has. */
export interface ChangelogEntry {
  title: string;
  link: string;
  published: string;
}

/** The entry as a lab post, or undefined when it is none a developer or administrator may have to act on. */
export function changelogPost(html: string, entry: ChangelogEntry): LabPost | undefined {
  // The page ends with other entries: its first tag list and first article are this entry's.
  const tags = /<dl[^>]*>([\s\S]*?)<\/dl>/.exec(html)?.[1];
  if (tags === undefined) {
    console.error(`  [labs/anthropic] No product tags on ${entry.link}: left out, the page may have changed`);
    return undefined;
  }
  const isTagged = (field: string, value: string): boolean => tags.includes(`?${field}=${value}"`);
  const lead = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? "";
  const article = /<article[^>]*>([\s\S]*?)<\/article>/.exec(html)?.[1] ?? "";
  const content = plainText(`${lead} ${article}`, MAX_TEXT_CHARS);

  const isPlatform = isTagged("product", "claude-developer-platform");
  const isManaged = isTagged("product", "claude-code") || isTagged("department", "it-and-admins");
  const hasDateAhead = dateCandidates(content).some((d) => d.iso > entry.published.slice(0, 10));
  if (!isPlatform && !(isManaged && hasDateAhead)) return undefined;
  return { url: entry.link, title: entry.title, lastmod: entry.published, content, site: "anthropic" };
}
