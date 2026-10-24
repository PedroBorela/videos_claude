#!/bin/bash
# fetch_reel.sh <out_dir> <audio_url|-> <video_url>
# Baixa os streams DASH de um reel (URLs tiradas com extract_reel.js no navegador), decodifica o áudio
# para WAV 48 kHz e junta um mp4 de referência (H.264 + AAC). Grava em <out_dir>:
#   reel_audio.mp4 (stream original), reel_audio.wav, reel_ref.mp4
set -e
OUT="$1"; A="$2"; V="$3"
FF=/c/projetos_dev/videos_claude/vj_reel/node_modules/ffmpeg-static/ffmpeg.exe
mkdir -p "$OUT"; cd "$OUT"
curl -sSL -A "Mozilla/5.0" -o reel_video.mp4 "$V"
if [ "$A" != "-" ]; then
  curl -sSL -A "Mozilla/5.0" -o reel_audio.mp4 "$A"
  "$FF" -nostdin -hide_banner -loglevel error -y -i reel_audio.mp4 -ar 48000 -ac 2 -c:a pcm_s16le reel_audio.wav
  "$FF" -nostdin -hide_banner -loglevel error -y -i reel_video.mp4 -i reel_audio.mp4 -map 0:v -map 1:a -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k reel_ref.mp4
else
  "$FF" -nostdin -hide_banner -loglevel error -y -i reel_video.mp4 -c:v libx264 -crf 20 -pix_fmt yuv420p reel_ref.mp4
fi
rm -f reel_video.mp4
"$FF" -nostdin -hide_banner -i reel_ref.mp4 2>&1 | grep -o "Duration: [0-9:.]*" | head -1
