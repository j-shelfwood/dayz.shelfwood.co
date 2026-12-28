#!/bin/zsh
# Renders glb/*.glb to out/<class>.png in ~/Projects/dayz/deerisle-items, through headless Chromium (shot-scraper) and three.js.
# Usage: deerisle/tools/items/render.sh [class,class,...]
set -e
HERE=${0:A:h}
cd ~/Projects/dayz/deerisle-items
PORT=${PORT:-8765}
ONLY="$1" PORT=$PORT bun "$HERE/render/serve.ts" &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
shot-scraper "http://127.0.0.1:$PORT/" --wait-for "window.renderDone === true" --timeout 600000 -o work/render-page.png --width 1024 --height 1024 >/dev/null
cat work/render-report.json
