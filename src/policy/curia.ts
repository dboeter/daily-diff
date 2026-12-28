/**
 * The EU Court of Justice's press releases (no key), so a ruling or an Advocate General's opinion on AI
 * or data can become a policy item. Its RSS feed holds the newest 10, about four a week (188 by
 * 2026-12-17). It is no `policy.feeds` entry because its titles say nothing about the case ("183/2026 :
 * 17 December 2026 - Judgment of the Court in Case C-308/25"): the release's headline, the case's name
 * and the area of law are lines of the description.
 */

import type { PolicyItem } from "./items.ts";
import type { PolicySourceContext } from "./sources.ts";
import { fetchOk } from "../core/http.ts";
import { parseRssItems, plainText, recentNewsItems } from "../core/rss.ts";

/** In English; in French when a release has no English version. */
export const CURIA_FEED = "https://curia.europa.eu/site/rss.jsp?lang=en&secondLang=fr";

const LINE_BREAK_RE = /<br\s*\/?>/i;
/** What opens a feed title before the decision: "183/2026 : 17 December 2026 - ". */
const TITLE_REFERENCE_RE = /^\d+\/\d{4} : .*? - /;

/** The feed's releases, each titled with its headline; the decision, the case and the area of law describe it. */
export function parseReleases(xml: string): PolicyItem[] {
  const lines = (html: string) =>
    html
      .split(LINE_BREAK_RE)
      .map((line) => plainText(line))
      .join("\n");
  return parseRssItems(xml, lines).map((i) => {
    const [caseName = "", area = "", ...headline] = i.description.split("\n");
    // plainText for the no-break space in an appeal's case number ("C-751/22 P").
    const decision = plainText(i.title.replace(TITLE_REFERENCE_RE, ""));
    return {
      ...i,
      title: headline.join(" ").trim() || decision,
      description: [[decision, caseName].filter(Boolean).join(", "), area]
        .filter(Boolean)
        .map((part) => `${part}.`)
        .join(" "),
      source: "Court of Justice of the EU",
      jurisdiction: "eu",
      jevOnly: false,
    };
  });
}

/** The releases within the news age limit. `listed` counts the whole feed: the Court has weeks without a ruling. */
export async function fetchCuria(ctx: PolicySourceContext): Promise<PolicyItem[]> {
  const releases = parseReleases(await (await fetchOk(CURIA_FEED)).text());
  ctx.listed?.(releases.length);
  return recentNewsItems(releases, ctx.now);
}
