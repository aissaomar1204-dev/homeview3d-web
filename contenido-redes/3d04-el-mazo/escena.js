// 3d04 · El mazo. Un mazo gigante revienta un tabique, todo se rebobina y en la maqueta se mueve con un dedo.
// La caída de los trozos se simula UNA vez en preparar() (determinista) y se guarda por fotogramas:
// así se puede ver a cámara lenta y marcha atrás con solo cambiar el instante `s` que se consulta.
import * as T from 'three';
import {clamp, lerp, tramo, suave, sale, entra, rebote, azar} from '../motor/motor.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
// ---------- medidas del tabique (metros) ----------
const X0 = 3.07, L = 2.44, X1 = X0 + L, ALTO = 2.6, GR = .12, ZA = -6.45, ZB = -7.73;   // ZA: donde estorba · ZB: detrás del sofá
const FILAS = 33, MF = ALTO / FILAS, MC = .244, CORTE = 1.15;
const GOLPE = V(4.42, 1.42, ZA + GR / 2);                                              // punto del impacto
const G = {};                                                                          // todo lo que se crea
// interpola una lista [[t, valor], …]
const mapa = (t, c) => { if (t <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (t < c[i][0]) return lerp(c[i - 1][1], c[i][1], tramo(t, c[i - 1][0], c[i][0])); return c[c.length - 1][1]; };
const mat = (color, o = {}) => new T.MeshStandardMaterial({color, roughness: .85, ...o});
const malla = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

// ---------- simulación de trozos ----------
const CEL = .06, NX = 60, NZ = 64, HX = 3.02, HZ = -8.4;                               // mapa de alturas del salón
function alturasSalon() {
  const h = new Float32Array(NX * NZ), caja = (x0, x1, z0, z1, y) => { for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = HX + (i + .5) * CEL, z = HZ + (j + .5) * CEL; if (x > x0 && x < x1 && z > z0 && z < z1) h[j * NX + i] = Math.max(h[j * NX + i], y); } };
  caja(3.9, 6.4, -7.6, -6.6, .46); caja(3.9, 6.4, -7.6, -7.28, .86); caja(5.56, 6.4, -6.6, -5, .46); caja(6.12, 6.4, -6.6, -5, .86); caja(3.9, 4.1, -7.6, -6.6, .6);
  caja(4.45, 5.15, -6.3, -5.62, .42); caja(3.4, 3.84, -7.42, -6.98, .58); caja(3.3, 3.68, -5.53, -5.15, .4);
  return h;
}
function simular(piezas, H, dur, seed, lim = {x0: 3.08, x1: 6.42, z0: -8.3, z1: -5.0}) {
  const n = piezas.length, FR = 60, nf = Math.ceil(dur * FR) + 1, D = new Float32Array(nf * n * 7), rnd = azar(seed), dt = 1 / 120;
  const alt = (x, z) => { const i = Math.floor((x - HX) / CEL), j = Math.floor((z - HZ) / CEL); return i < 0 || j < 0 || i >= NX || j >= NZ || !H ? 0 : H[j * NX + i]; };
  const E = piezas.map(p => ({p: p.pos.clone(), q: p.q ? p.q.clone() : new T.Quaternion(), v: p.v, w: p.w, s0: p.s0, quieto: p.s0 > 1e6, fin: -1, h: p.half, libre: p.libre, ultH: 0}));
  const dq = new T.Quaternion(), ej = V(0, 0, 0), e = V(0, 0, 0);
  const extY = (h, q) => { let s = 0; for (let k = 0; k < 3; k++) { e.set(+(k == 0), +(k == 1), +(k == 2)).applyQuaternion(q); s += Math.abs(e.y) * h[k]; } return s; };
  for (let f = 0; f < nf; f++) {
    E.forEach((o, i) => { const k = (f * n + i) * 7; D[k] = o.p.x; D[k + 1] = o.p.y; D[k + 2] = o.p.z; D[k + 3] = o.q.x; D[k + 4] = o.q.y; D[k + 5] = o.q.z; D[k + 6] = o.q.w; });
    for (let u = 0; u < 2; u++) { const s = f / FR + u * dt;
      for (const o of E) { if (s < o.s0 || o.quieto && o.fin < 0) continue;
        if (o.fin >= 0) { if (s - o.fin < .16) { o.q.slerp(o.meta, .18); o.p.y += (o.yf - o.p.y) * .2; } continue; }
        o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); const w = o.w.length(); if (w > 1e-4) { ej.copy(o.w).divideScalar(w); dq.setFromAxisAngle(ej, w * dt); o.q.premultiply(dq); }
        if (!o.libre) { if (o.p.x < lim.x0 + .06) { o.p.x = lim.x0 + .06; o.v.x = Math.abs(o.v.x) * .3; } if (o.p.x > lim.x1 - .06) { o.p.x = lim.x1 - .06; o.v.x = -Math.abs(o.v.x) * .3; } if (o.p.z < lim.z0 + .06) { o.p.z = lim.z0 + .06; o.v.z = Math.abs(o.v.z) * .3; } if (o.p.z > lim.z1 - .06) { o.p.z = lim.z1 - .06; o.v.z = -Math.abs(o.v.z) * .3; } }
        const g = alt(o.p.x, o.p.z), y = extY(o.h, o.q);
        if (o.p.y - y < g) {
          if (g - o.p.y > .16 && g > o.ultH + .1) { o.p.addScaledVector(o.v, -dt * 1.5); o.v.x *= -.35; o.v.z *= -.35; continue; }  // choca de lado con un mueble
          o.p.y = g + y; o.ultH = g; const vy = Math.abs(o.v.y);
          let baja = null; if (vy < 1.2 && H && (o.res = (o.res ?? 0) + 1) < 40) { let mn = g - .085; for (let a = 0; a < 8; a++) { const cx = Math.cos(a * .785), cz = Math.sin(a * .785), q = alt(o.p.x + cx * .11, o.p.z + cz * .11); if (q < mn) { mn = q; baja = [cx, cz]; } } }
          if (baja) { o.v.set(baja[0] * .9, .25, baja[1] * .9); o.w.set(baja[1] * 7, 0, -baja[0] * 7); continue; }                  // resbala montón abajo
          if (vy < .9) { // se queda: cae sobre su cara más cercana y sube el montón
            o.fin = s; let b = 0, ba = -1, sg = 1; for (let k = 0; k < 3; k++) { e.set(+(k == 0), +(k == 1), +(k == 2)).applyQuaternion(o.q); if (Math.abs(e.y) > ba && !(o.h[k] > 1.8 * Math.min(...o.h) && rnd() < .75)) { ba = Math.abs(e.y); b = k; sg = Math.sign(e.y) || 1; } }
            e.set(+(b == 0), +(b == 1), +(b == 2)).applyQuaternion(o.q); dq.setFromUnitVectors(e, V((rnd() - .5) * .5, sg, (rnd() - .5) * .5).normalize()); o.meta = dq.clone().multiply(o.q); o.yf = g + o.h[b] * 1.05;
            const top = g + o.h[b] * (o.h[b] < .01 ? .8 : 1.45), r = Math.min(.11, Math.max(...o.h) * .75); if (H) for (let i = Math.floor((o.p.x - r - HX) / CEL); i <= (o.p.x + r - HX) / CEL; i++) for (let j = Math.floor((o.p.z - r - HZ) / CEL); j <= (o.p.z + r - HZ) / CEL; j++) if (i >= 0 && j >= 0 && i < NX && j < NZ) H[j * NX + i] = Math.max(H[j * NX + i], top);
          } else { o.v.y = vy * (.18 + rnd() * .2); o.v.x = o.v.x * .6 + (rnd() - .5) * .5; o.v.z = o.v.z * .6 + (rnd() - .5) * .5; o.w.multiplyScalar(.45); o.w.x += (rnd() - .5) * 5; o.w.z += (rnd() - .5) * 5; }
        } } }
  }
  const pos = V(0, 0, 0), qa = new T.Quaternion(), qb = new T.Quaternion();
  return {n, dur, H, en(i, s) { const x = clamp(s, 0, dur) * FR, f = Math.min(nf - 2, Math.floor(x)), k = x - f, a = (f * n + i) * 7, b = a + n * 7; pos.set(lerp(D[a], D[b], k), lerp(D[a + 1], D[b + 1], k), lerp(D[a + 2], D[b + 2], k)); qa.set(D[a + 3], D[a + 4], D[a + 5], D[a + 6]); qb.set(D[b + 3], D[b + 4], D[b + 5], D[b + 6]); qa.slerp(qb, k); return {pos, q: qa}; }};
}

// ---------- ladrillo hueco ----------
function matsLadrillo() {
  const cara = lienzo(256, 80, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(90,30,10,.16)' : 'rgba(90,30,10,.05)'; c.fillRect(0, i * h / 6, w, h / 12); } const r = azar(4); for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? '70,25,10' : '255,225,200'},${r() * .16})`; c.fillRect(r() * w, r() * h, 2 + r() * 7, 1 + r() * 3); } });
  const testa = lienzo(128, 80, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#3a1409'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { c.beginPath(); c.roundRect(9 + i * 39, 9 + j * 34, 31, 27, 4); c.fill(); } });
  const a = mat('#ffffff', {map: cara}), b = mat('#ffffff', {map: testa}); return [b, b, a, a, a, a];
}
const muro = (alto, semilla = 5, largo = L) => { // hiladas a rompejuntas; devuelve [{x (desde el inicio), y, w}]
  const l = [], n = Math.round(alto / MF); for (let f = 0; f < n; f++) { let x = f % 2 ? -MC / 2 : 0; while (x < largo - .01) { const a = Math.max(0, x), b = Math.min(largo, x + MC); if (b - a > .03) l.push({x: (a + b) / 2, y: (f + .5) * MF, w: b - a - .01, f}); x += MC; } } return l; };
function mallaLadrillos(n, semilla = 8) {
  const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), G.ml, n), r = azar(semilla), c = new T.Color(); for (let i = 0; i < n; i++) { c.set('#C4623F').offsetHSL((r() - .5) * .02, (r() - .5) * .12, (r() - .5) * .10); m.setColorAt(i, c); }
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
}

// ---------- mazo (origen en el centro de la cabeza; golpea hacia -z; el mango sale hacia +y) ----------
function mazo(R = 3.1) {
  const g = new T.Group(), acero = mat('#4A5563', {metalness: .65, roughness: .38}), canto = mat('#AEB8C2', {metalness: .8, roughness: .3}), madera = mat('#C98B4B', {roughness: .55, map: lienzo(64, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = azar(2); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(90,45,10,${r() * .22})`; c.fillRect(r() * w, r() * h * .8, 1 + r() * 2, 60 + r() * 200); } })});
  const oct = (r1, r2, l, m, z) => { const o = malla(new T.CylinderGeometry(r1, r2, l, 8, 1), m, 0, 0, z); o.geometry.rotateY(Math.PI / 8); o.geometry.computeVertexNormals(); o.rotation.x = Math.PI / 2; return o; };
  acero.flatShading = canto.flatShading = true;
  g.add(oct(.30, .30, .72, acero, 0), oct(.22, .30, .10, canto, .41), oct(.30, .22, .10, canto, -.41));
  const mango = malla(new T.CylinderGeometry(.105, .075, R * 1.7, 20), madera, 0, R * .85, 0); g.add(mango, malla(new T.CylinderGeometry(.10, .10, .16, 20), mat('#B3261E', {roughness: .5}), 0, .42, 0), malla(new T.CylinderGeometry(.09, .08, .1, 20), madera, 0, -.33, 0));
  g.userData.R = R; return g;
}
// orientación del mazo en el impacto y giro alrededor de las manos (abajo a la derecha, fuera de cuadro)
const DA = V(-.42, -.16, -.90).normalize(), DM = (() => { const d = V(.74, -.42, .40); return d.addScaledVector(DA, -d.dot(DA)).normalize(); })();
const QM = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(DM.clone().cross(DA.clone().negate()), DM, DA.clone().negate()));
function ponerMazo(g, punto, s, R = 3.1) {
  const e = R / 3.1, c0 = punto.clone().addScaledVector(DA, -.46 * e), alzado = punto.clone().addScaledVector(V(-.16, .26, 1.66), e), alto = punto.clone().addScaledVector(V(.10, .95, 1.0), e);
  let k, a; if (s < -.30) { const q = Math.sin(clamp((-.30 - s) / .46) * Math.PI); k = -.05 * q; } else if (s < 0) k = Math.pow((s + .30) / .30, 2.3); else k = 1;       // k: 0 en alto · 1 golpe
  const fuera = suave(tramo(s, .45, 1.2)); a = .52 * (1 - k) + fuera * 1.2;
  if (k < 1) { const u = 1 - k; g.position.set(0, 0, 0).addScaledVector(alzado, u * u).addScaledVector(alto, 2 * u * k).addScaledVector(c0, k * k); } else g.position.copy(c0).addScaledVector(DA, .55 * e * (1 - Math.exp(-s / .07))).addScaledVector(V(.8, 1.6, 1.6), fuera * 1.6);
  const eje = DM.clone().cross(DA).normalize(); g.quaternion.setFromAxisAngle(eje, a).multiply(QM).premultiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -.62 * (1 - k)));   // en alto, el mango viene hacia la cámara y libra la mesa
  g.visible = s < 1.25;
}

// ---------- mano gigante (origen en la yema; el dedo baja hacia -y) ----------
function mano() {
  const g = new T.Group(), piel = mat('#E8BE9C', {roughness: .6}), cap = (a, b, r, m = piel) => { const d = b.clone().sub(a), o = malla(new T.CapsuleGeometry(r, d.length(), 8, 20), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o; };
  g.add(cap(V(0, .13, 0), V(.0, .42, .03), .125), cap(V(0, .42, .03), V(0, .80, .10), .135), cap(V(0, .80, .10), V(0, 1.28, .30), .15));
  const una = malla(new T.SphereGeometry(.085, 20, 14), mat('#F7DDCB', {roughness: .3}), 0, .17, .085); una.scale.set(1, 1.35, .6); g.add(una);                                                   // uña hacia +z
  for (let i = 1; i < 4; i++) { const x = .29 * i, k = i * .05; g.add(cap(V(x, 1.26 - k, .30), V(x, .92 + k * .4, .02), .148), cap(V(x, .92 + k * .4, .02), V(x * .98, 1.12, -.24), .135)); }  // dedos recogidos
  const palma = malla(new T.SphereGeometry(.62, 28, 20), piel, .42, 1.72, .30); palma.scale.set(1.0, 1.05, .52); g.add(palma);
  g.add(cap(V(-.02, 1.75, .12), V(-.14, 1.32, -.16), .16), cap(V(-.14, 1.32, -.16), V(.12, 1.06, -.30), .14));                                                                             // pulgar
  g.add(cap(V(.42, 2.0, .30), V(.45, 2.7, .34), .36), malla(new T.CylinderGeometry(.50, .47, .32, 28), mat('#ffffff'), .45, 2.62, .34), malla(new T.CylinderGeometry(.66, .56, 3.2, 28), mat('#1F5F9E'), .47, 4.3, .36));
  return g;
}

// ---------- casco, cono, saco ----------
function casco(color = '#F2B705') { const g = new T.Group(), m = mat(color, {roughness: .35}); const c = malla(new T.SphereGeometry(.142, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), m); c.scale.set(1, 1.02, 1.12); const a = malla(new T.CylinderGeometry(.165, .172, .016, 32), m); a.scale.z = 1.18; a.position.z = .018; const l = malla(new T.TorusGeometry(.143, .014, 10, 28, Math.PI * .72), m, 0, 0, 0); l.rotation.set(0, Math.PI / 2, 0); l.geometry.rotateZ(Math.PI * .14); l.scale.x = 1.12; m.side = T.DoubleSide; g.add(c, a, l); return g; }
function cono() { const g = new T.Group(), n = mat('#E8541E', {roughness: .5}), b = mat('#ffffff'); g.add(malla(new T.BoxGeometry(.36, .035, .36), n, 0, .017, 0), malla(new T.CylinderGeometry(.03, .14, .56, 28), n, 0, .31, 0), malla(new T.CylinderGeometry(.083, .107, .11, 28), b, 0, .33, 0), malla(new T.CylinderGeometry(.053, .068, .07, 28), b, 0, .47, 0)); return g; }
function saco() {
  const ge = new T.BoxGeometry(.62, .17, .40, 16, 6, 12), p = ge.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .31, z = p.getZ(i) / .2, k = Math.sqrt(Math.max(0, (1 - Math.pow(Math.abs(x), 5)) * (1 - Math.pow(Math.abs(z), 5)))); p.setY(i, p.getY(i) * (.28 + .72 * k) + Math.sin(x * 5 + z * 3) * .006); } ge.computeVertexNormals();
  const papel = mat('#CDB48C'), cara = mat('#ffffff', {map: lienzo(512, 330, (c, w, h) => { c.fillStyle = '#D8C09A'; c.fillRect(0, 0, w, h); c.fillStyle = '#1F5F9E'; c.fillRect(0, 95, w, 140); c.fillStyle = '#fff'; c.font = '800 84px "Hanken Grotesk"'; c.textAlign = 'center'; c.fillText('CEMENTO', w / 2, 194); })}); return malla(ge, [papel, papel, cara, papel, papel, papel]);
}

// ---------- personas de obra ----------
function gente(M) {
  const cara = p => { const c = p.userData.cabeza, n = mat('#0E1B2B'); p.userData.cejas = []; for (const s of [-1, 1]) { const o = malla(new T.SphereGeometry(.016, 12, 10), n, s * .042, .012, .104), ce = malla(new T.BoxGeometry(.05, .012, .012), n, s * .044, .05, .108); ce.rotation.z = s * .42; c.add(o, ce); } const b = malla(new T.SphereGeometry(.026, 14, 10), mat('#5a1512'), 0, -.055, .092); b.scale.z = .5; c.add(b); p.userData.boca = b; };
  const conCasco = (p, col) => { const c = casco(col); c.position.set(0, .068, -.004); c.scale.setScalar(.93); p.userData.cabeza.add(c); };
  const chal = p => { const n = mat('#F26A1B', {roughness: .6}), t = malla(new T.CapsuleGeometry(.170, .27, 6, 20), n); t.scale.set(1.12, 1, .84); t.position.y = .31; p.userData.cuerpo.add(t); for (const y of [.20, .36]) { const f = malla(new T.CylinderGeometry(.174, .174, .035, 28, 1, true), mat('#F4F7D8', {emissive: '#777755', side: T.DoubleSide})); f.scale.set(1.12, 1, .84); f.position.y = y; p.userData.cuerpo.add(f); } };
  G.obrero = M.persona({color: '#4F6175', pantalon: '#33506E', alto: 1.74}); cara(G.obrero); conCasco(G.obrero, '#F2B705'); chal(G.obrero);
  G.traje = M.persona({color: '#1B2A3D', pantalon: '#1B2A3D', piel: '#D9AE8C', alto: 1.80}); cara(G.traje); conCasco(G.traje, '#ffffff');
  const cb = G.traje.userData.cuerpo, cam = malla(new T.SphereGeometry(.1, 16, 12), mat('#ffffff'), 0, .40, .066); cam.scale.set(.75, 1.5, .62); const cor = malla(new T.ConeGeometry(.026, .24, 4), mat('#B3261E'), 0, .40, .136); cor.rotation.x = Math.PI + .06; cb.add(cam, cor);
  G.albanil = M.persona({color: '#4F6175', pantalon: '#33506E', alto: 1.74}); conCasco(G.albanil, '#F2B705'); chal(G.albanil);
  G.cliente = M.persona({color: '#2F7F79', pantalon: '#33415A', alto: 1.72}); cara(G.cliente); { const u = G.cliente.userData; u.cabeza.children.filter(o => o.geometry.type === 'BoxGeometry').forEach((o, i) => { o.rotation.z *= -.35; o.position.y += .012; }); }
  for (const [p, b] of [[G.obrero, 'bi'], [G.traje, 'bd']]) { const f = malla(new T.CapsuleGeometry(.017, .085, 6, 12), p.userData.mats[1], 0, -.355, 0); p.userData[b].b.add(f); }   // índice que señala
  M.scene.add(G.obrero, G.traje, G.albanil, G.cliente);
}
const boca = (p, k) => p.userData.boca.scale.set(1, .25 + k * 1.1, .5);

// ---------- polvo ----------
function polvo(M) {
  const tx = lienzo(128, 128, (c, w) => { const r = azar(11); for (let i = 0; i < 26; i++) { const x = 64 + (r() - .5) * 52, y = 64 + (r() - .5) * 52, q = 14 + r() * 24, g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
  G.txPolvo = tx; const r = azar(21); G.nubes = [];
  for (let i = 0; i < 64; i++) { const sp = new T.Sprite(new T.SpriteMaterial({map: tx, transparent: true, depthWrite: false, color: new T.Color('#E3D3BE').offsetHSL(0, 0, (r() - .5) * .08)})); sp.userData = {a: r() * 6.28, e: r(), v: .5 + r(), g: r() * 6, d: (r() - .5)}; M.scene.add(sp); G.nubes.push(sp); }
}
// grupo: qué nubes usa; s: segundos desde que sale; fuerza: opacidad
function soplar(i0, i1, c, s, {radio = 1.6, tam = 1.6, op = .7, vida = 2.4, plano = .55} = {}) {
  for (let i = i0; i < i1; i++) { const o = G.nubes[i], u = o.userData; if (s <= 0 || s > vida) { o.visible = false; continue; } const k = 1 - Math.exp(-s * 3.2 * u.v), R = radio * (.35 + .65 * u.e) * k; o.visible = true;
    o.position.set(c.x + Math.cos(u.a) * R, Math.max(.12, c.y + (u.d * 1.6) * R * plano + s * .10), c.z + Math.sin(u.a) * R * .8); o.scale.setScalar(tam * (.35 + .9 * k) * (.7 + .6 * u.e)); o.material.rotation = u.g + s * .3 * u.d; o.material.opacity = op * clamp(s / .05) * Math.pow(1 - s / vida, 1.3); }
}

// ==================================================================================================
export async function preparar(M) {
  const sc = M.scene, vi = M.villa; G.M = M; M.r.localClippingEnabled = true;
  // corte de escenario: quita lo que hay entre la cámara y el salón (muro de la tele hacia el sur), menos el suelo
  G.plano = new T.Plane(V(0, 0, -1), 100); G.plano2 = new T.Plane(V(0, 0, -1), 100); for (const [n, m] of Object.entries(vi.mats)) if (!/^(Suelo|Porcelanico|Base)/.test(n)) { m.clippingPlanes = [/^(Madera_Nogal|Antracita|Metal_Negro)$/.test(n) ? G.plano2 : G.plano]; m.clipShadows = true; }   // plano2 quita además el mueble de la tele
  G.base = Object.fromEntries(Object.entries(vi.mats).map(([n, m]) => [n, m.color.clone()]));
  // medidas reales por rayo: cara del muro de la tele y del muro del fondo
  const ray = new T.Raycaster(); vi.raiz.updateMatrixWorld(true); const dist = (o, d) => { ray.set(o, d); return ray.intersectObjects(vi.estructura.children.filter(m => m.visible), false)[0]?.point.z; };
  G.zTele = dist(V(3.8, .8, -6), V(0, 0, 1)) ?? -4.9; G.zFondo = dist(V(4.4, 1, -8), V(0, 0, -1)) ?? -8.38; console.log('! caras', G.zTele, G.zFondo);

  G.ml = matsLadrillo(); const rnd = azar(33);
  // --- tabique que revienta: ladrillos + placas de yeso irregulares por las dos caras ---
  const borde = x => .30 + .16 * Math.sin(x * 5.1 + 1) + .10 * Math.sin(x * 13 + 2) + .5 * Math.pow(clamp(Math.abs(x - 1.35) / 1.25), 3);         // hasta aquí queda en pie
  const lanzar = (p, haciaCam) => { const dx = p.x - GOLPE.x, dy = p.y - GOLPE.y, d = Math.hypot(dx, dy) + .001, f = 6.2 * Math.exp(-d / .75) + .9, cam = rnd() < haciaCam;
    return {s0: .012 + d * .085 + rnd() * .03 + (d > 1 ? (d - 1) * .12 : 0), v: V(dx / d * f * .55 + (rnd() - .5) * 1.6 + DA.x * f * .25, dy / d * f * .42 + (rnd() - .3) * 1.7, (cam ? 1 : -1) * f * (.25 + rnd() * .55)), w: V((rnd() - .5) * 16, (rnd() - .5) * 14, (rnd() - .5) * 16).multiplyScalar(.35 + f / 6), libre: cam && rnd() < .10 && f > 2.6}; };
  G.lad = muro(ALTO); const pl = G.lad.map(b => { const p = V(X0 + b.x, b.y, ZA), o = {pos: p, half: [b.w / 2, .0345, .049]}; return p.y < borde(b.x) ? {...o, s0: 1e9, v: V(0, 0, 0), w: V(0, 0, 0)} : {...o, ...lanzar(p, .5)}; });
  const nx = 17, ny = 18, pts = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pts.push([X0 + L * i / nx + (i && i < nx ? (rnd() - .5) * .10 : 0), ALTO * j / ny + (j && j < ny ? (rnd() - .5) * .10 : 0)]);
  const visto = (x, y) => y > 1.52 + .30 * Math.sin((x - X0) * 2.3 + .4) + .13 * Math.sin(x * 9) || (x > X1 - .24 - .1 * Math.sin(y * 7) && y > .5);  // sin enlucir por aquí: se ve el ladrillo
  G.placas = []; for (const cara of [1, -1]) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, q = [pts[a], pts[a + 1], pts[a + nx + 2], pts[a + nx + 1]]; for (const tr of rnd() < .5 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const v = tr.map(k => q[k]), cx = (v[0][0] + v[1][0] + v[2][0]) / 3, cy = (v[0][1] + v[1][1] + v[2][1]) / 3; if (cara > 0 && visto(cx, cy)) continue; G.placas.push({v: v.map(([x, y]) => [x - cx, y - cy]), c: V(cx, cy, ZA + cara * .055), cara}); } }
  const pp = G.placas.map(q => { const o = {pos: q.c.clone(), half: [.055, .055, .006]}; return q.c.y < borde(q.c.x - X0) ? {...o, s0: 1e9, v: V(0, 0, 0), w: V(0, 0, 0)} : {...o, ...lanzar(q.c, q.cara > 0 ? .85 : .1)}; });
  G.placas.forEach((q, i) => { q.s0 = pp[i].s0; });
  const H = alturasSalon(); for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = HX + (i + .5) * CEL, z = HZ + (j + .5) * CEL; if (Math.abs(z - ZA) < .06 && x < X1) H[j * NX + i] = Math.max(0, borde(x - X0) - .05); }
  // las piezas nacen dentro de esa zona: la altura del resto en pie solo cuenta para las que caen encima
  G.sim = simular([...pl, ...pp], H, 3.4, 5);
  // --- segunda carga de escombro («Escombro.») ---
  const carga = []; for (let i = 0; i < 130; i++) carga.push({pos: V(4.1 + (rnd() - .5) * 1.0, 2.7 + i * .010 + rnd() * .2, -6.0 + (rnd() - .5) * .8), q: new T.Quaternion().setFromEuler(new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), half: [.05 + rnd() * .066, .0345, .049], s0: 0, v: V((rnd() - .5) * 1.2, -4.5 - rnd(), (rnd() - .5) * 1.2), w: V((rnd() - .5) * 14, (rnd() - .5) * 14, (rnd() - .5) * 14)});
  G.H = H.slice(); G.carga = carga; G.sim2 = simular(carga, H, 1.8, 6);                 // G.H: montón antes de la segunda carga (ahí se apoyan casco y cono)
  G.iLad = mallaLadrillos(G.lad.length); G.iCar = mallaLadrillos(130, 12); sc.add(G.iLad, G.iCar);
  G.mortero = malla(new T.BoxGeometry(L - .02, ALTO - .012, .082), mat('#C9BFB0'), X0 + L / 2, ALTO / 2, ZA); sc.add(G.mortero);
  { const n = G.placas.length, g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 24 * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 24 * 3), 3)); G.yeso = malla(g, mat('#EFE9DE', {side: T.DoubleSide})); G.yeso.frustumCulled = false; sc.add(G.yeso);
    G.placas.forEach(q => { const e = .006, A = q.v, L3 = []; const tri = (a, b, c, nn) => { for (const p of [a, b, c]) L3.push(p, nn); }; tri([...A[0], e], [...A[1], e], [...A[2], e], [0, 0, 1]); tri([...A[0], -e], [...A[2], -e], [...A[1], -e], [0, 0, -1]); for (let k = 0; k < 3; k++) { const a = A[k], b = A[(k + 1) % 3], nn = V(b[1] - a[1], a[0] - b[0], 0).normalize().toArray(); tri([...a, e], [...a, -e], [...b, -e], nn); tri([...a, e], [...b, -e], [...b, e], nn); } q.t = L3.map(p => V(...p)); }); }
  // --- grietas: cintas que crecen desde el golpe ---
  { const g = []; const r = azar(77); for (let k = 0; k < 11; k++) { let a = k / 11 * 6.283 + (r() - .5) * .4, x = GOLPE.x, y = GOLPE.y; const n = 7 + Math.floor(r() * 5); for (let i = 0; i < n; i++) { const l = .10 + r() * .13, a2 = a + (r() - .5) * 1.1, x2 = x + Math.cos(a2) * l, y2 = y + Math.sin(a2) * l; if (x2 < X0 + .02 || x2 > X1 - .02 || y2 < .05 || y2 > ALTO - .02) break; g.push([x, y, x2, y2, .017 * (1 - i / n) + .004, i / 10]); if (r() < .4) { const a3 = a2 + (r() < .5 ? 1 : -1) * .9; g.push([x2, y2, clamp(x2 + Math.cos(a3) * .17, X0, X1), clamp(y2 + Math.sin(a3) * .17, 0, ALTO), .005, (i + 1) / 10]); } x = x2; y = y2; a = a * .6 + a2 * .4; } }
    const m = new T.MeshBasicMaterial({color: '#2A1B14'}); G.grietas = g.map(([x, y, x2, y2, w, t0]) => { const o = new T.Mesh(new T.PlaneGeometry(1, 1), m), l = Math.hypot(x2 - x, y2 - y); o.position.set((x + x2) / 2, (y + y2) / 2, ZA + .0635); o.rotation.z = Math.atan2(y2 - y, x2 - x); o.scale.set(l + .01, w, 1); o.userData.t0 = t0; sc.add(o); return o; }); }
  G.mazo = mazo(); sc.add(G.mazo); G.mano = mano(); sc.add(G.mano); G.casco = casco(); G.cono = cono(); G.saco = saco(); sc.add(G.casco, G.cono, G.saco);
  gente(M); polvo(M);
  // --- capa de polvo en el suelo ---
  { const m = new T.MeshStandardMaterial({map: G.txPolvo, transparent: true, depthWrite: false, color: '#E9DFD0', roughness: 1}); G.manchas = [[4.3, -6.1, 3.2], [3.7, -6.7, 2], [5, -5.4, 2.4], [4.5, -4.9, 3.4], [3.9, -5.4, 2.2]].map(([x, z, s], i) => { const o = new T.Mesh(new T.PlaneGeometry(s, s), m); o.rotation.set(-Math.PI / 2, 0, i); o.position.set(x, .022 + i * .001, z); o.receiveShadow = true; sc.add(o); return o; }); G.mMancha = m; }
  // --- tabique limpio de la maqueta (y su versión azul) ---
  const mk = alto => { const g = new T.Group(), ge = new T.BoxGeometry(L, alto, GR), a = malla(ge, mat('#EFE9DE')), c = malla(new T.BoxGeometry(L, .006, GR), mat('#7d7672'), 0, alto / 2 + .003, 0), azul = new T.Mesh(ge, new T.MeshStandardMaterial({color: '#0D55B4', emissive: '#0F4C9A', emissiveIntensity: .45, transparent: true, opacity: .55, roughness: .3, depthWrite: false})), li = new T.LineSegments(new T.EdgesGeometry(ge), new T.LineBasicMaterial({color: '#ffffff'})); azul.scale.setScalar(1.004); li.scale.setScalar(1.006); g.add(a, c, azul, li); g.userData = {a, c, azul, li}; return g; };
  G.tab = mk(CORTE); sc.add(G.tab);
  G.huella = malla(new T.PlaneGeometry(L, GR), new T.MeshBasicMaterial({color: '#1F5F9E', transparent: true, opacity: .35, depthWrite: false}), X0 + L / 2, .03, ZA); G.huella.rotation.x = -Math.PI / 2; G.huella.castShadow = false; sc.add(G.huella);
  G.pulso = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({color: '#1F5F9E', transparent: true, side: T.DoubleSide, depthTest: false})); sc.add(G.pulso);
  // --- cotas (barra con topes) ---
  const cota = color => { const g = new T.Group(), m = new T.MeshBasicMaterial({color, depthTest: false}), b = new T.Mesh(new T.BoxGeometry(.028, .028, 1), m), t1 = new T.Mesh(new T.BoxGeometry(.028, .20, .028), m), t2 = t1.clone(); for (const o of [b, t1, t2]) o.renderOrder = 9; g.add(b, t1, t2); g.poner = (x, y, za, zb) => { b.position.set(x, y, (za + zb) / 2); b.scale.z = Math.abs(za - zb); t1.position.set(x, y, za); t2.position.set(x, y, zb); }; sc.add(g); return g; };
  G.cota = cota('#0E1B2B'); G.cota2 = cota('#1F5F9E');
  // --- muro que se construye en su sitio bueno ---
  G.nuevo = muro(CORTE + .03); G.iNue = mallaLadrillos(G.nuevo.length, 15); sc.add(G.iNue);
  // --- plató final: dos peanas ---
  G.plato = new T.Group(); sc.add(G.plato); const PX = 60, YA = 2.75; G.PX = PX;
  const tapa = vi.porTipo.suelo.find(m => /Suelo/.test(m.name))?.material.map; const pea = x => { const g = new T.Group(), md = mat('#EBC79C', {map: lienzo(512, 512, (c, w) => { const r = azar(3); for (let j = 0; j < 9; j++) { let u = -r() * 200; while (u < w) { const l = 150 + r() * 130; c.fillStyle = `hsl(30,${45 + r() * 12}%,${80 + r() * 13}%)`; c.fillRect(u, j * w / 9, l - 2, w / 9 - 2); u += l; } } })}); g.add(malla(new T.BoxGeometry(2.7, .5, 2.7), mat('#ffffff'), 0, -.29, 0), malla(new T.BoxGeometry(2.62, .04, 2.62), md, 0, -.02, 0)); g.position.set(PX + x, 0, 0); G.plato.add(g); return g; };
  G.peaI = pea(0); G.peaD = pea(0); G.peaI.position.y = YA; G.PY = YA; for (const q of [G.peaI, G.peaD]) q.scale.set(1.12, .8, .9);
  G.platoTab = mk(1.5); G.platoTab.scale.x = .5; G.plato.add(G.platoTab);
  const l2 = muro(1.5, 5, 2.0); G.lad2 = l2; const c2 = V(PX + .1, .85, .06); G.golpe2 = c2;
  G.sim3 = simular(l2.map(b => { const p = V(PX - 1 + b.x, b.y, 0), dx = p.x - c2.x, dy = p.y - c2.y, d = Math.hypot(dx, dy) + .001, f = 4.2 * Math.exp(-d / .7) + .7; return {pos: p, half: [b.w / 2, .0345, .049], ...(b.f < 2 + (b.x < .5 || b.x > 1.6 ? 2 * rnd() : 0) ? {s0: 1e9, v: V(0, 0, 0), w: V(0, 0, 0)} : {s0: .01 + d * .08 + rnd() * .03, v: V(dx / d * f * .5 + (rnd() - .5), dy / d * f * .4 + (rnd() - .3) * 1.3, (rnd() < .6 ? 1 : -1) * f * (.15 + rnd() * .4)), w: V((rnd() - .5) * 14, (rnd() - .5) * 12, (rnd() - .5) * 14)})}; }), null, 2.6, 9, {x0: PX - 1.42, x1: PX + 1.42, z0: -1.15, z1: 1.15});
  G.iL2 = mallaLadrillos(l2.length, 18); G.plato.add(G.iL2);
  G.mazo2 = mazo(); G.mazo2.scale.setScalar(.72); G.plato.add(G.mazo2);

  // ---------- textos ----------
  G.lbl = M.chip('', ''); G.lbl.style.fontSize = '27px'; G.lbl.style.padding = '13px 19px'; G.lbl2 = M.chip('', 'ok'); G.lbl2.style.fontSize = '24px';
  G.tu = M.chip('¡Tú!', 'mal'); G.tu2 = M.chip('¡No, tú!', ''); for (const e of [G.tu, G.tu2]) { e.style.fontSize = '34px'; e.style.borderRadius = '16px'; }
  G.cinta = M.dom(`<div id="lin" style="position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgb(14 27 43/.20) 0 2px,transparent 2px 6px)"></div><div class="ba" style="position:absolute;left:0;right:0;height:46px;background:linear-gradient(transparent,rgb(255 255 255/.75) 40%,rgb(255 255 255/.25),transparent)"></div><div class="ba" style="position:absolute;left:0;right:0;height:22px;background:rgb(255 255 255/.55)"></div><div class="ba" style="position:absolute;left:0;right:0;height:9px;background:rgb(14 27 43/.55)"></div>
    <div id="rw" style="position:absolute;left:0;right:0;top:632px;text-align:center;filter:drop-shadow(0 4px 14px rgb(14 27 43/.6))"><svg width="190" height="104" viewBox="0 0 190 104"><path d="M92 4v96L8 52zM184 4v96L100 52z" fill="#fff" stroke="#fff" stroke-width="8" stroke-linejoin="round"/></svg></div>`, 'inset:0;z-index:25;opacity:0');
  G.flash = M.dom('', 'inset:0;z-index:24;background:#fff;opacity:0');
  G.sello = M.dom('APROBADO', 'left:50%;top:610px;z-index:35;font:800 74px/1 "Hanken Grotesk";letter-spacing:.02em;color:#fff;background:#1F5F9E;padding:20px 26px 22px;border-radius:14px;outline:5px solid #fff;outline-offset:-13px;box-shadow:0 22px 44px -14px rgb(14 27 43/.7);opacity:0');
  G.gr = M.dom('', 'left:20px;right:20px;top:112px;text-align:center;z-index:45;font:400 60px/1.02 Gloock;color:#0E1B2B;opacity:0');
  G.c3 = M.chip('En 3D', 'ok'); G.cL = M.chip('En ladrillo', 'mal'); for (const e of [G.c3, G.cL]) e.style.fontSize = '25px';
  M.sinSub.add(10); M.sinSub.add(11);
}

// ---------- ayudas de render ----------
const m4 = new T.Matrix4(), esc = V(1, 1, 1), qI = new T.Quaternion(), pV = V(0, 0, 0);
function verMuro(s, ojo) { // tabique del salón en el instante s de la simulación (s<=0: intacto)
  G.iLad.visible = G.yeso.visible = true; G.mortero.visible = s <= .012;
  const cab = p => ojo ? clamp((p.distanceTo(ojo) - .62) / .3) : 1;                    // lo que se echaría encima de la cámara se encoge
  G.lad.forEach((b, i) => { const {pos, q} = G.sim.en(i, s); G.iLad.setMatrixAt(i, m4.compose(pos, q, esc.set(b.w, .069, .098).multiplyScalar(cab(pos)))); }); G.iLad.instanceMatrix.needsUpdate = true;
  const P = G.yeso.geometry.attributes.position, N = G.yeso.geometry.attributes.normal; let k = 0; G.placas.forEach((pl, i) => { const {pos, q} = G.sim.en(G.lad.length + i, s), e = cab(pos); for (let j = 0; j < pl.t.length; j += 2) { if (s <= pl.s0 && j >= 12) pV.copy(pos); else pV.copy(pl.t[j]).multiplyScalar(e).applyQuaternion(q).add(pos); P.setXYZ(k, pV.x, pV.y, pV.z); pV.copy(pl.t[j + 1]).applyQuaternion(q); N.setXYZ(k++, pV.x, pV.y, pV.z); } }); P.needsUpdate = N.needsUpdate = true;
}
function verCarga(s) { G.iCar.visible = s > 0; if (s > 0) { G.carga.forEach((b, i) => { const {pos, q} = G.sim2.en(i, s); G.iCar.setMatrixAt(i, m4.compose(pos, q, esc.set(b.half[0] * 2, .069, .098))); }); G.iCar.instanceMatrix.needsUpdate = true; } }
const alto = (x, z) => G.H[Math.floor((z - HZ) / CEL) * NX + Math.floor((x - HX) / CEL)] ?? 0;
function caer(o, x, z, s, h0, giro, tumbo = 0) { // cae desde lo alto con un bote
  o.visible = s > 0; if (s <= 0) return; const y0 = 3.1, tf = Math.sqrt(2 * (y0 - h0) / 14); let y, k = s - tf; if (k < 0) y = y0 - 7 * s * s; else { const T1 = .34; y = h0 + (k < T1 ? .30 * 4 * (k / T1) * (1 - k / T1) : k < T1 + .16 ? .06 * 4 * ((k - T1) / .16) * (1 - (k - T1) / .16) : 0); }
  o.position.set(x, y, z); const e = 1 - sale(clamp(s / (tf + .5))); o.rotation.set(tumbo + e * 4, giro + e * 3, tumbo * .6 + e * 2.5);
}
const anclar = (M, el, p, dx, dy) => { M.cam.updateMatrixWorld(); M.anclar(el, p, dx, dy); el.style.left = clamp(parseFloat(el.style.left), 112, 428) + 'px'; };   // sin esto project() usa la cámara del fotograma dibujado antes
const ver = (el, k) => { el.style.opacity = clamp(k); };
const m2 = v => v.toFixed(2).replace('.', ',') + ' m';
function tabique(g, x, y, z, azul) { const u = g.userData; g.visible = true; g.position.set(x, y, z); u.a.visible = u.c.visible = azul < .5; u.azul.visible = u.li.visible = azul > 0; u.azul.material.opacity = .80 * azul; u.li.material.transparent = true; u.li.material.opacity = azul; }
// mano: yema en p, inclinada (rz: hacia la derecha, rx: hacia la cámara)
function ponerMano(p, e, rx, ry, rz) { G.mano.visible = true; G.mano.position.copy(p); G.mano.scale.setScalar(e); G.mano.rotation.set(rx, ry, rz, 'YXZ'); }

// ==================================================================================================
export function render(t, M) {
  const c = M.cam, vi = M.villa, P = M.palabra, cv = M.r.domElement;
  // ---------- estado base ----------
  vi.colocar(); vi.corte('entera'); vi.raiz.visible = true; G.plano.constant = G.plano2.constant = 100; for (const n in G.base) vi.mats[n].color.copy(G.base[n]);
  for (const k of ['iLad', 'yeso', 'mortero', 'iCar', 'mazo', 'mano', 'casco', 'cono', 'saco', 'obrero', 'traje', 'albanil', 'cliente', 'tab', 'huella', 'pulso', 'cota', 'cota2', 'iNue', 'plato']) G[k].visible = false;
  for (const o of [...G.grietas, ...G.nubes, ...G.manchas]) o.visible = false; for (const e of [G.lbl, G.lbl2, G.tu, G.tu2, G.cinta, G.flash, G.sello, G.gr, G.c3, G.cL]) e.style.opacity = 0;
  cv.style.filter = ''; M.sol.intensity = 5; M.scene.background.set('#D3E1EE'); M.ponerSol(V(-.55, .75, .5)); M.rotulo('Villa de ejemplo');
  vi.lista.find(o => o.name === 'm22').visible = false;                               // la lámpara de pie estorba en la posición buena
  const CORTAR = () => { G.plano.constant = -4.92; G.plano2.constant = -5.45; for (const o of G.teles) o.visible = false; };                                 // escenario abierto por el lado de la tele (z < -4,84)

  G.teles ??= vi.lista.filter(o => ['m23', 'm25'].includes(o.name));
  const TH = P(1, 2) + .08, REB = P(5, 0), tL = M.ini(2) - .04;
  const ZS = -4.84;

  if (t < REB + 1.52) { // ================== mundo 1: la obra ==================
    CORTAR(); const F5 = REB + .22;                                                   // empieza a rebobinar
    let s, sc, sp;                                                                    // instante del muro, de la carga y de los objetos
    const tC = P(3, 1) - .22, B = 1.42;
    if (t < TH) s = t - TH; else if (t < B) s = mapa(t, [[TH, 0], [TH + .05, .035], [B, .27]]); else if (t < tL) s = mapa(t, [[B, .10], [tL, .46]]); else if (t < F5) s = .62 + (t - tL) * 1.15; else { const k = tramo(t, F5, REB + 1.30); s = k < .18 ? lerp(3.3, 1.1, k / .18) : k < .90 ? lerp(1.1, 0, Math.pow((k - .18) / .72, .85)) : lerp(0, -.62, (k - .90) / .10); }
    sc = t < F5 ? t - tC : lerp(1.6, 0, tramo(t, F5, F5 + .30)); sp = t < F5 ? t : null;
    verMuro(s, t >= B && t < tL ? V(lerp(6.05, 5.75, tramo(t, B, tL)), 1.45, lerp(-7.75, -7.45, tramo(t, B, tL))) : null); verCarga(sc); ponerMazo(G.mazo, GOLPE, s);
    const polv = t < tL ? 0 : t < F5 ? tramo(t, tL, tL + .3) : 1 - tramo(t, F5 + .1, F5 + .75);
    if (polv > 0) { for (const n of ['Tela_Sofa', 'Cojin_Verde_Azulado', 'Cojin_Gris', 'Alfombra_Gris', 'Marmol_Blanco', 'Lino_Blanco', 'Flor_Roja', 'Hoja_Verde', 'Hoja_Verde_Clara', 'Madera_Nogal', 'Libro_Rojo']) vi.mats[n]?.color.lerp(new T.Color('#C9B89F'), .55 * polv); G.manchas.forEach(o => o.visible = true); G.mMancha.opacity = polv; }
    // grietas: justo tras el contacto
    const kg = tramo(s, -.004, .034); if (s < .3 && kg > 0) G.grietas.forEach(o => { o.visible = o.userData.t0 < kg * 1.15 && s < .02 + Math.hypot(o.position.x - GOLPE.x, o.position.y - GOLPE.y) * .055; });
    // polvo del impacto
    if (s > 0 && s < 2.6) { soplar(0, 26, V(GOLPE.x, 1.3, ZA + .1), s * 1.6, {radio: 1.7, tam: 1.5, op: t < tL ? .62 : t < F5 ? .75 : .34, vida: 4}); soplar(26, 40, V(GOLPE.x, .25, ZA + .2), s * 1.6 - .5, {radio: 2.0, tam: 1.5, op: t < F5 ? .6 : .25, vida: 3.4, plano: .1}); }

    if (t < tL) {
      if (t < B) { // plano 1: contrapicado, el mazo encima de la cámara
        const k = tramo(t, 0, TH), v = entra(k); M.camara(t, [[0, [3.72, .34, -3.05], [4.62, 1.62, -6.0], 58], [TH, [3.86, .42, -3.45], [4.52, 1.42, -6.2], 58], [TH + .04, [3.86, .42, -3.45], [4.5, 1.40, -6.2], 60], [B, [3.96, .46, -3.8], [4.4, 1.22, -6.2], 64]]);
        M.sacudir(t, TH, .20, .5); ver(G.flash, .38 * (1 - tramo(t, TH, TH + .07)) * (t >= TH ? 1 : 0));
      } else { M.camara(t, [[B, [6.05, 1.55, -7.75], [4.3, 1.15, -6.0], 66], [tL, [5.75, 1.35, -7.45], [4.25, .95, -6.1], 66]]); G.plano.constant = G.plano2.constant = 100; M.sacudir(t, B, .05, .6); }
    } else if (t < M.ini(4) - .06) { // ---- el desastre ----
      caer(G.casco, 4.72, -5.78, t - (P(2, 2) - .60), alto(4.72, -5.78) + .01, .5, .22); caer(G.cono, 4.12, -5.78, t - (P(2, 4) - .64), alto(4.12, -5.78), .3, .10); caer(G.saco, 5.02, -6.72, t - (P(3, 0) - .60), .56, .35, .05);
      const c1 = P(2, 2) - .06, c2 = M.ini(3) - .08, c3 = tC - .02;
      if (t < c1) M.camara(t, [[tL, [3.75, 1.75, -3.5], [4.5, .55, -6.3], 56], [c1, [4.1, 1.25, -3.9], [4.5, .45, -6.3], 56]]);
      else if (t < c2) M.camara(t, [[c1, [3.25, .62, -4.35], [4.65, .45, -6.1], 50], [P(2, 4), [3.75, .55, -4.2], [4.4, .42, -6.1], 48], [c2, [4.0, .55, -4.1], [4.3, .42, -6.1], 46]]);
      else if (t < c3) M.camara(t, [[c2, [3.55, 1.5, -5.05], [5.0, .52, -6.75], 48], [c3, [3.9, 1.3, -5.3], [5.05, .55, -6.8], 44]]);
      else M.camara(t, [[c3, [4.35, .55, -3.55], [4.25, .85, -6.0], 56], [M.ini(4), [4.3, .7, -3.95], [4.2, .55, -6.0], 54]]);
      soplar(40, 54, V(5.0, .7, -6.7), t - (P(3, 0) - .02), {radio: 1.0, tam: 1.3, op: .85, vida: 1.6}); M.sacudir(t, P(3, 0), .07, .35);
      M.sacudir(t, P(2, 2), .05, .3); M.sacudir(t, P(2, 4), .04, .3);
      soplar(54, 64, V(4.1, .3, -6), t - tC - .42, {radio: 1.5, tam: 1.5, op: .6, vida: 1.8, plano: .2}); M.sacudir(t, tC + .42, .13, .45);
    } else { // ---- discusión y rebobinado ----
      const fuera = suave(tramo(t, F5, F5 + .24)), casco0 = fuera; for (const [o, x, z, h, g, tb] of [[G.casco, 4.72, -5.78, alto(4.72, -5.78) + .01, .5, .22], [G.cono, 4.12, -5.78, alto(4.12, -5.78), .3, .10], [G.saco, 5.02, -6.72, .56, .35, .05]]) { caer(o, x, z, 5, h, g, tb); o.position.y += casco0 * 4; o.visible = casco0 < 1; }
      const o = G.obrero, j = G.traje, w = t - M.ini(4), turno = Math.sin(w * 7.4), a = clamp(.5 + turno * .9), b = 1 - a, temb = Math.sin(t * 34);
      o.pose('pie'); j.pose('pie'); o.visible = j.visible = fuera < 1; o.position.set(3.93 - fuera * 2.6, .05 + fuera * .6, -5.32); j.position.set(5.17 + fuera * 2.6, .05 + fuera * .6, -5.32); o.rotation.y = 1.2; j.rotation.y = -1.2;
      const act = (p, k, lado) => { const u = p.userData, A = lado > 0 ? u.bd : u.bi, C = lado > 0 ? u.bi : u.bd; u.cuerpo.rotation.x = lerp(-.12, .30, k); u.cuerpo.position.y += k * .02; A.a.rotation.set(-1.62 + temb * .05 * k + (1 - k) * .1, 0, 0); A.b.rotation.x = -.06; C.a.rotation.set(lerp(-.5, -2.5, k), 0, (lado > 0 ? -1 : 1) * lerp(.5, .55, k)); C.b.rotation.x = lerp(-1.5, -.7, k) + temb * .12 * k; u.cabeza.rotation.set(lerp(-.15, .12, k) + temb * .04 * k, 0, temb * .06 * k); u.pi.a.rotation.x = -.25; u.pd.a.rotation.x = .25; boca(p, k * (.6 + .4 * Math.sin(t * 26))); p.position.y += Math.abs(Math.sin(t * 15)) * .035 * k; };
      act(o, a, -1); act(j, b, 1);
      if (t < F5) { const cq = P(4, 5) - .05; if (t < cq) M.camara(t, [[M.ini(4) - .06, [4.55, 1.0, -1.35], [4.55, 1.36, -5.3], 50], [cq, [4.55, .9, -1.7], [4.55, 1.38, -5.3], 50]]); else M.camara(t, [[cq, [4.55, 1.25, -2.05], [4.55, 1.62, -5.3], 52], [F5, [4.55, 1.25, -2.25], [4.55, 1.62, -5.3], 52]]);
        for (const [e, p, k, dx] of [[G.tu, o, a, 26], [G.tu2, j, b, -34]]) { anclar(M, e, V(p.position.x, 2.06, p.position.z), dx, -14); e.style.transform += ` scale(${lerp(.6, 1.08, k)}) rotate(${dx > 0 ? -6 : 5}deg)`; ver(e, k > .5 && t > M.ini(4) + .15 && t < REB ? 1 : 0); } }
      else { M.camara(t, [[F5, [4.45, 1.2, -3.0], [4.45, 1.1, -6.2], 58], [REB + 1.12, [3.75, .75, -2.55], [4.4, 1.35, -6.2], 58], [REB + 1.34, [3.72, .5, -2.9], [4.5, 1.5, -6.1], 58]]); M.sacudir(t, F5, .05, 1.1); M.sacudir(t, REB + 1.11, .05, .2); }
    }
    if (t > REB - .02) { // efecto de cinta
      const k = clamp((t - REB + .02) / .06) * (1 - tramo(t, REB + 1.44, REB + 1.5)), f = Math.floor(t * 30), r = azar(f + 7); ver(G.cinta, k); cv.style.filter = `contrast(1.12) saturate(${lerp(1.14, .85, k)})`; [...G.cinta.querySelectorAll('.ba')].forEach((e, i) => { e.style.top = ((r() * 200 + f * (97 + i * 61)) % 1000) - 40 + 'px'; }); G.cinta.querySelector('#rw').style.opacity = (Math.floor((t - REB) * 6) % 3 === 2) ? .35 : 1; c.position.x += (r() - .5) * .03;
    }
  } else if (t < M.ini(10) - .06) { // ================== mundo 2: la maqueta ==================
    vi.corte('maqueta'); const tE = P(6, 3), tI = P(7, 0), tA = P(7, 6), t8 = M.ini(8) - .06, t9 = M.ini(9) - .05, i0 = REB + 1.52, cx = X0 + L / 2;
    // z del tabique: toque con un respingo, viaje, frena corto… y «Ahí»
    const ZC = ZB + .22, z = t < tI ? ZA + (t > tE ? .05 * Math.sin((t - tE) * 16) * Math.exp(-(t - tE) * 6) : 0) : t < tA - .10 ? lerp(ZA, ZC, suave(tramo(t, tI, P(7, 5) + .55))) + .02 * Math.sin((t - tI) * 9) * tramo(t, P(7, 5) + .5, P(7, 5) + .6) : lerp(ZC, ZB, rebote(tramo(t, tA - .10, tA + .10)));
    if (t < t8) {
      const azul = t < tE ? 0 : 1;
      if (azul > 0) tabique(G.tab, cx, CORTE / 2, z, 1); if (azul < 1) { G.iNue.visible = true; G.nuevo.forEach((b, i) => G.iNue.setMatrixAt(i, m4.compose(pV.set(X0 + b.x, b.y, z), qI, esc.set(b.w + .006, .074, .10)))); G.iNue.instanceMatrix.needsUpdate = true; }
      if (t > tE) { G.huella.visible = true; }
      M.camara(t, [[i0, [-3.4, 9.6, -2.2], [4.3, .3, -6.7], 40], [i0 + .55, [-1.1, 6.4, -3.6], [4.15, .55, -6.6], 41], [tE, [-.5, 5.5, -4.0], [4.05, .72, -6.55], 41], [tI, [-.45, 5.3, -4.05], [4.05, .75, -6.55], 41], [tA - .1, [-.75, 5.2, -4.7], [4.05, .75, -6.85], 42], [tA + .1, [-.55, 4.9, -5.3], [4.05, .75, -7.05], 42], [t8, [-.3, 4.7, -5.4], [4.05, .75, -7.05], 41]]);
      // mano: llega, toca el canto de arriba y arrastra
      const ll = sale(tramo(t, i0 + .25, tE - .02)), sal = entra(tramo(t, tA + .22, t8 + .05)), pul = t > tE - .02 && t < tA + .2 ? 1 : 0;
      ponerMano(V(4.7, CORTE + .02 + (1 - ll) * 3.4 + sal * 4 + (pul ? 0 : .05), z + (1 - ll) * .8), .52, .42, -.9, -.38);
      const kc = tramo(t, tE + .05, tE + .25); if (kc > 0) { G.cota.visible = true; const zt = lerp(G.zTele, z + GR / 2, sale(kc)); G.cota.poner(3.2, CORTE + .06, G.zTele, zt); G.lbl.textContent = 'Salón: ' + m2(Math.abs(G.zTele - z - GR / 2)); anclar(M, G.lbl, V(3.2, CORTE + .06, (G.zTele + z) / 2), 0, 50); ver(G.lbl, kc); }
      for (const [t0, col] of [[tE, 1], [tA + .04, 1]]) { const k = tramo(t, t0, t0 + .45); if (k > 0 && k < 1) { G.pulso.visible = true; G.pulso.position.set(t0 === tE ? 4.7 : cx, CORTE + .03, z); G.pulso.rotation.x = -Math.PI / 2; G.pulso.scale.setScalar((t0 === tE ? .8 : 1.5) * sale(k)); G.pulso.material.opacity = 1 - k; } }
      M.sacudir(t, tA, .045, .25);
      const k2 = tramo(t, tA + .1, tA + .25); if (k2 > 0) { G.cota2.visible = true; G.cota2.poner(3.2, CORTE + .06, ZB - GR / 2, G.zFondo); G.lbl2.textContent = 'Armario: ' + m2(Math.abs(G.zFondo - ZB + GR / 2)); anclar(M, G.lbl2, V(3.2, CORTE + .06, (ZB + G.zFondo) / 2), 24, 46); ver(G.lbl2, k2); }
    } else if (t < t9) { // ---- lo ve · lo cambia · lo aprueba ----
      CORTAR(); const tv = P(8, 3) - .06, tc = P(8, 5) - .06, tp = P(8, 8) + .06, p = G.cliente, u = p.userData; p.visible = true; p.pose('sentada'); p.position.set(4.72, .47, -6.98); p.rotation.y = 0;
      tabique(G.tab, cx, CORTE / 2, ZB, 1); G.tab.userData.a.material.color.set('#EFE9DE'); boca(p, 0);
      u.cuerpo.rotation.x = -.06;
      const kv = rebote(tramo(t, tv, tv + .18)) * (1 - tramo(t, tc - .06, tc + .02)); u.bd.a.rotation.set(lerp(u.bd.a.rotation.x, -2.35, kv), 0, lerp(.1, -.35, kv)); u.bd.b.rotation.x = lerp(u.bd.b.rotation.x, -1.75, kv); u.cabeza.rotation.y = kv * Math.sin((t - tv) * 9) * .5; u.cuerpo.rotation.x += kv * .28;
      const kk = tramo(t, tc, tc + .34); if (t > tc - .02 && t < tp - .22) { const a = lerp(1.0, -1.0, suave(kk)); u.bd.a.rotation.set(-1.75, 0, 0); u.bd.a.rotation.z = a * .9; u.bd.b.rotation.x = -.1; u.cabeza.rotation.y = a * -.4; }
      if (t >= tp - .22) { const k = rebote(tramo(t, tp - .22, tp)); for (const [q, l] of [[u.bd, 1], [u.bi, -1]]) { q.a.rotation.set(-2.9 * k, 0, l * .35); q.b.rotation.x = -.15; } p.position.y += .10 * Math.sin(Math.PI * tramo(t, tp - .05, tp + .25)); boca(p, .9); }
      G.tab.userData.a.material.color.lerp(new T.Color('#4E8C86'), 0);
      if (kk > 0) { G.barrido ??= (() => { const o = malla(new T.BoxGeometry(L, CORTE - .002, GR + .012), mat('#D08A5C')); M.scene.add(o); return o; })(); const l = L * suave(kk); G.barrido.scale.x = Math.max(.001, l / L); G.barrido.position.set(X1 - l / 2, CORTE / 2, ZB); }
      if (t < tv) M.camara(t, [[t8, [3.3, 1.9, -3.2], [4.75, 1.08, -7.1], 40], [tv, [3.9, 1.6, -3.6], [4.75, 1.08, -7.1], 40]]);
      else if (t < tc) M.camara(t, [[tv, [4.65, 1.25, -4.5], [4.75, 1.24, -7], 38], [tc, [4.7, 1.2, -4.8], [4.75, 1.25, -7], 38]]);
      else if (t < tp - .22) M.camara(t, [[tc, [5.0, 1.75, -3.6], [4.6, 1.1, -7.2], 40], [tp - .22, [4.6, 1.6, -3.8], [4.6, 1.1, -7.2], 40]]);
      else M.camara(t, [[tp - .22, [4.6, 1.3, -3.7], [4.72, 1.26, -7], 40], [t9, [4.65, 1.2, -4.1], [4.72, 1.26, -7], 40]]);
      const ks = tramo(t, tp - .10, tp); if (ks > 0) { ver(G.sello, 1); G.sello.style.transform = `translate(-50%,-50%) rotate(${lerp(-16, -8, ks)}deg) scale(${lerp(3.2, 1, entra(ks)) + .06 * Math.sin(tramo(t, tp, tp + .2) * Math.PI)})`; M.sacudir(t, tp, .09, .3); }
    } else { // ---- construyes ----
      const tb = P(9, 1) - .05, te = P(9, 2) + .62, n = G.nuevo.length; G.iNue.visible = true;
      G.nuevo.forEach((b, i) => { const t0 = lerp(t9 - .35, te - .26, i / n), k = tramo(t, t0, t0 + .24), y = b.y + (1 - sale(k)) * 1.5; m4.compose(pV.set(X0 + b.x, y, ZB), qI, k > 0 ? esc.set(b.w, .069, .098) : esc.set(0, 0, 0)); if (k > 0 && k < 1) { const q = new T.Quaternion().setFromEuler(new T.Euler((1 - k) * 2, (1 - k) * 1.5, (1 - k))); m4.compose(pV, q, esc); } G.iNue.setMatrixAt(i, m4); }); G.iNue.instanceMatrix.needsUpdate = true;
      const f = G.albanil, u = f.userData; f.visible = true; f.pose('pie'); f.position.set(4.75, 0, -8.12); f.rotation.y = -.5; const w = Math.sin(t * 17); u.bd.a.rotation.x = -1.35 + w * .45; u.bd.b.rotation.x = -.5; u.bi.a.rotation.x = -1.2 - w * .35; u.bi.b.rotation.x = -.6; u.cuerpo.rotation.x = .16;
      M.camara(t, [[t9, [.9, 2.9, -4.2], [4.3, .75, -7.6], 42], [te, [1.7, 2.7, -3.7], [4.4, .95, -7.6], 40], [M.ini(10), [2.1, 2.6, -3.7], [4.4, .95, -7.6], 38]]);
    }
    if (G.barrido) G.barrido.visible = t >= P(8, 5) - .06 && t < t9;
  } else { // ================== remate: 3D frente a ladrillo ==================
    if (G.barrido) G.barrido.visible = false;
    vi.raiz.visible = false; G.plato.visible = true; M.rotulo(''); const PX = G.PX, t10 = M.ini(10) - .06, t11 = M.ini(11) - .06, hit = P(11, 2), fin = M.ini(12);
    M.ponerSol(V(-.45, .8, .75), V(PX, 1, 0));
    // izquierda: el tabique azul va, se equivoca y se corrige con el dedo
    const xs = mapa(t, [[t10, -.75], [t10 + .28, .68], [t10 + .50, .68], [t10 + .78, -.68], [t10 + .98, -.68], [t10 + 1.25, 0], [t11 + 1.2, 0], [t11 + 1.45, .5], [fin, .45]]), mal = t < t10 + 1.05 && (Math.abs(xs - .68) < .01 || Math.abs(xs + .68) < .01);
    tabique(G.platoTab, PX + xs, G.PY + .75, 0, 1); G.platoTab.userData.azul.material.color.set(mal ? '#C4342B' : '#0D55B4'); G.platoTab.userData.azul.material.emissive.set(mal ? '#9A1F18' : '#0F4C9A');
    ponerMano(V(PX + xs + .40, G.PY + 1.3, .10), .42, .35, -.25, -1.25);
    // derecha: el mazo y el montón
    const s = t < hit ? t - hit : mapa(t, [[hit, 0], [hit + .05, .04], [hit + .45, .26], [hit + .9, .95], [fin, 1.5]]); G.lad2.forEach((b, i) => { const {pos, q} = G.sim3.en(i, s); G.iL2.setMatrixAt(i, m4.compose(pos, q, s <= .01 ? esc.set(b.w + .007, .075, .098) : esc.set(b.w, .069, .098))); }); G.iL2.instanceMatrix.needsUpdate = true;
    ponerMazo(G.mazo2, G.golpe2, s, 3.1 * .72); G.mazo2.scale.setScalar(.72); { const k = 1 - sale(tramo(t, t11 - .1, hit - .28)); G.mazo2.position.x += k * 3.2; G.mazo2.position.z += k * 1.2; G.mazo2.position.y -= 7 * entra(tramo(s, .30, .85)); if (t < t11 - .1) G.mazo2.visible = false; }
    if (s > 0) soplar(0, 22, V(PX + .1, .7, .1), s * 1.5, {radio: 1.1, tam: 1.1, op: .7, vida: 3});
    M.camara(t, [[t10, [PX - 1.3, 5.6, 8.0], [PX, 2.72, 0], 46], [t11, [PX - .8, 5.0, 8.4], [PX, 2.78, 0], 45], [hit, [PX + .6, 4.3, 8.6], [PX, 2.78, 0], 45], [fin, [PX + .9, 4.2, 8.3], [PX, 2.78, 0], 45]]); M.sacudir(t, hit, .16, .45);
    const pon = (h, a) => { G.gr.innerHTML = h; ver(G.gr, 1); G.gr.style.transform = `scale(${lerp(.86, 1, rebote(tramo(t, a, a + .16)))})`; }; if (t < t11) pon('Equivócate en 3D.', t10); else pon(t < P(11, 2) - .04 ? 'En ladrillo,' : 'En ladrillo,<br><span style="color:#B3261E">sale caro.</span>', t < P(11, 2) ? t11 : P(11, 2));
    anclar(M, G.c3, V(PX - .85, G.PY - .22, 1.25)); ver(G.c3, 1); anclar(M, G.cL, V(PX - .75, -.10, 1.25)); ver(G.cL, 1);
  }
}
