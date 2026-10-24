"""Transcreve o áudio de um vídeo com faster-whisper (local, CPU). Uso: python transcrever.py audio.wav modelo saida.json

O wav vem do ffmpeg já em 16 kHz mono 16 bits; é lido aqui com wave + numpy porque o decode do faster-whisper
(PyAV) quebra com versões novas do av ("open() got an unexpected keyword argument 'metadata_errors'").
"""
import json
import sys
import wave

import numpy as np
from faster_whisper import WhisperModel

audio, modelo, saida = sys.argv[1:4]
with wave.open(audio, "rb") as w:
    if w.getframerate() != 16000 or w.getnchannels() != 1 or w.getsampwidth() != 2:
        sys.exit("o áudio precisa ser wav 16 kHz mono 16 bits")
    amostras = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

m = WhisperModel(modelo, device="cpu", compute_type="int8")
segs, info = m.transcribe(amostras, beam_size=5, vad_filter=True)
out = {
    "idioma": info.language,
    "certeza": round(info.language_probability, 3),
    "segmentos": [{"inicio": round(s.start, 2), "fim": round(s.end, 2), "texto": s.text.strip()} for s in segs if s.text.strip()],
}
with open(saida, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False)
