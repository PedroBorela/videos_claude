# Synthesized camera sounds for the termo-travado effect (deterministic, seeded).
#   python -I gerar_sons.py <carga_s>  -> sons/foco_1..3.wav (lens autofocus motor + click)
#                                         sons/flash_carga.wav (pro flash recycling whine, rising for <carga_s>)
import sys, os, wave
import numpy as np

SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sons')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1023)

def salvar(nome, x, pico=0.9):
    x = x / (np.abs(x).max() + 1e-9) * pico
    with wave.open(os.path.join(OUT, nome), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())

def passa_alta(x, a=0.97):
    y = np.zeros_like(x); p = 0.0; q = 0.0
    for i, v in enumerate(x):
        p = a * (p + v - q); q = v; y[i] = p
    return y

def passa_baixa(x, a=0.35):
    y = np.zeros_like(x); p = 0.0
    for i, v in enumerate(x):
        p += a * (v - p); y[i] = p
    return y

# Autofocus: ~85 ms geared servo buzz gliding down, gear-tooth ripple, then a tiny mechanical tick.
def foco(var):
    d = 0.085 + 0.01 * var
    t = np.arange(int(SR * d)) / SR
    f = np.linspace(260 + 25 * var, 175, t.size)
    fase = 2 * np.pi * np.cumsum(f) / SR
    zumbido = np.sign(np.sin(fase)) * (0.55 + 0.45 * np.sin(2 * np.pi * (1050 + 90 * var) * t))
    zumbido += 0.35 * rng.standard_normal(t.size) * (0.5 + 0.5 * np.sin(2 * np.pi * 1600 * t))
    env = np.minimum(1, t / 0.006) * np.minimum(1, (d - t) / 0.012)
    m = passa_baixa(passa_alta(zumbido * env, 0.96), 0.45) * 0.55
    # end tick: 4 ms bright noise burst
    n = int(SR * 0.004)
    tick = passa_alta(rng.standard_normal(n), 0.9) * np.exp(-np.arange(n) / (SR * 0.0012))
    out = np.zeros(t.size + int(SR * 0.03))
    out[:t.size] += m
    out[t.size - n // 2: t.size - n // 2 + n] += tick * 1.4
    return out

# Flash recycling whine: the high tone that climbs while a speedlite charges (tension builder).
def carga(T):
    t = np.arange(int(SR * T)) / SR
    k = t / T
    f = 1900 + (7800 - 1900) * k ** 1.7
    fase = 2 * np.pi * np.cumsum(f) / SR
    tom = np.sin(fase) + 0.22 * np.sin(2 * fase) + 0.08 * np.sin(3 * fase)
    tom *= 1 + 0.12 * np.sin(2 * np.pi * 120 * t)          # inverter ripple
    tom += 0.04 * passa_alta(rng.standard_normal(t.size), 0.9)
    env = (0.12 + 0.88 * k ** 1.3) * np.minimum(1, t / 0.08) * np.minimum(1, (T - t) / 0.01)
    return tom * env

if __name__ == '__main__':
    T = float(sys.argv[1]) if len(sys.argv) > 1 else 3.22
    for v in range(3):
        salvar(f'foco_{v + 1}.wav', foco(v), 0.8)
    salvar('flash_carga.wav', carga(T), 0.6)
    print('sons ok', round(T, 2))
