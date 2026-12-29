// 3d05 · El stand: la casa cae sobre un stand de feria, la gente se lleva los caramelos y la casa acaba dentro de un móvil.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clamp, lerp, tramo, suave, sale, entra, rebote, azar} from '../motor/motor.js';

const V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
const TINTA = '#0E1B2B', AZUL = '#1F5F9E', ROJO = '#B3261E', CIELO = '#D3E1EE';
const S = {};                                    // todo lo que se construye en preparar()
const E = 28;                                    // en la cocina, 1 m real = 28 unidades (la casa mide 14 → 50 cm)

// ---------- piezas ----------
const cacheMat = {};
const mat = (c, r = .8, extra) => extra ? new T.MeshStandardMaterial({color: c, roughness: r, ...extra}) : cacheMat[c + r] ??= new T.MeshStandardMaterial({color: c, roughness: r});
const luz = c => cacheMat['l' + c] ??= new T.MeshBasicMaterial({color: c, toneMapped: false});
function malla(geo, m, x = 0, y = 0, z = 0, padre, sombra = true) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sombra; o.receiveShadow = true; padre?.add(o); return o; }
const caja = (w, h, d, c, x, y, z, padre, sombra) => malla(new T.BoxGeometry(w, h, d), typeof c === 'string' ? mat(c) : c, x, y, z, padre, sombra);
const cil = (r1, r2, h, c, x, y, z, padre, seg = 28) => malla(new T.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? mat(c) : c, x, y, z, padre);
function pintar(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const letrero = (txt, fondo, color = '#fff', w = 1024, h = 192, fuente = '400 132px Gloock') => pintar(w, h, g => { g.fillStyle = fondo; g.fillRect(0, 0, w, h); g.fillStyle = color; g.font = fuente; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 6); });
function barra(a, b, r, m, padre) { const d = b.clone().sub(a), o = malla(new T.CylinderGeometry(r, r, 1, 8), m, 0, 0, 0, padre); o.userData.pon = (a, b) => { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).add(b).multiplyScalar(.5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(l)); }; o.userData.pon(a, b); return o; }
const casitaDibujo = (g, x, y, s, c) => { g.strokeStyle = c; g.lineWidth = s * .05; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - s / 2, y); g.lineTo(x, y - s * .42); g.lineTo(x + s / 2, y); g.moveTo(x - s * .38, y - s * .08); g.lineTo(x - s * .38, y + s * .42); g.lineTo(x + s * .38, y + s * .42); g.lineTo(x + s * .38, y - s * .08); g.stroke(); };

function puesto(txt, color, w = 3.6, semilla = 1, pared = '#EDEAE3') {   // stand de feria; frente en z=0 mirando a +z
  const g = new T.Group(), r = azar(semilla);
  caja(w, .07, 3, '#C9D3DE', 0, .035, -1.5, g); caja(w, 2.6, .08, pared, 0, 1.3, -2.96, g);
  caja(.08, 2.6, 1.7, '#F4F2EE', -w / 2 + .04, 1.3, -2.12, g); caja(.08, 2.6, 1.7, '#F4F2EE', w / 2 - .04, 1.3, -2.12, g);
  for (const s of [-1, 1]) caja(.07, 2.7, .07, '#8794A3', s * (w / 2 - .06), 1.35, -.08, g);
  const lona = new T.Group(); lona.position.set(0, 2.92, -.06); caja(w, .62, .07, color, 0, 0, 0, lona); const cara = malla(new T.PlaneGeometry(w * .97, .56), mat('#fff', .8, {map: letrero(txt, color)}), 0, 0, .042, lona, false); g.add(lona);
  const pt = pintar(256, 340, (c, a, b) => { c.fillStyle = pared === '#EDEAE3' ? color : '#F4F2EE'; c.fillRect(0, 0, a, b); c.fillStyle = 'rgba(120,140,160,.18)'; c.fillRect(0, b * .62, a, b); casitaDibujo(c, a / 2, b * .4, 130, pared === '#EDEAE3' ? '#fff' : color); });
  for (const s of w > 3.7 ? [-1, 0, 1] : [-.55, .55]) malla(new T.PlaneGeometry(.95, 1.26), mat('#fff', .8, {map: pt}), s * 1.2, 1.55, -2.9, g, false);
  const mos = new T.Group(); mos.position.set(0, .07, -.42); caja(1.9, .98, .5, '#FBFAF7', 0, .49, 0, mos); caja(1.96, .05, .58, '#D9B48A', 0, 1.0, 0, mos); caja(1.9, .3, .02, color, 0, .55, .262, mos); g.add(mos);
  if (semilla < 99) { const tb = -.6 + r() * 1.2; cil(.17, .17, .05, color, tb, .72, -1.5, g); cil(.025, .025, .66, '#8794A3', tb, .37, -1.5, g); cil(.17, .19, .03, '#8794A3', tb, .09, -1.5, g); }
  g.userData = {lona, cara, mos}; return g;
}
function nave() {                                 // pabellón vacío
  const g = new T.Group(), pl = pintar(512, 512, (c, w) => { c.fillStyle = '#8F9EAE'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(14,27,43,.25)'; c.lineWidth = 5; c.strokeRect(0, 0, w, w); });
  pl.wrapS = pl.wrapT = T.RepeatWrapping; pl.repeat.set(24, 24); const s = malla(new T.PlaneGeometry(96, 96), mat('#fff', .55, {map: pl}), 0, 0, 0, g, false); s.rotation.x = -PI / 2;
  const al = malla(new T.PlaneGeometry(96, 5.4), mat('#16263A', .95), 0, .012, 4.2, g, false); al.rotation.x = -PI / 2; S.alfombra = al;
  const pm = pintar(512, 512, (c, w) => { const d = c.createLinearGradient(0, 0, 0, w); d.addColorStop(0, '#2F4D6E'); d.addColorStop(.75, '#86A3BF'); d.addColorStop(1, '#A9BFD3'); c.fillStyle = d; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(14,27,43,.10)'; for (let i = 0; i < 4; i++) c.fillRect(i * 128, 0, 5, w); }); pm.wrapS = T.RepeatWrapping; pm.repeat.set(3, 1);
  const mp = new T.MeshBasicMaterial({map: pm, toneMapped: false});
  for (const [x, z, ry] of [[0, -30, 0], [0, 36, PI], [-31, 0, PI / 2], [31, 0, -PI / 2]]) { const p = malla(new T.PlaneGeometry(100, 20), mp, x, 10, z, g, false); p.rotation.y = ry; p.receiveShadow = false; }
  const te = malla(new T.PlaneGeometry(100, 100), new T.MeshBasicMaterial({color: '#1E3248', toneMapped: false}), 0, 20, 0, g, false); te.rotation.x = PI / 2; te.receiveShadow = false;
  // cerchas y focos
  const hierro = new T.MeshBasicMaterial({color: '#6D8CAB', toneMapped: false}), piezas = []; for (let k = -3; k <= 3; k++) { const z = k * 9; for (const y of [17.4, 19]) piezas.push([[0, y, z], [62, .22, .22], 0]); for (let i = -14; i < 14; i++) piezas.push([[i * 2.15 + 1, 18.2, z], [.12, 2.4, .12], i % 2 ? .75 : -.75]); }
  const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), hierro, piezas.length), q = new T.Quaternion(); piezas.forEach(([p, e, a], i) => im.setMatrixAt(i, new T.Matrix4().compose(V(...p), q.setFromAxisAngle(V(0, 0, 1), a), V(...e)))); im.frustumCulled = false; g.add(im);
  const fo = new T.InstancedMesh(new T.CylinderGeometry(.55, .75, .35, 20), luz('#FFFDF3'), 35), M4 = new T.Matrix4(); for (let i = 0; i < 35; i++) fo.setMatrixAt(i, M4.makeTranslation((i % 7 - 3) * 8, 17, (Math.floor(i / 7) - 2) * 9)); fo.frustumCulled = false; g.add(fo);
  return g;
}
function geoCaramelo() { const b = new T.SphereGeometry(.5, 14, 10); b.scale(1.15, .8, .8); const a = new T.ConeGeometry(.42, .5, 10, 1); a.rotateZ(PI / 2); a.translate(.72, 0, 0); a.scale(1, 1, .45); const c = a.clone(); c.rotateY(PI); return mergeGeometries([b, a, c]); }
const COLS = ['#D8342A', '#2C7BC9', '#F2B632', '#FFFFFF', '#D8342A', '#3C9A63'].map(c => new T.Color(c));
function caramelos(n, tam) { const m = new T.InstancedMesh(S.gCar, S.mCar, n); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.tam = tam; for (let i = 0; i < n; i++) m.setColorAt(i, COLS[i % 6]); return m; }
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler();
const ponI = (im, i, p, rx, ry, rz, s) => im.setMatrixAt(i, _m.compose(p, _q.setFromEuler(_e.set(rx, ry, rz)), typeof s === 'number' ? V(s, s, s) : s));

function movil() {                                // móvil de 5,2 x 10,6; pantalla = hueco en z=0 mirando a +z
  const g = new T.Group(), rr = (w, h, r, C = T.Shape) => { const s = new C(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; };
  const s = rr(5.2, 10.6, .78); s.holes.push(rr(4.72, 10.12, .56, T.Path));
  const cuerpo = malla(new T.ExtrudeGeometry(s, {depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3, curveSegments: 14}), mat('#121C28', .28, {metalness: .55}), 0, 0, -.5, g);
  const fondo = pintar(256, 512, (c, w, h) => { const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#BBD3E8'); d.addColorStop(1, '#EEF4F9'); c.fillStyle = d; c.fillRect(0, 0, w, h); });
  S.mPant = new T.MeshBasicMaterial({map: fondo, side: T.BackSide, toneMapped: false});
  const hueco = malla(new T.BoxGeometry(4.78, 10.18, 1), S.mPant, 0, 0, -.5, g, false); hueco.receiveShadow = false;
  const isla = malla(new T.CapsuleGeometry(.14, .75, 6, 14), luz('#070C12'), 0, 4.62, .02, g, false); isla.rotation.z = PI / 2;
  const luzP = malla(new T.ShapeGeometry(rr(4.72, 10.12, .56)), new T.MeshBasicMaterial({color: '#fff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false}), 0, 0, .03, g, false);
  for (const [y, h] of [[2.3, 1.1], [.6, .7]]) caja(.07, h, .2, '#2A3745', 2.66, y, -.25, g);
  g.userData = {hueco, luzP, cuerpo}; return g;
}
function mano(color) {                            // origen = punta de los dedos; el brazo sube por +y
  const g = new T.Group(), p = mat('#E9C9AE', .7), c = mat(color, .8), cap = (r, l, m, x, y, z, rx = 0, rz = 0) => { const o = malla(new T.CapsuleGeometry(r, l, 8, 24), m, x, y, z, g); o.rotation.set(rx, 0, rz); return o; };
  for (let i = 0; i < 4; i++) cap(.0095, .055, p, (i - 1.5) * .021, .035 + Math.abs(i - 1.4) * .004, .012, -.25); cap(.011, .045, p, .048, .07, .012, -.2, -.7);
  const pa = cap(.036, .035, p, 0, .10, 0); pa.scale.set(1.15, 1, .6); cap(.026, .08, p, 0, .17, 0); cap(.044, .55, c, 0, .52, 0); return g;
}

// brazo de una persona hacia un punto (en metros de su «cuerpo»)
function alcanza(pers, lado, obj) {
  const b = pers.userData[lado], l1 = .28, l2 = .28, d = obj.clone().sub(b.a.position), L = clamp(d.length(), .12, .555);
  const f = PI - Math.acos(clamp((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2), -1, 1)); b.b.rotation.set(-f, 0, 0);
  b.a.quaternion.setFromUnitVectors(V(0, -l1 - l2 * Math.cos(f), l2 * Math.sin(f)).normalize(), d.normalize());
}
const enCuerpo = (p, mundo) => { p.updateWorldMatrix(true, true); return p.userData.cuerpo.worldToLocal(mundo.clone()); };

// ---------- succión: cada vértice viaja a su sitio dentro del móvil, primero lo más cercano ----------
const G = {gOn: {value: 0}, gK: {value: 0}, gA: {value: new T.Matrix4()}, gF: {value: new T.Matrix4()}, gFi: {value: new T.Matrix4()}, gT: {value: 1.5}, gL: {value: 0}, gMin: {value: 0}, gMax: {value: 1}};
function genio(m) { m.onBeforeCompile = s => { Object.assign(s.uniforms, G);
  s.vertexShader = 'uniform float gOn,gK,gT,gL,gMin,gMax;uniform mat4 gA,gF,gFi;vec4 gW;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  if(gOn>.5){ vec4 w=modelMatrix*vec4(transformed,1.); vec3 a=(gF*w).xyz,b=(gF*(gA*w)).xyz; float n=clamp((length(a)-gMin)/(gMax-gMin),0.,1.), k=clamp(gK*1.75-.75*n,0.,1.);
    float kl=smoothstep(0.,1.,min(k/.78,1.)), kz=k*k*(.35+.65*k); if(gL>.5){kl=pow(k,2.2);kz=pow(k,1.25);} vec3 p=vec3(mix(a.xy,b.xy,kl),mix(a.z,b.z,kz));
    float g=gT*sin(3.14159*k)*k; p.xy=mat2(cos(g),sin(g),-sin(g),cos(g))*p.xy; p.xy*=1.-.35*(1.-gL)*sin(3.14159*min(k*1.05,1.)); gW=gFi*vec4(p,1.);
    mvPosition=viewMatrix*gW; gl_Position=projectionMatrix*mvPosition; }`).replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
  #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  if(gOn>.5) worldPosition=gW;
  #endif`); }; m.customProgramCacheKey = () => 'genio' + m.type; }

// parte los triángulos grandes para que la estructura se doble con suavidad (y quita la cara de arriba de la peana)
function trocear(m, lim = .9) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, at = ['position', 'normal', 'uv'].filter(k => g.attributes[k]), sal = Object.fromEntries(at.map(k => [k, []])); m.updateWorldMatrix(true, false); const e = V(0, 0, 0).setFromMatrixScale(m.matrixWorld).x;
  const lee = i => at.map(k => { const a = g.attributes[k]; return Array.from({length: a.itemSize}, (_, j) => a.getComponent(i, j)); }), med = (a, b) => a.map((v, k) => v.map((x, j) => (x + b[k][j]) / 2)), d = (a, b) => Math.hypot(...a[0].map((x, j) => x - b[0][j])) * e;
  const pila = []; for (let i = 0; i < g.attributes.position.count; i += 3) pila.push([lee(i), lee(i + 1), lee(i + 2)]);
  while (pila.length) { const [a, b, c] = pila.pop(); if (m.name === 'Base_Maqueta' && a[0][1] > -.03 / e && b[0][1] > -.03 / e && c[0][1] > -.03 / e) continue; const l = [d(a, b), d(b, c), d(c, a)], x = Math.max(...l);
    if (x > lim) { if (l[0] === x) { const q = med(a, b); pila.push([a, q, c], [q, b, c]); } else if (l[1] === x) { const q = med(b, c); pila.push([a, b, q], [a, q, c]); } else { const q = med(c, a); pila.push([a, b, q], [q, b, c]); } } else for (const v of [a, b, c]) at.forEach((k, j) => sal[k].push(...v[j])); }
  const n = new T.BufferGeometry(); at.forEach(k => n.setAttribute(k, new T.Float32BufferAttribute(sal[k], g.attributes[k].itemSize))); m.geometry = n;
}

export async function preparar(M) {
  M.villa.estructura.children.forEach(m => trocear(m));
  M.r.toneMappingExposure = 1.24;
  await Promise.all([document.fonts.load('400 40px Gloock'), document.fonts.load('800 40px "Hanken Grotesk"')]);
  // la toma dice «cuatro» 1,2 s más tarde de lo que marca palabras.json (hay un silencio antes): se corrige el subtítulo
  const T4 = S.T4 = M.fin(2) - .52; M.F[2].palabras[3].t = T4; S.tCae = T4 + .13; S.tImp = S.tCae + .7;
  const sc = M.scene; S.gCar = geoCaramelo(); S.mCar = new T.MeshStandardMaterial({color: '#fff', roughness: .3});
  Object.values(M.villa.mats).forEach(genio); S.prof = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking}); genio(S.prof);
  // casa: origen en el centro del suelo
  const casa = S.casa = new T.Group(); M.villa.raiz.position.set(-4.55, 0, 7.02); casa.add(M.villa.raiz); sc.add(casa);
  S.vigas = new T.Group(); for (const x of [-3.2, -1.1, 1.1, 3.2]) caja(.22, .2, 11.6, '#5B5148', x, -.70, 0, S.vigas); for (let i = 0; i < 6; i++) caja(7.0, .14, .18, '#6B6056', 0, -.67, -5.4 + i * 2.16, S.vigas); casa.add(S.vigas);
  S.mv = []; M.villa.raiz.traverse(o => { if (o.isMesh) { o.customDepthMaterial = S.prof; S.mv.push(o); } });
  S.nave = nave(); sc.add(S.nave);

  // --- feria
  const fe = S.feria = new T.Group(); sc.add(fe);
  S.central = puesto('TU STAND', AZUL, 4, 3, '#1D3E60'); S.izq = puesto('PISOS', '#C98A2B', 3.6, 5); S.der = puesto('CHALETS', '#3F7D5C', 3.6, 8); S.izq.position.x = -4.6; S.der.position.x = 4.6; fe.add(S.central, S.izq, S.der);
  S.lona = S.central.userData.lona;
  [['ÁTICOS', '#8A4B6B', -9.2, 0], ['ADOSADOS', '#C75B39', 9.2, 0], ['DÚPLEX', '#486A8C', -9.2, -10.5], ['PLAYA', '#2F8F9A', -4.6, -10.5], ['BAJOS', '#B3532E', 0, -10.5], ['GOLF', '#4C7A3F', 4.6, -10.5], ['LOFTS', '#6A5A8C', 9.2, -10.5], ['PISOS', '#C98A2B', -13.8, 0], ['CASAS', '#486A8C', 13.8, 0]].forEach(([t, c, x, z], i) => { const p = puesto(t, c, 3.6, 20 + i); p.position.set(x, 0, z); fe.add(p); });
  S.frente = new T.Group(); [['PISOS', '#C98A2B'], ['PLAYA', '#2F8F9A'], ['ÁTICOS', '#8A4B6B'], ['GOLF', '#4C7A3F'], ['LOFTS', '#6A5A8C']].forEach(([t, c], i) => { const p = puesto(t, c, 3.6, 40 + i); p.position.set((i - 2) * 4.6, 0, 9.5); p.rotation.y = PI; S.frente.add(p); }); sc.add(S.frente);
  S.heroe = M.persona({color: ROJO, pantalon: '#22324A'}); sc.add(S.heroe);
  S.gente = [['#E0A33A', -6.2, 3.4, 2.2], ['#3F7D5C', -7.3, 3.9, 1.9], ['#8A4B6B', 7.6, 3.6, -2], ['#F4F2EE', 8.6, 4.6, -2.3], ['#C75B39', -9.6, 6, 2.3], ['#486A8C', 10.4, 5.6, -2.2]].map(([c, x, z, ry], i) => { const p = M.persona({color: c, alto: 1.62 + (i * 37 % 5) * .05}); p.position.set(x, 0, z); p.userData.b = [x, z, ry]; sc.add(p); return p; });
  // cables y gancho
  S.cables = [[-4.47, 6.9, 1.05], [4.47, 6.9, 2.6], [4.47, -5.6, 2.6], [-4.47, -5.6, 2.6]].map(([x, z, y]) => { const o = barra(V(x, 2.6, z), V(0, 7, 0), .045, mat('#1B2836', .4), sc); o.userData.e = V(x, y, z); return o; });
  S.gancho = new T.Group(); cil(.3, .3, .7, '#E0A33A', 0, .35, 0, S.gancho); cil(.07, .07, 12, '#1B2836', 0, 6.5, 0, S.gancho); sc.add(S.gancho);
  // cotas
  const cota = (l, c, g) => { const m = luz(c), q = new T.Group(); caja(l, g, g, m, 0, 0, 0, q, false); for (const s of [-1, 1]) { caja(g, g * 9, g, m, s * l / 2, 0, 0, q, false); } q.children.forEach(o => o.receiveShadow = false); return q; };
  S.cota14 = cota(14.05, TINTA, .1); S.cota14.rotation.y = PI / 2; S.cota14.position.set(-5.35, -.3, 0); casa.add(S.cota14);
  S.cota4 = cota(4, ROJO, .055); S.cota4.position.set(0, .32, .5); sc.add(S.cota4);
  S.ch14 = M.chip('14 m'); S.ch14.style.cssText += 'font-size:40px;padding:14px 24px 15px;background:#0E1B2B;color:#fff'; S.ch4 = M.chip('4 m', 'mal'); S.ch4.style.fontSize = '40px'; S.ch4.style.padding = '13px 24px 15px';
  S.ch10 = M.chip('Sobran 10 m', 'mal'); S.ch10.style.fontSize = '34px';
  // polvo
  const px = pintar(128, 128, c => { const d = c.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, 'rgba(255,255,255,.85)'); d.addColorStop(.5, 'rgba(255,255,255,.38)'); d.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = d; c.fillRect(0, 0, 128, 128); });
  const r = azar(77); S.polvo = Array.from({length: 46}, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({map: px, color: i % 3 ? '#DAD5CC' : '#C2C6CB', transparent: true, depthWrite: false, toneMapped: false})); const a = i / 46 * PI * 2 + r() * .2; s.userData = {a, v: 2.2 + r() * 3.6, s: 1.5 + r() * 2.2, h: .3 + r() * 1.5, g: r() * 6}; sc.add(s); return s; });
  // folletos y astillas que vuelan
  const fol = pintar(128, 180, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = AZUL; c.fillRect(0, 0, w, 84); casitaDibujo(c, 64, 46, 58, '#fff'); c.fillStyle = '#A9B6C4'; for (let i = 0; i < 5; i++) c.fillRect(12, 100 + i * 14, i % 2 ? 78 : 104, 5); });
  S.vuelo = new T.InstancedMesh(new T.BoxGeometry(.24, .008, .34), mat('#fff', .7, {map: fol}), 90); S.asti = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat('#fff', .8, {}), 60); for (let i = 0; i < 60; i++) S.asti.setColorAt(i, new T.Color(['#F4F2EE', AZUL, '#D9B48A', '#C98A2B', '#3F7D5C'][i % 5]));
  for (const o of [S.vuelo, S.asti]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; sc.add(o); }
  const lanza = (s, n, f) => { const r = azar(s); return Array.from({length: n}, () => f(r)); };
  S.dV = lanza(5, 90, r => { const x = r() * 9 - 4.5; return {p: V(x, .4, 1 + r() * 3), v: V(x * .7 + (r() - .5) * 5, 5 + r() * 7, 2.5 + r() * 6), g: V(r() * 9, r() * 9, r() * 9), a: V(r() * 6, r() * 6, r() * 6), f: r() * 6}; });
  S.dA = lanza(9, 60, r => { const x = r() * 13 - 6.5; return {p: V(x, .3, 2.6 + r() * 1.6), v: V(x * .45 + (r() - .5) * 4, 2 + r() * 5.5, 2 + r() * 4.5), g: V(r() * 14, r() * 14, r() * 14), a: V(r() * 6, r() * 6, r() * 6), s: V(.12 + r() * .75, .04 + r() * .04, .08 + r() * .28)}; });

  // --- mostrador ordenado
  const mo = S.most = new T.Group(); sc.add(mo); S.puesto2 = puesto('TU STAND', AZUL, 4, 99, '#1D3E60'); for (let i = 0; i < 9; i++) caja(.3, .05 + (i * 7 % 3) * .02, .22, ['#D9B48A', '#C98A2B', AZUL, '#F4F2EE'][i % 4], -.72 + (i % 5) * .36, .48 + Math.floor(i / 5) * .10, -.80, mo); caja(1.88, .03, .34, '#D9B48A', 0, .42, -.83, mo); mo.add(S.puesto2); const Y = S.Y = 1.095;
  S.maq = new T.Group(); const bl = mat('#F7F5F0', .85), clon = M.villa.raiz.clone(); clon.traverse(o => { if (o.isMesh) { o.material = /^Vidrio/.test(o.name) ? mat('#BFD6E8', .3) : bl; o.customDepthMaterial = undefined; } }); clon.position.set(-4.55, .6, 7.02);
  const cm = new T.Group(); cm.add(clon); cm.scale.setScalar(1 / 27); cm.position.y = .03; cm.rotation.y = 1.15; S.maq.add(cm); caja(.6, .03, .44, '#D9B48A', 0, .015, 0, S.maq); mo.add(S.maq); S.clon = clon;
  S.fol = new T.Group(); const pf = pintar(420, 600, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = AZUL; c.fillRect(0, 0, w, 330); casitaDibujo(c, 210, 170, 190, '#fff'); c.fillStyle = TINTA; c.font = '400 58px Gloock'; c.textAlign = 'center'; c.fillText('Tu casa', 210, 412); c.fillStyle = '#A9B6C4'; for (let i = 0; i < 4; i++) c.fillRect(60, 455 + i * 28, i % 2 ? 230 : 300, 9); });
  const pd = pintar(210, 300, (c, w, h) => { c.fillStyle = AZUL; c.fillRect(0, 0, w, h); casitaDibujo(c, 105, 140, 90, '#fff'); }); for (const [x, ry] of [[-.098, .5], [.098, -.5]]) { const h = caja(.21, .3, .004, mat('#fff', .6), x * .93, .15, 0, S.fol); h.rotation.y = ry; const c = malla(new T.PlaneGeometry(.205, .295), mat('#fff', .6, {map: pf}), 0, 0, .0035, h, false); const c2 = malla(new T.PlaneGeometry(.209, .299), mat('#fff', .6, {map: pd}), 0, 0, -.0045, h, false); c2.rotation.y = PI; }
  for (let i = 0; i < 6; i++) { const h = caja(.15, .004, .21, mat('#fff', .6), .0, .003 + i * .005, .15, S.fol); if (i === 5) { const c = malla(new T.PlaneGeometry(.148, .208), mat('#fff', .6, {map: pf}), 0, .0026, 0, h, false); c.rotation.x = -PI / 2; } h.rotation.y = (i * 37 % 5 - 2) * .05; } mo.add(S.fol);
  S.bol = new T.Group(); const per = [[0, 0], [.055, 0], [.06, .012], [.10, .035], [.135, .075], [.15, .12], [.143, .122], [.125, .08], [.09, .045], [0, .028]].map(([x, y]) => new T.Vector2(x, y)); malla(new T.LatheGeometry(per, 48), mat('#2A6CAF', .25, {side: T.DoubleSide}), 0, 0, 0, S.bol); mo.add(S.bol);
  S.mont = caramelos(64, .042); S.bol.add(S.mont); const rm = azar(21); S.pm = Array.from({length: 64}, (_, i) => { const n = i < 22 ? 0 : i < 46 ? 1 : i < 58 ? 2 : 3, R = [.05, .08, .065, .025][n], a = i * 2.4, q = Math.sqrt(rm()) * R; return {p: V(Math.cos(a) * q, [.055, .095, .132, .16][n] + rm() * .012, Math.sin(a) * q), a: [rm() * 6, rm() * 6, rm() * 6]}; });
  S.fila = [['#E0A33A', 1.7], ['#3F7D5C', 1.78], ['#8A4B6B', 1.62], ['#C75B39', 1.74], ['#486A8C', 1.68], ['#D9D4C8', 1.8], ['#2F8F9A', 1.66]].map(([c, a]) => { const p = M.persona({color: c, alto: a, pantalon: '#26364A'}); mo.add(p); const k = new T.Mesh(S.gCar, mat(a > 1.7 ? '#D8342A' : '#F2B632', .3)); k.scale.setScalar(.055); k.position.set(0, -.34, .02); p.userData.bi.b.add(k); p.userData.car = k; return p; });
  S.lluvia = caramelos(150, .042); mo.add(S.lluvia); const rl = azar(31); S.dL = Array.from({length: 150}, () => { const a = rl() * 6.28, q = rl(); return {v: V(Math.cos(a) * (.15 + q * 1.05), 1.3 + rl() * 2.3, Math.sin(a) * (.15 + q * 1.0)), g: [rl() * 14, rl() * 14, rl() * 14], d: rl() * .14}; });
  S.manos = [['#E0A33A', .5], ['#3F7D5C', 1.7], ['#8A4B6B', 2.75], ['#C75B39', 3.9], ['#486A8C', 5.4]].map(([c, a]) => { const h = mano(c); h.userData.a = a; mo.add(h); return h; });

  // --- móvil
  S.mov = movil(); sc.add(S.mov); S.vis = M.persona({color: '#E0A33A', pantalon: '#26364A', alto: 1.74}); sc.add(S.vis);

  // --- cocina de la visita (en metros; se escala x28). Origen: tablero de la mesa
  const co = S.coc = new T.Group(); co.scale.setScalar(E); co.position.y = -.6; sc.add(co);
  const veta = (a, b, n = 6) => pintar(1024, 512, (c, w, h) => { const r = azar(4); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? a : b; c.fillRect(0, i * h / n, w, h / n); } for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(70,40,15,${.03 + r() * .07})`; c.fillRect(r() * w, r() * h, 100 + r() * 420, 1 + r() * 2); } c.fillStyle = 'rgba(50,25,10,.35)'; for (let i = 1; i < n; i++) c.fillRect(0, i * h / n, w, 2); });
  const mesa = caja(1.7, .045, 1.0, mat('#fff', .55, {map: veta('#B98553', '#AE7946')}), 0, -.0225, 0, co, false); for (const [x, z] of [[-.75, -.42], [.75, -.42], [-.75, .42], [.75, .42]]) caja(.06, .7, .06, '#8A5D36', x, -.39, z, co, false);
  caja(6, .02, 6, mat('#fff', .7, {map: veta('#D9CDBB', '#D2C5B1', 8)}), 0, -.76, 0, co, false); caja(6, 2.8, .05, '#E9E4DA', 0, .64, -2.0, co, false); caja(.05, 2.8, 5, '#DDE5EC', -1.7, .64, 0, co, false); caja(.05, 2.8, 5, '#DDE5EC', 1.9, .64, 0, co, false);
  caja(3.6, .88, .55, '#2F5E57', .1, -.31, -1.7, co, false); caja(3.6, .04, .6, '#F4F1EA', .1, .15, -1.69, co, false); for (let i = 0; i < 6; i++) { caja(.56, .74, .01, '#376B63', -1.4 + i * .6, -.3, -1.42, co, false); caja(.16, .015, .02, '#D9B48A', -1.4 + i * .6, -.0, -1.405, co, false); }
  S.vent = malla(new T.PlaneGeometry(1.1, .95), luz('#EAF3FB'), -.45, .95, -1.965, co, false); for (const [w, h, x, y] of [[1.2, .05, -.45, .45], [1.2, .05, -.45, 1.45], [.05, 1.05, -1.0, .95], [.05, 1.05, .1, .95], [.03, 1, -.45, .95]]) caja(w, h, .05, '#fff', x, y, -1.95, co, false);
  caja(1.0, .035, .22, '#B98553', .9, .92, -1.85, co, false); [['#C75B39', .55, .2], ['#F4F1EA', .72, .14], ['#E0A33A', .9, .17], ['#2C5F92', 1.1, .22], ['#F4F1EA', 1.28, .13]].forEach(([c, x, h]) => cil(.055, .05, h, c, x, .94 + h / 2, -1.85, co));
  cil(.004, .004, 1.0, TINTA, .28, 1.55, -.5, co); const pan = malla(new T.ConeGeometry(.2, .18, 32, 1, true), mat('#C75B39', .6, {side: T.DoubleSide}), .28, 1.0, -.5, co, false); S.pant = pan;
  co.traverse(o => { if (o.isMesh) o.castShadow = false; });
  S.dedos = new T.Group(); for (let i = 0; i < 4; i++) { const d = malla(new T.CapsuleGeometry(.34, 1.0, 8, 18), mat('#E9C9AE', .7), 2.45, -1.0 - i * .82, .08, S.dedos, false); d.rotation.z = PI / 2 + .12; } const pal = malla(new T.SphereGeometry(1, 24, 18), mat('#E9C9AE', .7), 3.35, -2.3, -.45, S.dedos, false); pal.scale.set(.85, 1.75, .6); S.mov.add(S.dedos);
  S.anf = M.persona({color: '#E0A33A', pantalon: '#26364A', alto: 1.72}); S.anf.position.set(-.02, -.30, -.70); caja(.46, .5, .04, '#8A5D36', -.02, -.02, -.95, co, false); co.add(S.anf); S.anf.traverse(o => { o.castShadow = false; });
  S.enSalon = M.persona({color: '#E0A33A', pantalon: '#26364A', alto: 1.72}); S.enSalon.position.set(4.0, 0, -7.55); M.villa.raiz.add(S.enSalon);
  S.techo = malla(new T.BoxGeometry(3.7, .06, 3.9), new T.MeshBasicMaterial({color: '#E4E0D8', toneMapped: false}), 4.75, 2.63, -6.6, M.villa.raiz, false); S.techo.receiveShadow = false;
  // lunes: taza, calendario, envoltorio
  const lu = S.lunes = new T.Group(); co.add(lu); const tz = S.taza = new T.Group(); tz.position.set(.155, 0, .335); malla(new T.LatheGeometry([[0, 0], [.034, 0], [.04, .006], [.042, .095], [.038, .095], [.036, .012], [0, .01]].map(([x, y]) => new T.Vector2(x, y)), 40), mat('#F7F5F0', .3, {side: T.DoubleSide}), 0, 0, 0, tz); const cf = malla(new T.CircleGeometry(.038, 32), mat('#4A2B18', .25), 0, .083, 0, tz); cf.rotation.x = -PI / 2; const asa = malla(new T.TorusGeometry(.026, .0065, 10, 24), mat('#F7F5F0', .3), .045, .05, 0, tz); const pl = cil(.075, .055, .008, '#F7F5F0', 0, .004, 0, tz); lu.add(tz);
  S.vapor = Array.from({length: 7}, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({map: px, color: '#fff', transparent: true, depthWrite: false, toneMapped: false})); s.userData.i = i; tz.add(s); return s; });
  const tc = pintar(640, 860, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = ROJO; c.fillRect(0, 0, w, 120); c.fillStyle = '#fff'; for (const x of [160, 480]) { c.beginPath(); c.arc(x, 52, 20, 0, 7); c.fill(); } c.fillStyle = TINTA; c.textAlign = 'center'; c.font = '400 212px Gloock'; c.fillText('Lunes', w / 2, 370); c.fillStyle = '#CBD5DF'; for (let i = 0; i < 6; i++) c.fillRect(60, 470 + i * 62, w - 120, 5); });
  const cal = S.cal = new T.Group(); cal.position.set(-.03, 0, -.40); caja(.41, .55, .02, '#E4DED2', 0, .275, 0, cal); malla(new T.PlaneGeometry(.40, .54), mat('#fff', .8, {map: tc}), 0, .275, .0105, cal, false); cal.rotation.set(-.08, .05, 0); lu.add(cal);
  const ep = pintar(512, 256, (c, w, h) => { c.fillStyle = '#C8281F'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.fillRect(150, 92, 212, 72); c.fillStyle = '#C8281F'; c.beginPath(); c.arc(256, 128, 22, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; for (const x of [30, 462]) c.fillRect(x, 0, 18, h); });
  const pg = new T.PlaneGeometry(.125, .07, 72, 28), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) / .0625, y = pp.getY(i) / .035, q = Math.abs(x), an = q > .56 ? .22 + 1.5 * (q - .56) : .22 + .78 * Math.min(1, (.56 - q) / .2) ** .6; pp.setXYZ(i, pp.getX(i) + .003 * Math.sin(y * 5), pp.getY(i) * an, .003 + (q > .5 ? .0085 * Math.abs(Math.sin(y * 7)) * Math.min(1, (q - .5) * 4 + .35) : .007 * (1 - y * y) + .0035 * Math.abs(Math.sin(x * 9 + y * 4)))); } pg.computeVertexNormals();
  S.env = malla(pg, mat('#fff', .3, {map: ep, side: T.DoubleSide}), -.075, .001, .36, lu); S.env.rotation.set(-PI / 2, 0, .35);
  S.migas = caja(.001, .001, .001, '#fff', 0, 0, 0, lu);

  // desenfoque de barrido
  M.capa.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="barre" x="-5%" width="110%" y="0" height="100%"><feGaussianBlur id="barreB" stdDeviation="0 0"/></filter></svg>');
  S.lienzo = document.getElementById('c'); S.bb = document.getElementById('barreB'); M.rotulo('Villa de ejemplo'); M.villa.colocar();
}

// ---------- casa colgada, caída y reposo ----------
function poseCasa(t, M) {
  const {tCae, tImp} = S, c = S.casa, j1 = 3.42, j2 = 4.08; const g = 1 - suave(tramo(t, 1.75, 2.75)); let y = 8.1 + 2.1 * g, rz = .035 * Math.sin(t * 1.7), rx = .02 * Math.sin(t * 1.3 + 1) + .42 * g, ry = lerp(1.38, .42 + .10 * t, g);
  for (const [j, s] of [[j1, 1], [j2, -1.35]]) if (t > j) { const k = t - j; y -= .42 * sale(tramo(k, 0, .13)) + .13 * Math.sin(k * 15) * Math.exp(-k * 4); rz += s * .075 * (1 - Math.cos(k * 9) * Math.exp(-k * 3)); }
  const yr = 1.62, rr = .135;
  if (t > tCae && t < tImp) { const k = tramo(t, tCae, tImp); y = lerp(y, yr, k * k); rz = lerp(rz, .02, k); }
  if (t >= tImp) { const k = t - tImp; y = yr + .34 * Math.abs(Math.sin(k * 9)) * Math.exp(-k * 5); rx = .0; rz = rr - (rr - .02) * Math.cos(k * 7) * Math.exp(-k * 3.6) + .008 * Math.sin(t * 5) * Math.exp(-(t - tImp) * .8); ry = 1.38 - .06 * sale(tramo(k, 0, .4)); }
  c.position.set(0, y, -1.5); c.rotation.set(rx, ry, rz, 'ZYX'); c.scale.setScalar(1); c.updateMatrixWorld(true);
  return {y, rz, j1, j2};
}
const vuela = (d, k, esc, piso = .02) => { // balística con suelo; devuelve posición y giro
  const T0 = (d.v.y + Math.sqrt(d.v.y * d.v.y + 19.6 * (d.p.y - piso))) / 9.8 * esc, q = Math.min(k, T0), u = q / esc, p = V(d.p.x + d.v.x * u * .8, Math.max(piso, d.p.y + d.v.y * u - 4.9 * u * u), d.p.z + d.v.z * u * .8); return {p, u, suelo: k >= T0};
};
const sombra = (M, centro, semi, dir = V(-.55, .75, .5)) => { M.ponerSol(dir, centro, Math.max(25, semi * 2)); const c = M.sol.shadow.camera; Object.assign(c, {left: -semi, right: semi, top: semi, bottom: -semi, near: .5, far: Math.max(60, semi * 5)}); c.updateProjectionMatrix(); };
const chip = (el, k, M, p, dx = 0, dy = 0) => { el.style.opacity = k > 0 ? 1 : 0; if (k > 0) { M.anclar(el, p, dx, dy); el.style.transform += ` scale(${Math.max(.01, k)})`; } };

export function render(t, M) {
  const {casa, tCae, tImp} = S, i = M.ini, villa = M.villa;
  // estado base
  for (const k of ['nave', 'feria', 'frente', 'heroe', 'gancho', 'cota4', 'vuelo', 'asti', 'most', 'mov', 'vis', 'coc', 'lunes', 'enSalon', 'techo', 'dedos', 'vigas']) S[k].visible = false;
  S.cables.forEach(o => o.visible = false); S.polvo.forEach(o => o.visible = false); S.gente.forEach(o => o.visible = false); S.cota14.visible = false; casa.visible = false; S.anf.visible = false;
  for (const o of [S.ch14, S.ch4, S.ch10]) o.style.opacity = 0; S.lienzo.style.filter = ''; G.gOn.value = 0; G.gT.value = 1.5; G.gL.value = 0; M.sol.color.set('#ffedd2'); M.sol.intensity = 4.4; M.hemi.intensity = .62; M.scene.environmentIntensity = .34; M.scene.background.set(CIELO);
  M.cam.near = .05; M.cam.far = 260; villa.corte('entera');
  if (S.lona.parent !== S.central) S.central.add(S.lona);
  const t3 = i(3) - .06, t4 = i(4) - .06, t5 = i(5) - .1, t6 = i(6) - .06, t7 = i(7) - .06, tN = t7 + .27, t9 = i(9) - .06, t10 = i(10) - .06;
  if (t < t4) feria(t, M, t3); else if (t < tN) mostrador(t, M, t4, t5, t6, t7); else if (t < t9) hall(t, M, tN); else if (t < t10) cocina(t, M, t9, t10); else lunes(t, M, t10);
}
const barrido = px => { if (px > .3) { S.bb.setAttribute('stdDeviation', `${px} 0`); S.lienzo.style.filter = 'url(#barre) contrast(1.07) saturate(1.14)'; } };

function feria(t, M, t3) { S.vigas.visible = t < S.tImp;
  const {casa, tCae, tImp, T4} = S, {rz, j1, j2} = poseCasa(t, M);
  S.nave.visible = S.feria.visible = S.heroe.visible = casa.visible = true; S.alfombra.visible = true; S.gente.forEach(o => o.visible = true);
  sombra(M, V(0, t < tCae ? 4 : 1, 0), 13, V(-.32, .9, .42));
  // stands aplastados por la base de la casa
  const base = x => casa.position.y - .6 + x * Math.sin(rz); for (const [s, x, q] of [[S.central, 0, .13], [S.izq, -5.4, .05], [S.der, 3.4, .42]]) { const h = t >= tImp ? q : clamp((base(x) - .03) / 3.25, q, 1); s.scale.set(1 + (1 - h) * .06, h, 1); s.rotation.z = 0; }
  const caido = t > tImp; S.der.rotation.z = caido ? -.03 : 0;
  // lona «TU STAND»: sale despedida y queda torcida delante de la casa
  const lo = S.lona, kl = tramo(t, tImp - .01, tImp + .75); if (kl > 0) { if (lo.parent !== M.scene) M.scene.add(lo); const s = sale(kl); lo.position.set(lerp(0, -.7, s), 2.0 + 2.6 * Math.sin(Math.min(1, kl * 1.02) * PI) * (1 - kl * .2) - 1.2 * kl, lerp(4.7, 4.98, s)); lo.rotation.set(lerp(0, -.32, kl) + (1 - kl) * kl * 1.6, .05, lerp(0, -.21, kl) + Math.sin(kl * 7) * (1 - kl) * .8 + .02 * Math.sin(t * 9) * Math.exp(-(t - tImp) * 1.5)); lo.scale.set(1, 1, 1); }
  else { if (lo.parent !== S.central) S.central.add(lo); lo.position.set(0, 2.92, -.06); lo.rotation.set(0, 0, 0); }
  // cables
  const cuelga = t < tCae + .5; const gy = 16.2; S.gancho.visible = cuelga; S.gancho.position.set(casa.position.x, (t < tCae ? gy : gy + 26 * (t - tCae) ** 2) + (t > j1 ? .1 * Math.sin((t - j1) * 20) * Math.exp(-(t - j1) * 5) : 0), casa.position.z);
  const suelta = [j1, tCae, j2, tCae]; S.cables.forEach((o, k) => { const roto = t > suelta[k]; if (roto && t > suelta[k] + .45 || t > tCae + .4) return; o.visible = true; const a = casa.localToWorld(o.userData.e.clone()), h = S.gancho.position.clone(); if (roto) { const q = tramo(t, suelta[k], suelta[k] + .45); a.lerp(h, .25 + .4 * q).add(V((k % 2 ? 1 : -1) * Math.sin(q * 6) * 2.2, Math.sin(q * 5) * 2, 1.5 * q)); } o.userData.pon(a, h); });
  // protagonista: mira arriba, duda y corre
  const he = S.heroe, tr = T4 - .28; he.visible = true;
  if (t < t3) { if (t < tr) { he.pose('pie'); he.position.set(1.15, 0, 1.1); he.rotation.y = lerp(PI, .35, suave(tramo(t, 2.3, 2.9))); const u = he.userData, k = suave(tramo(t, 2.7, 3.1)), s = sale(tramo(t, j1, j1 + .16)), s2 = sale(tramo(t, j2, j2 + .14)); u.cabeza.rotation.x = -.75 * Math.max(k, t < 2.3 ? .9 : 0); u.cuerpo.rotation.x = -.10 * k - .1 * s; u.cuerpo.position.y -= .05 * s; u.pi.b.rotation.x = u.pd.b.rotation.x = .22 * s; u.pi.a.rotation.x = u.pd.a.rotation.x = -.12 * s; for (const [b, g] of [[u.bi, -1], [u.bd, 1]]) { b.a.rotation.z = g * (.1 + 2.3 * s2); b.b.rotation.x = -.9 * s2; } he.position.z += .12 * s; }
    else { const k = t - tr, d = 5.2 * (k - .12 * (1 - Math.exp(-k / .12))); he.pose('anda', d * 1.05); const a = .16; he.position.set(1.15 + Math.sin(a) * d, Math.abs(Math.sin(d * 2.3)) * .07, 1.2 + Math.cos(a) * d); he.rotation.y = a; const u = he.userData; u.cuerpo.rotation.x = .3; u.pi.a.rotation.x *= 1.6; u.pd.a.rotation.x *= 1.6; u.bi.a.rotation.x = -2.5 + .3 * Math.sin(d * 5); u.bd.a.rotation.x = -2.5 - .3 * Math.sin(d * 5); u.bi.b.rotation.x = u.bd.b.rotation.x = -.35; u.cabeza.rotation.x = -.2; } }
  else { he.pose('pie'); he.position.set(6.1, 0, 7.2); he.rotation.y = PI + .75; const u = he.userData, k = sale(tramo(t, i3(M) - .02, i3(M) + .3)); alcanza(he, 'bi', V(lerp(-.25, -.15, k), lerp(.1, .86, k), .02)); alcanza(he, 'bd', V(lerp(.25, .15, k), lerp(.1, .86, k), .02)); u.cabeza.rotation.y = .28 * Math.sin((t - t3) * 6) * tramo(t, i3(M) + .3, i3(M) + .5); }
  S.gente.forEach((p, k) => { const [x, z, ry] = p.userData.b, s = sale(tramo(t, tImp, tImp + .3)), m = sale(tramo(t, j1, j1 + .2)); p.pose('pie'); p.position.set(x + Math.sign(x) * (.9 * s + .3 * m), .22 * Math.sin(PI * tramo(t, tImp, tImp + .28)), z + .5 * s); p.rotation.y = ry; const u = p.userData; u.cabeza.rotation.x = -.6 * (1 - s); u.cuerpo.rotation.x = -.14 * s; if (k % 2 === 0) { u.bi.a.rotation.z = -.1 - 2.2 * s; u.bd.a.rotation.z = .1 + 2.2 * s; } else u.bi.a.rotation.x = -.3 - 1.4 * m; });
  // escombros, folletos, polvo
  if (t > tImp - .02) { const k = Math.max(0, t - tImp + .02); S.vuelo.visible = S.asti.visible = true;
    S.dV.forEach((d, n) => { const f = vuela(d, k, 1.5), q = f.suelo ? 0 : 1; if (!f.suelo) f.p.x += .25 * Math.sin(f.u * 5 + d.f); ponI(S.vuelo, n, f.p.setY(f.p.y + n * .0003), q * (d.a.x + d.g.x * f.u), d.a.y + d.g.y * f.u * .5, q * (d.a.z + d.g.z * f.u), 1); });
    S.dA.forEach((d, n) => { const f = vuela(d, k, 1, .05), q = f.suelo ? 0 : 1; ponI(S.asti, n, f.p, q * (d.a.x + d.g.x * f.u), d.a.y + d.g.y * f.u, q * (d.a.z + d.g.z * f.u), d.s); }); S.vuelo.instanceMatrix.needsUpdate = S.asti.instanceMatrix.needsUpdate = true;
    S.polvo.forEach((s, n) => { const d = s.userData, q = 1 - Math.exp(-k * 3.2), a = d.a; s.visible = true; s.position.set(Math.cos(a) * (6.6 + d.v * q * 1.2), d.h * (.5 + q * 1.3), -1.2 + Math.sin(a) * (5.4 + d.v * q)); s.scale.setScalar(d.s * (.8 + 2.3 * q)); s.material.rotation = d.g + k * .3; s.material.opacity = .95 * Math.min(1, k / .05) * Math.exp(-k * 2.1); }); }
  else if (t > j1 && t < tCae) S.polvo.forEach((s, n) => { if (n > 13) return; const j = n % 2 && t > j2 ? j2 : j1, k = t - j; if (k > .9) return; s.visible = true; s.position.set((n - 6.5) * .75, base(0) - .4 - 3.2 * k * k - .5 * k * (n % 3), 1.6 - n % 4); s.scale.setScalar(.35 + k * .9); s.material.opacity = .5 * (1 - k / .9); });
  // cámara
  if (t < 2.3) M.camara(t, [[0, [-3.6, 13.4, 23.4], [.95, 7.6, -1.5], 57.5], [1.0, [-1.6, 14.2, 23.4], [.6, 7.4, -1.5], 56], [2.3, [1.6, 9.4, 20.2], [0, 5.6, -1.5], 56]]);
  else if (t < t3) M.camara(t, [[2.3, [1.6, 9.4, 20.2], [0, 5.6, -1.5], 56], [2.78, [-1.9, .75, 8.6], [.1, 3.0, -1], 62], [T4 - .1, [-.8, .55, 7.5], [.2, 2.95, -1], 62], [tCae + .1, [-.6, .6, 8.2], [.15, 2.9, -1], 64], [tImp, [-.7, 1.5, 12.4], [.1, 2.4, -1], 60], [t3 + .1, [-1.1, 2.6, 13.6], [0, 2.2, -1], 56]]);
  else M.camara(t, [[t3, [15.8, 3.6, 14.2], [-.2, 1.2, -.4], 50], [t3 + .28, [14.8, 5.4, 16.2], [-.7, .75, -.4], 50], [t3 + 1.05, [13.0, 5.9, 17.0], [-.5, .75, -.4], 47]]);
  for (const j of [j1, j2]) M.sacudir(t, j, .09, .35); M.sacudir(t, tImp, .75, .75); M.cam.updateMatrixWorld();
  // cotas
  const k14 = t < 2.5 ? 1 + .28 * Math.sin(PI * tramo(t, M.palabra(1, 3), M.palabra(1, 3) + .3)) : 1 - tramo(t, 2.45, 2.6); S.cota14.visible = t < 2.5; if (t < 2.5) chip(S.ch14, k14, M, casa.localToWorld(V(-5.35, -.3, 1.2)));
  const k4 = rebote(tramo(t, T4 - .04, T4 + .16)); S.cota4.visible = t > T4 - .04 && t < tImp - .04; S.cota4.scale.set(clamp(k4), 1, 1); if (S.cota4.visible) chip(S.ch4, k4, M, V(0, .32, .5)); else if (t < tImp + .1 && t >= tImp - .04) chip(S.ch4, 0, M, V(0, 0, 0));
  if (t > i3(M) + .2) chip(S.ch10, rebote(tramo(t, i3(M) + .22, i3(M) + .44)), M, casa.localToWorld(V(-4.6, 2.9, 3.2)), 0, -40);
}
const i3 = M => M.ini(3);

function cuencoPos() { return V(.44, S.Y, -.38); }
function mostrador(t, M, t4, t5, t6, t7) {
  const Y = S.Y, w = (n, k) => M.palabra(n, k); S.nave.visible = S.most.visible = S.frente.visible = true; S.alfombra.visible = true; S.feria.visible = false; S.villa = 0;
  sombra(M, V(0, 1, 0), 4.5, V(-.35, .85, .55)); if (t >= t5 && t < t6) { M.hemi.intensity = 1.25; M.scene.environmentIntensity = .55; } const pm = V(-.5, Y, -.40), pf = V(.0, Y, -.34), pb = cuencoPos();
  const cae = (o, p, tw, giro = 0) => { const a = tw - .27, k = t - a; o.visible = k > 0; const T0 = .19, h = .75; let y = 0; if (k < T0) y = h * (1 - (k / T0) ** 2); else { const q = k - T0; y = .05 * Math.abs(Math.sin(q * 17)) * Math.exp(-q * 9); } o.position.copy(p).setY(p.y + y); o.rotation.set(0, giro + (k > T0 ? .12 * Math.sin((k - T0) * 22) * Math.exp(-(k - T0) * 8) : .5 * (1 - k / T0)), k < T0 ? .15 : .07 * Math.sin((k - T0) * 24) * Math.exp(-(k - T0) * 9)); };
  const tm = w(4, 4), tf = w(4, 6), tc = w(4, 8); cae(S.maq, pm, tm); cae(S.fol, pf, tf); cae(S.bol, pb, tc);
  // montón: cuántos quedan
  const bt = M.palabra(6, 1), paso = .30, p0 = w(5, 2) - .02; let n = 64; if (t >= t5) for (let k = 0; k < 7; k++) if (t > p0 + k * paso) n -= 6; if (t >= t6) n = Math.max(1, Math.round(lerp(40, 1, suave(tramo(t, bt - .02, bt + .3))))); const ult = bt + 1.02; if (t > ult) n = 0;
  S.pm.forEach((d, k) => { const s = t < tc + .1 ? tramo(t, tc - .1, tc + .02) : 1, b = t >= tc && t < tc + .4 ? .035 * (k % 7) / 7 * Math.sin(PI * tramo(t, tc + .02, tc + .3)) : 0; ponI(S.mont, k, V(d.p.x, (n === 1 ? .05 : d.p.y) + b, d.p.z), ...d.a, .042 * (k < n ? 1 : .0001)); }); S.mont.instanceMatrix.needsUpdate = true;
  // desfile
  const v = 2.05, xb = pb.x; S.fila.forEach((p, k) => { p.visible = t >= t5 && t < t6; if (!p.visible) return; const ta = p0 + k * paso, x = xb + (t - ta) * v, z = .40 + (k % 2) * .05; p.pose('anda', x + k * .31); p.position.set(x, 0, z); p.rotation.y = PI / 2; const u = p.userData, a = suave(tramo(t, ta - .30, ta - .02)) * (1 - suave(tramo(t, ta + .10, ta + .34)));
    // el brazo del lado del mostrador (-z) es bi cuando camina hacia +x
    const g = 'bd', b = u.bd; u.car.visible = t > ta; if (u.car.parent !== b.b) b.b.add(u.car);
    if (a > 0) { const obj = enCuerpo(p, V(xb + clamp(t - ta, -.1, .1) * 1.2, Y + .20, pb.z + .06)); const rep = V(.24, -.02, .06).lerp(obj, a); alcanza(p, g, rep); }
    else if (t > ta) { alcanza(p, g, V(.17, .56 + .1 * Math.sin(t * 9), .34)); }
    u.cabeza.rotation.y = (t < ta - .1 ? 1 : 0) * .5; });
  // vendedor
  const he = S.heroe; he.visible = t < t5 || t >= t6; if (he.visible) { he.pose('pie'); he.position.set(t < t6 ? .02 : -.1, 0, -1.22); he.rotation.y = 0; const u = he.userData, k = t < t6 ? sale(tramo(t, t4 + .1, t4 + .4)) : 0; u.cuerpo.rotation.x = .06; for (const [n, g] of [['bi', -1], ['bd', 1]]) alcanza(he, n, V(g * lerp(.24, .46, k), lerp(.16, .30, k), .32)); u.cabeza.rotation.x = t < t6 ? .1 : .35; u.cabeza.rotation.y = t < t6 ? .25 * Math.sin(t * 5) : .3; }
  // lluvia
  S.lluvia.visible = t > bt - .02 && t < tNfin(t7); if (S.lluvia.visible) { S.dL.forEach((d, k) => { const q = t - bt - d.d; const p = q < 0 ? V(0, -5, 0) : V(pb.x + d.v.x * q, Y + .14 + d.v.y * q - 3.1 * q * q, pb.z + d.v.z * q); if (q > 0 && p.y < Y + .02 && Math.abs(p.x) < .97 && p.z < -.13 && p.z > -.7) p.y = Y + .02; ponI(S.lluvia, k, p, d.g[0] * q, d.g[1] * q, d.g[2] * q, .042); }); S.lluvia.instanceMatrix.needsUpdate = true; }
  S.manos.forEach((h, k) => { const u = k === 1 && t > bt + .6, a0 = u ? ult : bt - .02 + k * .035, a = u ? suave(tramo(t, a0 - .22, a0)) * (1 - suave(tramo(t, a0 + .05, a0 + .3))) : sale(tramo(t, t6 - .1 + k * .02, a0)) * (1 - suave(tramo(t, a0 + .06 + k * .05, a0 + .36 + k * .05))); h.visible = t >= t6 && a > .002; if (!h.visible) return; const an = h.userData.a, dir = V(Math.cos(an) * .75, 1.0, Math.sin(an) * .75 + .15).normalize(), q = 1 - a; h.position.set(pb.x + Math.cos(an) * .05 * (u ? 0 : 1), Y + (u ? .05 : .10), pb.z + Math.sin(an) * .05 * (u ? 0 : 1)).addScaledVector(dir, q * .95); h.quaternion.setFromUnitVectors(V(0, 1, 0), dir); });
  if (t > bt) { const q = t - bt; S.bol.rotation.set(.16 * Math.sin(q * 19) * Math.exp(-q * 3.2), q * 2.6 * Math.exp(-q * .8), .16 * Math.cos(q * 19) * Math.exp(-q * 3.2) * Math.min(1, q * 8)); S.bol.position.y = Y + .02 * Math.abs(Math.sin(q * 19)) * Math.exp(-q * 3.2); }
  // cámara: un golpe por palabra
  if (t < tm - .12) M.camara(t, [[t4, [1.5, 1.7, 5.6], [0, 1.75, -.6], 47], [tm - .12, [.5, 1.75, 3.6], [0, 1.5, -.5], 46]]);
  else if (t < tf - .13) M.camara(t, [[tm - .12, [-1.15, 1.78, .78], [-.49, Y + .10, -.40], 42], [tf - .1, [-.72, 1.72, .84], [-.49, Y + .09, -.40], 39]]);
  else if (t < tc - .13) M.camara(t, [[tf - .13, [.36, 1.42, .78], [.0, Y + .13, -.32], 42], [tc - .1, [.08, 1.50, .72], [.0, Y + .12, -.32], 39]]);
  else if (t < tc + .42) M.camara(t, [[tc - .13, [.62, 1.62, .32], [.44, Y + .09, -.38], 42], [tc + .42, [.50, 1.58, .22], [.44, Y + .09, -.38], 40]]);
  else if (t < t5) M.camara(t, [[tc + .42, [.40, 2.05, 2.05], [-.05, Y + .27, -.42], 44], [t5, [.0, 2.0, 1.9], [-.05, Y + .27, -.42], 44]]);
  else if (t < t6) M.camara(t, [[t5, [.0, 1.85, -2.35], [.16, 1.52, .2], 48], [t6, [.58, 1.75, -2.2], [.26, 1.50, .2], 47]]);
  else M.camara(t, [[t6, [.62, 1.95, .50], [.44, Y + .10, -.38], 42], [bt + .1, [.58, 1.88, .38], [.44, Y + .10, -.38], 42], [t7, [.36, 1.60, .30], [.42, Y + .06, -.40], 40]]);
  for (const [x, f] of [[tm - .08, .035], [tf - .08, .02], [tc - .08, .03], [bt, .03]]) M.sacudir(t, x, f, .3);
  if (t > t7) { const k = entra(tramo(t, t7, t7 + .3)); M.cam.rotation.set(lerp(-.7, -.05, suave(tramo(t, t7, t7 + .16))), -k * 3.2, 0, 'YXZ'); M.cam.position.lerp(V(.2, 1.9, 1.2), suave(tramo(t, t7, t7 + .2))); M.cam.fov = 55; barrido(62 * k); M.cam.updateProjectionMatrix(); }
}
const tNfin = t7 => t7 + .1;

// pose de la casa dentro del móvil (en ejes del móvil): planta de pie, girando despacio
function dentro(t) { const e = .40, m = new T.Matrix4().makeTranslation(0, -.15, -2.35), a = .5 * Math.sin((t - 16.2) * 1.5); return m.multiply(new T.Matrix4().makeRotationX(.92)).multiply(new T.Matrix4().makeRotationY(a)).multiply(new T.Matrix4().makeScale(e, e, e)); }
function succion(t, k, M) { S.mov.updateMatrixWorld(true); S.casa.updateMatrixWorld(true); const F = S.mov.matrixWorld; G.gOn.value = 1; G.gK.value = k; G.gFi.value.copy(F); G.gF.value.copy(F).invert(); G.gA.value.copy(F).multiply(dentro(t)).multiply(S.casa.matrixWorld.clone().invert());
  let a = 1e9, b = 0; const F1 = G.gF.value; for (const x of [-4.55, 4.55]) for (const y of [-.6, 2.6]) for (const z of [-7, 7]) { const l = V(x, y, z).applyMatrix4(S.casa.matrixWorld).applyMatrix4(F1).length(); a = Math.min(a, l); b = Math.max(b, l); } G.gMin.value = a * .85; G.gMax.value = b; }
function cullear(v) { if (S.cul !== v) { S.mv.forEach(o => o.frustumCulled = v); S.cul = v; } }

function hall(t, M, tN) {
  const {casa, mov} = S, ms = 1.35, cy = 5.45 * ms, w8 = n => M.palabra(8, n), tp = M.palabra(7, 2) + .08, ts = w8(2) - .02, te = w8(5) + .12, tt = M.ini(9) - .06; S.nave.visible = casa.visible = mov.visible = S.vis.visible = true; S.alfombra.visible = false; cullear(false);
  // el móvil gigante cae de pie
  const kc = tramo(t, tp - .34, tp), q = Math.max(0, t - tp); mov.scale.setScalar(ms); mov.position.set(0, 5.45 * ms + 18 * (1 - kc * kc) + (q > 0 ? .5 * Math.abs(Math.sin(q * 10)) * Math.exp(-q * 6) : 0), -11); mov.rotation.set(0, 0, .05 * Math.sin(q * 15) * Math.exp(-q * 5));
  mov.userData.hueco.scale.z = 4.8; mov.userData.hueco.position.z = -2.45; const on = suave(tramo(t, tp + .28, tp + .42)); S.mPant.color.setScalar(lerp(.07, 1, on)); mov.userData.luzP.material.opacity = .75 * Math.sin(PI * tramo(t, tp + .26, tp + .5)) + .4 * Math.sin(PI * tramo(t, te - .12, te + .12));
  // golpe de llegada: el móvil se inclina hacia atrás
  if (t > te - .1) { const u = t - te + .1; mov.scale.setScalar(ms + .07 * Math.sin(u * 17) * Math.exp(-u * 6)); }
  // la casa tiembla, se levanta y la absorbe la pantalla
  const l = suave(tramo(t, ts - .32, ts + .5)), tb = tramo(t, M.ini(8), ts) * (1 - tramo(t, ts, ts + .3)); casa.scale.setScalar(1); casa.position.set(-.9 + .9 * l + .1 * Math.sin(t * 60) * tb, .62 + 2.2 * l + .16 * tb * Math.abs(Math.sin(t * 43)), 2.4 + .2 * l); casa.rotation.set(.30 * l, .40 + .10 * tramo(t, tN, ts) - .15 * l, .03 * Math.sin(t * 47) * tb, 'YXZ');
  const k = tramo(t, ts, te); succion(t, k <= 0 ? 0 : k * k * (1.6 - .6 * k), M);
  // visitante
  const vi = S.vis, tiro = suave(tramo(t, ts + .1, te)); vi.pose('pie'); vi.position.set(5.0, 0, -7.6); vi.rotation.y = lerp(-.5, -2.0, suave(tramo(t, tp - .1, tp + .15))); vi.userData.cabeza.rotation.x = -.45; vi.userData.bi.a.rotation.z = -.1 - 2.4 * sale(tramo(t, te - .1, te + .15)); vi.userData.bd.a.rotation.z = .1 + 2.4 * sale(tramo(t, te - .1, te + .15)); vi.userData.cuerpo.rotation.x = -.15 * tiro * (1 - tramo(t, te, te + .1)); vi.position.y = .3 * Math.abs(Math.sin(Math.max(0, t - te) * 9)) * (t > te ? 1 : 0);
  sombra(M, V(0, 3, -2), 15, V(-.38, .72, .72));
  M.camara(t, [[tN, [-2.6, 12.6, 27.5], [0, 5.6, -3], 55], [ts, [-1.4, 11.8, 26.4], [0, 5.8, -4], 55], [te - .32, [0, 10.4, 23.5], [0, 6.4, -6], 54], [te + .3, [0, cy, 9.0], [0, cy - .1, -11], 46], [tt, [0, cy, 7.4], [0, cy - .1, -11], 45]]);
  const kb = 1 - tramo(t, tN, tN + .3); if (kb > 0) { const e = entra(kb); M.cam.rotateOnWorldAxis(V(0, 1, 0), e * 1.7); barrido(60 * e); }
  M.sacudir(t, tp, .4, .5); M.sacudir(t, te - .05, .22, .4); if (tb > 0) M.sacudir(t, ts - .3, .05, .6);
  if (t < tp + .6 && t > tp) S.polvo.forEach((s, n) => { if (n > 15) return; const d = s.userData, u = t - tp; s.visible = true; s.position.set(Math.cos(n / 16 * 6.28) * (2.6 + d.v * u * 1.4), .4 + u, -11 + Math.sin(n / 16 * 6.28) * (1 + d.v * u * 1.3)); s.scale.setScalar(1.2 + u * 3); s.material.opacity = .5 * (1 - u / .6); });
}

function ponCocina(M) { S.coc.visible = S.casa.visible = true; M.scene.background.set('#E9E4DA'); S.vent.material.color.set('#EAF3FB'); }
function cocina(t, M, t9, t10) {
  const {casa, mov} = S, tMesa = M.palabra(9, 5) + .06, tSal = tMesa - .62, tD = M.palabra(9, 6) - .12, tIn = M.palabra(9, 7) + .42, salon = t >= tD + (tIn - tD) * .80;
  casa.position.set(0, 0, 3); casa.rotation.set(0, .62, 0); casa.scale.setScalar(1);
  if (!salon) { ponCocina(M); S.anf.visible = S.dedos.visible = true; mov.visible = true; cullear(false); } else { casa.visible = true; S.enSalon.visible = true; cullear(true); M.scene.background.set('#CFE0EF'); }
  // móvil en la mano de la visita: la casa sale de la pantalla y se posa en la mesa
  const baja = suave(tramo(t, tMesa + .1, tMesa + .6)); mov.scale.setScalar(.44); mov.position.set(lerp(2.0, 6.6, baja), lerp(7.4, 7.8, baja) + .06 * Math.sin(t * 5), lerp(-8.2, -9.6, baja)); mov.rotation.set(lerp(.10, .3, baja), lerp(0, -.45, baja), lerp(0, -.12, baja)); mov.userData.hueco.scale.z = lerp(4.8, .4, tramo(t, tMesa - .3, tMesa)); mov.userData.hueco.position.z = -.05 - mov.userData.hueco.scale.z / 2; S.mPant.color.setScalar(1); mov.userData.luzP.material.opacity = .3 * Math.sin(PI * tramo(t, tSal, tSal + .4));
  const an = S.anf; an.pose('sentada'); an.userData.cuerpo.rotation.x = .10; an.userData.cabeza.rotation.x = .30; an.userData.bd.b.children.at(-1).scale.setScalar(.45); mov.updateMatrixWorld(true);
  if (!salon) { alcanza(an, 'bd', enCuerpo(an, mov.localToWorld(V(4.3, -2.6, -1.4)))); alcanza(an, 'bi', enCuerpo(an, V(-6.5, .9, -8.5))); }
  G.gT.value = .5; G.gL.value = 1; const k = 1 - tramo(t, tSal, tMesa), pos = t - tMesa; if (k > 0 && !salon) succion(t, k * (2 - k) * 1.0, M); if (pos > 0 && pos < .8) casa.scale.set(1 + .03 * Math.sin(pos * 22) * Math.exp(-pos * 6), 1 - .14 * Math.sin(pos * 22) * Math.exp(-pos * 6), 1 + .03 * Math.sin(pos * 22) * Math.exp(-pos * 6));
  casa.updateMatrixWorld(true); sombra(M, V(0, 0, 2), salon ? 11 : 13, salon ? V(-.95, .55, .12).applyAxisAngle(V(0, 1, 0), .62) : V(-.55, .62, .5)); if (salon) { M.sol.intensity = 5.2; M.hemi.intensity = .85; };
  const L = (x, y, z) => casa.localToWorld(V(x - 4.55, y, z + 7.02)).toArray(), pe = V(...mov.position.toArray());
  if (t < tD) M.camara(t, [[t9, [pe.x + .3, 7.7, pe.z + 7.1], [pe.x + .3, 7.35, -8.2], 45], [tSal + .02, [2.0, 8.4, 2.5], [1.6, 7.3, -8.2], 46], [tMesa, [-1.2, 13.5, 31], [.3, 5.2, 0], 48], [tMesa + .4, [-3.2, 14.5, 32], [.3, 5.4, 0], 48], [tD, [-5, 17, 30], [.2, 4.6, 0], 47]]);
  else { // picado por encima de los muros hasta la altura de los ojos, dentro del salón
    const a = V(-5, 17, 30), b = V(...L(5.2, 10.5, -4.6)), c = V(...L(5.7, 3.4, -5.6)), d = V(...L(6.15, 1.58, -5.15)), u = tramo(t, tD, tIn), w = u * u * (2.2 - 1.2 * u), z = tramo(t, tIn, t10), cr = new T.CatmullRomCurve3([a, b, c, d]); M.cam.up.set(0, 1, 0); const p = cr.getPoint(clamp(w)); 
    const m = V(.2, 4.6, 0).lerp(V(...L(4.9, .3, -6.6)), suave(tramo(u, 0, .45))).lerp(V(...L(3.3, .95, -7.7)), suave(tramo(u, .5, 1))); M.cam.position.copy(p).lerp(V(...L(5.75, 1.52, -5.45)), sale(z)); M.cam.lookAt(m); M.cam.fov = lerp(47, 68, suave(tramo(u, .2, 1))); M.cam.updateProjectionMatrix(); }
  const es = S.enSalon; es.pose('pie'); es.rotation.y = lerp(-1.3, .9, suave(tramo(t, tIn - .1, tIn + .45))); es.userData.cabeza.rotation.y = .3; const s2 = sale(tramo(t, tIn + .1, tIn + .4)); es.userData.bi.a.rotation.z = -.1 - .7 * s2; es.userData.bd.a.rotation.z = .1 + .7 * s2;
  S.techo.visible = salon && M.cam.position.y < 2.45; if (pos > 0) M.sacudir(t, tMesa, .25, .3);
  if (pos > 0 && pos < .6 && !salon) S.polvo.forEach((s, n) => { if (n > 23) return; const d = s.userData, a = n / 24 * 6.28; s.visible = true; s.position.set(Math.cos(a) * (6.2 + d.v * pos), .1 + pos, 3 + Math.sin(a) * (6.2 + d.v * pos)); s.scale.setScalar(.8 + pos * 3); s.material.opacity = .35 * (1 - pos / .6); });
}

function lunes(t, M, t10) {
  const {casa, mov} = S, w = n => M.palabra(10, n), tL = w(3); ponCocina(M); S.lunes.visible = mov.visible = true; cullear(true); casa.position.set(-.3, 0, -.6); casa.rotation.set(0, .72 + .10 * (t - t10), 0); casa.scale.setScalar(1); casa.updateMatrixWorld(true);
  M.sol.color.set('#FFE3BD'); S.vent.material.color.set('#FFF3DC');
  mov.scale.setScalar(.40); mov.position.set(9.2, 1.48, -3.2); mov.rotation.set(-.42, -.32, 0); mov.userData.hueco.scale.z = .3; mov.userData.hueco.position.z = -.2; mov.userData.luzP.material.opacity = 0; S.mPant.color.setScalar(1);
  S.vapor.forEach(s => { const u = (t * .55 + s.userData.i / 7) % 1; s.position.set(.008 * Math.sin(u * 9 + s.userData.i), .1 + u * .12, 0); s.scale.setScalar(.025 + u * .05); s.material.opacity = .34 * Math.sin(PI * u); });
  sombra(M, V(0, 0, 2), 14, V(-.75, .5, .35));
  M.camara(t, [[t10, [-3.4, 4.0, 22.8], [-.35, 2.6, 5], 47], [tL - .12, [-1.8, 5.2, 24], [.4, 3.6, 3], 47], [tL + .4, [-1.2, 13.5, 34], [.4, 4.6, 0], 46], [M.ini(11), [2.6, 15, 31], [.4, 4.2, 0], 45]]);
}
