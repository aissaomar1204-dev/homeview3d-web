"""Sonidos de la serie, hechos con numpy (nada descargado). Todos suaves: la voz manda y no hay golpes de volumen."""
import wave
import numpy as np
SR = 48000
def _t(d): return np.arange(int(d * SR)) / SR
def _borde(x, a=.01, b=.05):
    n = len(x); return x * np.minimum(1, np.minimum(np.arange(n) / (a * SR), (n - np.arange(n)) / (b * SR)))
def ruido(dur, lo, hi, seed=1):
    n = int(dur * SR); s = np.fft.rfft(np.random.default_rng(seed).normal(0, 1, n)); f = np.fft.rfftfreq(n, 1 / SR); s[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(s, n); return x / (np.abs(x).max() + 1e-9)
def tic(f=1500, vol=.2): t = _t(.05); return np.sin(2 * np.pi * f * t) * np.exp(-t / .008) * vol
def pop(f=420, vol=.22): t = _t(.12); return _borde(np.sin(2 * np.pi * (f + f * np.exp(-t / .02)) * t) * np.exp(-t / .03) * vol, .002)
def ding(vol=.06): t = _t(.45); return np.minimum(1, t / .004) * sum(a * np.sin(2 * np.pi * f * t) for f, a in ((659.3, 1), (784, .6), (1318.5, .15))) * np.exp(-t / .09) * vol
def golpe(vol=.4, f=60, cola=.25): t = _t(cola * 4); return _borde(np.sin(2 * np.pi * (f * t + 1.2 * (1 - np.exp(-t / .03)))) * np.exp(-t / cola) * vol, .004)
def impacto(vol=.4, seed=3): x = golpe(vol, 55, .3); r = ruido(.35, 120, 2600, seed) * np.exp(-_t(.35) / .06) * vol * .45; x[:len(r)] += _borde(r, .003); return x
def choque(vol=.25, seed=5):  # algo blando que cae al suelo
    x = golpe(vol, 80, .1); r = ruido(.15, 150, 900, seed) * np.exp(-_t(.15) / .04) * vol * .4; x[:len(r)] += _borde(r, .003); return x
def soplo(dur=.5, sube=True, vol=.12, seed=7): x = ruido(dur, 300, 2600, seed); k = np.linspace(0, 1, len(x)); return _borde(x * (k ** 1.6 if sube else (1 - k) ** 1.2) * vol, .03, .05)
def escombro(dur=1.4, vol=.2, seed=9):
    x = np.zeros(int(dur * SR)); r = np.random.default_rng(seed)
    for _ in range(int(38 * dur)):
        i = int(r.beta(1.2, 3) * (dur - .15) * SR); y = golpe(r.uniform(.2, 1), r.uniform(120, 420), r.uniform(.01, .03)); y = y[: len(x) - i]; x[i:i + len(y)] += y
    x += ruido(dur, 200, 3000, seed) * np.exp(-_t(dur) / .35) * .5; return _borde(x / np.abs(x).max() * vol, .005, .2)
def rebobina(dur=1.0, vol=.12): t = _t(dur); f = 300 + 1100 * (t / dur) ** 1.5; return _borde((np.sin(2 * np.pi * np.cumsum(f) / SR) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 22 * t))) * .4 + ruido(dur, 500, 3500, 4) * .5) * vol, .03, .06)
def arpa(vol=.07, notas=(523.3, 659.3, 784, 1046.5), paso=.07):  # brillo ascendente: la casa se enciende
    x = np.zeros(int((paso * len(notas) + .7) * SR))
    for k, f in enumerate(notas): t = _t(.7); y = np.sin(2 * np.pi * f * t) * np.exp(-t / .18) * np.minimum(1, t / .005); i = int(k * paso * SR); x[i:i + len(y)] += y * vol
    return x
def grillos(dur, vol=.015): t = _t(dur); return _borde(np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > .2) * (np.sin(2 * np.pi * 1.1 * t) > 0) * vol, .3, .3)
def base(dur, giro, bpm=112, tono=0, vol=.16):
    """Base continua: contenida hasta `giro`, más abierta después. tono = semitonos."""
    n = int(dur * SR); t = np.arange(n) / SR; x = np.zeros(n); q = 60 / bpm; k0 = 2 ** (tono / 12); rng = np.random.default_rng(7)
    ac = [(110, 130.8, 164.8), (87.3, 110, 130.8), (130.8, 164.8, 196), (98, 123.5, 146.8)]
    c = 4 * q
    for k in range(int(dur / c) + 1):
        a, b = int(k * c * SR), min(n, int((k + 1) * c * SR))
        if a >= n: break
        u = t[a:b] - t[a]; r = [f * k0 for f in ac[k % 4]]; br = .4 if k * c < giro else 1
        x[a:b] += _borde(sum(np.sin(2 * np.pi * f * u) for f in r) + br * .5 * np.sin(4 * np.pi * r[2] * u), .15, .15) * .05 + _borde(np.sin(np.pi * r[0] * u), .02, .05) * .09
    for b in range(int(dur / q)):
        i = int(b * q * SR); u = np.arange(min(int(.25 * SR), n - i)) / SR; x[i:i + len(u)] += np.sin(2 * np.pi * (50 + 70 * np.exp(-u / .03)) * u) * np.exp(-u / .12) * (.36 if b % 2 == 0 else .2)
        if b * q >= giro:
            for m in (.5, .75) if b % 2 else (.5,):
                j = int((b + m) * q * SR); h = min(int(.05 * SR), n - j)
                if h > 0: x[j:j + h] += rng.normal(0, 1, h) * np.exp(-np.arange(h) / (.012 * SR)) * .05
    return x * np.minimum(1, t / .2) * np.minimum(1, (dur - t) / 1.2) * vol * 2.2
def escribir(p, x):
    with wave.open(str(p), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -.98, .98) * 32767).astype(np.int16).tobytes())
