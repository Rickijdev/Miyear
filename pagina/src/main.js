// Interfaz: quien crea el cielo (A) lo personaliza y lo comparte; quien recibe el enlace (B) deja su estrella
import * as E from './escena.js'; import * as D from './datos.js'; import * as N from './nube.js'; import { CIELOS, LUGARES, VALLES, COLORES } from './cielos.js'; import { FORMAS, dibujar, limpiar } from './figuras.js'; import MINI from './miniaturas.json';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], cuerpo = document.body, movil = () => innerWidth < 720;
const el = (t, a = {}, ...h) => { const n = document.createElement(t); for (const k in a) k === 'on' ? Object.entries(a.on).forEach(([e, f]) => n.addEventListener(e, f)) : k in n && k !== 'list' && k !== 'form' ? (n[k] = a[k]) : n.setAttribute(k, a[k]); n.append(...h.filter(x => x != null)); return n; };
const copia = o => JSON.parse(JSON.stringify(o)), clon = o => D.sanear(copia(o));
let cfg = D.inicial(), modo = 'crear', visita = null, ejemplo = true, abierta = null, relojCarta = 0, pestana = 'personaje', tocada = null, abre = 0, hasta = 0, pidiendo = false, ropa = { chico: copia(D.PERSONAS.chico), chica: copia(D.PERSONAS.chica) };

// ---------------------------------------------------------------- opciones de personalizacion
const nombres = o => Object.entries(o).map(([k, v]) => [k, v.n || v]), color = o => Object.entries(o);
const PESTANAS = {
  personaje: { t: 'Personaje', g: [['base', 'p', 'Personaje', 'foto2', [['chico', 'Chico'], ['chica', 'Chica']]], ['piel', 'p', 'Piel', 'color', color(D.PIEL)], ['pelo', 'p', 'Peinado', 'foto', nombres(D.PEINADOS)], ['cpelo', 'p', 'Color de pelo', 'color', color(D.CABELLO)], ['cara', 'p', 'Expresión', 'foto', nombres(D.CARITAS)], ['casaca', 'p', 'Casaca', 'color', color(D.ROPA)], ['mochila', 'p', 'Mochila', 'color', color(D.BOLSO)], ['pantalon', 'p', 'Pantalón', 'color', color(D.TELA)], ['botas', 'p', 'Botas', 'color', color(D.CUERO)], ['extras', 'p', 'Accesorios', 'fotos', nombres(D.EXTRAS)], ['acento', 'p', 'Color de accesorios', 'color', color(D.ACENTO)], ['amigo', 'p', 'Compañía', 'chip', [['nadie', 'Nadie'], ['zorro', 'Zorro'], ['conejo', 'Conejo']]]] },
  cielo: { t: 'Cielo', g: [['tono', 'c', 'Tono del cielo', 'paisaje', nombres(CIELOS)], ['via', 'c', 'Vía Láctea', 'chip', [[0, 'Sin'], [.55, 'Suave'], [1, 'Normal'], [1.5, 'Intensa']]], ['luna', 'c', 'Luna', 'chip', [['sin', 'Sin luna'], ['creciente', 'Creciente'], ['llena', 'Llena']]], ['cant', 'c', 'Estrellas de fondo', 'chip', [[0, 'Pocas'], [1, 'Normales'], [2, 'Muchas']]], ['fugaz', 'c', 'Estrellas fugaces', 'chip', [[1, 'Sí'], [0, 'No']]]] },
  entorno: { t: 'Entorno', g: [['lugar', 'e', 'Paisaje', 'paisaje', nombres(LUGARES)], ['montes', 'e', 'En el horizonte', 'chip', [['suaves', 'Solo colinas'], ['picos', 'Cordillera nevada']]], ['valle', 'e', 'En el valle', 'chip', nombres(VALLES)], ['aire', 'e', 'En el aire', 'chip', [['nada', 'Nada'], ['luciernagas', 'Luciérnagas'], ['petalos', 'Pétalos'], ['hojas', 'Hojas'], ['nieve', 'Nieve']]], ['luces', 'e', 'Luces del pueblo', 'chip', [[1, 'Encendidas'], [0, 'Apagadas']]], ['calidad', 'g', 'Calidad gráfica en este equipo', 'chip', [['auto', 'Automática'], ['maxima', 'Máxima'], ['ligera', 'Ligera']]]] },
  estrellas: { t: 'Estrellas', g: [['forma', 's', 'Forma de las constelaciones', 'forma', nombres(FORMAS)], ['color', 's', 'Color', 'astro', [['mixto', 'Dorado y azul'], ...Object.entries(COLORES).map(([k, v]) => [k, v[0]]), ['arcoiris', 'Arcoíris']]], ['lineas', 's', 'Líneas entre estrellas', 'chip', [[1, 'Sí'], [0, 'No']]]] }
};
const PI = Math.PI, VISTAS = { personaje: () => ({ yaw: PI - .40, pitch: -.03, dist: movil() ? 3.6 : 3.0, alto: .02 }), cara: () => ({ yaw: PI - .30, pitch: .0, dist: movil() ? 2.3 : 2.0, alto: .30 }), pelo: () => ({ yaw: PI - .75, pitch: -.05, dist: movil() ? 2.5 : 2.2, alto: .30 }), espalda: () => ({ yaw: .55, pitch: -.05, dist: 3.0, alto: .02 }), cielo: () => ({ yaw: 0, pitch: .06, dist: E.FOTO.dist }), entorno: () => ({ yaw: 0, pitch: -.13, dist: 6.2 }), estrellas: () => ({ yaw: 0, pitch: .05, dist: E.FOTO.dist }) };
const vistaDe = k => ({ cara: 'cara', lentes: 'cara', pelo: 'pelo', cpelo: 'pelo', gorro: 'pelo', flor: 'pelo', audifonos: 'pelo', mochila: 'espalda', llavero: 'espalda', equipo: 'espalda' }[k] || (pestana === 'personaje' ? 'personaje' : pestana));
const enfocar = v => { if (tocada === v) return; tocada = v; E.mirar(VISTAS[v]()); };
const ajustes = { calidad: 'auto', ...(D.leer('ajustes') || {}) }, zona = g => g === 'g' ? ajustes : cfg[g];
const AP = { g: () => { E.calidadGrafica(ajustes.calidad); D.guardar('ajustes', ajustes); }, p: () => E.vestir(cfg.p), c: () => E.pintarCielo(cfg.c, cfg.e), e: () => { E.pintarLugar(cfg.e); E.pintarCielo(cfg.c, cfg.e); }, s: () => E.cieloBase(cfg.s, ejemplo) };
const aplicarTodo = () => { AP.p(); AP.e(); AP.s(); };
function elegir(gr, k, v) {
  if (gr === 'p' && k === 'base') { if (v === cfg.p.base) return; ropa[cfg.p.base] = cfg.p; cfg.p = copia(ropa[v]); } else if (k === 'extras') { const L = cfg.p.extras, i = L.indexOf(v); i >= 0 ? L.splice(i, 1) : L.push(v); if (i < 0) { const fuera = v === 'gorro' ? ['audifonos', 'flor'] : ['audifonos', 'flor'].includes(v) ? ['gorro'] : []; cfg.p.extras = L.filter(q => !fuera.includes(q)); } } else zona(gr)[k] = v;
  if (gr === 'g') { AP.g(); marcar(); return; }
  if (k === 'lugar') { const s = { valle: 'luciernagas', otono: 'hojas', nevado: 'nieve', cerezos: 'petalos', andes: 'nada' }; cfg.e.aire = s[v]; cfg.e.montes = 'suaves'; }
  if (k === 'tono') cfg.c.via = CIELOS[v].via ? 1 : 0; AP[gr](); enfocar(vistaDe(k === 'extras' ? v : k)); marcar(); if (modo === 'editar') D.guardar('mio', cfg);
}
const miniatura = (k, v) => MINI[k + '_' + v], astro = (forma, col, n = 88) => { const c = dibujar(forma, col === 'mixto' ? 'oro' : col === 'arcoiris' ? 'rosa' : col, n); c.setAttribute('aria-hidden', 'true'); return c; };
function opcion(gr, k, tipo, [v, n]) {
  const b = el('button', { type: 'button', className: 'op ' + tipo, title: n, on: { click: () => elegir(gr, k, v) } }); b.dataset.k = k; b.dataset.g = gr; b.valor = v;
  if (tipo === 'color') { b.style.setProperty('--c', v); b.setAttribute('aria-label', n); } else if (tipo === 'forma') b.append(astro(v, 'oro'), el('span', { textContent: n })); else if (tipo === 'astro') { b.setAttribute('aria-label', n); if (v === 'mixto') { b.append(astro('destello', 'oro', 64), astro('destello', 'azul', 64)); b.classList.add('dos'); } else if (v === 'arcoiris') { b.append(astro('destello', 'rosa', 64), astro('destello', 'menta', 64), astro('destello', 'azul', 64)); b.classList.add('dos'); } else b.append(astro('destello', v, 64)); }
  else if (tipo === 'chip') b.textContent = n; else { const u = miniatura(k, v); b.append(u ? el('img', { src: u, alt: '', draggable: false }) : el('i'), el('span', { textContent: n })); } return b;
}
function pintarPestana() {
  const c = $('#opciones'); c.replaceChildren(...PESTANAS[pestana].g.map(([k, gr, t, tipo, op]) => el('fieldset', {}, el('legend', { textContent: t }), el('div', { className: 'grupo ' + tipo }, ...op.map(o => opcion(gr, k, tipo, o)))))); c.scrollTop = 0; $$('#pestanas button').forEach(b => b.setAttribute('aria-selected', b.dataset.p === pestana)); marcar();
}
const marcar = () => $$('#opciones .op').forEach(b => { const x = zona(b.dataset.g)[b.dataset.k]; b.setAttribute('aria-pressed', Array.isArray(x) ? x.includes(b.valor) : x === b.valor); });
$('#pestanas').append(...Object.entries(PESTANAS).map(([k, p]) => { const b = el('button', { type: 'button', role: 'tab', textContent: p.t, on: { click: () => { pestana = k; pintarPestana(); enfocar(k); } } }); b.dataset.p = k; return b; }));
const dado = a => a[Math.floor(Math.random() * a.length)];
$('#azar').onclick = () => { for (const [k, gr, , tipo, op] of PESTANAS[pestana].g) { if (gr === 'g') continue; if (k === 'base') { const v = dado(op)[0]; if (v !== cfg.p.base) { ropa[cfg.p.base] = cfg.p; cfg.p = copia(ropa[v]); } } else if (k === 'extras') cfg.p.extras = dado([['equipo'], ['equipo', 'bufanda'], ['lentes'], ['gorro', 'bufanda'], ['audifonos'], ['flor', 'llavero'], ['lentes', 'llavero']]).slice(); else cfg[gr][k] = dado(op)[0]; } AP[PESTANAS[pestana].g[0][1]](); enfocar(pestana); marcar(); if (modo === 'editar') D.guardar('mio', cfg); };

// ---------------------------------------------------------------- pantallas
function encuadrar() { // deja al personaje centrado en el espacio libre
  const p = $('.panel.ver'), w = innerWidth, h = innerHeight; let x = 0, y = 0; if (p && !cuerpo.classList.contains('plegado')) movil() ? (y = Math.min(p.offsetHeight, h * .6) / 2 - 10) : (x = -(p.offsetWidth + 20) / 2); if (abierta) movil() ? (y = E.enPantalla(abierta)?.[1] > h * .4 ? h * .2 : 0) : (x += (carta.dataset.lado === 'der' ? 1 : -1) * Math.min(190, w * .12)); E.mostrarCaja(x, y);
}
function panel(id) { $$('.panel').forEach(p => { const v = p.id === id; p.hidden = !v; p.classList.toggle('ver', v); }); cuerpo.classList.remove('plegado'); cuerpo.classList.toggle('conPanel', !!id); encuadrar(); }
const plural = n => n === 1 ? '1 estrella' : n + ' estrellas', deQuien = n => n ? 'El cielo de ' + n : 'Un cielo para ti';
function cabecera(t, s) { $('#girar').hidden = !t; $('#titulo').textContent = t || ''; $('#sub').textContent = s || ''; $('#cab').hidden = !t; }
function barra(...b) { $('#barra').replaceChildren(...b.filter(Boolean).map(([t, f, c]) => el('button', { type: 'button', className: 'boton ' + (c || ''), textContent: t, on: { click: f } }))); $('#barra').hidden = !b.length; }
$('#girar').onclick = () => { const f = !E.girada(); E.mirar(f ? E.DEFRENTE : E.FOTO); rotulo(f); };
const rotulo = f => { $('#girar span').textContent = f ? 'Ver el paisaje' : 'Ver de frente'; $('#girar').setAttribute('aria-label', f ? 'Ver el paisaje' : 'Ver de frente'); };
const hash = h => { try { history.replaceState(null, '', (N.NUBE ? /^\/c\//.test(h) ? h : '/' : location.pathname) + location.search + (/^#/.test(h) ? h : '')); } catch { } };
const enNube = () => N.NUBE && !visita?.local; // los enlaces antiguos (#cielo=...) llevan todo dentro y no pasan por el servidor
const ocupar = (b, t) => { const o = b.textContent; b.disabled = true; b.textContent = t; return () => { b.disabled = false; b.textContent = o; }; }, fallo = (s, e) => { const n = $(s); n.textContent = e ? N.motivo(e) : ''; n.hidden = !e; };
function ir(m) {
  modo = m; cuerpo.dataset.modo = m; rotulo(false); cerrar(true); E.modoColocar(false); E.vaciar('borrador'); tocada = null; pista(); 
  if (m === 'crear' || m === 'editar') { ejemplo = m === 'crear'; $('#pTitulo').textContent = m === 'crear' ? 'Crea tu cielo' : 'Personaliza tu cielo'; $('#listoA').textContent = m === 'crear' ? 'Crear mi cielo' : 'Guardar'; $('#cero').hidden = m === 'crear'; $('#nombre').value = cfg.nombre; $('#eNombre').hidden = true; fallo('#eCrear'); cabecera(); barra(); pintarPestana(); reales(m === 'crear' ? [] : D.estrellasDe(cfg.id)); aplicarTodo(); panel('crear'); }
  if (m === 'mio') { ejemplo = false; const L = D.estrellasDe(cfg.id); reales(L); aplicarTodo(); panel(null); cuentaMia(); E.mirar(E.FOTO); barraMia(); hash(''); pista(L.length ? 'Toca una estrella para leer su mensaje' : ''); }
  if (m === 'amigo') { ejemplo = false; reales(visita.x); aplicarTodo(); panel(null); E.mirar(E.FOTO); cabecera(deQuien(cfg.nombre), cfg.nombre ? `${cfg.nombre} te invita a dejar una estrella en su cielo` : 'Te invitan a dejar una estrella en este cielo'); const mio = D.leer('mio'); barra(['Dejar mi estrella', () => ir('estrella'), 'principal'], mio ? ['Volver a mi cielo', volver] : ['Crear mi propio cielo', nuevoCielo]); }
  if (m === 'estrella') { cabecera(); barra(); nuevoBorrador(); panel('dejar'); paso(1); }
}
const cuentaMia = () => { const n = D.estrellasDe(cfg.id).length; cabecera(deQuien(cfg.nombre), n && cerrado() ? `${plural(n)} te ${n === 1 ? 'espera' : 'esperan'}. Podrás leer ${n === 1 ? 'su mensaje' : 'sus mensajes'} el ${cuando()}` : n ? (n === 1 ? '1 estrella de alguien que te quiere' : plural(n) + ' de las personas que te quieren') : 'Comparte tu enlace para recibir la primera estrella'); };
const cerrado = () => N.NUBE && abre > Date.now(), cuando = () => new Date(abre).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const llaveLista = () => !!(D.leer('llavesListas') || {})[cfg.id];
const barraMia = () => barra(['Compartir mi cielo', compartir, 'principal'], N.NUBE && N.llaveDe(cfg.id) ? ['Mi llave', guardarLlave, llaveLista() ? '' : 'falta'] : null, ['Personalizar', () => ir('editar')], [ejemplo ? 'Quitar ejemplos' : 'Ver con ejemplos', () => { ejemplo = !ejemplo; AP.s(); barraMia(); if (ejemplo) pista('Estos mensajes son de ejemplo'); }]);
const reales = L => { E.vaciar('reales'); L.forEach(m => E.ponerEstrella(m)); };
const volver = () => { visita = null; cfg = clon(D.leer('mio')); hash(''); ir('mio'); novedades(); }, nuevoCielo = () => { cfg = D.inicial(); ropa = { chico: copia(D.PERSONAS.chico), chica: copia(D.PERSONAS.chica) }; visita = null; hash(''); ir('crear'); E.mirar(E.FOTO); };
$('#nombre').oninput = e => { cfg.nombre = e.target.value.trim().slice(0, 24); $('#eNombre').hidden = true; };
$('#crear form').onsubmit = async e => {
  e.preventDefault(); if ($('#listoA').disabled) return; if (!cfg.nombre) { $('#eNombre').hidden = false; $('#nombre').focus(); return; } const nuevo = modo === 'crear';
  if (N.NUBE) { fallo('#eCrear'); const libre = ocupar($('#listoA'), nuevo ? 'Creando...' : 'Guardando...'); try { if (nuevo) { const o = await N.crear(cfg); cfg.id = o.id; N.recordar(o.id, o.llave); hasta = 0; } else await N.cambiar(cfg.id, N.llaveDe(cfg.id), cfg); } catch (x) { return fallo('#eCrear', x); } finally { libre(); } } else if (nuevo) cfg.id = D.nuevoId();
  D.guardar('mio', cfg); ir('mio'); if (nuevo) setTimeout(async () => { await compartir(); if (N.NUBE) luego = guardarLlave; }, E.calma ? 50 : 1100);
};
const dosToques = (b, texto, f) => { let t = 0; const o = b.textContent; b.onclick = () => { if (t) { clearTimeout(t); t = 0; b.textContent = o; f(); } else { b.textContent = texto; t = setTimeout(() => { t = 0; b.textContent = o; }, 3500); } }; };
dosToques($('#cero'), '¿Borrar tu cielo y sus mensajes? Toca otra vez', async () => { if (N.NUBE) try { await N.eliminar(cfg.id, N.llaveDe(cfg.id)); N.olvidar(cfg.id); } catch (x) { if (x.codigo !== 'no_existe') return fallo('#eCrear', x); } D.borrar('estrellas.' + cfg.id); D.borrar('mio'); nuevoCielo(); });
$$('.plegar').forEach(b => b.onclick = () => { cuerpo.classList.add('plegado'); encuadrar(); $('#desplegar').focus(); }); $('#desplegar').onclick = () => { cuerpo.classList.remove('plegado'); encuadrar(); };

// ---------------------------------------------------------------- compartir
async function hoja(tit, texto, enlace, mensaje, extra) {
  $('#hTit').textContent = tit; $('#hTxt').textContent = texto; $('#hUrl').value = enlace; $('#hNota').hidden = D.publica(); $('#hWa').href = 'https://wa.me/?text=' + encodeURIComponent(mensaje + ' ' + enlace); $('#hMas').hidden = !navigator.share; $('#hMas').onclick = () => navigator.share({ title: 'Un cielo para ti', text: mensaje, url: enlace }).then(() => anotar(), () => { });
  $('#hCopiar').textContent = 'Copiar enlace'; $('#hExtra').replaceChildren(...extra.map(([t, f]) => el('button', { type: 'button', className: 'boton', textContent: t, on: { click: () => { luego = null; $('#hoja').close(); f(); } } }))); if (!$('#hoja').open) $('#hoja').showModal(); $('#hCopiar').focus();
}
let esLlave = false, luego = null; // al crear un cielo: primero compartir y, al cerrar, guardar la llave
const anotar = () => { if (!esLlave) return; D.guardar('llavesListas', { ...(D.leer('llavesListas') || {}), [cfg.id]: 1 }); if (modo === 'mio') barraMia(); }; $('#hWa').addEventListener('click', anotar);
$('#hoja').addEventListener('close', () => { esLlave = false; const f = luego; luego = null; if (f && modo === 'mio' && !llaveLista()) setTimeout(f, 300); });
$('#hCopiar').onclick = async () => { const i = $('#hUrl'); let ok = false; try { await navigator.clipboard.writeText(i.value); ok = true; } catch { i.select(); try { ok = document.execCommand('copy'); } catch { } } if (ok) anotar(); $('#hCopiar').textContent = ok ? 'Enlace copiado' : 'Selecciona y copia el enlace'; };
$('#hCerrar').onclick = () => $('#hoja').close(); $('#hoja').addEventListener('click', e => { if (e.target === $('#hoja')) $('#hoja').close(); });
async function compartir() {
  const t = 'Creé un cielo y me gustaría que dejes tu estrella en él:'; if (!enNube()) { const u = await D.enlaceCielo(cfg); return hoja('Comparte tu cielo', 'Envía este enlace a las personas que quieres. Verán tu cielo y podrán dejarte una estrella.', u, t, [['Verlo como lo verán tus amigos', () => entrar(u.split('#')[1])]]); }
  hoja('Comparte tu cielo', 'Envía este enlace a las personas que quieres. Sus estrellas aparecerán aquí solas.', N.enlace(cfg.id), t, [['Verlo como mis amigos', () => visitar(cfg.id).catch(x => pista(N.motivo(x)))]]);
}
const guardarLlave = () => { hoja('Tu llave para volver', 'Este enlace es solo tuyo. Con él entras a tu cielo y lees tus mensajes desde cualquier teléfono o computadora. Envíatelo a ti por WhatsApp o guárdalo en tus notas: si lo pierdes, no hay otra forma de recuperarlo.', N.privado(cfg.id), 'Mi llave de Un cielo para ti. Es solo para mí, no compartir:', llaveLista() ? [] : [['Ya lo guardé', () => { esLlave = true; anotar(); esLlave = false; }]]); esLlave = true; };

// ---------------------------------------------------------------- dejar una estrella (B)
let bor = null, dib = 0; const EFECTOS = [['aros', 'Aros de luz'], ['polvo', 'Polvo de estrellas'], ['latido', 'Latido'], ['nada', 'Sin efecto']], TAM = [[0, 'Pequeña'], [1, 'Mediana'], [2, 'Grande']];
function nuevoBorrador() { bor = { id: D.nuevoId(), de: '', rel: '', msg: '', deseo: '', cielo: '', forma: 'corazon', color: 'rosa', tam: 1, efecto: 'aros', pos: E.lugarLibre(false), movida: false }; $('#dejar form').reset(); armarEstrella(); }
const quien = () => cfg.nombre || 'esta persona';
function armarEstrella() {
  const gr = (t, k, tipo, op, f) => el('fieldset', {}, el('legend', { textContent: t }), el('div', { className: 'grupo ' + tipo }, ...op.map(([v, n]) => { const b = el('button', { type: 'button', className: 'op ' + tipo, title: n, on: { click: () => { bor[k] = v; if (k === 'forma' && !bor.movida) bor.pos = E.lugarLibre(v === 'mensaje'); if (k === 'forma') alternar(); else if (k === 'color') tintar(); marcaB(); trazarBorrador(true); if (k === 'forma') mirarBorrador(); } } }); b.dataset.b = k; b.valor = v; f(b, v, n); return b; })));
  const c = $('#bEstrella'); const letras = el('i', { className: 'ab', textContent: 'Abc' });
  c.replaceChildren(gr('Forma', 'forma', 'forma', [...nombres(FORMAS), ['mensaje', 'Constelación']], (b, v, n) => { b.append(v === 'mensaje' ? letras : astro(v, bor.color), el('span', { textContent: n })); }),
    el('div', { id: 'campoCielo', className: 'campo' }, el('label', { htmlFor: 'fCielo', textContent: 'Tu mensaje, escrito con estrellas' }), el('textarea', { id: 'fCielo', rows: 2, maxLength: D.TOPE.cielo, placeholder: 'Gracias por este año', on: { input: e => { bor.cielo = e.target.value; pista(''); clearTimeout(dib); dib = setTimeout(() => trazarBorrador(true), 220); $('#cCielo').textContent = `${e.target.value.length} de ${D.TOPE.cielo}`; } } }), el('small', { id: 'cCielo', textContent: `0 de ${D.TOPE.cielo}` }), el('small', { textContent: 'Todos los que visiten este cielo podrán leerlo.' })),
    gr('Color', 'color', 'astro', Object.entries(COLORES).map(([k, v]) => [k, v[0]]), (b, v, n) => { b.setAttribute('aria-label', n); b.append(astro('destello', v, 64)); }), gr('Tamaño', 'tam', 'chip', TAM, (b, v, n) => { b.textContent = n; }), Object.assign(gr('Efecto', 'efecto', 'chip', EFECTOS, (b, v, n) => { b.textContent = n; }), { id: 'gEfecto' }));
  alternar(); marcaB(); tintar(); trazarBorrador(); mirarBorrador();
}
const alternar = () => { const m = bor.forma === 'mensaje'; $('#campoCielo').hidden = !m; $('#gEfecto').hidden = m; $('#pLugar').textContent = m ? 'Toca el cielo para mover tu constelación.' : 'Toca el cielo para mover tu estrella.'; }, marcaB = () => $$('#bEstrella .op').forEach(b => b.setAttribute('aria-pressed', bor[b.dataset.b] === b.valor)), tintar = () => $$('#bEstrella .op.forma').forEach(b => { if (b.valor !== 'mensaje') b.firstChild.replaceWith(astro(b.valor, bor.color)); });
let eB = null; const trazarBorrador = () => { E.vaciar('borrador'); const m = D.sanearEstrella({ ...bor, cielo: limpiar(bor.cielo) ? bor.cielo : 'Tu mensaje aquí' }); if (m.forma === 'mensaje') m.pos[1] = Math.max(m.pos[1], 7); eB = E.ponerEstrella(m, 'borrador'); };
const mirarBorrador = () => { const a = bor.pos[0] * PI / 180, L = bor.forma === 'mensaje'; E.mirar({ yaw: -a * (L ? movil() ? 1 : .8 : .55), pitch: Math.max(E.FOTO.pitch, (bor.pos[1] - (L && movil() ? 9 : 13)) * PI / 180), dist: E.FOTO.dist }); if (Math.abs(bor.pos[0]) > 45) E.mirar({ yaw: -a, pitch: 0, dist: E.FOTO.dist }); };
E.oir.cielo = a => { if (modo !== 'estrella') return; bor.pos = [Math.round(a[0] * 10) / 10, Math.round(Math.min(70, Math.max(bor.forma === 'mensaje' ? 7 : 3, a[1])) * 10) / 10]; bor.movida = true; trazarBorrador(); };
function paso(n) { $('#dejar').dataset.paso = n; fallo('#eEnvio'); $('#dTitulo').textContent = n === 1 ? 'Diseña tu estrella' : 'Escribe tu mensaje'; $('#bAtras').textContent = n === 1 ? 'Cancelar' : 'Atrás'; $('#bSig').textContent = n === 1 ? 'Continuar' : 'Enviar mi estrella'; E.modoColocar(n === 1); $('#dejar .cuerpo').scrollTop = 0; $('#lMsg').textContent = `¿Por qué fue importante ${quien()} este año?`; $('#privada').textContent = `Solo ${cfg.nombre || 'su dueño'} podrá leer tu mensaje. Los demás verán tu estrella y tu nombre.`; $('#lDeseo').textContent = `Tu deseo para ${quien()} en el próximo año`; if (n === 2) { if (bor.forma === 'mensaje' && !$('#fMsg').value) $('#fMsg').value = bor.cielo; if (!movil()) $('#fDe').focus(); } requestAnimationFrame(encuadrar); }
$('#fDe').oninput = () => { $('#eDe').hidden = true; }; $('#fMsg').oninput = () => { $('#eMsg').hidden = true; };
$('#bAtras').onclick = () => $('#dejar').dataset.paso === '2' ? paso(1) : ir('amigo');
$('#dejar form').onsubmit = async e => {
  e.preventDefault(); if ($('#dejar').dataset.paso === '1') { if (bor.forma === 'mensaje' && !limpiar(bor.cielo)) { $('#fCielo').focus(); pista('Escribe el mensaje que formarán las estrellas'); return; } return paso(2); }
  Object.assign(bor, { de: $('#fDe').value.trim(), rel: $('#fRel').value.trim(), msg: $('#fMsg').value.trim(), deseo: $('#fDeseo').value.trim() }); const f = [['#fDe', bor.de], ['#fMsg', bor.msg]].find(q => !q[1]); $('#eDe').hidden = !!bor.de; $('#eMsg').hidden = !!bor.msg; if (f) { $(f[0]).focus(); return; }
  const m = D.sanearEstrella(bor), nube = enNube(); if (m.forma === 'mensaje') m.pos[1] = Math.max(m.pos[1], 7);
  if (nube) { if ($('#bSig').disabled) return; fallo('#eEnvio'); const libre = ocupar($('#bSig'), 'Enviando...'), a = $('#bAtras'); a.disabled = true; try { abre = (await N.dejar(cfg.id, m)).abre; } catch (x) { return fallo('#eEnvio', x); } finally { libre(); a.disabled = false; } } else D.sumar(cfg.id, m);
  visita.x.push(m); const u = nube ? '' : await D.enlaceEstrella(cfg, m); modo = 'enviada'; cuerpo.dataset.modo = modo; E.modoColocar(false); E.vaciar('borrador'); panel(null); const s = E.ponerEstrella(m); mirarBorrador(); E.festejar(s, 'sube'); cabecera('Tu estrella ya brilla', `en ${cfg.nombre ? 'el cielo de ' + cfg.nombre : 'este cielo'}${!nube ? '' : cerrado() ? `. Podrá leerla el ${cuando()}` : ', donde ya puede leer tu mensaje'}`);
  if (nube) return barra(D.leer('mio') ? ['Volver a mi cielo', volver, 'principal'] : ['Crear mi propio cielo', nuevoCielo, 'principal'], ['Dejar otra estrella', () => ir('estrella')]);
  const abrirHoja = () => hoja('Envía tu estrella a ' + quien(), `Falta un paso: manda este enlace a ${quien()}. Al abrirlo, tu estrella aparecerá en su cielo.`, u, 'Te dejé una estrella en tu cielo. Ábrela aquí:', D.leer('mio') ? [['Volver a mi cielo', volver]] : [['Crear mi propio cielo', nuevoCielo]]); barra(['Enviar enlace a ' + quien(), abrirHoja, 'principal'], ['Dejar otra estrella', () => ir('estrella')], D.leer('mio') ? ['Volver a mi cielo', volver] : ['Crear mi propio cielo', nuevoCielo]); setTimeout(abrirHoja, E.calma ? 60 : m.forma === 'mensaje' ? 4600 : 2600);
};

// ---------------------------------------------------------------- tarjeta con el mensaje
const carta = $('#carta'); let previa = null;
function abrir(e, mover) {
  if (e.msg.oculto) { if (modo === 'mio' && cerrado()) { E.seleccionar(e); clearTimeout(relojCarta); relojCarta = setTimeout(() => E.seleccionar(null), 1800); return pista(`La estrella de ${e.msg.de} se abre el ${cuando()}`, 3600); } E.seleccionar(e); clearTimeout(relojCarta); relojCarta = setTimeout(() => E.seleccionar(null), 1800); pista(e.msg.de ? `La estrella de ${e.msg.de}. Solo ${cfg.nombre || 'su dueño'} puede leerla.` : 'Este mensaje es privado', 3200); return; }
  clearTimeout(relojCarta); carta.classList.remove('ver'); previa = document.activeElement; abierta = e; pista(''); const panelIzq = $('.panel.ver') && !movil(); carta.dataset.lado = E.seleccionar(e, { mover, lado: panelIzq ? 'der' : null }) || 'der'; E.festejar(e, 'baja'); encuadrar(); cuerpo.classList.add('leyendo');
  relojCarta = setTimeout(() => { const m = e.msg, L = E.conMensaje(), real = e.capa === 'reales'; $('#de').textContent = m.de; $('#rel').textContent = m.rel; $('#rel').hidden = !m.rel; $('#msg').textContent = m.msg; $('#deseo').textContent = m.deseo; $('.deseo').hidden = !m.deseo; $('#sello').replaceChildren(astro(m.forma && m.forma !== 'mensaje' ? m.forma : real ? 'destello' : cfg.s.forma, real ? m.color : 'oro', 120)); $('#etiqueta').hidden = real; $('#quitar').hidden = !(real && modo === 'mio'); $('#n').textContent = `${L.findIndex(q => q.msg === m) + 1} de ${L.length}`; carta.scrollTop = 0; carta.hidden = false; void carta.offsetWidth; carta.classList.add('ver'); $('#cerrar').focus({ preventScroll: true }); }, E.calma ? 60 : e.figura ? 1300 : 980);
}
function cerrar(ya) { clearTimeout(relojCarta); if (abierta || !carta.hidden) { abierta = null; E.seleccionar(null); carta.classList.remove('ver'); ya === true ? carta.hidden = true : setTimeout(() => { if (!abierta) carta.hidden = true; }, 380); encuadrar(); if (carta.contains(document.activeElement)) $('#escena').focus({ preventScroll: true }); } cuerpo.classList.remove('leyendo'); }
const saltar = d => { const L = E.conMensaje(), i = L.findIndex(q => q.msg === abierta?.msg); if (L.length) abrir(L[(i + d + L.length) % L.length], true); };
$('#cerrar').onclick = cerrar; $('#sig').onclick = () => saltar(1); $('#ant').onclick = () => saltar(-1); dosToques($('#quitar'), 'Toca otra vez para quitarla', async () => { const m = abierta.msg; if (N.NUBE) try { await N.quitar(cfg.id, N.llaveDe(cfg.id), m.id); } catch (x) { return pista(N.motivo(x)); } cerrar(true); D.quitar(cfg.id, m.id); reales(D.estrellasDe(cfg.id)); cuentaMia(); });
E.oir.estrella = e => { if (modo !== 'estrella') abrir(e); }; E.oir.vacio = () => { if (abierta) cerrar(); }; addEventListener('keydown', e => { if (e.key === 'Escape' && abierta) cerrar(); });

// ---------------------------------------------------------------- avisos
let relojPista = 0; function pista(t, ms = 6000) { const p = $('#pista'); clearTimeout(relojPista); if (!t) { p.classList.remove('ver'); return; } p.textContent = t; p.classList.add('ver'); relojPista = setTimeout(() => p.classList.remove('ver'), ms); }
E.oir.gesto = () => { if (modo !== 'amigo') $('#pista').classList.remove('ver'); tocada = null; rotulo(E.girada()); };

// ---------------------------------------------------------------- entrada: segun el enlace
// el cielo de otra persona (o el propio, visto como lo ven los amigos)
async function visitar(id) { const r = await N.traer(id); abre = r.abre; visita = { x: r.estrellas.map(D.sanearEstrella) }; cfg = D.sanear(r.cielo); hash('/c/' + id); ir('amigo'); }
// el propio: el servidor manda y el navegador guarda una copia. Devuelve las estrellas que no estaban
async function traerMio(id) { const vistas = new Map(D.estrellasDe(id).map(m => [m.id, m.oculto])), r = await N.traer(id, N.llaveDe(id)), L = r.estrellas.map(D.sanearEstrella); abre = r.abre; hasta = r.hasta; cfg = D.sanear(r.cielo); visita = null; D.guardar('mio', cfg); D.guardar('estrellas.' + id, L); return L.filter(m => !vistas.has(m.id) || (vistas.get(m.id) && !m.oculto)); }
function celebrar(L) { if (!L.length) return; const u = L[L.length - 1], e = E.conMensaje().find(q => q.msg.id === u.id); if (!e) return; E.festejar(e, 'llega'); if (!abierta && !E.enPantalla(e)) E.seleccionar(e, { mover: true }); if (!abierta) pista(L.length > 1 ? `Llegaron ${L.length} estrellas nuevas` : `Llegó una estrella de ${u.de}. ${cerrado() ? 'Podrás leerla el ' + cuando() : 'Tócala para leerla.'}`, 9000); }
async function abrirMio(id) { const nuevas = await traerMio(id); ir('mio'); celebrar(nuevas); }
async function novedades() { // mientras el dueño mira su cielo, las estrellas llegan solas
  if (!N.NUBE || modo !== 'mio' || pidiendo || document.hidden) return; const id = cfg.id, k = N.llaveDe(id); if (!k) return; pidiendo = true;
  try { const antes = D.estrellasDe(id).some(m => m.oculto), r = await N.traer(id, k, hasta); if (modo !== 'mio' || cfg.id !== id) return; abre = r.abre; if (antes && !cerrado()) { if (!abierta) await abrirMio(id); return; } hasta = r.hasta; const L = r.estrellas.map(D.sanearEstrella).filter(m => D.sumar(id, m)); L.forEach(m => E.ponerEstrella(m)); if (L.length) { cuentaMia(); celebrar(L); } } catch { } finally { pidiendo = false; }
}
if (N.NUBE) { setInterval(novedades, 30000); document.addEventListener('visibilitychange', novedades); }
async function entrarNube() { // segun la direccion: /c/ID es el cielo de alguien, /mio#ID.LLAVE el enlace privado del dueño
  const [, priv, k] = /^#([a-z0-9]{4,12})\.([a-z0-9]{20,64})$/.exec(location.hash) || [], id = /^\/c\/([a-z0-9]{4,12})\/?$/.exec(location.pathname)?.[1];
  if (priv) { const antes = N.llaveDe(priv); N.recordar(priv, k); try { await abrirMio(priv); return; } catch (x) { if (x.codigo !== 'red') antes ? N.recordar(priv, antes) : N.olvidar(priv); inicio(); pista(N.motivo(x), 9000); return; } }
  if (id) try { return await (N.llaveDe(id) ? abrirMio(id) : visitar(id)); } catch (x) { if (x.codigo === 'red') throw x; if (x.codigo === 'no_existe' && D.leer('mio')?.id === id) { D.borrar('mio'); D.borrar('estrellas.' + id); } N.olvidar(id); inicio(); pista(N.motivo(x), 9000); return; }
  const mio = D.leer('mio'); if (!mio) return ir('crear');
  if (N.llaveDe(mio.id)) try { return await abrirMio(mio.id); } catch (x) { if (x.codigo === 'no_existe') { D.borrar('mio'); D.borrar('estrellas.' + mio.id); return ir('crear'); } cfg = clon(mio); ir('mio'); return pista(N.motivo(x), 8000); }
  try { const o = await N.crear(clon(mio), D.estrellasDe(mio.id)); N.recordar(o.id, o.llave); D.guardar('antes', mio.id); await abrirMio(o.id); } catch (x) { cfg = clon(mio); ir('mio'); pista(N.motivo(x), 8000); } // cielo creado antes de tener servidor: se sube
}
const inicio = () => { const mio = D.leer('mio'); hash(''); if (mio) { cfg = clon(mio); ir('mio'); } else ir('crear'); };
async function entrar(h) {
  if (N.NUBE && !/^#?(cielo|estrella)=/.test(h || '')) return entrarNube();
  const [, tipo, dato] = /^#?(cielo|estrella)=(.+)$/.exec(h || '') || [];
  if (tipo) try {
    const o = await D.decodificar(dato), c = D.sanear(o); if (!c.id) throw 0;
    if (tipo === 'cielo') { visita = { local: true, x: (Array.isArray(o.x) ? o.x : []).slice(0, 40).map(D.sanearEstrella) }; for (const m of D.estrellasDe(c.id)) if (!visita.x.some(q => q.id === m.id)) visita.x.push({ ...m, oculto: 1 }); cfg = c; hash('#cielo=' + dato); return ir('amigo'); }
    const m = D.sanearEstrella(o.m); if (N.NUBE) { const y = D.leer('mio'); if (!y) { D.guardar('mio', c); D.sumar(c.id, m); hash(''); return entrarNube(); } if (y.id === c.id || D.leer('antes') === c.id) { if (N.llaveDe(y.id)) await N.dejar(y.id, m); else D.sumar(y.id, m); hash(''); return entrarNube(); } }
    const mio = D.leer('mio'); if (!mio || mio.id !== c.id) { if (!mio) D.guardar('mio', c); else { visita = { local: true, x: [] }; } } cfg = mio && mio.id === c.id ? clon(mio) : c; const nueva = D.sumar(cfg.id, m); if (mio && mio.id !== c.id) { visita.x = D.estrellasDe(c.id).map(q => ({ ...q, oculto: 1 })); ir('amigo'); return; } ir('mio'); const e = E.conMensaje().find(q => q.msg.id === m.id); if (e && (nueva || E.TEST)) { E.festejar(e, 'llega'); if (!E.enPantalla(e)) E.seleccionar(e, { mover: true }); pista(`Llegó una estrella de ${m.de}. Tócala para leerla.`, 9000); } return;
  } catch { pista('Ese enlace está incompleto. Pide que te lo envíen otra vez.', 8000); }
  const mio = D.leer('mio'); if (mio) { cfg = clon(mio); return ir('mio'); } ir('crear');
}
addEventListener('hashchange', () => entrar(location.hash).catch(x => pista(N.motivo(x), 8000))); addEventListener('resize', () => requestAnimationFrame(encuadrar)); $$('.panel').forEach(p => p.addEventListener('animationend', encuadrar));
if (E.TEST) window.__t = { novedades, vias: Object.fromEntries(Object.entries(CIELOS).map(([k, v]) => [k, v.via ? 1 : 0])), E, D, get cfg() { return cfg; }, set cfg(v) { cfg = v; }, aplicarTodo, ir, entrar, abrir, elegir, get bor() { return bor; }, get modo() { return modo; }, paso: n => { for (let i = 0; i < n; i++) E.cuadro(.033); E.dibujarEscena(); }, enfocar, encuadrar, tab: k => { pestana = k; pintarPestana(); } };
E.calidadGrafica(['auto', 'maxima', 'ligera'].includes(ajustes.calidad) ? ajustes.calidad : 'auto');
entrar(location.hash).then(() => E.arrancar(), e => window.__fallo ? window.__fallo(N.motivo(e)) : E.arrancar());
