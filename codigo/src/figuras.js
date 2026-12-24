// Formas de estrella y alfabeto de constelaciones
import * as THREE from 'three';
import { COLORES } from './cielos.js';
export const FORMAS = { destello: 'Destello', estrella: 'Estrella', corazon: 'Corazón', luna: 'Luna', flor: 'Flor', mariposa: 'Mariposa', huellita: 'Huellita', gatito: 'Gatito' };
const T2 = Math.PI * 2;
const trazos = { // caminos en un cuadro de -1 a 1
  estrella: g => { g.beginPath(); const P = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .47 : .95; P.push([Math.cos(a) * r, Math.sin(a) * r + .05]); } const m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; P.forEach((p, i) => { const q = P[(i + 1) % 10], o = P[(i + 9) % 10], k = i % 2 ? .12 : .30, a = m(p, o, k), b = m(p, q, k); i ? g.lineTo(...a) : g.moveTo(...a); g.quadraticCurveTo(...p, ...b); }); g.closePath(); g.fill(); },
  corazon: g => { g.beginPath(); g.moveTo(0, .86); g.bezierCurveTo(-.36, .56, -.98, .16, -.94, -.36); g.bezierCurveTo(-.90, -.86, -.24, -.94, 0, -.42); g.bezierCurveTo(.24, -.94, .90, -.86, .94, -.36); g.bezierCurveTo(.98, .16, .36, .56, 0, .86); g.fill(); },
  luna: g => { g.beginPath(); g.arc(-.02, 0, .88, .82, -.82 + 0, false); g.bezierCurveTo(.06, -.52, -.12, -.2, -.10, .02); g.bezierCurveTo(-.10, .3, .1, .56, Math.cos(.82) * .88 - .02, Math.sin(.82) * .88); g.fill(); },
  flor: g => { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * T2 / 5; g.beginPath(); g.ellipse(Math.cos(a) * .52, Math.sin(a) * .52, .42, .35, a, 0, T2); g.fill(); } },
  mariposa: g => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * .50, -.32, .46, .40, s * -.5, 0, T2); g.fill(); g.beginPath(); g.ellipse(s * .40, .42, .32, .34, s * .5, 0, T2); g.fill(); } g.beginPath(); g.ellipse(0, .04, .10, .52, 0, 0, T2); g.fill(); g.lineWidth = .06; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -.42); g.quadraticCurveTo(s * .08, -.75, s * .26, -.86); g.stroke(); } },
  huellita: g => { g.beginPath(); g.moveTo(0, -.10); g.bezierCurveTo(.42, -.10, .72, .40, .58, .68); g.bezierCurveTo(.44, .92, .20, .72, 0, .72); g.bezierCurveTo(-.20, .72, -.44, .92, -.58, .68); g.bezierCurveTo(-.72, .40, -.42, -.10, 0, -.10); g.fill(); for (const [x, y, r] of [[-.72, -.10, -.4], [-.28, -.58, -.12], [.28, -.58, .12], [.72, -.10, .4]]) { g.beginPath(); g.ellipse(x, y, .20, .28, r, 0, T2); g.fill(); } },
  gatito: g => { g.beginPath(); g.moveTo(-.80, -.86); g.quadraticCurveTo(-.86, -.90, -.70, -.88); g.lineTo(-.24, -.56); g.quadraticCurveTo(0, -.62, .24, -.56); g.lineTo(.70, -.88); g.quadraticCurveTo(.86, -.90, .84, -.76); g.bezierCurveTo(.98, -.1, .98, .80, 0, .82); g.bezierCurveTo(-.98, .80, -.98, -.1, -.84, -.76); g.closePath(); g.fill(); }
};
const css = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.min(1, v) * 255)).join(',')},${a})`, mez = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function dibujar(forma, col, n = 192) { // canvas con la estrella encendida
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), rgb = COLORES[col] ? COLORES[col][1] : col, lim = (x, a, b) => Math.min(b, Math.max(a, x));
  if (forma === 'destello') {
    const im = g.createImageData(n, n), e2 = v => Math.exp(-v * v);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1, X = Math.abs(x), Y = Math.abs(y), d = Math.hypot(x, y), rV = Math.max(0, 1 - Y / .92) ** 1.6 * e2(X / (.030 + .115 * Math.max(0, 1 - Y / .5) ** 2.4)), rH = Math.max(0, 1 - X / .92) ** 1.6 * e2(Y / (.030 + .115 * Math.max(0, 1 - X / .5) ** 2.4)), nn = e2(d / .19), k = Math.max(rV, rH), h = e2(d / .36) * .34 * Math.max(0, 1 - d), a = Math.min(1, Math.max(k, nn) + h), w = lim(Math.max(k * .62, nn) * 1.15, 0, 1) ** 1.5, o = (j * n + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = (rgb[q] + (1 - rgb[q]) * w) * 255; im.data[o + 3] = a * 255; }
    g.putImageData(im, 0, 0); return c;
  }
  const f = trazos[forma] || trazos.estrella, E = n * .315; g.translate(n / 2, n / 2); g.scale(E, E);
  g.shadowColor = css(rgb, .95); g.fillStyle = g.strokeStyle = css(rgb); g.shadowBlur = n * .17; f(g); g.shadowBlur = n * .06; f(g); g.shadowBlur = 0;
  const cl = mez(rgb, [1, 1, 1], .34), gr = g.createRadialGradient(-.22, -.34, .05, 0, 0, 1.15); gr.addColorStop(0, css(mez(rgb, [1, 1, 1], .80))); gr.addColorStop(.45, css(cl)); gr.addColorStop(1, css(mez(rgb, [1, 1, 1], .04))); g.fillStyle = g.strokeStyle = gr; g.save(); g.scale(.93, .93); f(g); g.restore();
  g.fillStyle = css(mez(rgb, [.16, .08, .16], .72)); const punto = (x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, T2); g.fill(); };
  if (forma === 'gatito') { punto(-.34, .06, .085, .115); punto(.34, .06, .085, .115); punto(0, .28, .07, .05); g.lineWidth = .05; g.lineCap = 'round'; g.strokeStyle = g.fillStyle; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, .32); g.quadraticCurveTo(s * .10, .46, s * .20, .38); g.stroke(); } }
  if (forma === 'flor') { g.fillStyle = css(mez(rgb, [1, .86, .42], .85)); punto(0, 0, .25); }
  return c;
}
const memo = new Map();
export function textura(forma, col) { const k = forma + col; if (!memo.has(k)) { const t = new THREE.CanvasTexture(dibujar(forma, col)); t.colorSpace = forma === 'destello' ? THREE.NoColorSpace : THREE.SRGBColorSpace; memo.set(k, t); } return memo.get(k); }
// ------- alfabeto: cada letra es una pequena constelacion en una cuadricula de 4 x 6
const L = { A: '00 13 26 33 40|13 33', B: '00 03 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '46 06 03 00 40|03 33', F: '46 06 03 00|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '06 03 00|46 43 40|03 43', I: '06 03 00', J: '36 31 20 10 01', K: '06 03 00|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '16 05 01 10 30 41 45 36 16', P: '00 03 06 36 45 44 33 03', Q: '16 05 01 10 30 41 45 36 16|22 40', R: '00 03 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 26 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '06 23 40|00 23 46', Y: '06 23 46|23 20', Z: '06 46 00 40', 0: '16 05 01 10 20 31 35 26 16', 1: '05 16 10', 2: '05 16 36 45 44 00 40', 3: '06 46 23 33 42 41 30 10 01', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 10 01', 6: '36 16 04 01 10 30 41 42 33 03', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '43 13 04 05 16 36 45 42 30 10', '.': '00', ',': '11 00', '!': '06 02|00', '¡': '04 00|06', '?': '05 16 36 45 44 23 22|20', '¿': '41 30 10 01 02 23 24|26', '-': '03 33', ':': '04|01', "'": '06 05', '♥': '20 03 05 16 25 36 45 43 20', '&': '40 05 16 25 02 01 10 42' };
const ACENTO = { Á: 'A27 38', É: 'E27 38', Í: 'I07 18', Ó: 'O27 38', Ú: 'U27 38', Ñ: 'N07 18 37 48', Ü: 'U17|37' };
for (const k in ACENTO) L[k] = L[ACENTO[k][0]] + '|' + ACENTO[k].slice(1);
export const limpiar = t => [...(t || '').replace(/[❤💛💙💜💚🧡🤍🖤💖💕💗💓]\uFE0F?/gu, '♥').toUpperCase()].map(c => L[c] || c === ' ' ? c : /\s/.test(c) ? ' ' : '').join('').replace(/ +/g, ' ').trim();
export function escribir(texto) { // -> vertices y segmentos centrados, en unidades de cuadricula
  const pal = limpiar(texto).split(' ').filter(Boolean), letra = c => L[c].split('|').map(t => t.split(' ').map(p => [+p[0], +p[1]])), an = c => Math.max(...letra(c).flat().map(p => p[0]), .01), ancho = p => [...p].reduce((s, c) => s + an(c) + 1.9, -1.9);
  const tot = pal.reduce((s, p) => s + ancho(p) + 4, 0), max = Math.max(...pal.map(ancho), Math.sqrt(tot * 11 * 2.7), 22), filas = [[]]; let x = 0;
  for (const p of pal) { const w = ancho(p); if (x && x + w > max) { filas.push([]); x = 0; } filas[filas.length - 1].push(p); x += w + 4; }
  const V = [], S = [], W = filas.map(f => f.reduce((s, p) => s + ancho(p) + 4, -4)), H = filas.length * 11 - 5; let n = 0;
  filas.forEach((f, i) => { let cx = -W[i] / 2; const y0 = H / 2 - 6 - i * 11; for (const p of f) { for (const c of p) { for (const t of letra(c)) t.forEach((q, k) => { const v = [cx + q[0], y0 + q[1], n]; V.push(v); if (k) S.push([V[V.length - 2], v]); }); n++; cx += an(c) + 1.9; } cx += 2.1; } });
  return { V, S, W: Math.max(...W), H, n: Math.max(1, n) };
}
