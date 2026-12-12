#!/usr/bin/env bash
# Renders the README banner and the social preview from their SVG sources (scripts/brand/) into
# site/banner.png and site/og-image.png, with a headless Chromium: the SVGs load IBM Plex from
# Google Fonts, so it needs the network. Set CHROME to the browser binary, or have Playwright's
# chromium-headless-shell installed (the newest under ~/.cache/ms-playwright is used).
#
# Usage: bash scripts/render-brand.sh
set -euo pipefail
cd "$(dirname "$0")/.."

chrome="${CHROME:-$(ls -d "$HOME"/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null | sort -V | tail -1)}"
[ -x "$chrome" ] || { echo "No headless Chromium: set CHROME" >&2; exit 1; }

render() { # svg png width height
  # --virtual-time-budget waits for the web fonts; a transparent background keeps the banner's corners clear.
  "$chrome" --headless --disable-gpu --hide-scrollbars --default-background-color=00000000 \
    --virtual-time-budget=8000 --window-size="$3,$4" --screenshot="$PWD/$2" "file://$PWD/$1" >/dev/null 2>&1
  echo "$2 ($3x$4)"
}
render scripts/brand/banner.svg site/banner.png 2560 720
render scripts/brand/og-image.svg site/og-image.png 1200 630
