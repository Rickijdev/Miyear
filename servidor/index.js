// Servidor de "El cielo de tu 2026": guarda cielos y estrellas en D1.
// El dueño no tiene contraseña: al crear su cielo recibe una llave secreta. Aquí solo se guarda su huella (SHA-256).
import { sanear, sanearEstrella } from '../pagina/src/datos.js';

const TOPE_ESTRELLAS = 200, TOPE = { crear: 60_000, estrella: 8_000, cambiar: 8_000 }, DURA_PASE = 1800; // tamaños en letras y duración en segundos
const TABLAS = [
  'CREATE TABLE IF NOT EXISTS cielos (id TEXT PRIMARY KEY, llave TEXT NOT NULL, cfg TEXT NOT NULL, creado INTEGER NOT NULL, cambiado INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS estrellas (n INTEGER PRIMARY KEY AUTOINCREMENT, cielo TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, creado INTEGER NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS estrella_unica ON estrellas (cielo, id)',
  'CREATE INDEX IF NOT EXISTS estrellas_orden ON estrellas (cielo, n)',
  'CREATE TABLE IF NOT EXISTS ajustes (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID'
];
class Falla extends Error { constructor(codigo, estado) { super(codigo); this.codigo = codigo; this.estado = estado; } }
const json = (x, estado = 200) => Response.json(x, { status: estado, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(estado === 429 ? { 'Retry-After': '60' } : {}) } });
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789'; // 31 signos, sin los que se confunden (i, l, o, 0, 1)
const azar = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += LETRAS[b % 31]; return s; };
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

// Lee lo que envían sin aceptar más de lo permitido: si se pasa, corta ahí mismo
async function leer(pet, tope) {
  if (pet.texto !== undefined) return pet.texto; const { req } = pet; if (+req.headers.get('content-length') > tope * 3) throw new Falla('muy_grande', 413); if (!req.body) throw new Falla('datos', 400);
  const l = req.body.getReader(), P = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; n += value.length; if (n > tope * 3) { l.cancel().catch(() => { }); throw new Falla('muy_grande', 413); } P.push(value); }
  const t = await new Blob(P).text(); if (t.length > tope) throw new Falla('muy_grande', 413); return pet.texto = t;
}
async function cuerpo(pet, tope) { const t = await leer(pet, tope); try { const o = JSON.parse(t); if (o && typeof o === 'object') return o; } catch { } throw new Falla('datos', 400); }

// ---- Defensas contra programas que mandan muchas peticiones
// 1. Topes por minuto. Varias personas pueden compartir dirección (los celulares de una misma compañía), por eso son amplios
const direccion = req => { const ip = req.headers.get('cf-connecting-ip') || 'local'; return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip; }; // en IPv6 cada quien tiene millones de direcciones: se cuenta el grupo
async function limite(regla, clave) { if (regla && !(await regla.limit({ key: clave })).success) throw new Falla('despacio', 429); }
// 2. Un pase firmado y una cuenta corta que el navegador resuelve antes de guardar. Está atada a lo que se envía: no se puede reutilizar para otra cosa
let firmador = null; const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), bytes = t => new TextEncoder().encode(t);
const secreto = async env => { if (firmador) return firmador; await env.DB.prepare("INSERT INTO ajustes (k, v) VALUES ('secreto', ?) ON CONFLICT (k) DO NOTHING").bind(azar(48)).run(); const v = await env.DB.prepare("SELECT v FROM ajustes WHERE k = 'secreto'").first('v'); return firmador = await crypto.subtle.importKey('raw', bytes(v), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); };
const firmar = async (env, t) => hex(await crypto.subtle.sign('HMAC', await secreto(env), bytes(t))).slice(0, 32);
async function darPase(env) { const t = Math.floor(Date.now() / 1000).toString(36) + '.' + Math.max(1, Math.min(24, parseInt(env.DIFICULTAD) || 16)); return { pase: t + '.' + await firmar(env, t), dura: DURA_PASE }; }
async function exigirPase(pet, env, ruta, tope) { // devuelve una huella única de este envío
  const m = /^(([0-9a-z]{5,9})\.(\d{1,2})\.([0-9a-f]{32}))~(\d{10})$/.exec(pet.req.headers.get('x-pase') || ''); if (!m) throw new Falla('pase', 403);
  const edad = Date.now() / 1000 - parseInt(m[2], 36); if (edad < -60 || edad > DURA_PASE || await firmar(env, m[2] + '.' + m[3]) !== m[4]) throw new Falla('pase', 403);
  const h = await huella(await huella(m[1] + '|' + ruta + '|' + await leer(pet, tope)) + m[5]), ceros = Math.clz32(parseInt(h.slice(0, 8), 16)); if (ceros < +m[3]) throw new Falla('pase', 403); return h;
}
// 3. Memoria breve: si un enlace se hace famoso (o lo atacan), la base de datos responde una vez y no mil
const breve = new Map(); async function recordar(clave, ms, f) { const y = breve.get(clave); if (y && y.t > Date.now()) return y.v; const v = await f(); if (breve.size > 400) breve.clear(); breve.set(clave, { t: Date.now() + ms, v }); return v; }
const olvidar = id => { breve.delete('v' + id); breve.delete('n' + id); };

async function buscar(env, id) { const c = await env.DB.prepare('SELECT id, llave, cfg FROM cielos WHERE id = ?').bind(id).first(); if (!c) throw new Falla('no_existe', 404); return c; }
async function esDueno(req, cielo) { const k = /^Bearer ([a-z0-9]{20,64})$/.exec(req.headers.get('authorization') || ''); return !!k && await huella(k[1]) === cielo.llave; }
async function soloDueno(req, cielo) { if (!await esDueno(req, cielo)) throw new Falla('llave', 403); }

// Lo que ve quien no es el dueño: la estrella, sin su mensaje ni su autor. El dueño, antes de la fecha, ve quién la dejó pero no el mensaje
const tapar = (m, dueno) => ({ id: m.id, forma: m.forma, color: m.color, tam: m.tam, efecto: m.efecto, pos: m.pos, cielo: m.cielo, ...(dueno ? { de: m.de } : {}), oculto: 1 }); // el nombre de quien la dejó, solo para el dueño
function limpia(x) { const m = sanearEstrella(x); delete m.oculto; m.id = m.id.replace(/[^a-z0-9]/gi, ''); if (m.id.length < 4) m.id = azar(8); for (const k of ['de', 'rel', 'msg', 'deseo', 'cielo']) m[k] = m[k].trim(); if (!m.de || !m.msg) throw new Falla('faltan_datos', 400); if (m.forma === 'mensaje' && !m.cielo) throw new Falla('faltan_datos', 400); return m; }
const meter = (env, cielo, m) => env.DB.prepare('INSERT INTO estrellas (cielo, id, datos, creado) VALUES (?, ?, ?, ?) ON CONFLICT (cielo, id) DO NOTHING').bind(cielo, m.id, JSON.stringify(m), Date.now());
const guardada = cfg => { const { id, ...c } = sanear(cfg); c.nombre = c.nombre.trim(); if (!c.nombre) throw new Falla('faltan_datos', 400); return JSON.stringify(c); };

const leerEstrellas = async (env, id, desde) => (await env.DB.prepare('SELECT n, datos FROM estrellas WHERE cielo = ? AND n > ? ORDER BY n LIMIT ?').bind(id, desde, TOPE_ESTRELLAS).all()).results;
const armar = (c, R, dueno, abre, desde) => { const abierta = dueno && Date.now() >= abre; return { cielo: { ...JSON.parse(c.cfg), id: c.id }, dueno, abre, estrellas: R.map(r => abierta ? JSON.parse(r.datos) : tapar(JSON.parse(r.datos), dueno)), hasta: R.length ? R[R.length - 1].n : desde }; };
async function api(pet, env, url) {
  const { req } = pet, [, , cosa, id, sub, eid] = url.pathname.split('/'), M = req.method, abre = Date.parse(env.ABRE || '') || 0;
  if (cosa !== 'cielos') throw new Falla('ruta', 404);
  if (id === 'pase' && !sub) { if (M !== 'GET') throw new Falla('ruta', 405); return json(await darPase(env)); }
  if (!id) { // crear un cielo
    if (M !== 'POST') throw new Falla('ruta', 405); await limite(env.LIMITE_CREAR, pet.ip);
    const h = await exigirPase(pet, env, '', TOPE.crear); await limite(env.LIMITE_GUARDAR, 'todos'); const o = await cuerpo(pet, TOPE.crear), cfg = guardada(o.cielo), E = (Array.isArray(o.estrellas) ? o.estrellas : []).slice(0, 60).map(limpia), llave = azar(32), t = Date.now();
    let nuevo = ''; for (let i = 0; i < 10; i++) nuevo += LETRAS[parseInt(h.slice(12 + i * 4, 16 + i * 4), 16) % 31]; // sale del envío: repetir el mismo envío da el mismo cielo y se rechaza
    if (await env.DB.prepare('SELECT 1 AS s FROM cielos WHERE id = ?').bind(nuevo).first()) throw new Falla('pase', 403);
    await env.DB.batch([env.DB.prepare('INSERT INTO cielos (id, llave, cfg, creado, cambiado) VALUES (?, ?, ?, ?, ?)').bind(nuevo, await huella(llave), cfg, t, t), ...E.map(m => meter(env, nuevo, m))]);
    return json({ id: nuevo, llave }, 201);
  }
  if (!/^[a-z0-9]{4,12}$/.test(id)) throw new Falla('no_existe', 404);
  if (!sub) {
    if (M === 'GET' && !req.headers.has('authorization')) { // como lo ve cualquiera
      const r = await recordar('v' + id, 8000, async () => { const c = await buscar(env, id); return armar(c, await leerEstrellas(env, id, 0), false, abre, 0); }); return json(r);
    }
    const c = await buscar(env, id); await soloDueno(req, c);
    if (M === 'GET') { const desde = Math.max(0, parseInt(url.searchParams.get('desde')) || 0); return json(armar(c, await leerEstrellas(env, id, desde), true, abre, desde)); } // ?desde=N trae solo las que llegaron después
    if (M === 'PUT') { const cfg = guardada((await cuerpo(pet, TOPE.cambiar)).cielo); await env.DB.prepare('UPDATE cielos SET cfg = ?, cambiado = ? WHERE id = ?').bind(cfg, Date.now(), id).run(); olvidar(id); return json({ ok: true }); }
    if (M === 'DELETE') { await env.DB.batch([env.DB.prepare('DELETE FROM estrellas WHERE cielo = ?').bind(id), env.DB.prepare('DELETE FROM cielos WHERE id = ?').bind(id)]); olvidar(id); return json({ ok: true }); }
  }
  if (sub === 'estrellas') {
    if (M === 'POST' && !eid) { // dejar una estrella: repetir el envío no la duplica
      await limite(env.LIMITE_DEJAR, pet.ip); await exigirPase(pet, env, '/' + id + '/estrellas', TOPE.estrella); await limite(env.LIMITE_CIELO, id); await limite(env.LIMITE_GUARDAR, 'todos'); // los topes generales van después del pase, para que un robot no los gaste
      const m = limpia((await cuerpo(pet, TOPE.estrella)).estrella); await buscar(env, id);
      if (await env.DB.prepare('SELECT COUNT(*) AS t FROM estrellas WHERE cielo = ?').bind(id).first('t') >= TOPE_ESTRELLAS) throw new Falla('lleno', 409);
      await meter(env, id, m).run(); olvidar(id); return json({ ok: true, id: m.id, abre }, 201);
    }
    if (M === 'DELETE' && eid) { await soloDueno(req, await buscar(env, id)); await env.DB.prepare('DELETE FROM estrellas WHERE cielo = ? AND id = ?').bind(id, eid).run(); olvidar(id); return json({ ok: true }); }
  }
  throw new Falla('ruta', 405);
}

// La página de un cielo lleva el nombre de su dueño en la vista previa de WhatsApp
async function pagina(req, env, url) {
  const r = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: req.headers })); if (!r.body) return r;
  const id = url.pathname.split('/')[2] || ''; let nombre = '';
  if (/^[a-z0-9]{4,12}$/.test(id)) try { await limite(env.LIMITE_VER, direccion(req)); nombre = await recordar('n' + id, 60000, async () => { const c = await env.DB.prepare('SELECT cfg FROM cielos WHERE id = ?').bind(id).first(); return c ? JSON.parse(c.cfg).nombre : ''; }); } catch { } // si hay demasiadas visitas juntas, la página abre igual, solo sin el nombre en la vista previa
  const titulo = nombre ? 'El cielo de ' + nombre : 'El cielo de tu 2026', texto = nombre ? `${nombre} te invita a dejar una estrella con un mensaje en su cielo.` : 'Crea tu cielo y deja que las personas que te acompañaron este año pongan su estrella.', pon = v => ({ element: e => e.setAttribute('content', v) });
  const s = new HTMLRewriter().on('title', { element: e => e.setInnerContent(titulo) }).on('#cargaT', { element: e => { if (nombre) e.setInnerContent(titulo); } }).on('meta[property="og:title"]', pon(titulo)).on('meta[property="og:description"]', pon(texto)).on('meta[name="description"]', pon(texto)).on('meta[property="og:url"]', pon(url.origin + url.pathname)).on('meta[property="og:image"]', pon(url.origin + '/vista.jpg')).transform(r), h = new Headers(s.headers);
  h.set('Cache-Control', 'no-store'); h.delete('etag'); h.set('X-Robots-Tag', 'noindex'); h.set('X-Content-Type-Options', 'nosniff'); h.set('Referrer-Policy', 'strict-origin-when-cross-origin'); return new Response(s.body, { status: 200, headers: h });
}

let listas = false; // la primera vez que falta una tabla, se crean y se repite la petición
async function conTablas(env, f) { try { return await f(); } catch (e) { if (listas || !/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; await env.DB.batch(TABLAS.map(t => env.DB.prepare(t))); listas = true; return f(); } }
export default {
  async fetch(req, env) {
    const url = new URL(req.url), M = req.method;
    if (!url.pathname.startsWith('/api/')) return M === 'GET' || M === 'HEAD' ? pagina(req, env, url) : new Response(null, { status: 405 });
    try {
      const o = req.headers.get('origin'); if (o && M !== 'GET' && o !== url.origin) throw new Falla('origen', 403); // otras páginas no pueden escribir aquí
      const pet = { req, ip: direccion(req) }; await limite(env.LIMITE_VER, pet.ip); return await conTablas(env, () => api(pet, env, url));
    }
    catch (e) { if (e instanceof Falla) return json({ error: e.codigo }, e.estado); console.error(e); return json({ error: 'servidor' }, 500); }
  }
};
