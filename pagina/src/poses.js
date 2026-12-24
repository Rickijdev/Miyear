// Esqueleto sencillo: las piezas vienen en postura neutra y aquí se doblan por tramos (sin aplastarse en codos, rodillas ni cadera).
// Ejes de la página: x derecha del personaje visto de espaldas, y arriba, -z hacia adelante (el paisaje).
import * as THREE from 'three'; import CU from '../build/cuerpo.json';
const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, V3 = (x, y, z) => new THREE.Vector3(x, y, z), nor = v => v.normalize();
export const CADERA = .86, TALLA = { m: 1.0, f: .955 }, CABEZA = { m: 1.06, f: 1.10 };
// U = hacia dónde va el brazo (hombro a codo), F = antebrazo (codo a muñeca); x positivo es hacia afuera. g = giro de la mano sobre su eje
// pierna: c cadera hacia adelante, r rodilla, a abrir hacia afuera, p punta del pie respecto del suelo
export const POSES = {
  euforico: { n: 'Increíble', t: 'Un año para celebrar', cara: 'feliz', inc: -.13, lado: 0, der: { U: [.34, .93, -.10], F: [.15, .98, -.10], m: 'senala', g: .2 }, izq: { U: [.60, .79, -.10], F: [.22, .96, -.16], m: 'puno', g: -.3 }, pd: { c: .06, r: .04, a: .13 }, pi: { c: .74, r: .92, a: .10, p: .05 }, cab: [.30, .0, -.02], ritmo: .60, amp: 1.0, baile: 1 },
  orgullo: { n: 'Bueno', t: 'Llegué hasta aquí', cara: 'sonriente', inc: -.02, lado: 0, der: { U: [.36, .92, -.10], F: [.12, .98, -.14], m: 'senala', g: .2 }, izq: { U: [.17, -.98, .05], F: [.05, -.97, -.22], m: 'suelta', g: 0 }, pd: { c: 0, r: 0, a: .03 }, pi: { c: 0, r: 0, a: .03 }, cab: [.12, 0, 0], ritmo: .60, amp: 1 },
  meh: { n: 'Más o menos', t: 'Ni bien ni mal', cara: 'neutral', inc: .05, lado: .05, der: { U: [.50, -.72, -.46], F: [.10, .90, -.40], m: 'senala', g: .1 }, izq: { U: [.46, -.86, .02], F: [.80, .12, -.56], m: 'abierta', g: 1.5 }, pd: { c: .16, r: .30, a: .09, p: 0 }, pi: { c: -.02, r: .0, a: .02 }, cab: [.02, .0, .17], ritmo: .36, amp: .55 },
  melancolico: { n: 'Nostálgico', t: 'Extrañé a alguien', cara: 'sereno', inc: .20, lado: 0, sentado: 1, der: { U: [.34, .50, -.80], F: [.10, .93, -.34], m: 'senala', g: .1 }, izq: { meta: 'rodilla', m: 'suelta', g: -.5 }, pd: { c: 2.30, r: 2.12, a: .10 }, pi: { c: 2.42, r: 2.30, a: .06 }, cab: [.10, .0, .13], ritmo: .30, amp: .7 },
  dificil: { n: 'Difícil', t: 'Costó, pero llegué', cara: 'cansado', inc: .74, lado: 0, der: { U: [.44, .80, -.40], F: [.16, .96, -.22], m: 'senala', g: .1 }, izq: { meta: 'muslo', m: 'suelta', g: -.4 }, pd: { c: .42, r: .62, a: .10 }, pi: { c: .62, r: .80, a: .12 }, cab: [.02, 0, 0], ritmo: .78, amp: 1.75 }
};
const PASO = .01, TOP = .92, NP = 92; // tabla de la línea central de cada pierna, de la cadera al suelo
function tabla(p) {
  const T = new Float32Array((NP + 1) * 3); let y = TOP, z = 0; for (let i = 0; i <= NP; i++) { const h = TOP - i * PASO, ab = p.c * S(.88, .72, h) - p.r * S(.51, .37, h), pie = S(.19, .125, h), th = ab * (1 - pie) + (p.p || 0) * pie; if (i) { y -= Math.cos(th) * PASO; z -= Math.sin(th) * PASO; } T.set([y, z, th], i * 3); } return T;
}
const leerT = (T, h, o) => { const u = Math.min(NP, Math.max(0, (TOP - h) / PASO)), i = Math.min(NP - 1, Math.floor(u)), f = u - i; o[0] = T[i * 3] * (1 - f) + T[i * 3 + 3] * f - Math.max(0, h - TOP) * -1; o[1] = T[i * 3 + 1] * (1 - f) + T[i * 3 + 4] * f; o[2] = T[i * 3 + 2] * (1 - f) + T[i * 3 + 5] * f; };
const _a = [0, 0, 0], _b = [0, 0, 0];
export function armar(nombre, g) { // convierte una pose en números listos para doblar
  const P = POSES[nombre] || POSES.orgullo, c = CU[g], K = { P, g, TD: tabla(P.pd), TI: tabla(P.pi) }; K.Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-P.inc, 0, -P.lado, 'XYZ'));
  const bajo = [K.TD, K.TI].map(T => { leerT(T, .14, _a); return [_a[0] - .14, _a[1]]; }); K.suelo = P.sentado ? -(CADERA - .175) : -Math.min(bajo[0][0], bajo[1][0]); K.atras = P.sentado ? .12 : -(bajo[0][1] + bajo[1][1]) / 2 * .8;
  K.tronco = (v, o = V3()) => { o.copy(v); o.y -= CADERA; o.applyQuaternion(K.Q); o.y += CADERA; return o; };
  const brazo = (b, s, T) => { const H = K.tronco(V3(s * c.hom[0], c.hom[1], 0)); let U, F; const [la, lb] = c.la;
    if (b.meta) { leerT(T, b.meta === 'rodilla' ? .455 : .56, _a); const pi = P[s > 0 ? 'pd' : 'pi'], M = V3(s * ((c.xp[0] + c.xp[1]) / 2 + pi.a * .35 + (b.meta === 'rodilla' ? -.01 : .015)), _a[0] + (b.meta === 'rodilla' ? .085 : .055) * Math.abs(Math.sin(_a[2])) + .03, _a[1] - .085 * Math.cos(_a[2])); const D = M.clone().sub(H); let d = Math.min(D.length(), (la + lb + .03) * .985); D.normalize(); const l2 = lb + .03, A = Math.acos((la * la + d * d - l2 * l2) / (2 * la * d)), polo = V3(s * 1, .12, .55); polo.addScaledVector(D, -polo.dot(D)).normalize(); U = D.clone().multiplyScalar(Math.cos(A)).addScaledVector(polo, Math.sin(A)); F = D.multiplyScalar(d).addScaledVector(U, -la).normalize(); }
    else { U = nor(V3(s * b.U[0], b.U[1], b.U[2])); F = nor(V3(s * b.F[0], b.F[1], b.F[2])); }
    const cod = Math.acos(Math.min(1, Math.max(-1, U.dot(F)))), fr = F.clone().addScaledVector(U, -F.dot(U)); if (fr.length() < .02) fr.set(0, 0, -1).addScaledVector(U, U.z); fr.normalize(); // eje -y del brazo -> U, eje -z -> lado hacia donde dobla el codo
    const Y = U.clone().negate(), Z = fr.clone().negate(), X = Y.clone().cross(Z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); return { H, q, cod, m: b.m, g: b.g * s, F }; };
  K.der = brazo(P.der, 1, K.TD); K.izq = brazo(P.izq, -1, K.TI); K.cabeza = K.tronco(V3(0, 1.505, 0)); K.qCab = new THREE.Quaternion().setFromEuler(new THREE.Euler(P.cab[0] - (P.sentado ? 0 : 0), P.cab[1], -P.cab[2], 'YXZ')).multiply(new THREE.Quaternion().slerp(K.Q, P.sentado ? .3 : .25)); K.alto = (K.cabeza.y + K.suelo) * TALLA[g] - 1.505; return K;
}
const v = V3(), n = V3();
// tronco, mochila y piernas. 'resp' es cuánto se mueve cada punto al respirar (los pulmones se llenan, los hombros suben)
export function doblarCuerpo(m, K, tipo) {
  const G = m.geometry, A = G.attributes, P0 = m.userData.pos, N0 = m.userData.nor, P = A.position.array, N = A.normal.array, R = A.resp.array, cnt = A.position.count, rigido = tipo === 'rigido', falda = tipo === 'falda', M = m.userData.mueve, anc = falda ? .16 : .035;
  for (let i = 0; i < cnt; i++) {
    let x = P0[i * 3], y = P0[i * 3 + 1], z = P0[i * 3 + 2]; if (M) { x = M.c[0] + (x - M.c[0]) * M.e + M.d[0]; y = M.c[1] + (y - M.c[1]) * M.e + M.d[1]; z = M.c[2] + (z - M.c[2]) * M.e + M.d[2]; } const wt = rigido ? 1 : S(.80, .905, y); let ox = 0, oy = 0, oz = 0, nx = 0, ny = 0, nz = 0; const n0 = N0[i * 3], n1 = N0[i * 3 + 1], n2 = N0[i * 3 + 2];
    if (wt < 1) { const ws = S(-anc, anc, x); for (const [T, w, q, s] of [[K.TD, ws, K.P.pd, 1], [K.TI, 1 - ws, K.P.pi, -1]]) { if (w <= 0) continue; leerT(T, y, _a); const th = _a[2], c = Math.cos(th), sn = Math.sin(th), ab = s * q.a * Math.max(0, .80 - y) * (y < .15 ? .65 / Math.max(.65, .80 - y) : 1); ox += w * (x + ab); oy += w * (_a[0] - z * sn); oz += w * (_a[1] + z * c); nx += w * n0; ny += w * (n1 * c - n2 * sn); nz += w * (n1 * sn + n2 * c); } }
    if (wt > 0) { v.set(x, y - CADERA, z).applyQuaternion(K.Q); v.y += CADERA; n.set(n0, n1, n2).applyQuaternion(K.Q); ox = ox * (1 - wt) + v.x * wt; oy = oy * (1 - wt) + v.y * wt; oz = oz * (1 - wt) + v.z * wt; nx = nx * (1 - wt) + n.x * wt; ny = ny * (1 - wt) + n.y * wt; nz = nz * (1 - wt) + n.z * wt; }
    P[i * 3] = ox; P[i * 3 + 1] = oy; P[i * 3 + 2] = oz; const l = 127 / (Math.hypot(nx, ny, nz) || 1); N[i * 4] = nx * l; N[i * 4 + 1] = ny * l; N[i * 4 + 2] = nz * l;
    const lado = S(.19, .25, Math.abs(x)), pe = Math.exp(-(((y - 1.20) / .20) ** 2)) * (1 - lado), h = Math.max(0, y - .80); v.set(.028 * pe * x, .0160 * Math.max(S(.84, 1.26, y), lado * (y > .7 ? 1 : 0)), .040 * pe * z - .013 * pe * S(-.02, -.10, z) + .010 * h * (1 + h * .4)).applyQuaternion(K.Q); R[i * 3] = v.x * wt; R[i * 3 + 1] = v.y * wt; R[i * 3 + 2] = v.z * wt;
  }
  A.position.needsUpdate = A.normal.needsUpdate = A.resp.needsUpdate = true; G.computeBoundingSphere();
}
// manga o mano: el origen es el hombro y el brazo cuelga hacia -y; 'espejo' es el izquierdo
export function doblarBrazo(m, K, B, mano) {
  const c = CU[K.g], [la, lb] = c.la, r = .058, A = m.geometry.attributes, P0 = m.userData.pos, N0 = m.userData.nor, P = A.position.array, N = A.normal.array, e = m.userData.espejo ? -1 : 1, cg = Math.cos(B.g), sg = Math.sin(B.g), n = 60, L = la + lb, T = []; let y = 0, z = 0; for (let i = 0; i <= n; i++) { const h = i / n * L, th = B.cod * S(la - r, la + r, h); if (i) { y -= Math.cos(th) * L / n; z -= Math.sin(th) * L / n; } T.push([y, z, th]); }
  for (let i = 0; i < A.position.count; i++) {
    let x0 = P0[i * 3] * e, y0 = P0[i * 3 + 1], z0 = P0[i * 3 + 2], a = N0[i * 3] * e, b = N0[i * 3 + 1], d = N0[i * 3 + 2]; if (mano) { x0 *= c.mano; y0 = y0 * c.mano - L; z0 *= c.mano; [x0, z0] = [x0 * cg + z0 * sg, z0 * cg - x0 * sg]; [a, d] = [a * cg + d * sg, d * cg - a * sg]; }
    const h = -y0, u = Math.min(n, Math.max(0, h / L * n)), k = Math.min(n - 1, Math.floor(u)), f = u - k, th = T[k][2] * (1 - f) + T[k + 1][2] * f, co = Math.cos(th), sn = Math.sin(th), ex = h > L ? h - L : h < 0 ? h : 0, cy = T[k][0] * (1 - f) + T[k + 1][0] * f - ex * co, cz = T[k][1] * (1 - f) + T[k + 1][1] * f - ex * sn;
    P[i * 3] = x0; P[i * 3 + 1] = cy - z0 * sn; P[i * 3 + 2] = cz + z0 * co; N[i * 4] = a * 127; N[i * 4 + 1] = (b * co - d * sn) * 127; N[i * 4 + 2] = (b * sn + d * co) * 127;
  }
  A.position.needsUpdate = A.normal.needsUpdate = true; m.geometry.computeBoundingSphere();
}
export const punta = (K, B) => { const c = CU[K.g], [la, lb] = c.la, U = V3(0, -1, 0).applyQuaternion(B.q); return U.multiplyScalar(la).addScaledVector(B.F, lb + .15 * c.mano); }; // de hombro a punta del dedo
