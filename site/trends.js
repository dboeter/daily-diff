/* global document, focusHeading, reducedMotion */

// Upgrade the weekly tables already in the archive before decorateReport reads their headers.
// Leave older daily snapshots alone: their changes cover a different window.
function upgradeTrends(root) {
  for (const p of root.querySelectorAll("p")) {
    if (!/^(New tools \(🆕|Open-source data projects with 1,000\+ stars)/.test(p.textContent)) continue;
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "How to read this";
    p.replaceWith(details);
    details.append(summary, p);
    p.textContent = p.textContent.startsWith("New tools")
      ? "🆕 tools were created or listed in the last 14 days. OpenRouter tokens and npm downloads compare with the previous report when available. Ranks are among OpenRouter apps. GitHub growth compares stars gained with the starting total."
      : "Open-source projects with at least 1,000 stars. Growth compares stars gained in seven days with the starting total.";
  }
  for (const table of root.querySelectorAll("table")) {
    const header = table.tHead?.rows[0];
    if (!header) continue;
    const names = [...header.cells].map((c) => c.textContent).join("|");
    const radar = names === "Tool|Source|Signal|Summary";
    if (!radar && !/^Project\|Lang\|Stars \(total \/ this week(, %)?\)\|Summary$/.test(names)) continue;
    const rows = [...table.tBodies[0].rows];
    const stars = rows.map((row) =>
      /^([\d,]*)(?:\s*\(([+-][\d,]+)(?:, ([+\d.-]+%))?\))?$/.exec(row.cells[2].textContent),
    );
    if (!radar && stars.some((s) => !s)) continue;
    header.cells[1].remove();
    header.cells[1].textContent = radar ? "Last 7 days" : "Stars gained (7 days)";
    header.cells[1].setAttribute("align", "right");
    if (!radar)
      for (const title of ["Growth", "Total stars"]) {
        const th = document.createElement("th");
        th.textContent = title;
        th.setAttribute("align", "right");
        header.lastElementChild.before(th);
      }
    rows.forEach((row, i) => {
      const [title, language, metric, summary] = row.cells;
      if (title.firstChild?.nodeType === 3)
        title.firstChild.textContent = title.firstChild.textContent.replace(/^🔥\s*/, "");
      const name = title.textContent.trim();
      // Preserve links and inline markup in archived descriptions.
      if (summary.firstChild?.nodeType === 3) {
        const node = summary.firstChild;
        for (const alias of [name, name.split("/").pop()]) {
          const prefix = alias + " ";
          if (
            node.textContent.toLowerCase().startsWith(prefix.toLowerCase()) &&
            /^(?:is|pairs|runs|builds|combines|provides|helps|lets|supports|manages|connects|turns|offers|uses) /i.test(
              node.textContent.slice(prefix.length),
            )
          ) {
            const rest = node.textContent.slice(prefix.length).replace(/^is (?=\S)/i, "");
            node.textContent = rest[0].toUpperCase() + rest.slice(1);
            break;
          }
        }
        if (!radar && language.textContent !== "—") {
          const lang = language.textContent;
          // A language describing the implementation is redundant. Keep task names such as "SQL parser".
          const adjective = " " + lang + " ";
          const after = node.textContent.split(adjective)[1] ?? "";
          if (/^(?:agent )?(?:runtime|implementation|application|CLI)\b/.test(after)) {
            node.textContent = node.textContent.replace(adjective, " ");
          }
          const phrase = " written in " + lang;
          const at = node.textContent.indexOf(phrase);
          if (
            at > 0 &&
            !node.textContent.slice(0, at).endsWith(" is") &&
            !/\w/.test(node.textContent[at + phrase.length] ?? "")
          ) {
            node.textContent = node.textContent.replace(phrase, "");
          }
        }
      }
      language.remove();
      if (radar) {
        if (metric.textContent.includes("🆕")) title.prepend("🆕 ");
        metric.textContent = metric.textContent
          .replaceAll("🆕 ", "")
          .replaceAll(" vs previous week", "")
          // The first weekly report used "30,245/week, 2.3x" for npm.
          .replace(/(^|; )([\d,]+)\/week/g, "$1$2 downloads")
          .replaceAll("/week", "")
          .replace(/(week [^,;]+), ([^;]*tokens[^;]*)/g, "$2 · $1")
          .replace(
            /(^|; )(?:([\d,]+) )?\(([+-][\d,]+)(?:, ([+\d.-]+%))?\)(?=; |$)/g,
            (_, sep, total, gain, pct) =>
              sep + gain + " stars" + (pct ? " · " + pct : "") + (total ? " · " + total + " total" : ""),
          )
          .replace(/(^|; )([\d,]+)(?=; |$)/g, "$1$2 stars total");
      } else {
        const [, total, gain, growth] = stars[i];
        metric.textContent = gain || "—";
        row.insertCell(2).textContent = growth || "—";
        row.insertCell(3).textContent = total || "—";
      }
    });
  }
}

function trendDirection(text) {
  if (/^[+-]?0(?:\.0+)?%?$/.test(text)) return "steady";
  return text.startsWith("-") ? "loss" : text.startsWith("+") ? "rise" : "steady";
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html
function presentTrends(root) {
  upgradeTrends(root);
  for (const table of root.querySelectorAll("table")) {
    const heading = table.tHead?.rows[0]?.cells[1]?.textContent;
    const radar = heading === "Last 7 days";
    if (!radar && heading !== "Stars gained (7 days)") continue;
    table.classList.add("trends", radar ? "radar" : "projects");
    const caption = table.createCaption();
    caption.textContent = radar ? "Last 7 days" : "GitHub stars gained · Last 7 days";
    // Each table has its own scale per unit. Never compare tokens against downloads.
    const measures = [];
    const maxima = new Map();
    function measure(el, unit, value) {
      if (!Number.isFinite(value) || !value) return;
      maxima.set(unit, Math.max(maxima.get(unit) ?? 0, Math.abs(value)));
      measures.push({ el, unit, value });
    }
    for (const row of table.tBodies[0].rows) {
      const [title, metric, growth, total] = row.cells;
      const link = title.querySelector("a");
      if (link && !radar) {
        const [owner, repo] = link.textContent.split("/");
        if (repo) {
          link.textContent = repo;
          const prefix = document.createElement("small");
          prefix.textContent = owner + "/";
          link.prepend(prefix);
        }
      }
      if (!radar) {
        metric.classList.add("gain", trendDirection(metric.textContent));
        growth.classList.add("growth", trendDirection(growth.textContent));
        total.classList.add("total");
        measure(metric, "stars", Number(metric.textContent.replaceAll(",", "")));
        continue;
      }
      for (const br of metric.querySelectorAll("br")) br.replaceWith("; ");
      const parts = metric.textContent.replaceAll(" vs previous week", "").split("; ");
      metric.replaceChildren();
      for (const part of parts) {
        const line = document.createElement("div");
        if (metric.childNodes.length) metric.append(" ");
        metric.append(line);
        const rank = /^(?:OpenRouter · )?week (.+) \/ month (.+)$/.exec(part);
        if (rank) {
          const figure = document.createElement("strong");
          figure.textContent = rank[1];
          line.append("OpenRouter · ", figure, " this week · " + rank[2] + " this month");
          continue;
        }
        const match = /^([+-]?[\d.,]+)([TBM]?) (tokens|downloads|stars)\b(.*)$/.exec(part);
        if (!match) {
          line.textContent = part;
          continue;
        }
        const [, amount, suffix, unit, tail] = match;
        const value = Number(amount.replaceAll(",", "")) * ({ T: 1e12, B: 1e9, M: 1e6 }[suffix] ?? 1);
        const figure = document.createElement("strong");
        figure.textContent = amount + suffix;
        figure.className = trendDirection(amount);
        line.append(figure, " " + unit);
        for (const piece of tail.split(/([+-][\d.]+%| · week .+$)/)) {
          if (!piece) continue;
          const span = document.createElement("span");
          span.textContent = piece.replace(/^ · week (.+) \/ month (.+)$/, " $1 this week · $2 this month");
          if (piece.startsWith(" · week ")) span.classList.add("ranks");
          span.classList.add(trendDirection(piece));
          line.append(span);
        }
        if (!tail.startsWith(" total")) measure(line, unit, value);
      }
    }
    for (const { el, unit, value } of measures) {
      const bar = radar ? el : el.parentElement;
      bar.style.setProperty("--share", (Math.abs(value) / maxima.get(unit)) * 100 + "%");
      bar.style.setProperty(
        "--bar",
        value < 0 ? "var(--alert)" : unit === "stars" ? "var(--gain)" : "var(--link)",
      );
      el.classList.add("measured");
    }
  }
}

function resetTrendsFilter(root) {
  if (!root) return;
  root.querySelectorAll("[data-tr-hidden]").forEach((el) => {
    el.classList.remove("filter-hidden");
    delete el.dataset.trHidden;
  });
  root.querySelectorAll(".tr-filter").forEach((btn) => {
    btn.setAttribute("aria-pressed", btn.dataset.trFilter === "all" ? "true" : "false");
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- called by index.html after decorateReport and linkHighlights
function enhanceTrendsView(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  const headings = [...root.querySelectorAll(":scope > h2")].filter(
    (h) => h.textContent.trim() !== "Highlights",
  );
  if (headings.length < 2) return;

  const groups = headings.map((h, idx) => {
    const nodes = [h];
    for (let el = h.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) {
      if (el.matches("dl.report-end")) break;
      nodes.push(el);
    }
    const raw = h.textContent.trim();
    const label = raw === "Candidates to track" ? "Candidates" : raw;
    return { key: `s${idx}`, raw, label, heading: h, nodes };
  });

  const toolbar = document.createElement("div");
  toolbar.className = "trends-toolbar";
  toolbar.dataset.ui = "";
  toolbar.setAttribute("role", "region");
  toolbar.setAttribute("aria-label", "Trends navigation");

  const filters = document.createElement("div");
  filters.className = "tr-filters";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Filter Trends sections");

  const makeFilterBtn = (key, text, active) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tr-filter";
    btn.dataset.trFilter = key;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.textContent = text;
    return btn;
  };

  filters.append(makeFilterBtn("all", "All", true));
  for (const g of groups) filters.append(makeFilterBtn(g.key, g.label, false));
  toolbar.append(filters);

  const signalsGroup = groups.find((g) => g.raw === "Signals");
  if (signalsGroup) {
    const jump = document.createElement("button");
    jump.type = "button";
    jump.className = "tr-jump";
    jump.textContent = "Jump to Signals ↓";
    jump.addEventListener("click", () => {
      resetTrendsFilter(root);
      const smooth = typeof reducedMotion !== "undefined" && !reducedMotion.matches;
      signalsGroup.heading.scrollIntoView?.({ behavior: smooth ? "smooth" : "auto" });
      if (typeof focusHeading === "function") focusHeading(signalsGroup.heading);
    });
    toolbar.append(jump);
  }

  toolbar.addEventListener("click", (e) => {
    const btn = e.target.closest(".tr-filter");
    if (!btn) return;
    const key = btn.dataset.trFilter || "all";
    resetTrendsFilter(root);
    if (key === "all") return;
    root.querySelectorAll(".tr-filter").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.trFilter === key ? "true" : "false");
    });
    for (const g of groups) {
      if (g.key === key) continue;
      for (const n of g.nodes) {
        n.classList.add("filter-hidden");
        n.dataset.trHidden = "1";
      }
    }
  });

  headings[0].before(toolbar);
}
