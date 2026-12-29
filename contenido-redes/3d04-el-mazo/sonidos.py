"""Efectos de «El mazo». Todo cae en su palabra; la voz manda."""


def sonidos(tl, F, poner, S):
    p = lambda n, i: F[n]["palabras"][i]["t"]
    golpe, reb, toque, ahi = p(1, 2) + .08, p(5, 0), p(6, 3), p(7, 6)
    # el mazo baja y revienta el tabique (cámara lenta: escombro largo)
    poner(S.soplo(.40, True, .16), golpe - .40)
    poner(S.impacto(.55), golpe); poner(S.golpe(.35, 42, .45), golpe + .02)
    poner(S.escombro(1.5, .20), golpe + .12); poner(S.choque(.16, 6), golpe + .70)
    # desastre: casco, cono, saco y otra carga de escombro
    poner(S.choque(.20, 11), p(2, 2)); poner(S.choque(.16, 12), p(2, 4)); poner(S.choque(.24, 13), p(3, 0)); poner(S.soplo(.6, False, .08), p(3, 0) + .02)
    poner(S.impacto(.30, 14), p(3, 1) + .20); poner(S.escombro(.9, .17, 15), p(3, 1) + .15)
    # discusión: un pop por cada «¡Tú!»
    for k in range(4): poner(S.pop(300 if k % 2 else 380, .10), F[4]["ini"] + .15 + k * .425)
    # rebobinado
    poner(S.rebobina(1.24, .15), reb + .10); poner(S.escombro(1.0, .13, 16)[::-1].copy(), reb + .10); poner(S.golpe(.26, 70, .12), reb + 1.12)
    # maqueta: toque, arrastre y clic
    poner(S.soplo(.5, True, .08), reb + 1.45); poner(S.pop(520, .16), toque)
    poner(S.soplo(1.0, False, .06, 21), p(7, 0)); poner(S.tic(1700, .22), ahi); poner(S.golpe(.22, 90, .08), ahi); poner(S.ding(.06), ahi + .03)
    # lo ve, lo cambia, lo aprueba
    poner(S.pop(440, .12), p(8, 3)); poner(S.soplo(.34, True, .10, 22), p(8, 5) - .04); poner(S.choque(.32, 23), p(8, 8) + .06)
    # los ladrillos suben
    a, b = F[9]["ini"] - .1, p(9, 2) + .58
    for k in range(14): poner(S.tic(620 + 45 * k, .12), a + (b - a) * k / 13); poner(S.choque(.07, 30 + k), a + (b - a) * k / 13)
    # remate: tres posiciones con el dedo; un mazazo
    t10, hit = F[10]["ini"] - .06, p(11, 2)
    for d, f in ((.28, 420), (.78, 420), (1.25, 620)): poner(S.pop(f, .12), t10 + d)
    poner(S.soplo(.3, True, .12, 24), hit - .30); poner(S.impacto(.45, 25), hit); poner(S.escombro(1.0, .17, 26), hit + .05)
    poner(S.base(tl["duracion"], reb + 1.5, 112, -2), 0)
