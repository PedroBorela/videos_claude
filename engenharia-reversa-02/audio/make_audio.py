# make_audio.py: the soundtrack in code. An ambient-electronic score at 112 BPM in A minor (detuned saw pads, sine sub,
# soft four-on-the-floor kick, noise hats, a plucked 16th arpeggio in the busy sections), SFX from videos_claude/sfx_lib
# placed so each transient lands on its picture event (events.json), Pedro's narration (voice/narracao.wav, if it
# exists) and the mix: music ducked ~9 dB under the voice. Writes audio/score.wav (music stem for the beat check) and
# audio/mix_raw.wav (audio.mjs then normalises to -14 LUFS).
#   python -I audio/make_audio.py
import json, os, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(ROOT), 'sfx_lib'))
import sfx

SR = 48000
E = json.load(open(os.path.join(ROOT, 'events.json'), encoding='utf8'))
TM = json.load(open(os.path.join(ROOT, 'timing.json'), encoding='utf8'))
X, EV, DUR = E['CUES'], E['EV'], E['DUR']
BPM = E['BPM']; BEAT = 60 / BPM; BAR = 4 * BEAT
N = int((DUR + 2.0) * SR)
rng = np.random.default_rng(112)

def T(n): return np.arange(n) / SR
def env(n, a=.005, d=.3):
    t = T(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def adsr(n, a, r):
    t = T(n); e = np.minimum(1, t / a); tail = int(r * SR)
    if tail < n: e[-tail:] *= np.linspace(1, 0, tail)
    return e
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low', output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f / (SR / 2), 'high', output='sos'), x)
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
def saw(f, n, ph=0): t = T(n); return 2 * ((f * t + ph) % 1) - 1
def sine(f, n): return np.sin(2 * np.pi * f * T(n))
def add(buf, s, t, g=1.0):
    i = int(round(t * SR))
    if i >= buf.shape[-1] or i + s.shape[-1] <= 0: return
    if i < 0: s = s[..., -i:]; i = 0
    j = min(buf.shape[-1], i + s.shape[-1]); buf[..., i:j] += g * s[..., :j - i]
IR = rng.standard_normal(int(3.2 * SR)) * np.exp(-T(int(3.2 * SR)) / .9); IR = lp(IR, 4500) / np.sqrt(np.sum(IR ** 2))
def verb(x, wet): return x + wet * fftconvolve(x, IR)[:len(x)]

# sections from the picture cues
def sect(t):
    if t < X['rev']: return 'hook'
    if t < X['code1']: return 'rev'
    if t < X['preco']: return 'code'
    if t < X['varA']: return 'mid'
    if t < X['log']: return 'vars'
    if t < X['shop']: return 'code'
    if t < X['cover']: return 'shop'
    if t < X['milh']: return 'cover'
    if t < X['voce2']: return 'build'
    if t < X['cta']: return 'hit'
    return 'end'
KICK = {'hook': .6, 'rev': .65, 'code': .45, 'mid': .6, 'vars': .75, 'shop': .7, 'cover': 0, 'build': .6, 'hit': .8, 'end': .4}
ARP = {'hook': 0, 'rev': .15, 'code': 0, 'mid': .2, 'vars': .35, 'shop': .2, 'cover': 0, 'build': .45, 'hit': .5, 'end': 0}
HAT = {'hook': .35, 'rev': .4, 'code': .25, 'mid': .4, 'vars': .5, 'shop': .5, 'cover': 0, 'build': .45, 'hit': .5, 'end': .15}

mus = np.zeros(N)
# chords: Am · Fmaj7 · Dm9 · Em7, two bars each
CH = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 57, 60, 64], [52, 55, 59, 62]]
BASS = [45, 41, 38, 40]
nb = int(DUR / BAR) + 2
pad = np.zeros(N)
for b in range(0, nb, 2):
    t0 = b * BAR; ci = (b // 2) % 4; n = int(2 * BAR * SR + .8 * SR)
    s = np.zeros(n)
    for m in CH[ci]:
        for det in (-.07, .07):
            s += saw(mtof(m) * (1 + det / 100 * 12), n, rng.random())
    s = lp(s, 1400) * adsr(n, .6, .9) * .08
    add(pad, s, t0)
    bn = int(2 * BAR * SR)
    add(mus, sine(mtof(BASS[ci]), bn) * adsr(bn, .05, .3) * .22, t0)
pad = verb(pad, .5)
mus += pad

kick_st = np.zeros(N)
def kick(t, g):
    n = int(.4 * SR); f = 110 * np.exp(-T(n) / .04) + 44
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .001, .18)
    add(mus, s, t, .75 * g); add(kick_st, s, t, 1)
def hat(t, g):
    n = int(.05 * SR); add(mus, hp(rng.standard_normal(n), 7500) * env(n, .0005, .014), t, .09 * g)
def pluck(t, m, g):
    n = int(.35 * SR); f = mtof(m)
    s = lp(saw(f, n) + .3 * saw(2 * f, n), 1500) * env(n, .002, .08)
    add(mus, s, t, .07 * g)

beat = 0
while beat * BEAT < DUR + 1:
    t = beat * BEAT; s = sect(t)
    if t >= X['cta'] + 3 * BAR: s = 'tail'
    kg = KICK.get(s, 0)
    if kg and not (s == 'hook' and t < BAR): kick(t, kg)
    for e8 in range(2):
        tt = t + e8 * BEAT / 2
        hg = HAT.get(sect(tt), 0)
        if hg: hat(tt, hg * (1 if e8 else .5))
    for s16 in range(4):
        tt = t + s16 * BEAT / 4; ag = ARP.get(sect(tt), 0)
        if ag:
            ci = (int(tt / BAR) // 2) % 4; notes = CH[ci] + [CH[ci][0] + 12]
            pluck(tt, notes[(beat * 4 + s16) * 3 % len(notes)] + 12, ag)
    beat += 1
# riser into the cut to the run (build) and a sub drop on it
n = int((X['voce2'] - X['tudo']) * SR)
if n > 0:
    r = hp(rng.standard_normal(n), 900) * np.linspace(0, 1, n) ** 2 * .12
    add(mus, verb(r, .3)[:n], X['tudo'])
# the cover (the game you knew): music thins to the pad, a gentle low-pass sweep
i0, i1 = int(X['cover'] * SR), int(X['milh'] * SR)
mus[i0:i1] = lp(mus[i0:i1], 900) * 1.2

# SFX on the picture events
fx = np.zeros((2, N))
for e in EV:
    try:
        s = sfx.load(e['s'])
    except KeyError:
        print('missing sfx', e['s']); continue
    add(fx, s, e['t'] - sfx.hit(e["s"]), .3 * e["g"])

# voice
VO = os.path.join(ROOT, 'voice', 'narracao.wav')
voice = np.zeros(N); has_voice = os.path.exists(VO) and TM.get('source') == 'voice'
if has_voice:
    w = wave.open(VO); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    hop = SR // 50; env_v = np.sqrt(np.convolve(v ** 2, np.ones(hop) / hop, 'same')) + 1e-4
    act = env_v > np.percentile(env_v, 60)
    v = v * (10 ** (-18 / 20) / np.sqrt(np.mean(v[act] ** 2)))          # speech at -18 dBFS RMS
    v = np.tanh(v * 1.4) / 1.4                                            # soft-limit the peaks
    add(voice, v, TM.get('voiceOffset', 0) - TM.get('voiceStart', 0))
# duck the music under every spoken line (estimated or real), so the guide mix already breathes like the final
duck = np.ones(N)
for l in TM['lines']:
    a, b = int((l['t'] - .08) * SR), int((l['t'] + l['d'] + .15) * SR)
    duck[max(0, a):b] = .16
duck = lp(duck, 6, 1)
mus_d = .28 * mus * (duck if has_voice else (.55 + .45 * duck))
fx = fx * (.55 + .45 * duck if has_voice else 1)

def write(path, x, ch=2):
    x = np.atleast_2d(x)
    if x.shape[0] == 1 and ch == 2: x = np.repeat(x, 2, 0)
    pk = np.max(np.abs(x)) or 1
    if pk > .98: x = x * (.98 / pk)
    w = wave.open(path, 'wb'); w.setnchannels(x.shape[0]); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x.T * 32767).astype(np.int16).tobytes()); w.close()
write(os.path.join(ROOT, 'audio', 'score.wav'), mus, ch=1)   # mono: beats.mjs reads one channel
bed = np.vstack([mus_d, mus_d]) + fx
mix = bed + np.vstack([voice, voice]) * 1.0
np.save(os.path.join(ROOT, 'audio', 'stems.npy'), np.vstack([voice, bed.mean(0)])[:, :int((DUR + .3) * SR)].astype(np.float32))   # for tools/levels.py
write(os.path.join(ROOT, 'audio', 'mix_raw.wav'), mix[:, :int((DUR + .3) * SR)])
print(f'score {DUR:.1f} s, {len(EV)} sfx, voice: {"yes" if has_voice else "no (guide mix)"}')
