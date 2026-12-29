# Motor 3D de los reels

La villa de ejemplo (`public/models/villa.glb`) en three.js, dibujada fotograma a fotograma. Funciona sin tarjeta
gráfica (en la nube, entre 0,5 y 1,5 s por fotograma). No hay que instalar nada aparte de `requirements.txt`.

```bash
cd contenido-redes
python motor/reel.py 3d01-boca-abajo tiempos             # instante de cada frase
python motor/reel.py 3d01-boca-abajo muestras 0 1.5 3    # fotogramas sueltos + salida/muestras/_hoja.jpg
python motor/reel.py 3d01-boca-abajo video               # 1080 + ligero en salida/ (los renders hacen cola solos)
```

## Archivos de cada reel
- `guion.json`: frases, con `hueco` = segundos de silencio tras cada una (ahí caben los golpes visuales).
- `voz/elevenlabs-tony-v3.mp3` y `voz/palabras.json` (inicio de cada palabra, lo da ElevenLabs en `words`, sin las
  etiquetas entre corchetes). Si faltan, los tiempos son estimados y el vídeo sale como `-SIN-VOZ.mp4`.
- `escena.js`: `export async function preparar(M)` y `export function render(t, M)`.
- `sonidos.py`: `def sonidos(tl, F, poner, S)`; `poner(S.golpe(), instante, volumen)`. Funciones en `sonido.py`.

## Qué trae M (motor.js)
- `M.T` (three), `M.V(x,y,z)`, `M.scene`, `M.cam`, `M.r`, `M.sol`, `M.hemi`, `M.capa` (div para textos).
- Tiempos: `M.ini(n)`, `M.fin(n)` de la frase n; `M.palabra(n, i)` de su palabra i (desde 0); `M.tl.duracion`.
- `M.camara(t, [[t,[pos],[mira],fov],…])`, `M.sacudir(t, t0, fuerza, dur)` (después de camara).
- `M.villa`: `raiz`, `estructura`, `muebles` (grupos), `lista` (95 objetos sueltos, de mayor a menor; `o.userData.casa`
  es su sitio y `.tam` su tamaño; el origen de cada objeto es su centro), `cerca(x, z, radio)` (el más grande de esa
  zona), `corte('entera'|'maqueta')`, `colocar()` (todo a su sitio), `porTipo` (suelo, bajo, alto, corte, base),
  `mats` por nombre, `lineasEstructura(color)`.
- `M.persona({color, piel, pantalon, alto})` → grupo; `.pose('pie'|'anda'|'sentada'|'tumbada', metros)`; mira a +z.
  `userData` da cabeza, brazos (bi, bd) y piernas (pi, pd), cada uno con `.a` y `.b` para girarlos.
- `M.posSol(hora, dia)` (sol real de Mijas, hora oficial de verano) y `M.ponerSol(dir)`.
- `M.dom(html, css)`, `M.chip(texto, 'ok'|'mal'|'')`, `M.anclar(el, punto3D)`, `M.rotulo('Villa de ejemplo')`.
- `M.sinSub.add(n)`: la frase n no lleva subtítulo. Los subtítulos y el cierre los pone el motor.
- Importables de `../motor/motor.js`: `clamp, lerp, tramo, suave, sale, entra, rebote, azar(semilla)`.

## La casa (metros)
Suelo en y=0, muros hasta 2,60 (cortados a 1,15 en 'maqueta'). x de 0 (oeste) a 9,1 (este); z de 0 (sur) a -14,05 (norte).
- Terraza: x 0,2-3, z -0,2 a -8,4; peto bajo al oeste; tumbonas en (0,95 / 1,77, -7,34), sofá de exterior (2,4, -1,2), olivo (0,6, -0,7).
- Salón: x 3-6,5, z -4,8 a -8,45; sofá en L (5,15, -6,2), asiento a y≈0,45; tele en el muro z=-4,87; ventanal al oeste, z -5,2 a -8,1.
- Dormitorio principal: x 3-9, z -1,9 a -4,7; cama (4,7, -3,4), superficie a y≈0,6. Baño: z -0,1 a -1,85.
- Dormitorio de dos camas: (1,8, -9,6), cabecero al sur. Tercer dormitorio: cama (4,4, -11,1). Patio con césped: z -12,6 a -14,05.
- Escalera de bajada: x 7,9-9, z -4,85 a -8,45.

## Trucos y fallos conocidos (tanda 3D)
- `M.camara` falla si se mira justo en vertical: inclina un poco la cámara.
- Con el corte «maqueta» quedan flotando baldas, cuadros y armarios altos: ocúltalos en la escena.
- Sin techo se cuela sol bajo en las habitaciones: pon un techo invisible que dé sombra.
- El corte de plano va en `ini - .06`, que es cuando entra el subtítulo; si no, el texto sale un fotograma sobre el plano anterior.
- Si hay una pausa larga dentro de una frase («Y tu stand… cuatro»), comprueba el tiempo de la palabra en el audio y corrígelo en `preparar()`.
- Brazos de `persona()` a más de unos 60° dejan un hueco en el hombro.
- El motor limita los efectos para que ningún golpe suene más fuerte que la voz (unos 6 dB por debajo de la voz alta); no hace falta bajarlos en `sonidos.py`.
