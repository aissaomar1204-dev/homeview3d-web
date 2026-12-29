"""Efectos de «Boca abajo». Los instantes salen de la voz (timeline), igual que en escena.js."""


def sonidos(tl, F, poner, S):
    p = lambda n, i: F[n]["palabras"][i]["t"]
    giro = p(10, 3) + .44                                    # se enciende la luz
    poner(S.base(tl["duracion"], giro, 100, -2), 0, .8)
    # 1 · se inclina, gira y golpe
    poner(S.soplo(1.1, True, .06, 11), .1)
    poner(S.soplo(.85, True, .2, 7), p(1, 5) - .02)
    poner(S.impacto(.42), p(1, 6) + .06)
    # cascada de muebles
    t0 = p(1, 6) + .14
    poner(S.ding(.05), t0 + .02)
    for k, (d, v) in enumerate(((.05, .12), (.13, .16), (.2, .14), (.28, .2), (.36, .15), (.44, .2), (.55, .14))):
        poner(S.choque(v, 20 + k), t0 + d)
    poner(S.escombro(1.1, .10, 13), t0 + .1)
    poner(S.soplo(1.0, True, .13, 15), t0 + .3)
    # desde abajo: pasan rozando
    for k, d in enumerate((.35, .62, .85, 1.0)):
        poner(S.soplo(.38, False, .10 + .02 * k, 31 + k), F[2]["ini"] + d)
    corte = p(2, 5) - .1
    poner(S.golpe(.26, 70, .12), corte - .02)                # la alfombra tapa el objetivo
    # viento de la caída libre, continuo hasta la tumbona
    poner(S._borde(S.ruido(F[6]["ini"] - .12 - corte, 250, 1100, 41), .3, .25) * .035, corte)
    for n in (3, 4, 5):
        poner(S.soplo(.3, False, .13, 50 + n), F[n]["ini"] - .06)
    gol = p(3, 7)
    poner(S._borde(S.ruido(.62, 400, 1500, 61), .12, .3) * .06, gol)   # la grada
    poner(S.pop(), F[4]["ini"] - .04)
    # 6 · hacia arriba, y la bañera que faltaba
    poner(S.soplo(.42, True, .16, 71), F[6]["ini"] - .32)
    poner(S.tic(520, .14), p(7, 0) - .83)
    poner(S.soplo(.6, False, .09, 73), p(7, 0) - .75)
    # 7-8 · cotas y plano aplastado
    poner(S.tic(900, .16), p(7, 1) + .3)
    poner(S.tic(1200, .16), p(7, 1) + .5)
    te = p(8, 5) + .1
    poner(S.soplo(.3, True, .12, 81), te - .3)
    poner(S.impacto(.36, 8), te)
    # 9 · el tabique no contesta
    poner(S.choque(.13, 91), F[9]["ini"] + .4)
    poner(S.grillos(1.0, .02), p(9, 5) + .25)
    # 10 · todo vuelve
    poner(S.soplo(.8, True, .15, 95), F[10]["ini"] - .25)
    j0, je = F[10]["ini"] + .16, p(10, 3)
    for k in range(9):
        poner(S.choque(.13 + .02 * (k % 3), 100 + k), j0 + .1 * k)
    poner(S.impacto(.34, 4), je + .04)
    for k, d in enumerate((.14, .20, .28, .36, .42)):
        poner(S.choque(.18, 120 + k), je + d)
    poner(S.arpa(.055), giro)
