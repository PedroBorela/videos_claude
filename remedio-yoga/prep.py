"""Corte bruto da fala: python -I prep.py

Entrada: entrada/a.mp4, entrada/b.mp4 (as duas partes gravadas no celular) e entrada/{a,b}.pk.json
(palavras com tempo, de tools/parakeet.py). Saída:
  assets/speaker.mp4   fala cortada (720x1280, 30 fps CFR)   assets/frames/f00000.jpg ... (um JPG por frame)
  assets/voice.wav     voz tratada, 48 kHz mono               timing.json / timing.js (palavras e cortes no tempo final)

Os trechos mantidos ficam em TRECHOS (tempo da fonte). Dentro deles, silêncios maiores que GAP_MAX viram GAP_KEEP.
"""
import json, os, subprocess, wave
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
E = lambda *p: os.path.join(ROOT, 'entrada', *p)
A = lambda *p: os.path.join(ROOT, 'assets', *p)
FPS = 30
GAP_MAX, GAP_KEEP = 0.20, 0.10

# (vídeo, início, fim) no tempo da fonte. O primeiro é a abertura fria (o gancho), os demais seguem a fala.
# ('rew', vídeo, início, fim, duração): a fita voltando: o trecho de vídeo ao contrário e acelerado, áudio mudo (o SFX entra na mixagem)
TRECHOS = [
    ('a', 36.80, 39.00),   # "Gente, tá completamente errado."  (gancho)
    ('rew', 'a', 36.80, 39.00, 0.50),
    ('a', 0.38, 25.08),    # parte 1 até "volta a fita."
    ('rew', 'a', 15.00, 24.90, 0.60),   # a fala da aluna rebobinando
    ('a', 25.08, 59.50),   # "Como é que é?" até "algum remédio." 
    ('b', 0.05, 11.40),    # "E aí entra a questão..." até "não pode parar de tomar o remédio."
    ('b', 13.55, 29.25),   # pula "Você tem que tomar o seu remédio." / "Outra, você tem que vir pro yoga..." até "Sem parar, né?"
    ('b', 31.50, 58.05),   # pula "Quando vem a crise, chora e tal" / "O que acontece?" até "proveitosa, sabe?"
]
# Correções do texto reconhecido (índice da palavra no pk.json → texto)
CORRIGE = {
    'a': {'Ninda': 'Ainda'},
    'b': {'Entre': 'Entra', 'tremento': 'tratamento'},
}
INSERE = {('a', 52.13): 'tem gente'}  # "tem gente que fala assim"


def run(*cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    if p.returncode:
        raise SystemExit(p.stderr[-3000:])
    return p


def pcm(src):
    """áudio da fonte em 16 kHz mono float (para medir energia)."""
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True)
    return np.frombuffer(p.stdout, dtype=np.int16).astype(np.float32) / 32768


def silencios(x, words, t0, t1):
    """intervalos de silêncio (fonte) dentro de [t0,t1] que não contêm início de palavra."""
    hop = 160  # 10 ms
    n = len(x) // hop
    rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1) + 1e-10)
    db = 20 * np.log10(rms)
    seg = db[int(t0 * 100): int(t1 * 100)]
    floor = np.percentile(seg, 12)
    thr = floor + 8
    quiet = seg < thr
    out, i = [], 0
    starts = [w['s'] for w in words]
    while i < len(quiet):
        if quiet[i]:
            j = i
            while j < len(quiet) and quiet[j]:
                j += 1
            a, b = t0 + i / 100, t0 + j / 100
            # o início de palavra do parakeet às vezes cai no fim do silêncio: encurta o silêncio até ele
            inside = [s for s in starts if a + 0.03 < s < b]
            if inside and min(inside) > a + GAP_MAX + 0.06:
                b = min(inside) - 0.04
                inside = []
            if b - a > GAP_MAX and not inside:
                out.append((a, b))
            i = j
        else:
            i += 1
    return out


def main():
    words = {}
    for v in 'ab':
        ws = json.load(open(E(f'{v}.pk.json'), encoding='utf-8'))
        for w in ws:
            core = w['w'].strip('.,?!')
            punct = w['w'][len(w['w'].rstrip('.,?!')):]
            core = INSERE.get((v, round(w['s'], 2)), CORRIGE[v].get(core, core))
            w['w'] = core + punct
        words[v] = ws
    audio = {v: pcm(E(f'{v}.mp4')) for v in 'ab'}

    # pedaços finais (fonte) depois de tirar silêncios
    pieces = []
    for vi, tr in enumerate(TRECHOS):
        if tr[0] == 'rew':
            pieces.append(('rew', tr[2], tr[3], vi, tr[1], tr[4]))
            continue
        v, t0, t1 = tr
        cur = t0
        for a, b in silencios(audio[v], words[v], t0, t1):
            keep = GAP_KEEP / 2
            pieces.append((v, cur, a + keep, vi))
            cur = b - keep
        pieces.append((v, cur, t1, vi))
    # quantiza no frame de 30 fps para vídeo e áudio cortarem juntos
    q = lambda t: round(t * FPS) / FPS
    pieces = [p if p[0] == 'rew' else (p[0], q(p[1]), q(p[2]), p[3]) for p in pieces if p[0] == 'rew' or q(p[2]) - q(p[1]) >= 2 / FPS]
    dur_of = lambda p: q(p[5]) if p[0] == 'rew' else p[2] - p[1]

    # mapa fonte → final
    out_words, cuts, t = [], [], 0.0
    segs = []
    for k, p in enumerate(pieces):
        v, a, b, vi = p[:4]
        d = dur_of(p)
        segs.append({'v': p[4] if v == 'rew' else v, 'rew': v == 'rew', 'src': [a, b], 'out': [round(t, 4), round(t + d, 4)], 'trecho': vi})
        if v == 'rew':
            cuts.append({'t': round(t, 3), 'tipo': 'rew', 'fim': round(t + d, 3)})
            t += d
            continue
        for w in words[v]:
            if a - 0.02 <= w['s'] < b - 0.04:
                out_words.append({'w': w['w'], 's': round(t + w['s'] - a, 3), 'trecho': vi})
        if k:
            prev = pieces[k - 1]
            # tipo de corte: troca de trecho (corte de história) ou jump cut de silêncio
            if prev[0] != 'rew':
                cuts.append({'t': round(t, 3), 'tipo': 'trecho' if prev[3] != vi else 'jump'})
        t += d
    dur = round(t, 3)
    for i, w in enumerate(out_words):
        nx = out_words[i + 1]['s'] if i + 1 < len(out_words) else w['s'] + 0.5
        w['e'] = round(min(nx, w['s'] + 0.7), 3)

    # vídeo: fps=30 em cada fonte, trim por pedaço, concat
    fc, labels = [], []
    src_v = lambda p: p[4] if p[0] == 'rew' else p[0]
    for v_i, v in enumerate('ab'):
        nv = sum(1 for p in pieces if src_v(p) == v)
        na = sum(1 for p in pieces if p[0] == v)
        fc.append(f'[{v_i}:v]fps={FPS},setpts=PTS-STARTPTS,split={nv}' + ''.join(f'[{v}v{j}]' for j in range(nv)))
        fc.append(f'[{v_i}:a]aresample=48000,pan=mono|c0=0.5*c0+0.5*c1,asplit={na}' + ''.join(f'[{v}a{j}]' for j in range(na)))
    cv, ca = {'a': 0, 'b': 0}, {'a': 0, 'b': 0}
    for k, p in enumerate(pieces):
        v, a, b, vi = p[:4]
        d = dur_of(p)
        sv = src_v(p)
        j = cv[sv]; cv[sv] += 1
        if v == 'rew':
            n = round(d * FPS)
            # n frames tirados do trecho ao contrário, em passos iguais
            fc.append(f'[{sv}v{j}]trim=start={a:.4f}:end={b:.4f},setpts=PTS-STARTPTS,reverse,setpts=PTS*{d / (b - a):.6f},fps={FPS},trim=end_frame={n}[v{k}]')
            fc.append(f'anullsrc=r=48000:cl=mono,atrim=end={d:.4f}[a{k}]')
        else:
            jj = ca[v]; ca[v] += 1
            fc.append(f'[{v}v{j}]trim=start={a:.4f}:end={b:.4f},setpts=PTS-STARTPTS[v{k}]')
            fc.append(f'[{v}a{jj}]atrim=start={a:.4f}:end={b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.006,afade=t=out:st={max(0, d - 0.008):.4f}:d=0.008[a{k}]')
        labels.append(f'[v{k}][a{k}]')
    fc.append(''.join(labels) + f'concat=n={len(pieces)}:v=1:a=1[vo][ao]')
    # voz: corta graves de vento, tira chiado, compressão leve
    fc.append('[ao]highpass=f=85,afftdn=nf=-28:tn=1,equalizer=f=3200:t=q:w=1.2:g=2.5,acompressor=threshold=-22dB:ratio=3:attack=8:release=120:makeup=4[aout]')
    os.makedirs(A(), exist_ok=True)
    fcfile = A('concat.txt')
    open(fcfile, 'w').write(';\n'.join(fc))
    run('ffmpeg', '-v', 'error', '-y', '-i', E('a.mp4'), '-i', E('b.mp4'), '-filter_complex_script', fcfile,
        '-map', '[vo]', '-c:v', 'libx264', '-crf', '12', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-an', A('speaker.mp4'),
        '-map', '[aout]', '-ar', '48000', '-c:a', 'pcm_s16le', A('voice.wav'))
    fr = A('frames')
    os.makedirs(fr, exist_ok=True)
    for f in os.listdir(fr):
        os.remove(os.path.join(fr, f))
    run('ffmpeg', '-v', 'error', '-y', '-i', A('speaker.mp4'), '-q:v', '3', '-start_number', '0', os.path.join(fr, 'f%05d.jpg'))
    nframes = len(os.listdir(fr))

    timing = {'dur': dur, 'frames': nframes, 'fps': FPS, 'cuts': cuts, 'segs': segs, 'words': out_words}
    json.dump(timing, open(os.path.join(ROOT, 'timing.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    open(os.path.join(ROOT, 'timing.js'), 'w', encoding='utf-8').write('window.TIMING = ' + json.dumps(timing, ensure_ascii=False) + ';\n')
    print(f'fala: {dur:.2f} s, {len(pieces)} pedaços, {len(cuts)} cortes, {nframes} frames, {len(out_words)} palavras')


if __name__ == '__main__':
    main()
