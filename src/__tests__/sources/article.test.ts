import { describe, expect, it } from "vitest";
import { parseArticle } from "../../sources/article.ts";

describe("the page's own title", () => {
  const LOGO = '<header><h1><a href="/">Redis</a></h1></header>';
  const titleOf = (title: string, body: string) =>
    parseArticle(`<title>${title}</title><body>${body}<p>Update to the new version.</p></body>`).title;

  it.each([
    ["with the heading under it", `${LOGO}<h1>Redis 8.2.3 fixes a flaw</h1>`, "Redis 8.2.3 fixes a flaw"],
    ["as the only <h1>", LOGO, "Redis 8.2.3 fixes a flaw | Redis"],
  ])("is not a logo %s", (_name, body, expected) => {
    expect(titleOf("Redis 8.2.3 fixes a flaw | Redis", body)).toBe(expected);
  });

  it("is not a logo whose site puts its name first", () => {
    const title = "Redis | Security incident: development systems";
    expect(titleOf(title, LOGO)).toBe(title);
  });

  it.each([
    [
      "stands in a <header>",
      "| Vals AI",
      "<article><header><h1>Built by hand, layer by layer</h1></header></article>",
    ],
    ["is the page's second <h1>", "— LessWrong", "<h1>248</h1><h1>Built by hand, layer by layer</h1>"],
  ])("ends where the heading does when that %s", (_name, site, body) => {
    expect(titleOf(`Built by hand, layer by layer ${site}`, body)).toBe("Built by hand, layer by layer");
  });

  it("ends before a site's name that is stuck to it", () => {
    const heading = "How Google builds an AI platform with ADK and MCP";
    expect(titleOf(`${heading}- Google Developers Blog`, `<h1>${heading}</h1>`)).toBe(heading);
  });

  it("keeps a subtitle that the heading leaves out", () => {
    const title = "AI writes a public internet every 15 days: comparing the volumes";
    expect(titleOf(title, "<h1>AI writes a public internet every 15 days</h1>")).toBe(title);
  });
});
