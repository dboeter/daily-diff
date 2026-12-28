/**
 * The Data & AI Policy sources that need their own module (a plain RSS feed is config-driven:
 * config.yml `policy.feeds`). Adding a source = one module exporting a
 * `PolicySource["fetch"]`, one line in POLICY_SOURCES, and its config.
 */

import type { PolicyConfig } from "../core/config.ts";
import type { PolicyItem, PolicyState } from "./items.ts";
import { fetchEurLex } from "./eurlex.ts";
import { fetchEuroparl } from "./europarl.ts";
import { fetchTweedeKamer } from "./tweedekamer.ts";
import { fetchHaveYourSay } from "./haveyoursay.ts";
import { fetchOpenStates } from "./openstates.ts";
import { fetchFederalRegister } from "./federalregister.ts";
import { fetchCongress } from "./congress.ts";
import { fetchInternetConsultatie } from "./internetconsultatie.ts";
import { fetchCommissionMail } from "./commission-mail.ts";
import { fetchCuria } from "./curia.ts";

export interface PolicySourceContext {
  config: PolicyConfig;
  now: Date;
  /** The UTC date of the run (the digest folder). */
  dateStr: string;
  /** The saved state; null on a first run or a malformed file. */
  state: PolicyState | null;
  /**
   * For a source that keeps only the matches of a longer list: the list's length. With entries
   * listed and none kept the source reached its site, so it is not quiet (`nextZeroSince`).
   */
  listed?: (count: number) => void;
}

export interface PolicySource {
  /** For the log. */
  name: string;
  /**
   * Every current item, new or not: fetchPolicyData drops what the state has
   * seen. Throws on failure; the run then counts the source as failed.
   */
  fetch: (ctx: PolicySourceContext) => Promise<PolicyItem[]>;
}

export const POLICY_SOURCES: PolicySource[] = [
  { name: "EUR-Lex", fetch: fetchEurLex },
  { name: "European Parliament", fetch: fetchEuroparl },
  { name: "Tweede Kamer", fetch: fetchTweedeKamer },
  { name: "Have your say", fetch: fetchHaveYourSay },
  { name: "Federal Register + Regulations.gov", fetch: fetchFederalRegister },
  { name: "Congress.gov", fetch: fetchCongress },
  { name: "Open States", fetch: fetchOpenStates },
  { name: "Internetconsultatie", fetch: fetchInternetConsultatie },
  { name: "Commission mail", fetch: fetchCommissionMail },
  { name: "Court of Justice of the EU", fetch: fetchCuria },
];
