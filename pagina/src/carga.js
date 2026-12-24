// Descarga los modelos mientras una línea sube la montaña por los dos lados; en la cima se enciende la estrella
(async () => {
  const $ = s => document.querySelector(s), L = /*LISTA*/0, total = L.reduce((s, a) => s + a.t, 0), dib = $('#cargaD'), T = [...dib.querySelectorAll('.avance')], C = [...dib.querySelectorAll('circle')]; let van = 0, meta = 0, ve = 0, roto = false;
  const trazar = () => { ve += (meta - ve) * .09; if (meta - ve < .002) ve = meta; for (const t of T) t.style.strokeDashoffset = 1 - ve; for (const c of C) c.classList.toggle('si', ve >= +c.dataset.a); dib.setAttribute('aria-valuenow', Math.round(ve * 100)); if (ve >= 1) dib.classList.add('cima'); else if (!roto) requestAnimationFrame(trazar); };
  const decir = t => { $('#cargaM').textContent = t; $('#cargaM').classList.add('ver'); }, tarda = setTimeout(() => decir('La primera vez tarda un poco más'), 7000);
  const falla = window.__fallo = t => { roto = true; clearTimeout(tarda); dib.classList.remove('cima'); decir(t || 'No se pudo cargar. Revisa tu internet e inténtalo otra vez.'); $('#cargaR').classList.add('ver'); }; $('#cargaR').onclick = () => location.reload();
  const deshacer = u => { // los modelos viajan como diferencias entre puntos vecinos
    for (const [oP, nv, ni, oA, k, oI] of /*TRAMOS*/0) {
      const dos = (o, n) => { const r = new Uint16Array(n); for (let i = 0; i < n; i++) { const z = u[o + i] | u[o + n + i] << 8; r[i] = z >>> 1 ^ -(z & 1); } return r; }; const A = u.slice(oA, oA + nv * k); for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < nv; i++) u[oA + i * k + c] = a = a + A[c * nv + i] & 255; } if (!ni) continue; const C = [0, 1, 2].map(c => dos(oP + c * nv * 2, nv)), P = new Uint16Array(u.buffer, oP, nv * 3); C.forEach((D, c) => { let a = 0; for (let i = 0; i < nv; i++) P[i * 3 + c] = a = a + D[i] & 65535; });
      const D = dos(oI, ni), I = new Uint16Array(u.buffer, oI, ni); let t = 0; for (let i = 0; i < ni; i++) { const v = t - D[i] & 65535; I[i] = v; if (v === t) t++; }
    }
  };
  const bajar = async a => { const r = await fetch(a.u); if (!r.ok) throw 0; const P = []; if (r.body && r.body.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; P.push(value); van += value.length; meta = Math.min(.985, van / total); } } else P.push(await r.arrayBuffer()); return new Blob(P, { type: a.m }); };
  // frases que se alternan mientras carga; en el cielo de alguien, su nombre vuelve entre una y otra
  const tit = $('#cargaT'), ini = tit.textContent, de = /^El cielo de (?!tu 2026)/.test(ini), F = de ? [ini, 'Cada estrella es alguien que estuvo ahí', ini, 'Deja la tuya y cuéntale por qué importó'] : [ini, 'Cada estrella es alguien que estuvo contigo', 'Subir la montaña fue vivir el año entero', 'Mira hacia arriba: ahí están los tuyos', 'Un deseo de cada uno para tu próximo año']; let fi = 0;
  const rueda = setInterval(() => { if (roto || document.body.classList.contains('listo')) return clearInterval(rueda); tit.classList.add('va'); setTimeout(() => { tit.textContent = F[++fi % F.length]; tit.classList.remove('va'); }, 520); }, 3200);
  trazar();
  try {
    const zip = typeof DecompressionStream === 'function', lista = L.filter(a => a.z === undefined || a.z === zip), R = await Promise.all(lista.map(bajar)); window.__J = {};
    for (let i = 0; i < R.length; i++) if (lista[i].z === undefined) window.__J[lista[i].n] = URL.createObjectURL(R[i]); else { const b = lista[i].z ? new Response(R[i].stream().pipeThrough(new DecompressionStream('gzip'))) : R[i], u = new Uint8Array(await b.arrayBuffer()); deshacer(u); window.__M = (d, n) => u.subarray(d, d + n); }
    meta = 1; await new Promise(f => { const t0 = performance.now(), v = () => dib.classList.contains('cima') || performance.now() - t0 > 900 || document.hidden ? setTimeout(f, 380) : setTimeout(v, 40); v(); }); // deja ver la estrella antes de encender el 3D, que ocupa todo el procesador un momento
    const s = document.createElement('script'); s.src = '/*APP*/'; s.onerror = () => falla(); document.body.append(s);
  } catch { falla(); }
})();
