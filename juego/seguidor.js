// Sigue una partida que lleva el servicio: llegan los pasos cerrados con sus órdenes y aquí se repiten uno a uno. Nada avanza más allá de lo que el servicio ya cerró.
import { huella } from '../motor/comun/mates.js';
export function crearSeguidor(p, { alDescuadrar = () => {} } = {}) {
  let hasta = p.est.paso, acaba = false; const filas = [], huellas = [];
  const poner = () => { while (filas.length && filas[0][0] <= p.est.paso) { const [, seq, n, tipo, ...datos] = filas.shift(); if (seq > p.est.ordenes) p.ordenar(tipo, datos, n); } }, vivo = () => p.est.fase === 'ESPERA' || p.est.fase === 'OLEADA';
  const yo = {
    llegan(d) { hasta = Math.max(hasta, d.hasta); filas.push(...d.filas); if (d.h != null) huellas.push([d.hasta, d.h]); }, /** Cuántos pasos hay cerrados sin jugar. */ faltan: () => hasta - p.est.paso, acabada: () => !vivo() && hasta <= p.est.paso,
    /** Juega un paso si está cerrado. Devuelve false cuando no queda ninguno. */
    dar() { if (acaba) return false; if (p.est.paso >= hasta) { if (filas.length && filas[0][0] <= p.est.paso) { poner(); p.atender(); } if (!vivo()) acaba = true; return false; } while (huellas.length && huellas[0][0] < p.est.paso) huellas.shift(); poner(); p.dar(); if (huellas.length && huellas[0][0] === p.est.paso) { const [, h] = huellas.shift(); const pendientes = filas.length && filas[0][0] <= p.est.paso - 1; if (!pendientes && huella(p.capturar()) !== h) { alDescuadrar(p.est.paso); } } return true; },
  }; return yo;
}
