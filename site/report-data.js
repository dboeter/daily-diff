/* global sanitizeReport, isDailyView, dayFile, fileOf, renderMarkdown, reportText, EDITION_FILE */
// The build compiles each daily page to sections, lists and table rows (site-data.ts).
// All rich text crosses the same sanitization boundary as the Markdown fallback.
function renderPageData(page) {
  if (page?.version !== 1 || !page.title) return null;
  const rich = (value) => {
    if (typeof value !== "string") throw new TypeError("Expected rich text");
    return value;
  };
  const table = ({ columns, align, rows }) => {
    const row = (cells, tag) => {
      if (cells.length !== columns.length) throw new TypeError("Invalid row");
      return (
        "<tr>" +
        cells
          .map((cell, i) => {
            const attr = ["left", "right", "center"].includes(align[i]) ? ` align="${align[i]}"` : "";
            return `<${tag}${attr}>${rich(cell)}</${tag}>`;
          })
          .join("") +
        "</tr>"
      );
    };
    return (
      "<table><thead>" +
      row(columns, "th") +
      "</thead><tbody>" +
      rows.map((cells) => row(cells, "td")).join("") +
      "</tbody></table>"
    );
  };
  const block = (b) => {
    switch (b.kind) {
      case "table":
        return table(b);
      case "list":
        return "<ul>" + b.items.map((item) => `<li>${rich(item)}</li>`).join("") + "</ul>";
      case "quote":
        return `<blockquote>${rich(b.html)}</blockquote>`;
      case "paragraph":
        return `<p>${rich(b.html)}</p>`;
      case "group":
        return `<h3>${rich(b.html)}</h3>`;
      case "divider":
        return "<hr>";
      case "fragment":
        return rich(b.html);
      default:
        throw new TypeError("Unknown page block");
    }
  };
  try {
    const html =
      `<h1>${rich(page.title)}</h1>` +
      page.header.map(block).join("") +
      page.sections.map((s) => `<h2>${rich(s.heading)}</h2>` + s.blocks.map(block).join("")).join("");
    return sanitizeReport(html);
  } catch {
    // Older clients may encounter a newer block type during deployment.
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html
async function reportHtml(date, report) {
  if (isDailyView(date, report)) {
    const html = renderPageData(await dayFile(date, fileOf(date, report) + ".page.json"));
    if (html) return html;
  }
  return renderMarkdown(await reportText(date, report));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html
async function editionHtml(date) {
  const page = renderPageData(await dayFile(date, "daily.page.json"));
  if (page) return page;
  const md = await dayFile(date, EDITION_FILE);
  return typeof md === "string" && /^# \S/m.test(md) ? renderMarkdown(md) : null;
}
