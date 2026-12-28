// Una partida como lista de órdenes: con la definición y las órdenes sale otra vez exactamente igual.
import { crearPartida, FASE } from './nucleo.js';
import { filaValida } from './ordenes.js';
import { DOCUMENTOS, valida } from './esquemas.js';
/** Cambia al tocar cualquier regla que altere una partida: las repeticiones de otra versión se conservan, pero no se vuelven a simular. */
export const REGLAMENTO = '2.0';
/** Lo necesario para repetirla desde el principio. */
export const grabar = (p) => { const g = p.capturar(); return { v: 1, reglas: REGLAMENTO, indice: g.indice, semilla: g.semilla, dificultad: p.inicial, crea: g.crea, filas: p.registro.map((f) => [...f]), pasos: p.est.paso, huella: p.huella(), fase: p.est.fase }; };
/** ¿Se puede abrir? Devuelve '' o el motivo. */
export function revisar(r) { const mal = valida(DOCUMENTOS.REPETICION, r); if (mal) return 'El archivo está dañado: ' + mal; if (r.reglas !== REGLAMENTO) return `Es de otra versión del juego (${r.reglas})`; let paso = 0, n = 0; for (const f of r.filas) { if (!filaValida(f) || f[0] < paso || f[1] !== n + 1) return 'El archivo tiene órdenes que no son válidas'; paso = f[0]; n = f[1]; } return ''; }
/** Vuelve a jugarla paso a paso: { p, dar(), acabo() }. */
export function reproducir(r, { heroes, hasta = r.pasos } = {}) {
  const p = crearPartida(r.indice, { semilla: r.semilla, dificultad: r.dificultad, ...r.crea, ...(heroes ? { heroes } : {}) }); let i = 0;
  const poner = () => { while (i < r.filas.length && r.filas[i][0] <= p.est.paso) { const [, , n, tipo, ...datos] = r.filas[i++]; p.ordenar(tipo, datos, n); } };
  const yo = { p, acabo: () => p.est.paso >= hasta, dar() { if (yo.acabo()) return false; poner(); p.dar(); if (p.est.paso >= hasta) { poner(); p.atender(); } return true; }, correr(n = Infinity) { while (n-- > 0 && yo.dar()) p.avisos.length = 0; return p; } }; return yo;
}
/** ¿Da lo mismo que cuando se jugó? */
export const comprobar = (r) => { const p = reproducir(r).correr(); return { igual: p.huella() === r.huella, fase: p.est.fase, gana: p.est.fase === FASE.GANADO, p }; };
