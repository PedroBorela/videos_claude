# uso: sh .superpowers/ckpt.sh <n>  — copia o código-fonte para out/checkpoints/<n>/
d=out/checkpoints/$1; mkdir -p $d; cp -r src tests index.html render.mjs package.json $d/ 2>/dev/null; for f in cues.mjs capture/*.mjs audio/*.py flow/*.mjs flori/*.html flori/*.css; do [ -f "$f" ] && mkdir -p $d/$(dirname $f) && cp $f $d/$f; done; echo "checkpoint $1"
