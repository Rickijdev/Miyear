// Qué equipo está dibujando la escena
export const TACTIL = matchMedia('(pointer:coarse)').matches, CELULAR = TACTIL && Math.min(screen.width, screen.height) < 600;
const n = navigator, FLOJO = CELULAR && ((n.deviceMemory || 8) <= 3 || (n.hardwareConcurrency || 8) <= 4);
// la calidad que este equipo aguantó la vez pasada, para empezar directo con ella
export const recordado = (() => { try { const o = JSON.parse(localStorage.getItem('cielo.equipo')); if (o && o.c >= .5 && o.c <= 1 && Date.now() - o.d < 12096e5) return o; } catch { } return { c: FLOJO ? .8 : 1, a: 1 }; })();
export const recordar = (c, a) => { try { localStorage.setItem('cielo.equipo', JSON.stringify({ c, a, d: Date.now() })); } catch { } };
