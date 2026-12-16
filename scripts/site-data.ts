/** Build only in the Pages output. The repository and issue publisher keep their Markdown. */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { siteData } from "../src/reports/site-data.ts";

const root = process.argv[2];
if (!root) throw new Error("Expected the assembled site directory");
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
let count = 0;
for (const { date, reports, daily } of manifest.dates) {
  if (date < "2026-11-18") continue;
  for (const id of [...reports, ...(daily ? ["daily"] : [])]) {
    const page = manifest.aliases?.[id] ?? id;
    if (id !== "daily" && (!manifest.feeds[page] || manifest.weekly.includes(page))) continue;
    const path = join(root, "digests", date, id);
    // A bad input affects only this page. Keep output failures visible to the deploy job.
    let data;
    try {
      data = siteData(readFileSync(path + ".md", "utf8"));
      if (!data.title) throw new Error("Missing page title");
    } catch (error) {
      console.warn(`Skipping ${date}/${id}.md: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    writeFileSync(path + ".page.json", JSON.stringify(data));
    count++;
  }
}
console.log(`Built structured data for ${count} pages`);
