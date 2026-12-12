/**
 * EUR-Lex via the Publications Office's Cellar SPARQL endpoint (no key): EU
 * acts and preparatory documents whose English title names a subject of the data
 * & AI policy scope (TITLE_TERMS) or a watchlisted regulation number. The stage
 * comes from the CELEX number.
 *
 * `work_date_document` is the document's own date, not when it entered
 * EUR-Lex: consolidated texts and late publications arrive back-dated, so each
 * run queries a 30-day look-back and the state (`stages`) drops what an
 * earlier run reported.
 */

import type { PolicyItem } from "./items.ts";
import type { PolicySourceContext } from "./sources.ts";
import { fetchOk } from "../core/http.ts";
import { daysBefore } from "../core/date.ts";

const SPARQL_URL = "https://publications.europa.eu/webapi/rdf/sparql";
const LOOKBACK_DAYS = 30;
// Longer than http.ts's default: a year's look-back took 19 s on 2026-10-13; 30 days answers in seconds.
const SPARQL_TIMEOUT_MS = 60_000;

/** A regulation or directive number in the watchlist (`2024/1689`); procedures (`2025/0359(COD)`) are the EP's. */
const ACT_NUMBER_RE = /^\d{4}\/\d{1,4}$/;

const SECTOR_5_STAGES: Record<string, string> = {
  PC: "Commission proposal",
  AP: "Parliament position",
  AG: "Council position",
  IP: "Parliament resolution",
  DC: "Commission communication",
};

const SECTOR_3_STAGES: Record<string, string> = {
  R: "Regulation adopted",
  L: "Directive adopted",
  D: "Decision adopted",
};

/**
 * The stage a CELEX number stands for; null drops the document. Dropped: staff
 * working documents (`SC`, each accompanies a proposal that is listed itself)
 * and numbers without a sector digit (`C/2026/04668`, an EPSO notice that
 * matched the AI title search). Other types get a generic stage and Jev judges them.
 */
export function celexStage(celex: string): string | null {
  if (/^0\d{4}[A-Z]/.test(celex)) return "Consolidated text";
  const m = celex.match(/^([35])\d{4}([A-Z]{1,2})\d/);
  if (!m) return null;
  const [, sector, type] = m;
  if (sector === "3") {
    if (/R\(\d+\)$/.test(celex)) return "Corrigendum";
    return SECTOR_3_STAGES[type!] ?? "Published in the Official Journal";
  }
  if (type === "SC") return null;
  return SECTOR_5_STAGES[type!] ?? "Preparatory document";
}

/**
 * The scope's subjects as they appear in EU act titles, matched case-insensitively. Phrases, not "data":
 * hundreds of titles name statistical, fisheries or customs data. Not "cybersecurity": it brought in ENISA's
 * annual accounts (lab, 2026-12-12); NIS2 and CRA acts name their act number, which the watchlist adds.
 * Jev judges what the titles let in.
 */
const TITLE_TERMS = [
  "artificial intelligence",
  "personal data",
  "data protection",
  "privacy",
  "data act",
  "data governance",
  "data space",
  "health data",
  "cloud",
  "cyber resilience",
];

export function eurLexQuery(since: string, actNumbers: string[]): string {
  // Act numbers are digits and a slash, the terms plain words: nothing to escape in the regex.
  const terms = [...TITLE_TERMS, ...actNumbers].join("|");
  return `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?celex ?date ?title WHERE {
  ?work cdm:resource_legal_id_celex ?celex ;
        cdm:work_date_document ?date .
  ?expr cdm:expression_belongs_to_work ?work ;
        cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> ;
        cdm:expression_title ?title .
  FILTER(?date >= "${since}"^^xsd:date)
  FILTER(REGEX(STR(?title), "${terms}", "i"))
} ORDER BY DESC(?date) LIMIT 200`;
}

interface SparqlResults {
  results: { bindings: Record<"celex" | "date" | "title", { value: string }>[] };
}

/** One item per CELEX (a work can have several English expressions), in result order. */
export function parseEurLexResults(json: unknown): PolicyItem[] {
  const seen = new Set<string>();
  return (json as SparqlResults).results.bindings.flatMap((b): PolicyItem[] => {
    const celex = b.celex.value;
    const stage = celexStage(celex);
    if (!stage || seen.has(celex)) return [];
    seen.add(celex);
    return [
      {
        id: `celex:${celex}`,
        // Full: Jev and the prompts read it; the table truncates it (policyTitleLabel).
        title: b.title.value.replace(/\s+/g, " ").trim(),
        link: `https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:${celex}`,
        published: b.date.value,
        description: "",
        source: "EUR-Lex",
        jurisdiction: "eu",
        jevOnly: false,
        stage,
      },
    ];
  });
}

export async function fetchEurLex(ctx: PolicySourceContext): Promise<PolicyItem[]> {
  // From the UTC date: compared with a document's own date, which has no time zone.
  const since = daysBefore(ctx.now.toISOString().slice(0, 10), LOOKBACK_DAYS);
  const res = await fetchOk(SPARQL_URL, {
    method: "POST",
    headers: {
      Accept: "application/sparql-results+json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      query: eurLexQuery(
        since,
        ctx.config.watchlist.eu.filter((w) => ACT_NUMBER_RE.test(w)),
      ),
    }).toString(),
    timeoutMs: SPARQL_TIMEOUT_MS,
  });
  return parseEurLexResults(await res.json());
}
