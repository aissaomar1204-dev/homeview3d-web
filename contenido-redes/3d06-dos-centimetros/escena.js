// Reel 3d06 · Menos de dos centímetros
// Todo el mundo de papel está a su medida exacta: 1 unidad = 1 cm de mesa = 1 m de plano (1:100). Por eso ella (1,72)
// mide 1,72 cm de la regla, la moneda 2,33 cm y el lápiz 17,5 cm, y el plano coincide con la villa punto por punto.
import {clamp, lerp, tramo, suave, sale, entra, rebote, azar} from '../motor/motor.js';

const TINTA = '#0E1B2B', ROJO = '#B3261E';
const P0 = [4.45, 1.35];                      // ella junto a la regla (x, z), en el margen sur del plano
const SAL = [3.86, -5.75];                    // ella en el salón: el mismo punto en el papel y en la casa
const SOFA = [4.42, -6.86];                   // su sitio
const PUNTA = [5.5, .75];                     // donde se clava el lápiz
let G = {};

// ---------- ayudas ----------
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
function tex(M, w, h, f, o = {}) { const t = new M.T.CanvasTexture(lienzo(w, h, f)); t.colorSpace = M.T.SRGBColorSpace; t.anisotropy = 16; Object.assign(t, o); return t; }
const amort = (t, t0, f, c) => t < t0 ? 0 : Math.sin((t - t0) * f) * Math.exp(-(t - t0) * c);   // vibración que se apaga
const salto = (t, t0, h, d) => { const k = (t - t0) / d; return k <= 0 || k >= 1 ? 0 : 4 * h * k * (1 - k); };

function postura(p, a, fa, b, fb, k) {        // mezcla de dos posturas del maniquí
  const u = p.userData, ps = [u.cuerpo, u.cabeza, ...[u.pi, u.pd, u.bi, u.bd].flatMap(m => [m.a, m.b])];
  p.pose(a, fa); if (k <= 0) return; const r = ps.map(o => [o.rotation.x, o.rotation.y, o.rotation.z]), y = u.cuerpo.position.y;
  p.pose(b, fb); ps.forEach((o, i) => o.rotation.set(lerp(r[i][0], o.rotation.x, k), lerp(r[i][1], o.rotation.y, k), lerp(r[i][2], o.rotation.z, k)));
  u.cuerpo.position.y = lerp(y, u.cuerpo.position.y, k);
}

// ---------- plano ----------
function hacerPlano(M) {
  const {T, villa} = M, g = new T.Group(), pos = [], idx = [];
  const quad = (a, b, w) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, i = pos.length / 3;
    pos.push(a[0] + nx, 0, a[1] + nz, a[0] - nx, 0, a[1] - nz, b[0] - nx, 0, b[1] - nz, b[0] + nx, 0, b[1] + nz); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const linea = (ps, w = .03, cerrar) => { for (let i = 0; i < ps.length - 1; i++) quad(ps[i], ps[i + 1], w); if (cerrar) quad(ps[ps.length - 1], ps[0], w); };
  const rect = (x0, z0, x1, z1, w = .022) => linea([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], w, true);
  const arco = (cx, cz, r, a0, a1, w = .026) => { const n = 40, ps = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); ps.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } linea(ps, w); };
  // muros: el corte real del modelo a 1,15 m, aplastado sobre el papel. Se quitan muebles que también llevan corte.
  const mueble = [[7.28, -1.78], [7.72, -4.73], [.25, -12.48], [4.55, -1.79], [6.38, -11.16], [6.38, -11.71], [6.38, -12.26], [4.22, -9.5], [7.81, -6.92], [7.7, -4.1]];
  villa.porTipo.corte.forEach(m => { m.updateWorldMatrix(true, false); const a = m.geometry.attributes.position, ix = m.geometry.index.array, v = M.V(0, 0, 0), P = [], id = new Map(), rep = [];
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); P.push([v.x, v.z]); const k = Math.round(v.x * 200) + ',' + Math.round(v.z * 200); if (!id.has(k)) id.set(k, i); rep[i] = id.get(k); }
    const pa = P.map((_, i) => i), f = x => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
    for (let i = 0; i < ix.length; i += 3) { const r = f(rep[ix[i]]); pa[f(rep[ix[i + 1]])] = r; pa[f(rep[ix[i + 2]])] = r; }
    const min = {}; for (const i of ix) { const r = f(rep[i]), q = min[r] ??= [9e9, 9e9]; q[0] = Math.min(q[0], P[i][0]); q[1] = Math.min(q[1], P[i][1]); }
    for (let i = 0; i < ix.length; i += 3) { const q = min[f(rep[ix[i]])]; if (mueble.some(e => Math.abs(e[0] - q[0]) < .012 && Math.abs(e[1] - q[1]) < .012)) continue;
      for (let j = 0; j < 3; j++) { idx.push(pos.length / 3); pos.push(P[ix[i + j]][0], 0, P[ix[i + j]][1]); } } });
  // puertas abatibles: hoja y arco (bisagra, radio, ángulos)
  const PI = Math.PI;
  arco(7.41, -4.76, .75, PI / 2, PI, .03); linea([[7.41, -4.76], [7.41, -4.01]], .05);          // dormitorio principal
  arco(6.76, -1.8, .69, PI / 2, PI); arco(7.09, -9.58, .71, -PI / 2, -PI); arco(6.11, -9.58, .71, -PI / 2, -PI); arco(3.4, -9.41, .74, 0, PI / 2); arco(1.33, -11.2, .75, PI / 4, 0);
  // huecos: ventanas y ventanales (dos líneas finas de lado a lado)
  for (const [x, z0, z1] of [[9, -3.9, -2.1], [9, -.98, -.47], [9, -9.28, -8.72], [9, -11.6, -10.3], [.1, -10.8, -9.6], [3.1, -8.2, -5.1], [3.1, -4, -2.45], [3.1, -1.45, -.55]]) { for (const d of [-.09, .09]) linea([[x + d, z0], [x + d, z1]], .022); linea([[x, z0], [x, z1]], .016); }
  for (const d of [-.09, .09]) linea([[4.45, -12.6 + d], [5.45, -12.6 + d]], .022);
  // terraza, patio y escalera
  linea([[3, 0], [0, 0], [0, -8.3]], .05); linea([[3, -.18], [.18, -.18], [.18, -8.3]], .03); linea([[4.2, -12.7], [4.2, -14.05], [9.1, -14.05], [9.1, -12.7]], .05); linea([[4.38, -12.7], [4.38, -13.87], [8.92, -13.87], [8.92, -12.7]], .025);
  for (let i = 0; i <= 13; i++) linea([[7.95, -4.85 - i * .277], [8.9, -4.85 - i * .277]], .018); linea([[8.42, -5], [8.42, -8.2], [8.3, -8]], .02);
  // muebles, en línea fina
  linea([[3.9, -7.6], [6.33, -7.6], [6.33, -5.3], [5.5, -5.3], [5.5, -6.65], [3.9, -6.65]], .024, true); linea([[4.7, -7.6], [4.7, -6.65]], .016); linea([[5.5, -7.6], [5.5, -6.65]], .016); linea([[5.5, -6.6], [6.33, -6.6]], .016);
  rect(3.87, -4.19, 5.73, -2.24); rect(4, -2.75, 4.75, -2.32, .016); rect(4.88, -2.75, 5.62, -2.32, .016); linea([[3.87, -3.7], [5.73, -3.7]], .016); rect(3.42, -2.5, 3.8, -2.15, .016); rect(5.8, -2.5, 6.16, -2.15, .016);
  rect(3.52, -11.93, 5.42, -10.27); rect(3.6, -11.8, 4, -11.15, .016); rect(3.6, -11.05, 4, -10.4, .016); rect(.62, -10.52, 1.6, -8.67); rect(1.95, -10.52, 2.93, -8.67); rect(.25, -12.48, 2.75, -11.92); linea([[.25, -12.2], [2.75, -12.2]], .014);
  rect(7.28, -1.78, 8.9, -1.25, .018); rect(7.72, -4.73, 8.9, -4.17, .018); arco(3.95, -.95, .66, 0, 2 * PI); arco(4.88, -.68, .2, 0, 2 * PI); arco(5.52, -.68, .2, 0, 2 * PI); arco(6.62, -.47, .26, 0, 2 * PI); rect(6.38, -12.4, 6.8, -10.7, .018); arco(8.6, -10.55, .2, 0, 2 * PI); arco(8.6, -9.95, .2, 0, 2 * PI);
  rect(.61, -8.3, 1.29, -6.38); rect(1.43, -8.3, 2.11, -6.38); rect(1.82, -2.2, 2.98, -.25); arco(.61, -.67, .35, 0, 2 * PI);
  // cotas: cadena al oeste y al sur, con sus rayitas
  const cotaZ = (x, zs) => { linea([[x, zs[0] + .3], [x, zs[zs.length - 1] - .3]], .02); for (const z of zs) { linea([[x - .14, z + .14], [x + .14, z - .14]], .035); linea([[x + .25, z], [Math.min(x + 1.2, -.25), z]], .012); } };
  const cotaX = (z, xs) => { linea([[xs[0] - .3, z], [xs[xs.length - 1] + .3, z]], .02); for (const x of xs) { linea([[x - .14, z + .14], [x + .14, z - .14]], .035); linea([[x, z - .25], [x, z - .6]], .012); } };
  cotaZ(-1, [0, -2.1, -4.8, -8.3, -12.7, -14.05]); cotaZ(-1.9, [0, -14.05]); cotaX(-15.1, [0, 3.1, 6.2, 9.1]);
  // marco de la lámina
  linea([[-14.6, 6.9], [-14.6, -19.7], [23.6, -19.7], [23.6, 6.9]], .07, true);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mt = o => new T.MeshBasicMaterial({color: '#0b1420', side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o});
  const tinta = new T.Mesh(geo, mt()); tinta.position.y = .004; tinta.renderOrder = 1; g.add(tinta);
  const letrero = (txt, x, z, alto, fuente = 'Gloock', peso = 400, giro = 0) => {   // texto impreso en el papel; x, z = centro; alto = altura de letra
    const px = 220, c = document.createElement('canvas'); let q = c.getContext('2d'); q.font = `${peso} ${px}px "${fuente}"`; const w = Math.ceil(q.measureText(txt).width) + 40; c.width = w; c.height = px * 1.4; q = c.getContext('2d'); q.font = `${peso} ${px}px "${fuente}"`; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText(txt, 20, px * .7);
    const t = new T.CanvasTexture(c); t.anisotropy = 16; const e = alto / (px * .7), m = new T.Mesh(new T.PlaneGeometry(w * e, px * 1.4 * e), mt({map: t, color: '#0b1420'})); m.rotation.set(-Math.PI / 2, 0, giro); m.position.set(x, .005, z); m.renderOrder = 2; g.add(m); return m; };
  letrero('ESCALA 1:100', 4.2, 3.35, .92); 
  letrero('SALÓN', 4.55, -5.55, .42, 'Hanken Grotesk', 800); letrero('DORMITORIO 1', 4.8, -3.2, .2, 'Hanken Grotesk', 700); letrero('TERRAZA', 1.6, -4.3, .36, 'Hanken Grotesk', 800); letrero('BAÑO', 5.3, -1.35, .18, 'Hanken Grotesk', 700); letrero('PASILLO', 5.2, -9.02, .2, 'Hanken Grotesk', 700); letrero('DORMITORIO 3', 4.6, -11.1, .18, 'Hanken Grotesk', 700); letrero('DORMITORIO 2', 1.75, -9.5, .18, 'Hanken Grotesk', 700); letrero('PATIO', 6.5, -13.35, .24, 'Hanken Grotesk', 700);
  letrero('14,05', -2.15, -7, .24, 'Hanken Grotesk', 700, Math.PI / 2); letrero('9,10', 4.6, -15.4, .24, 'Hanken Grotesk', 700);
  return g;
}

// ---------- mano del comercial: cápsulas fundidas (superficie suave) ----------
function hacerMano(M) {
  const {T, V} = M, g = new T.Group(), S = [];
  const c = (a, b, r0, r1 = r0) => S.push([a, b, r0, r1]);
  c([0, .74, 0], [0, 2.7, .12], .74, .82); c([0, 2.7, .12], [0, 5.2, .28], .8, .88); c([0, 5.2, .28], [.15, 9.4, 0], .88, 1.05);   // índice
  [[2.05, 9.6, 1.02], [4, 9.9, .97], [5.75, 10.5, .84]].forEach(([x, y, r], i) => { const e = 1 - i * .07; c([x, y, 0], [x - .05, y - 2.3 * e, 3.2 * e], r, r * .95); c([x - .05, y - 2.3 * e, 3.2 * e], [x - .12, y + .4, 4.5 * e], r * .95, r * .88); c([x - .12, y + .4, 4.5 * e], [x - .1, y + 1.8, 3 * e], r * .86, r * .75); });
  c([.15, 9.4, 0], [.9, 16.5, .2], 1.15, 1.5); c([2.05, 9.6, 0], [2, 16.5, .2], 1.2, 1.6); c([4, 9.9, 0], [3.2, 16.5, .2], 1.15, 1.5); c([5.75, 10.5, 0], [4.2, 16.5, .2], 1, 1.4);
  c([.7, 15.6, .9], [-1.1, 12.9, 2.2], 1.35, 1.25); c([-1.1, 12.9, 2.2], [-.7, 10.2, 3.5], 1.15, .95); c([-.7, 10.2, 3.5], [.55, 8.5, 4.15], .92, .74); // pulgar
  c([1, 16, .2], [1.2, 24, 0], 1.7, 1.9); c([3.6, 16, .2], [3.4, 24, 0], 1.7, 1.9);
  const sdf = (x, y, z) => { let d = 9; for (const [a, b, r0, r1] of S) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], h = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)), e = Math.hypot(px - ux * h, py - uy * h, pz - uz * h) - lerp(r0, r1, h); const k = .32, m = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - m * m * k * .25; } return d; };
  // surface nets
  const s = .2, o = [-3.4, -.4, -2.4], N = [58, 106, 46], F = new Float32Array(N[0] * N[1] * N[2]), I = (i, j, k) => i + N[0] * (j + N[1] * k), pos = [], nor = [], cel = new Int32Array(F.length).fill(-1), ix = [];
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[I(i, j, k)] = sdf(o[0] + i * s, o[1] + j * s, o[2] + k * s);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let n = 0, x = 0, y = 0, z = 0; const q = (a, b) => { const u = F[I(i + a[0], j + a[1], k + a[2])], v = F[I(i + b[0], j + b[1], k + b[2])]; if (u < 0 === v < 0) return; const w = u / (u - v); n++; x += lerp(a[0], b[0], w); y += lerp(a[1], b[1], w); z += lerp(a[2], b[2], w); };
    for (const a of [0, 1]) for (const b of [0, 1]) { q([0, a, b], [1, a, b]); q([a, 0, b], [a, 1, b]); q([a, b, 0], [a, b, 1]); } if (!n) continue;
    const P = [o[0] + (i + x / n) * s, o[1] + (j + y / n) * s, o[2] + (k + z / n) * s], e = .05; cel[I(i, j, k)] = pos.length / 3; pos.push(...P); const nn = V(sdf(P[0] + e, P[1], P[2]) - sdf(P[0] - e, P[1], P[2]), sdf(P[0], P[1] + e, P[2]) - sdf(P[0], P[1] - e, P[2]), sdf(P[0], P[1], P[2] + e) - sdf(P[0], P[1], P[2] - e)).normalize(); nor.push(nn.x, nn.y, nn.z); }
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const u = F[I(i, j, k)] < 0, f = (v, a, b, c2, d) => { if (u === v < 0) return; const A = cel[I(...a)], B = cel[I(...b)], C = cel[I(...c2)], D = cel[I(...d)]; u ? ix.push(A, B, C, A, C, D) : ix.push(A, C, B, A, D, C); };
    f(F[I(i + 1, j, k)], [i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]); f(F[I(i, j + 1, k)], [i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]); f(F[I(i, j, k + 1)], [i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(ix);
  const pone = (gg, mat, y = 0) => { const m = new T.Mesh(gg, mat); m.castShadow = m.receiveShadow = true; m.position.y = y; g.add(m); return m; }, mm = (color, r = .6) => new T.MeshStandardMaterial({color, roughness: r});
  pone(geo, new T.MeshStandardMaterial({color: '#E3B897', roughness: .62, side: T.DoubleSide}));
  const una = pone(new T.SphereGeometry(1, 24, 16), mm('#f4d6c6', .3)); una.scale.set(.5, .72, .16); una.position.set(0, 1.15, -.68); una.rotation.x = -.05;
  const tubo = (r, h, y, mat) => { const m = pone(new T.CylinderGeometry(r * 1.06, r, h, 40, 1, true), mat, y + h / 2); m.scale.z = .74; m.position.x = 2.3; m.material.side = T.DoubleSide; return m; };
  tubo(3.95, 4, 17.6, mm('#ffffff', .8)); tubo(4.5, 34, 19.2, mm('#1B2B45', .9)); const boton = pone(new T.SphereGeometry(.42, 16, 10), mm('#C9A24B', .35)); boton.position.set(1, 20.8, -3.4); boton.scale.z = .4;
  return g;
}

export async function preparar(M) {
  const {T, V, scene, villa} = M;
  await Promise.all([document.fonts.load('400 40px Gloock'), document.fonts.load('800 40px "Hanken Grotesk"'), document.fonts.load('700 40px "Hanken Grotesk"')]);
  const papel = new T.Group(); scene.add(papel); const mat = (color, r = .7, o = {}) => new T.MeshStandardMaterial({color, roughness: r, ...o});
  const mesh = (g, m, p = papel) => { const x = new T.Mesh(g, m); x.castShadow = x.receiveShadow = true; p.add(x); return x; };

  // fondos: despacho desenfocado (mundo de papel) y cielo de tarde (casa)
  const equi = f => tex(M, 2048, 1024, f, {mapping: T.EquirectangularReflectionMapping});
  G.fondoP = equi((q, w, h) => { let d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#8fa3b5'); d.addColorStop(.42, '#b9c4cc'); d.addColorStop(.52, '#c7b7a2'); d.addColorStop(1, '#8a6a4c'); q.fillStyle = d; q.fillRect(0, 0, w, h); q.filter = 'blur(16px)';
    const a = azar(5); for (let i = 0; i < 9; i++) { const x = i * 230 + a() * 60; q.fillStyle = ['#f3f7fb', '#5d7389', '#e8eef4', '#94775b', '#fdf6e8', '#38506a', '#f3f7fb', '#b09273', '#dfe8f0'][i]; q.globalAlpha = .75; q.fillRect(x, 150 + a() * 90, 90 + a() * 100, 250 + a() * 40); }
    q.filter = 'blur(5px)'; for (let i = 0; i < 26; i++) { q.globalAlpha = .13 + a() * .22; q.fillStyle = a() > .5 ? '#fff4dc' : '#ffffff'; q.beginPath(); q.arc(a() * w, 200 + a() * 260, 14 + a() * 34, 0, 7); q.fill(); } });
  G.fondoC = equi((q, w, h) => { let d = q.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#6fa0cf'); d.addColorStop(.3, '#a9c9e4'); d.addColorStop(.46, '#f3dfc4'); d.addColorStop(.5, '#f6cfa0'); d.addColorStop(.501, '#6d8f9e'); d.addColorStop(1, '#4f6f7e'); q.fillStyle = d; q.fillRect(0, 0, w, h);
    for (const [c, y, am, s] of [['#a9b6c2', 500, 26, 1], ['#7f9399', 508, 18, 2.3]]) { q.fillStyle = c; q.beginPath(); q.moveTo(0, 530); for (let x = 0; x <= w; x += 8) q.lineTo(x, y - am * (.55 + .45 * Math.sin(x * .0123 * s + s) + .3 * Math.sin(x * .031 * s))); q.lineTo(w, 530); q.fill(); } });

  // mesa y papel
  const fibra = tex(M, 1024, 1024, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); const a = azar(3); for (let i = 0; i < 5200; i++) { const x = a() * w, y = a() * h, r = a() * 6.3, l = 6 + a() * 26; q.strokeStyle = a() > .5 ? 'rgba(120,105,80,.10)' : 'rgba(255,255,255,.7)'; q.lineWidth = .6 + a() * 1.3; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + Math.cos(r) * l * .5 + a() * 5, y + Math.sin(r) * l * .5, x + Math.cos(r) * l, y + Math.sin(r) * l); q.stroke(); } }, {wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping});
  fibra.repeat.set(12, 8.5); const hoja = mesh(new T.BoxGeometry(42, .05, 29.7), mat('#f1ece1', .95, {map: fibra, bumpMap: fibra, bumpScale: 1.2})); hoja.position.set(4.5, -.025, -6.4); hoja.castShadow = false;
  const veta = tex(M, 1024, 1024, (q, w, h) => { q.fillStyle = '#a87850'; q.fillRect(0, 0, w, h); const a = azar(8); for (let i = 0; i < 500; i++) { q.strokeStyle = a() > .5 ? 'rgba(80,45,20,.12)' : 'rgba(225,180,130,.12)'; q.lineWidth = 1 + a() * 5; const y = a() * h; q.beginPath(); q.moveTo(0, y); q.bezierCurveTo(w * .3, y + 16 * a(), w * .6, y - 16 * a(), w, y); q.stroke(); } }, {wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping});
  veta.repeat.set(4, 6); const mesa = mesh(new T.PlaneGeometry(220, 220), mat('#ffffff', .6, {map: veta})); mesa.rotation.x = -Math.PI / 2; mesa.position.y = -.12; mesa.castShadow = false;
  papel.add(hacerPlano(M));

  // lápiz: punta en el origen, eje +y
  const lapiz = G.lapiz = new T.Group(); papel.add(lapiz); const cil = (r1, r0, h, y, m, n = 40) => { const x = mesh(new T.CylinderGeometry(r1, r0, h, n), m, lapiz); x.position.y = y + h / 2; return x; };
  cil(.125, .02, .5, 0, mat('#2b2f35', .35), 24); cil(.40, .125, 1.5, .5, mat('#E8C08C', .8), 6); cil(.42, .40, .12, 2, mat('#c98f12', .5), 6); const am = mat('#F2B21B', .32); am.flatShading = true; cil(.42, .42, 13.3, 2.1, am, 6); cil(.43, .43, .22, 14.7, mat('#0E1B2B', .4)); cil(.44, .44, 1.2, 15.4, mat('#cfd4da', .25, {metalness: .8})); cil(.45, .45, .08, 15.7, mat('#9aa2ab', .3)); cil(.45, .45, .08, 16.1, mat('#9aa2ab', .3)); cil(.41, .42, 1, 16.6, mat('#E58A86', .9));
  // goma de borrar (5 × 2 × 1,2 cm): del tamaño de un coche
  const goma = G.goma = new T.Group(); papel.add(goma); const caja = (w, h, d, m, x) => { const s = new T.Shape(), r = .2, a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); const o = mesh(new T.ExtrudeGeometry(s, {depth: d - .16, bevelSize: .08, bevelThickness: .08, bevelSegments: 4, curveSegments: 8}), m, goma); o.position.set(x, h / 2 + .08, -d / 2 + .08); return o; };
  caja(5, 1.05, 2, mat('#fbfaf6', .85), 0); caja(3.1, 1.13, 2.1, mat('#1F5F9E', .7), -.75); const lg = new T.Mesh(new T.PlaneGeometry(2.6, .7), new T.MeshStandardMaterial({transparent: true, roughness: .7, map: tex(M, 520, 140, (q, w, h) => { q.fillStyle = '#fff'; q.font = '800 96px "Hanken Grotesk"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('GOMA', w / 2, h / 2 + 6); })})); lg.position.set(-.75, .62, 1.06); goma.add(lg);
  // moneda (2,33 cm): más alta que ella
  const cara = tex(M, 512, 512, (q, w) => { const c = w / 2, d = q.createRadialGradient(c * .7, c * .6, 20, c, c, c); d.addColorStop(0, '#f3cf74'); d.addColorStop(1, '#b98a2c'); q.fillStyle = d; q.fillRect(0, 0, w, w); q.strokeStyle = '#f9e3a5'; q.lineWidth = 10; q.beginPath(); q.arc(c, c, c - 12, 0, 7); q.stroke(); const e = q.createLinearGradient(0, 0, w, w); e.addColorStop(0, '#f4f5f6'); e.addColorStop(1, '#a3a9b0'); q.fillStyle = e; q.beginPath(); q.arc(c, c, c * .7, 0, 7); q.fill(); q.fillStyle = '#6b727a'; q.font = '400 300px Gloock'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('1', c + 5, c + 21); q.fillStyle = '#dfe3e7'; q.fillText('1', c, c + 14); });
  const moneda = G.moneda = new T.Group(), mc = mat('#ffffff', .32, {map: cara, metalness: .35}), mo = mesh(new T.CylinderGeometry(1.1625, 1.1625, .233, 72), [mat('#cda045', .35, {metalness: .6}), mc, mc], moneda); mo.rotation.set(Math.PI / 2, Math.PI / 2, 0, 'YXZ'); mo.rotation.set(Math.PI / 2, 0, 0); mc.map.center.set(.5, .5); papel.add(moneda);
  // regla de acero de 20 × 3 cm con el cero en el canto, de pie; y otra de madera tumbada, como una autopista
  const reglaTex = (fondo, tintaR, cm) => tex(M, 512, 4096, (q, w, h) => { const u = h / cm; fondo(q, w, h); q.fillStyle = tintaR; for (let i = 0; i <= cm * 10; i++) { const y = h - i * u / 10, l = i % 10 === 0 ? 150 : i % 5 === 0 ? 105 : 66, g = i % 10 === 0 ? 7 : 4; q.fillRect(w - l, y - g / 2 - (i === 0 ? g / 2 : 0), l, g); } q.font = '700 118px "Hanken Grotesk"'; q.textAlign = 'right'; q.textBaseline = 'middle'; for (let i = 1; i < cm; i++) q.fillText(i, w - 172, h - i * u); q.font = '700 60px "Hanken Grotesk"'; q.textAlign = 'left'; q.fillText('cm', 40, h - u * .5); });
  const acero = reglaTex((q, w, h) => { q.fillStyle = '#c9d0d7'; q.fillRect(0, 0, w, h); const a = azar(2); for (let i = 0; i < 1400; i++) { q.fillStyle = a() > .5 ? 'rgba(255,255,255,.12)' : 'rgba(60,75,90,.07)'; q.fillRect(0, a() * h, w, 1 + a() * 3); } }, '#101a26', 20);
  G.regla = new T.Group(); papel.add(G.regla); const canto = mat('#a9b2bb', .3, {metalness: .6}), rm = mesh(new T.BoxGeometry(2.6, 20, .1), [canto, canto, canto, canto, mat('#ffffff', .6, {map: acero}), canto], G.regla); rm.position.set(-1.3, 10, 0);
  const madera = reglaTex((q, w, h) => { q.fillStyle = '#e3bd84'; q.fillRect(0, 0, w, h); const a = azar(4); for (let i = 0; i < 160; i++) { q.fillStyle = 'rgba(140,90,40,.09)'; q.fillRect(a() * w, 0, 1 + a() * 5, h); } }, '#3a2411', 20), cm2 = mat('#d1a566', .7), rp = mesh(new T.BoxGeometry(3, 20, .3), [cm2, cm2, cm2, cm2, mat('#ffffff', .6, {map: madera}), cm2]); rp.rotation.set(-Math.PI / 2, 0, 0); rp.position.set(-4.4, .15, -6.5);
  // taza: un edificio al fondo
  const taza = G.taza = new T.Group(); papel.add(taza); taza.position.set(17, 0, -13); const loza = mat('#f7f7f5', .25), per = [[0, .1], [3.3, .1], [3.7, .5], [4, 3], [4.05, 9.3], [3.95, 9.45], [3.8, 9.3], [3.7, 3], [3.3, .8], [0, .7]].map(p => new T.Vector2(...p)); mesh(new T.LatheGeometry(per, 64), Object.assign(loza, {side: T.DoubleSide}), taza); const asa = mesh(new T.TorusGeometry(2.1, .5, 16, 40), loza, taza); asa.scale.y = 1.2; asa.position.set(-4.6, 4.9, 1.2); asa.rotation.y = -.25; const banda = mesh(new T.CylinderGeometry(4.09, 4.06, 1.3, 64, 1, true), mat('#1F5F9E', .3), taza); banda.position.y = 6.6; const cafe = mesh(new T.CircleGeometry(3.75, 48), mat('#3b2213', .2), taza); cafe.rotation.x = -Math.PI / 2; cafe.position.y = 8.2;

  G.mano = hacerMano(M); papel.add(G.mano);

  // grietas donde se clava el lápiz y virutas
  const gr = [], a = azar(11); for (let i = 0; i < 9; i++) { let an = i / 9 * 6.28 + a() * .4, x = 0, z = 0, w = .07; for (let j = 0; j < 4; j++) { const l = .12 + a() * .2, x2 = x + Math.cos(an) * l, z2 = z + Math.sin(an) * l, nx = -Math.sin(an) * w, nz = Math.cos(an) * w; gr.push(x + nx, 0, z + nz, x - nx, 0, z - nz, x2, 0, z2); x = x2; z = z2; an += (a() - .5) * 1.4; w *= .65; } }
  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gr, 3)); G.grieta = new T.Mesh(gg, new T.MeshBasicMaterial({color: '#8f8069', side: T.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6})); G.grieta.position.set(PUNTA[0], .006, PUNTA[1]); papel.add(G.grieta);
  G.virutas = new T.InstancedMesh(new T.PlaneGeometry(.11, .08), mat('#ffffff', .9, {side: T.DoubleSide}), 46); G.virutas.castShadow = true; G.virutas.frustumCulled = false; papel.add(G.virutas); G.vd = Array.from({length: 46}, () => [a() * 6.28, .8 + a() * 2.6, 2 + a() * 3.6, a() * 9, .5 + a()]);

  // mancha de tinta que la traga, y gotas
  const mg = new T.BufferGeometry(), mp = [0, 0, 0], mi = []; for (let i = 0; i < 96; i++) { const an = i / 96 * 2 * Math.PI, r = 1 + .10 * Math.sin(an * 3 + 1) + .07 * Math.sin(an * 5 + 2) + .05 * Math.sin(an * 9); mp.push(Math.cos(an) * r, 0, Math.sin(an) * r); mi.push(0, 1 + (i + 1) % 96, 1 + i); } mg.setAttribute('position', new T.Float32BufferAttribute(mp, 3)); mg.setIndex(mi); mg.computeVertexNormals();
  G.mancha = new T.Mesh(mg, new T.MeshStandardMaterial({color: '#05090f', roughness: .12, side: T.DoubleSide})); papel.add(G.mancha); G.mancha.position.set(SAL[0], .02, SAL[1]);
  G.gotas = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), new T.MeshStandardMaterial({color: '#05090f', roughness: .12}), 40); G.gotas.frustumCulled = false; scene.add(G.gotas); G.gd = Array.from({length: 40}, () => [a() * 6.28, .5 + a() * 1.6, 2.2 + a() * 3, .03 + a() * .07]);

  // ella
  const p = G.ella = M.persona({color: '#C2160F', pantalon: '#1B2B45', alto: 1.72}); scene.add(p); const mo2 = new T.Mesh(new T.SphereGeometry(.062, 18, 14), p.userData.mats[2]); mo2.position.set(0, .135, -.075); mo2.castShadow = true; p.userData.cabeza.add(mo2);

  // cota roja: de los pies a la cabeza
  G.cota = new T.Group(); papel.add(G.cota); const rj = new T.MeshBasicMaterial({color: '#d3271c', toneMapped: false}); const barra = (w, h, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .03), rj); m.position.set(x, y, 0); G.cota.add(m); return m; }; G.cv = barra(.045, 1.72, 0, .86); G.c0 = barra(1, .035, 0, .018); G.c1 = barra(1, .035, 0, 1.72);

  const rg = new T.PlaneGeometry(2.55, .11); rg.translate(1.275, 0, 0); G.raya = new T.Mesh(rg, new T.MeshBasicMaterial({color: '#d3271c', toneMapped: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6})); G.raya.rotation.x = -Math.PI / 2; G.raya.position.set(5.2, .006, 3.95); papel.add(G.raya);
  const ap = [], ai = []; for (let i = 0; i <= 40; i++) { const an = Math.PI / 2 * (1 + i / 40); for (const q of [.71, .79]) ap.push(7.41 + Math.cos(an) * q, 0, -4.76 + Math.sin(an) * q); if (i < 40) ai.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2); }
  const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.Float32BufferAttribute(ap, 3)); ag.setIndex(ai); const mr = G.raya.material.clone(); mr.side = T.DoubleSide; G.arcoR = new T.Mesh(ag, mr); G.arcoR.position.y = .007;
  const vg = new T.PlaneGeometry(.24, 1.8); vg.rotateX(-Math.PI / 2); G.ventR = new T.Mesh(vg, mr); G.ventR.position.set(9, .007, -3); papel.add(G.arcoR, G.ventR); G.raya.renderOrder = G.arcoR.renderOrder = G.ventR.renderOrder = 3;
  // techo del salón (el modelo no trae), relleno cálido y resplandor del ventanal
  G.techo = mesh(new T.BoxGeometry(9.1 - 3, .1, 12.7), mat('#f4f2ee', .95), scene); G.techo.position.set(6.05, 2.66, -6.35);
  G.relleno = new T.PointLight('#ffd2a0', 1, 6, 1.4); G.relleno.position.set(5.6, 1.9, -5.3); scene.add(G.relleno);
  G.brillo = M.dom('', 'inset:0;mix-blend-mode:screen;background:radial-gradient(circle at 34% 34%,rgb(255 190 110/.62),rgb(255 170 90/.24) 38%,rgb(255 160 80/0) 74%)');

  // textos y velo de tinta
  G.velo = document.createElement('canvas'); G.velo.width = 540; G.velo.height = 960; G.velo.style.cssText = 'position:absolute;inset:0;z-index:10'; M.capa.append(G.velo);
  G.chCm = M.chip('1,72 cm', 'mal'); G.chCm.style.fontSize = '34px'; G.chTu = M.chip('Tu comprador', 'mal'); G.chTu.style.fontSize = '25px'; G.chPu = M.chip('¿Puerta?', ''); G.chVe = M.chip('¿Ventana?', ''); G.chQ = M.chip('¿Le parece grande el salón?', 'ok'); G.chQ.style.fontSize = '25px';
  for (const c of [G.chPu, G.chVe]) c.style.fontSize = '27px';

  // tiempos, todos colgados de la voz
  const t = G.t = {}; t.f = n => M.ini(n) - .1; t.clava = M.palabra(1, 0) + .28; t.regla = M.palabra(1, 3); t.cae0 = M.fin(1) - .05; t.cae1 = Math.max(M.palabra(2, 4), t.cae0 + .55);
  t.real = M.palabra(7, 3); t.negro = t.real + .36; t.pisa = Math.max(M.fin(7) + .04, t.negro + .2); t.sofa = M.palabra(9, 5);
}

// ---------- fotograma ----------
const ancla = (M, ...a) => { M.cam.updateMatrixWorld(); return M.anclar(...a); };  // M.anclar proyecta con la matriz del fotograma anterior: hay que ponerla al día
const chip = (el, k) => { el.style.opacity = clamp(k * 2); const s = k <= 0 ? .6 : lerp(.6, 1, rebote(k)); el.style.scale = s; };
function objetos(t, M) {                      // lápiz, moneda y regla en cualquier instante
  const g = G.t, {T} = M, L = G.lapiz;
  const kc = clamp((t + .3) / (g.clava + .3)), y = 2.6 * (1 - kc * kc), q = amort(t, g.clava, 34, 5) * .07;
  const c = tramo(t, g.cae0, g.cae1), vuelca = c <= 0 ? 0 : c < 1 ? c * c * c : 1, bote = Math.abs(amort(t, g.cae1, 13, 6)) * .05;
  L.position.set(PUNTA[0], y - .12 + .54 * vuelca, PUNTA[1]); L.rotation.set(0, 0, 0); L.rotation.order = 'YZX';
  L.rotation.y = -1.0 * (1 - vuelca) - .06 * vuelca; L.rotation.z = lerp(-.27 - (1 - kc) * .1, -Math.PI / 2, vuelca) + q * (1 - vuelca) + bote; L.rotation.x = .5; 
  const G4 = t >= g.f(4); G.goma.visible = t < g.f(5); G.goma.position.set(G4 ? 11.4 : 8.9, 0, G4 ? -2.4 : -1.8); G.goma.rotation.y = G4 ? -.9 : -.38; G.goma.position.y = salto(t, g.clava, .12, .22) + salto(t, g.cae1, .3, .3);
  const kr = clamp((t - g.regla + .3) / .3); G.regla.position.set(P0[0] - .52, (1 - kr * kr) * 9 + salto(t, g.regla, .1, .14) + (t < g.f(3) ? 70 * Math.max(0, t - g.f(2)) ** 2 : 0), P0[1] - .1); G.regla.rotation.set(0, 0, amort(t, g.regla, 30, 6) * .025); G.regla.visible = kr > 0 && G.regla.position.y < 30 && !G4;
  // la moneda está de canto hasta que la regla cae a su lado: entonces echa a rodar
  const rd = Math.max(0, t - g.regla) , d = 1.2 * rd + 3.2 * rd * rd; G.moneda.position.set(P0[0] - 1.78 - d, 1.1625 + salto(t, g.clava, .1, .2) + salto(t, g.regla, .25, .25), P0[1] + .14); G.moneda.rotation.set(0, .25 * (1 - tramo(t, g.regla, g.regla + .2)), d / 1.1625 - .12); G.moneda.visible = d < 24;
  G.grieta.visible = t >= g.clava; G.grieta.scale.setScalar(.3 + .3 * sale(tramo(t, g.clava, g.clava + .12)));
  const o = new T.Object3D(), k = t - g.clava; G.vd.forEach(([an, v, vy, gi, s], i) => { const h = Math.max(.02, vy * k - 4.9 * k * k), tt = Math.min(k, vy / 4.9); o.position.set(PUNTA[0] + Math.cos(an) * v * tt, h, PUNTA[1] + Math.sin(an) * v * tt); o.rotation.set(h > .03 ? gi + k * 11 : -Math.PI / 2, gi + (h > .03 ? k * 7 : 0), 0); o.scale.setScalar(k < 0 ? 0 : s); o.updateMatrix(); G.virutas.setMatrixAt(i, o.matrix); }); G.virutas.instanceMatrix.needsUpdate = true; G.virutas.visible = t < g.f(3);
}
function sombra(M, r) { const c = M.sol.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); } }

export function render(t, M) {
  const {T, V, scene, cam, villa} = M, g = G.t, p = G.ella, u = p.userData, dentro = t >= g.negro;
  // estado base
  G.lapiz.parent.visible = !dentro; villa.raiz.visible = G.techo.visible = G.relleno.visible = dentro; G.brillo.style.opacity = 0; villa.corte('entera'); villa.colocar(); scene.background = dentro ? G.fondoC : G.fondoP; scene.backgroundIntensity = 1;
  G.mano.visible = false; G.mancha.visible = false; G.cota.visible = G.raya.visible = G.arcoR.visible = G.ventR.visible = false; G.gotas.visible = false; p.visible = true; p.rotation.set(0, 0, 0); p.position.set(P0[0], 0, P0[1]);
  for (const c of [G.chCm, G.chTu, G.chPu, G.chVe, G.chQ]) c.style.opacity = 0;
  const q = G.velo.getContext('2d'); q.clearRect(0, 0, 540, 960); M.rotulo(dentro ? 'Villa de ejemplo' : '');
  if (!dentro) papel(t, M); else casa(t, M);
}

function papel(t, M) {
  const {V, cam} = M, g = G.t, p = G.ella, u = p.userData; objetos(t, M); G.taza.visible = t < g.f(6); t < g.f(4) ? G.taza.position.set(-.6, 0, -25.5) : G.taza.position.set(17, 0, -13); G.taza.rotation.y = t < g.f(4) ? 2.7 : 0; let centro = V(P0[0], 0, 0), lado = 9;
  M.hemi.intensity = .75; M.sol.intensity = 3.1; M.sol.color.set('#fff0dc'); M.scene.environmentIntensity = .34; M.r.toneMappingExposure = 1.42; let dir = V(-.55, .8, .62);
  const T2 = g.f(2), T3 = g.f(3), T4 = g.f(4), T5 = g.f(5), T6 = g.f(6), T7 = g.f(7);

  if (t < T3) { // 1-2: la persona diminuta, el lápiz y la regla; luego, el plano entero
    const miedo = 1 - suave(tramo(t, g.regla - .1, g.regla + .5)), sus = salto(t, g.clava, .32, .3) + salto(t, g.regla, .2, .26) + salto(t, g.cae1, .35, .32);
    postura(p, 'pie', 0, 'anda', .28, .55 * miedo); p.position.y = sus; p.position.x = P0[0] - .12 * suave(tramo(t, g.clava, g.clava + .3)) + .12 * suave(tramo(t, g.regla, g.regla + .3));
    u.bi.a.rotation.set(-2.5 * miedo - 2 * salto(t, g.regla, 1, .5), 0, -.10 - .35 * miedo); u.bd.a.rotation.set(-2.3 * miedo - 2 * salto(t, g.regla, 1, .5), 0, .10 + .5 * miedo); u.bi.b.rotation.x = u.bd.b.rotation.x = -.7 * miedo; u.cuerpo.rotation.x = -.14 * miedo;
    const mr = suave(tramo(t, g.regla + .15, g.regla + .45)); u.cabeza.rotation.set(-.55 * miedo - .35 * mr, lerp(.5, -.75, mr), 0); p.rotation.y = lerp(.25, -.35, mr);
    if (t < T2) M.camara(t, [[0, [4.5, 2.5, 7.9], [4.5, 1.75, .6], 46], [g.clava, [4.55, 2.2, 7.2], [4.55, 1.7, .6], 46], [g.regla, [4.5, 1.7, 6.7], [4.35, 1.65, .4], 46], [T2, [4.2, 1.5, 5.9], [4.1, 1.55, .6], 46]]);
    else { const a = g.cae1; M.camara(t, [[T2, [4.2, 1.5, 5.9], [4.1, 1.55, .6], 46], [a, [5.0, 22, 9], [4.5, 0, -4.6], 48], [T3, [4.7, 24.5, 8], [4.4, 0, -4.9], 48]]); centro = V(5, 0, -4); lado = 17; }
    M.sacudir(t, g.clava, .22, .45); M.sacudir(t, g.regla, .16, .4); M.sacudir(t, g.cae1, .7, .4);
    const kt = tramo(t, g.cae1 - .1, g.cae1 + .12); if (t > T2) { chip(G.chTu, kt); ancla(M, G.chTu, V(P0[0], 1.7, P0[1]), -118, 0); }
  } else if (t < T4) { // 3: la medida exacta
    const a = M.palabra(3, 2), b = M.palabra(3, 7), k = sale(tramo(t, b - .1, b + .25));
    p.pose('pie'); p.rotation.y = .1; p.position.x = P0[0] - .02; const m = suave(tramo(t, b - .1, b + .3)); u.cabeza.rotation.set(-.12 * m, -.55 * m, 0); u.cuerpo.rotation.x = 0; u.bi.a.rotation.z = -.1 - .25 * m; u.bd.a.rotation.z = .1 + .25 * m;
    M.camara(t, [[T3, [6.75, 5.0, 9.9], [6.55, .3, 2.5], 49], [Math.max(a + .25, M.palabra(3, 4) - .3), [6.65, 3.5, 9.1], [6.5, .35, 2.5], 49], [b - .12, [4.1, 1.4, 6.3], [3.87, 1.3, 1], 44], [T4, [3.95, 1.3, 5.7], [3.85, 1.25, 1], 44]]);
    const ks = sale(tramo(t, M.palabra(3, 3), M.palabra(3, 3) + .4)); G.raya.visible = ks > 0; G.raya.scale.x = Math.max(.001, ks); G.cota.visible = k > 0; G.cota.position.set(P0[0] - .4, 0, P0[1] - .03); G.cv.scale.y = Math.max(.001, k); G.cv.position.y = .86 * k; G.cv.position.x = .02; G.c0.scale.x = .42; G.c0.position.x = .04; G.c1.scale.x = .55 * k + .001; G.c1.position.x = .12; G.c1.position.y = 1.72 * k;
    chip(G.chCm, tramo(t, b, b + .22)); ancla(M, G.chCm, V(P0[0] - .62, .52, P0[1])); centro = V(P0[0], 0, P0[1]); lado = 7;
  } else if (t < T5) { // 4: a ras de papel, las rayas son carreteras
    const k = tramo(t, T4, T5), x = 5.4, z = -.1; p.position.set(x + .25 * Math.sin(k * 5), 0, z); const gi = 1.57 + 3.1 * suave(tramo(k, .05, .45)) + 2.6 * suave(tramo(k, .5, .95));
    p.pose('anda', k * 1.6); p.rotation.y = gi; u.cabeza.rotation.set(.12, .6 * Math.sin(k * 14), 0); const o = suave(tramo(k, .55, .75)); u.bi.a.rotation.z -= .5 * o; u.bd.a.rotation.z += .5 * o; u.bi.b.rotation.x = u.bd.b.rotation.x = lerp(-.45, -1.3, o);
    const b = M.palabra(4, 4); M.camara(t, [[T4, [.2, .42, -.08], [6, 1.3, -.1], 46], [b, [1.1, .7, -.1], [6, 1.3, -.1], 46], [T5, [2.6, 1.5, 3.0], [5.6, 1.15, -.6], 50]]); centro = V(6, 0, -1); lado = 10;
  } else if (t < T6) { // 5: ¿puerta o ventana?
    const a = M.palabra(5, 3), b = M.palabra(5, 6), w = suave(tramo(t, M.palabra(5, 4) + .1, b + .1));
    p.position.set(lerp(7.02, 8.15, w), 0, lerp(-4.42, -3.2, w)); postura(p, 'pie', 0, 'anda', w * 1.5, w > 0 && w < 1 ? 1 : 0); p.rotation.y = lerp(-1.1, 1.25, w);
    u.cabeza.rotation.set(.5, Math.sin((t - T5) * 7) * .7, 0); const h = suave(tramo(t, b + .1, b + .35)); u.bi.a.rotation.z = -.1 - .7 * h; u.bd.a.rotation.z = .1 + .7 * h; u.bi.b.rotation.set(-1.2 * h, 0, 0); u.bd.b.rotation.set(-1.2 * h, 0, 0); p.position.y = .04 * h;
    M.camara(t, [[T5, [5.0, 3.3, -.5], [7.0, .95, -4.4], 42], [lerp(a, M.palabra(5, 4), .5), [6.1, 4.6, -1.3], [7.0, .95, -4.35], 41], [M.palabra(5, 4) + .1, [5.0, 3.0, -1.0], [7.0, 1.15, -4.35], 42], [b, [5.0, 2.9, -.3], [8.5, .95, -3.0], 45], [T6, [5.3, 2.6, -.2], [8.5, .95, -3.0], 44]]);
    const pz = suave(tramo(t, a + .3, a + .5)) * (1 - w), em = Math.max(0, Math.sin((t - a - .3) * 9)); if (pz > 0) { p.rotation.y = lerp(p.rotation.y, .35, pz); u.cabeza.rotation.y *= 1 - .6 * pz; for (const q of [u.bi, u.bd]) { q.a.rotation.x = lerp(q.a.rotation.x, -1.45 + .25 * em, pz); q.b.rotation.x = lerp(q.b.rotation.x, -.7 + .55 * em, pz); } u.cuerpo.rotation.x = .12 * em * pz; }
    G.arcoR.visible = t > a && t < b - .1; G.arcoR.geometry.setDrawRange(0, 6 * Math.round(40 * sale(tramo(t, a, a + .4)))); G.ventR.visible = t > b; G.ventR.scale.z = Math.max(.001, sale(tramo(t, b, b + .3)));
    const kp = tramo(t, a, a + .2), fv = tramo(t, b - .05, b + .17); if (t < b - .2) { chip(G.chPu, kp); ancla(M, G.chPu, V(6.75, 0, -4.1), 0, 40); } else { chip(G.chVe, fv); ancla(M, G.chVe, V(9, 0, -3.02), 0, 48); } centro = V(7.5, 0, -3); lado = 7;
  } else if (t < T7) { // 6: el comercial, enorme
    const cae = Math.min(M.palabra(6, 2), T6 + .46), t0 = cae - .62, k = tramo(t, t0, cae), w1 = M.palabra(6, 6), w2 = M.palabra(6, 9);
    const alto = 16 * (1 - k * k) + 1.3 * Math.sin(Math.PI * tramo(t, w1 - .3, w1)) + 1.3 * Math.sin(Math.PI * tramo(t, w2 - .3, w2));
    manoEn(alto, t); const sust = salto(t, cae, .45, .36) + salto(t, w1, .22, .26) + salto(t, w2, .22, .26), r = suave(tramo(t, cae, cae + .25));
    p.position.set(SAL[0] - .1 * r, sust, SAL[1]); p.pose('pie'); p.rotation.y = lerp(.9, 1.15, r); u.cabeza.rotation.set(-.62, 0, 0); u.cuerpo.rotation.x = -.16 * r; u.bi.a.rotation.set(-.9 * sust * 2, 0, -.1 - 2 * sust); u.bd.a.rotation.set(-.9 * sust * 2, 0, .1 + 2 * sust);
    M.camara(t, [[T6, [.4, 1.5, 8.6], [4.6, 4.9, -5.6], 58], [cae, [.7, 1.5, 7.6], [4.6, 4.5, -5.6], 58], [M.palabra(6, 5), [1.5, 1.5, 5.4], [4.6, 3.9, -5.6], 56], [w2, [2.9, 1.5, 1.6], [4.55, 2.55, -5.6], 54], [T7, [3.2, 1.6, .8], [4.5, 2.25, -5.6], 54]]); M.sacudir(t, cae, .25, .45); M.sacudir(t, w1, .09, .25); M.sacudir(t, w2, .09, .25); centro = V(5, 3, -5.5); lado = 13; dir = V(-.7, .75, .75);
  } else { // 7: fuera el dedo; la tinta se abre bajo sus pies y se la traga
    const ta = M.palabra(7, 2), kf = tramo(t, T7, T7 + .32); if (kf < 1) manoEn(26 * kf * kf, t); const r = t - g.real;
    const cr = sale(tramo(t, ta - .15, g.real)) * .85 + Math.max(0, r) * 5; G.mancha.visible = cr > 0; G.mancha.scale.setScalar(Math.max(.001, cr)); G.mancha.rotation.y = t * .8;
    p.pose('pie'); const s = suave(tramo(t, ta, ta + .25)); p.position.set(SAL[0], r > 0 ? .25 * Math.sin(Math.min(1, r / .12) * 1.57) - 60 * Math.max(0, r - .07) ** 2 : 0, SAL[1]); p.rotation.y = .5; u.cabeza.rotation.set(lerp(-.55, .6, s), 0, 0); const br = clamp(s * .55 + Math.max(0, r) * 6); u.bi.a.rotation.z = -.1 - 2 * br; u.bd.a.rotation.z = .1 + 2 * br; if (r > .07 && p.position.y < -2) p.visible = false;
    M.camara(t, [[T7, [3.2, 1.6, .8], [4.5, 2.25, -5.6], 54], [ta, [4.6, 6.6, -2.9], [4.15, .2, -5.7], 46], [g.real, [4.35, 5.9, -3.6], [3.95, .2, -5.75], 46]]);
    if (r > 0) { const k = entra(clamp(r / .33)); cam.position.lerpVectors(V(4.35, 5.9, -3.6), V(SAL[0], .05, SAL[1] + .02), k); cam.lookAt(SAL[0], -3 * k + .2 * (1 - k), SAL[1]); cam.fov = lerp(46, 75, k); cam.rotation.z += k * 1.2; cam.updateProjectionMatrix(); velo(clamp((r - .24) / .1), 0); }
    gotas(t, M, g.real + .1, 1); centro = V(SAL[0], 0, SAL[1]); lado = 9;
  }
  sombra(M, lado); M.ponerSol(dir, centro, 28);
}

function manoEn(alto, t) { const m = G.mano; m.visible = true; m.position.set(4.95 + alto * .22, alto + .02, -5.05); m.rotation.set(0, 0, 0); m.rotation.order = 'YXZ'; m.rotation.y = 2.75; m.rotation.x = -.30; m.rotation.z = .2 + .02 * Math.sin(t * 5); }
function gotas(t, M, t0, modo) { // salpicadura de tinta (modo 1: hacia arriba; 2: cae con ella)
  const k = t - t0; G.gotas.visible = k > 0 && k < 1; const o = new M.T.Object3D(); G.gd.forEach(([a, v, vy, r], i) => { const y = modo === 1 ? vy * 1.3 * k - 5 * k * k : lerp(2.6, -.1, clamp(k * (1.5 + r * 12))) ; const R = modo === 1 ? .5 + v * k * 1.6 : .3 + v * .7; o.position.set(SAL[0] + Math.cos(a) * R, y, SAL[1] + Math.sin(a) * R); o.scale.setScalar(y < 0 ? 0 : r * (modo === 1 ? 1 : clamp(1 - k * 1.8))); o.updateMatrix(); G.gotas.setMatrixAt(i, o.matrix); }); G.gotas.instanceMatrix.needsUpdate = true; }
function velo(op, hueco) { // tinta en la lente: cubre todo y se retira con borde de gota
  const q = G.velo.getContext('2d'); if (op <= 0) return; q.globalCompositeOperation = 'source-over'; q.globalAlpha = op; q.fillStyle = '#05090f'; q.fillRect(0, 0, 540, 960); q.globalAlpha = 1;
  if (hueco > 0) { q.globalCompositeOperation = 'destination-out'; q.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 2 * Math.PI, r = hueco * 780 * (1 + .13 * Math.sin(a * 3 + 1) + .09 * Math.sin(a * 5 + 4) + .05 * Math.sin(a * 11)); q.lineTo(270 + Math.cos(a) * r, 470 + Math.sin(a) * r); } q.fill(); q.globalCompositeOperation = 'source-over'; }
}

function casa(t, M) {
  const {V, cam, villa} = M, g = G.t, p = G.ella, u = p.userData, d = t - g.pisa, T8 = g.f(8), T9 = g.f(9), T10 = g.f(10), luz = M.palabra(8, 4), kl = suave(tramo(t, luz - .1, M.palabra(8, 6) + .25));
  // sol real de Mijas el 31 de marzo (en junio, a última hora, ya entra rasante desde el noroeste y no toca el sofá): de las 15:00 a las 18:40 mientras dice «esta, la luz»
  const S = M.posSol(lerp(15, t >= T10 ? 18.9 : 18.65, kl), 90); M.ponerSol(S.dir, V(4.6, 1, -6.4), 25); sombra(M, 8); const fr = t >= T10; M.sol.intensity = lerp(3.8, 9, kl); M.sol.color.set('#ffedd2').lerp(new M.T.Color('#ffc98a'), kl * .75); M.hemi.intensity = lerp(1.0, .3, kl); M.scene.environmentIntensity = lerp(.62, .24, kl); M.r.toneMappingExposure = lerp(1.5, 1.36, kl);
  G.relleno.intensity = 3.2 * kl; G.brillo.style.opacity = fr ? .34 : kl * lerp(.7, .4, tramo(t, T9 - .1, T9 + .5)); if (fr) G.relleno.intensity = .5;
  // el golpe: los muebles botan en onda desde donde cae
  for (const o of villa.lista) { const c = o.userData.casa, r = Math.hypot(c.x - SAL[0], c.z - SAL[1]); if (r > 5 || c.y > 1.2 && o.userData.tam.y < 1.2) continue; const k = d - r * .05, h = .16 / (1 + r * .5); o.position.y += salto(k, 0, h, .26) + salto(k, .26, h * .25, .14); if (o.userData.tam.y > 1.3 && o.userData.tam.x < 1) o.rotation.z = amort(k, 0, 17, 4) * .07; }
  const w = suave(tramo(t, T9 + .1, g.sofa - .3)), se = suave(tramo(t, g.sofa - .32, g.sofa + .1));
  if (d < 0) { p.pose('pie'); p.position.set(SAL[0], Math.max(0, 2.4 * (1 - (1 + d / .22) ** 2)), SAL[1]); p.rotation.y = .9; u.bi.a.rotation.z = -2.3; u.bd.a.rotation.z = 2.3; u.pi.a.rotation.x = -.5; u.pi.b.rotation.x = .8; u.pd.b.rotation.x = .3; }
  else if (w <= 0) { // aterriza con las rodillas, se incorpora, enseña el salón y la luz
    const f = d < .1 ? sale(d / .1) : 1 - suave(tramo(d, .22, .62)), s8 = M.palabra(8, 3), ab = suave(tramo(t, s8 - .15, s8 + .15)) * (1 - suave(tramo(t, luz - .1, luz + .15))), al = suave(tramo(t, luz, luz + .3));
    p.pose('pie'); p.position.set(SAL[0], 0, SAL[1]); u.pi.a.rotation.x = u.pd.a.rotation.x = -1.15 * f; u.pi.b.rotation.x = u.pd.b.rotation.x = 1.75 * f; u.cuerpo.position.y = .9 - .3 * f; u.cuerpo.rotation.x = .38 * f; u.pi.b.rotation.x = u.pd.b.rotation.x = 1.55 * f; u.pi.a.rotation.x = u.pd.a.rotation.x = (-.38 - .68) * f;
    p.rotation.y = lerp(.9 + .5 * Math.sin(tramo(d, .5, 1.1) * Math.PI), -1.2, al); u.cabeza.rotation.set(.1 * f, .7 * Math.sin(tramo(d, .5, 1) * 6.28), 0);
    u.bi.a.rotation.set(0, 0, -.1 - .9 * f - 1.15 * ab); u.bd.a.rotation.set(0, 0, .1 + .9 * f + 1.15 * ab); u.bi.a.rotation.x = -2.2 * al; u.bi.b.rotation.x = -.5 * al;
  } else { // al sofá
    const L = Math.hypot(SOFA[0] - SAL[0], -6.42 - SAL[1]); if (se <= 0) { p.pose('anda', w * L * 1.6); p.position.set(lerp(SAL[0], SOFA[0], w), 0, lerp(SAL[1], -6.42, w)); p.rotation.y = lerp(-1.2, 2.4, suave(tramo(w, 0, .3))) - 2.4 * suave(tramo(w, .55, 1)); }
    else { postura(p, 'pie', 0, 'sentada', 0, se); p.position.set(SOFA[0], lerp(0, .5, se) - .05 * Math.max(0, amort(t, g.sofa + .02, 14, 6)), lerp(-6.42, SOFA[1], se)); p.rotation.y = fr ? -.2 : .5 * suave(tramo(t, g.sofa, g.sofa + .5));
      const re = suave(tramo(t, g.sofa + .15, g.sofa + .6)); u.cuerpo.rotation.x -= .1 * re; u.bi.a.rotation.set(lerp(-.45, -.25, re), 0, -.1 - 1.25 * re); u.bi.b.rotation.x = lerp(-.75, -.35, re); u.pd.a.rotation.z = .0; const mi = suave(tramo(t, T10 - .05, T10 + .3)); u.cabeza.rotation.set(.18 * re, -.75 * re * (1 - mi) - .12 * mi, .06 * mi);
      const si = M.palabra(10, 2); if (t > si) u.cabeza.rotation.x += .24 * Math.max(0, Math.sin((t - si) * 11)) * (1 - tramo(t, si + .7, si + .95)); }
  }
  gotas(t, M, g.pisa - .22, 2);
  if (t < T9) M.camara(t, [[g.pisa - .25, [6.0, 2.35, -5.05], [3.9, 1.5, -5.9], 70], [g.pisa + .02, [6.0, 1.25, -5.1], [4.05, .75, -6.0], 66], [T8, [6.15, 1.5, -5.15], [4.05, .95, -6.15], 64], [M.palabra(8, 3) + .1, [6.15, 1.75, -5.0], [4.3, .82, -6.3], 72], [luz + .05, [6.1, 1.6, -5.7], [4.0, .95, -6.25], 64], [M.palabra(8, 6) + .3, [5.9, 1.35, -7.0], [3.6, 1.05, -5.75], 60], [T9, [5.7, 1.3, -7.1], [3.6, 1.05, -5.75], 58]]);
  else if (t < T10) M.camara(t, [[T9, [6.2, 1.8, -5.0], [4.25, .95, -6.3], 62], [g.sofa, [6.1, 1.5, -5.0], [4.35, .85, -6.75], 58], [T10, [6.0, 1.35, -5.35], [4.4, .9, -6.8], 53]]);
  else M.camara(t, [[T10, [3.85, 1.32, -4.96], [4.5, .98, -6.8], 60], [M.ini(11), [3.98, 1.24, -5.12], [4.48, 1.02, -6.8], 57]]);  // corte: de frente y con el sol en la cara
  M.sacudir(t, g.pisa, .16, .5);
  const kv = tramo(t, g.pisa - .2, g.pisa + .08); if (kv < 1) velo(1, .02 + 1.1 * sale(kv));
  if (t > T10) { const k = tramo(t, M.palabra(10, 1), M.palabra(10, 1) + .22); chip(G.chQ, k); G.chQ.style.left = '270px'; G.chQ.style.top = '715px'; G.chQ.style.transform = 'translate(-50%,-50%)'; }
}
