# Tanda 3D (diciembre de 2026)

Seis reels de 23-30 s para **promotoras y constructoras** en los que la primera imagen es un imposible hecho con la villa en 3D.
Encargo de Aissa: ganchos más fuertes y vídeos mucho más llamativos, para atraer tráfico y conseguir clientes.

| Nº | Título | Gancho | Lo que se ve |
|---|---|---|---|
| 3d01 | Boca abajo | Voy a poner esta casa boca abajo | La casa gira 180° y se caen los muebles; arriba solo quedan paredes. Vuelve a su sitio |
| 3d02 | La casa invisible | Estás vendiendo una casa invisible | Gente sentada, tumbada y apoyada en el vacío; la casa se enciende alrededor |
| 3d03 | La terraza que no existe | Esta terraza no existe. Y ya sé a qué hora se va el sol | El sol real del 21 de junio recorre la terraza a cámara rápida |
| 3d04 | El mazo | Este tabique sobra | Un mazo gigante revienta un tabique; se rebobina; con un dedo se mueve y ya está |
| 3d05 | El stand | Esta casa mide catorce metros. Y tu stand… cuatro | La casa cae sobre un stand de feria y lo aplasta; acaba dentro de un móvil |
| 3d06 | Menos de dos centímetros | Tu comprador mide menos de dos centímetros | Una persona diminuta perdida en un plano enorme; de golpe, a tamaño real |

## Normas para quien haga uno
1. Lee `motor/README.md`, `motor/motor.js`, el `guion.json` del reel y «Motivos de guion ya usados» en `RECURSOS-USADOS.md`.
2. **El guion y la voz no se tocan.** Los tiempos salen de `M.ini/fin/palabra`, nunca de segundos escritos a mano: el gesto cae en su palabra.
3. **Primer fotograma (t=0) ya impactante**: nada de fundidos, de fondo vacío ni de esperar. En los primeros 1,5 s pasa algo.
4. **Cada 1-2 s cambia algo** (plano, acción, luz). Cámara siempre viva, con cortes secos y aceleraciones; nada de planos parados
   más de 1 s, salvo una pausa buscada antes de un golpe. Física creíble: aceleración, rebote, giros distintos por objeto, sacudida al impactar.
5. Vertical 9:16. Lo importante, entre y=230 y y=760 de 960 px. Subtítulos arriba (y 115-215); el rótulo, a 170 px del borde de abajo.
   Encuadres llenos: el sujeto ocupa la mayor parte del ancho. La cámara no atraviesa muros ni enseña el hueco sin techo por descuido.
6. Identidad: cielo #D3E1EE, tinta #0E1B2B, azul #1F5F9E, rojo #B3261E; Gloock para textos grandes, Hanken Grotesk para el resto. Pocos textos.
7. Rótulo «Villa de ejemplo» siempre que se vea la casa. Cifras inventadas, con «SIMULACIÓN». Sin testimonios ni promesas de venta.
8. Determinista: todo es función de `t` (se dibuja en desorden y en varios procesos). Ni `Math.random`, ni `Date`, ni estado entre fotogramas.
   Al principio de cada render, deja en su estado base todo lo que muevas u ocultes.
9. Rendimiento: ~1 s por fotograma como mucho. Pocas luces nuevas y sin sombras; para muchos trozos, `InstancedMesh`.
10. Sonidos suaves (la voz manda): un golpe en cada impacto, soplos en los movimientos, un `ding` como mucho y `S.base(tl["duracion"], giro, bpm, tono)`.
