// La casa invisible: gente viviendo en el vacío hasta que alguien enciende la casa.
import {clamp, lerp, tramo, suave, sale, entra, rebote, azar} from '../motor/motor.js';

const BLANCO = '#FBFCFD', TINTA = '#0E1B2B', AZUL = '#1F5F9E', ROJO = '#B3261E';
const E = {};   // objetos de la escena
let T, V;

// ---------- cuerpos ----------
// Brazo o pierna con dos tramos (l1, l2) hacia un punto en coordenadas del cuerpo; giro = hacia dónde cae el codo.
const HOMBRO = {bi: [-.215, .50, 0], bd: [.215, .50, 0]};
function alcanza(p, lado, destino, giro = 0) {
  const m = p.userData[lado], l1 = .28, l2 = .28, d = V(...destino).sub(V(...HOMBRO[lado])), n = clamp(d.length(), .12, l1 + l2 - .002);
  const f = Math.acos(clamp((n * n - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1));
  const punta = V(0, -l1 - l2 * Math.cos(f), l2 * Math.sin(f)).normalize(), u = d.normalize();
  m.a.quaternion.setFromUnitVectors(punta, u).premultiply(new T.Quaternion().setFromAxisAngle(u, giro)); m.b.rotation.set(-f, 0, 0);
}
function mezcla(a, b, k) { return a.map((x, i) => lerp(x, b[i], k)); }
function cara(p, {boca = '#7A3B30'} = {}) {   // ojos, cejas y boca: sin ellos no se lee la gracia
  const c = p.userData.cabeza, osc = new T.MeshStandardMaterial({color: '#1A1A1E', roughness: .3}), bl = new T.MeshStandardMaterial({color: '#ffffff', roughness: .4}), ro = new T.MeshStandardMaterial({color: boca, roughness: .7});
  const e = p.userData.cara = {ojos: [], cejas: []}, S = (r, m, x, y, z) => { const o = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); c.add(o); return o; };
  for (const s of [-1, 1]) { const b = S(.024, bl, s * .042, .012, .096); b.scale.z = .5; const o = S(.0125, osc, s * .042, .012, .108); e.ojos.push([b, o]);
    const j = new T.Mesh(new T.CapsuleGeometry(.0055, .028, 4, 8), osc); j.position.set(s * .043, .054, .103); j.rotation.z = Math.PI / 2; c.add(j); e.cejas.push(j); }
  S(.017, p.userData.mats[1], 0, -.018, .116); e.boca = S(.022, ro, 0, -.062, .096); e.boca.scale.set(1, .22, .4);
  e.risa = new T.Mesh(new T.TorusGeometry(.034, .0065, 8, 20, Math.PI), ro); e.risa.rotation.z = Math.PI; e.risa.rotation.x = .12; e.risa.position.set(0, -.045, .103); c.add(e.risa);
  p.gesto = ({susto = 0, risa = 0, mira = [0, 0], cierra = 0} = {}) => {
    e.ojos.forEach(([b, o], i) => { b.scale.set(1 + .35 * susto, (1 + .45 * susto) * (1 - .92 * cierra), .5); o.position.set((i ? 1 : -1) * .042 + mira[0] * .009, .012 + mira[1] * .009, .109 + .002 * susto); o.scale.y = 1 - .85 * cierra; });
    e.cejas.forEach((j, i) => { j.position.y = .054 + .022 * susto + .006 * risa; j.rotation.z = Math.PI / 2 + (i ? -1 : 1) * .35 * susto; });
    e.risa.visible = risa > .45 && susto < .5; e.boca.visible = !e.risa.visible; e.risa.scale.set(.75 + .35 * risa, .6 + .5 * risa, 1);
    e.boca.scale.set(1 - .1 * susto, .22 + .85 * susto, .4); e.boca.position.y = -.062 - .008 * susto; };
  p.gesto(); return p;
}
const malla = (g, m, padre, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; padre.add(o); return o; };
const mat = (color, r = .6, metalness = 0) => new T.MeshStandardMaterial({color, roughness: r, metalness});

// ---------- texturas ----------
function lienzo(an, al, f) { const c = document.createElement('canvas'); c.width = an; c.height = al; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const dibujaPlano = g => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 700, 1000); g.strokeStyle = TINTA; g.lineWidth = 13; g.strokeRect(70, 70, 560, 780);
  g.beginPath(); for (const [a, b, c, d] of [[250, 70, 250, 850], [250, 330, 630, 330], [250, 560, 540, 560], [70, 480, 250, 480], [430, 560, 430, 850], [540, 330, 540, 480]]) { g.moveTo(a, b); g.lineTo(c, d); } g.stroke();
  g.lineWidth = 4; g.strokeRect(300, 380, 130, 90); g.strokeRect(290, 120, 150, 150); g.strokeRect(110, 130, 80, 150); g.fillStyle = TINTA; g.font = '700 40px "Hanken Grotesk"'; g.fillText('PLANTA BAJA', 70, 930);
};
const dibujaContrato = g => {
  g.fillStyle = BLANCO; g.fillRect(0, 0, 1000, 1400); g.strokeStyle = '#C9D3DE'; g.lineWidth = 6; g.strokeRect(34, 34, 932, 1332);
  g.fillStyle = TINTA; g.textAlign = 'center'; g.font = '400 128px Gloock'; g.fillText('Contrato', 500, 210); g.font = '400 82px Gloock'; g.fillText('de reserva', 500, 310);
  g.textAlign = 'left'; g.font = '700 54px "Hanken Grotesk"'; g.fillText('Vivienda:', 100, 480); g.fillStyle = ROJO; g.font = '800 54px "Hanken Grotesk"'; g.fillText('(no se ve)', 350, 480);
  g.fillStyle = '#A9B6C4'; const r = azar(4); for (let i = 0; i < 9; i++) g.fillRect(100, 560 + i * 46, i % 4 === 3 ? 430 : 740 + r() * 60, 15);
  g.fillStyle = TINTA; g.font = '700 50px "Hanken Grotesk"'; g.fillText('Firma aquí:', 300, 1090); g.fillStyle = TINTA; g.fillRect(300, 1255, 600, 8);
  g.strokeStyle = ROJO; g.lineWidth = 20; g.lineCap = 'round'; g.beginPath(); g.moveTo(320, 1150); g.lineTo(400, 1235); g.moveTo(400, 1150); g.lineTo(320, 1235); g.stroke();
};

// ---------- la casa que se materializa ----------
// Una onda sale del interruptor: el suelo se descubre en círculo y los muros crecen desde el suelo a su paso.
function conOnda(m, u, muro, sombra = false) {
  m.onBeforeCompile = s => { s.uniforms.uR = u.R; s.uniforms.uO = E.origen; s.uniforms.uBrillo = u.brillo;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      uniform float uR; uniform vec2 uO; varying vec3 vOnda;
      float crece(vec2 p){ float k=clamp((uR-distance(p,uO))/3.2,0.,1.); return k>=1.?1.:k<=0.?0.:1.-pow(2.,-8.*k)*cos(k*9.); }`)
      .replace('#include <project_vertex>', `vec4 wOnda=modelMatrix*vec4(transformed,1.); ${muro ? 'wOnda.y*=crece(wOnda.xz);' : ''} vOnda=wOnda.xyz; vec4 mvPosition=viewMatrix*wOnda; gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${muro && !sombra ? '#if defined(USE_SHADOWMAP)||defined(USE_ENVMAP)||defined(DISTANCE)\n worldPosition.y*=crece(worldPosition.xz);\n#endif' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uR; uniform vec2 uO; uniform float uBrillo; varying vec3 vOnda;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float dOnda=uR-distance(vOnda.xz,uO); if(dOnda<${muro ? '.02' : '0.'}) discard;`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float b=uBrillo*(1.-smoothstep(0.,1.5,dOnda)); gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.6,1.9,2.3),b); }`); };
  m.customProgramCacheKey = () => 'onda' + muro + sombra; return m;
}

export async function preparar(M) {
  ({T, V} = M); const {scene, villa} = M;
  await Promise.all([document.fonts.load('400 40px Gloock'), document.fonts.load('800 40px "Hanken Grotesk"')]);
  M.rotulo('Villa de ejemplo');

  // cielo propio: color exacto de marca arriba y, al encender, luz cálida abajo
  E.cielo = new T.Mesh(new T.SphereGeometry(150, 24, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, uniforms: {a: {value: new T.Color()}, b: {value: new T.Color()}},
    vertexShader: 'varying vec4 p; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); p=gl_Position; }',
    fragmentShader: 'uniform vec3 a,b; varying vec4 p; void main(){ gl_FragColor=vec4(mix(b,a,smoothstep(-.9,.75,p.y/p.w)),1.); }'})); E.cielo.renderOrder = -10; E.cielo.frustumCulled = false; scene.add(E.cielo);
  // suelo invisible: solo recoge sombras
  E.sombra = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({opacity: .2, color: '#1b3350'})); E.sombra.rotation.x = -Math.PI / 2; E.sombra.position.set(4, -.006, -6); E.sombra.receiveShadow = true; scene.add(E.sombra);

  // materiales con onda (copias: los muebles conservan los suyos)
  E.origen = {value: new T.Vector2(-1.1, 1.3)}; E.uS = {R: {value: 99}, brillo: {value: 0}}; E.uM = {R: {value: 99}, brillo: {value: 0}};
  const copia = new Map(), clave = (m, tp) => m.name + tp;
  for (const m of villa.estructura.children) { const muro = !['suelo', 'base'].includes(m.userData.tipo), u = muro ? E.uM : E.uS, k = clave(m.material, muro);
    if (!copia.has(k)) copia.set(k, conOnda(Object.assign(m.material.clone(), {name: m.material.name}), u, muro)); m.material = copia.get(k); m.userData.real = m.material; m.frustumCulled = false;
    m.customDepthMaterial = conOnda(new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking}), u, muro, true); }
  // plano pintado en el suelo: el corte de los muros, aplastado
  E.plano = new T.Group(); const mp = E.mPlano = new T.MeshBasicMaterial({color: AZUL, transparent: true, opacity: .5, depthWrite: false, toneMapped: false});
  for (const m of villa.porTipo.corte) { const o = new T.Mesh(m.geometry, mp); o.applyMatrix4(m.matrix); const g = new T.Group(); g.scale.y = .0001; g.add(o); E.plano.add(g); } E.plano.position.y = .004; scene.add(E.plano);
  // techo para el plano interior
  E.techo = malla(new T.BoxGeometry(6.3, .12, 9.4), mat('#F4F1EC', .9), scene, 6.02, 2.67, -4.65);
  // «lo que tú ves»: la casa como fantasma azul
  E.fantasma = new T.MeshStandardMaterial({color: '#1C63AE', emissive: '#1F5F9E', emissiveIntensity: .12, roughness: .5, transparent: true, opacity: .62});
  E.fMuro = new T.MeshStandardMaterial({color: '#1C63AE', emissive: '#1F5F9E', emissiveIntensity: .1, roughness: .7, transparent: true, opacity: .42, depthWrite: true});
  for (const o of villa.lista) o.children.forEach(m => { m.userData.real = m.material; });
  E.sofa = villa.lista.find(o => o.name === 'm1'); E.cama = villa.lista.find(o => o.name === 'm0'); E.tele = villa.lista.filter(o => ['m23', 'm25'].includes(o.name));
  E.flota = villa.lista.filter(o => o.userData.caja.min.y > 1.1 && o.name !== 'm23' && o.name !== 'm25');   // baldas y cuadros altos: fuera con los muros cortados
  E.rampa = villa.lista.map(o => ({o, d: Math.hypot(o.userData.casa.x + 1.1, o.userData.casa.z - 1.3)}));

  // ---------- la gente ----------
  const P = (c, pt, alto = 1.74, piel, pelo = '#3A2A20', largo = 0) => { const p = cara(M.persona({color: c, pantalon: pt, alto, piel})), h = mat(pelo, .85), k = p.userData.cabeza, q = k.children[1]; q.material = h; q.rotation.x = -.64; q.scale.set(.985, 1.13, 1.0);
    p.traverse(o => { const g = o.geometry, a = g?.parameters; if (g?.type === 'CapsuleGeometry' && a.radius > .03) o.geometry = new T.CapsuleGeometry(a.radius, a.height, 12, 40); if (g?.type === 'SphereGeometry' && a.radius > .04) o.geometry = new T.SphereGeometry(a.radius, 48, 32, a.phiStart, a.phiLength, a.thetaStart, a.thetaLength); });
    if (largo) { const m = malla(new T.CapsuleGeometry(.088, .13, 6, 16), h, k, 0, -.075, -.055); m.scale.set(1.15, 1, .62); } else { const m = malla(new T.SphereGeometry(.1, 16, 12), h, k, 0, -.012, -.034); m.scale.set(1.12, .95, 1); } scene.add(p); return p; };
  E.A = P('#D99A2B', '#24344A', 1.76, '#E9C9AE', '#4A2F1E'); E.B = P('#F2F4F6', '#6E8296', 1.70, '#C99873', '#221814', 1); E.C = P('#4F7F78', '#2B2F38', 1.78, '#DDB392', '#1F1C1C'); E.D = P('#7C6BA8', '#E9E3D6', 1.70, '#8E5E41', '#D9D6D0', 1);
  E.F = P('#EFC9B0', AZUL, 1.76, '#EFC9B0', '#B9783C'); E.G = P('#6FA6D6', '#39424F', 1.74, '#E9C9AE', '#6E6A66'); E.X = P(ROJO, '#1D2A3B', 1.78, '#EBC7A8', '#2E211A'); E.H = P(AZUL, TINTA, 1.78, '#D9AE8C', '#5B3A22', 1);
  // mando y palomitas
  E.mando = new T.Group(); malla(new T.BoxGeometry(.045, .02, .16), mat('#16181C', .4), E.mando); malla(new T.SphereGeometry(.009, 10, 8), mat(ROJO, .4), E.mando, 0, .011, .055); E.A.userData.cuerpo.add(E.mando);
  E.bol = new T.Group(); malla(new T.CylinderGeometry(.125, .08, .11, 28), mat(ROJO, .5), E.bol); { const r = azar(8), m = mat('#FFF3D0', .9), g = new T.IcosahedronGeometry(.027, 1); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .1; malla(g, m, E.bol, Math.cos(a) * d, .06 + (1 - d * 7) * .035 + r() * .012, Math.sin(a) * d); } E.pal = [0, 1, 2].map(() => malla(g, m, scene)); } scene.add(E.bol);
  // libro
  E.libro = new T.Group(); for (const s of [-1, 1]) { const h = malla(new T.BoxGeometry(.17, .012, .24), mat(AZUL, .6), E.libro, s * .083, 0, 0); h.rotation.z = s * .22; const q = malla(new T.BoxGeometry(.155, .012, .225), mat('#fff', .9), E.libro, s * .083, .011, 0); q.rotation.z = s * .22; } E.B.userData.cuerpo.add(E.libro);
  // café
  E.taza = new T.Group(); malla(new T.CylinderGeometry(.042, .035, .09, 20), mat('#fff', .4), E.taza); E.C.userData.cuerpo.add(E.taza);
  // regadera
  E.reg = new T.Group(); { const m = mat(ROJO, .45); malla(new T.CylinderGeometry(.1, .11, .2, 24), m, E.reg); const c = malla(new T.CylinderGeometry(.014, .026, .3, 12), m, E.reg, 0, .05, .2); c.rotation.x = .95; const r = malla(new T.CylinderGeometry(.045, .018, .04, 16), m, E.reg, 0, .14, .325); r.rotation.x = .95; const a = malla(new T.TorusGeometry(.085, .011, 8, 24, Math.PI), m, E.reg, 0, .09, 0); a.rotation.y = Math.PI / 2; } scene.add(E.reg);
  E.gotas = new T.InstancedMesh(new T.SphereGeometry(.013, 8, 6), new T.MeshStandardMaterial({color: '#5FA8E6', roughness: .15}), 42); E.gotas.frustumCulled = false; scene.add(E.gotas);
  // gafas de sol
  { const g = new T.Group(), m = mat('#101216', .2); for (const s of [-1, 1]) { const o = malla(new T.SphereGeometry(.034, 16, 12), m, g, s * .042, .012, .104); o.scale.z = .35; } malla(new T.BoxGeometry(.03, .008, .008), m, g, 0, .016, .114); E.F.userData.cabeza.add(g); E.F.userData.cara.ojos.flat().forEach(o => { o.visible = false; }); }
  // periódico del que está en el baño
  E.diario = new T.Group(); { const tx = lienzo(256, 340, g => { g.fillStyle = '#F6F3EC'; g.fillRect(0, 0, 256, 340); g.fillStyle = TINTA; g.fillRect(18, 18, 220, 34); g.fillStyle = '#9AA3AD'; for (let i = 0; i < 15; i++) { g.fillRect(18, 70 + i * 17, 100, 7); g.fillRect(136, 70 + i * 17, 100, 7); } }); const m = new T.MeshStandardMaterial({map: tx, side: T.DoubleSide, roughness: .9}); for (const s of [-1, 1]) { const o = malla(new T.PlaneGeometry(.29, .4), m, E.diario, s * .138, 0, 0); o.rotation.y = s * .3; } } E.G.userData.cuerpo.add(E.diario);
  // plano en papel del comprador
  E.papel = malla(new T.PlaneGeometry(.36, .5), new T.MeshStandardMaterial({map: lienzo(700, 1000, dibujaPlano), side: T.DoubleSide, roughness: .9}), E.X.userData.cuerpo);
  // contrato y bolígrafo
  E.contrato = new T.Group(); { const g = new T.BoxGeometry(2, 2.8, .03, 1, 16, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 1.4; p.setZ(i, p.getZ(i) - .10 * y * y); } g.computeVertexNormals(); const b = mat('#EDF1F5', .9); malla(g, [b, b, b, b, new T.MeshStandardMaterial({map: lienzo(1000, 1400, dibujaContrato), roughness: .85}), b], E.contrato, 0, 1.4, 0); E.contrato.scale.setScalar(1.14); } scene.add(E.contrato);
  E.boli = new T.Group(); { const az = mat(AZUL, .3), me = mat('#D7DCE2', .25, .6); malla(new T.CylinderGeometry(.085, .085, 1.5, 28), az, E.boli, 0, 1.15, 0); malla(new T.CylinderGeometry(.085, .03, .3, 28), me, E.boli, 0, .25, 0); malla(new T.ConeGeometry(.03, .12, 20), mat('#30343A', .3), E.boli, 0, .05, 0).rotation.x = Math.PI; malla(new T.CylinderGeometry(.092, .092, .07, 28), me, E.boli, 0, 1.55, 0); malla(new T.CylinderGeometry(.045, .045, .2, 20), me, E.boli, 0, 1.98, 0); malla(new T.BoxGeometry(.05, .62, .03), me, E.boli, 0, 1.55, .115); } scene.add(E.boli);
  // interruptor enorme
  E.inter = new T.Group(); { const caja = (a, r, z, m, padre) => { const s = new T.Shape(), h = a / 2; s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.quadraticCurveTo(h, -h, h, -h + r); s.lineTo(h, h - r); s.quadraticCurveTo(h, h, h - r, h); s.lineTo(-h + r, h); s.quadraticCurveTo(-h, h, -h, h - r); s.lineTo(-h, -h + r); s.quadraticCurveTo(-h, -h, -h + r, -h); return malla(new T.ExtrudeGeometry(s, {depth: z, bevelSize: .025, bevelThickness: .025, bevelSegments: 4}), m, padre); };
    caja(2.0, .16, .10, mat('#FFFFFF', .45), E.inter); caja(1.36, .07, .02, mat('#B9C6D3', .6), E.inter).position.z = .115; E.tecla = new T.Group(); E.tecla.position.z = .16; E.inter.add(E.tecla); caja(1.22, .05, .10, mat('#FAFBFC', .35), E.tecla);
    E.led = malla(new T.CapsuleGeometry(.028, .16, 6, 12), new T.MeshBasicMaterial({color: ROJO, toneMapped: false}), E.tecla, 0, .40, .13); E.led.rotation.z = Math.PI / 2; E.led.castShadow = false; } scene.add(E.inter);
  // anillo de luz (golpes) y luz de lámpara
  E.anillo = new T.Mesh(new T.RingGeometry(.94, 1, 64), new T.MeshBasicMaterial({color: '#ffffff', transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false})); scene.add(E.anillo);
  E.lampara = new T.PointLight('#ffb765', 0, 6, 1.6); E.lampara.position.set(3.5, 1.45, -7.7); scene.add(E.lampara);
  E.fogonazo = M.dom('', 'inset:0;background:#fff;opacity:0');
  E.ay = M.dom('¡Pom!', `font:400 74px Gloock;color:${ROJO};opacity:0;white-space:nowrap;text-shadow:0 0 0 #fff`);
}

// ---------- poses fijas: las mismas en el vacío y en la casa ----------
function gente(t, M) {
  const {A, B, C, D, F, G} = E, resp = Math.sin(t * 2.1) * .008;
  for (const p of [A, B, C, D, F, G, E.X, E.H]) { p.visible = true; p.rotation.set(0, 0, 0); p.gesto(); }
  E.H.visible = false;
  // A: hundido en el sofá, pies en la mesa, mando y palomitas
  A.pose('sentada'); A.position.set(4.62, .45, -6.80); A.rotation.y = -.04; { const u = A.userData; u.cuerpo.rotation.x = -.30; u.cuerpo.position.y = .13 + resp * .4;
    u.pi.a.rotation.set(-Math.PI / 2 + .30 + .02, 0, .10); u.pi.b.rotation.x = .06; u.pd.a.rotation.set(-Math.PI / 2 + .30 - .10, 0, -.13); u.pd.b.rotation.x = .10; u.cabeza.rotation.x = .24;
    const c = Math.exp(-Math.pow((t - .35) / .12, 2)), z = [-.33, .43 + .05 * c, .40]; alcanza(A, 'bi', z, -.5); E.mando.position.set(z[0], z[1] + .03, z[2] + .05); E.mando.rotation.set(.2 - .25 * c, .12, 0);
    alcanza(A, 'bd', [.26, .22, .24], .5); A.updateMatrixWorld(true); E.bol.position.copy(u.cuerpo.localToWorld(V(.13, .17, .27))); E.bol.rotation.set(0, 0, 0); }
  E.pal.forEach((o, i) => { o.visible = false; });
  // B: tumbada leyendo
  B.pose('tumbada'); B.position.set(4.62, .60, -3.25); B.rotation.y = Math.PI; { const u = B.userData; u.cuerpo.rotation.x = -Math.PI / 2 + .16; u.pi.a.rotation.x = -.95; u.pi.b.rotation.x = 1.55; u.pd.a.rotation.x = -.16; u.cabeza.rotation.x = .30; alcanza(B, 'bi', [-.14, .62, .40], -.8); alcanza(B, 'bd', [.14, .62, .40], .8); E.libro.position.set(0, .66, .42); E.libro.rotation.set(-1.9 + Math.PI, 0, 0); }
  // C: apoyado en la pared, café, pierna cruzada
  C.pose('pie'); C.position.set(2.70, 0, -4.98); C.rotation.y = -Math.PI / 2; { const u = C.userData; u.cuerpo.rotation.x = -.13; u.pi.a.rotation.set(-.10, 0, .02); u.pi.b.rotation.x = .02; u.pd.a.rotation.set(-.22, 0, -.24); u.pd.b.rotation.x = .28; alcanza(C, 'bd', [.10, .40 + resp, .30], .4); E.taza.position.set(.10, .45 + resp, .35); alcanza(C, 'bi', [-.16, .10, .10], -1.1); u.cabeza.rotation.y = -.15; }
  // D: regando el olivo
  D.pose('pie'); D.position.set(.62, 0, -1.62); { const u = D.userData, w = Math.sin(t * 2.6) * .03; u.cuerpo.rotation.x = .10; u.pi.a.rotation.x = u.pd.a.rotation.x = -.10; alcanza(D, 'bd', [.10, .36 + w, .38], .3); alcanza(D, 'bi', [-.20, .06, .05], 0); u.cabeza.rotation.x = .30; D.updateMatrixWorld(true); E.reg.position.copy(u.cuerpo.localToWorld(V(.09, .21 + w, .42))); E.reg.rotation.set(.45 + w, 0, 0); E.reg.updateMatrixWorld(true);
    const s = E.reg.localToWorld(V(0, .155, .34)), q = new T.Object3D(); for (let i = 0; i < 42; i++) { const k = ((t * 1.5 + i / 42 * 3) % 1 + 1) % 1, a = i * 2.4, r = .012 + .05 * k; q.position.set(s.x + Math.cos(a) * r, s.y - .72 * k * k - .02 * k, s.z + .16 * k + Math.sin(a) * r); q.scale.setScalar(k > .97 ? .001 : 1); q.updateMatrix(); E.gotas.setMatrixAt(i, q.matrix); } E.gotas.instanceMatrix.needsUpdate = true; }
  // F: tomando el sol
  F.pose('tumbada'); F.position.set(.95, .385, -7.12); { const u = F.userData; u.cuerpo.rotation.x = -Math.PI / 2 + .30; u.pi.a.rotation.set(-.28, 0, 0); u.pd.a.rotation.set(-1.0, 0, 0); u.pd.b.rotation.x = 1.45; alcanza(F, 'bi', [-.10, .84, -.10], 2.4); alcanza(F, 'bd', [.10, .84, -.10], -2.4); u.cabeza.rotation.x = .1; }
  // G: en el baño, con el periódico
  G.pose('sentada'); G.position.set(4.88, .43, -.66); G.rotation.y = Math.PI; { const u = G.userData; u.cuerpo.rotation.x = .10; for (const p of [u.pi, u.pd]) p.a.rotation.x = -Math.PI / 2 - .10; alcanza(G, 'bi', [-.25, .42, .36], -.6); alcanza(G, 'bd', [.25, .42, .36], .6); E.diario.position.set(0, .47, .40); E.diario.rotation.set(-.2, 0, 0); u.cabeza.rotation.x = .15; }
  // X: el comprador, de pie con su plano
  E.papel.visible = false;
}
function comprador(x, z, ry, pose = 'pie', fase = 0) { const X = E.X; X.visible = true; X.position.set(x, 0, z); X.rotation.set(0, ry, 0); X.pose(pose, fase); return X.userData; }
function conPapel() { const X = E.X; alcanza(X, 'bi', [-.17, .30, .34], -.5); alcanza(X, 'bd', [.17, .30, .34], .5); E.papel.visible = true; E.papel.position.set(0, .36, .37); E.papel.rotation.set(-.75, Math.PI, 0); }

// ---------- casa ----------
function vacio(M) { const v = M.villa; v.raiz.visible = false; v.colocar(); v.lista.forEach(o => { o.visible = false; o.children.forEach(m => { m.material = m.userData.real; m.castShadow = true; }); }); v.estructura.visible = false; v.estructura.children.forEach(m => { m.material = m.userData.real; m.castShadow = !/^Vidrio/.test(m.name); m.visible = true; }); E.uS.R.value = E.uM.R.value = 99; E.uS.brillo.value = E.uM.brillo.value = 0; E.techo.visible = false; }
const quita = (M, ...n) => M.villa.lista.forEach(o => { if (n.includes(o.name)) o.visible = false; });
function casa(M, modo) { const v = M.villa; vacio(M); v.raiz.visible = v.estructura.visible = true; v.corte(modo); v.lista.forEach(o => { o.visible = true; }); if (modo === 'maqueta') E.flota.forEach(o => { o.visible = false; }); }
// parpadeo de neón: enciende, falla y se queda
const parpadeo = (t, t0) => { const k = t - t0; return k < 0 ? 0 : k < .05 ? .8 : k < .10 ? .15 : k < .15 ? .9 : k < .19 ? .4 : 1; };
function fantasma(M, o, k) { if (k <= 0) return; M.villa.raiz.visible = true; o.visible = true; o.children.forEach(m => { m.material = E.fantasma; m.castShadow = false; }); E.fantasma.opacity = .78 * k; }
function fantasmaMuros(M, k, modo = 'entera') { if (k <= 0) return; const v = M.villa; v.raiz.visible = v.estructura.visible = true; v.corte(modo); v.estructura.children.forEach(m => { if (['suelo', 'base'].includes(m.userData.tipo) || /^Vidrio|^Lacado|^Cromo|^Antracita|^Terrazo|^Escalera/.test(m.name)) m.visible = false; else { m.material = E.fMuro; m.castShadow = false; } }); E.fMuro.opacity = .56 * k; }

// cámara que recorre una curva con su propia aceleración
function vuelo(M, k, pos, mira, fov) { const c = a => new T.CatmullRomCurve3(a.map(p => V(...p)), false, 'centripetal').getPoint(k); M.cam.position.copy(c(pos)); M.cam.up.set(0, 1, 0); M.cam.lookAt(c(mira)); M.cam.fov = lerp(fov[0], fov[1], k); M.cam.updateProjectionMatrix(); }
const ALTO1 = {p: [2.7, 9.3, 4.6], m: [2.8, 0, -4.15], f: 50};   // las siete personas llenando el cuadro
const ALTO = {p: [1.7, 11.2, 7.2], m: [4.1, 0, -5.2], f: 41};      // la vista general
const CERCA = {p: [3.80, 1.30, -4.72], m: [4.64, .90, -6.75], f: 48}; // el primer fotograma

export function render(t, M) {
  const {cam, sol, hemi} = M, ini = M.ini, fin = M.fin, pal = M.palabra;
  const golpeMuro = pal(6, 4) + .05, clic = lerp(pal(7, 4), fin(7), .5);
  const c2 = ini(2) - .05, c2b = pal(2, 4) - .05, c2c = pal(2, 6) - .05, c3 = ini(3) - .05, c4 = ini(4) - .12, c5 = ini(5) - .06, c6 = ini(6) - .04, c7 = ini(7) - .06, c8 = ini(8) - .10, c8b = pal(8, 4) - .04, c9 = ini(9) - .06, c10 = ini(10) - .05;
  // estado base
  vacio(M); gente(t, M); E.X.visible = false;
  for (const k of ['contrato', 'boli', 'inter', 'anillo']) E[k].visible = false; E.plano.visible = false; E.mPlano.opacity = .5; E.sombra.visible = true; E.ay.style.opacity = 0; E.fogonazo.style.opacity = 0; E.lampara.intensity = 0;
  let noche = 0, calido = 0; E.luz = [4.6, .6, .34]; M.ponerSol(V(-.45, .85, .42)); M.r.toneMappingExposure = 1.5; cam.near = .03;

  if (t < c2) {                                   // 1 · la gente en el aire
    const k = tramo(t, .30, c2 - .42), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    vuelo(M, e * .97 + .03 * tramo(t, 0, c2), [CERCA.p, [3.1, 1.9, -2.6], [1.9, 4.6, 2.2], ALTO1.p], [CERCA.m, [4.3, .8, -6.0], [3.4, .4, -5.0], ALTO1.m], [CERCA.f, ALTO1.f]);
    // palomita al aire
    for (const [i, o] of E.pal.entries()) { const q = (t + .22 - i * .27) / .55; if (q < 0 || q > 1) continue; o.visible = true; const a = E.bol.position, u = E.A.userData.cabeza.localToWorld(V(0, -.05, .12)); o.position.set(lerp(a.x, u.x, q), lerp(a.y + .08, u.y, q) + .42 * 4 * q * (1 - q) * .8, lerp(a.z, u.z, q)); }
    E.A.gesto({susto: .75 * (1 - tramo(t, .85, .95)), risa: tramo(t, .85, .95), mira: [0, .5 * (1 - tramo(t, .8, .95))]});
  } else if (t < c3) {                            // 2 · lo que tú ves
    const s = t < c2b ? 0 : t < c2c ? 1 : 2, a = [c2, c2b, c2c][s], b = [c2b, c2c, c3][s], k = sale(tramo(t, a, b));
    if (s === 0) { E.C.visible = false; vuelo(M, k, [[2.3, 1.75, -4.7], [2.6, 1.6, -4.85]], [[4.75, .92, -6.6], [4.75, .88, -6.6]], [49, 46]); fantasma(M, E.sofa, parpadeo(t, pal(2, 3))); }
    if (s === 1) { vuelo(M, k, [[6.7, 2.25, -5.7], [6.5, 2.1, -5.45]], [[4.65, .92, -3.1], [4.65, .9, -3.1]], [50, 47]); fantasma(M, E.cama, parpadeo(t, pal(2, 5))); }
    if (s === 2) { vuelo(M, k, [[.45, 1.6, -1.9], [.35, 1.6, -1.75]], [[2.75, 1.22, -5.0], [2.75, 1.22, -5.0]], [50, 52]); fantasmaMuros(M, parpadeo(t, pal(2, 7))); }
  } else if (t < c4) {                            // 3 · lo que ve él
    const k = tramo(t, c3, c4), g = pal(3, 3); vuelo(M, sale(k), [[-1.5, 1.95, -3.1], [-3.6, 3.0, -2.6]], [[3.4, 1.0, -5.2], [3.4, .55, -5.2]], [44, 50]);
    const u = comprador(.35, -3.55, Math.PI / 2); conPapel(); const w = Math.sin((t - c3) * 5) * tramo(t, c3 + .2, c3 + .5); u.cabeza.rotation.set(.35 * (1 - tramo(t, c3 + .15, c3 + .35)), .75 * w, 0);
    E.plano.visible = true; E.mPlano.opacity = .5 * suave(tramo(t, g - .1, g + .35));
  } else if (t < c5) {                            // 4 · y le pides que firme
    const k = tramo(t, c4, c5), g1 = pal(4, 2), g2 = pal(4, 4) + .12; E.plano.visible = true;
    vuelo(M, sale(k), [[-3.3, 1.9, -4.4], [-2.7, 1.6, -4.3]], [[2.3, 1.75, -3.2], [2.3, 1.62, -3.2]], [47, 46]);
    const u = comprador(.1, -4.18, Math.PI / 2), b1 = tramo(t, g1, g1 + .3), s2 = t > g2 ? Math.exp(-(t - g2) * 5) : 0; conPapel(); if (t > g1 - .03) E.papel.visible = false;
    if (t > g1 - .03) { const h = sale(tramo(t, g1 - .03, g1 + .12)) * (1 - .8 * suave(tramo(t, g1 + .35, g1 + .7))); alcanza(E.X, 'bi', [-.42, .30 + .55 * h, .15], -.8); alcanza(E.X, 'bd', [.42, .30 + .55 * h, .15], .8); E.X.position.x -= .22 * sale(b1); E.X.position.y = .16 * Math.sin(Math.PI * b1); }
    u.cabeza.rotation.x = -.38 * sale(b1); { const g = suave(tramo(t, g2 + .22, g2 + .45)); u.cabeza.rotation.x *= 1 - g; u.cabeza.rotation.y = -1.45 * g; u.cuerpo.rotation.y = -.75 * g; E.X.gesto({susto: 1 - .6 * g}); }
    const cae = tramo(t, g1 - .38, g1); E.contrato.visible = cae > 0; const d = t - g1, os = d > 0 ? Math.exp(-d * 6) * Math.sin(d * 24) : 0; E.contrato.position.set(2.9, lerp(5.5, 0, cae * cae) + Math.abs(os) * .12, -2.75); E.contrato.rotation.set(-.04 + os * .10, -Math.PI / 2 - .12, (1 - cae) * .35 + os * .04, 'YXZ');
    const cb = tramo(t, g2 - .28, g2), db = t - g2, ob = db > 0 ? Math.exp(-db * 6) * Math.sin(db * 28) : 0; E.boli.visible = cb > 0; E.boli.position.set(2.45, lerp(4.8, .62, cb * cb) + Math.abs(ob) * .10, -2.95); E.boli.rotation.set(.42 + ob * .12, 0, .25 + ob * .08);
    M.sacudir(t, g1, .16, .45); M.sacudir(t, g2, .11, .4);
  } else if (t < c6) {                            // 5 · palpa el aire
    E.C.visible = false;
    const k = tramo(t, c5, c6), q = t - c5, paso = lerp(0, .75, k); E.plano.visible = true; E.contrato.visible = false;
    vuelo(M, k, [[3.5, 1.85, -4.75], [3.7, 1.75, -4.6]], [[.6, 1.14, -3.85], [1.2, 1.16, -3.9]], [46, 46]);
    const u = comprador(.35 + paso, -3.9, Math.PI / 2 + .08 * Math.sin(q * 5), 'anda', paso * .9); const a = q * 9;
    alcanza(E.X, 'bi', [-.20 + .10 * Math.sin(a), .38 + .13 * Math.cos(a * .8), .49], -.6); alcanza(E.X, 'bd', [.20 + .10 * Math.cos(a * .9), .40 - .13 * Math.sin(a * .7), .49], .6); u.cabeza.rotation.set(-.05, .35 * Math.sin(q * 6.5), .08 * Math.sin(q * 4)); E.X.gesto({susto: .35, mira: [Math.sin(q * 6.5), .3]});
  } else if (t < c7) {                            // 6 · y se la da
    const g = golpeMuro, d = t - g; E.plano.visible = true; vuelo(M, sale(tramo(t, c6, c7)), [[2.3, 1.95, -.25], [2.4, 1.75, -.3]], [[2.2, 1.14, -3.7], [2.14, 1.05, -3.7]], [61, 60]);
    const xM = 2.80, x0 = xM - .75;
    if (d < 0) { const k = tramo(t, c6, g), x = lerp(x0, xM, k), u = comprador(x, -3.55, Math.PI / 2, 'anda', (x - x0) * 1.3 + .3); u.bi.a.rotation.x *= .6; u.cabeza.rotation.y = .55; E.X.gesto({risa: .3, mira: [.6, 0]}); }
    else { const r = sale(tramo(d, .07, .42)), s = suave(tramo(d, .20, .48)), u = comprador(xM - .02 - .62 * r, -3.55, Math.PI / 2 - .25 * s, 'pie');
      u.cuerpo.rotation.x = (d < .07 ? .06 : -.42 * Math.sin(Math.PI * tramo(d, .07, .5))) - .05 * s; const f = sale(tramo(d, .05, .2)); alcanza(E.X, 'bi', mezcla([-.3, .1, .1], [-.05, .74, .22], f), -1); alcanza(E.X, 'bd', mezcla([.3, .1, .1], [.06, .72, .23], f), 1);
      if (s > 0) { const c = u.cuerpo; c.position.y = lerp(.90, .15, s * s); for (const [p, z] of [[u.pi, .12], [u.pd, -.12]]) { p.a.rotation.set(-1.45 * s, 0, z * s * -1.6); p.b.rotation.x = .35 * s + .8 * Math.sin(Math.PI * s); } E.X.position.x -= .25 * s; }
      u.cabeza.rotation.x = -.35 * Math.exp(-d * 4); E.X.gesto({susto: 1});
      fantasmaMuros(M, d < .5 ? .95 * Math.pow(1 - d / .5, .8) : 0);
      const ka = tramo(d, 0, .5); E.anillo.visible = ka < 1; E.anillo.position.set(2.97, 1.55, -3.55); E.anillo.rotation.set(0, Math.PI / 2, 0); E.anillo.scale.setScalar(.15 + 1.3 * sale(ka)); E.anillo.material.opacity = 1 - ka;
      const kp = tramo(d, 0, .1); cam.updateMatrixWorld(); /* anclar usa la matriz del fotograma anterior */ M.anclar(E.ay, V(1.84, 1.98, -3.55)); E.ay.style.transform += ` rotate(-8deg) scale(${lerp(.4, 1, rebote(kp))})`; E.ay.style.opacity = clamp(kp * 2) * (1 - tramo(d, .6, .8)); }
    { const u = E.C.userData; u.cabeza.rotation.y = lerp(-.15, 1.0, suave(tramo(d, -.35, .1))); E.C.gesto({susto: d > 0 ? .8 : 0}); }
    M.sacudir(t, g, .10, .4);
  } else if (t < c8) {                            // 7 · el interruptor
    const g = clic; noche = suave(tramo(t, c7, c7 + .5)) * (1 - tramo(t, g + .04, g + .14)); E.inter.visible = true; E.plano.visible = true;
    interruptor(t, g); vuelo(M, suave(tramo(t, c7, c8)), [[-5.3, 1.9, 4.1], [-4.7, 1.8, 3.9]], [[-1.35, 1.12, 1.45], [-1.35, 1.2, 1.5]], [46, 43]);
    const u = E.H.userData, H = E.H; H.visible = true; const k = tramo(t, c7, g - .16), x = suave(k), n = V(Math.sin(RY), 0, Math.cos(RY)), l = V(n.z, 0, -n.x), base = V(E.origen.value.x, 0, E.origen.value.y), emp = sale(tramo(t, g - .1, g + .05));
    const p = base.clone().addScaledVector(n, lerp(1.9, .74, x) - .10 * emp).addScaledVector(l, lerp(1.5, .02, x)); H.pose(k < 1 ? 'anda' : 'pie', x * 1.9); H.position.copy(p); H.rotation.y = RY + Math.PI + .6 * (1 - x);
    u.cuerpo.rotation.x = .10 + .20 * emp; if (k >= 1) { u.pd.a.rotation.x = .45 * emp; u.pi.a.rotation.x = -.55 * emp; u.pi.b.rotation.x = .5 * emp; }
    const r = suave(tramo(k, .55, 1)); for (const [s, q] of [['bi', -1], ['bd', 1]]) alcanza(H, s, mezcla([q * .25, .05, .15], [q * .13, .58, .40 + .12 * emp], r), q * .7);
    const bx = base.clone().addScaledVector(n, .62).addScaledVector(l, -1.12), v = comprador(bx.x, bx.z, RY + 1.0); sentado(v); v.cabeza.rotation.y = .1; E.X.gesto({susto: .6 + .4 * emp});
    M.sacudir(t, g, .08, .4);
  } else if (t < c9) {                            // 8 · suelo, paredes, sofá
    const s1 = pal(8, 1), s2 = pal(8, 3), s3 = pal(8, 5); casa(M, t < c8b ? 'maqueta' : 'entera'); calido = .55 * suave(tramo(t, c8, s3)) + .1;
    E.uS.R.value = t < s1 - .06 ? 0 : lerp(1, 19, Math.pow(tramo(t, s1 - .06, s1 + .75), 1.15)); E.uS.brillo.value = 1 - tramo(t, s1 + .5, s1 + .8);
    E.uM.R.value = t < s2 - .08 ? 0 : lerp(1, 21, Math.pow(tramo(t, s2 - .08, s2 + .72), 1.1)); E.uM.brillo.value = .8 * (1 - tramo(t, s2 + .3, s2 + .7));
    E.plano.visible = t < s2; E.sombra.visible = t < s1 + .7;
    for (const {o, d} of E.rampa) { let g = s2 + .10 + d * .035; if (o === E.sofa) g = s3; else if (['m5', 'm22', 'm18', 'm41', 'm23', 'm25', 'm24'].includes(o.name)) g = s3 + .05 + .04 * (d % 3); if (o.name === 'm5') g = s3 - .12; aparece(o, t - g, o === E.sofa || o === E.cama || ['m14', 'm15', 'm46', 'm4', 'm2', 'm3', 'm5', 'm6'].includes(o.name)); if (/Pantalla_TV|Cuadro|Espejo|Lacado_Negro/.test(o.userData.mats.join()) && t < s2 + .5) o.visible = false; }
    if (t < c8b) { const k = tramo(t, c8, c8b); vuelo(M, suave(k), [[.4, 12.6, 8.6], ALTO.p], [[3.7, 0, -4.9], ALTO.m], [44, ALTO.f]); E.inter.visible = true; interruptor(t, clic); M.sacudir(t, s1, .14, .4); M.sacudir(t, s2, .14, .4); }
    else { vuelo(M, sale(tramo(t, c8b, c9)), [[3.45, 1.5, -5.0], [3.55, 1.42, -5.05]], [[4.85, .92, -6.75], [4.85, .90, -6.75]], [60, 57]); luzInterior(M); const d = t - s3, b = d > 0 ? Math.exp(-d * 7) * Math.sin(d * 22) * .07 : 0; E.A.position.y += Math.max(0, b); E.bol.position.y += Math.max(0, b) * 1.6; E.A.gesto({susto: d > 0 && d < .5 ? .9 : 0, risa: d > .5 ? 1 : 0}); E.techo.visible = true; quita(M, 'm18'); M.sacudir(t, s3, .06, .35); }
  } else if (t < c10) {                           // 9 · la misma casa
    casa(M, 'maqueta'); calido = 1; E.sombra.visible = false; atardecer(M); const k = tramo(t, c9, c10);
    vuelo(M, suave(k) * .8 + .2 * k, [[.2, 7.4, 3.2], [-1.0, 5.4, 1.9]], [[2.8, .1, -4.5], [2.75, .2, -4.7]], [50, 50]);
  } else {                                        // 10 · ahora la ve él también
    casa(M, 'entera'); quita(M, 'm18'); calido = 1; E.techo.visible = true; E.sombra.visible = false; luzInterior(M); const g = pal(10, 5) + .05, d = t - g;
    const k = suave(tramo(t, c10, ini(11) - .1)); vuelo(M, k, [[3.5, 1.62, -5.0], [3.85, 1.38, -4.98]], [[5.12, 1.12, -6.9], [4.99, .98, -6.9]], [63, 57]);
    const s = tramo(d, -.42, 0), e = s * s, u = comprador(5.38, lerp(-6.36, -6.78, suave(s)), -.12, 'pie'), X = E.X, w = tramo(t, c10, g - .4);
    u.cabeza.rotation.set(-.15 * Math.sin(w * 6), .9 * Math.sin(w * 7) * (1 - s), 0); X.gesto({susto: .55 * (1 - s), risa: .5 + .5 * s, mira: [Math.sin(w * 7), 0]}); alcanza(X, 'bi', [-.34, .12 + .25 * w, .18], -.6); alcanza(X, 'bd', [.34, .12 + .25 * w, .18], .6);
    if (s > 0) { const b = d > 0 ? Math.exp(-d * 6) * Math.sin(d * 20) * .05 : 0; X.position.y = .45 * e + b; u.cuerpo.position.y = lerp(.90, .13, e); u.cuerpo.rotation.x = lerp(.3 * Math.sin(Math.PI * s), -.24, e); for (const [p, z] of [[u.pi, .06], [u.pd, -.06]]) { p.a.rotation.set(lerp(0, -Math.PI / 2 + .30, e), 0, z * e); p.b.rotation.x = lerp(0, Math.PI / 2 - .30, e); }
      const f = suave(tramo(d, .02, .3)); alcanza(X, 'bi', mezcla([-.4, .45, .3], [-.52, .52, -.08], f), -1.2); alcanza(X, 'bd', mezcla([.4, .45, .3], [.54, .36, -.06], f), 1.2); u.cabeza.rotation.set(.12, .5 * suave(tramo(d, .45, .7)) * -1, 0); E.A.userData.cabeza.rotation.y = .55 * suave(tramo(d, .1, .4)); const bb = d > 0 ? Math.exp(-d * 6) * Math.sin(d * 20) * .04 : 0; E.A.position.y += Math.max(0, bb); E.bol.position.y += Math.max(0, bb); E.A.gesto({risa: 1, mira: [.6 * tramo(d, .1, .4), 0]}); }
  }

  document.getElementById('tag').style.opacity = M.villa.raiz.visible ? 1 : 0;   // rótulo siempre que se vea la casa, también en azul
  // ambiente
  const col = (o, a, b, c) => { o.set(a); const x = new T.Color(b); o.lerp(x, calido); o.lerp(new T.Color(c), noche); o.convertLinearToSRGB(); };
  col(E.cielo.material.uniforms.a.value, '#D3E1EE', '#C9DBEC', '#5F7C9C'); col(E.cielo.material.uniforms.b.value, '#D3E1EE', '#F8DFC6', '#86A0BB');
  E.cielo.position.copy(cam.position); sol.color.set('#fff3e2').lerp(new T.Color('#ffc98a'), calido); sol.intensity = E.luz[0] * (1 - .8 * noche); hemi.intensity = E.luz[1] * (1 - .45 * noche); M.scene.environmentIntensity = E.luz[2] * (1 - .6 * noche);
  { const d = t - clic; if (d > 0 && d < .3) E.fogonazo.style.opacity = .75 * Math.pow(1 - d / .3, 2); }
}
const RY = -.42;   // hacia dónde mira el interruptor
function interruptor(t, g) { E.inter.position.set(E.origen.value.x, 1.32, E.origen.value.y); E.inter.rotation.set(0, RY, 0); const k = rebote(tramo(t, g - .05, g + .09)); E.tecla.rotation.x = lerp(.13, -.13, k); E.led.material.color.set(t < g ? ROJO : '#3FA7FF'); }
function sentado(u) { u.cuerpo.position.y = .15; u.cuerpo.rotation.x = -.18; for (const [p, z] of [[u.pi, -.16], [u.pd, .16]]) { p.a.rotation.set(-1.95, 0, z); p.b.rotation.x = 1.1; } alcanza(E.X, 'bi', [-.28, .02, -.16], 0); alcanza(E.X, 'bd', [.28, .02, -.16], 0); }
function aparece(o, d, sinCaida) { if (d <= 0) { o.visible = false; return; } const c = o.userData.casa, y0 = o.userData.caja.min.y; let s, h = 0;
  if (sinCaida) { const k = tramo(d, 0, .22); s = sale(k); const v = d < .6 ? Math.exp(-d * 9) * Math.sin(d * 26) * .10 : 0; const l = lerp(.86, 1, s) * (1 + v * .4); o.scale.set(l, Math.max(.01, s * Math.min(1, 1 - v * .6)), l); }
  else { const k = tramo(d, 0, .26); h = 1.6 * (1 - k * k); const v = d > .26 ? Math.exp(-(d - .26) * 10) * Math.sin((d - .26) * 28) * .16 : 0; s = sale(tramo(d, 0, .14)); o.scale.set(s * (1 + v * .5), s * (1 - v), s * (1 + v * .5)); }
  o.position.set(c.x, y0 + (c.y - y0) * o.scale.y + h, c.z); }
function luzInterior(M) { M.ponerSol(V(-.86, .50, .16)); E.luz = [8, .5, .3]; M.r.toneMappingExposure = 1.6; E.lampara.intensity = 5; }
function atardecer(M) { M.ponerSol(V(-.80, .50, .34)); M.r.toneMappingExposure = 1.45; }
