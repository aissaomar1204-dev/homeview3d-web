// Motor 3D de los reels: carga la villa de ejemplo, luz, personas, subtítulos y cierre.
// Cada reel trae escena.js con: export async function preparar(M) {...}  y  export function render(t, M) {...}
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- utilidades deterministas ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const tramo = (t, a, b) => clamp((t - a) / (b - a));           // 0..1 lineal entre dos instantes
export const suave = k => k * k * (3 - 2 * k);
export const sale = k => 1 - Math.pow(1 - k, 3);                       // arranca rápido, frena
export const entra = k => k * k * k;                                   // arranca lento, acelera
export const rebote = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
export function azar(semilla = 1) { let s = semilla >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let r = Math.imul(s ^ s >>> 15, 1 | s); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
const V = (x, y, z) => new T.Vector3(x, y, z);

// Cámara por claves: [[t, [x,y,z], [mirax,miray,miraz], fov], ...] con Catmull-Rom suave entre claves
export function camara(cam, t, claves) {
  let i = 0; while (i < claves.length - 2 && t >= claves[i + 1][0]) i++;
  const a = claves[i], b = claves[Math.min(i + 1, claves.length - 1)], k = suave(tramo(t, a[0], Math.max(b[0], a[0] + 1e-4)));
  const p = V(...a[1]).lerp(V(...b[1]), k), m = V(...a[2]).lerp(V(...b[2]), k);
  cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(m); cam.fov = lerp(a[3] ?? 40, b[3] ?? 40, k); cam.updateProjectionMatrix();
}
export function sacudir(cam, t, t0, fuerza = .12, dur = .5) { // golpe de cámara, tras camara()
  const k = t - t0; if (k < 0 || k > dur) return; const e = fuerza * Math.pow(1 - k / dur, 2);
  cam.position.x += Math.sin(k * 71) * e; cam.position.y += Math.sin(k * 97 + 1) * e; cam.rotation.z += Math.sin(k * 83) * e * .12;
}

// Sol real de Mijas (36,6 N, 4,6 O). dia = día del año (172 = 21 de junio), hora = hora oficial de verano.
// Devuelve dirección hacia el sol en ejes del modelo (norte = -z, este = +x, terraza al oeste = -x).
export function posSol(hora, dia = 172) {
  const r = Math.PI / 180, lat = 36.6 * r, dec = 23.44 * r * Math.sin(2 * Math.PI * (284 + dia) / 365);
  const B = 2 * Math.PI * (dia - 81) / 364, ecu = (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60;
  const H = ((hora - 2) - 4.6 / 15 + ecu - 12) * 15 * r;
  const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const e = -Math.cos(dec) * Math.sin(H), n = Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.sin(lat) * Math.cos(H);
  return {dir: V(e, Math.sin(el), -n).normalize(), elev: el / r};
}

// ---------- villa ----------
const ESTRUCTURA = /^(Pared|Suelo|Porcelanico|Aluminio|Vidrio|Base_Maqueta|Corte|Albardilla|Cesped|Hueco|Escalera|Blanco_Mate|Terrazo)/;
const SUELO = /^(Suelo|Porcelanico_Blanco|Cesped)/;

function componentes(mesh) { // separa una malla en piezas sueltas, en coordenadas de mundo
  let g = mesh.geometry.clone();
  for (const n of Object.keys(g.attributes)) { const a = g.attributes[n]; if (a.isInterleavedBufferAttribute || a.normalized || !(a.array instanceof Float32Array)) {
    const o = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) o[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(n, new T.BufferAttribute(o, a.itemSize)); } }
  g.applyMatrix4(mesh.matrixWorld); g.deleteAttribute('tangent');
  const p = g.attributes.position, ix = g.index.array, id = new Map(), rep = new Int32Array(p.count);
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; if (!id.has(k)) id.set(k, i); rep[i] = id.get(k); }
  const pa = Int32Array.from({length: p.count}, (_, i) => i), f = x => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
  for (let i = 0; i < ix.length; i += 3) { const a = f(rep[ix[i]]); pa[f(rep[ix[i + 1]])] = a; pa[f(rep[ix[i + 2]])] = a; }
  const gr = new Map(); for (let i = 0; i < ix.length; i += 3) { const r = f(rep[ix[i]]); (gr.get(r) ?? gr.set(r, []).get(r)).push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...gr.values()].map(tri => { const caja = new T.Box3(); for (const i of tri) caja.expandByPoint(V(p.getX(i), p.getY(i), p.getZ(i))); return {g, tri, mat: mesh.material, caja}; });
}
function geoDe(partes, centro) { // junta piezas del mismo material en una geometría centrada
  const gs = partes.map(({g, tri}) => { const n = new T.BufferGeometry(), m = new Map(), idx = []; for (const i of tri) { if (!m.has(i)) m.set(i, m.size); idx.push(m.get(i)); }
    for (const a of ['position', 'normal', 'uv']) { const s = g.attributes[a], z = s?.itemSize ?? 2, o = new Float32Array(m.size * z); if (s) for (const [v, w] of m) for (let j = 0; j < z; j++) o[w * z + j] = s.getComponent(v, j); n.setAttribute(a, new T.BufferAttribute(o, z)); }
    n.setIndex(idx); return n; });
  const g = gs.length > 1 ? mergeGeometries(gs) : gs[0]; g.translate(-centro.x, -centro.y, -centro.z); return g;
}

async function cargarVilla(url) {
  const src = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene; src.updateMatrixWorld(true);
  const raiz = new T.Group(), estructura = new T.Group(), muebles = new T.Group(); raiz.add(estructura, muebles);
  const piezas = [], mats = {};
  const matSimple = m => mats[m.name] ??= Object.assign(new T.MeshStandardMaterial({color: m.color, map: m.map, roughness: Math.max(.35, m.roughness), metalness: m.metalness * .6, normalMap: m.normalMap, transparent: m.transparent, opacity: m.opacity, side: m.side}), {name: m.name});
  const porTipo = {};
  src.traverse(o => { if (!o.isMesh) return; o.material = matSimple(o.material); const n = o.material.name;
    if (!ESTRUCTURA.test(n)) { piezas.push(...componentes(o)); return; }
    const g = o.geometry.clone(), m = new T.Mesh(g, o.material); m.applyMatrix4(o.matrixWorld); m.name = n; m.castShadow = !/^Vidrio/.test(n); m.receiveShadow = true;
    m.userData.tipo = SUELO.test(n) ? 'suelo' : /^Corte/.test(n) ? 'corte' : /_Alto$/.test(n) ? 'alto' : /^Base|^Hueco/.test(n) ? 'base' : 'bajo';
    (porTipo[m.userData.tipo] ??= []).push(m); estructura.add(m); });
  // muebles: piezas que se tocan (3 cm) forman un objeto; las alfombras van aparte para no unirlo todo
  // lacado blanco grande (puertas, rodapiés, armarios, baldas) y barras de ducha: se quedan con la estructura
  const fijas = []; for (let i = piezas.length - 1; i >= 0; i--) { const p = piezas[i], q = p.caja.getSize(V()); if (/^(Lacado_Blanco|Cromo|Vidrio)/.test(p.mat.name) && (Math.max(q.x, q.y, q.z) > .9 || p.caja.max.y < .1 || p.caja.min.y > 1.14) || /_Alto$/.test(p.mat.name) && /^(Antracita|Metal_Negro)/.test(p.mat.name) || /^Antracita$/.test(p.mat.name) && q.y > 2) { fijas.push(p); piezas.splice(i, 1); } }
  const porMat = new Map(); fijas.forEach(p => { const k = p.mat.name + (p.caja.min.y > 1.1 ? '|alto' : '|bajo'); (porMat.get(k) ?? porMat.set(k, []).get(k)).push(p); });
  for (const [k, ps] of porMat) { const m = new T.Mesh(geoDe(ps, V(0, 0, 0)), ps[0].mat); m.name = k.split('|')[0]; m.castShadow = m.receiveShadow = true; m.userData.tipo = k.endsWith('alto') ? 'alto' : 'bajo'; (porTipo[m.userData.tipo] ??= []).push(m); estructura.add(m); }
  const pa = piezas.map((_, i) => i), f = x => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
  const cajas = piezas.map(p => p.caja.clone().expandByScalar(.03)), alf = piezas.map(p => /Alfombra/.test(p.mat.name));
  for (let i = 0; i < piezas.length; i++) for (let j = i + 1; j < piezas.length; j++) if (!alf[i] && !alf[j] && f(i) !== f(j) && cajas[i].intersectsBox(cajas[j])) pa[f(j)] = f(i);
  const gr = new Map(); piezas.forEach((p, i) => (gr.get(f(i)) ?? gr.set(f(i), []).get(f(i))).push(p));
  const lista = [...gr.values()].map(ps => {
    const caja = new T.Box3(); ps.forEach(p => caja.union(p.caja)); const c = caja.getCenter(V()), o = new T.Group(); o.position.copy(c);
    const pm = new Map(); ps.forEach(p => (pm.get(p.mat) ?? pm.set(p.mat, []).get(p.mat)).push(p));
    for (const [mat, q] of pm) { const m = new T.Mesh(geoDe(q, c), mat); m.castShadow = m.receiveShadow = true; o.add(m); }
    o.userData = {casa: c.clone(), tam: caja.getSize(V()), caja, mats: [...pm.keys()].map(m => m.name)}; muebles.add(o); return o; });
  lista.sort((a, b) => b.userData.tam.lengthSq() - a.userData.tam.lengthSq()); lista.forEach((o, i) => { o.name = 'm' + i; });
  // el mueble más grande cuyo centro cae cerca de un punto (x, z)
  const cerca = (x, z, r = 1.2) => lista.filter(o => Math.hypot(o.userData.casa.x - x, o.userData.casa.z - z) < r).sort((a, b) => b.userData.tam.length() - a.userData.tam.length())[0];
  return {raiz, estructura, muebles, lista, cerca, mats, porTipo, centro: V(4.55, 1, -7.02),
    // 'entera' = muros a 2,60; 'maqueta' = muros cortados a 1,15 (se ve el interior desde arriba)
    corte(modo) { const e = modo === 'entera'; (porTipo.alto ?? []).forEach(m => m.visible = e); (porTipo.corte ?? []).forEach(m => m.visible = !e); },
    colocar() { for (const o of lista) { o.position.copy(o.userData.casa); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.visible = true; } },
  };
}

// ---------- personas (maniquíes lisos) ----------
// pose: 'pie' | 'anda' | 'sentada' | 'tumbada'. Origen: pies en y=0 ('pie','anda'); asiento en y=0 ('sentada'); espalda en y=0 y cabeza hacia -z ('tumbada').
export function persona({color = '#1F5F9E', piel = '#E9C9AE', pantalon = '#0E1B2B', alto = 1.72} = {}) {
  const g = new T.Group(), cuerpo = new T.Group(), M = c => new T.MeshStandardMaterial({color: c, roughness: .75}), mc = M(color), mp = M(piel), mt = M(pantalon), ms = M('#ffffff');
  const cap = (r, l, m) => { const x = new T.Mesh(new T.CapsuleGeometry(r, l, 6, 16), m); x.castShadow = x.receiveShadow = true; return x; };
  const tronco = cap(.155, .30, mc); tronco.scale.set(1.12, 1, .78); tronco.position.y = .30; cuerpo.add(tronco);
  const cadera = cap(.14, .06, mt); cadera.scale.set(1.1, 1, .85); cadera.position.y = .04; cuerpo.add(cadera);
  const cuello = cap(.05, .08, mp); cuello.position.y = .60; cuerpo.add(cuello);
  const cabeza = new T.Group(); cabeza.position.y = .77; const cr = new T.Mesh(new T.SphereGeometry(.112, 24, 18), mp); cr.scale.y = 1.18; cr.castShadow = true; cabeza.add(cr);
  const pelo = new T.Mesh(new T.SphereGeometry(.12, 24, 18, 0, Math.PI * 2, 0, Math.PI * .52), mt); pelo.scale.y = 1.15; pelo.rotation.x = -.28; pelo.position.y = .012; pelo.castShadow = true; cabeza.add(pelo); cuerpo.add(cabeza);
  const miembro = (l1, l2, r, m1, m2, pie) => { const a = new T.Group(), b = new T.Group(), s1 = cap(r, l1 - r, m1), s2 = cap(r * .85, l2 - r, m2); s1.position.y = -l1 / 2; s2.position.y = -l2 / 2; b.position.y = -l1; a.add(s1, b); b.add(s2);
    const e = pie ? cap(.045, .13, ms) : new T.Mesh(new T.SphereGeometry(.05, 14, 10), mp); e.castShadow = true; if (pie) { e.rotation.x = Math.PI / 2; e.position.set(0, -l2 - .01, .06); } else e.position.y = -l2 - .03; b.add(e); return {a, b}; };
  const pi = miembro(.42, .42, .075, mt, mt, true), pd = miembro(.42, .42, .075, mt, mt, true), bi = miembro(.28, .25, .048, mc, mp), bd = miembro(.28, .25, .048, mc, mp);
  pi.a.position.set(-.09, 0, 0); pd.a.position.set(.09, 0, 0); bi.a.position.set(-.215, .50, 0); bd.a.position.set(.215, .50, 0); cuerpo.add(pi.a, pd.a, bi.a, bd.a); g.add(cuerpo); g.scale.setScalar(alto / 1.80);
  g.userData = {cuerpo, cabeza, pi, pd, bi, bd, mats: [mc, mp, mt, ms]};
  g.pose = (nombre, fase = 0) => { // fase = metros andados para 'anda'; mira hacia +z
    cuerpo.rotation.set(0, 0, 0); cuerpo.position.set(0, .90, 0); for (const m of [pi, pd, bi, bd]) { m.a.rotation.set(0, 0, 0); m.b.rotation.set(0, 0, 0); } bi.a.rotation.z = -.10; bd.a.rotation.z = .10; cabeza.rotation.set(0, 0, 0);
    if (nombre === 'anda') { const w = Math.sin(fase * 4.4); pi.a.rotation.x = -w * .55; pd.a.rotation.x = w * .55; pi.b.rotation.x = .15 + Math.max(0, w) * .7; pd.b.rotation.x = .15 + Math.max(0, -w) * .7; bi.a.rotation.x = w * .5; bd.a.rotation.x = -w * .5; bi.b.rotation.x = bd.b.rotation.x = -.45; cuerpo.position.y = .885 + Math.abs(Math.cos(fase * 4.4)) * .02; }
    if (nombre === 'sentada') { cuerpo.position.y = .12; cuerpo.rotation.x = -.12; for (const p of [pi, pd]) { p.a.rotation.x = -Math.PI / 2 + .14; p.b.rotation.x = Math.PI / 2 - .05; } for (const b of [bi, bd]) { b.a.rotation.x = -.45; b.b.rotation.x = -.75; } }
    if (nombre === 'tumbada') { cuerpo.position.set(0, .13, 0); cuerpo.rotation.x = -Math.PI / 2; bi.a.rotation.z = -.22; bd.a.rotation.z = .22; }
    return g; };
  return g.pose('pie');
}

// ---------- arranque ----------
export async function arrancar(tl, escenaUrl, villaUrl) {
  const lienzo = document.getElementById('c'), r = new T.WebGLRenderer({canvas: lienzo, antialias: true, preserveDrawingBuffer: true});
  r.setPixelRatio(1); r.setSize(1080, 1920, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.5;
  const scene = new T.Scene(); scene.background = new T.Color('#D3E1EE');
  const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .30;
  const hemi = new T.HemisphereLight('#dfeaf5', '#c9a98a', .5), sol = new T.DirectionalLight('#ffedd2', 5); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .025; sol.shadow.radius = 3;
  Object.assign(sol.shadow.camera, {left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60}); scene.add(hemi, sol, sol.target);
  const cam = new T.PerspectiveCamera(40, 9 / 16, .03, 400);
  const villa = await cargarVilla(villaUrl); scene.add(villa.raiz); villa.corte('entera');
  const capa = document.getElementById('capa');
  const F = Object.fromEntries(tl.frases.map(f => [f.n, f]));
  const M = {T, V, r, scene, cam, sol, hemi, villa, tl, F, capa, persona, posSol, camara: (t, c) => camara(cam, t, c), sacudir: (t, t0, f, d) => sacudir(cam, t, t0, f, d),
    ini: n => F[n].ini, fin: n => F[n].fin, palabra: (n, i) => F[n].palabras[i].t,         // instante de la palabra i (desde 0) de la frase n
    ponerSol(dir, centro = villa.centro, dist = 25) { sol.target.position.copy(centro); sol.position.copy(centro).addScaledVector(dir.clone().normalize(), dist); sol.target.updateMatrixWorld(); },
    dom(html, estilo = '') { const d = document.createElement('div'); d.style.cssText = 'position:absolute;' + estilo; d.innerHTML = html; capa.append(d); return d; },
    chip(txt, clase = '') { const d = document.createElement('div'); d.className = 'chip ' + clase; d.textContent = txt; d.style.opacity = 0; capa.append(d); return d; },
    // coloca un elemento DOM sobre un punto 3D (en px de 540x960)
    anclar(el, p, dx = 0, dy = 0) { cam.updateMatrixWorld(); const q = p.clone().project(cam); el.style.left = (q.x * .5 + .5) * 540 + dx + 'px'; el.style.top = (-q.y * .5 + .5) * 960 + dy + 'px'; el.style.transform = 'translate(-50%,-50%)'; return q.z < 1; },
    rotulo(txt) { document.getElementById('tag').textContent = txt; },
    lineas(malla, color = '#0E1B2B', angulo = 25) { const l = new T.LineSegments(new T.EdgesGeometry(malla.geometry, angulo), new T.LineBasicMaterial({color, transparent: true})); malla.updateWorldMatrix(true, false); l.applyMatrix4(malla.matrixWorld); return l; },
    sinSub: new Set(),        // números de frase que no llevan subtítulo (se leen en grande)
  };
  M.ponerSol(V(-.55, .75, .5)); villa.lineasEstructura = c => { const g = new T.Group(); villa.estructura.children.forEach(m => { if (!/^Corte|^Vidrio/.test(m.name)) g.add(M.lineas(m, c)); }); return g; };
  const esc = await import(escenaUrl); await esc.preparar(M);
  const fr = tl.frases, c1 = fr[fr.length - 2], c2 = fr[fr.length - 1], $ = i => document.getElementById(i), sub = $('sub'), cierre = $('cierre'); let ult = null;
  await Promise.all([document.fonts.load('400 40px Gloock'), document.fonts.load('800 40px "Hanken Grotesk"'), $('c3').decode()]);
  window.M = M;
  window.dibujar = t => {
    const kc = tramo(t, c1.ini - .12, c1.ini);
    if (kc < 1) { esc.render(t, M); r.render(scene, cam); }
    // subtítulo: la frase en caja blanca, palabra a palabra, la que suena en azul
    let f = null; for (const x of fr) if (t >= x.ini - .06 && t < Math.min(x.fin + .45, (fr[fr.indexOf(x) + 1]?.ini ?? 1e9) - .06)) f = x;
    if (f && (f === c1 || f === c2 || M.sinSub.has(f.n))) f = null;
    if (f !== ult) { sub.innerHTML = f ? '<b>' + f.palabras.map(p => `<i>${p.w}</i>`).join(' ') + '</b>' : ''; ult = f; }
    if (f) { [...sub.querySelectorAll('i')].forEach((e, i) => { const p = f.palabras[i], q = f.palabras[i + 1]; e.className = t >= p.t - .04 ? (t < (q ? q.t - .04 : f.fin) ? 'ya' : 'on') : ''; }); const k = rebote(tramo(t, f.ini - .06, f.ini + .12)); sub.style.transform = `scale(${lerp(.9, 1, k)})`; }
    cierre.style.opacity = kc; const pon = (e, k) => { e.style.opacity = clamp(k * 1.6); e.style.transform = `translateY(${(1 - sale(k)) * 26}px)`; };
    pon($('c1'), tramo(t, c1.ini - .1, c1.ini + .2)); pon($('c2'), tramo(t, c2.ini - .08, c2.ini + .22)); pon($('c3'), tramo(t, c2.fin - .1, c2.fin + .3)); pon($('c4'), tramo(t, c2.fin + .1, c2.fin + .5));
  };
  window.lista = 1;
}
