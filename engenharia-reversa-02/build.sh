#!/bin/sh
# ENGENHARIA REVERSA #02 (Subway Surfers) — from the Estúdio request's voice takes to the final file.
#   sh build.sh            (re-reads the takes in estudio/pedidos/…/arquivos/voz; set NOVOZ=1 to reuse voice/words.json)
set -e
cd "$(dirname "$0")"
[ -z "$NOVOZ" ] && PYTHONUTF8=1 python -I tools/voice.py   # takes → voice/narracao.wav, takes.json, words.json, assets/cam/
node timing.mjs                      # script lines aligned to the voice → timing.json
node render.mjs --events             # picture cues and sound events → events.json
node audio.mjs                       # score + SFX + voice → audio/mix.wav (-14 LUFS, beat grid checked)
node srt.mjs                         # → engenharia-reversa-02.srt
rm -rf out/frames
node render.mjs --frames --workers=3 # → out/frames
node render.mjs --encode --out=engenharia-reversa-02.mp4
node render.mjs --encode --crf=20 --out=engenharia-reversa-02_upload.mp4
