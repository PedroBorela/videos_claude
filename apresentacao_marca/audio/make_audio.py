"""Trilha + SFX + VO do reel de apresentação (48 kHz, 46 s) -> audio/mix_raw.wav (+ stems e hits.json).

Trilha: eletrônica minimal a 120 BPM sintetizada em numpy (pulso em fase, sub, kick, hats, arpejo, pad),
uma camada a mais por cena, silêncio de 1 batida antes do drop do mosaico. SFX: os 7 da sfx_lib nos cortes
(transiente na batida) + sintetizados (ticks de lock, pings de confirmação, glifos, sweeps).
A loudness final (-14 LUFS) é feita por render.mjs --audio (loudnorm em duas passagens).
"""
import json, os, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'sfx_lib'))
import sfx  # noqa: E402

SR, DUR, BEAT = 48000, 46.0, 0.5
N = int(SR * DUR)
CUES = json.load(open(os.path.join(HERE, 'cues.json'), encoding='utf8'))
SC = {s['id']: s for s in CUES['SCENES']}
WORDS = CUES['words']
rng = np.random.default_rng(1080)


def word(prefix, after=0.0):
    return next(w['s'] for w in WORDS if w['s'] >= after and w['w'].lower().startswith(prefix))


def stereo():
    return np.zeros((2, N))


def put(bus, sig, t, gain=1.0, pan=0.0):
    """Soma sig (mono (n,) ou estéreo (2,n)) em bus a partir de t segundos."""
    i = int(round(t * SR))
    if sig.ndim == 1:
        sig = np.stack([sig * np.sqrt(0.5 - pan / 2) * 1.414, sig * np.sqrt(0.5 + pan / 2) * 1.414])
    if i < 0:
        sig, i = sig[:, -i:], 0
    n = min(sig.shape[1], N - i)
    if n > 0:
        bus[:, i:i + n] += sig[:, :n] * gain


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def tone(f, dur, a=0.005, d=0.2, harm=(1,)):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * h * t) / h for h in harm)
    return s * env(n, a, d)


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def band(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def hp(x, f):
    return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), x)


def lp(x, f):
    return sosfilt(butter(2, f, 'lowpass', fs=SR, output='sos'), x)


def gate(*ranges):
    """Envelope 0/1 com rampas de 20 ms: ativo dentro dos intervalos [a, b)."""
    g = np.zeros(N)
    for a, b in ranges:
        g[int(a * SR):int(b * SR)] = 1
    k = np.ones(int(0.02 * SR)) / int(0.02 * SR)
    return np.convolve(g, k, 'same')


# ---------------- instrumentos ----------------
def kick(amp=1.0):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 45 + 75 * np.exp(-t / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.exp(-t / 0.22) + 0.3 * noise(0.45)[:n] * np.exp(-t / 0.004)) * amp


def hat():
    return hp(noise(0.06), 7000) * env(int(0.06 * SR), 0.001, 0.018)


def pluck(f, d=0.16):
    return lp(tone(f, 0.5, 0.002, d, harm=(1, 2, 3, 4, 5)), 3200)


def pad_chord(fs, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for f in fs:
        for det in (-0.12, 0.0, 0.11):
            s += sum(np.sin(2 * np.pi * f * (1 + det / 100) * h * t + rng.uniform(0, 6)) / h ** 1.6 for h in (1, 2, 3))
    a = np.minimum(1, t / 0.8) * np.minimum(1, (dur - t) / 0.6)
    return lp(s * a, 1800) / (len(fs) * 3)


def riser(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = noise(dur)
    out = np.zeros(n)
    seg = int(0.05 * SR)
    for i in range(0, n, seg):  # passa-banda que sobe de 400 Hz a 6 kHz
        f = 400 * (15 ** (i / n))
        out[i:i + seg] = band(x[i:i + seg + 400], f * 0.7, min(f * 1.4, 20000))[:len(out[i:i + seg])]
    return out * (t / dur) ** 2


def lock_tick():
    x = tone(2400, 0.05, 0.001, 0.012) * 0.6
    c = hp(noise(0.01), 3000) * 0.4 * env(int(0.01 * SR), 0.0005, 0.002)
    x[:len(c)] += c
    return x


def ping(f=880):
    return tone(f, 0.9, 0.003, 0.28, harm=(1, 2)) * 0.8


def glyph_grains(dur):
    n = int(dur * SR)
    out = np.zeros(n)
    g = int(0.008 * SR)
    for i in range(0, n - g, int(0.028 * SR)):
        out[i:i + g] += hp(noise(0.008), 4000) * np.hanning(g) * rng.uniform(0.3, 1)
    return out


# ---------------- trilha ----------------
music = stereo()
S = SC
t_end = DUR
beats = np.arange(0, DUR, BEAT)
DROP = S['mosaic']['t0'] + 0.5
silence = (S['mosaic']['t0'], DROP)

kick_on = gate((S['name']['t0'], S['bridge']['t0']), (S['flori']['t0'], silence[0]), (DROP, S['close']['t0']))
hats_on = gate((S['cura']['t0'], S['bridge']['t0']), (S['flori']['t0'], silence[0]), (DROP, S['close']['t0']))
arp_on = gate((S['andre']['t0'], S['bridge']['t0']), (S['flori']['t0'] + 3.0, silence[0]), (DROP, S['close']['t0'] + 1.0))
pulse_on = gate((0.5, silence[0]), (DROP, DUR - 2.0))
sub_on = gate((S['name']['t0'], silence[0]), (DROP, DUR - 1.0))

kick_bus, sub_bus, hat_bus, arp_bus, pulse_bus = (stereo() for _ in range(5))
for b in beats:
    put(kick_bus, kick(1.0 if b < DROP or b > DROP + 0.1 else 1.5), b, 0.55)
    put(sub_bus, tone(55, 0.5, 0.004, 0.35), b, 0.35)
    put(hat_bus, hat(), b + BEAT / 2, 0.12, pan=0.25)
# pulso em fase (Reich): duas vozes de semicolcheias, a 2ª com período 15/16
for i, t in enumerate(np.arange(0, DUR, BEAT / 4)):
    put(pulse_bus, tone(880, 0.06, 0.001, 0.025), t, 0.05 + 0.03 * (i % 4 == 0), pan=-0.3)
for t in np.arange(0, DUR, BEAT / 4 * 15 / 16):
    put(pulse_bus, tone(1318.5, 0.05, 0.001, 0.02), t, 0.035, pan=0.3)
# arpejo pentatônico em lá menor, padrão semeado por compasso
PENTA = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
pat = rng.integers(0, len(PENTA), 16)
for i, t in enumerate(np.arange(0, DUR, BEAT / 2)):
    oct_ = 2 if t >= S['gsap']['t0'] else 1
    put(arp_bus, pluck(PENTA[pat[i % 16]] * oct_ / 2), t, 0.16, pan=0.4 * np.sin(i * 0.7))
# pad: Am F C G, um acorde por compasso (2 s)
CH = [[110, 130.81, 164.81], [87.31, 110, 130.81], [130.81, 164.81, 196.0], [98.0, 123.47, 146.83]]
pad_bus = stereo()
for i, t in enumerate(np.arange(0, DUR, 2.0)):
    put(pad_bus, pad_chord(CH[i % 4], 2.3), t, 0.55)
pad_on = gate((0, silence[0]), (DROP, DUR)) * np.clip(np.arange(N) / (1.2 * SR), 0, 1) * np.clip((DUR * SR - np.arange(N)) / (2.5 * SR), 0, 1)

music += kick_bus * kick_on + sub_bus * sub_on + hat_bus * hats_on + arp_bus * arp_on + pulse_bus * pulse_on + pad_bus * pad_on
# risers antes dos cortes grandes e o drop
for t in (S['name']['t0'], S['cura']['t0'], S['flori']['t0'], DROP):
    put(music, riser(1.0), t - 1.0, 0.10)
put(music, lp(noise(0.8), 2000) * env(int(0.8 * SR), 0.002, 0.25), DROP, 0.3)
music[:, int(silence[0] * SR):int(silence[1] * SR)] = 0  # silêncio digital de 1 batida

# ---------------- VO ----------------
w = wave.open(os.path.join(HERE, 'narracao.wav'))
vo = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
assert w.getframerate() == SR
vo = hp(vo, 85)
vo = vo / (np.sqrt(np.mean(vo[np.abs(vo) > 0.01] ** 2)) + 1e-9) * 0.12
vo_full = np.zeros(N)
vo_full[:min(N, len(vo))] = vo[:N]
# envelope da VO → ducking (-12 dB na fala), attack 30 ms / release 250 ms
win = int(0.05 * SR)
rms = np.sqrt(np.convolve(vo_full ** 2, np.ones(win) / win, 'same'))
act = np.clip((rms - 0.004) / 0.02, 0, 1)
sm = np.zeros(N)
a_att, a_rel = np.exp(-1 / (0.03 * SR)), np.exp(-1 / (0.25 * SR))
acc = 0.0
for i in range(0, N, 48):  # suavização em blocos de 1 ms (rápido o bastante)
    x = act[i]
    acc = x + (acc - x) * (a_att ** 48 if x > acc else a_rel ** 48)
    sm[i:i + 48] = acc
music *= 0.26  # trilha ~10 dB abaixo da VO na mixagem
duck = 10 ** (-12 * sm / 20)
music_dry = music.copy()
music *= duck

# ---------------- SFX ----------------
fx = stereo()
hits = []


def place(name, beat_t, gain, filt=None):
    x = sfx.load(name)
    if filt:
        x = np.stack([filt(c) for c in x])
    x = x / (np.max(np.abs(x)) + 1e-9)
    put(fx, x, beat_t - sfx.hit(name), gain)
    hits.append({'name': name, 't': round(beat_t, 4), 'grid': True})


place('cinestrike', S['name']['t0'], 0.55)
place('cyber_shift', S['andre']['t0'], 0.45)
place('ripple_textures', S['bridge']['t0'], 0.5)
place('basscrack', 23.0, 0.5)
place('alienated_warps', S['gsap']['t0'], 0.45)
place('distortion_glitch', S['mosaic']['t0'], 0.35, filt=lambda c: hp(c, 300))
place('ripple_textures_2', S['close']['t0'], 0.5)


def synth(name, sig, t, gain, grid=True, pan=0.0):
    put(fx, sig, t, gain, pan)
    hits.append({'name': name, 't': round(t, 4), 'grid': grid})


# sweeps sintetizados nas entradas de painel
for t in (S['cura']['t0'], S['flori']['t0'], 28.0, DROP):
    synth('sweep', riser(0.4)[::-1] * 0.8, t, 0.18)
# ticks de lock (grid) e pings de confirmação (na palavra)
for t in (0.5, 8.5, 10.0, 12.0, 15.5, 16.5, 17.5, 31.0):
    synth('lock', lock_tick(), t, 0.22, pan=0.2)
agenda = word('agenda', 12)
libras = word('acessib')
anima = word('anima', 31)
for t in (agenda, libras, word('entrega', 26), anima):
    synth('confirm', ping(1318.5), t, 0.12, grid=False, pan=0.15)
for t in (word('loja'), word('pedidos'), word('produ'), word('entrega', 26)):
    synth('cell', lock_tick(), t - 0.1, 0.16, grid=False, pan=-0.2)
# ping do ponto verde do fecho, a cada batida, bem baixo
for t in np.arange(40.0, DUR - 0.5, BEAT):
    synth('dot', ping(880), t, 0.035 if t > 40.0 else 0.09)
# glifos montando: grãos durante cada build de texto
for l in CUES['LINES']:
    put(fx, glyph_grains(l['build']), l['t0'], 0.02 if l['kind'] in ('readout', 'item', 'sub', 'agenda') else 0.03)
# SFX ficam ~8 dB abaixo quando a VO fala
fx *= 10 ** (-8 * sm / 20)

# ---------------- mix ----------------
mix = music + fx + np.stack([vo_full, vo_full])
scale = 0.5 / (np.max(np.abs(mix)) + 1e-9)


def write(path, x):
    x = np.clip(x, -1, 1)
    y = (x.T * 32767).astype(np.int16)
    with wave.open(path, 'wb') as f:
        f.setnchannels(y.shape[1] if y.ndim > 1 else 1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(y.tobytes())


# todos os stems na mesma escala do mix (os testes comparam níveis entre eles)
write(os.path.join(HERE, 'mix_raw.wav'), mix * scale)
write(os.path.join(HERE, 'stem_music.wav'), music * scale)
write(os.path.join(HERE, 'stem_music_dry.wav'), music_dry * scale)
write(os.path.join(HERE, 'stem_bed.wav'), (music + fx) * scale)
write(os.path.join(HERE, 'stem_vo.wav'), vo_full * scale)
json.dump(sorted(hits, key=lambda h: h['t']), open(os.path.join(HERE, 'hits.json'), 'w'), indent=1)
json.dump({'bpm': 120, 'beats': [round(b, 3) for b in beats]}, open(os.path.join(HERE, '..', 'beats.json'), 'w'))
print(f'mix_raw.wav {DUR}s, {len(hits)} hits, drop {DROP}')
