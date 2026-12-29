"""Efectos de 3d05 · El stand. Los instantes son los mismos que usa escena.js."""
import numpy as np


def cruje(S, dur=.5, vol=.10, seed=3):  # cable o viga que se queja
    t = np.arange(int(dur * S.SR)) / S.SR
    f = 92 + 26 * np.sin(2 * np.pi * 2.3 * t + seed) + 30 * t
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / S.SR)) * .35 + S.ruido(dur, 250, 1500, seed) * .5
    k = np.ones(40) / 40
    return S._borde(np.convolve(x, k, "same") * (.55 + .45 * np.sin(2 * np.pi * 11 * t)) * vol * 2, .04, .15)


def chasquido(S, vol=.2, seed=6):  # cable que se parte: latigazo corto
    x = S.ruido(.25, 700, 5200, seed) * np.exp(-np.arange(int(.25 * S.SR)) / S.SR / .025) * vol
    y = S.tic(620, vol * .8); x[:len(y)] += y
    return S._borde(x, .002, .05)


def succion(S, dur=1.0, vol=.14):  # aspiración que sube de tono y se corta
    n = int(dur * S.SR); t = np.arange(n) / S.SR; k = t / dur
    f = 140 + 620 * k ** 2.4
    x = np.sin(2 * np.pi * np.cumsum(f) / S.SR) * .45 + S.ruido(dur, 300, 3200, 12) * .6
    return S._borde(x * k ** 1.7 * vol, .05, .03)


def papel(S, vol=.05, seed=1):  # crujido de envoltorio
    r = np.random.default_rng(seed); x = np.zeros(int(.22 * S.SR))
    for _ in range(9):
        i = int(r.uniform(0, .17) * S.SR); y = S.ruido(.03, 2200, 8000, int(r.integers(1e6))) * np.exp(-np.arange(int(.03 * S.SR)) / S.SR / .006) * r.uniform(.3, 1)
        x[i:i + len(y)] += y[:len(x) - i]
    return S._borde(x * vol, .003, .03)


def sonidos(tl, F, poner, S):
    w = lambda n, i: F[n]["palabras"][i]["t"]
    t4 = F[2]["fin"] - .52; cae = t4 + .13; imp = cae + .70
    poner(S.base(tl["duracion"], F[7]["ini"], 112, -2), 0)
    # 1-3: la casa colgada, los cables, la caída
    poner(cruje(S, .9, .07, 2), .15); poner(S.pop(300, .14), w(1, 3)); poner(S.soplo(.5, True, .11), 2.3)
    for t, s in ((3.42, 6), (4.08, 8)):
        poner(chasquido(S, .2, s), t); poner(S.golpe(.2, 70, .12), t + .03); poner(cruje(S, .5, .10, s), t + .08)
    poner(S.pop(520, .18), t4); poner(chasquido(S, .22, 15), cae); poner(S.soplo(.68, True, .2, 11), cae)
    poner(S.impacto(.62, 3), imp); poner(S.golpe(.3, 42, .4), imp); poner(S.escombro(1.5, .2), imp + .04)
    poner(S.choque(.16), imp + .33); poner(S.choque(.13, 8), imp + .75); poner(cruje(S, .8, .06, 5), F[3]["ini"] + .1); poner(S.pop(260, .2), F[3]["ini"] + .24)
    # 4: maqueta, folleto y caramelos, un golpe por palabra
    poner(S.soplo(.3, True, .08), F[4]["ini"] - .06)
    poner(S.choque(.24, 5), w(4, 4) - .08); poner(S.choque(.13, 6), w(4, 6) - .08); poner(S.choque(.2, 7), w(4, 8) - .08); poner(papel(S, .08, 4), w(4, 8) - .06); poner(S.soplo(.3, True, .07), w(4, 8) + .3)
    # 5-6: cada persona, un caramelo; y el cuenco que vuela
    p0 = w(5, 2) - .02
    for k in range(6): poner(papel(S, .07, 20 + k), p0 + k * .3); poner(S.pop(480 + 40 * k, .07), p0 + k * .3)
    b = w(6, 1); poner(S.pop(300, .22), b); poner(S.soplo(.45, False, .13), b)
    for k in range(14): poner(papel(S, .06, 50 + k), b + .05 + k * .075)
    for k in range(9): poner(S.tic(900 + 130 * (k % 4), .05), b + .55 + k * .07)
    for k in range(6): poner(S.tic(1900 - 60 * k, .06), b + .12 + k * .165)       # el cuenco baila
    poner(papel(S, .1, 90), b + 1.02)
    # 7: barrido y móvil que aterriza
    t7 = F[7]["ini"] - .03; tp = w(7, 2) + .08
    poner(S.soplo(.32, True, .2), t7); poner(S.soplo(.3, False, .16), t7 + .3); poner(S.impacto(.42, 13), tp); poner(S.tic(1250, .12), tp + .28)
    # 8: la succión
    ts, te = w(8, 2) - .02, w(8, 5) + .12
    poner(cruje(S, .4, .07, 9), ts - .3); poner(succion(S, te - ts, .24), ts); poner(S.pop(240, .32), te - .02); poner(S.golpe(.24, 65, .16), te - .02); poner(S.arpa(.05), te + .08)
    # 9: sale a la mesa y la cámara entra
    tm = w(9, 5) + .06; ti = w(9, 7) + .42; td = w(9, 6) - .12
    poner(S.soplo(.6, True, .13, 17), tm - .62); poner(S.choque(.34, 21), tm); poner(S.soplo(ti - td, True, .22, 19), td); poner(S.soplo(.4, False, .1, 23), ti - .05)
    # 10: lunes
    t10 = F[10]["ini"]; poner(papel(S, .07, 70), t10); poner(S.choque(.12, 31), t10 + .1); poner(S.soplo(.5, True, .09), w(10, 3) - .12)
    # cierre
    poner(S.soplo(.25, False, .1), F[11]["ini"] - .1); poner(S.ding(.06), F[12]["fin"])
