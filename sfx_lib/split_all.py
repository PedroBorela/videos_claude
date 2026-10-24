"""Build sounds/*.wav + sounds/manifest.json from packs.json (the one source of truth).

For every sound: cut [t0, t1] out of ref/<pack>/reel_audio.wav, trim at -60 dBFS (or 50 dB under the
peak for quiet clips), 3 ms fade-in / 15 ms fade-out, peak-normalise to -1 dBFS, 48 kHz stereo 16-bit.
'hit' = first sample reaching half the peak (the transient to put on the beat), or with "hit": "peak"
in packs.json the loudest 20 ms window (risers and swells, where the sound arrives).
Run: python -I sfx_lib/split_all.py
"""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'sounds')
spec = json.load(open(os.path.join(HERE, 'packs.json'), encoding='utf8'))
os.makedirs(OUT, exist_ok=True)


def read(path):
    w = wave.open(path)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).astype(np.float64) / 32768
    return x, w.getframerate()


manifest, seen = [], set()
for pack in spec['packs']:
    x, sr = read(os.path.join(HERE, 'ref', pack['id'], 'reel_audio.wav'))
    for s in pack['sounds']:
        assert s['name'] not in seen, f'duplicate name {s["name"]}'
        seen.add(s['name'])
        t0, t1 = s['cut']
        c = x[int(t0 * sr):int(t1 * sr)].copy()
        env = np.abs(c).max(1)
        thr = min(10 ** (-60 / 20), env.max() * 10 ** (-50 / 20))
        loud = np.where(env > thr)[0]
        c = c[max(0, loud[0] - int(.002 * sr)):loud[-1] + int(.010 * sr)]
        fi, fo = int(.003 * sr), min(int(.015 * sr), len(c) // 4)
        c[:fi] *= np.linspace(0, 1, fi)[:, None]
        c[-fo:] *= np.linspace(1, 0, fo)[:, None]
        c *= 10 ** (-1 / 20) / np.abs(c).max()
        with wave.open(os.path.join(OUT, s['name'] + '.wav'), 'wb') as o:
            o.setnchannels(2); o.setsampwidth(2); o.setframerate(sr)
            o.writeframes((np.clip(c, -1, 1) * 32767).astype(np.int16).tobytes())
        a = np.abs(c).max(1)
        if s.get('hit') == 'peak':  # risers/swells: the beat goes where the energy arrives, not where it starts
            h = int(.02 * sr)
            e = np.array([np.sqrt((c[i:i + h] ** 2).mean()) for i in range(0, len(c) - h, h // 2)])
            hit = e.argmax() * (h // 2) / sr
        else:
            hit = int(np.argmax(a > 0.5 * a.max())) / sr
        rms = 20 * np.log10(np.sqrt((c ** 2).mean()) + 1e-9)
        manifest.append({'name': s['name'], 'label': s['label'], 'file': s['name'] + '.wav', 'cat': s['cat'],
                         'uso': s['uso'], 'pack': pack['id'], 'creator': pack['creator'], 'source': pack['url'],
                         'dur': round(len(c) / sr, 3), 'hit': round(hit, 3), 'rms_db': round(rms, 1), 'src_range': [t0, t1]})
        print(f'{pack["creator"]:20s} {s["name"]:22s} {s["cat"]:8s} {len(c)/sr:5.2f}s  hit@{hit:.3f}s  rms {rms:5.1f} dB')

# drop wavs no longer in the catalogue
for f in os.listdir(OUT):
    if f.endswith('.wav') and f[:-4] not in seen:
        os.remove(os.path.join(OUT, f))

json.dump({'source': 'vários packs do Instagram (ver packs.json / campo source de cada som)', 'sr': 48000,
           'note': 'Ripados de streams HE-AAC ~14-70 kb/s: agudos lo-fi. Direitos dos criadores; ver packs.json.',
           'sounds': manifest}, open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
CATS = [('impact', 'Impactos / hits'), ('whoosh', 'Whooshes / transições de movimento'), ('riser', 'Risers / builds'),
        ('glitch', 'Glitch / erro / digital'), ('ui', 'UI / interface'), ('texture', 'Texturas / brilhos'),
        ('foley', 'Foley (sons do mundo real)'), ('sting', 'Stings / assinaturas')]
md = ['# Catálogo de SFX', '', f'{len(manifest)} sons. Gerado por `split_all.py` a partir de `packs.json`: edite lá, não aqui.',
      '`hit` = segundos do início do arquivo até o transiente. Para cair no beat: `t = beat - sfx.hit(nome)`.', '']
for cat, title in CATS:
    rows = [m for m in manifest if m['cat'] == cat]
    if not rows:
        continue
    md += [f'## {title}', '', '| som | dur | hit | onde usar | pack |', '|---|---|---|---|---|']
    md += [f'| [`{m["name"]}`](sounds/{m["file"]}) | {m["dur"]:.2f}s | {m["hit"]:.2f}s | {m["uso"]} | {m["creator"]} |' for m in rows]
    md.append('')
md += ['## Packs de origem', '', '| pack | criador | nota |', '|---|---|---|']
md += [f'| [{p["title"]}]({p["url"]}) | {p["creator"]} | {p["note"]} |' for p in spec['packs']]
open(os.path.join(HERE, 'CATALOGO.md'), 'w', encoding='utf8').write('\n'.join(md) + '\n')
print(len(manifest), 'sounds')
