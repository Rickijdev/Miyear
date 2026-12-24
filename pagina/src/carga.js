// Descarga los modelos con barra de avance y recién entonces enciende la página
(async () => {
  const $ = s => document.querySelector(s), L = /*LISTA*/0, total = L.reduce((s, a) => s + a.t, 0); let van = 0;
  const falla = window.__fallo = t => { $('#cargaM').textContent = t || 'No se pudo cargar. Revisa tu internet e inténtalo otra vez.'; $('#cargaB').parentNode.hidden = true; $('#cargaR').hidden = false; }; $('#cargaR').onclick = () => location.reload();
  const bajar = async a => { const r = await fetch(a.u); if (!r.ok) throw 0; const P = []; if (r.body && r.body.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; P.push(value); van += value.length; $('#cargaB').style.transform = `translateX(${Math.min(0, van / total * 100 - 100)}%)`; } } else P.push(await r.arrayBuffer()); return new Blob(P, { type: a.m }); };
  try {
    const zip = typeof DecompressionStream === 'function', lista = L.filter(a => a.z === undefined || a.z === zip), R = await Promise.all(lista.map(bajar)); window.__J = {};
    for (let i = 0; i < R.length; i++) if (lista[i].z === undefined) window.__J[lista[i].n] = URL.createObjectURL(R[i]); else { const b = lista[i].z ? new Response(R[i].stream().pipeThrough(new DecompressionStream('gzip'))) : R[i], u = new Uint8Array(await b.arrayBuffer()); window.__M = (d, n) => u.subarray(d, d + n); }
    $('#cargaB').style.transform = 'none'; const s = document.createElement('script'); s.src = '/*APP*/'; s.onerror = () => falla(); document.body.append(s);
  } catch { falla(); }
})();
