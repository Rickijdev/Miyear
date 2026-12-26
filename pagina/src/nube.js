// Conexión con el servidor. Si la página se abre como archivo, no hay nube y todo sigue funcionando con enlaces
import { publica, leer, guardar } from './datos.js'; import { sha256, resolver } from './trabajo.js';
export const NUBE = publica();
async function pedir(metodo, ruta, datos, llave, extra) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let r;
  try { r = await fetch('/api/cielos' + ruta, { method: metodo, signal: c.signal, headers: { ...(datos ? { 'Content-Type': 'application/json' } : {}), ...(llave ? { Authorization: 'Bearer ' + llave } : {}), ...extra }, ...(datos ? { body: JSON.stringify(datos) } : {}) }); const o = await r.json(); if (r.ok) return o; throw Object.assign(new Error(o.error), { codigo: o.error }); }
  catch (e) { throw e.codigo ? e : Object.assign(new Error('red'), { codigo: 'red' }); } finally { clearTimeout(t); }
}
// crear un cielo o dejar una estrella: primero se pide un pase y se resuelve su cuenta. El pase sirve un rato para varias cosas
let pase = null, vence = 0;
async function enviar(ruta, datos) {
  for (let vez = 0; ; vez++) { if (!pase || Date.now() > vence) { const p = await pedir('GET', '/pase'); pase = p.pase; vence = Date.now() + p.dura * 800; }
    const n = await resolver(sha256(pase + '|' + ruta + '|' + JSON.stringify(datos)), +pase.split('.')[1]); try { return await pedir('POST', ruta, datos, null, { 'X-Pase': pase + '~' + n }); } catch (e) { if (e.codigo !== 'pase' || vez) throw e; pase = null; } }
}
export const crear = (cielo, estrellas = []) => enviar('', { cielo, estrellas }), traer = (id, llave, desde = 0) => { const c = window.__cielo; window.__cielo = null; if (c && c.id === id && !llave && !desde) return c.r.catch(e => { throw e.codigo ? e : Object.assign(new Error('red'), { codigo: 'red' }); }); return pedir('GET', '/' + id + (desde ? '?desde=' + desde : ''), null, llave); }, cambiar = (id, llave, cielo) => pedir('PUT', '/' + id, { cielo }, llave), eliminar = (id, llave) => pedir('DELETE', '/' + id, null, llave), dejar = (id, estrella) => enviar('/' + id + '/estrellas', { estrella }), quitar = (id, llave, eid) => pedir('DELETE', '/' + id + '/estrellas/' + eid, null, llave);
const TEXTOS = { red: 'No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.', despacio: 'Hay mucha gente usando la página ahora mismo. Espera un minuto e inténtalo otra vez.', lleno: 'Este cielo ya no tiene espacio para más estrellas.', no_existe: 'Este cielo ya no existe. Pide a tu amigo que te envíe su enlace otra vez.', llave: 'Ese enlace privado no es válido.', faltan_datos: 'Falta tu nombre o tu mensaje.', muy_grande: 'El mensaje es demasiado largo.' };
export const motivo = e => TEXTOS[e?.codigo] || 'Algo falló de nuestro lado. Inténtalo otra vez en un momento.';
// llaves: una por cada cielo creado o abierto con su enlace privado en este navegador
export const llaves = () => Object.keys(leer('llaves') || {}), llaveDe = id => (leer('llaves') || {})[id] || null, recordar = (id, llave) => guardar('llaves', { ...(leer('llaves') || {}), [id]: llave }), olvidar = id => { const L = { ...(leer('llaves') || {}) }; delete L[id]; guardar('llaves', L); };
export const enlace = id => location.origin + '/c/' + id, privado = id => location.origin + '/mio#' + id + '.' + llaveDe(id);
