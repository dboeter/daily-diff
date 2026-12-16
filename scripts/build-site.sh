#!/usr/bin/env bash
# Assembles the folder GitHub Pages serves (deploy-site.yml): the content of
# site/ at the root and digests/ next to it, where index.html fetches the
# reports. Also the local preview: serve the out-dir with any static server.
#
# Usage: bash scripts/build-site.sh [out-dir]   (default: dist/site)
# Needs jq (on GitHub's runners already), for the latest/ copies below.
set -euo pipefail

out="${1:-dist/site}"
rm -rf "$out"
mkdir -p "$out"
cp -R site/. "$out/"
cp -R digests "$out/digests"
# latest/: each live report's newest page as <id>.md, and the newest day's JSON files, at
# URLs that do not change (llms.txt links them). Copied here, not committed, so the repo
# holds no second copy. From the manifest's `dates` (newest first; the live reports are
# the keys of `feeds`). A day before the 2026-12-13 page-id rename names a page by its old id
# (`aliases`): it counts as the page, and the newest edition is also copied under each old id,
# for the links made before the rename. A missing file is a warning: it must not stop the deploy.
mkdir -p "$out/latest"
copy_latest() {
  if [ -f "$1" ]; then cp "$1" "$out/latest/$2"; else echo "warning: no $1 for latest/$2" >&2; fi
}
jq -r '(.feeds | keys) as $live | (.aliases // {}) as $alias
  | [.dates[] | .date as $d | .reports[] | {id: ($alias[.] // .), file: ., date: $d} | select(.id | IN($live[]))]
  | group_by(.id)[] | max_by(.date) as $new
  | ([$new.id] + [$alias | to_entries[] | select(.value == $new.id) | .key])[]
  | "\($new.date)/\($new.file) \(.)"' site/manifest.json |
  while read -r file name; do copy_latest "digests/$file.md" "$name.md"; done
newest=$(jq -r '.dates[0].date // empty' site/manifest.json)
if [ -n "$newest" ]; then
  for file in daily.md daily.json; do
    if [ -f "$out/digests/$newest/$file" ]; then copy_latest "digests/$newest/$file" "$file"; fi
  done
  for file in highlights.json talked-about.json coming-up.json; do copy_latest "digests/$newest/$file" "$file"; done
fi
pnpm exec tsx scripts/site-data.ts "$out"
echo "Site assembled in $out: $(find "$out" -type f | wc -l) files"
