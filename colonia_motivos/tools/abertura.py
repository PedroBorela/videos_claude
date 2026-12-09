# Aberturas alternativas: a mãe fala primeiro, depois a Thaís, e o filme segue da frase 2 ("Agora imagina…").
# python3 -I tools/abertura.py --vibi [1 2]          (vozes da Vibi, tools/vibi.py: 'mae' e 'thais')
# python3 -I tools/abertura.py --modelo DIR [1 2]     (Kokoro offline)
# Uma fala com número (ex.: n = 2) substitui a frase do filme com esse número.
#   → voz/voz_a<n>.wav (abertura + resto da narração de voz/voz_edit.wav) e falas_a<n>.json
# Render: ABERTURA=<n> node render.mjs [--range=0-15]
# Vozes provisórias (Kokoro): a Thaís é pf_dora, como no resto do filme; a mãe é uma mistura de vozes, mais aguda,
# para não soar como a mesma pessoa. As falas da abertura são marcadas por nome (m1, m2, t1) e as do filme
# mantêm o número original (n = 2…11), então film.js e score.mjs não mudam de índice.
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np

ABERTURAS = {
    1: [  # mãe e filho: ela chama o filho, pega o celular dele e vê o tempo de tela
        {'n': 'm1', 'voz': 'mae', 'tom': '[annoyed]', 'falada': 'Filho, sai da tela do celular! Você já tá no celular há quanto tempo?', 'vel': 1.05, 'pausa': 1.0},
        {'n': 'm2', 'voz': 'mae', 'tom': '[shocked]', 'falada': 'Seis horas?!', 'vel': 0.92, 'pausa': 0.55},
        {'n': 't1', 'voz': 'thais', 'tom': '[warmly]', 'falada': 'Você não quer que isso aconteça com o seu filho, né?', 'vel': 1.05, 'pausa': 0.6},
    ],
    2: [  # só a mãe: confere no próprio celular, se assusta, pergunta o que fazer; a Thaís responde com a frase 2 nova
        {'n': 'm1', 'voz': 'mae', 'tom': '[worried]', 'falada': 'Quantas horas os meus filhos já mexeram no celular hoje, nessas férias?', 'vel': 1.05, 'pausa': 1.15},
        {'n': 'm2', 'voz': 'mae', 'tom': '[shocked]', 'falada': 'Seis horas?! Não é possível!', 'vel': 0.98, 'pausa': 0.45},
        {'n': 'm3', 'voz': 'mae', 'tom': '[anxious]', 'falada': 'O que eu vou fazer para que eles saiam das telas?', 'vel': 1.02, 'pausa': 0.55},
        {'n': 2, 'voz': 'thais', 'tom': '[warmly]', 'falada': 'Que tal trocar as telas por cinco coisas que nenhuma tela entrega nessas férias?', 'vel': 1.05, 'pausa': 0.5},
    ],
}

import os as _os, sys as _sys; _sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from texto import norm  # números por extenso

def ler(f, sr=48000):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, np.float32)

def main():
    from faster_whisper import WhisperModel
    quais = [int(a) for a in sys.argv[1:] if a.isdigit()] or list(ABERTURAS)
    if '--vibi' in sys.argv:
        import vibi  # a Vibi fala em velocidade natural ('vel' é só do Kokoro) e usa o tom como etiqueta de emoção
        gerar = lambda f: vibi.falar(f'{f["tom"]} {f["falada"]}' if f.get('tom') else f['falada'], f['voz'], vel=f.get('vel_vibi', 1.0))
    else:
        from kokoro_onnx import Kokoro
        dir_ = sys.argv[sys.argv.index('--modelo') + 1]
        k = Kokoro(os.path.join(dir_, 'kokoro-v1.0.onnx'), os.path.join(dir_, 'voices-v1.0.bin'))
        V = np.load(os.path.join(dir_, 'voices-v1.0.bin'))
        VOZ = {'thais': V['pf_dora'], 'mae': 0.3 * V['pf_dora'] + 0.7 * V['if_sara']}

        def gerar(f):
            s, sr = k.create(f['falada'], voice=VOZ[f['voz']], speed=f['vel'], lang='pt-br')
            s = s.astype(np.float32); a = np.abs(s); on = np.where(a > 0.01)[0]; s = s[max(0, on[0] - 240): on[-1] + 480]
            return np.interp(np.arange(0, len(s), 0.5), np.arange(len(s)), s).astype(np.float32)  # 24 → 48 kHz
    wm = WhisperModel('medium', device='cpu', compute_type='int8')
    BASE = json.load(open('falas.json', encoding='utf-8'))  # a narração principal (frases 0–11)
    principal = ler('voz/voz_edit.wav')
    for n in quais:
        L = ABERTURAS[n]
        segue = max([f['n'] for f in L if isinstance(f['n'], int)], default=1) + 1  # primeira frase do filme que não foi substituída
        corte = BASE[segue]['t0'] - 0.06
        partes, t = [np.zeros(int(0.25 * 48000), np.float32)], 0.25
        for f in L:
            s = gerar(f)
            s *= 0.7 / np.abs(s).max()
            partes += [s, np.zeros(int(f['pausa'] * 48000), np.float32)]
            t += len(s) / 48000 + f['pausa']
        intro = np.concatenate(partes)
        # tempos das palavras da abertura
        x16 = intro[::3]
        segs, _ = wm.transcribe(x16, language='pt', word_timestamps=True, vad_filter=False, beam_size=5)
        ouv = []
        for sg in segs:
            print(f'  [{sg.start:5.2f}-{sg.end:5.2f}] {sg.text}')
            for w in sg.words:
                toks = norm(w.word)
                for j, tk in enumerate(toks):
                    ouv.append((tk, w.start + (w.end - w.start) * j / len(toks), w.start + (w.end - w.start) * (j + 1) / len(toks)))
        rot = [(i, tk) for i, f in enumerate(L) for tk in norm(f['falada'])]
        sm = difflib.SequenceMatcher(None, [x for _, x in rot], [x for x, _, _ in ouv], autojunk=False)
        tempo = [None] * len(rot)
        for a, b, m in sm.get_matching_blocks():
            for q in range(m): tempo[a + q] = (ouv[b + q][1], ouv[b + q][2])
        idx = [q for q, v in enumerate(tempo) if v]
        for q in range(len(tempo)):
            if tempo[q]: continue
            p = max([j for j in idx if j < q], default=None); nx = min([j for j in idx if j > q], default=None)
            if p is None: tempo[q] = (tempo[nx][0] - 0.3, tempo[nx][0] - 0.05)
            elif nx is None: tempo[q] = (tempo[p][1] + 0.05, tempo[p][1] + 0.3)
            else: u = (q - p) / (nx - p); s0 = tempo[p][1] + (tempo[nx][0] - tempo[p][1]) * u; tempo[q] = (s0, s0 + 0.2)
        falas = []
        for i, f in enumerate(L):
            ws = [[tk, round(tempo[q][0], 3), round(tempo[q][1], 3)] for q, (fi, tk) in enumerate(rot) if fi == i]
            falas.append({'n': f['n'], 'voz': f['voz'], 'abertura': n, 't0': ws[0][1], 't1': ws[-1][2], 'w': ws})
        desloc = len(intro) / 48000 - corte
        for j, f in enumerate(BASE[segue:], start=segue):
            falas.append({'n': j, 't0': round(f['t0'] + desloc, 3), 't1': round(f['t1'] + desloc, 3), 'w': [[w, round(s + desloc, 3), round(e + desloc, 3)] for w, s, e in f['w']]})
        voz = np.concatenate([intro, principal[int(corte * 48000):]])
        voz.tofile('voz/tmp.raw')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', 'voz/tmp.raw', '-c:a', 'pcm_s16le', f'voz/voz_a{n}.wav'], check=True)
        os.remove('voz/tmp.raw')
        json.dump(falas, open(f'falas_a{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        print(f'abertura {n}: {len(intro) / 48000:.2f} s de abertura; o filme segue da frase {segue}; fim {falas[-1]["t1"]:.2f} s')
        for f in falas[:len(L) + 1]: print('  ', f['n'], f['t0'], f['t1'], ' '.join(f'{w[0]}@{w[1]}' for w in f['w']))

if __name__ == '__main__':
    main()
