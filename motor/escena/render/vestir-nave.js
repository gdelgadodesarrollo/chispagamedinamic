// De los módulos que lleva la nave a lo que se ve: el modelo (herramientas/arte/nave.py) trae una pieza por cada módulo y aquí se
// esconden las que no están montadas. También dice dónde queda cada tobera y cada boca, en sus ejes: derecha, arriba y popa.
const VARIANTE = /^(?:([ID])_)?(MOTOR|PROPULSORES|REACTOR|ESCUDO|BLINDAJE|SENSORES|BODEGA|ARMA)_[A-Z]+$/, CLASE = /^clase_(\d)$/;
const NADA = Object.freeze([0.001, 0.001, 0.001]);
const E = 0.3, ALTO = 1.15; // de lo que mide el modelo a lo que mide volando, cogida por el centro del casco
const en = (x, y, z, r) => Object.freeze([x * E, (y - ALTO) * E, z * E, r * E]), pares = (...l) => Object.freeze(l.flatMap(([x, y, z, r]) => [en(-x, y, z, r), en(x, y, z, r)]));

export const DE_SERIE = Object.freeze({ MOTOR: 'MOTOR_SERIE', PROPULSORES: 'PROPULSORES_SERIE', REACTOR: 'REACTOR_SERIE', ESCUDO: 'ESCUDO_SERIE', BLINDAJE: 'BLINDAJE_SERIE', ARMA_I: 'ARMA_PULSOS', ARMA_D: 'ARMA_PULSOS', SENSORES: 'SENSORES_SERIE', BODEGA: 'BODEGA_SERIE' });
/** Las toberas principales de cada motor: derecha, arriba, popa y lo anchas que son. */
const TOBERAS = Object.freeze({
  MOTOR_SERIE: pares([0.26, 1.10, 1.60, 0.165]), MOTOR_PERSECUCION: pares([0.26, 1.10, 1.92, 0.15]),
  MOTOR_CARGA: pares([0.17, 1.20, 1.52, 0.115], [0.40, 1.17, 1.52, 0.125], [0.17, 0.98, 1.52, 0.125], [0.40, 0.97, 1.52, 0.115]), MOTOR_FUSION: pares([0.29, 1.10, 1.74, 0.205]),
});
const TINTA = Object.freeze({ MOTOR_FUSION: 'fusion', MOTOR_CARGA: 'carga' });
export const toberasDe = (piezas) => TOBERAS[piezas?.MOTOR] || TOBERAS.MOTOR_SERIE;
export const tintaDe = (piezas) => TINTA[piezas?.MOTOR] || 'motor';
/** Dónde acaba cada cañón bajo el ala. */
const BOCAS = Object.freeze({ ARMA_PULSOS: 1.36, ARMA_PLASMA: 1.00, ARMA_RIEL: 1.86, ARMA_MISILES: 0.58 });
/** La boca del arma `i` (0 izquierda, 1 derecha), en los ejes de la simulación: derecha, arriba y −proa. */
export const bocaDe = (tipo, i) => [0.279 * (i ? 1 : -1), -0.05, -(BOCAS[tipo] ?? BOCAS.ARMA_PULSOS) * E];

/** De la lista del hangar a { ANCLAJE: tipo }. */
export const vestidoDe = (lista) => Object.fromEntries(lista.map((p) => [p.anclaje, p.tipo]));
/**
 * Lo que hay que cambiar en cada nodo del modelo al posarlo. `piezas`: { ANCLAJE: tipo }; sin ellas, las de serie. `clase`: 1 a 5; cada una añade su
 * parte a las anteriores. `culata`: lo que retrocede cada cañón al disparar, de 0 a 1. `giro`: el del reactor de fusión y el halo de los sensores.
 */
export function vestirNave(piezas = null, clase = 1, culata = null) {
  const lleva = { ...DE_SERIE, ...piezas };
  return (nombre, l) => {
    const v = VARIANTE.exec(nombre);
    if (v) {
      const [, lado, que] = v, arma = que === 'ARMA', puesta = lleva[arma ? `ARMA_${lado}` : que] === (arma ? nombre.slice(2) : nombre);
      if (!puesta) l.s = NADA; else if (arma && culata) { const k = culata[lado === 'D' ? 1 : 0]; if (k > 0.01) l.t = [l.t[0], l.t[1], l.t[2] + k * 0.16]; }
      return;
    }
    const c = CLASE.exec(nombre); if (c && Number(c[1]) > clase) l.s = NADA;
  };
}
