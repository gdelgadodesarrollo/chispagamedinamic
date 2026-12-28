// El intento oficial del reto se confirma por trozos en el servicio: así recargar o cambiar de aparato lo continúa donde estaba, y no lo empieza otra vez.
import { PASOS_S } from './ordenes.js';
/** `cada`: segundos entre avisos. `espera`: cuánto juego se deja sin confirmar antes de parar. `salto`: lo máximo que admite el servicio de una vez. */
export const AVANCE = Object.freeze({ cada: 4, espera: 25 * PASOS_S, salto: 45 * PASOS_S });
/** `mandar(cuerpo)`: lo lleva al servicio. `alPerder(error)`: el servicio ya no acepta este camino. `desde`: { pasos, ordenes } ya confirmados. */
export function crearAvance({ mandar, alPerder, desde = { pasos: 0, ordenes: 0 } }) {
  const hecho = { ...desde }; let vuela = null, ultimo = 0, roto = false;
  /** Manda lo que falta. Si no hay red no pasa nada: se vuelve a intentar. */
  const ya = (p) => vuela || (roto || p.est.paso <= hecho.pasos ? Promise.resolve() : (vuela = (async () => {
    const pasos = p.est.paso, filas = p.registro.slice(hecho.ordenes).map((f) => [...f]), d = { desde: hecho.ordenes, filas, pasos, huella: p.huella() };
    try { await mandar(d); hecho.pasos = pasos; hecho.ordenes += filas.length; } catch (e) { if (e.codigo !== 'SIN_RED' && e.codigo !== 'DEMASIADO') { roto = true; alPerder(e); } } finally { vuela = null; }
  })()));
  return { ya, hecho, /** Se llama en cada fotograma. Devuelve true si hay que esperar a que vuelva la conexión. */ mira(p, ahora) { if (ahora - ultimo > AVANCE.cada) { ultimo = ahora; ya(p); } return roto || p.est.paso - hecho.pasos > AVANCE.espera; } };
}
