// Las cinco naves que se prestan para una misión. Cada una vuela a su manera; la tuya se queda en el muelle y no se gasta. Puro: solo datos.
import { MODELO } from './render/modelos.js';
const f = Object.freeze, por = (p, k) => ({ ...p, ...Object.fromEntries(Object.entries(k).map(([c, v]) => [c, p[c] * v])) });
/** `ajusta(puede)`: lo que cambia de una nave de serie. `talla`: cuánto mide en el juego. `toberas`: derecha, arriba, popa y anchura, en su modelo. */
export const PRESTADAS = f({
  MULA: f({ nombre: 'Mula', modelo: MODELO.NAVE_MULA, talla: 0.62, toberas: f([f([0.60, -0.04, 1.02, 0.17])]), dice: 'La Mula: lenta para girar, pero tira de lo que sea.', ajusta: (p) => por(p, { giro: 0.75, crucero: 0.92, impulso: 0.85, resiste: 2.6, masa: 1.5 }) }),
  AGUJA: f({ nombre: 'Aguja', modelo: MODELO.NAVE_AGUJA, talla: 0.60, toberas: f([f([0, 0, 0.86, 0.07]), f([0.60, -0.055, 0.46, 0.08])]), dice: 'La Aguja: empuja de lado como ninguna. Un soplido la rompe.', ajusta: (p) => por(p, { acelera: 1.3, crucero: 1.15, lateral: 2.2, giro: 1.2, escudo: 0.7 }) }),
  BASTION: f({ nombre: 'Bastión', modelo: MODELO.NAVE_BASTION, talla: 0.64, toberas: f([f([0.40, -0.06, 0.86, 0.12])]), dice: 'El Bastión: su escudo cubre a quien vuele cerca. No des la espalda.', ajusta: (p) => por(p, { escudo: 1.9, recarga: 1.5, freno: 1.5, giro: 0.9 }) }),
  TOPO: f({ nombre: 'Topo', modelo: MODELO.NAVE_TOPO, talla: 0.60, toberas: f([f([0.20, 0, 0.82, 0.12])]), dice: 'El Topo: se clava en la roca y muerde. Suéltate antes de que se parta.', ajusta: (p) => por(p, { lateral: 1.6, freno: 1.4, crucero: 0.92 }) }),
  ECO: f({ nombre: 'Eco', modelo: MODELO.NAVE_ECO, talla: 0.60, toberas: f([f([0.24, 0, 0.84, 0.085])]), dice: 'Eco: recuerda por dónde ha pasado y lo repite sin ti.', ajusta: (p) => por(p, { giro: 1.15, lateral: 1.3 }) }),
});
