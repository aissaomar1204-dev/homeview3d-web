// 3d01 · Boca abajo. Todo es función de t. La casa cuelga de un pivote en el origen del mundo;
// los muebles viven sueltos en coordenadas de mundo para poder caer con gravedad de verdad.
import {clamp, lerp, tramo, suave, sale, entra, azar} from '../motor/motor.js';

const C = [4.55, .55, -7.02], G = 10;                    // centro de la casa y gravedad
let T, V, S = {};                                        // S: todo lo que se crea en preparar
const rad = Math.PI / 180, mezcla = (a, b, k) => a.clone().lerp(b, k);

// ---------- preparación ----------
function textura(an, al, pinta) { const c = document.createElement('canvas'); c.width = an; c.height = al; pinta(c.getContext('2d')); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; return x; }

export async function preparar(M) {
  T = M.T; V = M.V; const vi = M.villa, L = vi.lista, sc = M.scene;
  M.rotulo('Villa de ejemplo'); vi.corte('maqueta');
  const pivote = new T.Group(); sc.add(pivote); vi.raiz.position.set(-C[0], -C[1], -C[2]); pivote.add(vi.raiz); sc.add(vi.muebles);
  // la escalera de caracol y lo que cuelga por encima del corte no salen en la maqueta
  vi.estructura.children.forEach(m => { m.userData.mat = m.material; if (m.name === 'Antracita') { m.geometry.computeBoundingBox(); if (m.geometry.boundingBox.max.y > 2) m.userData.nunca = true; } });
  const r = azar(11);
  L.forEach((o, i) => { const u = o.userData, c = u.casa; u.i = i; u.rel = V(c.x - C[0], c.y - C[1], c.z - C[2]);
    u.alto = c.y - u.tam.y / 2 > 1.0 && i !== 23 && i !== 9 && i !== 65 || [7, 13, 21, 31, 35].includes(i);
    u.fijo = u.tam.length() < .27;                        // tiradores y grifos: se quedan con la casa
    u.eje = V(r() - .5, (r() - .5) * .6, r() - .5).normalize(); u.w = (r() < .5 ? -1 : 1) * (1.6 + r() * 2.6) / (1 + u.tam.length() * .22); u.a = r(); u.b = r(); u.f = r(); });
  const m = i => L[i];

  // ---- gente: hija de su mueble, así cae con él ----
  const g = {};
  g.sofa = M.persona({color: '#1F5F9E', pantalon: '#23364a'}); g.sofa.position.set(-.62, .02, -.80); m(1).add(g.sofa);
  g.cama = M.persona({color: '#F4F1EA', pantalon: '#8FA9C4'}); g.cama.position.set(.0, .12, -.02); g.cama.rotation.y = Math.PI; m(0).add(g.cama);
  g.tumbona = M.persona({color: '#E9C9AE', pantalon: '#B3261E'}); g.tumbona.position.set(0, .07, -.22); m(14).add(g.tumbona);
  for (const k of ['pi', 'pd']) g.tumbona.userData[k].b.traverse(o => { if (o.isMesh && o.material === g.tumbona.userData.mats[2]) o.material = g.tumbona.userData.mats[1]; });
  const ga = new T.MeshStandardMaterial({color: '#0b0f16', roughness: .25}); for (const s of [-1, 1]) { const x = new T.Mesh(new T.BoxGeometry(.075, .05, .02), ga); x.position.set(s * .045, .015, .108); g.tumbona.userData.cabeza.add(x); } { const x = new T.Mesh(new T.BoxGeometry(.2, .012, .02), ga); x.position.set(0, .035, .105); g.tumbona.userData.cabeza.add(x); }
  g.novio = M.persona({color: '#0E1B2B', pantalon: '#3b4a5c'}); g.novia = M.persona({color: '#B3261E', pantalon: '#5b2320', alto: 1.64}); g.novio.scale.setScalar(.97); sc.add(g.novio, g.novia);
  // ramo de flores
  const ramo = new T.Group(), papel = new T.Mesh(new T.ConeGeometry(.12, .34, 18, 1, true), new T.MeshStandardMaterial({color: '#fbf6ea', side: T.DoubleSide, roughness: .8})); papel.rotation.x = Math.PI; ramo.add(papel);
  const flor = new T.MeshStandardMaterial({color: '#c8231f', roughness: .6}), hoja = new T.MeshStandardMaterial({color: '#4d7a45', roughness: .8}), rf = azar(4);
  for (let i = 0; i < 17; i++) { const a = i * 2.4, q = .03 * Math.sqrt(i) * 1.05, x = new T.Mesh(new T.SphereGeometry(i % 5 === 4 ? .03 : .036 + rf() * .008, 12, 10), i % 5 === 4 ? hoja : flor); x.position.set(Math.cos(a) * q, .20 + rf() * .035 - q * .35, Math.sin(a) * q); x.castShadow = true; ramo.add(x); }
  papel.castShadow = true; g.novio.add(ramo); g.ramo = ramo;

  // ---- partido en la tele (pantalla suelta delante de la m23) ----
  const campo = textura(640, 360, c => { for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#3f9a4b' : '#358a41'; c.fillRect(i * 64, 0, 64, 360); } c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(24, 24, 592, 312); c.beginPath(); c.moveTo(320, 24); c.lineTo(320, 336); c.stroke(); c.beginPath(); c.arc(320, 180, 54, 0, 7); c.stroke(); c.strokeRect(24, 90, 92, 180); c.strokeRect(524, 90, 92, 180);
    [[180, 120, 1], [240, 230, 0], [400, 110, 1], [450, 250, 0], [500, 170, 1], [130, 200, 0], [350, 260, 1]].forEach(([x, y, e]) => { c.fillStyle = e ? '#B3261E' : '#fff'; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); }); c.fillStyle = '#0E1B2B'; c.fillRect(40, 36, 150, 40); c.fillStyle = '#fff'; c.font = '700 26px sans-serif'; c.fillText('1 – 0', 78, 65); });
  const pant = new T.Mesh(new T.PlaneGeometry(1.36, .76), new T.MeshBasicMaterial({map: campo, toneMapped: false})); pant.rotation.y = Math.PI; pant.position.set(0, 0, -.045); m(23).add(pant);
  const balon = new T.Mesh(new T.CircleGeometry(.022, 16), new T.MeshBasicMaterial({color: '#fff', toneMapped: false})); balon.position.z = .004; pant.add(balon); S.balon = balon; S.pant = pant;

  // ---- cielo: degradado en pantalla + nubes que suben cuando caemos ----
  const cielo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {a: {value: new T.Color()}, b: {value: new T.Color()}},
    vertexShader: 'varying float y;void main(){y=position.y*.5+.5;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: 'varying float y;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,1.,y)),1.);}'})); cielo.frustumCulled = false; cielo.renderOrder = -10; sc.add(cielo);
  const tn = textura(512, 256, c => { const q = azar(21); for (let i = 0; i < 46; i++) { const a = q() * 6.28, d = Math.sqrt(q()), x = 256 + Math.cos(a) * d * 165, y = 140 + Math.sin(a) * d * 50 - (1 - Math.abs(x - 256) / 170) * 22, R = 28 + q() * 38, h = c.createRadialGradient(x, y, 0, x, y, R); h.addColorStop(0, 'rgba(255,255,255,.34)'); h.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = h; c.fillRect(0, 0, 512, 256); } });
  const nubes = []; for (let i = 0; i < 16; i++) { const n = new T.Sprite(new T.SpriteMaterial({map: tn, transparent: true, depthWrite: false, toneMapped: false, opacity: .9})); n.renderOrder = -5; n.userData = {a: r(), b: r(), c: r(), d: r()}; sc.add(n); nubes.push(n); }
  // rayas de viento
  const ray = new T.InstancedMesh(new T.BoxGeometry(.012, 1, .012), new T.MeshBasicMaterial({color: '#fff', transparent: true, opacity: .75, toneMapped: false}), 60); ray.frustumCulled = false; sc.add(ray); S.rayD = Array.from({length: 60}, () => [r(), r(), r(), r()]);

  // ---- cotas y hoja de plano (hijas del pivote, en ejes de la casa) ----
  const casa = new T.Group(); casa.position.set(-C[0], -C[1], -C[2]); pivote.add(casa);
  const mc = new T.MeshBasicMaterial({color: '#1F5F9E', toneMapped: false}), barra = (x, z, lx, lz) => { const b = new T.Mesh(new T.BoxGeometry(lx, .02, lz), mc); b.position.set(x, 1.3, z); casa.add(b); return b; };
  const e = .075; S.cota = {l: barra(10.05, -7.02, e, 14.05), l0: barra(10.05, 0, .55, e), l1: barra(10.05, -14.05, .55, e), a: barra(4.55, .95, 9.1, e), a0: barra(0, .95, e, .55), a1: barra(9.1, .95, e, .55)};
  S.tl = M.dom('14,05 m', 'font:400 31px/1 Gloock;color:#1F5F9E;white-space:nowrap;z-index:30;background:#fff;border-radius:9px;padding:3px 10px 6px'); S.ta = M.dom('9,10 m', 'font:400 31px/1 Gloock;color:#1F5F9E;white-space:nowrap;z-index:30;background:#fff;border-radius:9px;padding:3px 10px 6px');
  const hojaP = new T.Mesh(new T.PlaneGeometry(13.6, 18.6), new T.MeshBasicMaterial({color: '#ffffff', toneMapped: false})); hojaP.rotation.x = -Math.PI / 2; hojaP.position.set(4.95, -2.2, -6.75); casa.add(hojaP);
  const marco = new T.LineLoop(new T.BufferGeometry().setFromPoints([[-6.4, -8.9], [6.4, -8.9], [6.4, 8.9], [-6.4, 8.9]].map(p => V(p[0], p[1], .1))), new T.LineBasicMaterial({color: '#0E1B2B', toneMapped: false})); hojaP.add(marco);
  const PB = c => new T.MeshBasicMaterial({color: c, toneMapped: false}); S.pm = {corte: PB('#0E1B2B'), suelo: PB('#ffffff'), bajo: PB('#e6ebf1'), base: PB('#ffffff')}; Object.assign(S.pm.corte, {polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40});
  const lin = new T.Group(), ml = new T.LineBasicMaterial({color: '#4F6175', toneMapped: false}); vi.estructura.updateWorldMatrix(true, true);
  vi.estructura.children.forEach(x => { if (/^(Escalera|Terrazo|Suelo_R|Cesped|Porcelanico_B|Suelo_B)/.test(x.name)) { const l = new T.LineSegments(new T.EdgesGeometry(x.geometry, 30), ml); l.position.copy(x.position); l.quaternion.copy(x.quaternion); l.scale.copy(x.scale); lin.add(l); } }); casa.add(lin);
  S.flash = M.dom('', 'inset:0;background:#fff;opacity:0;z-index:10');

  // ---- el tabique ----
  const tab = new T.Group(), blanco = new T.MeshStandardMaterial({color: '#f1ece4', roughness: .9}), cj = (x, y, z, px, py, pz, mt) => { const b = new T.Mesh(new T.BoxGeometry(x, y, z), mt); b.position.set(px, py, pz); b.castShadow = b.receiveShadow = true; tab.add(b); return b; };
  cj(.10, 2.5, 1.25, 0, 1.25, 0, blanco); const ldr = new T.MeshStandardMaterial({color: '#b5654a', roughness: .95}); 
  cj(.13, .08, 1.25, 0, .04, 0, new T.MeshStandardMaterial({color: '#ffffff', roughness: .5})); cj(.012, .085, .085, -.055, 1.12, .42, new T.MeshStandardMaterial({color: '#ffffff', roughness: .3})); cj(.012, .05, .035, -.062, 1.12, .42, new T.MeshStandardMaterial({color: '#dfe5ea', roughness: .3}));
  sc.add(tab); S.tab = tab;
  const suelo = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({color: '#0E1B2B', opacity: .30})); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; sc.add(suelo); S.suelo = suelo;

  // ---- luces de la casa encendida ----
  S.lam = [[3.5, 1.45, -7.75], [3.55, .95, -2.35], [5.9, 1.3, -6.4]].map(p => { const l = new T.PointLight('#ffb066', 0, 7, 1.6); l.position.set(p[0] - C[0], p[1] - C[1], p[2] - C[2]); sc.add(l); return l; });
  S.pantallas = [vi.mats.Pantalla_Lampara].filter(Boolean); S.pantallas.forEach(x => { x.emissive = new T.Color('#ffb45e'); });

  // ---- orden de caída: de la terraza hacia dentro, los pequeños se adelantan un pelo ----
  const t0 = M.palabra(1, 6) + .14; S.t0 = t0;
  const t2 = M.ini(2) - .32;
  L.forEach(o => { const u = o.userData, grande = u.tam.length(); u.cae = u.casa.x < 4.55 && u.f < .85 || u.f < .3 ? t0 + .42 * u.a - (grande < .9 ? .06 : 0) : t2 + 1.0 * u.b; });
  Object.entries({65: t0, 14: t0 + .16, 12: t0 + .02, 22: t0 + .06, 41: t0 + .14, 24: t0 + .08, 18: t0 + .22, 10: t0 + .28, 2: t0 + .12, 6: t0 + .34, 17: t0 + .2, 27: t0 + .05, 43: t0 + .1, 16: t0 + .15, 1: t2 + .12, 23: t2 + .02, 5: M.palabra(2, 5) - .1 - 1.31, 0: t2 + .55, 3: t2 + .95, 4: t2 + .5, 42: t2 + .8, 45: t2 + 1.0, 11: t2 + .72, 15: t2 + .5, 34: t2 + 1.05, 8: t2 + .75, 46: t2 + .9, 9: t2 + .6}).forEach(([i, v]) => { m(+i).userData.cae = v; });
  // ---- orden de vuelta ----
  const j0 = M.ini(10) + .16, je = M.palabra(10, 3); S.je = je;
  const nor = L.filter(o => !o.userData.fijo).sort((a, b) => a.userData.tam.length() * .25 + a.userData.a - b.userData.tam.length() * .25 - b.userData.a);
  nor.forEach((o, k) => { o.userData.vuelve = j0 + .86 * k / nor.length; });
  for (const i of [3, 5, 6]) m(i).userData.vuelve = j0 - .02 + i * .02; m(1).userData.vuelve = je + .04; m(14).userData.vuelve = je + .2; m(15).userData.vuelve = je + .28; m(0).userData.vuelve = je + .36; m(23).userData.vuelve = je + .14; m(11).userData.vuelve = je - .2; m(12).userData.vuelve = je + .42; m(22).userData.vuelve = je + .46;
  Object.assign(S, {pivote, cielo, nubes, ray, g, m, L, hojaP, lin, casa});
  // giros de la casa
  S.dc = V(-.72, 0, .69).normalize(); S.eje = V(.69, 0, .72).normalize(); S.Rf = giro(180, 180);
}
const giro = (th, ps) => new T.Quaternion().setFromAxisAngle(S.eje, th * rad).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ps * rad));

// ---------- ayudas de cada fotograma ----------
function mira(M, pos, a, fov = 40, up = null, giroZ = 0) { const c = M.cam; c.up.copy(up ?? V(0, 1, 0)); c.position.copy(pos); c.lookAt(a); if (giroZ) c.rotateZ(giroZ); c.fov = fov; c.updateProjectionMatrix(); }
function sacude(M, t, t0, f, d) { const k = t - t0; if (k < 0 || k > d) return; const e = f * (1 - k / d) ** 2; M.cam.translateX(Math.sin(k * 71) * e); M.cam.translateY(Math.sin(k * 97 + 1) * e); M.cam.rotateZ(Math.sin(k * 83) * e * .1); }
function pega(o, q) { const u = o.userData; o.position.copy(u.rel).applyQuaternion(q); o.quaternion.copy(q); }
function sol(M, dir, fuerza, color, amb, tam = 11, centro = V(0, 0, 0)) { M.ponerSol(dir, centro, 25); M.sol.intensity = fuerza; M.sol.color.set(color); M.hemi.intensity = amb; const s = M.sol.shadow.camera; if (s.right !== tam) { s.left = s.bottom = -tam; s.right = s.top = tam; s.updateProjectionMatrix(); } }
function cielo(a, b) { S.cielo.material.uniforms.a.value.copy(new T.Color().setStyle(a, T.LinearSRGBColorSpace)); S.cielo.material.uniforms.b.value.copy(new T.Color().setStyle(b, T.LinearSRGBColorSpace)); }
// nubes en un cilindro alrededor de un punto; vel = metros por segundo hacia arriba
function nubes(t, centro, vel, rMin = 16, rMax = 34, alto = 44, esc = 1, op = .9) { S.nubes.forEach(n => { const u = n.userData, a = u.a * 6.283, q = lerp(rMin, rMax, u.b); n.visible = true; const y = ((u.c * alto + vel * t) % alto + alto) % alto - alto / 2; n.position.set(centro.x + Math.cos(a) * q, centro.y + y, centro.z + Math.sin(a) * q); const e = lerp(9, 17, u.d) * esc; n.scale.set(e, e * .5, 1); n.material.opacity = op * clamp((alto / 2 - Math.abs(y)) / 6); }); }
function rayas(t, centro, vel = 26, R = 5, op = .6) { S.ray.visible = true; S.ray.material.opacity = op; const k = new T.Matrix4(), q = new T.Quaternion(); S.rayD.forEach((d, i) => { const a = d[0] * 6.283, h = 24, y = ((d[2] * h + vel * (.8 + d[3] * .5) * t) % h) - h / 2, r = R * (.55 + d[1] * 1.3); k.compose(V(centro.x + Math.cos(a) * r, centro.y + y, centro.z + Math.sin(a) * r), q, V(1, .7 + d[3] * 1.8, 1)); S.ray.setMatrixAt(i, k); }); S.ray.instanceMatrix.needsUpdate = true; }
// coloca un conjunto de muebles (con su disposición de la casa) en cualquier sitio y giro
function conjunto(ids, ancla, pos, q) { ids.forEach(i => { const o = S.m(i); o.visible = true; o.position.copy(o.userData.casa).sub(ancla).applyQuaternion(q).add(pos); o.quaternion.copy(q); }); }
const Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ'));

function patalea(p, t, s = 0) { const u = p.userData; p.pose('pie'); u.bi.a.rotation.z = -2.3 + Math.sin(t * 13 + s) * .5; u.bd.a.rotation.z = 2.3 + Math.sin(t * 14 + s + 1) * .5; u.bi.b.rotation.z = -.4; u.bd.b.rotation.z = .4; u.pi.a.rotation.x = Math.sin(t * 11 + s) * .8; u.pd.a.rotation.x = -Math.sin(t * 11 + s) * .8; u.pi.b.rotation.x = .7; u.pd.b.rotation.x = .7; }
function poses(t) { const g = S.g;
  g.sofa.pose('sentada'); g.sofa.userData.bi.a.rotation.x = g.sofa.userData.bd.a.rotation.x = -.5;
  g.cama.pose('tumbada'); { const u = g.cama.userData; u.bi.a.rotation.z = -1.15; u.bd.a.rotation.z = 2.5; u.bd.b.rotation.z = -.5; u.pi.a.rotation.z = -.25; u.pd.a.rotation.z = .3; u.pd.b.rotation.x = .0; }
  g.tumbona.pose('pie'); { const u = g.tumbona.userData, i = 1.02; u.cuerpo.position.y = .12; u.cuerpo.rotation.x = -i; u.pi.a.rotation.x = -Math.PI / 2 + i + .02; u.pd.a.rotation.x = -Math.PI / 2 + i - .5; u.pd.b.rotation.x = .95; u.pi.a.rotation.z = -.06; u.bi.a.rotation.z = -2.25; u.bd.a.rotation.z = 2.25; u.bi.b.rotation.z = -2.05; u.bd.b.rotation.z = 2.05; }
  g.novio.pose('pie'); g.novia.pose('pie'); g.ramo.visible = false; }

// ---------- render ----------
export function render(t, M) {
  const g = S.g, L = S.L, vi = M.villa, P = f => M.ini(f), pal = M.palabra;
  // estado base
  S.pivote.visible = true; S.pivote.scale.set(1, 1, 1); S.pivote.position.set(0, 0, 0); S.pivote.quaternion.identity();
  vi.estructura.children.forEach(m => { m.material = m.userData.mat; }); vi.corte('maqueta'); vi.estructura.children.forEach(m => { if (m.userData.nunca) m.visible = false; });
  L.forEach(o => { o.visible = false; o.scale.setScalar(1); }); g.novio.visible = g.novia.visible = false; g.novio.quaternion.identity(); g.novia.quaternion.identity(); poses(t);
  S.nubes.forEach(n => n.visible = false); S.ray.visible = false; S.tab.visible = S.suelo.visible = false; S.hojaP.visible = S.lin.visible = false; Object.values(S.cota).forEach(b => b.visible = false); S.tl.style.opacity = S.ta.style.opacity = 0; S.flash.style.opacity = 0;
  S.pant.visible = false; S.lam.forEach(l => l.intensity = 0); S.pantallas.forEach(x => x.emissiveIntensity = 0); M.r.toneMappingExposure = 1.5; M.scene.environmentIntensity = .3; cielo('#bcd5ec', '#e6eef5');

  document.getElementById('tag').style.opacity = t >= P(9) - .1 && t < P(10) - .06 ? 0 : 1;
  M.cam.near = .03; { const e = document.getElementById('tag').style, pl = t >= pal(8, 5) + .1 && t < P(9) - .1; e.color = pl ? '#4F6175' : ''; e.textShadow = pl ? 'none' : ''; e.bottom = pl ? '128px' : ''; }
  const c2 = P(2) - .04, c2b = pal(2, 5) - .1, c3 = P(3) - .06, c4 = P(4) - .05, c5 = P(5) - .05, c6 = P(6) - .12, c7 = pal(7, 0) - .05, c7b = pal(7, 1) - .05, c9 = P(9) - .1, c10 = P(10) - .06;
  if (t < c2b) caida(t, M, c2);
  else if (t < c3) nube(t, M, c2b, c3);
  else if (t < c4) sofa(t, M, c3, c4);
  else if (t < c5) cama(t, M, c4, c5);
  else if (t < c6) tumbona(t, M, c5, c6);
  else if (t < c7b) arriba(t, M, c6, c7, c7b);
  else if (t < c9) metros(t, M, c7b, c9);
  else if (t < c10) tabique(t, M, c9, c10);
  else vuelta(t, M, c10);
}

// 1 · la casa se inclina, gira 180° en «boca abajo» y suelta los muebles; 2 · los vemos venir desde abajo
function actitud(t, M) {
  const B = M.palabra(1, 5) - .08, A = M.palabra(1, 6) + .06;
  const pre = tramo(t, -.5, B), k = tramo(t, B, A), kk = k < .5 ? .5 * Math.pow(2 * k, 2.1) : 1 - Math.pow(-2 * k + 2, 2.6) / 2;
  const th0 = -7 + 23 * pre * pre + Math.sin(t * 9) * .8 * pre;
  let th = lerp(th0, 180, kk), ps = lerp(-6 * pre, 180, kk); const d = t - A; if (d > 0) th += 7 * Math.exp(-d * 6) * Math.sin(d * 17);
  return {q: giro(th, ps), k: kk, A, B};
}
function caida(t, M, c2) {
  const g = S.g, {q, k, A} = actitud(t, M); S.pivote.quaternion.copy(q);
  const abajo = V(0, -1, 0); g.novio.visible = true;
  S.L.forEach(o => { const u = o.userData; if (u.alto) return; o.visible = true; const d = t - u.cae;
    if (u.fijo || d <= 0) { pega(o, q); if (!u.fijo && d > -.3) { const z = (d + .3) * .05; o.position.x += Math.sin(t * 90 + u.f * 9) * z; o.position.z += Math.cos(t * 83 + u.f * 7) * z; } return; }
    pega(o, S.Rf); const r = Math.hypot(o.position.x, o.position.z), emp = r < 2.2 ? 1.5 : .35; // los del centro se abren: no se estampan contra la cámara
    const e = u.i === 5 ? 0 : Math.max(0, d - .16); o.position.x += (r < .3 ? 1 : o.position.x / r) * emp * e * 1.2; o.position.z += (r < .3 ? .3 : o.position.z / r) * emp * e * 1.2; o.position.y -= 3.2 * d + .5 * G * d * d;
    o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(u.eje, u.i === 5 ? .35 * d : u.w * Math.pow(e, 1.25)));
    if (u.i === 5) o.position.add(V(-.55, 0, -.72).applyQuaternion(S.Rf).multiplyScalar(clamp(d / 1.2))); });   // la alfombra tapa el objetivo: hace de cortinilla
  // el que estaba de pie en la terraza
  { const n = g.novio, pie = V(1.55 - C[0], -C[1], -4.3 - C[2]), cae = S.t0 + .26, d = t - cae; n.quaternion.copy(q).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), -.8)); n.position.copy(pie).applyQuaternion(d > 0 ? S.Rf : q);
    if (d > 0) { patalea(n, t); n.position.y -= 2.6 * d + .5 * G * d * d; n.position.x -= d * .5; } else { const u = n.userData, a = k > .5 ? 2.7 * Math.min(1, (t - A + .25) * 5) : 0; if (k > .5) { u.bi.a.rotation.z = -Math.max(.1, a) * (1 + .08 * Math.sin(t * 40)); u.bd.a.rotation.z = Math.max(.1, a) * (1 + .08 * Math.cos(t * 37)); } else { u.bd.a.rotation.z = 2.5 + Math.sin(t * 12) * .35; } } }
  sol(M, V(-.55, .75, .5).applyQuaternion(q), 5, '#ffedd2', .5);
  if (t < c2) {
    const e = lerp(43, -34, suave(tramo(t, M.palabra(1, 5) + .02, A))) * rad, dist = lerp(19.4 - .6 * tramo(t, 0, 1.3), 22, suave(tramo(t, 1.3, A))) + .8 * tramo(t, A, c2), az = lerp(.12, -.1, tramo(t, 0, c2));
    const d = S.dc.clone().applyAxisAngle(V(0, 1, 0), az), a = V(0, lerp(-1.1, -3.2, suave(tramo(t, 1.6, A + .2))) - 2.4 * suave(tramo(t, S.t0 + .3, c2)), 0);
    mira(M, d.multiplyScalar(Math.cos(e) * dist).add(V(0, Math.sin(e) * dist, 0)).add(a), a, 42); sacude(M, t, A, .35, .5);
    nubes(t, V(0, 0, 0), 1, 40, 75, 60, 2.2);
  } else { // desde abajo: la casa es el techo y todo se viene encima
    const k2 = tramo(t, c2, c2 + 1.5), up = V(0, 0, -1).applyQuaternion(S.Rf).applyAxisAngle(V(0, 1, 0), lerp(-.28, .22, k2)), h = lerp(-15.5, -13, k2);
    mira(M, V(.3, h, 0), V(0, 0, 0), 56, up); S.nubes.forEach((n, i) => { const u = n.userData; n.visible = true; n.position.set((u.a - .5) * 90, 40, (u.b - .5) * 130); n.scale.set(34, 17, 1); n.material.opacity = .9; });
  }
}

// 2b · caemos con todo; la casa se aleja por arriba
function nube(t, M, a, b) {
  const g = S.g, k = tramo(t, a, b), s = t - a; S.pivote.quaternion.copy(S.Rf); S.pivote.position.set(1, 17 + s * 7, -26);
  const ids = [1, 0, 14, 12, 22, 10, 4, 17, 18, 27, 41, 34, 42, 43, 32, 24, 65, 67, 38, 11, 46, 28, 30, 5, 2, 20, 16, 50, 33, 45, 66, 54, 52];
  ids.forEach((i, n) => { if (i === 65) return; const o = S.m(i), u = o.userData, an = n * 2.4 + 1, r = 1.7 + Math.sqrt(n) * 1.05; o.visible = true; o.position.set(Math.cos(an) * r * .72, 5.6 - n * .39 + Math.sin(t * 1.5 + n) * .25 + (u.b - .5) * s * 1.2, Math.sin(an) * r - 3); o.quaternion.copy(Q(u.a * 2 - 1, u.b * 6, u.f * 2 - 1)).premultiply(new T.Quaternion().setFromAxisAngle(u.eje, u.w * .55 * s)); });
  g.novio.visible = true; patalea(g.novio, t); g.novio.position.set(-.9 + s * .2, -.9, 3.0); g.novio.quaternion.copy(Q(.5, .5, 2.4 + s * .9));
  sol(M, V(-.5, .8, .7), 5, '#ffedd2', .6, 13); mira(M, V(lerp(-.8, .9, k), lerp(-4.4, -3.2, k), lerp(11.2, 8.6, suave(k))), V(0, lerp(1.6, .6, k), -2), 52, null, lerp(-.10, .10, k));
  nubes(t, V(0, 0, -10), 20, 18, 34, 60, 1.1); rayas(t, V(0, 0, 0), 30, 5, .55);
}

// 3 · el sofá, con el partido puesto
function sofa(t, M, a, b) {
  const g = S.g, k = tramo(t, a, b), s = t - a, gol = tramo(t, M.palabra(3, 7) - .02, M.palabra(3, 7) + .14); S.pivote.visible = false;
  const an = V(4.75, .5, -6.6), q = Q(lerp(.05, .24, k), lerp(-.25, .15, k), lerp(.14, -.10, k)); conjunto([1, 5], an, V(-.1, .55 + Math.sin(s * 3) * .08, 0), q);
  const tv = S.m(23); tv.visible = true; S.pant.visible = true; tv.position.set(lerp(-.55, -.2, k), lerp(-.50, -.40, k), 2.7); tv.scale.setScalar(1.1);
  tv.quaternion.copy(Q(-.75, lerp(-.3, .12, k), lerp(-.14, .1, k)).multiply(Q(0, Math.PI, 0)));
  S.balon.position.set(lerp(-.2, .60, sale(tramo(t, a + .5, M.palabra(3, 7)))), .06 * Math.sin(s * 5), .004);
  const u = g.sofa.userData; for (const x of [u.bi, u.bd]) { x.a.rotation.x = lerp(-.5, -2.85, gol); x.b.rotation.x = lerp(-.75, -.15, gol); } u.bi.a.rotation.z = lerp(-.1, -.35, gol); u.bd.a.rotation.z = lerp(.1, .35, gol); u.cuerpo.position.y += .10 * Math.sin(Math.PI * tramo(t, M.palabra(3, 7), M.palabra(3, 7) + .4)); u.cuerpo.rotation.x = lerp(.12, -.15, gol);
  const pl = S.m(22); pl.visible = true; pl.position.set(-2.3, 2.6 + s * .4, -2.2); pl.quaternion.copy(Q(.4, 0, .7 + s * .8)); const pq = S.m(18); pq.visible = true; pq.position.set(2.0, -2.8 + s * .5, -1.2); pq.quaternion.copy(Q(.3, s, -.6 - s * .6)); const cu = S.m(41); cu.visible = true; cu.position.set(1.6, 3.0 + s * .3, -1.5); cu.quaternion.copy(Q(1, s * 1.2, .8));
  sol(M, V(-.5, .8, .75), 5, '#ffedd2', .6, 5); mira(M, V(lerp(-1.4, .6, k), lerp(3.6, 3.0, k), lerp(7.6, 6.9, suave(k))), V(.05, .42, .3), 43, null, lerp(.08, -.06, k)); sacude(M, t, M.palabra(3, 7) + .05, .06, .35);
  nubes(t, V(0, 0, 0), 24, 16, 32, 50, 1); rayas(t, V(0, 0, 0), 30, 4.2, .6);
}

// 4 · la cama, desde arriba, con alguien que ni se entera
function cama(t, M, a, b) {
  const s = t - a, k = tramo(t, a, b); S.pivote.visible = false;
  conjunto([0, 3], V(4.7, .5, -3.43), V(0, -1.2 * k * k, 0), Q(lerp(.32, .12, k), Math.PI + lerp(.55, .1, k), lerp(-.22, .08, k))); S.m(3).position.y -= .5; 
  const o = S.m(42); o.visible = true; o.position.set(-1.3, -2.6, -3); o.quaternion.copy(Q(.6, s, .5)); const p = S.m(32); p.visible = true; p.position.set(1.5, -2.8, 3.1); p.quaternion.copy(Q(.6, s, -.5));
  sol(M, V(-.6, .9, .4), 5, '#ffedd2', .6, 5); mira(M, V(.2, 6.6, 2.6), V(0, 0, .1), 42, null, lerp(-.1, .06, k));
  S.nubes.forEach((n, i) => { const u = n.userData, z = -34 + ((u.c * 30 + 26 * t) % 30); n.visible = true; n.position.set((u.a - .5) * 34, z, (u.b - .5) * 44); const e = 12 + u.d * 9; n.scale.set(e, e * .6, 1); n.material.opacity = .95 * clamp((z + 34) / 5) * clamp((-4 - z) / 6); }); 
}

// 5 · la tumbona de agosto
function tumbona(t, M, a, b) {
  const s = t - a, k = tramo(t, a, b); S.pivote.visible = false; const fuera = Math.pow(tramo(t, b - .16, b + .05), 2);
  conjunto([14], V(1.77, .34, -7.34), V(0, .3 - 6 * fuera, 0), Q(lerp(-.12, .1, k), lerp(1.0, .75, k), lerp(.10, -.12, k)));
  const o = S.m(12); o.visible = true; o.position.set(-1.35, 1.35 + s * .25 - 9 * fuera, -1.7); o.quaternion.copy(Q(.35, s * .6, -.45 - s * .35)); const o2 = S.m(15); o2.visible = true; o2.position.set(1.7, -2.6 + s * .5, -2.6); o2.quaternion.copy(Q(.6, .6, 1 + s * .5)); const o3 = S.m(34); o3.visible = true; o3.position.set(-.9, -1.75 + s * .15, .4); o3.quaternion.copy(Q(.3, s, .5 + s * .5));
  sol(M, V(-.4, .8, .8), 5.4, '#ffe6c0', .6, 4); mira(M, V(lerp(-.5, .4, k), lerp(1.5, 1.9, k), lerp(4.7, 4.1, k)), V(0, .55, 0), 43, null, lerp(-.06, .07, k));
  nubes(t, V(0, 0, 0), 24, 16, 32, 50, 1); rayas(t, V(0, 0, 0), 30, 3.2, .6);
}

// 6-7 · ¿y qué se queda arriba? La casa vacía, boca abajo
function arriba(t, M, a, c7, b) {
  const R = S.Rf; S.pivote.quaternion.copy(R); S.L.forEach(o => { if (o.userData.fijo && !o.userData.alto) { o.visible = true; pega(o, R); } });
  sol(M, V(-.5, .75, .55).applyQuaternion(R), 4.4, '#f3f4f6', .55);
  const wc = S.m(10), tw = c7 - .78, d = t - tw; if (t < c7) { wc.visible = true; pega(wc, R); if (d > 0) { wc.position.y -= 1.5 * d + .5 * G * d * d; wc.quaternion.premultiply(Q(d * 1.5, 0, d * 2.4)); } else if (d > -.35) wc.position.x += Math.sin(t * 90) * .03; }
  if (t < c7) { const k = sale(tramo(t, a - .06, a + .34)), z = tramo(t, a, c7), dd = S.dc.clone().applyAxisAngle(V(0, 1, 0), lerp(2.55, 2.25, z));
    mira(M, dd.multiplyScalar(lerp(20, 16.5, z)).add(V(0, lerp(-17, -15.5, z), 0)), V(0, lerp(-15, -1.6, k), 0), 42); nubes(t, V(0, 10, 0), 1, 40, 70, 60, 2.2); }
  else { const k = tramo(t, c7, b); mira(M, V(lerp(-4.5, -1.5, k), lerp(-6.4, -5.8, k), lerp(2.6, 1.0, k)), V(lerp(-.5, .8, k), 0, lerp(-1.5, -2.6, k)), 58, null, lerp(-.10, .02, k)); nubes(t, V(0, 10, 0), 1, 40, 70, 60, 2.2); }
}

// 7b-8 · metros: las cotas; y con «enseñando» se aplasta y es un plano
function metros(t, M, a, b) {
  const R = S.Rf, te = M.palabra(8, 5) + .1, ap = entra(tramo(t, te - .3, te)), plano = t >= te; S.pivote.quaternion.copy(R); S.pivote.scale.y = lerp(1, .02, ap);
  S.L.forEach(o => { if (o.userData.fijo && !o.userData.alto && t < te - .3) { o.visible = true; pega(o, R); } });
  const kl = sale(tramo(t, a - .05, a + .4)), ka = sale(tramo(t, a + .2, a + .6)), c = S.cota; Object.values(c).forEach(x => x.visible = true);
  c.l.scale.z = Math.max(.001, kl); c.l.position.z = -7.025 * kl; c.l1.position.z = -14.05 * kl; c.a.scale.x = Math.max(.001, ka); c.a.position.x = 4.55 * ka; c.a1.position.x = 9.1 * ka; c.a0.visible = c.a.visible = c.a1.visible = ka > 0;
  if (plano) { S.hojaP.visible = S.lin.visible = true; M.villa.estructura.children.forEach(m => { m.material = S.pm[m.userData.tipo] ?? S.pm.bajo; if (/^Vidrio/.test(m.name)) m.visible = false; }); }
  sol(M, V(-.35, .85, .4).applyQuaternion(R), 4.4, '#f3f4f6', .55);
  M.cam.near = 4; const k = tramo(t, a, te), k2 = tramo(t, te, b), n = V(0, 0, -1).applyQuaternion(R).applyAxisAngle(V(0, 1, 0), lerp(.10, 0, suave(k)) + .05 * k2), of = V(.62, 0, .75).applyQuaternion(R);
  mira(M, V(of.x, lerp(-32.5, -30.6, suave(k)) - 1.2 * sale(k2), of.z), V(of.x, 0, of.z), 46, n); sacude(M, t, te, .25, .4);
  M.cam.updateMatrixWorld(); S.pivote.updateMatrixWorld(true); const w = (x, z) => S.casa.localToWorld(V(x, 1.3, z)), al = (e, x, z, r, o) => { M.anclar(e, w(x, z)); e.style.transform += ` rotate(${r}deg)`; e.style.opacity = o; };
  al(S.tl, 10.05, -7.02, 90, clamp((kl - .5) * 3)); al(S.ta, 4.55, .95, 0, clamp((ka - .5) * 3));
  S.flash.style.opacity = plano ? .8 * (1 - tramo(t, te, te + .16)) : 0; cielo(plano ? '#a9c3dc' : '#bcd5ec', plano ? '#c9d9e8' : '#e6eef5');
}

// 9 · declararse a un tabique
function tabique(t, M, a, b) {
  const g = S.g, n = g.novio, u = n.userData, k = tramo(t, a, b), pt = M.palabra(9, 5); S.pivote.visible = false; S.tab.visible = S.suelo.visible = true; S.tab.position.set(.75, 0, 0);
  const of = sale(tramo(t, a + .15, a + .5)), baja = suave(tramo(t, pt + .25, pt + .6)); n.visible = true; n.position.set(-.62, 0, 0); n.quaternion.copy(Q(0, Math.PI / 2, 0)); g.ramo.visible = true;
  n.pose('pie'); u.cuerpo.position.y = .90 - .40 * of; u.pi.a.rotation.x = -1.45 * of; u.pi.b.rotation.x = 1.5 * of; u.pd.a.rotation.x = .12 * of; u.pd.b.rotation.x = 1.45 * of;
  for (const x of [u.bi, u.bd]) { x.a.rotation.x = lerp(-1.75, -.75, baja); x.b.rotation.x = -.35; } u.bi.a.rotation.z = .28; u.bd.a.rotation.z = -.28; u.cabeza.rotation.x = lerp(-.32 * of, .5, baja); u.cuerpo.rotation.x = lerp(0, .16, baja);
  const h = (.90 - .40 * of); g.ramo.position.set(0, h + lerp(.60, .22, baja), lerp(.56, .50, baja)); g.ramo.rotation.x = lerp(.35, 1.5, baja);
  S.tab.rotation.y = 0;
  sol(M, V(-.75, .8, .75), 4.6, '#fff2df', .6, 4, V(0, 1, 0)); mira(M, V(lerp(-2.7, -2.0, k), lerp(1.45, 1.6, k), lerp(6.7, 5.7, suave(k))), V(.03, 1.34, 0), 39, null, 0);
  cielo('#c3d6e8', '#e9eff5'); 
}

// 10 · todo vuelve a su sitio y se enciende la luz
function vuelta(t, M, a) {
  const g = S.g, Id = new T.Quaternion(), luz = suave(tramo(t, S.je + .44, S.je + .80)), golpeS = S.je + .04;
  S.L.forEach(o => { const u = o.userData; if (u.alto) return; o.visible = true; if (u.fijo) return pega(o, Id); const D = .85, k = (t - (u.vuelve - D)) / D; pega(o, Id); if (k >= 1) { const d = t - u.vuelve; o.position.y += Math.abs(Math.sin(d * 15)) * .16 * Math.exp(-d * 9); return; }
    const q = clamp(k), p1 = o.position.clone(), r = Math.hypot(p1.x, p1.z) || 1, an = Math.atan2(p1.z, p1.x) + 1.4, h = suave(tramo(q, 0, .8)), p0 = V(Math.cos(an) * 12, -9, Math.sin(an) * 12), pm = V(p1.x * 1.5 + Math.cos(an) * 5, 7, p1.z * 1.4 + Math.sin(an) * 5), enc = p1.clone().add(V(0, 2.4, 0));
    const c = p0.clone().multiplyScalar((1 - h) ** 2).addScaledVector(pm, 2 * h * (1 - h)).addScaledVector(enc, h * h); o.position.copy(c); if (q > .8) o.position.y = p1.y + 2.4 * (1 - entra((q - .8) / .2)); o.quaternion.setFromAxisAngle(u.eje, u.w * 1.6 * (1 - h) ** 1.4); });
  // la gente, ya en su casa
  S.pant.visible = false; const n = g.novio, p = g.novia, ll = tramo(t, S.je + .02, S.je + .38), salto = (1 - ll) ** 2 * 5; n.visible = p.visible = ll > 0; g.ramo.visible = true;
  n.position.set(1.15 - C[0], -C[1] + salto, -4.75 - C[2]); n.quaternion.copy(Q(0, .15, 0)); p.position.set(1.42 - C[0], -C[1] + salto * 1.2, -3.75 - C[2]); p.quaternion.copy(Q(0, Math.PI + .2, 0));
  { const u = n.userData; for (const x of [u.bi, u.bd]) { x.a.rotation.x = -1.2; x.b.rotation.x = -.4; } u.bi.a.rotation.z = .28; u.bd.a.rotation.z = -.28; g.ramo.position.set(0, 1.28, .48); g.ramo.rotation.x = .3; const w = p.userData; w.bi.a.rotation.z = .1; w.bd.a.rotation.z = -.1; w.bi.a.rotation.x = w.bd.a.rotation.x = -.75; w.bi.b.rotation.x = w.bd.b.rotation.x = -1.0; w.cabeza.rotation.x = .12; }
  const dir = mezcla(V(-.5, .8, .5).normalize(), V(-.80, .42, .42).normalize(), luz); sol(M, dir, lerp(4.6, 4.3, luz), '#' + new T.Color('#f6f3ee').lerp(new T.Color('#ffab68'), luz).getHexString(), lerp(.55, .34, luz));
  S.lam.forEach((l, i) => l.intensity = luz * [22, 14, 12][i]); S.pantallas.forEach(x => x.emissiveIntensity = luz * 1.6); M.scene.environmentIntensity = lerp(.3, .2, luz);
  const mix = (x, y) => '#' + new T.Color(x).lerp(new T.Color(y), luz).getHexString(); cielo(mix('#bcd5ec', '#8fb0d2'), mix('#e6eef5', '#ffd9b3'));
  const k = suave(tramo(t, a, S.je + .55)), z = tramo(t, S.je + .3, M.tl.duracion - 3), e = lerp(50, 36, k) * rad, dist = lerp(25, 17.2, k) - 3.2 * z, d = S.dc.clone().applyAxisAngle(V(0, 1, 0), lerp(-.5, .16, k) + .10 * z), c = V(lerp(0, -1.3, k), -.3, lerp(0, 1.0, k));
  mira(M, d.multiplyScalar(Math.cos(e) * dist).add(V(0, Math.sin(e) * dist, 0)).add(c), c, 40); sacude(M, t, golpeS, .16, .35); sacude(M, t, S.m(0).userData.vuelve, .10, .3);
  nubes(t, V(0, -8, 0), .6, 40, 70, 50, 2, .8);
}
