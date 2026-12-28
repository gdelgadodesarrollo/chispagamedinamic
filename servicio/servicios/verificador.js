import { Worker } from 'node:worker_threads';
import { LIMITES } from '../config.js'; import { regla } from '../errores.js';
/** Un hilo que comprueba de una en una. Si una tarda demasiado, se corta y se empieza con otro hilo. */
export function crearVerificador() {
  let hilo = null, cola = Promise.resolve(), n = 0, vivo = true; const abrir = () => { hilo = new Worker(new URL('../obrero.js', import.meta.url)); hilo.unref(); return hilo; };
  const una = (tipo, datos) => new Promise((si, no) => { const h = hilo || abrir(), id = ++n, fin = (f) => { clearTimeout(corta); h.off('message', llega); h.off('error', falla); f(); }, llega = (m) => { if (m.id === id) fin(() => (m.mal ? no(regla(m.mal)) : si(m))); }, falla = () => { hilo = null; fin(() => no(regla('No se puede reproducir'))); }, corta = setTimeout(() => { hilo = null; h.terminate(); fin(() => no(regla('La partida es demasiado larga para comprobarla'))); }, LIMITES.verificar); h.on('message', llega); h.on('error', falla); h.postMessage({ id, tipo, datos }); });
  return { comprobar(tipo, datos) { if (!vivo) return Promise.reject(regla('El servicio se está cerrando')); const r = cola.then(() => una(tipo, datos)); cola = r.catch(() => {}); return r; }, cerrar() { vivo = false; return hilo?.terminate(); } };
}
