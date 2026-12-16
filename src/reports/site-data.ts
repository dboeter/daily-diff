/**
 * Compile the published digest once at site build time. The section and entry boundaries
 * are data, including for archived reports. Only rich text inside a field is HTML.
 * The client sanitizes the assembled page just as it sanitizes the Markdown fallback.
 */
import { marked, Parser, type MarkedToken, type Tokens } from "marked";

type Block =
  | { kind: "table"; columns: string[]; align: Tokens.Table["align"]; rows: string[][] }
  | { kind: "list"; items: string[] }
  | { kind: "group" | "paragraph" | "quote" | "fragment"; html: string }
  | { kind: "divider" };

interface Section {
  heading: string;
  blocks: Block[];
}

export function siteData(markdown: string) {
  const options = { breaks: true, gfm: true };
  const parser = new Parser(options);
  const inline = (cell: Tokens.TableCell) => parser.parseInline(cell.tokens);
  function block(token: MarkedToken): Block {
    switch (token.type) {
      case "table":
        return {
          kind: "table",
          columns: token.header.map(inline),
          align: token.align,
          rows: token.rows.map((row: Tokens.TableCell[]) => row.map(inline)),
        };
      case "list":
        if (!token.ordered && !token.items.some((item: Tokens.ListItem) => item.task)) {
          return {
            kind: "list",
            items: token.items.map((item: Tokens.ListItem) => parser.parse(item.tokens)),
          };
        }
        break;
      case "paragraph":
        return { kind: "paragraph", html: parser.parseInline(token.tokens) };
      case "blockquote":
        return { kind: "quote", html: parser.parse(token.tokens) };
      case "heading":
        if (token.depth === 3) return { kind: "group", html: parser.parseInline(token.tokens) };
        break;
      case "hr":
        return { kind: "divider" };
    }
    // Preserve uncommon blocks such as code samples and ordered lists.
    return { kind: "fragment", html: parser.parse([token]) };
  }
  const header: Block[] = [];
  const sections: Section[] = [];
  let title = "";
  // No lexer extensions are registered, so every token is a built-in type.
  for (const token of marked.lexer(markdown, options) as MarkedToken[]) {
    if (token.type === "space") continue;
    if (token.type === "heading" && token.depth === 1 && !title) {
      title = parser.parseInline(token.tokens);
    } else if (token.type === "heading" && token.depth === 2) {
      sections.push({ heading: parser.parseInline(token.tokens), blocks: [] });
    } else {
      (sections.at(-1)?.blocks ?? header).push(block(token));
    }
  }
  return { version: 1, title, header, sections };
}
