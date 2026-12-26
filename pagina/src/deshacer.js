// Los modelos viajan como diferencias entre puntos vecinos; esto los devuelve a su forma original
export function deshacer(u, tramos) {
  for (const [oP, nv, ni, oA, k, oI] of tramos) {
    const dos = (o, n) => { const r = new Uint16Array(n); for (let i = 0; i < n; i++) { const z = u[o + i] | u[o + n + i] << 8; r[i] = z >>> 1 ^ -(z & 1); } return r; }; const A = u.slice(oA, oA + nv * k); for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < nv; i++) u[oA + i * k + c] = a = a + A[c * nv + i] & 255; } if (!ni) continue; const C = [0, 1, 2].map(c => dos(oP + c * nv * 2, nv)), P = new Uint16Array(u.buffer, oP, nv * 3); C.forEach((D, c) => { let a = 0; for (let i = 0; i < nv; i++) P[i * 3 + c] = a = a + D[i] & 65535; });
    const D = dos(oI, ni), I = new Uint16Array(u.buffer, oI, ni); let t = 0; for (let i = 0; i < ni; i++) { const v = t - D[i] & 65535; I[i] = v; if (v === t) t++; }
  }
}
