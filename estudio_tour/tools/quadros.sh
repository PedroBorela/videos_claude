#!/bin/sh
# Extrai os quadros do vídeo da sala (fotos/tour_estudio.mp4) para quadros/ (fora do git).
# a: 0–18,6 s · b: 27,4–36,8 s, espelhado (a Thaís no espelho, com a placa legível). 928×1664, 30 fps.
set -e
cd "$(dirname "$0")/.."
mkdir -p quadros
F='hqdn3d=1.5:1.5:3:3,scale=928:1664:flags=lanczos,unsharp=5:5:0.9:5:5:0,eq=contrast=1.05:saturation=1.14'
ffmpeg -hide_banner -loglevel error -y -ss 0 -t 18.6 -i fotos/tour_estudio.mp4 -vf "fps=30,$F" -q:v 2 -start_number 0 quadros/a_%04d.jpg
ffmpeg -hide_banner -loglevel error -y -ss 27.4 -t 9.4 -i fotos/tour_estudio.mp4 -vf "fps=30,hflip,$F" -q:v 2 -start_number 0 quadros/b_%04d.jpg
ls quadros | wc -l
