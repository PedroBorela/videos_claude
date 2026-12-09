# Narração provisória com voz sintética, até chegar a gravação da Thaís.
#   python3 -I tools/narrar.py --vibi          → vozes da Vibi (ElevenLabs v3, voz 'thais' em tools/vibi.py), com o tom de cada frase
#   python3 -I tools/narrar.py --modelo DIR    → Kokoro offline (voz pf_dora); DIR tem kokoro-v1.0.onnx e voices-v1.0.bin
# Grava voz/voz_edit.wav (48 kHz mono), voz/frases_tts.json e voz/palavras.json (transcrição palavra a palavra).
# Depois: python3 -I tools/alinhar.py
import json, os, subprocess, sys
import numpy as np

FRASES = json.load(open('tools/frases.json', encoding='utf-8'))
SR = 48000


def vozes():
    if '--vibi' in sys.argv:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import vibi
        # "tom" é uma etiqueta de emoção do eleven_v3 ([warmly], [excited]…): orienta a entrega e não é falada
        return lambda f: vibi.falar(f'{f["tom"]} {f["falada"]}' if f.get('tom') else f['falada'], 'thais', vel=f.get('vel_vibi', 1.0))
    from kokoro_onnx import Kokoro
    dir_ = sys.argv[sys.argv.index('--modelo') + 1]
    k = Kokoro(os.path.join(dir_, 'kokoro-v1.0.onnx'), os.path.join(dir_, 'voices-v1.0.bin'))

    def kok(f):
        s, _ = k.create(f['falada'], voice='pf_dora', speed=f.get('vel', 1.08), lang='pt-br')
        s = s.astype(np.float32); a = np.abs(s); on = np.where(a > 0.01)[0]; s = s[max(0, on[0] - 240): on[-1] + 480]
        return np.interp(np.arange(0, len(s), 0.5), np.arange(len(s)), s).astype(np.float32)  # 24 → 48 kHz
    return kok


def transcrever(wav):
    from faster_whisper import WhisperModel
    m = WhisperModel('medium', device='cpu', compute_type='int8')
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                                     capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
    segs, _ = m.transcribe(x, language='pt', word_timestamps=True, vad_filter=False, beam_size=5)
    out = []
    for s in segs:
        print(f'  [{s.start:6.2f}-{s.end:6.2f}] {s.text}', flush=True)
        out += [{'w': w.word.strip(), 's': round(w.start, 2), 'e': round(w.end, 2)} for w in s.words]
    return out


if __name__ == '__main__':
    gerar = vozes()
    partes, marcas, t = [np.zeros(int(0.25 * SR), np.float32)], [], 0.25
    for f in FRASES:
        s = gerar(f)
        s *= 0.7 / (np.abs(s).max() + 1e-9)  # cada frase no mesmo pico
        marcas.append([round(t, 3), round(t + len(s) / SR, 3)])
        partes += [s, np.zeros(int(f.get('pausa', 0.32) * SR), np.float32)]
        t += len(s) / SR + f.get('pausa', 0.32)
    y = np.concatenate(partes)
    y.tofile('voz/tmp.raw')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', 'voz/tmp.raw', '-c:a', 'pcm_s16le', 'voz/voz_edit.wav'], check=True)
    os.remove('voz/tmp.raw')
    json.dump(marcas, open('voz/frases_tts.json', 'w'), indent=0)
    print(f'narração: {t:.2f} s, {len(FRASES)} frases')
    json.dump(transcrever('voz/voz_edit.wav'), open('voz/palavras.json', 'w'), ensure_ascii=False, indent=0)
