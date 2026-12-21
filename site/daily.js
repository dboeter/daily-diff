// The presentation of the daily pages, and the Highlights list every page shares. A classic script,
// loaded before the main one in index.html: the two share one global scope, so no top-level name may
// be declared in both. It only declares; the functions read the main script's HIGHLIGHTS_HEADING,
// COMING_UP_HEADING and livePages when they are called.
//
// The layout is made by moving and wrapping the nodes of the rendered report, so text, links, entry
// anchors and search stay whole. Search compares a block's whole text with its Markdown line
// (findOnPage), so a label this file adds is CSS, an aria-label or a block of its own with data-ui.
/* global document, Node, livePages, HIGHLIGHTS_HEADING, COMING_UP_HEADING, focusHeading, reducedMotion */

// The headings are those of src/core/strings.ts; a section with any other heading is an update.
const ACTION_HEADING = "Action required";
const RELEASES_HEADING = "Releases this week";
const COMMUNITY_HEADINGS = ["News & discussion", "News & commentary", "Spotted"];
// Lines about the run, not the news: the quiet projects, the sections without news, the attribution.
// Not "Unavailable today": a project that could not be checked stays in sight.
const ABOUT_LINE =
  /^(Quiet [^:]{1,20}:|Nothing new from |No new posts |No new models |No stealth models |This digest is auto-generated )/;
// From this date every section ends at a rule or the next `##` (the page grammar); pages before it stay as they were.
const DAILY_VIEW_SINCE = "2026-11-18";
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html and report-data.js
const isDailyView = (date, report) => date >= DAILY_VIEW_SINCE && livePages().includes(report);
// How much of a group shows before its "more" block.
const UPDATES_SHOWN = 6;
const PRODUCTS_SHOWN = 10;
const STORIES_SHOWN = 8;
// Concise summaries up to this length open by default so readers can scan without micro-clicking.
const AUTO_OPEN_SUMMARY_CHARS = 320;
// The longest text set as a headline when it has no end to cut at, and the longest first sentence
// that replaces a vague title.
const HEADLINE_CHARS = 160;
const LEAD_CHARS = 200;
// Opens a Highlight about something going away (GOING_AWAY in src/core/strings.ts).
const GOING_AWAY = "−";

// ── Text rules, without a DOM ──

/** Where a `##` section of a daily page goes. */
function sectionKind(name) {
  if (name === HIGHLIGHTS_HEADING) return "highlights";
  if (name === ACTION_HEADING) return "action";
  if (name === COMING_UP_HEADING) return "dates";
  return COMMUNITY_HEADINGS.includes(name) ? "community" : "updates";
}

/** A Highlight's text without its going-away sign, and whether it had one. */
function splitSign(text) {
  const gone = text.startsWith(`${GOING_AWAY} `);
  return { gone, text: gone ? text.slice(GOING_AWAY.length + 1) : text };
}

/**
 * Where an update's headline ends and its details begin, as an index in its text; -1 to show it
 * whole. Only split at a sentence boundary outside links and code.
 */
function headlineEnd(text, canCut) {
  if (text.trim().length <= HEADLINE_CHARS) return -1;
  const ends = (re) =>
    [...text.matchAll(re)].map((m) => m.index + m[0].length).filter((i) => canCut(i) && text.slice(i).trim());
  const abbreviation = /(^|[\s(])(\p{L}\.)+$|\b(vs|etc|No|Inc|Corp|Dr|St|approx)\.$/u;
  const sentence =
    ends(/[.!?][”"’)]*(?=\s+[^\s\p{Ll}])/gu).find((i) => !abbreviation.test(text.slice(0, i))) ?? -1;
  return sentence;
}

/**
 * The parts of a vendor's title that only repeat or pad it, as [from, to] ranges in order: a stage
 * given twice ("( GA ) (GA)"), the feed's status before the same stage in words ("[Launched]
 * Generally Available: …"), a maker's name before itself ("DeepSeek: DeepSeek V4.1"), and the spaces
 * inside brackets. Nothing that states something once is a part.
 */
function redundantParts(title) {
  const parts = [];
  const add = (re) => {
    for (const m of title.matchAll(re)) {
      const [from, to] = [m.index, m.index + m[0].length];
      if (to > from && !parts.some(([a, b]) => from < b && to > a)) parts.push([from, to]);
    }
  };
  add(/\(\s*([^()]+?)\s*\)\s*(?=\(\1\))/g);
  add(/^\[Launched\]\s+(?=Generally Available\b)/gi);
  add(/^\[In preview\]\s+(?=(Public|Private) Preview\b)/gi);
  add(/^([^:]{2,40}): (?=\1\s)/g);
  add(/(?<=\()\s+|\s+(?=\))/g);
  return parts.sort((a, b) => a[0] - b[0]);
}

/** Whether a vendor's title names a thing without saying what changed about it. */
function isVagueTitle(title) {
  const name = title.replace(/\s*\([^()]*\)\s*$/, "").trim();
  return (
    /\bthe following\b/i.test(name) ||
    /^(upcoming )?(behavior |breaking )?changes? (for|to|in)\b/i.test(name) ||
    /\b(enhancements?|improvements?|updates?|fixes)$/i.test(name) ||
    // "Databricks Runtime 19: December 14, 2026"
    /: \p{Lu}\p{Ll}+ \d{1,2}, \d{4}$/u.test(name) ||
    name.split(/\s+/).length <= 2
  );
}

// A summary that opens with what to do, as a deprecation's does, names no event: never a headline.
const INSTRUCTION =
  /^(Recommended:|(Add|Allow|Audit|Back up|Change|Check|Clone|Configure|Disable|Enable|Ensure|Export|Migrate|Move|Opt|Pin|Plan|Rebuild|Remove|Rename|Replace|Review|Rotate|Run|Set|Stop|Switch|Test|Update|Upgrade|Use|Verify)\s)/;

/**
 * How a row shows its summary, given its title and the summary's first sentence: 'folded' behind
 * Details when the title says what happened; for a vague title, 'lead' when that sentence becomes
 * the headline (the title stays under it, as the source), or 'explained' when it stands under the
 * title, being too long for a headline or an instruction.
 */
function summaryForm(title, sentence, column = "Item", missingStage = false) {
  // A bill title may be in the jurisdiction's language. Without a stage the English
  // summary is the only visible account of what happened. Keep model and project names.
  if (!["Item", "Post"].includes(column) || !(missingStage || isVagueTitle(title))) return "folded";
  const text = sentence.trim();
  return text.length > LEAD_CHARS || INSTRUCTION.test(text) ? "explained" : "lead";
}

// ── Highlights ──

/** A Highlights list in the one editorial style of every page; the going-away sign becomes a label (CSS). */
function editorialList(ul) {
  ul.classList.add("headlines");
  for (const li of ul.children) {
    // A loose list (blank lines between items) wraps each item's text in a <p>.
    const first = li.firstElementChild?.tagName === "P" ? li.firstElementChild.firstChild : li.firstChild;
    if (first?.nodeType !== Node.TEXT_NODE) continue;
    const { gone, text } = splitSign(first.data);
    if (!gone) continue;
    first.data = text;
    li.classList.add("gone");
  }
}

// ── Parts of a daily page ──

/** A collapsed block of a daily page. Its label is not the report's text, so search passes it over. */
function makeFold(className, label, nodes) {
  const details = document.createElement("details");
  details.className = `fold ${className}`;
  const summary = document.createElement("summary");
  summary.dataset.ui = "";
  summary.textContent = label;
  details.append(summary, ...nodes);
  return details;
}

/** An item's details, behind a toggle that names the item to a screen reader. */
function makeDetail(nodes, title) {
  const body = document.createElement("div");
  body.append(...nodes);
  const detail = makeFold("detail", "", [body]);
  detail.firstChild.setAttribute("aria-label", `Details: ${title.trim()}`);
  const len = body.textContent.replace(/\s+/g, " ").trim().length;
  if (len > 0 && len <= AUTO_OPEN_SUMMARY_CHARS) detail.open = true;
  return detail;
}

function markElementSignals(target, badgeHost, fullText) {
  const text = badgeHost?.textContent ?? fullText ?? "";
  const hasBreaking = text.includes("⚠️");
  const hasAi = text.includes("🤖");
  const hasSecurity = text.includes("🔓");
  const isUnconfirmed = hasSecurity && /not confirmed by/i.test(fullText ?? text);
  if (hasBreaking) target.dataset.signalBreaking = "1";
  if (hasAi) target.dataset.signalAi = "1";
  if (hasSecurity) target.dataset.signalSecurity = "1";
  if (isUnconfirmed) target.dataset.signalUnconfirmed = "1";
  if (!badgeHost) return;
  const labels = [];
  if (hasSecurity) labels.push(isUnconfirmed ? "Security (unconfirmed)" : "Security");
  if (hasBreaking) labels.push("Breaking");
  if (hasAi) labels.push("AI");
  if (labels.length) badgeHost.dataset.signals = labels.join(" · ");
}

function markRowCountdown(tr, pageDate) {
  if (!pageDate) return;
  const time = tr.querySelector("td.date time[datetime]");
  const iso = time?.getAttribute("datetime");
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
  const from = Date.parse(`${pageDate}T00:00:00Z`);
  const to = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return;
  const days = Math.round((to - from) / 86400000);
  const cell = time.closest("td.date");
  if (!cell) return;
  if (days < 0) {
    tr.dataset.urgency = "soon";
    cell.dataset.countdown = "Due";
  } else if (days <= 7) {
    tr.dataset.urgency = "soon";
    cell.dataset.countdown = days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days}d`;
  } else if (days <= 30) {
    tr.dataset.urgency = "upcoming";
    cell.dataset.countdown = `In ${days}d`;
  }
}

/** A heading at another level, its content moved. */
function retag(heading, tag, className = "") {
  const h = document.createElement(tag);
  if (className) h.className = className;
  h.append(...heading.childNodes);
  heading.remove();
  return h;
}

/** Wraps nodes that stand next to each other in a span, in their place. */
function wrapNodes(nodes, className) {
  const span = document.createElement("span");
  span.className = className;
  nodes[0].before(span);
  span.append(...nodes);
  return span;
}

/** A box's text up to the end of its headline (headlineEnd), and the nodes after it, still in place. */
function splitBox(box) {
  const text = box.textContent;
  const texts = [];
  let pos = 0;
  for (const node of box.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) texts.push({ node, from: pos, to: pos + node.length });
    pos += node.textContent.length;
  }
  const textAt = (i) => texts.find((t) => i > t.from && i <= t.to);
  const end = headlineEnd(text, (i) => !!textAt(i));
  if (end === -1) return { first: text, rest: [] };
  const { node, from } = textAt(end);
  const rest = [];
  for (let n = node.splitText(end - from); n; n = n.nextSibling) rest.push(n);
  return { first: text.slice(0, end), rest };
}

/**
 * A repo entry's bold label ("Release:", with an issue's number) as a line above its headline. A
 * release link that is only a version gets its project's name (CSS), so the headline reads alone.
 */
function labelEntry(box, project) {
  const [label, gap, link, after] = box.childNodes;
  const kind =
    label?.nodeName === "STRONG" &&
    /^(Release|Prerelease|Hot issue|News):$/.exec(label.textContent.trim())?.[1];
  if (!kind) return null;
  const linked = gap?.nodeType === Node.TEXT_NODE && !gap.data.trim() && link?.nodeName === "A";
  if (kind === "Hot issue" && linked && after?.nodeType === Node.TEXT_NODE && /^: \S/.test(after.data)) {
    after.splitText(2);
    wrapNodes([label, gap, link, after], "entry-label");
    return kind;
  }
  if (project && linked && /^v?\d[\w.+-]*$/.test(link.textContent)) link.dataset.project = project;
  wrapNodes([label], "entry-label");
  return kind;
}

/** Folds a list item's text after its headline. */
function foldListItem(li, project = "") {
  const box = li.children.length === 1 && li.firstElementChild.tagName === "P" ? li.firstElementChild : li;
  if (box.querySelector("ul, ol, p, pre, table, br")) {
    markElementSignals(li, null, li.textContent);
    return;
  }
  const kind = labelEntry(box, project);
  if (kind) li.dataset.kind = kind.toLowerCase().replace(/\s+/g, "-");
  const { first, rest } = splitBox(box);
  // A long sentence that does not divide reads as prose, not as a headline.
  if (!rest.length && first.trim().length > HEADLINE_CHARS) {
    markElementSignals(li, box, li.textContent);
    return;
  }
  const detail = rest.length ? [makeDetail(rest, first)] : [];
  const headline = document.createElement("span");
  headline.className = "headline";
  headline.append(...box.childNodes);
  box.append(headline);
  markElementSignals(li, headline, li.textContent);
  li.append(...detail);
}

/** Takes a title's redundant parts out of sight; they stay in its text, for search and a screen reader. */
function tidyTitle(link) {
  const node = link.firstChild;
  if (link.childNodes.length !== 1 || node.nodeType !== Node.TEXT_NODE) return;
  // Last first: a split leaves the offsets before it as they were.
  for (const [from, to] of redundantParts(node.data).reverse()) {
    const part = node.splitText(from);
    part.splitText(to - from);
    wrapNodes([part], "sr");
  }
}

/** A row's headline and, behind Details, the rest of its summary (summaryForm). */
function foldRow(tr) {
  const title = tr.querySelector("td.title");
  const prose = tr.querySelector("td.prose:not(.blank)");
  const link = title?.querySelector("a[href]");
  const name = link?.textContent ?? "";
  if (link) tidyTitle(link);
  if (title) markElementSignals(tr, title, tr.textContent);
  if (!title || !prose?.textContent.trim()) return;
  const headers = [...tr.closest("table").tHead.rows[0].cells].map((cell) => cell.textContent.trim());
  const column = headers[title.cellIndex];
  const missingStage = tr.cells[headers.indexOf("Stage")]?.classList.contains("blank");
  const { first, rest } = splitBox(prose);
  const form = link ? summaryForm(name, first, column, missingStage) : "folded";
  if (form === "folded") {
    // Keep the action visible even if the linked title already describes the change.
    if (!tr.closest(".act-now")) prose.append(makeDetail([...prose.childNodes], title.textContent));
    return;
  }
  const detail = rest.length ? [makeDetail(rest, name)] : [];
  if (form === "lead") wrapNodes([...prose.childNodes], "headline");
  prose.append(...detail);
  tr.classList.add(form);
}

/** Moves rows to a table of their own with the same header; for all its rows, the table itself. */
function moveRows(wrap, rows) {
  const table = wrap.querySelector("table");
  if (rows.length === table.tBodies[0].rows.length) return wrap;
  const more = table.cloneNode(false);
  more.append(table.tHead.cloneNode(true), table.tBodies[0].cloneNode(false));
  more.tBodies[0].append(...rows);
  const container = wrap.cloneNode(false);
  container.append(more);
  return container;
}

/** A list's or table's items after the first `shown`, as a block of their own; null when at most one is left over. */
function takeRest(block, shown) {
  const isList = block.tagName === "UL";
  const rest = [...(isList ? block.children : block.querySelectorAll("table.stack > tbody > tr"))].slice(
    shown,
  );
  if (rest.length < 2) return null;
  if (!isList) return { block: moveRows(block, rest), count: rest.length };
  const ul = block.cloneNode(false);
  ul.append(...rest);
  return { block: ul, count: rest.length };
}

/** Blocks with their first items shown; the rest, with any "Also new" links, in one "more" block. */
function showFirst(blocks, shown, name) {
  const out = [];
  const rest = [];
  let count = 0;
  for (const block of blocks) {
    if (block.tagName === "P" && block.textContent.trim().startsWith("Also new:")) {
      rest.push(block);
      count += block.querySelectorAll("a").length;
      continue;
    }
    out.push(block);
    const more = block.matches("ul, .table-wrap") && takeRest(block, shown);
    if (!more) continue;
    rest.push(more.block);
    count += more.count;
  }
  if (rest.length) out.push(makeFold("rest", `${count} more in ${name}`, rest));
  return out;
}

const stackRows = (el) => [...el.querySelectorAll("table.stack > tbody > tr")];

/**
 * An Updates group: its table or list, then its products (`###`), the first few of each in sight.
 * A row whose entry is in `shown`, the rows of Action required, is folded: the anchor is a hash of
 * the row's links and their text, so it is the same note (BigQuery's notes of a day share one URL).
 */
function presentUpdates({ heading, name, body }, shown) {
  const lead = [];
  const products = [];
  const notes = [];
  const repeats = [];
  let repeated = 0;
  for (const el of body) {
    if (el.tagName === "H3") {
      const product = el.textContent.trim();
      products.push({ name: product, nodes: [retag(el, "h4")] });
      continue;
    }
    if (el.tagName === "P" && /^Unavailable /.test(el.textContent.trim())) {
      notes.push(el);
      continue;
    }
    if (el.tagName === "UL") {
      el.classList.add("updates");
      const project = products.at(-1)?.name.replace(/^[^\p{L}\p{N}]+/u, "");
      [...el.children].forEach((li) => foldListItem(li, project));
    }
    const rows = stackRows(el);
    if (name === RELEASES_HEADING) {
      rows.forEach((tr) => {
        tr.dataset.kind = "release";
      });
    }
    rows.forEach(foldRow);
    const again = rows.filter((tr) => tr.dataset.entry && shown.has(tr.dataset.entry));
    if (again.length) {
      const block = moveRows(el, again);
      repeats.push(block);
      repeated += again.length;
      if (block === el) continue;
    }
    (products.at(-1)?.nodes ?? lead).push(el);
  }
  notes.forEach((p) => p.classList.add("aside"));
  const inSight = products.length > PRODUCTS_SHOWN + 1 ? PRODUCTS_SHOWN : products.length;
  const others = products.slice(inSight);
  return [
    retag(heading, "h3", products.length && !lead.length ? "kicker" : ""),
    ...showFirst(lead, UPDATES_SHOWN, name),
    ...(repeats.length ? [makeFold("rest", `${repeated} already under ${ACTION_HEADING}`, repeats)] : []),
    ...products.slice(0, inSight).flatMap((p) => p.nodes),
    ...(others.length
      ? [
          makeFold(
            "rest",
            `${others.length} more: ${others.map((p) => p.name).join(", ")}`,
            others.flatMap((p) => p.nodes),
          ),
        ]
      : []),
    ...notes,
  ];
}

/** Action required: the dates of the next 30 days in sight, the later ones folded. */
function presentActions(body, date) {
  const end = new Date(Date.parse(date) + 30 * 86400000).toISOString().slice(0, 10);
  return body.flatMap((el) => {
    const table = el.querySelector("table.stack");
    if (!table) return [el];
    el.classList.add("act-now");
    table.classList.add("dated");
    stackRows(el).forEach((row) => {
      row.dataset.sectionKind = "action";
      foldRow(row);
      markRowCountdown(row, date);
    });
    const later = [...table.tBodies[0].rows].filter(
      (row) => row.querySelector("td.date time")?.dateTime > end,
    );
    if (!later.length) return [el];
    const rest = moveRows(el, later);
    const fold = makeFold("rest", `${later.length} beyond 30 days`, [rest]);
    return rest === el ? [fold] : [el, fold];
  });
}

function dailyItemMatches(item, filter) {
  if (filter === "all") return true;
  if (filter === "breaking") return item.dataset.signalBreaking === "1";
  if (filter === "ai") return item.dataset.signalAi === "1";
  if (filter === "security") return item.dataset.signalSecurity === "1";
  if (filter === "action") return item.dataset.sectionKind === "action";
  if (filter === "releases") {
    const k = item.dataset.kind;
    return k === "release" || k === "prerelease" || k === "hot-issue";
  }
  if (filter === "spotted") return item.dataset.sectionKind === "spotted";
  return true;
}

function syncSummariesButton(root) {
  const btn = root.querySelector(".dt-summaries");
  if (!btn) return;
  const details = [...root.querySelectorAll("details.detail")];
  if (!details.length) return;
  const anyOpen = details.some((d) => d.open);
  btn.setAttribute("aria-pressed", anyOpen ? "true" : "false");
  btn.textContent = anyOpen ? "Summaries: Shown" : "Summaries: Compact";
}

function resetDailyFilter(root) {
  if (!root) return;
  root.querySelectorAll("[data-dt-hidden]").forEach((el) => {
    el.classList.remove("filter-hidden");
    delete el.dataset.dtHidden;
  });
  root.querySelectorAll("details.fold.rest[data-was-open]").forEach((d) => {
    d.open = d.dataset.wasOpen === "1";
    delete d.dataset.wasOpen;
  });
  root.querySelectorAll(".dt-filter").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.dtFilter === "all" ? "true" : "false");
  });
}

function applyDailyFilter(root, filter) {
  resetDailyFilter(root);
  if (filter === "all") return;
  root.querySelectorAll(".dt-filter").forEach((b) => {
    b.setAttribute("aria-pressed", b.dataset.dtFilter === filter ? "true" : "false");
  });

  const markHidden = (el) => {
    el.classList.add("filter-hidden");
    el.dataset.dtHidden = "1";
  };

  const items = [...root.querySelectorAll("ul.updates > li, table.stack > tbody > tr")].filter(
    (el) => !el.closest("details.about") && !el.closest("ul.headlines"),
  );
  for (const item of items) {
    if (!dailyItemMatches(item, filter)) markHidden(item);
  }

  for (const fold of root.querySelectorAll("details.fold.rest")) {
    fold.dataset.wasOpen = fold.open ? "1" : "0";
    const hasMatch = [...fold.querySelectorAll("ul.updates > li, table.stack > tbody > tr")].some(
      (el) => !el.classList.contains("filter-hidden"),
    );
    if (hasMatch) fold.open = true;
    else markHidden(fold);
  }

  for (const box of root.querySelectorAll("ul.updates, .table-wrap")) {
    if (box.closest("details.about")) continue;
    const rows = [...box.querySelectorAll(":scope > li, :scope > table.stack > tbody > tr")];
    if (rows.length && rows.every((r) => r.classList.contains("filter-hidden"))) markHidden(box);
  }

  for (const h4 of root.querySelectorAll("h4")) {
    let hasVisible = false;
    for (let el = h4.nextElementSibling; el && !/^(H2|H3|H4)$/.test(el.tagName); el = el.nextElementSibling) {
      if (el.matches("details.about, details.fold.rest")) break;
      if (el.matches("ul.updates, .table-wrap") && !el.classList.contains("filter-hidden")) {
        hasVisible = true;
        break;
      }
    }
    if (!hasVisible) markHidden(h4);
  }

  for (const h3 of root.querySelectorAll("h3")) {
    let hasVisible = false;
    for (let el = h3.nextElementSibling; el && !/^(H2|H3)$/.test(el.tagName); el = el.nextElementSibling) {
      if (el.matches("details.about")) break;
      if (
        !el.classList.contains("filter-hidden") &&
        el.matches("h4, ul.updates, .table-wrap, details.fold.rest")
      ) {
        hasVisible = true;
        break;
      }
    }
    if (!hasVisible) markHidden(h3);
  }

  for (const h2 of root.querySelectorAll("h2")) {
    if (h2.textContent.trim() === HIGHLIGHTS_HEADING) continue;
    const groupNodes = [];
    let hasVisible = false;
    for (let el = h2.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) {
      if (el.matches("details.about")) break;
      groupNodes.push(el);
      if (
        !el.classList.contains("filter-hidden") &&
        el.matches("h3, h4, ul.updates, .table-wrap, .act-now, details.fold.rest")
      ) {
        hasVisible = true;
      }
    }
    if (!hasVisible) {
      markHidden(h2);
      groupNodes.forEach((n) => {
        if (n.tagName === "P" && n.classList.contains("aside")) markHidden(n);
      });
    }
  }
}

function buildDailyToolbar(root) {
  const items = [...root.querySelectorAll("ul.updates > li, table.stack > tbody > tr")].filter(
    (el) => !el.closest("details.about") && !el.closest("ul.headlines"),
  );
  const details = [...root.querySelectorAll("details.detail")];
  const headings = [...root.querySelectorAll("h2:not([data-ui]), h3")].filter(
    (h) => !h.closest("details.about"),
  );
  if (!root.querySelector("h1") && headings.length < 2 && !details.length) return;
  if (!items.length && !details.length) return;

  const toolbar = document.createElement("div");
  toolbar.className = "daily-toolbar";
  toolbar.dataset.ui = "";
  toolbar.setAttribute("role", "region");
  toolbar.setAttribute("aria-label", "Page controls");

  const counts = {
    all: items.length,
    breaking: items.filter((it) => it.dataset.signalBreaking === "1").length,
    ai: items.filter((it) => it.dataset.signalAi === "1").length,
    security: items.filter((it) => it.dataset.signalSecurity === "1").length,
    action: items.filter((it) => it.dataset.sectionKind === "action").length,
    releases: items.filter((it) => ["release", "prerelease", "hot-issue"].includes(it.dataset.kind ?? ""))
      .length,
    spotted: items.filter((it) => it.dataset.sectionKind === "spotted").length,
  };

  const filterDefs = [
    ["all", `All (${counts.all})`],
    ...(counts.breaking ? [["breaking", `Breaking (${counts.breaking})`]] : []),
    ...(counts.ai ? [["ai", `AI (${counts.ai})`]] : []),
    ...(counts.security ? [["security", `Security (${counts.security})`]] : []),
    ...(counts.action ? [["action", `Action required (${counts.action})`]] : []),
    ...(counts.releases ? [["releases", `Releases (${counts.releases})`]] : []),
    ...(counts.spotted ? [["spotted", `Spotted (${counts.spotted})`]] : []),
  ];

  const topRow = document.createElement("div");
  topRow.className = "dt-row";

  if (filterDefs.length > 1) {
    const filters = document.createElement("div");
    filters.className = "dt-filters";
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Filter items");
    for (const [key, label] of filterDefs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dt-filter";
      btn.dataset.dtFilter = key;
      btn.setAttribute("aria-pressed", key === "all" ? "true" : "false");
      btn.textContent = label;
      filters.append(btn);
    }
    topRow.append(filters);
  }

  if (details.length) {
    const sumBtn = document.createElement("button");
    sumBtn.type = "button";
    sumBtn.className = "dt-summaries";
    topRow.append(sumBtn);
  }

  if (topRow.children.length) toolbar.append(topRow);

  const jumpTargets = headings.slice(0, 8);
  if (jumpTargets.length > 1) {
    const jumps = document.createElement("div");
    jumps.className = "dt-jumps";
    jumps.setAttribute("role", "navigation");
    jumps.setAttribute("aria-label", "Jump to section");
    jumpTargets.forEach((h) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dt-jump";
      btn.textContent = h.textContent.replace(/^[^\p{L}\p{N}]+/u, "").trim();
      btn.addEventListener("click", () => {
        resetDailyFilter(root);
        if (typeof h.scrollIntoView === "function") {
          const smooth = typeof reducedMotion !== "undefined" && !reducedMotion.matches;
          h.scrollIntoView({ behavior: smooth ? "smooth" : "auto" });
        }
        if (typeof focusHeading === "function") focusHeading(h);
      });
      jumps.append(btn);
    });
    toolbar.append(jumps);
  }

  if (!toolbar.children.length) return;

  toolbar.addEventListener("click", (e) => {
    const filterBtn = e.target.closest(".dt-filter");
    if (filterBtn) {
      applyDailyFilter(root, filterBtn.dataset.dtFilter || "all");
      return;
    }
    const sumBtn = e.target.closest(".dt-summaries");
    if (sumBtn) {
      const allDetails = [...root.querySelectorAll("details.detail")];
      const openAll = !allDetails.some((d) => d.open);
      allDetails.forEach((d) => {
        d.open = openAll;
      });
      syncSummariesButton(root);
    }
  });

  const anchor = root.querySelector(":scope > blockquote.banner") ?? root.querySelector(":scope > h1");
  if (anchor) anchor.after(toolbar);
  else root.prepend(toolbar);
  syncSummariesButton(root);
}

/**
 * Lays out a daily page: Highlights, Action required, Updates, Community, Coming up, then About
 * this digest with the lines about the run. A section left without content is dropped; its heading
 * goes to About, where search finds it. Runs after markEntries and linkHighlights, which read the
 * report's own order, and before addToc, which lists these headings.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html
function presentDaily(root, date) {
  const sections = [];
  const about = [];
  for (const el of [...root.children]) {
    if (el.tagName === "HR") el.remove();
    else if (el.matches("dl.report-end") || (el.tagName === "P" && ABOUT_LINE.test(el.textContent.trim())))
      about.push(el);
    else if (el.tagName === "H2") {
      const name = el.textContent.trim();
      sections.push({ heading: el, name, kind: sectionKind(name), body: [] });
    } else sections.at(-1)?.body.push(el);
  }
  const emptied = sections
    .filter((s) => !s.body.length)
    .map((s) => {
      return retag(s.heading, "p");
    });
  const ofKind = (kind) => sections.filter((s) => s.kind === kind && s.body.length);
  const addHeading = (text) => {
    const h = document.createElement("h2");
    h.dataset.ui = "";
    h.textContent = text;
    root.append(h);
  };

  for (const { heading, body } of ofKind("highlights")) {
    body.filter((el) => el.tagName === "UL").forEach(editorialList);
    root.append(heading, ...body);
  }
  const actions = ofKind("action");
  for (const { heading, body } of actions) root.append(heading, ...presentActions(body, date));
  // A later deadline is already collapsed. Keep today's update visible in that case.
  const shown = new Set(
    [...root.querySelectorAll(":scope > .act-now tr[data-entry]")].map((tr) => tr.dataset.entry),
  );
  const updates = ofKind("updates");
  if (updates.length) addHeading("Updates");
  for (const section of updates) root.append(...presentUpdates(section, shown));
  const community = ofKind("community");
  if (community.length) addHeading("Community");
  for (const { heading, name, body } of community) {
    for (const el of body) {
      stackRows(el).forEach((tr) => {
        const t = tr.querySelector("td.title");
        if (t) markElementSignals(tr, t, tr.textContent);
        tr.dataset.sectionKind = "spotted";
      });
      if (el.tagName === "UL") {
        [...el.children].forEach((li) => {
          markElementSignals(li, null, li.textContent);
          li.dataset.sectionKind = "spotted";
        });
      }
    }
    root.append(retag(heading, "h3", "kicker"), ...showFirst(body, STORIES_SHOWN, name));
  }
  // Every row is inside the window the section names, so none is folded.
  for (const { heading, body } of ofKind("dates")) {
    for (const el of body) {
      if (el.tagName === "P") el.classList.add("aside");
      else {
        const table = el.querySelector("table.stack");
        if (table) {
          table.classList.add("dated");
          stackRows(el).forEach((row) => markRowCountdown(row, date));
        }
      }
    }
    root.append(heading, ...body);
  }
  if (emptied.length || about.length)
    root.append(makeFold("about", "About this digest", [...emptied, ...about]));
  buildDailyToolbar(root);
}
