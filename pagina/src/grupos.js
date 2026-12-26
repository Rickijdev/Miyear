// En qué paquete viaja cada pieza del personaje, para bajar solo la ropa que se va a ver
const PARES = [['corto', 'rapado'], ['tupe', 'medio'], ['rizos', 'afro'], ['ondas', 'largo'], ['melena', 'coleta'], ['trenza', 'trenzas'], ['mono', 'monitos']], PELO = {}; PARES.forEach((L, i) => L.forEach(k => { PELO[k] = 'pelo' + (i + 1); }));
const EXTRAS = ['aretes', 'audifonos', 'bufanda', 'chullo', 'flor', 'gorra', 'gorro', 'lentes', 'sol'], BOLSO = { mochila_montana: 'montanero', equipo: 'montanero', mochila_pequena: 'mochila', llavero: 'mochila' };
export function grupoDe(n) { // nombre de la pieza -> paquete
  const r = /^(?:top|manga|correas)_([a-z]+)_([mf])$/.exec(n); return r ? `ropa_${r[1]}_${r[2]}` : /^pierna_/.test(n) ? n.replace(/_[mf]$/, '') : PELO[n] || BOLSO[n] || (EXTRAS.includes(n) ? 'extras' : 'gente');
}
export function gruposDe(p) { // lo que hace falta para vestir a esta persona
  const x = p.extras || [], G = ['gente', PELO[p.pelo], `ropa_${p.prenda}_${p.base === 'chica' ? 'f' : 'm'}`, 'pierna_' + p.pierna]; if (p.bolso !== 'nada') G.push(p.bolso === 'pequena' ? 'mochila' : 'montanero'); if (x.some(k => EXTRAS.includes(k))) G.push('extras'); if (x.includes('llavero') && !G.includes('mochila')) G.push('mochila'); return G.filter(Boolean);
}
