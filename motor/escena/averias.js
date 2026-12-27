// EV10.3 · Qué pieza de cada nave está rota, a partir de lo que ya dice el combate. Puro: no decide daños, los enseña.
import { PIEZA } from './lectura-combate.js';

const ENTERA = Object.freeze({ casco: 0, motor: 0, canon: 0, ala_i: 0, ala_d: 0 });
export const ROTA = 0.6; // desde aquí la pieza cuelga, además de estar quemada
const tope = (x) => Math.min(1, Math.max(0, x));

/** Los golpes que lleva una escolta, por pieza. Se pone a cero al empezar la batalla. */
export const sinGolpes = () => ({ [PIEZA.CASCO]: 0, [PIEZA.MOTOR]: 0, [PIEZA.CANON]: 0 });

/** De 0 (entera) a 1 (rota), para cada pieza del modelo. */
export function averiasDe(o) {
  if (o.clase === 'aliado') {
    const perdida = o.vidaMax - o.vida; // la primera avería se ve en una oreja; la segunda, en el motor
    if (perdida <= 0) return ENTERA;
    return { ...ENTERA, ala_d: 0.9, casco: tope(0.25 * perdida), motor: perdida > 1 ? 0.8 : 0 };
  }
  const g = o.golpes;
  if (!g) return ENTERA;
  return { casco: tope(g.casco * 0.34), motor: tope(g.motor * 0.75), canon: tope(g.canon * 0.75), ala_i: g.casco > 0 ? 0.8 : 0, ala_d: g.casco > 2 ? 0.8 : 0 };
}
