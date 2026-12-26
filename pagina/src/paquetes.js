// Modelos que pueden llegar después de entrar. En el archivo único ya vienen todos dentro
import PZ from './piezas.js'; import RISCOS from './riscos.js'; import { gruposDe } from './grupos.js';
const bajar = window.__paq, listos = new Set(); export { PZ };
export const faltan = p => bajar ? gruposDe(p).filter(g => !listos.has(g) && window.__paqs.includes(g)) : [];
const traer = g => bajar(g).then(o => { Object.assign(PZ, o); listos.add(g); });
export const traerPiezas = L => Promise.all(L.map(traer));
export const traerRiscos = () => RISCOS ? Promise.resolve(RISCOS) : bajar('riscos').then(o => o.riscos);
let todo = null; export const traerTodo = () => todo ||= (async () => { for (const g of bajar ? window.__paqs : []) if (!listos.has(g) && !/^(base|riscos)$/.test(g)) await traer(g); })().catch(() => { todo = null; }); // de a uno, para no estorbar
