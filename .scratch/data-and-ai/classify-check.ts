/**
 * Re-asks Jev, with today's trending question, about repos the 2026-12-12 local run put in the
 * data tables: the doubtful ones and a control set. Prints each choice. Saves nothing.
 *
 *   set -a; source .env; set +a; GITHUB_TOKEN=$(gh auth token) pnpm tsx .scratch/data-and-ai/classify-check.ts
 */
import { githubGet } from "../../src/core/github.ts";
import { classifyTrendingItems, type ClassifyItem } from "../../src/trending/classify.ts";
import { rankGithubRepos } from "../../src/trending/rank.ts";

const doubtful = ["rootSunc/CNEquity", "Fincept-Corporation/FinceptTerminal", "thingsboard/thingsboard", "voxel51/fiftyone", "opengeos/GeoLibre", "shy3130/tick-stock-panel", "DataTalksClub/data-engineering-zoomcamp", "google-ai-edge/mediapipe", "PostHog/posthog"];
const control = ["duckdb/duckdb", "apache/superset", "Canner/WrenAI", "TableProApp/TablePro", "apache/gravitino", "lakekeeper/lakekeeper", "fivetran/great_expectations", "apache/flink", "airbytehq/airbyte", "NVIDIA-NeMo/Curator", "perspective-dev/perspective"];
const repos = [];
for (const name of [...doubtful, ...control]) {
  const r = await githubGet<{ full_name: string; description: string | null; language: string | null; stargazers_count: number; pushed_at: string; created_at: string; html_url: string }>(`https://api.github.com/repos/${name}`);
  repos.push({ fullName: r.full_name, description: r.description, language: r.language, stargazersCount: r.stargazers_count, pushedAt: r.pushed_at, createdAt: r.created_at, url: r.html_url, topic: "data-engineering" as const });
}
const rows = rankGithubRepos([], repos, new Date().toISOString().slice(0, 10));
const items: ClassifyItem[] = rows.map((row) => ({ kind: "github", key: row.key, row }));
const { classifications } = await classifyTrendingItems(items, { apiKey: process.env["TYPESAFE_API_KEY"], cache: null, dateStr: "2026-12-12" });
for (const row of rows) console.log(`${doubtful.includes(row.fullName) ? "doubtful" : "control "}  ${classifications.get(row.key)?.category}\t${row.fullName}`);
