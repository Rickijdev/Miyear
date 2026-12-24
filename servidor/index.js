// Servidor de "El cielo de tu 2026": guarda cielos y estrellas en D1.
// El dueño no tiene contraseña: al crear su cielo recibe una llave secreta. Aquí solo se guarda su huella (SHA-256).
import { sanear, sanearEstrella } from '../pagina/src/datos.js';

const TOPE_ESTRELLAS = 200, TOPE_CUERPO = 60_000;
const TABLAS = [
  'CREATE TABLE IF NOT EXISTS cielos (id TEXT PRIMARY KEY, llave TEXT NOT NULL, cfg TEXT NOT NULL, creado INTEGER NOT NULL, cambiado INTEGER NOT NULL) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS estrellas (n INTEGER PRIMARY KEY AUTOINCREMENT, cielo TEXT NOT NULL, id TEXT NOT NULL, datos TEXT NOT NULL, creado INTEGER NOT NULL)',
  'CREATE UNIQUE INDEX IF NOT EXISTS estrella_unica ON estrellas (cielo, id)',
  'CREATE INDEX IF NOT EXISTS estrellas_orden ON estrellas (cielo, n)'
];
class Falla extends Error { constructor(codigo, estado) { super(codigo); this.codigo = codigo; this.estado = estado; } }
const json = (x, estado = 200) => Response.json(x, { status: estado, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789'; // 31 signos, sin los que se confunden (i, l, o, 0, 1)
const azar = n => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += LETRAS[b % 31]; return s; };
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

async function cuerpo(req) {
  const t = await req.text(); if (t.length > TOPE_CUERPO) throw new Falla('muy_grande', 413);
  try { const o = JSON.parse(t); if (o && typeof o === 'object') return o; } catch { } throw new Falla('datos', 400);
}
async function limite(regla, req) { if (!regla) return; const { success } = await regla.limit({ key: req.headers.get('cf-connecting-ip') || 'local' }); if (!success) throw new Falla('despacio', 429); }
async function buscar(env, id) { const c = await env.DB.prepare('SELECT id, llave, cfg FROM cielos WHERE id = ?').bind(id).first(); if (!c) throw new Falla('no_existe', 404); return c; }
async function esDueno(req, cielo) { const k = /^Bearer ([a-z0-9]{20,64})$/.exec(req.headers.get('authorization') || ''); return !!k && await huella(k[1]) === cielo.llave; }
async function soloDueno(req, cielo) { if (!await esDueno(req, cielo)) throw new Falla('llave', 403); }

// Lo que ve quien no es el dueño (o el dueño antes de la fecha): la estrella, sin su mensaje
const tapar = m => ({ id: m.id, forma: m.forma, color: m.color, tam: m.tam, efecto: m.efecto, pos: m.pos, cielo: m.cielo, de: m.de, oculto: 1 });
function limpia(x) { const m = sanearEstrella(x); delete m.oculto; m.id = m.id.replace(/[^a-z0-9]/gi, ''); if (m.id.length < 4) m.id = azar(8); for (const k of ['de', 'rel', 'msg', 'deseo', 'cielo']) m[k] = m[k].trim(); if (!m.de || !m.msg) throw new Falla('faltan_datos', 400); if (m.forma === 'mensaje' && !m.cielo) throw new Falla('faltan_datos', 400); return m; }
const meter = (env, cielo, m) => env.DB.prepare('INSERT INTO estrellas (cielo, id, datos, creado) VALUES (?, ?, ?, ?) ON CONFLICT (cielo, id) DO NOTHING').bind(cielo, m.id, JSON.stringify(m), Date.now());
const guardada = cfg => { const { id, ...c } = sanear(cfg); c.nombre = c.nombre.trim(); if (!c.nombre) throw new Falla('faltan_datos', 400); return JSON.stringify(c); };

async function api(req, env, url) {
  const [, , cosa, id, sub, eid] = url.pathname.split('/'), M = req.method, abre = Date.parse(env.ABRE || '') || 0;
  if (cosa !== 'cielos') throw new Falla('ruta', 404);
  if (!id) { // crear un cielo
    if (M !== 'POST') throw new Falla('ruta', 405); await limite(env.LIMITE_CREAR, req);
    const o = await cuerpo(req), cfg = guardada(o.cielo), E = (Array.isArray(o.estrellas) ? o.estrellas : []).slice(0, 60).map(limpia), nuevo = azar(10), llave = azar(32), t = Date.now();
    await env.DB.batch([env.DB.prepare('INSERT INTO cielos (id, llave, cfg, creado, cambiado) VALUES (?, ?, ?, ?, ?)').bind(nuevo, await huella(llave), cfg, t, t), ...E.map(m => meter(env, nuevo, m))]);
    return json({ id: nuevo, llave }, 201);
  }
  if (!/^[a-z0-9]{4,12}$/.test(id)) throw new Falla('no_existe', 404);
  const c = await buscar(env, id);
  if (!sub) {
    if (M === 'GET') { // ?desde=N trae solo las que llegaron después
      const desde = Math.max(0, parseInt(url.searchParams.get('desde')) || 0), dueno = await esDueno(req, c); if (req.headers.has('authorization') && !dueno) throw new Falla('llave', 403);
      const { results } = await env.DB.prepare('SELECT n, datos FROM estrellas WHERE cielo = ? AND n > ? ORDER BY n LIMIT ?').bind(id, desde, TOPE_ESTRELLAS).all(), leer = dueno && Date.now() >= abre;
      return json({ cielo: { ...JSON.parse(c.cfg), id }, dueno, abre, estrellas: results.map(r => leer ? JSON.parse(r.datos) : tapar(JSON.parse(r.datos))), hasta: results.length ? results[results.length - 1].n : desde });
    }
    if (M === 'PUT') { await soloDueno(req, c); await env.DB.prepare('UPDATE cielos SET cfg = ?, cambiado = ? WHERE id = ?').bind(guardada((await cuerpo(req)).cielo), Date.now(), id).run(); return json({ ok: true }); }
    if (M === 'DELETE') { await soloDueno(req, c); await env.DB.batch([env.DB.prepare('DELETE FROM estrellas WHERE cielo = ?').bind(id), env.DB.prepare('DELETE FROM cielos WHERE id = ?').bind(id)]); return json({ ok: true }); }
  }
  if (sub === 'estrellas') {
    if (M === 'POST' && !eid) { // dejar una estrella: repetir el envío no la duplica
      await limite(env.LIMITE_DEJAR, req); const m = limpia((await cuerpo(req)).estrella);
      if (await env.DB.prepare('SELECT COUNT(*) AS t FROM estrellas WHERE cielo = ?').bind(id).first('t') >= TOPE_ESTRELLAS) throw new Falla('lleno', 409);
      await meter(env, id, m).run(); return json({ ok: true, id: m.id, abre }, 201);
    }
    if (M === 'DELETE' && eid) { await soloDueno(req, c); await env.DB.prepare('DELETE FROM estrellas WHERE cielo = ? AND id = ?').bind(id, eid).run(); return json({ ok: true }); }
  }
  throw new Falla('ruta', 405);
}

// La página de un cielo lleva el nombre de su dueño en la vista previa de WhatsApp
async function pagina(req, env, url) {
  const r = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: req.headers })); if (!r.body) return r;
  const id = url.pathname.split('/')[2] || ''; let nombre = '';
  if (/^[a-z0-9]{4,12}$/.test(id)) try { nombre = JSON.parse((await buscar(env, id)).cfg).nombre; } catch { }
  const titulo = nombre ? 'El cielo de ' + nombre : 'El cielo de tu 2026', texto = nombre ? `${nombre} te invita a dejar una estrella con un mensaje en su cielo.` : 'Crea tu cielo y deja que las personas que te acompañaron este año pongan su estrella.', pon = v => ({ element: e => e.setAttribute('content', v) });
  const s = new HTMLRewriter().on('title', { element: e => e.setInnerContent(titulo) }).on('#cargaT', { element: e => { if (nombre) e.setInnerContent(titulo); } }).on('meta[property="og:title"]', pon(titulo)).on('meta[property="og:description"]', pon(texto)).on('meta[name="description"]', pon(texto)).on('meta[property="og:url"]', pon(url.origin + url.pathname)).on('meta[property="og:image"]', pon(url.origin + '/vista.jpg')).transform(r), h = new Headers(s.headers);
  h.set('Cache-Control', 'no-store'); h.delete('etag'); h.set('X-Robots-Tag', 'noindex'); h.set('X-Content-Type-Options', 'nosniff'); h.set('Referrer-Policy', 'strict-origin-when-cross-origin'); return new Response(s.body, { status: 200, headers: h });
}

let listas = false; // la primera vez que falta una tabla, se crean y se repite la petición
async function conTablas(env, f) { try { return await f(); } catch (e) { if (listas || !/no such table/i.test(String(e?.message) + String(e?.cause?.message))) throw e; await env.DB.batch(TABLAS.map(t => env.DB.prepare(t))); listas = true; return f(); } }
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return pagina(req, env, url);
    try { const copia = req.body ? await req.text() : null; return await conTablas(env, () => api(copia === null ? req : new Request(req.url, { method: req.method, headers: req.headers, body: copia }), env, url)); }
    catch (e) { if (e instanceof Falla) return json({ error: e.codigo }, e.estado); console.error(e); return json({ error: 'servidor' }, 500); }
  }
};
