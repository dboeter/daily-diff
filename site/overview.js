// Structured Overview page renderer and interactive cross-page feed.
// Loaded before the inline script in site/index.html; all internal helpers live
// inside an IIFE so no top-level declarations collide across classic scripts.
/* global document */

const SAFE_EXTERNAL_URL = /^https?:\/\//i;
const SAFE_INTERNAL_URL = /^#\d{4}-\d{2}-\d{2}(?:\/[a-z0-9-]+(?:\/e[0-9a-z]+)?)?$/i;

const OVERVIEW_DOMAIN_GROUPS = [
  { key: "data", label: "Data", pages: ["data-platforms", "data-stack"] },
  { key: "ai", label: "AI", pages: ["ai-agents", "ai-models"] },
  { key: "policy", label: "Governance", pages: ["policy"] },
  { key: "weekly", label: "This Week", pages: ["weekly", "trends"] },
];

const OVERVIEW_KIND_LABELS = {
  action: "Action required",
  release: "Release",
  "hot-issue": "Hot issue",
  vendor: "Platform update",
  model: "Model",
  lab: "Lab post",
  policy: "Policy",
  community: "Community",
  spotted: "Spotted",
  "data-law": "Data law",
};

const OVERVIEW_SOURCES = { hn: "Hacker News", lobsters: "Lobste.rs", devto: "Dev.to" };

(() => {
  const isSafeExternal = (url) => typeof url === "string" && SAFE_EXTERNAL_URL.test(url.trim());
  const isSafeInternal = (url) => typeof url === "string" && SAFE_INTERNAL_URL.test(url.trim());

  function safeExternalLink(url, text, esc, cls = "") {
    if (!isSafeExternal(url)) return esc(text);
    const classAttr = cls ? ` class="${cls}"` : "";
    return `<a${classAttr} href="${esc(url.trim())}">${esc(text)}</a>`;
  }

  function safeInternalLink(url, text, esc, cls = "", extra = "") {
    if (!isSafeInternal(url)) return "";
    const classAttr = cls ? ` class="${cls}"` : "";
    return `<a${classAttr} href="${esc(url.trim())}"${extra}>${esc(text)}</a>`;
  }

  function daysBetweenIso(fromIso, toIso) {
    if (typeof fromIso !== "string" || typeof toIso !== "string") return null;
    const a = Date.parse(`${fromIso}T00:00:00Z`);
    const b = Date.parse(`${toIso}T00:00:00Z`);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
    return Math.round((b - a) / 86400000);
  }

  function relativeDaysLabel(daysAway) {
    if (typeof daysAway !== "number" || !Number.isFinite(daysAway)) return "";
    if (daysAway < 0) return `${Math.abs(daysAway)}d ago`;
    if (daysAway === 0) return "Today";
    if (daysAway === 1) return "Tomorrow";
    return `In ${daysAway} days`;
  }

  /**
   * Strips any duplicated security banner from Morning Briefing HTML and injects internal
   * "In <Page> ->" chips after matched paragraphs/list items (at most one per target page
   * per block), skipping anything under `## Coming up`.
   */
  function enrichEditionBody(bodyHtml, editionLinks, labels, esc, bannerMarker) {
    if (!bodyHtml) return bodyHtml;
    const tpl = document.createElement("template");
    tpl.innerHTML = bodyHtml;
    const root = tpl.content;

    for (const q of [...root.querySelectorAll("blockquote")]) {
      if (
        q.classList.contains("ov-banner") ||
        (bannerMarker && q.textContent.trim().startsWith(bannerMarker))
      ) {
        q.remove();
      }
    }

    if (editionLinks && Object.keys(editionLinks).length) {
      const lookupLinks = (href) => {
        if (!href) return null;
        if (Object.hasOwn(editionLinks, href)) return editionLinks[href];
        const trimmed = href.replace(/\/+$/, "");
        if (Object.hasOwn(editionLinks, trimmed)) return editionLinks[trimmed];
        return null;
      };

      let inComingUp = false;
      for (const el of [...root.children]) {
        if (el.tagName === "H2") {
          inComingUp = el.textContent.trim().toLowerCase() === "coming up";
          continue;
        }
        if (inComingUp) continue;
        if (!el.matches("p, li, ul, ol")) continue;

        const blocks = el.matches("ul, ol") ? [...el.querySelectorAll("li")] : [el];
        for (const block of blocks) {
          const byPage = new Map();
          for (const a of block.querySelectorAll("a[href]")) {
            const matches = lookupLinks(a.getAttribute("href"));
            if (!Array.isArray(matches)) continue;
            for (const m of matches) {
              if (!m || !isSafeInternal(m.coverage) || !m.page) continue;
              const prev = byPage.get(m.page);
              if (!prev || (!prev.urgent && m.urgent)) {
                byPage.set(m.page, { coverage: m.coverage, page: m.page, urgent: Boolean(m.urgent) });
              }
            }
          }
          if (!byPage.size) continue;
          const chips = [...byPage.values()].map((m) => {
            const pageName = labels[m.page] || m.page;
            return `<a class="ed-chip${m.urgent ? " is-urgent" : ""}" href="${esc(m.coverage)}">In ${esc(pageName)} →</a>`;
          });
          const bar = document.createElement("div");
          bar.className = "ed-links";
          bar.dataset.ui = "";
          bar.innerHTML = chips.join("");
          if (block.tagName === "LI") block.append(bar);
          else block.after(bar);
        }
      }
    }

    const box = document.createElement("div");
    box.append(root);
    return box.innerHTML;
  }

  function itemMatchesFilter(item, filter, query) {
    if (filter === "urgent" && !item.flags?.urgent) return false;
    if (filter === "data" && item.domain !== "data") return false;
    if (filter === "ai" && item.domain !== "ai") return false;
    if (filter === "policy" && item.domain !== "policy") return false;
    if (filter === "releases" && item.kind !== "release" && item.kind !== "hot-issue") return false;
    if (filter === "community" && item.kind !== "community" && item.kind !== "spotted") return false;
    if (query) {
      const hay = [
        item.title,
        item.summary,
        item.source,
        item.section,
        item.subsection,
        item.page,
        item.stage,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  }

  function itemPriorityScore(item) {
    let score = 0;
    if (item.flags?.security) score += item.flags.unconfirmed ? 80 : 100;
    if (item.flags?.urgent) score += 40;
    if (item.flags?.breaking) score += 25;
    if (item.flags?.highlight) score += 20;
    if (item.kind === "action") score += 15;
    if (item.due) score += 10;
    return score;
  }

  function renderSignalPills(item, esc) {
    const pills = [];
    if (item.flags?.security) {
      pills.push(
        `<span class="ov-pill ov-pill-alert">${item.flags.unconfirmed ? "Security (unconfirmed)" : "Security"}</span>`,
      );
    }
    if (item.flags?.breaking) pills.push('<span class="ov-pill ov-pill-amber">Breaking</span>');
    if (item.flags?.ai) pills.push('<span class="ov-pill ov-pill-accent">AI</span>');
    if (item.due) pills.push(`<span class="ov-pill ov-pill-amber">Due ${esc(item.due)}</span>`);
    else if (item.stage) pills.push(`<span class="ov-pill ov-pill-muted">${esc(item.stage)}</span>`);
    const kindLabel = OVERVIEW_KIND_LABELS[item.kind];
    if (kindLabel && item.kind !== "vendor" && item.kind !== "action") {
      pills.push(`<span class="ov-pill ov-pill-muted">${esc(kindLabel)}</span>`);
    }
    return pills.join("");
  }

  function renderFeedItemHtml(item, labels, esc, timeHtmlFn, date) {
    const pageLabel = labels[item.page] || item.page;
    const pageHref = `#${date}/${item.page}`;
    const pagePill = safeInternalLink(pageHref, pageLabel, esc, "ov-pill ov-pill-page");
    const signals = renderSignalPills(item, esc);
    const sub = item.subsection || item.section;
    const metaParts = [];
    if (item.source) metaParts.push(item.source);
    if (sub && sub.toLowerCase() !== (item.source || "").toLowerCase()) metaParts.push(sub);
    const dateHtml =
      item.date && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && typeof timeHtmlFn === "function"
        ? timeHtmlFn(item.date, date)
        : item.date
          ? `<span>${esc(item.date)}</span>`
          : "";
    const titleHtml = isSafeExternal(item.url)
      ? safeExternalLink(item.url, item.title, esc, "ov-item-title-link")
      : `<span>${esc(item.title)}</span>`;
    const jumpHref = isSafeInternal(item.coverage) ? item.coverage : pageHref;
    const jumpHtml = safeInternalLink(jumpHref, `In ${pageLabel} →`, esc, "ov-item-jump");
    const discHtml =
      item.discussion && isSafeExternal(item.discussion.url)
        ? safeExternalLink(item.discussion.url, item.discussion.label || "Discussion", esc, "ov-item-disc")
        : "";
    return (
      `<li class="ov-item${item.flags?.urgent ? " is-urgent" : ""}" data-ov-id="${esc(item.id)}">` +
      `<div class="ov-item-top">${pagePill}${signals}</div>` +
      `<div class="ov-item-title">${titleHtml}</div>` +
      (item.summary ? `<p class="ov-item-summary">${esc(item.summary)}</p>` : "") +
      `<div class="ov-item-foot">` +
      `<span class="ov-item-meta">${dateHtml}${metaParts.map((m) => `<span>${esc(m)}</span>`).join("")}</span>` +
      `<span class="ov-item-actions">${discHtml}${jumpHtml}</span>` +
      `</div></li>`
    );
  }

  function renderNeedsAttention(items, date, labels, esc) {
    const urgent = items
      .filter((it) => it.flags?.urgent)
      .slice()
      .sort((a, b) => {
        const diff = itemPriorityScore(b) - itemPriorityScore(a);
        if (diff !== 0) return diff;
        if (a.due && b.due) return a.due.localeCompare(b.due);
        if (a.due) return -1;
        if (b.due) return 1;
        return 0;
      });
    if (!urgent.length) return "";
    const shown = urgent.slice(0, 5);
    const rows = shown
      .map((it) => {
        const pageLabel = labels[it.page] || it.page;
        const days = it.due ? daysBetweenIso(date, it.due) : null;
        let badge = "";
        if (it.flags?.security) {
          const label = it.flags.unconfirmed ? "Security (unconfirmed)" : "Security";
          badge = `<span class="ov-pill ov-pill-alert">${label}</span>`;
        } else if (days !== null && days <= 30) {
          badge = `<span class="ov-pill ov-pill-amber">${esc(relativeDaysLabel(days))}</span>`;
        } else if (it.flags?.breaking) {
          badge = `<span class="ov-pill ov-pill-amber">Breaking</span>`;
        } else if (it.due) {
          badge = `<span class="ov-pill ov-pill-amber">Due ${esc(it.due)}</span>`;
        } else {
          badge = `<span class="ov-pill ov-pill-amber">Action</span>`;
        }
        const titleNode = isSafeExternal(it.url)
          ? safeExternalLink(it.url, it.title, esc, "ov-att-title")
          : `<span class="ov-att-title">${esc(it.title)}</span>`;
        const jumpHref = isSafeInternal(it.coverage) ? it.coverage : `#${date}/${it.page}`;
        const jump = safeInternalLink(jumpHref, `${pageLabel} →`, esc, "ov-att-jump");
        return `<li class="ov-att-row">${badge}${titleNode}${jump}</li>`;
      })
      .join("");
    return (
      `<section class="ov-urgent" aria-labelledby="ovUrgentTitle" data-ui="">` +
      `<div class="ov-urgent-head">` +
      `<h2 id="ovUrgentTitle">Needs Attention Today</h2>` +
      `<span class="ov-urgent-count">${urgent.length} urgent</span>` +
      `<button type="button" class="ov-urgent-all" data-ov-urgent-all>See all ${urgent.length} urgent items</button>` +
      `</div>` +
      `<ul class="ov-att-list">${rows}</ul>` +
      `</section>`
    );
  }

  function renderDomainSnapshot(ctx, overview) {
    const {
      date,
      entry,
      highlights,
      entriesFile,
      labels,
      escapeHtml: esc,
      pageKey,
      entryHref,
      splitSign,
      highlightLinks,
    } = ctx;
    const byId = new Map((overview.pages || []).map((p) => [p.id, p]));
    const liveDailyIds = new Set(["data-platforms", "data-stack", "ai-agents", "ai-models", "policy"]);

    const renderPageCard = (id) => {
      const page = byId.get(id);
      const hasReport = entry?.reports?.includes(id) || Boolean(page);
      const href = `#${pageKey(date, id)}`;
      const label = page?.label || labels[id] || id;
      const isWeekly = page?.domain === "weekly" || id === "weekly" || id === "trends";

      if (!hasReport) {
        return (
          `<article class="ov-page-card is-quiet">` +
          `<div class="ov-page-head"><span class="ov-page-title">${esc(label)}</span>` +
          `<span class="ov-pill ov-pill-muted">Quiet today</span></div>` +
          `</article>`
        );
      }

      const fileKey = page?.file || entry?.files?.[id] || id;
      const fallbackItems = Array.isArray(highlights?.[fileKey])
        ? highlights[fileKey].filter((h) => typeof h === "string")
        : [];
      const fallbackLinks = typeof highlightLinks === "function" ? highlightLinks(entriesFile, fileKey) : [];

      const hlRows = page?.highlights?.length
        ? page.highlights
        : fallbackItems.map((h) => {
            const { gone, text } = splitSign(h);
            const at = (
              fallbackLinks.find((l) => l.text === h) ?? fallbackLinks.find((l) => h.startsWith(l.text))
            )?.entry;
            return { text, entry: at ?? null, gone };
          });

      const hlHtml = hlRows.length
        ? `<ul class="headlines">${hlRows
            .map((h) => {
              const { gone, text } = splitSign(h.text ?? "");
              const isGone = Boolean(h.gone || gone);
              const a =
                h.entry && /^e[0-9a-z]+$/.test(h.entry)
                  ? `<a href="${esc(entryHref(date, id, h.entry))}" class="hl-link">`
                  : `<a href="${esc(href)}" class="hl-link" data-jump>`;
              return `<li${isGone ? ' class="gone"' : ""}>${a}${esc(text)}</a></li>`;
            })
            .join("")}</ul>`
        : page?.itemCount
          ? `<p class="none">No highlights picked (${page.itemCount} updates in Explore below).</p>`
          : `<p class="none">No highlights picked.</p>`;

      const badges = [];
      if (isWeekly) {
        badges.push('<span class="ov-pill ov-pill-muted">Weekly</span>');
      } else if (page) {
        badges.push(`<span class="ov-pill ov-pill-muted">${page.itemCount} items</span>`);
        if (page.urgentCount > 0) {
          badges.push(`<span class="ov-pill ov-pill-amber">${page.urgentCount} urgent</span>`);
        }
      }
      const quietNote =
        page?.quietCount > 0
          ? `<p class="ov-page-quiet">${page.quietCount} tracked projects quiet today</p>`
          : "";

      return (
        `<article class="ov-page-card">` +
        `<div class="ov-page-head">` +
        `<h3><a class="ov-page-link" href="${esc(href)}">${esc(label)}</a></h3>` +
        `<div class="ov-page-badges">${badges.join("")}</div>` +
        `</div>` +
        hlHtml +
        quietNote +
        `</article>`
      );
    };

    const groupsHtml = OVERVIEW_DOMAIN_GROUPS.map((group) => {
      const ids = group.pages.filter((id) =>
        group.key === "weekly" ? byId.has(id) || entry?.reports?.includes(id) : liveDailyIds.has(id),
      );
      if (!ids.length) return "";
      const cards = ids.map(renderPageCard).join("");
      return (
        `<section class="ov-domain-group" aria-label="${esc(group.label)}">` +
        `<div class="ov-domain-label">${esc(group.label)}</div>` +
        `<div class="ov-domain-cards">${cards}</div>` +
        `</section>`
      );
    }).join("");

    // Include any legacy/non-standard reports present on older dates if not in standard groups.
    const standardSet = new Set(OVERVIEW_DOMAIN_GROUPS.flatMap((g) => g.pages));
    const extraIds = (entry?.reports || []).filter((id) => !standardSet.has(id));
    const extraHtml = extraIds.length
      ? `<section class="ov-domain-group" aria-label="Other reports">` +
        `<div class="ov-domain-label">Other</div>` +
        `<div class="ov-domain-cards">${extraIds.map(renderPageCard).join("")}</div>` +
        `</section>`
      : "";

    return (
      `<section class="ov-domains" aria-labelledby="ovDomainsTitle">` +
      `<h2 id="ovDomainsTitle">Today Across Pages</h2>` +
      groupsHtml +
      extraHtml +
      `</section>`
    );
  }

  function renderExploreSection(overview, date, labels, esc, timeHtmlFn) {
    const items = Array.isArray(overview.items) ? overview.items : [];
    if (!items.length) return "";

    const counts = {
      all: items.length,
      urgent: items.filter((it) => it.flags?.urgent).length,
      data: items.filter((it) => it.domain === "data").length,
      ai: items.filter((it) => it.domain === "ai").length,
      policy: items.filter((it) => it.domain === "policy").length,
      releases: items.filter((it) => it.kind === "release" || it.kind === "hot-issue").length,
      community: items.filter((it) => it.kind === "community" || it.kind === "spotted").length,
    };

    const chips = [
      ["all", `All (${counts.all})`],
      ["urgent", `Needs Action (${counts.urgent})`],
      ["data", `Data (${counts.data})`],
      ["ai", `AI (${counts.ai})`],
      ["policy", `Policy (${counts.policy})`],
      ["releases", `Releases & Issues (${counts.releases})`],
      ["community", `Community & Spotted (${counts.community})`],
    ]
      .map(
        ([key, text], idx) =>
          `<button type="button" class="ov-chip" data-ov-filter="${key}" aria-pressed="${idx === 0 ? "true" : "false"}">${esc(text)}</button>`,
      )
      .join("");

    const prioritized = items.slice().sort((a, b) => itemPriorityScore(b) - itemPriorityScore(a));
    const initialShown = prioritized.slice(0, 8);
    const listHtml = initialShown.map((it) => renderFeedItemHtml(it, labels, esc, timeHtmlFn, date)).join("");
    const toggleHtml =
      prioritized.length > 8
        ? `<div class="ov-explore-more"><button type="button" class="ov-more-btn" data-ov-expand>Show all ${prioritized.length} items</button></div>`
        : "";

    return (
      `<section class="ov-explore" id="exploreUpdates" aria-labelledby="ovExploreTitle">` +
      `<div class="ov-explore-head"><h2 id="ovExploreTitle">Explore Today's Updates</h2></div>` +
      `<div class="ov-explore-bar" data-ui="">` +
      `<div class="ov-chips" role="group" aria-label="Filter today's updates">${chips}</div>` +
      `<div class="ov-search-row">` +
      `<input type="search" class="ov-filter-input" data-ov-query placeholder="Filter today's updates by tool, vendor, or topic…" aria-label="Filter today's updates">` +
      `<button type="button" class="ov-filter-clear" data-ov-clear hidden>Clear</button>` +
      `</div></div>` +
      `<p class="ov-explore-status" data-ov-status aria-live="polite">Showing top ${initialShown.length} of ${prioritized.length} updates</p>` +
      `<ol class="ov-feed" data-ov-feed>${listHtml}</ol>` +
      toggleHtml +
      `</section>`
    );
  }

  function renderComingUpRail(overview, fallbackComingUp, date, labels, esc, comingUpHeading, timeHtmlFn) {
    const raw =
      Array.isArray(overview.comingUp) && overview.comingUp.length
        ? overview.comingUp
        : Array.isArray(fallbackComingUp)
          ? fallbackComingUp
          : [];
    if (!raw.length) return "";

    const ups = raw.map((c) => {
      const daysAway = typeof c.daysAway === "number" ? c.daysAway : daysBetweenIso(date, c.date);
      return { ...c, daysAway };
    });

    const when = (c) =>
      typeof c.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.date) && typeof timeHtmlFn === "function"
        ? timeHtmlFn(c.date, date)
        : `<span>${esc(c.date ?? "")}</span>`;

    const rowHtml = (c, urgentBucket, hiddenLater = false) => {
      const rel = relativeDaysLabel(c.daysAway);
      const badge =
        urgentBucket && rel
          ? `<span class="ov-pill ov-pill-amber">${esc(rel)}</span>`
          : rel
            ? `<span class="ov-rel-muted">${esc(rel)}</span>`
            : "";
      const pageName = labels[c.page] || c.page || "";
      return (
        `<li${hiddenLater ? ' class="ov-later-extra" hidden' : ""}>` +
        `<span class="meta">${when(c)}${badge}<span>${esc(pageName)}</span></span>` +
        `<span class="item-title">${safeExternalLink(c.link, c.title, esc)}</span>` +
        `</li>`
      );
    };

    const near = ups.filter((c) => c.daysAway === null || c.daysAway <= 7);
    const later = ups.filter((c) => c.daysAway !== null && c.daysAway > 7);

    const nearHtml = near.length
      ? `<div class="ov-up-bucket is-near"><h3 class="ov-subhead">Next 7 days</h3>` +
        `<ol class="items">${near.map((c) => rowHtml(c, true)).join("")}</ol></div>`
      : "";

    const laterExtraCount = later.length > 5 ? later.length - 5 : 0;
    const laterHtml = later.length
      ? `<div class="ov-up-bucket is-later"><h3 class="ov-subhead">Next 8–30 days</h3>` +
        `<ol class="items">${later.map((c, idx) => rowHtml(c, false, idx >= 5)).join("")}</ol>` +
        (laterExtraCount
          ? `<button type="button" class="ov-more-btn ov-later-btn" data-ov-later-toggle>Show all ${later.length} dates</button>`
          : "") +
        `</div>`
      : "";

    return (
      `<section class="ov-rail-card ov-coming" aria-labelledby="comingUp">` +
      `<h2 id="comingUp">${esc(comingUpHeading)}</h2>` +
      `<p class="hint">Deadlines and milestones from every page.</p>` +
      nearHtml +
      laterHtml +
      `</section>`
    );
  }

  function renderTalkedAboutRail(overview, fallbackTalked, esc, talkedAboutHeading, storySources) {
    const raw =
      Array.isArray(overview.talkedAbout) && overview.talkedAbout.length
        ? overview.talkedAbout
        : Array.isArray(fallbackTalked)
          ? fallbackTalked
          : [];
    if (!raw.length) return "";

    const sources = storySources || OVERVIEW_SOURCES;
    const rows = [...raw.filter((t) => t.topic === "policy"), ...raw.filter((t) => t.topic !== "policy")];
    const itemsHtml = rows
      .map((t) => {
        const srcName = sources[t.source] ?? t.source ?? "";
        const counts =
          t.counts ?? (t.points != null ? `${t.points} points, ${t.comments ?? 0} comments` : "");
        const also = (t.also ?? []).map((a) => safeExternalLink(a.url, a.label, esc)).filter(Boolean);
        return (
          `<li><span class="meta">${t.topic === "policy" ? '<span class="tag">Policy</span>' : ""}` +
          `<span>${esc(srcName)}</span>` +
          `<span>${safeExternalLink(t.discussionUrl, counts, esc)}</span></span>` +
          `<span class="item-title">${safeExternalLink(t.url, t.title, esc)}` +
          `${also.length ? ` · also on ${also.join(", ")}` : ""}</span></li>`
        );
      })
      .join("");

    return (
      `<section class="ov-rail-card ov-talk" aria-labelledby="alsoTalked">` +
      `<h2 id="alsoTalked">${esc(talkedAboutHeading)}</h2>` +
      `<p class="hint">Popular discussions on Hacker News, Lobste.rs and Dev.to not shown on today's pages.</p>` +
      `<ol class="items">${itemsHtml}</ol>` +
      `</section>`
    );
  }

  function renderBannerHtml(overview, highlights, edition, bannerMarker, bannerKey, esc) {
    const fromOverview = Array.isArray(overview.banner) ? overview.banner : [];
    const fromHighlights = Array.isArray(highlights?.[bannerKey]) ? highlights[bannerKey] : [];
    const lines = (fromOverview.length ? fromOverview : fromHighlights).filter(
      (b) => b && typeof b.title === "string" && typeof b.url === "string",
    );
    if (lines.length) {
      return (
        `<ul class="ov-banner" aria-label="Security">` +
        lines
          .map(
            (b) =>
              `<li>${esc(bannerMarker)} ${safeExternalLink(b.url, b.title, esc)}` +
              `<span class="meta">${[b.source, b.date]
                .filter((v) => typeof v === "string" && v)
                .map((v) => ` · ${esc(v)}`)
                .join("")}</span></li>`,
          )
          .join("") +
        `</ul>`
      );
    }
    if (edition?.body) {
      const tpl = document.createElement("template");
      tpl.innerHTML = edition.body;
      const quotes = [...tpl.content.querySelectorAll("blockquote")].filter(
        (q) =>
          q.classList.contains("ov-banner") ||
          (bannerMarker && q.textContent.trim().startsWith(bannerMarker)),
      );
      if (quotes.length) {
        const items = quotes.flatMap((q) => {
          const ps = [...q.querySelectorAll("p")];
          return ps.length ? ps.map((p) => `<li>${p.innerHTML}</li>`) : [`<li>${q.innerHTML}</li>`];
        });
        return `<ul class="ov-banner" aria-label="Security">${items.join("")}</ul>`;
      }
    }
    return "";
  }

  function defaultEscape(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  }

  function renderStructuredOverview(ctx) {
    const {
      date,
      overview,
      edition = null,
      highlights = null,
      talked = [],
      comingUp = [],
      labels = {},
      bannerMarker = "🚨",
      bannerKey = "banner",
      comingUpHeading = "Coming up",
      talkedAboutHeading = "Also talked about",
      storySources = OVERVIEW_SOURCES,
      dayLabel = (iso) => iso,
      timeHtml = (iso) => `<time datetime="${iso}">${iso}</time>`,
      escapeHtml = defaultEscape,
    } = ctx;

    const bannerHtml = renderBannerHtml(overview, highlights, edition, bannerMarker, bannerKey, escapeHtml);
    const items = Array.isArray(overview.items) ? overview.items : [];
    const urgentHtml = renderNeedsAttention(items, date, labels, escapeHtml);

    const headHtml = edition
      ? `<header class="ov-head has-edition">` +
        (edition.title
          ? `<p class="dateline"><time datetime="${escapeHtml(date)}">${escapeHtml(dayLabel(date, true))}</time></p>`
          : "") +
        `<h1>${escapeHtml(edition.title || dayLabel(date, true))}</h1>` +
        `${bannerHtml}${urgentHtml}</header>`
      : `<header class="ov-head">` +
        `<h1>${escapeHtml(dayLabel(date, true))}</h1>` +
        `${bannerHtml}${urgentHtml}</header>`;

    const enrichedEdition = edition
      ? enrichEditionBody(edition.body, overview.editionLinks, labels, escapeHtml, bannerMarker)
      : "";
    const briefingHtml = edition
      ? `<section class="ov-briefing" aria-label="Morning Briefing"><article class="edition">${enrichedEdition}</article></section>`
      : "";

    const domainsHtml = renderDomainSnapshot({ ...ctx, escapeHtml, labels }, overview);
    const exploreHtml = renderExploreSection(overview, date, labels, escapeHtml, timeHtml);

    const comingRailHtml = renderComingUpRail(
      overview,
      comingUp,
      date,
      labels,
      escapeHtml,
      comingUpHeading,
      timeHtml,
    );
    const talkedRailHtml = renderTalkedAboutRail(
      overview,
      talked,
      escapeHtml,
      talkedAboutHeading,
      storySources,
    );
    const railHtml =
      comingRailHtml || talkedRailHtml
        ? `<aside class="ov-aside ov-rail" aria-label="Deadlines and community">${comingRailHtml}${talkedRailHtml}</aside>`
        : "";

    return (
      `${headHtml}` +
      `<div class="ov ov-workspace${railHtml ? "" : " no-rail"}">` +
      `<div class="ov-main">${briefingHtml}${domainsHtml}${exploreHtml}</div>` +
      `${railHtml}` +
      `</div>`
    );
  }

  function bindOverviewInteractions(container, overview, date, opts = {}) {
    if (!container || !overview) return;
    const labels = opts.labels || {};
    const esc = opts.escapeHtml || defaultEscape;
    const timeHtmlFn = opts.timeHtml || ((iso) => `<time datetime="${iso}">${iso}</time>`);
    const items = Array.isArray(overview.items) ? overview.items : [];
    const prioritized = items.slice().sort((a, b) => itemPriorityScore(b) - itemPriorityScore(a));

    let activeFilter = "all";
    let queryText = "";
    let expanded = false;

    const feed = container.querySelector("[data-ov-feed]");
    const status = container.querySelector("[data-ov-status]");
    const input = container.querySelector("[data-ov-query]");
    const clearBtn = container.querySelector("[data-ov-clear]");
    const expandBtn = container.querySelector("[data-ov-expand]");
    const chips = [...container.querySelectorAll("[data-ov-filter]")];

    function updateExplore() {
      if (!feed) return;
      const needle = queryText.trim().toLowerCase();
      const matched = prioritized.filter((it) => itemMatchesFilter(it, activeFilter, needle));
      const isDefault = activeFilter === "all" && !needle;
      const visible = isDefault && !expanded ? matched.slice(0, 8) : matched;

      feed.innerHTML = visible.length
        ? visible.map((it) => renderFeedItemHtml(it, labels, esc, timeHtmlFn, date)).join("")
        : '<li class="ov-empty">No updates match this filter.</li>';

      if (status) {
        if (!matched.length) {
          status.textContent = "No matching updates.";
        } else if (isDefault && !expanded && matched.length > 8) {
          status.textContent = `Showing top ${visible.length} of ${matched.length} updates`;
        } else {
          status.textContent = `Showing ${visible.length} of ${items.length} updates`;
        }
      }

      if (expandBtn) {
        expandBtn.hidden = !isDefault || matched.length <= 8;
        expandBtn.textContent = expanded ? "Show top 8 items" : `Show all ${matched.length} items`;
      }

      if (clearBtn) clearBtn.hidden = !needle;

      for (const chip of chips) {
        chip.setAttribute("aria-pressed", chip.dataset.ovFilter === activeFilter ? "true" : "false");
      }
    }

    container.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-ov-filter]");
      if (chip) {
        activeFilter = chip.dataset.ovFilter || "all";
        updateExplore();
        return;
      }

      if (e.target.closest("[data-ov-clear]")) {
        queryText = "";
        if (input) input.value = "";
        updateExplore();
        input?.focus();
        return;
      }

      if (e.target.closest("[data-ov-expand]")) {
        expanded = !expanded;
        updateExplore();
        return;
      }

      if (e.target.closest("[data-ov-urgent-all]")) {
        activeFilter = "urgent";
        queryText = "";
        if (input) input.value = "";
        updateExplore();
        const section = container.querySelector("#exploreUpdates");
        section?.scrollIntoView?.({ behavior: "smooth" });
        return;
      }

      const laterBtn = e.target.closest("[data-ov-later-toggle]");
      if (laterBtn) {
        const extras = [...container.querySelectorAll(".ov-later-extra")];
        const showAll = extras.some((el) => el.hidden);
        extras.forEach((el) => {
          el.hidden = !showAll;
        });
        laterBtn.textContent = showAll ? "Show fewer dates" : `Show all ${extras.length + 5} dates`;
      }
    });

    if (input) {
      input.addEventListener("input", () => {
        queryText = input.value;
        updateExplore();
      });
    }
  }

  globalThis.renderStructuredOverview = renderStructuredOverview;
  globalThis.bindOverviewInteractions = bindOverviewInteractions;
})();
