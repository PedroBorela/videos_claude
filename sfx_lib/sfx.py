"""Load sfx_lib sounds into a numpy mixer (same shape the make_audio.py scripts use: (2, n) float, 48 kHz).

    import sys; sys.path.insert(0, r'C:/projetos_dev/videos_claude/sfx_lib')
    import sfx
    sig = sfx.load('basscrack')            # (2, n) float64 at 48 kHz
    t = beat_time - sfx.hit('basscrack')   # place so the transient lands on the beat
    sfx.names()                            # list everything available
    sfx.names('riser')                     # only one category: ui whoosh impact riser glitch texture foley sting
    sfx.info('gears')['uso']               # where to use it (pt-BR), plus pack/creator/source
"""
import json, os, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SOUNDS = os.path.join(HERE, 'sounds')
_meta = {s['name']: s for s in json.load(open(os.path.join(SOUNDS, 'manifest.json'), encoding='utf8'))['sounds']}
_cache = {}


def names(cat=None):
    return [n for n, s in _meta.items() if cat is None or s.get('cat') == cat]


def info(name):
    return dict(_meta[name])


def hit(name):
    """Seconds from the start of the file to its main transient."""
    return _meta[name]['hit']


def load(name, sr=48000):
    if (name, sr) not in _cache:
        w = wave.open(os.path.join(SOUNDS, _meta[name]['file']))
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).T / 32768.0
        if x.shape[0] == 1:
            x = np.repeat(x, 2, 0)
        if w.getframerate() != sr:
            from scipy.signal import resample_poly
            g = np.gcd(sr, w.getframerate())
            x = resample_poly(x, sr // g, w.getframerate() // g, axis=1)
        _cache[(name, sr)] = x
    return _cache[(name, sr)].copy()
