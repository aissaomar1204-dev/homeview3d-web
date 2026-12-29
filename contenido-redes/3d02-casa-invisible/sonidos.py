# Efectos de «La casa invisible». Todo cuelga de las palabras, igual que en escena.js.
def sonidos(tl, F, poner, S):
    ini = lambda n: F[n]["ini"]; fin = lambda n: F[n]["fin"]; pal = lambda n, i: F[n]["palabras"][i]["t"]
    clic = (pal(7, 4) + fin(7)) / 2
    poner(S.base(tl["duracion"], clic, 108, -2), 0, 1)
    # 1 · palomitas, mando y la cámara que se abre
    poner(S.tic(1300, .16), .35)
    for i, f in enumerate((520, 580, 650)): poner(S.pop(f, .10), .33 + i * .27)
    a = ini(2) - .47; poner(S.soplo(max(.4, a - .45), True, .10), .4)
    # 2 · aparece lo que tú ves (chispazo) y se apaga de golpe
    for n, k in enumerate((3, 5, 7)):
        t = pal(2, k); poner(S.tic(2100, .10), t); poner(S.tic(1700, .08), t + .10); poner(S.pop(300 + 60 * n, .15), t + .15)
    poner(S.soplo(.22, False, .12, 11), ini(3) - .06); poner(S.golpe(.26, 48, .22), ini(3) - .04)
    poner(S.soplo(.4, True, .05, 12), pal(3, 3) - .1)
    # 4 · contrato y bolígrafo
    poner(S.soplo(.38, True, .11, 13), pal(4, 2) - .36); poner(S.impacto(.36), pal(4, 2))
    poner(S.soplo(.28, True, .08, 14), pal(4, 4) - .16); poner(S.choque(.28), pal(4, 4) + .12); poner(S.tic(900, .14), pal(4, 4) + .13)
    # 5-6 · pasos a ciegas y el golpe contra lo que no se ve
    n = 4
    for i in range(n): poner(S.choque(.07, 20 + i), ini(5) + (ini(6) - ini(5)) * (i + .5) / n)
    poner(S.impacto(.42, 6), pal(6, 4) + .05); poner(S.choque(.20, 30), pal(6, 4) + .53)
    # 7 · carrerita, el clic y la luz
    a, b = ini(7), clic - .16
    for i in range(5): poner(S.choque(.06, 40 + i), a + (b - a) * (i + .5) / 5)
    poner(S.tic(700, .34), clic); poner(S.golpe(.34, 70, .16), clic); poner(S.ding(.06), clic + .05)
    # 8 · suelo, paredes, sofá
    poner(S.soplo(.8, False, .13, 15), pal(8, 1) - .06); poner(S.impacto(.30, 8), pal(8, 1))
    poner(S.impacto(.36, 9), pal(8, 3)); poner(S.soplo(.7, False, .11, 16), pal(8, 3))
    for i in range(6): poner(S.choque(.09, 50 + i), pal(8, 3) + .36 + i * .06)
    poner(S.choque(.34, 60), pal(8, 5)); poner(S.arpa(.05), pal(8, 5) + .08)
    # 9-10 · casa viva
    poner(S.soplo(.6, True, .06, 17), ini(9) - .06)
    poner(S.choque(.30, 61), pal(10, 5) + .05); poner(S.arpa(.04, (659.3, 784, 1046.5)), pal(10, 5) + .25)
    poner(S.pop(420, .10), ini(11)); poner(S.pop(520, .10), ini(12))
