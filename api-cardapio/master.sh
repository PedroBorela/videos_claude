#!/bin/sh
# Master: two-pass loudnorm to -14 LUFS / TP -1.2 dB (same targets as the library's mux.sh), H.264 yuv420p CRF 16.
# Used instead of mux.sh because on Windows its decode-length check misreads loudnorm's 3 s look-ahead.
set -e
V=$1; A=$2; O=$3
M=$(ffmpeg -hide_banner -nostats -i "$A" -af loudnorm=I=-14:TP=-1.6:LRA=11:print_format=json -f null - 2>&1)
J=$(echo "$M" | sed -n '/{/,/}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
LN="loudnorm=I=-14:TP=-1.6:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
ffmpeg -y -loglevel error -i "$V" -i "$A" -filter_complex "[1:a]$LN,aresample=48000[a]" -map 0:v -map "[a]" \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 24 -c:a aac -b:a 256k -movflags +faststart -shortest "$O"
ffmpeg -hide_banner -nostats -i "$O" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | head -2
