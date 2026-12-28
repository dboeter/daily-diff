const STOPWORDS = new Set(
  "a an and are as at be by for from has have in is it its of on or that the their this to was with you your yours".split(
    " ",
  ),
);

/**
 * Lowercased words minus stopwords, a plural "s" cut so "agents" matches "agent", a possessive
 * dropped and hyphenated words split, so "OpenAI's open-source" matches "OpenAI open source": the
 * words two texts are compared by.
 */
export function contentWords(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/['’]s\b/g, "")
      .match(/[\p{L}\p{N}][\p{L}\p{N}+#]*/gu) ?? []
  )
    .filter((w) => !STOPWORDS.has(w))
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
}
