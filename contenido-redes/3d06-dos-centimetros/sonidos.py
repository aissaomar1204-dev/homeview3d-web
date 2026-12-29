# Sonidos del 3d06: el mundo de papel suena grande y grave; dentro de la casa, abierto y suave.
def sonidos(tl, F, poner, S):
    p = lambda n, i: F[n]["palabras"][i]["t"]
    clava, regla, cae = p(1, 0) + .28, p(1, 3), max(p(2, 4), F[1]["fin"] + .5)
    real = p(7, 3); pisa = max(F[7]["fin"] + .04, real + .56)
    dedo = min(p(6, 2), F[6]["ini"] - .1 + .46)
    poner(S.base(tl["duracion"], pisa, 108, -2), 0, .8)
    # 1-2: el lápiz se clava, la regla cae y la moneda echa a rodar; el lápiz se desploma
    poner(S.impacto(.42, 3), clava, 1); poner(S.tic(900, .12), clava + .09, 1); poner(S.tic(760, .08), clava + .18, 1)
    poner(S.soplo(.3, True, .10), regla - .3, 1); poner(S.impacto(.34, 8), regla, 1); poner(S.ruido(.7, 300, 1400, 12) * .03, regla + .1, 1)
    poner(S.soplo(.55, True, .13), F[2]["ini"] - .1, 1); poner(S.impacto(.38, 14), cae, 1); poner(S.choque(.16), cae + .22, 1)
    # 3: el trazo rojo y la medida
    poner(S.soplo(.35, False, .08, 21), p(3, 3), 1); poner(S.soplo(.3, True, .07), p(3, 7) - .3, 1); poner(S.pop(440, .18), p(3, 7), 1)
    # 4-5: corte a ras de papel, pasos y dudas
    poner(S.soplo(.35, False, .10, 5), F[4]["ini"] - .1, 1)
    for i in range(5): poner(S.tic(300, .07), F[4]["ini"] + .3 + i * .4, 1)
    poner(S.pop(360, .14), p(5, 3), 1); [poner(S.choque(.10, 30 + i), p(5, 3) + .47 + i * .698, 1) for i in range(int(max(0, p(5, 4) - p(5, 3) - .47) / .698) + 1)]; poner(S.soplo(.4, True, .08, 9), p(5, 4), 1); poner(S.pop(300, .14), p(5, 6), 1)
    # 6: el dedo del comercial, enorme
    poner(S.soplo(.45, True, .12, 15), dedo - .45, 1); poner(S.impacto(.44, 17), dedo, 1); poner(S.choque(.26), p(6, 6), 1); poner(S.choque(.26, 6), p(6, 9), 1)
    # 7: se abre la tinta, cae y aterriza en el salón
    poner(S.soplo(.35, False, .11, 18), F[7]["ini"] - .1, 1); poner(S.soplo(max(.3, real - p(7, 2) + .15), True, .10, 19), p(7, 2) - .1, 1)
    poner(S.golpe(.26, 90, .10), real + .1, 1); poner(S.soplo(.45, False, .14, 20), real + .12, 1); poner(S.impacto(.5, 23), pisa, 1); poner(S.choque(.18, 24), pisa + .26, 1)
    # 8-10: la casa
    poner(S.arpa(.055), p(8, 4), 1); poner(S.soplo(.3, True, .05, 25), F[9]["ini"], 1); poner(S.choque(.18, 26), p(9, 5), 1); poner(S.pop(520, .14), p(10, 1), 1)
    poner(S.ding(.05), F[12]["fin"], 1)
