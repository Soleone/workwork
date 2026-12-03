#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p demo/dist docs/media
take=$(mktemp -d "$PWD/demo/dist/take-XXXXXX")
browser=(agent-browser --session "workwork-capture-$$" --allowed-domains 127.0.0.1)
trap '"${browser[@]}" close >/dev/null 2>&1 || true; rm -rf "$take"' EXIT

# The demo has discrete states; hold three frames captured after real browser interactions.
"${browser[@]}" open http://127.0.0.1:4315
"${browser[@]}" set viewport 1100 650
"${browser[@]}" wait --fn 'document.querySelector("#candidate-id").textContent === "spec-uncited/review.empty"'
"${browser[@]}" screenshot "$take/frame-1.png"
"${browser[@]}" find role button click --name 'DECIDE · FINDING Choose the first day of the week: Monday or Sunday?'
"${browser[@]}" wait --fn 'document.querySelector("#candidate-id").textContent === "todo/choose-the-first-day-of"'
"${browser[@]}" screenshot "$take/frame-2.png"
"${browser[@]}" find role button click --name 'Run report'
"${browser[@]}" wait --fn '!document.querySelector("#run-report").hidden && document.querySelector("#decision").textContent.includes("sample rejection")'
"${browser[@]}" screenshot "$take/frame-3.png"

cat > "$take/frames.txt" <<'FRAMES'
file frame-1.png
duration 2.6
file frame-2.png
duration 2.4
file frame-3.png
duration 3.6
file frame-3.png
FRAMES
ffmpeg -hide_banner -loglevel error -y -f concat -i "$take/frames.txt" \
  -vf 'fps=10,scale=1000:-2' -t 8.6 -c:v libwebp_anim -loop 0 -quality 85 "$take/demo.webp"
ffmpeg -hide_banner -loglevel error -y -i "$take/frame-%d.png" \
  -vf 'scale=450:-2,tile=3x1:padding=4' -frames:v 1 -update 1 demo/dist/capture-frames.png
mv "$take/demo.webp" docs/media/demo.webp
printf 'Frame sheet: %s\n' demo/dist/capture-frames.png
