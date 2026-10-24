"""Mix: Pedro's voice + the score + print-shop foley + the request's sine glide → out/mix.wav
Run after music.py and `node core/render/events.mjs <project>`.  Foley is dry and close (paper, type, guillotine, blocks)."""
import os, sys, json
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

LIB = os.environ['LIB']
sys.path.insert(0, os.path.join(LIB, 'core', 'audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(31)
ev = json.load(open(os.path.join(HERE, 'events.json'), encoding='utf-8'))
DUR = ev['dur'] + .5; N = int(DUR * SR)

def clack(big=False):
    d = .12 if big else .07; tt = t_(d); p = .92 + rng.random() * .16
    x = hp(noise(d), 2500) * env_exp(d, .0012) * .9
    x += sum(a * np.sin(2 * np.pi * f * p * tt + rng.random() * 6) * env_exp(d, tau) for f, a, tau in [(3300, .45, .010), (5100, .25, .006), (1250, .35, .016)])
    x += np.sin(2 * np.pi * (140 if big else 420) * p * tt) * env_exp(d, .03 if big else .012) * (.9 if big else .35)
    return norm(x)
def rule():
    d = .05; return norm(bp(noise(d), 3000, 9000) * np.sin(np.pi * t_(d) / d) ** 2)
def knife(d=.3):
    n = noise(d); tt = t_(d); out = np.zeros_like(n); hop = 240
    for i in range(0, len(n), hop):
        f = 1500 + 4500 * (i / len(n)) ** 1.5
        s = bp(n[max(0, i - 1200):i + hop], f * .8, min(f * 1.25, 20000))[-hop:]; out[i:i + len(s)] = s
    out *= np.minimum(1, tt / (d * .7)) ** 1.5 * np.exp(-np.maximum(0, tt - d * .8) / .02)
    sn = t_(.08); snick = np.sin(2 * np.pi * 4200 * sn) * env_exp(.08, .012) + hp(noise(.08), 4000) * env_exp(.08, .003)
    out[-len(sn):] += snick * .8
    return norm(out)
def paper():
    d = .25; tt = t_(d)
    return norm(lp(noise(d), 900) * env_exp(d, .03) + np.sin(2 * np.pi * 110 * tt) * env_exp(d, .04) * .6 + hp(noise(d), 3000) * env_exp(d, .006) * .4)
def thunk():
    d = .14; tt = t_(d)
    return norm(np.sin(2 * np.pi * 92 * tt) * env_exp(d, .03) + bp(noise(d), 300, 1500) * env_exp(d, .006) * .6)
def slide(d=.25):
    tt = t_(d); return norm(bp(noise(d), 700, 5000) * np.sin(np.pi * tt / d) ** 1.5)
def block():
    d = .06; tt = t_(d)
    return norm(hp(noise(d), 1500) * env_exp(d, .002) + np.sin(2 * np.pi * 1700 * tt) * env_exp(d, .008) * .6 + np.sin(2 * np.pi * 520 * tt) * env_exp(d, .012) * .5)
def thump():
    d = .45; tt = t_(d)
    return norm(np.sin(2 * np.pi * 62 * tt * (1 - .25 * tt)) * env_exp(d, .09) + lp(noise(d), 250) * env_exp(d, .02) * .4)
def stamp():
    d = .3; tt = t_(d)
    return norm(np.sin(2 * np.pi * 75 * tt) * env_exp(d, .05) + bp(noise(d), 400, 2500) * env_exp(d, .01) * .8 + hp(noise(d), 5000) * env_exp(d, .002) * .3)
def land():
    d = .3; tt = t_(d)
    return norm(np.sin(2 * np.pi * 180 * tt) * env_exp(d, .05) + np.sin(2 * np.pi * 360 * tt) * env_exp(d, .03) * .4 + bp(noise(d), 600, 3000) * env_exp(d, .004) * .5)

def glide(e):
    """the request sings: a sine that follows its position (same piecewise path as the picture, pause included)"""
    d, ps, pf = e['d'], e.get('pause', 0), e.get('pf', .5); tt = t_(d)
    move = d - ps; ta = move * pf
    u = np.where(tt < ta, tt / move, np.where(tt < ta + ps, pf, pf + (tt - ta - ps) / move))
    f = e['f0'] * (e['f1'] / e['f0']) ** np.clip(u, 0, 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + .25 * np.sin(2 * ph)
    env = np.minimum(1, tt / .015) * np.minimum(1, (d - tt) / .03)
    return x * env * .9

def blip(f=900):
    d = .07; tt = t_(d); return norm(np.sin(2 * np.pi * f * tt * (1 + .4 * tt / d)) * env_exp(d, .02))
def pop():
    d = .09; tt = t_(d); return norm(np.sin(2 * np.pi * (520 + 900 * np.exp(-tt / .01)) * tt) * env_exp(d, .025) + hp(noise(d), 3000) * env_exp(d, .002) * .3)
def fall(d=.45):
    tt = t_(d); f = 1800 * np.exp(-tt / (d * .5)) + 200
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, tt / .05) * .5 + bp(noise(d), 800, 4000) * (tt / d) ** 2)
def drop():
    d = .5; tt = t_(d)
    return norm(np.sin(2 * np.pi * 55 * tt * (1 - .3 * tt)) * env_exp(d, .12) + lp(noise(d), 300) * env_exp(d, .03) * .6 + bp(noise(d), 1500, 5000) * env_exp(d, .004) * .5)
def down():
    d = .5; tt = t_(d); f = 600 * np.exp(-tt / .25) + 90; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .2))
def key():
    d = .03; tt = t_(d); return norm(hp(noise(d), 2500) * env_exp(d, .003) + np.sin(2 * np.pi * 2600 * tt) * env_exp(d, .004) * .4)
def tick():
    d = .03; tt = t_(d); return norm(np.sin(2 * np.pi * 3600 * tt) * env_exp(d, .004) + hp(noise(d), 5000) * env_exp(d, .001) * .5)
def slidedoor():
    d = .38; tt = t_(d); return norm(bp(noise(d), 300, 2500) * np.sin(np.pi * tt / d) ** 1.2 * .8 + np.sin(2 * np.pi * 70 * tt) * np.sin(np.pi * tt / d) * .3)
def plink():
    d = .6; tt = t_(d)
    return norm(sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(2093, 1, .25), (3520, .5, .12), (5274, .3, .06), (7040, .2, .03)]) + hp(noise(d), 4000) * env_exp(d, .002) * .4)
def zoom(d=.5):
    tt = t_(d); f = 200 + 1600 * (tt / d) ** 2
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) * .4 + bp(noise(d), 1500, 7000) * (tt / d) ** 2 * .8)
def cut():
    d = .12; tt = t_(d); x = hp(noise(d), 3500) * env_exp(d, .01); i0 = int(.05 * SR); x[i0:i0 + 480] += np.sin(2 * np.pi * 5200 * tt[:480]) * .8; return norm(x)
def pen(d=1.6):
    tt = t_(d); return norm(bp(noise(d), 2500, 8000) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt)) * np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1) * .5)

FOLEY = {
    'clackBig': (lambda e: clack(True), .22), 'knife': (lambda e: knife(), .2), 'paper': (lambda e: paper(), .22),
    'thunk': (lambda e: thunk(), .3), 'slide': (lambda e: slide(e.get('d', .25)), .12), 'thump': (lambda e: thump(), .35),
    'stamp': (lambda e: stamp(), .3), 'land': (lambda e: land(), .22), 'snap': (lambda e: block(), .14),
    'whoosh': (lambda e: sfx.whoosh(e.get('d', .5)), .12), 'glide': (glide, .05),
    'blip': (lambda e: blip(e.get('f', 900)), .08), 'pop': (lambda e: pop(), .12), 'fall': (lambda e: fall(e.get('d', .45)), .12),
    'drop': (lambda e: drop(), .35), 'down': (lambda e: down(), .14), 'key': (lambda e: key(), .1), 'tick': (lambda e: tick(), .08),
    'slidedoor': (lambda e: slidedoor(), .25), 'plink': (lambda e: plink(), .2), 'zoom': (lambda e: zoom(e.get('d', .5)), .16),
    'cut': (lambda e: cut(), .2), 'pen': (lambda e: pen(e.get('d', 1.6)), .06),
}
# ambience beds per station (low; very little high band under speech)
def bed(kind, d):
    n = noise(d); tt = t_(d)
    if kind == 'city': x = lp(n, 500) * .6 + bp(n, 900, 2000) * .08 * (1 + .5 * np.sin(2 * np.pi * .7 * tt))
    elif kind == 'machine': x = lp(n, 220) * .5 + np.sin(2 * np.pi * 120 * tt) * .08 + np.sin(2 * np.pi * 240 * tt) * .03
    elif kind == 'cafe': x = bp(n, 300, 1400) * (.5 + .5 * np.abs(np.sin(2 * np.pi * 1.3 * tt) * np.sin(2 * np.pi * .37 * tt + 1)))
    else: x = hp(n, 1500) * .4 + bp(n, 400, 1200) * .3
    return x * np.minimum(1, tt / .25) * np.minimum(1, (d - tt) / .3)
fol = np.zeros((N, 2))
for e in ev['ev']:
    if e['type'] == 'bed':
        x = bed(e['kind'], e['t1'] - e['t']); add(fol, x / (np.abs(x).max() + 1e-9) * .05 * e.get('g', 1), e['t'], 1.0); continue
    if e['type'] not in FOLEY: continue
    fn, gain = FOLEY[e['type']]; x = fn(e).astype(np.float64)
    at = e['t'] - (len(x) / SR - .03 if e['type'] == 'knife' else 0)     # the knife's snick lands on the cut
    add(fol, x, at, gain * e.get('g', 1), pan=0 if e['type'] == 'glide' else float(rng.uniform(-.25, .25)))

# ---------------- voice (Pedro's own recording, same timeline as the film) ----------------
y, sr = sf.read(os.path.join(HERE, 'audio', 'voz.wav'))
if y.ndim > 1: y = y.mean(1)
if sr != SR: y = resample_poly(y, SR, sr)
y = hp(y, 85); y = sfx.compress(y / (np.abs(y).max() + 1e-9), thr=.25, ratio=3.5, att=.003, rel=.12)
y = norm(y, .9)
vo = np.zeros((N, 2)); add(vo, y, 0.0, .78)
env = uniform_filter1d(np.abs(y), int(.03 * SR)); vad = (env > .04).astype(float)
vad = maximum_filter1d(vad, int(.25 * SR)); vad = uniform_filter1d(vad, int(.2 * SR))
vad = np.pad(vad, (0, max(0, N - len(vad))))[:N]
duck = 1 - .8 * vad                                                       # ≈ −14 dB under the voice

mus, msr = sf.read(os.path.join(HERE, 'out', 'music.wav'))
assert msr == SR
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = mus * duck[:, None] * .32

mix = mus + vo + fol * 1.6
for c in range(2): mix[:, c] = sfx.limit(mix[:, c], .95)
assert np.isfinite(mix).all()
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print('peak %.2f dBFS' % (20 * np.log10(np.abs(mix).max())))
for a, b in [(0, 4), (4, 8), (8, 13), (13, 20.5), (20.5, 21.5), (21.5, 23), (23, 28), (28, 31.75), (31.75, 34.5), (34.5, 39.5)]:
    s, e = int(a * SR), int(b * SR)
    print(f'{a:>5}-{b:<5} voice {db(vo[s:e]):6.1f}  music {db(mus[s:e]):6.1f}  foley {db(fol[s:e]):6.1f}')
