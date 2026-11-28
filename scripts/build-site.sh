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
# the keys of `feeds`). A missing file is a warning: it must not stop the deploy.
mkdir -p "$out/latest"
copy_latest() {
  if [ -f "$1" ]; then cp "$1" "$out/latest/$2"; else echo "warning: no $1 for latest/$2" >&2; fi
}
jq -r '(.feeds | keys) as $live
  | [.dates[] | .date as $d | .reports[] | select(IN($live[])) | {id: ., date: $d}]
  | group_by(.id)[] | max_by(.date) | "\(.id) \(.date)"' site/manifest.json |
  while read -r id date; do copy_latest "digests/$date/$id.md" "$id.md"; done
newest=$(jq -r '.dates[0].date // empty' site/manifest.json)
if [ -n "$newest" ]; then
  for file in highlights.json talked-about.json coming-up.json; do copy_latest "digests/$newest/$file" "$file"; done
fi
echo "Site assembled in $out: $(find "$out" -type f | wc -l) files"
