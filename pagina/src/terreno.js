// Relieve: funcion de altura unica para malla, arboles, luces y bruma
import { TACTIL } from './equipo.js'; import * as THREE from 'three';
import { AIRE, FE, BAJO } from './aire.js'; import copasURL from '../build/copas.jpg'; import pastoURL from '../build/pasto.jpg';
const U = (...a) => ({ value: new THREE.Vector3(...a) });
export const TERR = { uP1: U(.052, .092, .024), uP2: U(.18, .205, .055), uP3: U(.33, .275, .105), uB1: U(.012, .028, .009), uB2: U(.034, .066, .018), uNieve: { value: 0 }, uPico: { value: 0 }, uVerde: { value: 1 }, tCopas: { value: null }, tPasto: { value: null }, uSol: { value: 1 } };
for (const [k, u] of [['tCopas', copasURL], ['tPasto', pastoURL]]) { const c = new THREE.TextureLoader().load(u); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.colorSpace = THREE.NoColorSpace; c.anisotropy = TACTIL ? 8 : 16; TERR[k].value = c; }
// sol rasante del horizonte: modela cerros y roca
export const LUZ_RAS = 'const vec3 LRAS=vec3(.662,.225,-.715);';
const P = new Uint8Array(512); { let s = 1337; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const G = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]];
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10); const X = i & 255, Y = j & 255; const g = (p, q, c, d) => { const k = G[P[P[X + p] + Y + q] & 7]; return k[0] * c + k[1] * d; }; const l = (p, q, t) => p + (q - p) * t; return 1.5 * l(l(g(0, 0, a, b), g(1, 0, a - 1, b), u), l(g(0, 1, a, b - 1), g(1, 1, a - 1, b - 1), u), v); }
export function fbm(x, y, o = 4) { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * ruido(x, y); const t = x * 1.6 + y * 1.2 + 5.3; y = y * 1.6 - x * 1.2 + 1.7; x = t; a *= .5; } return s; }
export const S = (a, b, x) => { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const cresta = (x, y, o = 4) => { let s = 0, a = .55, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(ruido(x, y)) * 1.25; n = n < 0 ? 0 : n * n; s += a * n * w; w = Math.min(1, n * 1.5); const t = x * 1.6 + y * 1.1 + 3.1; y = y * 1.6 - x * 1.1 + 8.2; x = t; a *= .45; } return s; };
const BR = [0, 14, 16, 20, 30, 50, 75, 115, 170, 230, 350, 700, 1200, 2000, 3000], BH = [-31, -31, -31, -31, -31, -31, -30, -29.4, -30.4, -40, -47, -48, -46, -38, -30];
const interp = (X, Y, x) => { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++)if (x < X[i]) { const t = (x - X[i - 1]) / (X[i] - X[i - 1]); return Y[i - 1] + (Y[i] - Y[i - 1]) * t; } return Y[Y.length - 1]; };
const E = (x, y, cx, cy, sx, sy, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot), X = (x - cx) * c + (y - cy) * s, Y = -(x - cx) * s + (y - cy) * c; return Math.exp(-(X * X) / (sx * sx) - (Y * Y) / (sy * sy)); };
// eje del valle (x segun la distancia D al frente)
const VD = [200, 250, 300, 346, 387, 481, 550, 600, 900], VX = [95, 62, 34, 28, 26, 42, 78, 170, 210];
// el relieve se calcula a tamano natural y se achica: mismos rasgos, la mitad de grandes, mucho mas abajo
export const altura = (x, z) => -BAJO + FE * (relieve(x / FE, z / FE) + 30);
export const claro = (x, z) => claroN(x / FE, z / FE);
export const valle = d => [interp(VD, VX, d) * FE, (5.1 - d) * FE];
function relieve(x, z) {
  const r = Math.hypot(x, z), D = 5.1 - z;
  let h = interp(BR, BH, r);
  const front = z < 0 ? S(.98, .74, Math.abs(Math.atan2(x, -z))) : 0;
  h += fbm(x / 58, z / 58, 4) * 7 * S(22, 80, r) * (1 - S(180, 260, r));
  // bosque cercano: lomas izquierda y derecha como en la foto
  h += E(x, D, 104, 118, 58, 46, -.35) * 12 * front;
  h += E(x, D, -88, 150, 80, 30, .1) * 5.5 * front;
  h += E(x, D, -28, 205, 62, 30, -.2) * 11.5 * front;
  h += E(x, D, 22, 165, 24, 34, .3) * 6.5 * front;
  h -= E(x, D, 34, 260, 60, 50) * 6 * front;
  // cerros alrededor (todo el giro de 360)
  const w = fbm(x / 420 + 9, z / 420, 3);
  const c = cresta(x / 330 + w * .5, z / 330 + 4, 5);
  h += S(210, 430, r) * (c * 46 - 12) * (1 - .82 * front * (1 - S(520, 760, D)));
  if (front > 0) {
    const f = cresta(x / 120 + 2, z / 150, 4);
    h += front * E(x, D, -205, 450, 190, 104, .05) * (25 + 20 * f);
    h += front * E(x, D, -70, 560, 100, 80, .2) * (11 + 11 * f);
    h += front * E(x, D, 190, 400, 150, 66, -.12) * (17 + 17 * cresta(x / 100 + 6, z / 130, 4));
    h += front * E(x, D, 300, 830, 260, 110, -.1) * (12 + 16 * f);
    h += front * E(x, D, -260, 900, 330, 130, 0) * (10 + 22 * f);
    let vx = interp(VD, VX, D); const dv = Math.abs(x - vx); // cauce
    h += (-48.5 - h) * .9 * front * Math.exp(-(dv * dv) / (900 + D * 2.4)) * S(225, 300, D) * (1 - S(760, 1000, D));
  }
  h += S(900, 1700, r) * (cresta(x / 1000 + 3, z / 1000 + 1, 5) * 78 - 30);
  h += S(2100, 2900, r) * (fbm(x / 700, z / 700 + 4, 4) * 30 + 14);
  return h;
}
function claroN(x, z) { // 1 = pradera, 0 = bosque
  const r = Math.hypot(x, z), D = 5.1 - z; let m = S(.17, .30, fbm(x / 46 + 20, z / 46, 3)) * S(60, 100, r);
  const n = fbm(x / 14, z / 14, 3) * .5;
  for (const [cx, cy, sx, sy, ro] of [[-74, 146, 15, 11, .1], [-24, 196, 12, 10, 0], [-35, 160, 8, 5, .3], [-102, 158, 9, 7, 0], [-10, 178, 8, 7, 0]]) m = Math.max(m, S(.30, .48, E(x, D, cx, cy, sx, sy, ro) + n * .6));
  return m * (1 - S(.35, .6, E(x, D, 98, 118, 70, 50, -.35)));
}
// parte una rejilla en bloques para no dibujar lo que queda fuera de la vista
export function trocear(g, m, nf, nc, S1, S2, margen) {
  const T = g.index.array, V = g.attributes.position.array, G = new THREE.Group(), v = new THREE.Vector3(); for (let a = 0; a < S1; a++) for (let b = 0; b < S2; b++) { const j0 = Math.floor(a * nc / S1), j1 = Math.floor((a + 1) * nc / S1), i0 = Math.floor(b * (nf - 1) / S2), i1 = Math.floor((b + 1) * (nf - 1) / S2), I = new Uint32Array((j1 - j0) * (i1 - i0) * 6); let q = 0; for (let i = i0; i < i1; i++) { const o = (i * nc + j0) * 6; I.set(T.subarray(o, o + (j1 - j0) * 6), q); q += (j1 - j0) * 6; }
    const B = new THREE.Box3(); for (let k = 0; k < I.length; k += 5) B.expandByPoint(v.fromArray(V, I[k] * 3)); const s = new THREE.BufferGeometry(); for (const k in g.attributes) s.setAttribute(k, g.attributes[k]); s.setIndex(new THREE.BufferAttribute(I, 1)); s.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); s.boundingSphere.radius += b > S2 - 3 ? margen : 3; G.add(new THREE.Mesh(s, m)); } return G;
}
export function crearTerreno() {
  const nr = 300, na = 1000, V = new Float32Array(nr * na * 3), C = new Float32Array(nr * na), I = [];
  const R = i => { const t = i / (nr - 1); return 12 * Math.pow(3600 / 12, Math.pow(t, .86)); };
  for (let i = 0; i < nr; i++) { const r = R(i); for (let j = 0; j < na; j++) { const a = j / na * Math.PI * 2, x = Math.sin(a) * r, z = -Math.cos(a) * r, k = i * na + j; V[k * 3] = x; V[k * 3 + 1] = altura(x, z); V[k * 3 + 2] = z; C[k] = r < 215 ? claro(x, z) : 0; } }
  for (let i = 0; i < nr - 1; i++)for (let j = 0; j < na; j++) { const a = i * na + j, b = i * na + (j + 1) % na, c = a + na, d = b + na; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setAttribute('claro', new THREE.BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals();
  // oclusion por curvatura: hondonadas mas oscuras
  const O = new Float32Array(nr * na); for (let i = 0; i < nr; i++)for (let j = 0; j < na; j++) { const k = i * na + j; let s = 0, n = 0; for (const [p, q] of [[3, 0], [-3, 0], [0, 5], [0, -5], [6, 0], [-6, 0], [0, 10], [0, -10]]) { const ii = i + p; if (ii < 0 || ii >= nr) continue; s += V[(ii * na + (j + q + na) % na) * 3 + 1]; n++; } O[k] = (V[k * 3 + 1] - s / n) / (R(i) * .012 + .6); }
  g.setAttribute('curva', new THREE.BufferAttribute(O, 1));
  // sombras largas del atardecer: cada vertice mira hacia el sol y mide cuanto le tapan los cerros
  const SO = new Float32Array(nr * na); { const RI = Float32Array.from({ length: nr }, (_, i) => R(i)), sx = Math.sin(.75), sz = -Math.cos(.75), fila = r => { const t = Math.pow(Math.log(Math.max(r, 12) / 12) / Math.log(300), 1 / .86) * (nr - 1); return t < 0 ? 0 : t > nr - 1.01 ? nr - 1.01 : t; }, h = (x, z) => { const f = fila(Math.hypot(x, z)), i = Math.floor(f), u = f - i, a = (Math.atan2(x, -z) / (Math.PI * 2) + 1) % 1 * na, j = Math.floor(a) % na, w = a - Math.floor(a), k = (j + 1) % na, y = (p, q) => V[(p * na + q) * 3 + 1]; return (y(i, j) * (1 - w) + y(i, k) * w) * (1 - u) + (y(i + 1, j) * (1 - w) + y(i + 1, k) * w) * u; };
    for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const k = i * na + j, x = V[k * 3], y = V[k * 3 + 1], z = V[k * 3 + 2]; let s = 1; if (RI[i] < 900) for (let t = 1.2 + RI[i] * .006; t < 130; t *= 1.28) { const q = (y + .1 + t * .135 - h(x + sx * t, z + sz * t)) / (t * .055 + .12); if (q < s) { s = q; if (s < -1) break; } } SO[k] = S(-1, 1, s); } }
  g.setAttribute('sombra', new THREE.BufferAttribute(SO, 1));
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff }); m.defines = { LEJANO: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, AIRE, TERR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float claro;attribute float curva;attribute float sombra;varying float vSo;varying vec3 vNw;varying float vCl;varying float vCu;uniform float uPico;float pico(vec3 p){return uPico*smoothstep(1050.,2100.,length(p.xz)/.5);}').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal*vec3(1.+pico(position)*3.4,1.,1.+pico(position)*3.4));').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=max(0.,transformed.y+40.)*pico(position)*2.7;vCl=claro;vCu=curva;vSo=sombra;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCl;varying float vCu;uniform sampler2D tCopas,tPasto;uniform float uSol;varying float vSo;varying vec3 vNw;const vec3 LRAS=vec3(.662,.225,-.715);uniform vec3 uP1,uP2,uP3,uB1,uB2;uniform float uNieve,uPico;').replace('#include <color_fragment>', `
      vec3 w=vAire;float r=length(w.xz);
      float n1=fbm2(w.xz*.020),n2=fbm2(w.xz*.11+9.),n3=vn2(w.xz*.55),n4=fbm2(w.xz*.0042+3.);
      vec3 pasto=mix(uP1,uP2,smoothstep(.30,.72,n1*.55+n2*.45));
      pasto=mix(pasto,uP3,smoothstep(.50,.78,n1*.6+n2*.25+vCu*.10)*.75);
      vec3 bosque=mix(uB1,uB2,n2);
      vec3 cp=texture2D(tCopas,w.xz/60.).rgb,cq=texture2D(tCopas,w.zx/15.+.3).rgb;float cl=smoothstep(900.,250.,length(w-RASGO((cameraPosition-OJO)/ESCP+OJO)));
      bosque=mix(uB1,uB2*1.25,cp.g*.9+n2*.2)*(.10+4.1*cp.r);vec3 gp=texture2D(tPasto,w.xz/7.).rgb,gq=texture2D(tPasto,w.zx/31.+.4).rgb;pasto*=(.52+.95*mix(.42,gp.r,cl))*(.70+.62*gq.r);
      float cerca=1.-smoothstep(165.,215.,r);
      float manchas=smoothstep(.46,.56,fbm2(w.xz*.027+4.)*.62+n2*.24+.10-vCu*.16+(cp.b-.35)*.10);
      manchas*=1.-smoothstep(900.,1700.,r)*.6;
      float fb=mix(manchas*.86,1.-vCl,cerca);
      vec3 col=mix(pasto,bosque,fb);
      col=mix(col,mix(pasto,uP3,.45),cerca*vCl*.6);
      col*=clamp(1.+vCu*.42,.42,1.35);
      col*=mix(1.,.80+.4*n4,.8);
      vec3 nw=normalize(cross(dFdx(vAire),dFdy(vAire)));
      float alto=uPico*smoothstep(1050.,1700.,r);vec3 roca=mix(vec3(.10,.095,.11),vec3(.24,.215,.215),n2);col=mix(col,roca,alto*smoothstep(-15.,45.,w.y));
      col=mix(col,vec3(.80,.85,.95),alto*smoothstep(.40,.62,smoothstep(12.,85.,w.y+(n1-.5)*70.)*.75+abs(nw.y)*.35));
      col=mix(col,vec3(.60,.67,.80)*(.80+.25*n2),uNieve*.62*smoothstep(.2,.7,1.-fb+.35*n3));
      { float bo=max(0.,dot(normalize(vNw),LRAS)),lz=bo*vSo;col*=mix(1.,.50+.16*vCu,uSol*.85)+uSol*vec3(2.35,1.92,1.42)*lz; }
      diffuseColor.rgb=col;`);
  };
  return trocear(g, m, nr, na, 12, 7, 110);
}
