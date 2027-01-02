const PAGES_URL_DEFAULT = "https://dboeter.github.io/daily-diff";

/** The address of the published site: the override, else PAGES_URL, else the repo's Pages, without a trailing slash. */
export function resolvePagesUrl(override?: string): string {
  if (override) return override.replace(/\/$/, "");
  const envUrl = process.env["PAGES_URL"];
  if (envUrl) return envUrl.replace(/\/$/, "");
  const ghaRepo = process.env["GITHUB_REPOSITORY"];
  if (ghaRepo) {
    const [owner, repo] = ghaRepo.split("/");
    if (owner && repo) return `https://${owner}.github.io/${repo}`;
  }
  return PAGES_URL_DEFAULT;
}
