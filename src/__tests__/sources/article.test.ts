import { describe, expect, it } from "vitest";
import { parseArticle } from "../../sources/article.ts";

describe("the page's own title", () => {
  const LOGO = '<header><h1><a href="/">Redis</a></h1></header>';
  const LONG_NAME = "Microsoft Security Response Center";
  const siteName = (name: string) => `<meta property="og:site_name" content="${name}">`;
  const titleOf = (title: string, body: string) =>
    parseArticle(`<title>${title}</title><body>${body}<p>Update to the new version.</p></body>`).title;

  it.each([
    ["a logo with the title's first word", "Redis 8.2.3 fixes a flaw | Redis", LOGO],
    [
      "a logo above the heading",
      "Redis 8.2.3 fixes a flaw | Redis",
      `${LOGO}<h1>Redis 8.2.3 fixes a flaw</h1>`,
    ],
    ["a name in front, the shorter part", "Redis | Security incident: development systems", LOGO],
    [
      "a longer name in front that the page gives its site",
      `${LONG_NAME} | CVE-2026-1234`,
      `${siteName(LONG_NAME)}<h1>${LONG_NAME}</h1>`,
    ],
    [
      "a longer name in front, with the article's heading under the logo",
      `${LONG_NAME} | CVE-2026-1234`,
      `<h1>${LONG_NAME}</h1><h2>CVE-2026-1234</h2>`,
    ],
    [
      "a longer name in front, with the article's heading above the footer",
      `${LONG_NAME} | CVE-2026-1234`,
      `<h1>CVE-2026-1234</h1><footer><h1>${LONG_NAME}</h1></footer>`,
    ],
  ])("is not the site's name: %s", (_name, title, body) => {
    expect(titleOf(title, body)).toBe(title);
  });

  it.each([
    [
      "in a <header>",
      "A model by hand | Vals AI",
      "<article><header><h1>A model by hand</h1></header></article>",
    ],
    ["the page's second <h1>", "A model by hand — LessWrong", "<h1>248</h1><h1>A model by hand</h1>"],
    ["with the name stuck to it", "A model by hand- Google Blog", "<h1>A model by hand</h1>"],
  ])("ends where the heading does: %s", (_name, title, body) => {
    expect(titleOf(title, body)).toBe("A model by hand");
  });

  it("ends where the name begins that the page gives its site, with a logo of that name too", () => {
    const body = `${siteName("Redis")}${LOGO}<h1>Redis 8.2.3 fixes a flaw</h1>`;
    expect(titleOf("Redis 8.2.3 fixes a flaw | Redis", body)).toBe("Redis 8.2.3 fixes a flaw");
  });

  it.each([
    [
      "the <h1> leaves it out",
      "AI writes a public internet every 15 days: comparing the volumes",
      "<h1>AI writes a public internet every 15 days</h1>",
    ],
    [
      "an <h2> leaves it out",
      "Claude Code 2.0 rollout - what went wrong",
      "<h1>Claude Code 2.0 rollout - what went wrong</h1><h2>Claude Code 2.0 rollout</h2>",
    ],
  ])("keeps its end when %s", (_name, title, body) => {
    expect(titleOf(title, body)).toBe(title);
  });
});

describe("the page's sentences", () => {
  const sentencesOf = (body: string) => parseArticle(`<body>${body}</body>`).sentences;
  const texts = (body: string) => sentencesOf(body).map((s) => s.text);

  it("do not end where the source wraps its text or a tag", () => {
    const wrapped = `<p>If you installed Redis from our APT repository,
      you should replace the signing key before your next install. Then
      run <a
        href="https://redis.example/apt"
        class="link">apt update</a> again.</p>
      <p>Other packages are safe.</p>`;
    expect(texts(wrapped)).toEqual([
      "If you installed Redis from our APT repository, you should replace the signing key before your next install.",
      "Then run apt update again.",
      "Other packages are safe.",
    ]);
  });

  // The WireGuard mailing list's page of December 2026 is one <pre>, wrapped at 72 characters.
  it("end at a blank line of preformatted text, not at its other line breaks", () => {
    const mail = `<PRE>Hey folks,

If you can't pre-share a key like that, you can run a variety of
key exchanges.

== Fixed versions ==

Update to 1.0.4
</PRE>`;
    expect(texts(mail)).toEqual([
      "Hey folks,",
      "If you can't pre-share a key like that, you can run a variety of key exchanges.",
      "== Fixed versions ==",
      "Update to 1.0.4",
    ]);
  });

  it("stand under the whole heading, also one that is broken over lines", () => {
    const body = `<h2>What you<br>should
      do</h2><p>Replace the key.</p>`;
    expect(sentencesOf(body)).toEqual([{ under: "What you should do", text: "Replace the key." }]);
  });
});
