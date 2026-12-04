#!/usr/bin/env bash
# Regenerate screenshots/ from shots.json: render each staged scene in Chromium at 1280x800 with
# the judge check (fails on any console error or network request), then save each as a JPEG
# under the gate's 256 KiB cap.
set -euo pipefail
cd "$(dirname "$0")/.."
raw=$(mktemp -d)
mapfile -t names < <(python3 -I -c "import json;[print(s['name']) for s in json.load(open('shots.json'))]")
mapfile -t queries < <(python3 -I -c "import json;[print('/'+s['query']) for s in json.load(open('shots.json'))]")
# JUDGE=xvfb runs the same check in a headed browser under Xvfb (for hosts where headless stalls).
if [ "${JUDGE:-}" = xvfb ]; then run=(xvfb-run -a node ~/.makefun/tools/judge-check-xvfb.mjs); else run=(node ~/.makefun/judge-check.mjs); fi
"${run[@]}" game "${queries[@]}" --shots "$raw" --size 1280x800 --wait "${WAIT:-6000}"
rm -f screenshots/*
for i in "${!names[@]}"; do
  src=$(printf '%s/%02d.png' "$raw" $((i + 1)))
  python3 -I tools/to_jpeg.py "$src" "screenshots/${names[$i]}"
done
ls -l screenshots
