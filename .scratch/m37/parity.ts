/**
 * Checks, over every page in digests/, that the anchor the pipeline gives an entry (numberEntries)
 * is the one the web UI computes from the rendered page (entryAnchor in site/index.html). Run it
 * from the repo root:
 *
 *   pnpm tsx .scratch/m37/parity.ts
 *
 * One mismatch is expected: digests/2026-10-11/ai-hn.md:34, a row cut off in the middle of a link.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { marked } from "marked";
import { numberEntries, type EntryIndex } from "../../src/reports/entries.ts";
const html = fs.readFileSync("site/index.html", "utf8");
const src = /\nconst BARE_URL = [\s\S]*?\nfunction entryAnchor\(links\) \{[\s\S]*?\n\}\n/.exec(html)![0];
const ctx: { anchor?: (l: { url: string; text: string }[]) => string } = {};
vm.runInNewContext(`${src}\nanchor = entryAnchor;`, ctx);
const dec = (s: string) =>
  s.replace(
    /&(amp|lt|gt|quot|#39);/g,
    (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? "",
  );
let n = 0;
const bad: string[] = [];
for (const day of fs.readdirSync("digests").filter((d) => /^\d{4}-/.test(d))) {
  for (const f of fs.readdirSync(path.join("digests", day)).filter((f) => f.endsWith(".md"))) {
    const lines = fs.readFileSync(path.join("digests", day, f), "utf8").split("\n");
    let fence = false;
    lines.forEach((line, i) => {
      if (/^\s*```/.test(line)) fence = !fence;
      if (fence) return;
      const idx: EntryIndex = new Map();
      // Each line alone, with the table's own header when it is a row, as the page renders it.
      const numbered = numberEntries(line.startsWith("|") ? `${line}\n` : line, idx);
      if (!idx.size || numbered === line) return;
      let block = line.trimStart();
      if (line.trimStart().startsWith("|")) {
        let h = i;
        while (h > 0 && lines[h - 1]!.trimStart().startsWith("|")) h--;
        block = `${lines[h]}\n${lines[h + 1]}\n${line}`;
      } else block = block.replace(/^(\d+)[.)]/, "-");
      const out = marked.parse(block, { async: false, gfm: true });
      const scope = line.trimStart().startsWith("|")
        ? out.slice(out.indexOf("<tbody>"))
        : out.replace(/<ul>[\s\S]*?<li>/, "").replace(/<(ul|ol)>[\s\S]*$/, "");
      const links = [...scope.matchAll(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((a) => ({
        url: dec(a[1] ?? ""),
        text: dec((a[2] ?? "").replace(/<[^>]+>/g, "")),
      }));
      n++;
      if (ctx.anchor!(links) !== idx.get(1)) bad.push(`${day}/${f}:${i + 1}: ${line.slice(0, 160)}`);
    });
  }
}
console.log(`entries checked: ${n}, mismatches: ${bad.length}`);
console.log(bad.slice(0, 15).join("\n"));
