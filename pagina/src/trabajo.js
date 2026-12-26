// Antes de guardar algo, el navegador resuelve una cuenta corta (una fracción de segundo). Una persona no la nota;
// a un programa que quiera mandar miles le sale caro. El servidor la comprueba al instante.
const K = new Uint32Array(64), INI = new Uint32Array(8); { let n = 0; for (let p = 2; n < 64; p++) { let primo = true; for (let d = 2; d * d <= p; d++) if (p % d === 0) { primo = false; break; } if (!primo) continue; const f = r => (r - Math.floor(r)) * 4294967296; if (n < 8) INI[n] = f(Math.sqrt(p)); K[n++] = f(Math.cbrt(p)); } }
const W = new Uint32Array(64);
function bloque(H, S) { // SHA-256 de un bloque ya puesto en W[0..15]
  for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((a >>> 7 | a << 25) ^ (a >>> 18 | a << 14) ^ a >>> 3) + ((b >>> 17 | b << 15) ^ (b >>> 19 | b << 13) ^ b >>> 10) | 0; }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) { const t = h + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0; h = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0; }
  S[0] = H[0] + a; S[1] = H[1] + b; S[2] = H[2] + c; S[3] = H[3] + d; S[4] = H[4] + e; S[5] = H[5] + f; S[6] = H[6] + g; S[7] = H[7] + h;
}
export function sha256(texto) { const t = new TextEncoder().encode(texto), n = (t.length + 72) >> 6 << 6, B = new Uint8Array(n), v = new DataView(B.buffer), H = INI.slice(); B.set(t); B[t.length] = 128; v.setUint32(n - 8, Math.floor(t.length / 536870912)); v.setUint32(n - 4, t.length * 8); for (let o = 0; o < n; o += 64) { for (let i = 0; i < 16; i++) W[i] = v.getUint32(o + i * 4); bloque(H, H); } return [...H].map(x => x.toString(16).padStart(8, '0')).join(''); }
// busca un número de 10 cifras tal que sha256(huella + número) empiece con tantos ceros. Por ratitos, para no congelar la escena
export async function resolver(huella, ceros) {
  const M = new Uint32Array(8), S = new Uint32Array(8); let n = 1e9 + Math.floor(Math.random() * 8e9), hasta = performance.now() + 12;
  const medio = () => { for (let i = 0; i < 16; i++) W[i] = huella.charCodeAt(i * 4) << 24 | huella.charCodeAt(i * 4 + 1) << 16 | huella.charCodeAt(i * 4 + 2) << 8 | huella.charCodeAt(i * 4 + 3); bloque(INI, M); }; medio();
  for (;; n++) { const s = String(n), c = i => s.charCodeAt(i); W[0] = c(0) << 24 | c(1) << 16 | c(2) << 8 | c(3); W[1] = c(4) << 24 | c(5) << 16 | c(6) << 8 | c(7); W[2] = c(8) << 24 | c(9) << 16 | 0x8000; W.fill(0, 3, 15); W[15] = 592; bloque(M, S); if (S[0] >>> (32 - ceros) === 0) return s; if (!(n & 255) && performance.now() > hasta) { await new Promise(f => setTimeout(f, 0)); hasta = performance.now() + 12; } }
}
