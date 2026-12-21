#!/usr/bin/env bash
# Builds the site with this checkout's code (scripts/build-site.sh, from the committed digests/),
# serves it on localhost and opens the newest day's pages in a headless Chromium: the overview,
# each of that day's reports and the newest weekly pages. Per page it saves a desktop and a phone
# screenshot and fails when the page never left "Loading…" or shows no heading. The PR check
# (site-preview.yml) runs it; locally it shows what a change does to the published pages.
#
# Usage: bash scripts/preview-site.sh [out-dir]   (default: dist/preview)
# Writes <out-dir>/site (the assembled site) and <out-dir>/screenshots. Needs jq, python3 and a
# Chromium: CHROME, else google-chrome or chromium on PATH, else Playwright's headless shell.
set -euo pipefail
cd "$(dirname "$0")/.."

out="${1:-dist/preview}"
port="${PORT:-8765}"
rm -rf "$out"
mkdir -p "$out/screenshots"
bash scripts/build-site.sh "$out/site"

chrome="${CHROME:-}"
if [ -z "$chrome" ]; then
  chrome=$(command -v google-chrome || command -v chromium || command -v chromium-browser ||
    ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | sort -V | tail -1 || true)
fi
[ -n "$chrome" ] && [ -x "$chrome" ] || { echo "No headless Chromium: set CHROME" >&2; exit 1; }

python3 -m http.server "$port" --bind 127.0.0.1 --directory "$out/site" >/dev/null 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in $(seq 50); do curl -sf "http://127.0.0.1:$port/" >/dev/null && break; sleep 0.1; done

# The pages: the newest day's overview and reports, then the newest day with each weekly page.
manifest="$out/site/manifest.json"
newest=$(jq -r '.dates[0].date' "$manifest")
pages=("$newest")
while read -r id; do pages+=("$newest/$id"); done < <(jq -r '.dates[0].reports[]' "$manifest")
for id in weekly trends; do
  day=$(jq -r --arg id "$id" '[.dates[] | select(.reports | index($id))][0].date // empty' "$manifest")
  [ -n "$day" ] && [ "$day" != "$newest" ] && pages+=("$day/$id")
done

browse() { # mode url width height [output]
  # --blink-settings=preferredColorScheme=0 sets prefers-color-scheme: dark (unlike --force-dark-mode,
  # which inverts the light theme). --virtual-time-budget lets fetches and rendering finish first.
  "$chrome" --headless --disable-gpu --hide-scrollbars --no-sandbox \
    --blink-settings=preferredColorScheme=0 --virtual-time-budget=10000 \
    --window-size="$3,$4" "${@:5}" "$2" 2>/dev/null
}

failed=0
for page in "${pages[@]}"; do
  url="http://127.0.0.1:$port/#$page"
  name="${page//\//_}"
  dom=$(browse dom "$url" 1280 2000 --dump-dom)
  # The content area is "Loading…" until the page script has rendered the page.
  content=$(python3 -c 'import re, sys; m = re.search(r"<main id=\"content\">(.*?)</main>", sys.stdin.read(), re.S); print(m.group(1) if m else "")' <<<"$dom")
  if [[ "$content" == *'class="note">Loading…'* || "$content" != *'<h1'* ]]; then
    echo "FAIL #$page: the page did not render" >&2
    failed=1
  else
    echo "ok   #$page"
  fi
  browse shot "$url" 1280 2400 --screenshot="$PWD/$out/screenshots/$name-desktop.png" >/dev/null
  browse shot "$url" 390 2400 --screenshot="$PWD/$out/screenshots/$name-phone.png" >/dev/null
done

echo "Screenshots in $out/screenshots: $(find "$out/screenshots" -name '*.png' | wc -l) files"
exit "$failed"
