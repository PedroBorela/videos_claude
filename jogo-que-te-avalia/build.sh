#!/bin/sh
# ENGENHARIA REVERSA #01 — one command, from the narration take to the final file.
#   sh build.sh [recording]      (a new take: transcribe it first; without an argument, reuse voice/words.json)
set -e
cd "$(dirname "$0")"
[ -n "$1" ] && PYTHONUTF8=1 python -I tools/transcribe.py "$1"
node timing.mjs                      # script lines aligned to the voice → timing.json
node render.mjs --events             # picture cues and sound events → events.json
node audio.mjs                       # score + foley + voice → audio/mix.wav (-14 LUFS, beat grid checked)
node srt.mjs                         # → engenharia-reversa-01.srt
rm -rf out/frames
node render.mjs --frames --workers=2 # → out/frames
node render.mjs --encode --out=engenharia-reversa-01.mp4
