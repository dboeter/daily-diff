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
# latest/<id>.md: each live report's newest page (manifest.json `latest`, written by
# `pnpm manifest`), at a URL that does not change. Copied here, not committed, so the
# repo does not hold a second copy of every page.
mkdir -p "$out/latest"
jq -r '.latest // {} | to_entries[] | "\(.key) \(.value)"' site/manifest.json |
  while read -r id date; do cp "digests/$date/$id.md" "$out/latest/$id.md"; done
echo "Site assembled in $out: $(find "$out" -type f | wc -l) files"
