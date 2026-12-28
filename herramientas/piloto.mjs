// Un jugador simulado que juega solo con órdenes, como el teclado: sus partidas se pueden grabar y repetir.
import { alguien, mover, PLANES, APERTURAS } from './jugadores.mjs'; import { cuantizar, PASO } from '../juego/ordenes.js';
/** Devuelve piloto(partida): hay que llamarlo antes de cada paso. `cambia` ajusta su manera de ser. */
export function crearPiloto(plan, semilla, nivel, cambia = {}) {
  let b = null, de = null, i = 0; const o = { ...alguien(semilla), ...cambia }, cual = APERTURAS[plan] ? 'abre: ' + plan : plan; if (PLANES[cual]) { o.receta = PLANES[cual](nivel); o.recluta = 99; }
  return (p) => {
    if (de !== p) { de = p; const espia = Object.create(p, { pulso: { value: () => p.ordenar('PULSO') }, meteoro: { value: () => p.ordenar('HABILIDAD') }, tomar: { value: (k) => p.ordenar('CARTA', [k]) }, elegirRama: { value: (id, r) => p.ordenar('RAMA', [id, r]) } }); b = mover(espia, o, semilla); }
    if (i++ % 2) return; const q = cuantizar(b(PASO * 2)), m = p.mandos[0]; if (Math.round(m.x * 16) !== q[0] || Math.round(m.z * 16) !== q[1]) p.ordenar('MUEVE', q);
  };
}
