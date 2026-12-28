// The presentation of the daily pages, and the Highlights list every page shares. A classic script,
// loaded before the main one in index.html: the two share one global scope, so no top-level name may
// be declared in both. It only declares; the functions read the main script's HIGHLIGHTS_HEADING,
// COMING_UP_HEADING and livePages when they are called.
//
// The layout is made by moving and wrapping the nodes of the rendered report, so text, links, entry
// anchors and search stay whole. Search compares a block's whole text with its Markdown line
// (findOnPage), so a label this file adds is CSS, an aria-label or a block of its own with data-ui.
/* global document, Node, livePages, HIGHLIGHTS_HEADING, COMING_UP_HEADING */

// The headings are those of src/core/strings.ts; a section with any other heading is an update.
const ACTION_HEADING = "Action required";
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
// Concise summaries up to this length stay directly inline without a Details toggle.
const INLINE_SUMMARY_CHARS = 320;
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

/** An item's details, behind a collapsed toggle that names the item to a screen reader. */
function makeDetail(nodes, title) {
  const body = document.createElement("div");
  body.append(...nodes);
  const detail = makeFold("detail", "", [body]);
  detail.firstChild.setAttribute("aria-label", `Details: ${title.trim()}`);
  return detail;
}

/** Marks a dated row's urgency relative to today so imminent dates highlight in amber. */
function markRowUrgency(tr, todayIso) {
  if (!todayIso) return;
  const time = tr.querySelector("td.date time[datetime]");
  const iso = time?.getAttribute("datetime");
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return;
  const from = Date.parse(`${todayIso}T00:00:00Z`);
  const to = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return;
  const days = Math.round((to - from) / 86400000);
  if (days < 0) tr.dataset.urgency = "past";
  else if (days <= 7) tr.dataset.urgency = "soon";
  else if (days <= 30) tr.dataset.urgency = "upcoming";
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
  if (!kind) return;
  const linked = gap?.nodeType === Node.TEXT_NODE && !gap.data.trim() && link?.nodeName === "A";
  if (kind === "Hot issue" && linked && after?.nodeType === Node.TEXT_NODE && /^: \S/.test(after.data)) {
    after.splitText(2);
    wrapNodes([label, gap, link, after], "entry-label");
    return;
  }
  if (project && linked && /^v?\d[\w.+-]*$/.test(link.textContent)) link.dataset.project = project;
  wrapNodes([label], "entry-label");
}

/** Folds a long list item's text after its headline; concise items stay inline at one uniform size. */
function foldListItem(li, project = "") {
  const box = li.children.length === 1 && li.firstElementChild.tagName === "P" ? li.firstElementChild : li;
  if (box.querySelector("ul, ol, p, pre, table, br")) return;
  labelEntry(box, project);
  const summaryLen = [...box.childNodes]
    .filter((n) => !(n.nodeType === Node.ELEMENT_NODE && n.classList.contains("entry-label")))
    .map((n) => n.textContent ?? "")
    .join("")
    .replace(/\s+/g, " ")
    .trim().length;
  if (summaryLen <= INLINE_SUMMARY_CHARS) return;
  const { first, rest } = splitBox(box);
  // A long sentence that does not divide reads as prose, not as a headline.
  if (!rest.length && first.trim().length > HEADLINE_CHARS) return;
  const detail = rest.length ? [makeDetail(rest, first)] : [];
  const headline = document.createElement("span");
  headline.className = "headline";
  headline.append(...box.childNodes);
  box.append(headline);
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

/** Whether a row of Action required is one the page shows for the first time. */
const isNewRow = (tr) => tr.querySelector("td.title")?.textContent.trim().startsWith("🆕") ?? false;

/** A row's headline and, behind Details when long, the rest of its summary (summaryForm). */
function foldRow(tr) {
  const title = tr.querySelector("td.title");
  const prose = tr.querySelector("td.prose:not(.blank)");
  const link = title?.querySelector("a[href]");
  const name = link?.textContent ?? "";
  if (link) tidyTitle(link);
  if (!title || !prose?.textContent.trim()) return;
  const headers = [...tr.closest("table").tHead.rows[0].cells].map((cell) => cell.textContent.trim());
  const column = headers[title.cellIndex];
  const missingStage = tr.cells[headers.indexOf("Stage")]?.classList.contains("blank");
  const fullLen = prose.textContent.replace(/\s+/g, " ").trim().length;
  if (tr.closest(".act-now")) {
    // Keep imminent (<=7 days) and new actions inline; fold farther Action required instructions for compact scanning.
    if (tr.dataset.urgency !== "soon" && !isNewRow(tr))
      prose.append(makeDetail([...prose.childNodes], title.textContent));
    return;
  }
  const { first, rest } = splitBox(prose);
  // An advisory's first sentence is the step: in sight, however long what is wrong is.
  const isStep = headers[prose.cellIndex] === "What to do";
  const form = !link ? "folded" : isStep ? "explained" : summaryForm(name, first, column, missingStage);
  if (form === "folded") {
    // Keep concise summaries inline; fold only long summaries behind Details.
    if (fullLen > INLINE_SUMMARY_CHARS) prose.append(makeDetail([...prose.childNodes], title.textContent));
    return;
  }
  const foldRest = rest.length > 0 && fullLen > INLINE_SUMMARY_CHARS;
  const detail = foldRest ? [makeDetail(rest, name)] : [];
  if (form === "lead") {
    const headNodes = [...prose.childNodes].filter((n) => !rest.includes(n));
    wrapNodes(headNodes.length ? headNodes : [...prose.childNodes], "headline");
  }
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

/** Action required: the new rows and the dates of the next 30 days in sight, the later ones folded. */
function presentActions(body, date, todayIso) {
  const end = new Date(Date.parse(date) + 30 * 86400000).toISOString().slice(0, 10);
  return body.flatMap((el) => {
    const table = el.querySelector("table.stack");
    if (!table) return [el];
    el.classList.add("act-now");
    table.classList.add("dated");
    stackRows(el).forEach((row) => {
      markRowUrgency(row, todayIso);
      foldRow(row);
    });
    const later = [...table.tBodies[0].rows].filter(
      (row) => row.querySelector("td.date time")?.dateTime > end && !isNewRow(row),
    );
    if (!later.length) return [el];
    const rest = moveRows(el, later);
    const fold = makeFold("rest", `${later.length} beyond 30 days`, [rest]);
    return rest === el ? [fold] : [el, fold];
  });
}

/**
 * Lays out a daily page: Highlights, Action required, Updates, Community, Coming up, then About
 * this digest with the lines about the run. A section left without content is dropped; its heading
 * goes to About, where search finds it. Runs after markEntries and linkHighlights, which read the
 * report's own order, and before addToc, which lists these headings.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html
function presentDaily(root, date, todayIso = new Date().toISOString().slice(0, 10)) {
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
  for (const { heading, body } of actions) root.append(heading, ...presentActions(body, date, todayIso));
  // A later deadline is already collapsed. Keep today's update visible in that case.
  const shown = new Set(
    [...root.querySelectorAll(":scope > .act-now tr[data-entry]")].map((tr) => tr.dataset.entry),
  );
  const updates = ofKind("updates");
  if (updates.length) addHeading("Updates");
  for (const section of updates) root.append(...presentUpdates(section, shown));
  const community = ofKind("community");
  if (community.length) addHeading("Community");
  for (const { heading, name, body } of community)
    root.append(retag(heading, "h3", "kicker"), ...showFirst(body, STORIES_SHOWN, name));
  // Every row is inside the window the section names, so none is folded.
  for (const { heading, body } of ofKind("dates")) {
    for (const el of body) {
      if (el.tagName === "P") el.classList.add("aside");
      else {
        const table = el.querySelector("table.stack");
        if (table) {
          table.classList.add("dated");
          stackRows(el).forEach((row) => markRowUrgency(row, todayIso));
        }
      }
    }
    root.append(heading, ...body);
  }
  if (emptied.length || about.length)
    root.append(makeFold("about", "About this digest", [...emptied, ...about]));
}
