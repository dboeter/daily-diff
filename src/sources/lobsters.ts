/**
 * Lobste.rs AI and data stories fetched via tag-based JSON endpoints (e.g., /t/ai.json),
 * each with the submitter's text or its page's meta description.
 */

import { nowMs } from "../core/clock.ts";
import { plainText } from "../core/rss.ts";
import { DESCRIPTION_MAX_CHARS, isGeneralPage, storyText } from "./hn.ts";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LobstersStory {
  /** Lobste.rs `short_id`. */
  id: string;
  title: string;
  url: string;
  commentsUrl: string;
  score: number;
  commentCount: number;
  publishedAt: string;
  /** The submitter's text, else the linked page's meta description; absent when neither has one. */
  description?: string;
  /** Its article's opening when the page has no meta description on its subject (`storyText`); for the summaries only. */
  opening?: string;
}

export interface LobstersData {
  stories: LobstersStory[];
  fetchSuccess: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LOBSTERS_TOP = 20;

/** Stories published this many days back; the Spotted log drops the ones a page already showed. */
const LOBSTERS_DAYS = 2;

/**
 * Tag-based JSON endpoints — Lobste.rs provides these natively. Not `ml`: it is
 * "MetaLanguage, OCaml programming". `vibecoding` ("Using AI/LLM, coding tools.
 * Don't also tag with `ai`") holds the AI coding stories.
 */
const AI_TAG_URLS = ["https://lobste.rs/t/ai.json", "https://lobste.rs/t/vibecoding.json"];
/**
 * The data half, each with its own `LOBSTERS_TOP`, so a day of high-scoring AI stories does not crowd
 * it out. Measured 2026-12-12 over the 28 days before: `databases` 23 stories (17 at 5 points, 7 at
 * 15); `distributed` 16 (13 at 5, 8 at 15; 3 also `databases`), about a third on storage and
 * databases, the rest (outages, email, networking) left to Jev's topic routing. Left out: `scaling`
 * (1 story) and `visualization` (3).
 */
const DATA_TAG_URLS = ["https://lobste.rs/t/databases.json", "https://lobste.rs/t/distributed.json"];

// ---------------------------------------------------------------------------
// Response type
// ---------------------------------------------------------------------------

export interface LobstersApiStory {
  short_id: string;
  title: string;
  url: string;
  comments_url: string;
  score: number;
  comment_count: number;
  created_at: string;
  /** The submitter's text; most link stories have none. */
  description_plain?: string;
}

export function toLobstersStory(s: LobstersApiStory): LobstersStory {
  const description = plainText(s.description_plain ?? "", DESCRIPTION_MAX_CHARS);
  return {
    id: s.short_id,
    title: s.title,
    url: s.url || s.comments_url,
    commentsUrl: s.comments_url,
    score: s.score,
    commentCount: s.comment_count,
    publishedAt: s.created_at,
    ...(description ? { description } : {}),
  };
}

/** A link story without the submitter's text gets its page's description or article opening, as an HN story does; a general page other than a home page (`isGeneralPage`) none: a project's own post has no Show HN title to tell it by. */
async function withDescription(story: LobstersStory): Promise<LobstersStory> {
  if (story.description || story.url === story.commentsUrl || isGeneralPage(story.url, false)) return story;
  return { ...story, ...(await storyText(story.url, story.title)) };
}

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------

export async function fetchLobstersData(): Promise<LobstersData> {
  const seen = new Map<string, LobstersStory>();
  const dataIds = new Set<string>();

  try {
    await Promise.all(
      [...AI_TAG_URLS, ...DATA_TAG_URLS].map(async (tagUrl) => {
        try {
          const resp = await fetch(tagUrl, {
            headers: { "User-Agent": "daily-diff/1.0" },
          });

          if (!resp.ok) {
            console.error(`  [lobsters] ${tagUrl}: HTTP ${resp.status}`);
            return;
          }

          const raw = (await resp.json()) as LobstersApiStory[];
          for (const s of raw) {
            if (!seen.has(s.short_id)) seen.set(s.short_id, toLobstersStory(s));
            // A story under both halves' tags (`databases` and `ai`) is data's: the AI half has more.
            if (DATA_TAG_URLS.includes(tagUrl)) dataIds.add(s.short_id);
          }
        } catch (err) {
          console.error(`  [lobsters] ${tagUrl}: ${err}`);
        }
      }),
    );

    const since = nowMs() - LOBSTERS_DAYS * 24 * 60 * 60 * 1000;
    const top = (half: LobstersStory[]) =>
      half
        .filter((s) => new Date(s.publishedAt).getTime() > since)
        .sort((a, b) => b.score - a.score)
        .slice(0, LOBSTERS_TOP);
    const all = [...seen.values()];
    const stories = await Promise.all(
      [...top(all.filter((s) => !dataIds.has(s.id))), ...top(all.filter((s) => dataIds.has(s.id)))]
        .sort((a, b) => b.score - a.score)
        .map(withDescription),
    );

    console.log(`  [lobsters] ${stories.length} stories (from ${seen.size} unique)`);
    return { stories, fetchSuccess: stories.length > 0 };
  } catch (err) {
    console.error(`  [lobsters] fetch failed: ${err}`);
    return { stories: [], fetchSuccess: false };
  }
}
