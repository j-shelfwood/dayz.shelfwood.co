#!/bin/zsh
# Renders glb/*.glb to out/<class>.png through headless Chromium (shot-scraper) and three.js.
# Usage: tools/render.sh [class,class,...]
set -e
cd "${0:A:h}/.."
PORT=${PORT:-8765}
ONLY="$1" PORT=$PORT bun tools/render/serve.ts &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
shot-scraper "http://127.0.0.1:$PORT/" --wait-for "window.renderDone === true" --timeout 600000 -o work/render-page.png --width 1024 --height 1024 >/dev/null
cat work/render-report.json
