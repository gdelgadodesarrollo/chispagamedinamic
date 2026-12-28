// En qué se gastan los cristales: el Taller (opciones de juego), los trajes de la tienda y el Faro, que siempre puede crecer un piso más. Los dos últimos solo son para verlos.
import { TALLER } from './viaje.js';
/** Pisos del Faro: cada uno cuesta un poco más que el anterior. */
export const FARO = Object.freeze({ pisos: 60, primero: 40, sube: 10, clave: (n) => `FARO-${n}`, precio: (n) => FARO.primero + (n - 1) * FARO.sube });
/** Trajes que se compran. Los que se ganan jugando están en el hogar. */
export const TRAJES_TIENDA = Object.freeze({
  MAREA: { nombre: 'Marea', precio: 120, color: '#2fa8e0', tela: [0.06, 0.42, 0.72], borde: [0.75, 0.95, 1], luz: [0.3, 0.8, 1] },
  CEREZO: { nombre: 'Cerezo', precio: 180, color: '#ff8fc0', tela: [0.95, 0.45, 0.66], borde: [1, 0.92, 0.95], luz: [1, 0.6, 0.8] },
  CARBON: { nombre: 'Carbón', precio: 260, color: '#3a3d4a', tela: [0.10, 0.11, 0.14], borde: [1, 0.35, 0.15], luz: [1, 0.35, 0.1] },
  AURORA: { nombre: 'Aurora', precio: 400, color: '#5ef0c0', tela: [0.10, 0.50, 0.48], borde: [0.75, 0.5, 1], luz: [0.4, 1, 0.8], estela: true },
});
/** Todo lo que tiene precio, con su clase. Es también el catálogo del servicio. */
export const CATALOGO = Object.freeze({
  ...Object.fromEntries(Object.entries(TALLER).filter(([, q]) => q.precio > 0).map(([k, q]) => [k, { clase: 'TALLER', precio: q.precio }])),
  ...Object.fromEntries(Object.entries(TRAJES_TIENDA).map(([k, q]) => [k, { clase: 'ADORNO', precio: q.precio }])),
  ...Object.fromEntries(Array.from({ length: FARO.pisos }, (_, i) => [FARO.clave(i + 1), { clase: 'MONUMENTO', precio: FARO.precio(i + 1) }])),
});
export const precioDe = (k) => CATALOGO[k]?.precio ?? 0;
