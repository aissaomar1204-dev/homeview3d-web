// 3d03 · La terraza que no existe. Todo es función de t: la hora solar H(t) manda sobre sol, cielo, sombras y reloj.
import * as T from 'three';
import {clamp, lerp, tramo, suave, sale, entra, rebote, azar} from '../motor/motor.js';
const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c);
let K, E = {}, U, villaMats;
const CENTRO = V(3.6, 0, -7), R = 7.6;                    // arco solar en 3D

// ---------- la hora ----------
function claves(M) {
  const p = M.palabra, i = M.ini, f = M.fin;
  const no = p(1, 2), ex = p(1, 3);
  return {no, ex, caida: ex + .30, sol0: p(2, 1), sol1: p(2, 8) + .16, c3: i(3) - .12, casa0: i(3) + .12, casa1: p(3, 4) + .35, c4: i(4) - .12, diez: p(4, 2), sombra: p(4, 6),
    lapso0: p(4, 6) + .12, lapso1: p(5, 5) + .1, lleno: p(5, 6), c6: i(6) - .12, nueve: p(6, 3), esto: p(6, 4), c7: i(7) - .1, c8: i(8) - .06, creo: p(8, 2), si: p(8, 4),
    c9: i(9) - .1, ens: p(9, 2), c10: i(10) - .1, solo: p(10, 4), ladrillo: p(10, 5), fin: i(11)};
}
const curva = (t, ks) => { let n = 0; while (n < ks.length - 2 && t >= ks[n + 1][0]) n++; const a = ks[n], b = ks[n + 1]; return lerp(a[1], b[1], (b[2] ?? suave)(tramo(t, a[0], b[0]))); };
const lin = k => k, golpeSuave = k => suave(sale(k));
function hora(t) {
  if (t < K.sol0) return curva(t, [[0, 21.02], [K.ex, 21.06, lin], [K.ex + .28, 11, entra], [K.sol0, 10.8, lin]]);
  if (t < K.c3) return curva(t, [[K.sol0, 10.8], [K.sol1, 21.62], [K.c3, 22.1, lin]]);
  if (t < K.c7) return curva(t, [[K.c3, 17.6], [K.casa1, 9.5], [K.c4, 9.6, lin], [K.diez + .1, 10, sale], [K.lapso0, 10.05, lin], [K.lapso1, 15, k => lerp(k, suave(k), .7)], [K.c6 - .05, 15.1, lin], [K.nueve + .22, 21], [K.esto, 21, lin], [K.c7, 21.2, lin]]);
  if (t < K.c9) return 16.2;
  return curva(t, [[K.c9, 9.4], [K.c9 + .2, 9.4], [K.ens + .22, 17.2], [K.c10 - .02, 14.6], [K.c10 + .55, 21.0], [K.fin + 5, 21.1, lin]]);
}
// ---------- cielo y luz según la altura del sol ----------
const CIELO = [[-7, '#232c52', '#6a5080', '#d9805f'], [1, '#41568f', '#d98394', '#ffa850'], [7, '#5f7fbb', '#f0a59c', '#ffc873'], [16, '#83a9d8', '#e6d3cd', '#ffe2b0'], [32, '#9dc0e4', '#cadcec', '#e9eff2'], [90, '#94bbe3', '#c6daec', '#e3edf5']].map(f => [f[0], ...f.slice(1).map(c => { const k = C(c); return V(...['r', 'g', 'b'].map(q => ({r: parseInt(c.slice(1, 3), 16), g: parseInt(c.slice(3, 5), 16), b: parseInt(c.slice(5, 7), 16)})[q] / 255)); })]);
const LUZ = [[-7, '#ff7a4a', 0, .22, '#7d86c4', '#7a5a5a', .13], [-1, '#ff7a3a', .4, .3, '#a793c4', '#a0705a', .16], [5, '#ff9440', 5.2, .26, '#b99ccb', '#c98b62', .13], [13, '#ffb468', 5.2, .40, '#d9cfe0', '#cfa07a', .21], [30, '#ffe2b8', 5, .5, '#dfeaf5', '#c9a98a', .28], [90, '#ffedd2', 5, .5, '#dfeaf5', '#c9a98a', .30]];
function entre(tab, x) { let n = 0; while (n < tab.length - 2 && x >= tab[n + 1][0]) n++; return [tab[n], tab[n + 1], tramo(x, tab[n][0], tab[n + 1][0])]; }
function ambiente(M, h, gris = 0) {
  const s = M.posSol(h), d = U.cielo; M.ponerSol(s.elev > 1.5 ? s.dir : V(s.dir.x, .03, s.dir.z));
  let [a, b, k] = entre(CIELO, s.elev); d.top.value.lerpVectors(a[1], b[1], k); d.mid.value.lerpVectors(a[2], b[2], k); d.hor.value.lerpVectors(a[3], b[3], k); d.sol.value.copy(s.dir); d.baja.value = 1 - tramo(s.elev, 4, 32);
  for (const q of [d.top, d.mid, d.hor]) q.value.lerp(V(.70, .74, .79), gris * .8);
  [a, b, k] = entre(LUZ, s.elev); M.sol.color.set(a[1]).lerp(C(b[1]), k); M.sol.intensity = lerp(a[2], b[2], k) * (1 - gris * .85); M.hemi.intensity = lerp(a[3], b[3], k) * (1 + gris); M.hemi.color.set(a[4]).lerp(C(b[4]), k); M.hemi.groundColor.set(a[5]).lerp(C(b[5]), k); M.scene.environmentIntensity = lerp(a[6], b[6], k);
  M.scene.fog.color.setRGB(d.hor.value.x, d.hor.value.y, d.hor.value.z, T.SRGBColorSpace); return s;
}
// ---------- materiales que se deshacen a bloques ----------
function deshacer(m) { // discard por celdas de 22 cm: uB = frente radial desde uC (borra); uS = altura construida
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U.bor);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMu;').replace('#include <project_vertex>', '#include <project_vertex>\nvMu = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMu; uniform float uB, uS; uniform vec3 uC;
float azarC(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
vec3 celda = floor((vMu + .037) * 4.5); float az = azarC(celda), dB = length((celda / 4.5 - uC) * vec3(1., 1.3, 1.)) + az * 1.6 - uB, dS = uS - (celda.y / 4.5 + az * .7 + length(celda.xz / 4.5 - vec2(4., -7.)) * .12);
if (dB < 0. || dS < 0.) discard; float brillo = max(1. - smoothstep(0., .45, dB), 1. - smoothstep(0., .16, dS)) ;`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(.10, .42, .95) * 2.2, brillo * .85);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'deshace'; m.needsUpdate = true; return m;
}
const mat = (c, o = {}) => new T.MeshStandardMaterial({color: c, roughness: .8, ...o});
const malla = (g, m, x = 0, y = 0, z = 0, s = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = s; return o; };
function textura(n, pinta, rep) { const c = document.createElement('canvas'); c.width = c.height = n; pinta(c.getContext('2d'), n); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.wrapS = x.wrapT = T.RepeatWrapping; if (rep) x.repeat.set(rep, rep); x.anisotropy = 8; return x; }

export async function preparar(M) {
  K = claves(M); M.sinSub.add(3);
  M.F[8].palabras[4].w = 'sí\u202f\u202f».';   // en la fuente, «í» y «»» se montan: espacio fino duro
  U = {cielo: {top: {value: V()}, mid: {value: V()}, hor: {value: V()}, sol: {value: V(0, 1, 0)}, baja: {value: 0}, disco: {value: 1}}, bor: {uB: {value: -9}, uS: {value: 99}, uC: {value: V(1, .5, -7.5)}}};
  Object.values(M.villa.mats).forEach(deshacer); villaMats = Object.values(M.villa.mats).map(m => ({m, tr: m.transparent, op: m.opacity}));
  M.scene.fog = new T.Fog('#e3edf5', 30, 72);
  // cielo con sierras muy estilizadas (no son las vistas de ningún sitio)
  E.cielo = new T.Mesh(new T.SphereGeometry(300, 48, 32), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, uniforms: U.cielo,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, hor, sol; uniform float baja, disco;
float cresta(float a, float s){ return .5 + .25 * sin(a * 3. + s) + .16 * sin(a * 7. + s * 2.3) + .09 * sin(a * 17. + s * 4.1) + .05 * sin(a * 41. + s) + .025 * sin(a * 97. + s * 3.); }
void main(){ vec3 v = normalize(d); float e = asin(v.y), a = atan(v.z, v.x); vec3 c = mix(hor, mid, smoothstep(.0, .24, e)); c = mix(c, top, smoothstep(.16, .85, e));
 float g = max(dot(v, normalize(sol)), 0.), an = acos(min(g, 1.)); vec3 oro = mix(vec3(1., .97, .88), vec3(1., .80, .42), baja);
 float nub = smoothstep(.55, .95, .5 + .28 * sin(e * 70. + sin(a * 3.) * 2.) + .22 * sin(a * 9. + e * 40.)) * smoothstep(.05, .14, e) * (1. - smoothstep(.22, .5, e)); c = mix(c, mix(vec3(1.), vec3(1., .72, .62), baja), nub * .35 * (.4 + baja));
 c = mix(c, oro, (exp(-an * 3.2) * .55 * (.35 + .65 * baja) + exp(-an * 11.) * .5) * disco); c = mix(c, vec3(1., .985, .92), (1. - smoothstep(.030, .036, an)) * disco);
 vec3 som = mix(vec3(.45, .56, .68), vec3(.33, .25, .42), baja);
 for (int i = 0; i < 3; i++){ float f = float(i), h = cresta(a, 1.7 + f * 2.1) * (.075 - f * .021) + .012 - f * .004; float m = 1. - smoothstep(h - .0012, h + .0012, e); vec3 s = mix(hor, som, .30 + f * .24); s = mix(s, oro, exp(-an * 6.) * .45 * disco * baja); c = mix(c, s, m); }
 c = mix(c, mix(hor, vec3(1.), .12), 1. - smoothstep(-.035, .035, e));
 gl_FragColor = vec4(c, 1.); }`})); E.cielo.renderOrder = -10; E.cielo.frustumCulled = false; M.scene.add(E.cielo);

  // ---- solar: tierra, piedras, matojos, estacas y cuerda ----
  E.solar = new T.Group(); M.scene.add(E.solar); const r = azar(11);
  const tierra = textura(1024, (x, n) => { x.fillStyle = '#b98f69'; x.fillRect(0, 0, n, n); for (let i = 0; i < 9000; i++) { const a = r() * n, b = r() * n, q = 1 + r() * r() * 9; x.fillStyle = ['#a67c58', '#c9a27c', '#96704f', '#d5b28d', '#ad8460'][r() * 5 | 0]; x.globalAlpha = .12 + r() * .3; for (const [dx, dy] of [[0, 0], [n, 0], [0, n], [-n, 0], [0, -n]]) { x.beginPath(); x.ellipse(a + dx, b + dy, q * 1.4, q, r() * 0 + i, 0, 7); x.fill(); } } }, 26);
  const gs = new T.PlaneGeometry(150, 150, 220, 220); gs.rotateX(-Math.PI / 2); { const p = gs.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, -.05 * (.5 + .5 * Math.sin(x * 1.7 + Math.sin(z * 1.1)) * Math.cos(z * 1.9 + x * .3)) - .02); if (Math.hypot(x - 4.25, z - 12.78) < 1.3) p.setY(i, -.03); } E.yLad = -.034; gs.computeVertexNormals(); }
  E.tierra = malla(gs, mat('#ffffff', {map: tierra, bumpMap: tierra, bumpScale: 2.5, roughness: 1}), 4, 0, -7); E.tierra.castShadow = false; M.scene.add(E.tierra);
  const inst = (g, m, n, f) => { const o = new T.InstancedMesh(g, m, n), q = new T.Object3D(); for (let i = 0; i < n; i++) { q.rotation.set(0, 0, 0); f(q, i); q.updateMatrix(); o.setMatrixAt(i, q.matrix); } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; };
  E.fuera = new T.Group(); M.scene.add(E.fuera);                                      // lo que rodea la casa siempre
  const fuera = () => { let x, z; do { x = -14 + r() * 36; z = -26 + r() * 38; } while (x > -.6 && x < 9.6 && z > -14.6 && z < .6 || Math.hypot(x - 8.6, z - 6.2) < 1.7); return [x, z]; };
  const piedra = new T.IcosahedronGeometry(.07, 0), hierba = new T.ConeGeometry(.012, .26, 4); hierba.translate(0, .13, 0);
  E.fuera.add(inst(piedra, mat('#a99682', {flatShading: true}), 260, q => { const [x, z] = fuera(); q.position.set(x, -.02, z); q.rotation.set(r() * 6, r() * 6, 0); q.scale.set(.5 + r() * 1.6, .4 + r(), .5 + r() * 1.6); }));
  let cx = 0, cz = 0; E.fuera.add(inst(hierba, mat('#a8a05e'), 1800, (q, i) => { if (i % 9 === 0) [cx, cz] = fuera(); q.position.set(cx + (r() - .5) * .16, -.04, cz + (r() - .5) * .16); q.rotation.set((r() - .5) * .9, 0, (r() - .5) * .9); q.scale.setScalar(.6 + r() * .8); }));
  E.solar.add(inst(piedra, mat('#a99682', {flatShading: true}), 110, q => { q.position.set(r() * 9, -.02, -14 * r()); q.rotation.set(r() * 6, r() * 6, 0); q.scale.set(.4 + r() * 1.2, .4 + r() * .8, .4 + r() * 1.2); }));
  E.solar.add(inst(hierba, mat('#a8a05e'), 360, (q, i) => { if (i % 9 === 0) { cx = r() * 9; cz = -14 * r(); } q.position.set(cx + (r() - .5) * .16, -.04, cz + (r() - .5) * .16); q.rotation.set((r() - .5) * .9, 0, (r() - .5) * .9); q.scale.setScalar(.5 + r() * .7); }));
  const madera = mat('#c79a63'), roja = mat('#B3261E'), cuerda = mat('#f7f3e8', {emissive: '#f7f3e8', emissiveIntensity: .15});
  const estaca = (x, z) => { const g = new T.Group(); const p = malla(new T.BoxGeometry(.075, .95, .075), madera, 0, .42, 0), q = malla(new T.BoxGeometry(.08, .13, .08), roja, 0, .84, 0); g.add(p, q); g.position.set(x, 0, z); g.rotation.set((x * 7 % 1) * .06, .4, -.05); E.solar.add(g); };
  const hilo = (a, b, y = .6) => { const c = new T.CatmullRomCurve3([V(a[0], y, a[1]), V((a[0] + b[0]) / 2, y - .035, (a[1] + b[1]) / 2), V(b[0], y, b[1])]); E.solar.add(malla(new T.TubeGeometry(c, 20, .009, 5), cuerda)); };
  const A = [.1, -.1], B = [3, -.1], D = [3, -8.45], F = [.1, -8.45]; [A, B, D, F].forEach(q => estaca(...q)); hilo(A, B); hilo(B, D); hilo(D, F); hilo(F, A);

  // techo que solo da sombra: la villa de muestra va sin techo y, sin él, a las 10:00 se colaba sol por el salón hasta la terraza
  E.techo = malla(new T.BoxGeometry(6.1, .1, 14), new T.MeshBasicMaterial({colorWrite: false, depthWrite: false}), 6.05, 2.62, -7.05); M.scene.add(E.techo);

  // ---- gente ----
  E.ella = M.persona({color: '#B3261E', piel: '#e2b48f', pantalon: '#1f4f66', alto: 1.66}); E.ella.userData.cabeza.children[1].material = mat('#3a2418');
  E.el = M.persona({color: '#1F5F9E', piel: '#e9c1a0', pantalon: '#26323f', alto: 1.8}); E.el.userData.cabeza.children[1].material = mat('#2a211c');
  E.comprador = M.persona({color: '#1F5F9E', piel: '#e2b48f', pantalon: '#3b4a5c', alto: 1.70}); E.comprador.userData.cabeza.children[1].material = mat('#5a3a22');
  E.comercial = M.persona({color: '#0E1B2B', piel: '#eec7a8', pantalon: '#0E1B2B', alto: 1.82}); E.comercial.userData.cabeza.children[1].material = mat('#2a211c');
  { const c = E.comercial.userData.cuerpo; const cam = malla(new T.ConeGeometry(.085, .26, 3), mat('#ffffff'), 0, .40, .098); cam.rotation.set(Math.PI - .02, Math.PI, 0); cam.scale.z = .25; const cor = malla(new T.BoxGeometry(.045, .27, .018), roja, 0, .37, .128); c.add(cam, cor); }
  const gafas = () => { const g = new T.Group(), n = mat('#0b0f16', {roughness: .2}); for (const s of [-1, 1]) { const l = malla(new T.SphereGeometry(.036, 14, 10), n, s * .043, 0, 0); l.scale.z = .35; g.add(l); } g.add(malla(new T.BoxGeometry(.17, .012, .012), n, 0, .012, -.004)); return g; };
  E.gafas = gafas(); E.ella.userData.cabeza.add(E.gafas); E.gafasEl = gafas(); E.gafasEl.position.set(0, .015, .108); E.el.userData.cabeza.add(E.gafasEl);
  const copa = () => { const g = new T.Group(), v = mat('#ffffff', {transparent: true, opacity: .22, roughness: .1}), b = malla(new T.CylinderGeometry(.036, .028, .11, 16, 1, true), v, 0, .055, 0), l = malla(new T.CylinderGeometry(.033, .028, .07, 16), new T.MeshBasicMaterial({color: '#ff8a1f', toneMapped: false}), 0, .04, 0); g.add(b, l); g.scale.setScalar(1.35); return g; };
  E.copaElla = copa(); E.ella.userData.bd.b.add(E.copaElla); E.copaElla.position.set(0, -.30, .03); E.copaEl = copa(); E.el.userData.bi.b.add(E.copaEl); E.copaEl.position.set(0, -.30, .03);
  M.scene.add(E.ella, E.el, E.comprador, E.comercial);

  // ---- guirnalda y farolillos para el atardecer ----
  E.fiesta = new T.Group(); M.scene.add(E.fiesta); const bomb = [], cable = mat('#1a1512');
  for (const [a, b] of [[[.4, 2.5, -8.4], [3, 2.5, -7.0]], [[.22, 2.6, -8.4], [.22, 2.42, -4.6]], [[.22, 2.42, -4.6], [3, 2.5, -3.4]]]) { const pts = []; for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push(V(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - .34 * 4 * k * (1 - k), lerp(a[2], b[2], k))); if (i % 2 === 1) bomb.push(pts[i].clone()); } E.fiesta.add(malla(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, .006, 4), cable)); }
  for (const z of [-4.6]) E.fiesta.add(malla(new T.CylinderGeometry(.02, .02, 1.4, 8), cable, .2, 1.75, z));
  E.bomb = inst(new T.SphereGeometry(.036, 12, 10), new T.MeshBasicMaterial({color: '#ffd489', toneMapped: false}), bomb.length, (q, i) => { q.position.copy(bomb[i]); q.position.y -= .05; q.scale.setScalar(1); }); E.bomb.castShadow = false; E.fiesta.add(E.bomb);
  E.calida = [new T.PointLight('#ffa04a', 0, 7, 1.6), new T.PointLight('#ff9a40', 0, 9, 1.6)]; E.calida[0].position.set(2.2, 2.1, -5.4); E.calida[1].position.set(4.8, 1.7, -6.6); M.scene.add(...E.calida);
  // pájaros
  E.pajaros = new T.Group(); M.scene.add(E.pajaros); const ala = new T.BufferGeometry(); ala.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, -.10, 0, 0, .12, 1, 0, -.12]), 3)); const mn = new T.MeshBasicMaterial({color: '#3a2438', side: T.DoubleSide, fog: false});
  for (let i = 0; i < 7; i++) { const g = new T.Group(), a = new T.Mesh(ala, mn), b = new T.Mesh(ala, mn); b.scale.x = -1; g.add(a, b); E.pajaros.add(g); }

  // ---- trozos que saltan al borrarse ----
  E.nT = 260; E.trozos = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat('#ffffff'), E.nT); E.trozos.frustumCulled = false; E.trozos.castShadow = true; const q = azar(5), col = ['#c9744f', '#d98a63', '#b8613e', '#ece7df', '#f4f1ea', '#22262c'];
  E.tz = Array.from({length: E.nT}, (_, i) => { const w = i % 3; const p = w === 0 ? V(.3 + q() * 2.7, .02, -8.4 + q() * 8) : w === 1 ? V(.1, q() * 1.1, -8.4 + q() * 7) : V(.2 + q() * 2.8, q() * 2.5, -8.45); E.trozos.setColorAt(i, C(col[w === 0 ? q() * 3 | 0 : w === 1 ? 3 + (q() * 2 | 0) : 3 + (q() * 2.4 | 0)])); return {p, v: V((q() - .6) * 3.4, 1 + q() * 3.6, (q() - .35) * 3.6), g: V(q() * 9, q() * 9, q() * 9), s: .05 + q() * .13}; }); M.scene.add(E.trozos);
  // polvo (caída de ella y del ladrillo)
  E.nP = 60; E.polvo = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), mat('#d9b892', {transparent: true, opacity: .32, depthWrite: false}), E.nP); E.polvo.frustumCulled = false; E.pv = Array.from({length: E.nP}, () => ({a: q() * 6.28, v: .5 + q() * 1.1, y: q() * .5, s: .04 + q() * .09})); M.scene.add(E.polvo);

  // ---- arco solar: el instrumento ----
  E.arco = new T.Group(); M.scene.add(E.arco); const enArco = h => CENTRO.clone().addScaledVector(M.posSol(h).dir, R); E.enArco = enArco;
  const pts = []; for (let h = 7.1; h <= 21.66; h += .2) pts.push(enArco(h)); const blanco = new T.MeshBasicMaterial({color: '#1F5F9E', fog: false, transparent: true}), azul = new T.MeshBasicMaterial({color: '#0E1B2B', fog: false, transparent: true});
  E.tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 220, .045, 8), blanco); E.arco.add(E.tubo);
  for (let h = 8; h <= 21; h++) { const p = enArco(h), g = h % 3 === 0 ? .15 : .09, s = new T.Mesh(new T.SphereGeometry(g, 14, 10), h % 3 === 0 ? azul : blanco); s.position.copy(p); s.userData.h = h; E.arco.add(s); }
  E.aro = new T.Mesh(new T.TorusGeometry(R, .03, 6, 120), blanco); E.aro.rotation.x = Math.PI / 2; E.aro.position.copy(CENTRO).y = .03; E.arco.add(E.aro);
  for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, l = i % 18 === 0 ? .7 : i % 6 === 0 ? .4 : .18, b = new T.Mesh(new T.BoxGeometry(l, .02, .035), blanco); b.position.set(CENTRO.x + Math.cos(a) * (R - l / 2), .035, CENTRO.z + Math.sin(a) * (R - l / 2)); b.rotation.y = -a; E.arco.add(b); }
  E.radio = new T.Mesh(new T.CylinderGeometry(.018, .018, 1, 6), new T.MeshBasicMaterial({color: '#ffd27a', transparent: true, opacity: .9, fog: false})); E.arco.add(E.radio);
  E.bola = new T.Mesh(new T.SphereGeometry(.55, 32, 24), new T.MeshBasicMaterial({color: '#ffd45e', fog: false, toneMapped: false})); E.arco.add(E.bola);
  const halo = textura(256, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,214,110,.95)'); g.addColorStop(.3, 'rgba(255,190,80,.45)'); g.addColorStop(1, 'rgba(255,170,60,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
  E.halo = new T.Sprite(new T.SpriteMaterial({map: halo, transparent: true, depthWrite: false, fog: false, toneMapped: false})); E.halo.scale.setScalar(3.6); E.arco.add(E.halo);
  E.numH = [0].map(h => ({h, el: M.dom('', 'font:800 27px "Hanken Grotesk";color:#fff;background:#0E1B2B;padding:7px 12px 8px;border-radius:9px;z-index:12;font-variant-numeric:tabular-nums;opacity:0')}));

  // ---- mano gigante: la punta del índice está en el origen y señala hacia -y ----
  { const g = E.mano = new T.Group(), p = mat('#e6b48f', {roughness: .6}), man = mat('#1F5F9E'), pu = mat('#ffffff');
    const hueso = (a, b, r1, m = p) => { const v = b.clone().sub(a), o = malla(new T.CapsuleGeometry(r1, v.length(), 8, 18), m); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); o.castShadow = false; g.add(o); return o; };
    hueso(V(0, .16, 0), V(.02, .62, .05), .155); hueso(V(.02, .62, .05), V(.05, 1.12, .02), .17); hueso(V(.05, 1.12, .02), V(.1, 1.75, -.1), .19);        // índice
    const una = malla(new T.SphereGeometry(.105, 16, 12), mat('#f6d9c6', {roughness: .35})); una.scale.set(.95, 1.35, .35); una.position.set(0, .15, -.135); una.castShadow = false; g.add(una);
    [[.40, 1.10, .175], [.73, 1.16, .17], [1.02, 1.28, .15]].forEach(([x, y, rr]) => { hueso(V(x, y + .72, -.1), V(x, y, -.16), rr); hueso(V(x, y, -.16), V(x - .02, y + .06, .28), rr * .95); hueso(V(x - .02, y + .06, .28), V(x - .02, y + .42, .34), rr * .9); });  // plegados
    const palma = malla(new T.SphereGeometry(1, 32, 24), p); palma.scale.set(.66, .72, .30); palma.position.set(.55, 2.2, -.02); palma.castShadow = false; g.add(palma);
    hueso(V(.12, 2.35, .15), V(.0, 1.75, .42), .2); hueso(V(.0, 1.75, .42), V(.22, 1.38, .50), .17);                                                  // pulgar
    hueso(V(.6, 2.5, -.02), V(.72, 3.6, -.05), .40); const pun = malla(new T.CylinderGeometry(.56, .54, .34, 32), pu, .76, 3.75, -.05); const mg = malla(new T.CylinderGeometry(.85, .62, 6, 32), man, 1.02, 6.9, -.05); pun.castShadow = mg.castShadow = false; pun.rotation.z = mg.rotation.z = -.09; g.add(pun, mg); M.scene.add(g); }

  // ---- nube con lluvia particular ----
  E.nube = new T.Group(); const mnube = mat('#aeb8c4', {roughness: 1}); [[0, 0, 0, .36], [.36, -.03, .02, .27], [-.36, -.04, 0, .28], [.17, .17, 0, .27], [-.17, .15, .03, .25], [.60, -.1, 0, .17], [-.6, -.1, 0, .18]].forEach(([x, y, z, s]) => { const o = malla(new T.SphereGeometry(s, 24, 18), mnube, x, y, z); E.nube.add(o); }); M.scene.add(E.nube);
  E.lluvia = new T.InstancedMesh(new T.CapsuleGeometry(.007, .09, 3, 6), new T.MeshBasicMaterial({color: '#3f7fbe'}), 70); E.lluvia.frustumCulled = false; const z = azar(21); E.gt = Array.from({length: 70}, () => [(z() - .5) * 1.0, z(), (z() - .5) * .5]); M.scene.add(E.lluvia);

  // ---- ladrillo ----
  { const lad = mat('#b5532f', {roughness: .95, bumpMap: tierra, bumpScale: 1}), s = new T.Shape(); s.moveTo(-.145, -.07); s.lineTo(.145, -.07); s.lineTo(.145, .07); s.lineTo(-.145, .07); s.closePath(); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const h = new T.Path(); h.absarc(-.104 + i * .052, -.03 + j * .06, .017, 0, 7, true); s.holes.push(h); }
    const g = new T.ExtrudeGeometry(s, {depth: .075, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 14}); g.rotateX(-Math.PI / 2); E.ladrillo = new T.Group(); E.ladrillo.add(malla(g, lad)); M.scene.add(E.ladrillo); }
  E.lineas = M.villa.lineasEstructura('#16497d'); M.scene.add(E.lineas);

  // ---- textos ----
  const css = document.createElement('style'); css.textContent = `.sm{text-shadow:0 2px 18px rgb(14 27 43/.55),0 1px 3px rgb(14 27 43/.45);color:#fff}`; document.head.append(css);
  E.f1 = M.dom('21', 'left:0;right:0;top:92px;text-align:center;font:400 190px/.9 Gloock;color:#0E1B2B;z-index:20'); E.f2 = M.dom('de junio', 'left:0;right:0;top:252px;text-align:center;font:400 66px/1 Gloock;color:#0E1B2B;z-index:20'); E.f3 = M.dom('Costa del Sol', 'left:0;right:0;top:330px;text-align:center;font:800 25px/1 "Hanken Grotesk";letter-spacing:.02em;color:#1F5F9E;z-index:20');
  E.reloj = M.dom(`<svg width="472" height="150" viewBox="0 0 472 150" style="position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 1px 5px rgb(14 27 43/.6))"><path d="M20 130 A216 118 0 0 1 452 130" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/><path class="hecho" d="M20 130 A216 118 0 0 1 452 130" fill="none" stroke="#FFD27A" stroke-width="5" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 2000"/><g class="marcas"></g><path d="M6 130H466" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><circle class="s" r="13" fill="#FFD45E" stroke="#fff" stroke-width="4"/></svg><div class="h sm" style="position:absolute;left:0;right:0;top:44px;text-align:center;font:400 82px/1 Gloock;font-variant-numeric:tabular-nums lining-nums"></div>`, 'left:34px;width:472px;height:150px;top:584px;z-index:25');
  E.arcoP = h => { const k = clamp((h - 7.1) / (21.67 - 7.1)), a = Math.PI * (1 - k); return [236 + 216 * Math.cos(a), 130 - 118 * Math.sin(a), k]; };
  E.reloj.querySelector('.marcas').innerHTML = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map(h => { const [x, y] = E.arcoP(h), l = [10, 15, 21].includes(h) ? 12 : 6, dx = (236 - x) / 216, dy = (130 - y) / 118, q = Math.hypot(dx, dy); return `<path d="M${x} ${y}l${dx / q * l} ${dy / q * l}" stroke="#fff" stroke-width="2.5"/>`; }).join('');
  E.pregunta = M.dom('¿Le da el sol<br>a la terraza?', 'z-index:30;background:#fff;color:#0E1B2B;font:400 34px/1.08 Gloock;padding:15px 22px 18px;border-radius:20px;text-align:center;white-space:nowrap;box-shadow:0 14px 30px -12px rgb(14 27 43/.6);transform-origin:20% 110%'); E.pregunta.innerHTML += '<span style="position:absolute;left:46px;bottom:-15px;border:9px solid transparent;border-top:16px solid #fff;border-bottom:0"></span>';
  E.puesta = M.dom('Puesta de sol ≈ 21:40', 'left:0;right:0;top:739px;text-align:center;font:700 19px/1 "Hanken Grotesk";z-index:25'); E.puesta.className = 'sm';
  E.brillo = M.dom('', 'width:900px;height:900px;border-radius:50%;z-index:5;mix-blend-mode:screen;background:radial-gradient(circle,rgb(255 226 160/.95) 0,rgb(255 190 100/.5) 9%,rgb(255 150 80/.2) 26%,rgb(255 120 80/0) 62%)');
}

// ---------- posturas ----------
function recostada(p, brindis = 0, mira = 0) { // en la tumbona: origen en la cadera, sobre el asiento
  p.pose('pie'); const u = p.userData, a = .86; u.cuerpo.position.set(0, .15, 0); u.cuerpo.rotation.x = -a;
  u.pi.a.rotation.x = -Math.PI / 2 + a - .55; u.pi.b.rotation.x = 1.12; u.pd.a.rotation.x = -Math.PI / 2 + a + .02; u.pd.b.rotation.x = .04; u.pd.a.rotation.z = .06;
  u.bi.a.rotation.set(-.15, 0, -.5); u.bi.b.rotation.x = -1.0; u.bd.a.rotation.set(lerp(-.35, -1.0, brindis), 0, .3); u.bd.b.rotation.x = lerp(-1.0, -.3, brindis); u.cabeza.rotation.set(.42 - mira * .3, 0, 0);
}
const copaRecta = c => { c.rotation.set(0, 0, 0); c.updateWorldMatrix(true, false); const q = new T.Quaternion(); c.parent.getWorldQuaternion(q); c.quaternion.copy(q.invert()); };

export function render(t, M) {
  const k = K, {villa, cam} = M, h = hora(t), u = U.bor;
  // ---- estado base ----
  villa.colocar(); villa.corte('entera'); villa.raiz.visible = true; for (const {m, tr, op} of villaMats) { m.transparent = tr; m.opacity = op; m.depthWrite = !tr; }
  u.uB.value = -9; u.uS.value = 99; for (const o of [E.solar, E.trozos, E.polvo, E.arco, E.mano, E.nube, E.lluvia, E.ladrillo, E.lineas, E.fiesta, E.pajaros, E.ella, E.el, E.comprador, E.comercial]) o.visible = false;
  E.techo.visible = true; E.fuera.visible = E.tierra.visible = true; for (const l of E.calida) l.intensity = 0; for (const e of [E.f1, E.f2, E.f3, E.reloj, E.pregunta, E.puesta, E.brillo, ...E.numH.map(n => n.el)]) e.style.opacity = 0; E.gafas.position.set(0, .015, .108); E.gafas.rotation.set(0, 0, 0); E.copaElla.visible = E.copaEl.visible = false;
  E.ella.rotation.set(0, 0, 0); E.el.rotation.set(0, 0, 0); U.cielo.disco.value = 1; villa.estructura.children.forEach(m => { if (/^Vidrio/.test(m.name)) m.visible = m.visible && true; }); M.rotulo(t < k.c3 || t > k.c10 + .5 ? 'Villa de ejemplo' : 'Villa de ejemplo · sol real de Mijas, 21 de junio');
  let gris = 0, brillo = 0, conReloj = 0; const seno = (v, f = 0) => Math.sin(t * v + f);
  const polvo = (p, t0, esc = 1) => { const d = t - t0, r0 = .28; if (d < 0 || d > .9) return; E.polvo.visible = true; const q = new T.Object3D(), e = sale(d / .9); E.pv.forEach((o, i) => { q.position.set(p.x + Math.cos(o.a) * (r0 + o.v * e * esc), p.y + o.y * e * esc + .03, p.z + Math.sin(o.a) * (r0 + o.v * e * esc)); q.scale.setScalar(Math.max(1e-4, o.s * (esc < 1 ? .3 : .7) * esc * (.4 + e) * (1 - d / .9))); q.updateMatrix(); E.polvo.setMatrixAt(i, q.matrix); }); E.polvo.instanceMatrix.needsUpdate = true; };
  E.reloj.style.transform = 'none';
  const verReloj = o => { conReloj = o; const [x, y, kk] = E.arcoP(h), s = E.reloj; s.style.opacity = o; const c = s.querySelector('.s'); c.setAttribute('cx', x); c.setAttribute('cy', y); s.querySelector('.hecho').setAttribute('stroke-dasharray', `${kk * 1000} 2000`); const m = Math.floor(h * 60 + .01); s.querySelector('.h').textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const ella = (x, y, z) => { E.ella.visible = true; E.ella.position.set(x, y, z); };

  if (t < k.c3) { // ===== 1-2: la terraza, el borrón y el solar =====
    const bor = tramo(t, k.no + .04, k.ex + .34); u.uB.value = bor > 0 ? lerp(.2, 17, Math.pow(bor, 1.35)) : -9; if (bor >= 1) { villa.raiz.visible = false; E.techo.visible = false; } E.solar.visible = bor > 0; E.fiesta.visible = bor < .3; if (bor <= 0) E.fuera.visible = E.tierra.visible = false; E.calida[1].intensity = 16 * (1 - bor); E.calida[0].intensity = 5 * (1 - bor);
    const c = k.caida, cae = tramo(t, c, c + .22), y = lerp(.29, -.06, cae * cae) + (t > c + .22 ? Math.abs(Math.sin((t - c - .22) * 17)) * .07 * Math.exp(-(t - c - .22) * 9) : 0);
    ella(.95, y, -7.68); recostada(E.ella, t < k.no ? .5 + .5 * suave(tramo(t, -.2, .5)) : 1 - tramo(t, c, c + .2), tramo(t, k.sol0, k.sol1)); const ud = E.ella.userData;
    if (t >= c) { const s = tramo(t, c, c + .18), v = Math.exp(-Math.max(0, t - c - .2) * 5); ud.pi.a.rotation.x -= .5 * s * v; ud.pd.a.rotation.x -= .7 * s * v; ud.bi.a.rotation.z -= 1.3 * s * v; ud.bd.a.rotation.z += 1.3 * s * v; E.gafas.position.y += .05 * s; E.gafas.rotation.x = -.5 * s; const q = suave(tramo(t, c + .45, c + 1)); ud.cuerpo.rotation.x += .35 * q; ud.pi.a.rotation.x -= .35 * q; ud.pd.a.rotation.x -= .35 * q; ud.cabeza.rotation.x -= .35 * q; ud.cabeza.rotation.y = .7 * q; ud.bd.a.rotation.x = lerp(ud.bd.a.rotation.x, .5, q); ud.bi.a.rotation.x = lerp(ud.bi.a.rotation.x, .5, q); }
    E.copaElla.visible = t < c + .25; copaRecta(E.copaElla);
    if (t >= k.no && t < k.no + 1.5) { E.trozos.visible = true; const q = new T.Object3D(); E.tz.forEach((o, i) => { const d0 = o.p.distanceTo(u.uC.value), t0 = lerp(k.no + .04, k.ex + .34, Math.pow(clamp((d0 + .3) / 17), 1 / 1.35)), d = t - t0; q.position.copy(o.p).addScaledVector(o.v, Math.max(0, d)); q.position.y -= 4.9 * Math.max(0, d) ** 2; const sue = q.position.y < 0; q.position.y = Math.max(q.position.y, o.s * .3); q.rotation.set(o.g.x * d, o.g.y * d, sue ? 0 : o.g.z * d); q.scale.setScalar(d < 0 ? 1e-4 : o.s * (1 - tramo(d, .45, .85)) + 1e-4); q.updateMatrix(); E.trozos.setMatrixAt(i, q.matrix); }); E.trozos.instanceMatrix.needsUpdate = true; }
    polvo(V(.95, 0, -7.6), c + .2);
    const abre = suave(tramo(t, k.sol0 - .1, k.sol1 - .25));
    M.camara(t, [[-.3, [2.93, 1.56, -5.4], [.7, 1.02, -7.12], 67], [k.no, [2.85, 1.46, -5.45], [.75, .96, -7.25], 65], [k.caida + .1, [2.9, 1.3, -5.4], [.8, .8, -7.38], 65], [k.sol0, [2.85, 1.2, -5.45], [.78, .75, -7.28], 62], [k.sol1, [3.5, .85, -5.4], [.75, 1.45, -7.05], 70], [k.c3 + .2, [3.6, .82, -5.35], [.75, 1.5, -7.05], 70]]);
    M.sacudir(t, k.ex, .05, .4); M.sacudir(t, c + .2, .05, .3); if (bor > 0) M.rotulo(t > k.ex + .2 ? '' : 'Villa de ejemplo'); brillo = .75;
  } else if (t < k.c4) { // ===== 3: la fecha y el instrumento =====
    u.uS.value = lerp(-.4, 5.2, suave(tramo(t, k.casa0, k.casa1))); E.solar.visible = t < k.casa1; E.arco.visible = true; E.techo.visible = t > k.casa0 + .8; U.cielo.disco.value = 0;
    M.camara(t, [[k.c3, [-3, 12, 17], [3.8, 4.2, -6.5], 55], [k.c3 + .9, [-7, 13.5, 15.5], [3.8, 4.3, -6.8], 54], [k.c4 + .3, [-11, 14.5, 12.5], [3.8, 4.3, -6.8], 53]]);
    const p1 = M.ini(3), a = (e, t0, dy = 30) => { const q = tramo(t, t0 - .08, t0 + .16); e.style.opacity = clamp(q * 2); e.style.transform = `translateY(${(1 - rebote(q)) * dy}px) scale(${lerp(1.25, 1, sale(q))})`; }; a(E.f1, p1 - .02); a(E.f2, M.palabra(3, 1)); a(E.f3, M.palabra(3, 5));
  } else if (t < k.c6) { // ===== 4-5: la sombra se retira =====
    ella(1.77, .29, -7.68); recostada(E.ella, 0, 0); const ud = E.ella.userData, sol = suave(tramo(h, 13.2, 14.9));
    ud.bi.a.rotation.set(-.4, lerp(1.0, 0, sol), lerp(0, -.5, sol)); ud.bi.b.rotation.x = lerp(-1.65, -.5, sol); ud.bd.a.rotation.set(lerp(-.5, -2.7, sol), lerp(-1.0, 0, sol), lerp(0, .3, sol)); ud.bd.b.rotation.x = lerp(-1.55, -1.3, sol); const g = suave(tramo(t, k.lleno - .15, k.lleno + .15)); E.gafas.position.y = lerp(.115, .015, g); E.gafas.rotation.x = lerp(-.75, 0, g); E.gafas.position.z = lerp(.075, .108, g);
    if (t < k.sombra - .35) M.camara(t, [[k.c4, [.35, 1.75, -4.6], [1.6, .62, -7.7], 48], [k.sombra, [.8, 1.45, -5.2], [1.62, .62, -7.7], 46]]);
    else if (t < k.lleno - .12) M.camara(t, [[k.sombra - .35, [1.0, 4.4, .2], [1.62, .75, -5.2], 54], [k.lapso1, [1.15, 3.7, -.6], [1.6, .75, -5.6], 54], [k.lleno, [1.15, 3.4, -.9], [1.6, .75, -5.8], 54]]);
    else M.camara(t, [[k.lleno - .12, [.75, 1.75, -4.7], [1.6, .55, -7.6], 48], [k.c6 + .2, [.95, 1.35, -5.5], [1.65, .62, -7.7], 44]]);
    verReloj(1);
  } else if (t < k.c7) { // ===== 6: las nueve =====
    if (t < k.esto - .07) { ella(1.77, .29, -7.68); recostada(E.ella, 0, 0); M.camara(t, [[k.c6, [.9, 3.4, -1.0], [1.7, .8, -5.8], 54], [k.esto, [.6, 2.9, -1.8], [1.75, .85, -6.2], 54]]); E.calida[1].intensity = 14 * tramo(h, 18.5, 20.8); E.calida[0].intensity = 5 * tramo(h, 19, 21); }
    else {
      const d = t - k.esto; E.fiesta.visible = E.pajaros.visible = true; E.fuera.visible = E.tierra.visible = false; E.calida[0].intensity = 3; E.calida[1].intensity = 14;
      ella(.62, 0, -6.36); E.ella.pose('pie'); E.ella.rotation.y = -Math.PI / 2 + .35; E.el.visible = true; E.el.position.set(.62, 0, -5.60); villa.lista.forEach(o => { const c = o.userData.casa; if (c.x > 3 && c.x < 4.6 && c.z < -4.9 && c.z > -6.6 && o.userData.tam.y > .9) o.visible = false; }); E.el.pose('pie'); E.el.rotation.y = -Math.PI / 2 - .35; E.copaElla.visible = E.copaEl.visible = true;
      M.camara(t, [[k.esto - .07, [4.7, 1.5, -5.95], [.2, 1.45, -6.9], 58], [k.esto + .30, [2.95, 1.34, -5.6], [.2, 1.5, -6.22], 58], [k.esto + .62, [2.68, 1.28, -5.15], [.2, 1.5, -6.28], 58], [k.c7 + .3, [2.45, 1.25, -5.12], [.2, 1.52, -6.22], 57]]); brillo = .7; M.sacudir(t, k.esto - .02, .03, .3);
      const br = suave(tramo(d, .1, .5)), a = E.ella.userData, b = E.el.userData; a.bd.a.rotation.set(-1.75 * br, 0, .1); a.bd.b.rotation.x = -.45; b.bi.a.rotation.set(-1.6 * br, 0, -.1); b.bi.b.rotation.x = -.45; copaRecta(E.copaElla); copaRecta(E.copaEl);
      E.pajaros.children.forEach((g, i) => { const w = seno(5, i * 1.3) * .5 + .15; g.children[0].rotation.z = w; g.children[1].rotation.z = -w; g.position.set(-60, 19 + (i * 37 % 7) * .9, -47 + i * 2.6 - d * 4 + (i % 2) * 2); g.rotation.y = .3; g.scale.setScalar(1.3); });
      const pt = tramo(t, k.esto + .35, k.esto + .6); E.puesta.style.opacity = pt;
    } verReloj(1); const q = suave(tramo(t, k.esto, k.esto + .3)); E.reloj.style.transformOrigin = '50% 100%'; E.reloj.style.transform = `scale(${lerp(1, .56, q)})`;
  } else if (t < k.c9) { // ===== 7-8: «creo que sí» =====
    villa.raiz.visible = false; E.techo.visible = false; E.solar.visible = true; M.rotulo('');
    const a = E.comprador, b = E.comercial, ua = a.userData, ub = b.userData; a.visible = b.visible = true; a.pose('pie'); b.pose('pie'); a.position.set(.75, 0, -4.75); b.position.set(.75, 0, -3.75); a.rotation.y = -Math.PI / 2 + .75; b.rotation.y = -Math.PI / 2 - .55;
    const sen = rebote(tramo(t, k.c7 + .05, k.c7 + .4)) * (1 - suave(tramo(t, k.si, k.si + .3))); ua.bi.a.rotation.set(-.5 * sen, 0, -.1 - 2.3 * sen); ua.cabeza.rotation.set(-.45 * sen, 0, 0); ua.cabeza.rotation.y = .5 * suave(tramo(t, k.c8, k.c8 + .3));
    const mira = suave(tramo(t, k.c7 + .45, k.c7 + .8)) * (1 - suave(tramo(t, k.creo - .2, k.creo))), enc = rebote(tramo(t, k.creo - .12, k.creo + .22)); ub.cabeza.rotation.set(-.5 * mira, 0, .28 * enc); ub.cuerpo.position.y += .02 * enc;
    for (const [m, s] of [[ub.bi, -1], [ub.bd, 1]]) { m.a.rotation.set(-.35 * enc, 0, s * (.1 + .45 * enc)); m.b.rotation.set(-1.25 * enc, 0, s * 1.0 * enc); m.a.position.y = .5 + .05 * enc; }
    if (enc <= 0) for (const m of [ub.bi, ub.bd]) m.a.position.y = .5;
    const nb = tramo(t, k.creo + .05, k.creo + .4); if (nb > 0) { gris = suave(nb) * .85; E.nube.visible = true; E.nube.position.set(.75, lerp(4.2, 2.5, rebote(nb)), lerp(-2.2, -3.75, sale(nb))); E.nube.rotation.y = Math.PI / 2; if (nb > .7) { E.lluvia.visible = true; const q = new T.Object3D(); E.gt.forEach(([x, f, z], i) => { const y = 2.35 * (1 - (f + t * 1.9) % 1); q.position.set(.75 + z, y, -3.75 + x); q.scale.setScalar(y > 2.35 - (t - k.creo - .3) * 5 ? 1 : 1e-4); q.updateMatrix(); E.lluvia.setMatrixAt(i, q.matrix); }); E.lluvia.instanceMatrix.needsUpdate = true; } }
    if (t < k.c8) M.camara(t, [[k.c7, [-3.3, 1.25, -4.9], [.75, 1.52, -4.3], 46], [k.c8, [-2.7, 1.2, -4.7], [.75, 1.6, -4.28], 46]]);
    else M.camara(t, [[k.c8, [-2.4, 1.25, -3.9], [.75, 1.55, -3.9], 46], [k.creo + .3, [-3.0, 1.15, -3.8], [.75, 1.72, -3.9], 48], [k.c9 + .1, [-3.15, 1.15, -3.8], [.75, 1.74, -3.9], 48]]);
    const q = tramo(t, k.c7 + .22, k.c7 + .45) * (1 - tramo(t, k.c8 - .1, k.c8)); E.pregunta.style.opacity = clamp(q * 3); M.camara; if (q > 0) { M.cam.updateMatrixWorld(); M.anclar(E.pregunta, V(.75, 1.9, -4.35), 25, -62); E.pregunta.style.transform += ` scale(${rebote(q)})`; }
  } else { // ===== 9-10: el dedo mueve el sol; un ladrillo =====
    const f = tramo(t, k.c10 + .25, k.c10 + .75); E.arco.visible = t < k.c10 + .5; E.tubo.material.opacity = 1; E.mano.visible = E.arco.visible; U.cielo.disco.value = f; villa.corte('maqueta'); E.techo.visible = false; E.solar.visible = f > 0;
    if (f > 0) { for (const {m, op} of villaMats) { m.transparent = true; m.opacity = lerp(op, op * .42, suave(f)); m.depthWrite = true; } E.lineas.visible = true; E.lineas.children.forEach(l => l.material.opacity = .85 * f); villa.corte('entera'); }
    M.camara(t, [[k.c9, [-7, 12.5, 14], [3.6, 2.6, -6.8], 54], [k.c10, [-10, 13, 12], [3.6, 2.6, -6.8], 54], [k.c10 + .85, [10.4, .75, 7.9], [4.4, .8, 2.3], 62], [k.ladrillo, [9.7, .52, 7.2], [3.75, .5, 1.75], 62], [k.fin + .3, [9.4, .47, 6.92], [3.5, .47, 1.5], 62]]);
    const c = k.ladrillo + .1, cae = tramo(t, c - .32, c), reb = t > c ? Math.abs(Math.sin((t - c) * 15)) * .05 * Math.exp(-(t - c) * 9) : 0; E.ladrillo.visible = cae > 0; E.ladrillo.scale.setScalar(1.25); E.ladrillo.position.set(8.25, lerp(2.4, E.yLad, cae * cae) + reb, 5.78); E.ladrillo.rotation.set(0, .5 + (1 - cae) * 2, (1 - cae) * 1.2); polvo(V(8.25, 0, 5.78), c, .5); M.sacudir(t, c, .035, .35); brillo = .6 * f;
  }
  // ---- arco, bola y mano ----
  const s = ambiente(M, h, gris);
  if (E.arco.visible) { const p = E.enArco(h); E.bola.position.copy(p); E.halo.position.copy(p); const v = CENTRO.clone().sub(p); E.radio.position.copy(p).addScaledVector(v, .5); E.radio.scale.y = v.length(); E.radio.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); if (E.mano.visible) { const ll = 1 - sale(tramo(t, k.c9 - .1, k.c9 + .22)) + 1.6 * entra(tramo(t, k.c10 + .05, k.c10 + .5)); E.mano.position.copy(p).add(V(-.2 - ll * 3, .5 + ll * 6, ll * 5)); E.mano.scale.setScalar(1.7); E.mano.lookAt(E.mano.position.clone().add(V(18, -4, -4))); E.mano.rotateZ(.55); } E.arco.children.forEach(o => { if (o.userData.h) o.scale.setScalar(o.userData.h <= h ? 1.25 : 1); }); }
  cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); E.cielo.position.copy(cam.position);
  const ps = cam.position.clone().addScaledVector(s.dir, 100); if (E.mano.visible) { const e = E.numH[0].el, m = Math.floor(h * 60 + .01); e.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; M.anclar(e, E.bola.position, 0, 8); { const x = parseFloat(e.style.left); e.style.left = x + lerp(-88, 88, suave(1 - tramo(x, 390, 410))) + 'px'; } e.style.opacity = tramo(t, k.c9 + .05, k.c9 + .15) * (1 - tramo(t, k.c10, k.c10 + .14)); }
  if (brillo && s.elev > -3) { const ok = M.anclar(E.brillo, ps); if (ok) E.brillo.style.opacity = brillo * tramo(s.elev, -3, 2) * (1 - tramo(s.elev, 14, 34) * .6); }
}
