import numpy as np


def sonidos(tl, F, poner, S):
    p = lambda n, i: F[n]["palabras"][i]["t"]
    ini, fin = (lambda n: F[n]["ini"]), (lambda n: F[n]["fin"])
    no, ex, esto, creo, lad, c10 = p(1, 2), p(1, 3), p(6, 4), p(8, 2), p(10, 5) + .10, ini(10) - .1
    poner(S.base(tl["duracion"], esto, 104, 0), 0)
    # 1-2: atardecer con grillos, la terraza salta en trozos, ella cae al suelo y el sol cruza el cielo
    poner(S.grillos(no + .1, .02), 0)
    poner(S.impacto(.36, 3), ex); poner(S.escombro(1.0, .15, 9), ex + .02); poner(S.choque(.3, 5), ex + .52)
    poner(S.soplo(p(2, 8) + .16 - p(2, 1), True, .13, 7), p(2, 1)); poner(S.golpe(.2, 52, .2), p(2, 8) + .14)
    # 3: fecha e instrumento; la casa se monta
    poner(S.golpe(.24, 70, .12), ini(3)); poner(S.pop(380, .12), p(3, 1)); poner(S.pop(480, .10), p(3, 5))
    for k in range(9): poner(S.tic(900 + 70 * k, .05), ini(3) + .2 + .16 * k)
    # 4-5: engranaje del timelapse, más seguido cuanto más corre la hora
    poner(S.soplo(.25, False, .08, 8), ini(4) - .12); poner(S.soplo(.22, False, .07, 6), p(4, 6) - .35)
    def carrera(a, b, n, f):
        for k in range(n):
            u = k / (n - 1); poner(S.tic(f + 500 * u, .055), a + (b - a) * (u + .06 * np.sin(2 * np.pi * u)))
        poner(S.soplo(b - a, True, .09, 12), a)
    carrera(p(4, 6) + .12, p(5, 5) + .1, 20, 1000); poner(S.pop(520, .13), p(5, 6))
    # 6: cae la tarde y golpe de luz, con aire
    carrera(ini(6) - .15, p(6, 3) + .2, 12, 1300)
    poner(S.golpe(.32, 50, .4), esto); poner(S.arpa(.055), esto + .05); poner(S.ding(.06), esto + .48); poner(S.grillos(ini(7) - esto - .1, .02), esto + .1)
    # 7-8: la pregunta, los hombros y la nube
    poner(S.pop(440, .14), ini(7) + .15); poner(S.soplo(.3, False, .08, 15), creo - .1); poner(S.golpe(.2, 62, .3), creo + .35)
    poner(S.ruido(ini(9) - creo - .45, 2500, 8000, 31) * .022, creo + .4)
    # 9-10: el dedo arrastra el sol; un ladrillo
    poner(S.pop(300, .16), ini(9) - .05); carrera(ini(9) + .12, p(9, 2) + .2, 10, 1000); poner(S.soplo(.7, True, .13, 17), c10 + .1)
    poner(S.impacto(.42, 23), lad); poner(S.choque(.18, 25), lad + .21); poner(S.choque(.09, 26), lad + .40)
