#!/bin/sh
# One-command rebuild of "API — o cardápio" (1080×1920, 24 fps). Needs node 20+, ffmpeg/ffprobe, the Lemo-Opuscar library.
set -e
LIB=${LIB:-/c/Users/pbore/lemo-opuscar}
export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"
cd "$LIB"
"$PY" "$HERE/music.py"                                                         # 1. score (numpy synthesis) + beats.json
node core/render/events.mjs "$HERE" --size 1080x1920                           # 2. timeline → events.json
"$PY" "$HERE/mix.py"                                                           # 3. voice + score + foley → out/mix.wav
node "$HERE/subs.mjs" && "$PY" core/render/srt.py "$HERE/out/subs.json" "$HERE/api-cardapio.srt"   # 4. subtitles (asserted)
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"   # 5. frames
sh "$HERE/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/api-cardapio.mp4"       # 6. -14 LUFS master, CRF 16, no grain
node core/render/still.mjs "$HERE" 6.9 --size 1080x1920 --q nosub=1 --out "$HERE/out/poster" --prefix p_ && cp "$HERE/out/poster/p_6.9.jpg" "$HERE/poster.jpg"
echo "done: $HERE/api-cardapio.mp4"
