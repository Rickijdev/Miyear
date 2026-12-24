// Conexión con el servidor. Si la página se abre como archivo, no hay nube y todo sigue funcionando con enlaces
import { publica, leer, guardar } from './datos.js';
export const NUBE = publica();
async function pedir(metodo, ruta, datos, llave) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let r;
  try { r = await fetch('/api/cielos' + ruta, { method: metodo, signal: c.signal, headers: { ...(datos ? { 'Content-Type': 'application/json' } : {}), ...(llave ? { Authorization: 'Bearer ' + llave } : {}) }, ...(datos ? { body: JSON.stringify(datos) } : {}) }); const o = await r.json(); if (r.ok) return o; throw Object.assign(new Error(o.error), { codigo: o.error }); }
  catch (e) { throw e.codigo ? e : Object.assign(new Error('red'), { codigo: 'red' }); } finally { clearTimeout(t); }
}
export const crear = (cielo, estrellas = []) => pedir('POST', '', { cielo, estrellas }), traer = (id, llave, desde = 0) => pedir('GET', '/' + id + (desde ? '?desde=' + desde : ''), null, llave), cambiar = (id, llave, cielo) => pedir('PUT', '/' + id, { cielo }, llave), eliminar = (id, llave) => pedir('DELETE', '/' + id, null, llave), dejar = (id, estrella) => pedir('POST', '/' + id + '/estrellas', { estrella }), quitar = (id, llave, eid) => pedir('DELETE', '/' + id + '/estrellas/' + eid, null, llave);
const TEXTOS = { red: 'No hay conexión con el servidor. Revisa tu internet e inténtalo otra vez.', despacio: 'Van muchos envíos seguidos. Espera un minuto e inténtalo otra vez.', lleno: 'Este cielo ya no tiene espacio para más estrellas.', no_existe: 'Este cielo ya no existe. Pide a tu amigo que te envíe su enlace otra vez.', llave: 'Ese enlace privado no es válido.', faltan_datos: 'Falta tu nombre o tu mensaje.', muy_grande: 'El mensaje es demasiado largo.' };
export const motivo = e => TEXTOS[e?.codigo] || 'Algo falló de nuestro lado. Inténtalo otra vez en un momento.';
// llaves: una por cada cielo creado o abierto con su enlace privado en este navegador
export const llaveDe = id => (leer('llaves') || {})[id] || null, recordar = (id, llave) => guardar('llaves', { ...(leer('llaves') || {}), [id]: llave }), olvidar = id => { const L = { ...(leer('llaves') || {}) }; delete L[id]; guardar('llaves', L); };
export const enlace = id => location.origin + '/c/' + id, privado = id => location.origin + '/mio#' + id + '.' + llaveDe(id);
