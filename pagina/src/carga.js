// Descarga lo que se ve al entrar mientras una línea sube la montaña por los dos lados; en la cima se enciende la estrella
import { gruposDe } from './grupos.js'; import { deshacer } from './deshacer.js';
(async () => {
  const PAQ = __PAQ__, FOTOS = __FOTOS__, $ = s => document.querySelector(s), dib = $('#cargaD'), T = [...dib.querySelectorAll('.avance')], C = [...dib.querySelectorAll('circle')]; let van = 0, total = 1, meta = 0, ve = 0, roto = false;
  const trazar = () => { ve += (meta - ve) * .09; if (meta - ve < .002) ve = Math.max(ve, meta); for (const t of T) t.style.strokeDashoffset = 1 - ve; for (const c of C) c.classList.toggle('si', ve >= +c.dataset.a); dib.setAttribute('aria-valuenow', Math.round(ve * 100)); if (ve >= 1) dib.classList.add('cima'); else if (!roto) requestAnimationFrame(trazar); };
  const decir = t => { $('#cargaM').textContent = t; $('#cargaM').classList.add('ver'); }, tarda = setTimeout(() => decir('La primera vez tarda un poco más'), 7000);
  const falla = window.__fallo = t => { roto = true; clearTimeout(tarda); dib.classList.remove('cima'); decir(t || 'No se pudo cargar. Revisa tu internet e inténtalo otra vez.'); $('#cargaR').classList.add('ver'); }; $('#cargaR').onclick = () => location.reload();
  const espera = ms => new Promise(f => setTimeout(f, ms)), avanza = n => { van += n; meta = Math.max(meta, Math.min(.985, van / total)); };
  const bajar = async (u, cuenta) => { // con datos móviles se corta a veces: lo intenta tres veces
    for (let vez = 0; ; vez++) { let mio = 0; try { const r = await fetch(u); if (!r.ok) throw 0; const P = []; if (r.body?.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; P.push(value); mio += value.length; if (cuenta) avanza(value.length); } } else P.push(await r.arrayBuffer()); return new Blob(P); } catch (e) { if (cuenta) van -= mio; if (vez > 1) throw e; await espera(700 * (vez + 1)); } }
  };
  const guion = u => new Promise((f, x) => { const s = document.createElement('script'); s.src = u; s.onload = f; s.onerror = x; document.body.append(s); }); let inflador;
  const inflar = async b => { if (typeof DecompressionStream === 'function') return new Uint8Array(await new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); await (inflador ||= guion('__INFLAR__')); return window.__inflar(new Uint8Array(await new Response(b).arrayBuffer())); };
  const cache = {}, paq = window.__paq = (n, cuenta) => cache[n] ||= (async () => { const a = PAQ[n], u = await inflar(await bajar(a.u, cuenta)); deshacer(u, a.r); const o = {}; for (const k in a.p) o[k] = u.subarray(a.p[k][0], a.p[k][0] + a.p[k][1]); return o; })().catch(e => { delete cache[n]; throw e; }); window.__paqs = Object.keys(PAQ);
  // frases que se alternan mientras carga; en el cielo de alguien, su nombre vuelve entre una y otra
  const tit = $('#cargaT'), ini = tit.textContent, de = /^El cielo de (?!tu 2026)/.test(ini), F = de ? [ini, 'Cada estrella es alguien que estuvo ahí', ini, 'Deja la tuya y cuéntale por qué importó'] : [ini, 'Cada estrella es alguien que estuvo contigo', 'Subir la montaña fue vivir el año entero', 'Mira hacia arriba: ahí están los tuyos', 'Un deseo de cada uno para tu próximo año']; let fi = 0;
  const rueda = setInterval(() => { if (roto || document.body.classList.contains('listo')) return clearInterval(rueda); tit.classList.add('va'); setTimeout(() => { tit.textContent = F[++fi % F.length]; tit.classList.remove('va'); }, 520); }, 3200);
  // a quién se va a ver: el cielo del enlace se pide desde ya, para saber qué ropa bajar
  const deAntes = () => { try { return JSON.parse(localStorage.getItem('cielo.mio'))?.p; } catch { } }, id = /^\/c\/([a-z0-9]{4,12})\/?$/.exec(location.pathname)?.[1]; let quien;
  if (id) { const r = fetch('/api/cielos/' + id).then(async r => { const o = await r.json(); if (!r.ok) throw Object.assign(new Error(o.error), { codigo: o.error }); return o; }); r.catch(() => { }); window.__cielo = { id, r }; quien = r.then(o => o.cielo.p, () => null); } else quien = Promise.resolve(deAntes());
  trazar();
  try {
    const J = window.__J = {}, peso = L => L.reduce((s, a) => s + a.t, 0), fijas = FOTOS.filter(a => !a.luego); for (const a of FOTOS) if (a.luego) J[a.n] = a.u;
    total = peso(fijas) + PAQ.base.t + 1.1e6; const uno = [paq('base', true).then(o => { window.__B = o; }), ...fijas.map(async a => { J[a.n] = URL.createObjectURL(new Blob([await bajar(a.u, true)], { type: 'image/jpeg' })); })]; uno.forEach(q => q.catch(() => { }));
    const p = await quien, G = gruposDe(p?.pelo ? p : { base: 'chico', pelo: 'corto', prenda: 'casaca', pierna: 'pantalon', bolso: 'montana' }).filter(g => PAQ[g]); total = peso(fijas) + PAQ.base.t + peso(G.map(g => PAQ[g])); await Promise.all([...uno, ...G.map(g => paq(g, true))]);
    meta = 1; await new Promise(f => { const t0 = performance.now(), v = () => dib.classList.contains('cima') || performance.now() - t0 > 900 || document.hidden ? setTimeout(f, 300) : setTimeout(v, 40); v(); }); // deja ver la estrella antes de encender el 3D, que ocupa todo el procesador un momento
    await guion('__APP__');
  } catch { falla(); }
})();
