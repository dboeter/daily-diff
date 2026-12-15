/** `s` with every RegExp metacharacter escaped, to match it literally inside a pattern. */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Zero-width and bidi control characters (U+200B–U+200F, U+061C, U+202A–U+202E, U+2066–U+2069, U+FEFF).
 * Feeds and titles carry them (Postgres Weekly's "#\u200B677", an emoji's joiner); they show nothing,
 * and Roadbook's Gate 0 refuses to close a ticket whose range adds one, digest commits included.
 */
const INVISIBLE_RE = /[\u200B-\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF]/g;

/** `s` without its invisible characters, as `saveFile` writes every file. */
export function dropInvisible(s: string): string {
  return s.replace(INVISIBLE_RE, "");
}
