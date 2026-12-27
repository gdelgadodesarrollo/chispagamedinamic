// C09 y C10 · Subir a la nave andando y verla despegar; y al volver, verla posarse y bajar por la rampa. Solo dice qué se ve en cada momento:
// ni gasta nada ni abre ninguna salida. Puro: sin ventana ni WebGL.
import { ALTURA, figura } from './paseo.js';

/** Segundos desde que se empieza. `cancela`: hasta cuándo se puede volver atrás. `cierra`: ya dentro, sube la rampa. `alza`: despega. */
export const EMBARQUE = Object.freeze({ camina: 1.0, entra: 1.7, cancela: 1.7, cierra: 2.6, alza: 2.7, avanza: 3.2, velo: 4.7, fin: 5.1, minimo: 0.3, lejos: 3.4 });
export const DESEMBARCO = Object.freeze({ sale: 2.9, pisa: 3.6, fin: 4.9 });
const PIE = Object.freeze([0, 0, 8.2]), PUERTA = Object.freeze([0, 0.62, 9.35]), CERCA = Object.freeze([1.1, 0, 6.5]); // el pie de la rampa, la puerta y de dónde se echa a andar si estaba lejos
const VISTA = Object.freeze({ ojo: Object.freeze([-3.5, 0.95, 5.4]), mira: Object.freeze([0, 0.95, 9.3]), fov: 1.04, funde: 0.9 });
const ANIMACION = Object.freeze({ abierta: 3.5, cerrada: 1.65, recoge: 0.9 }), SUBE = 1.35, AVANZA = 1.7; // la animación «Aterrizar» hacia atrás
const suave = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); }, entre = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), tramo = (s, a, b) => Math.min(1, Math.max(0, (s - a) / (b - a)));

/** Cómo está la nave a los `s` segundos de embarcar: por dónde va su animación, cuánto ha subido y cuánto ha avanzado hacia la plaza. */
export function naveEn(s) {
  const t = s < EMBARQUE.entra ? ANIMACION.abierta : s < EMBARQUE.cierra ? ANIMACION.abierta + (ANIMACION.cerrada - ANIMACION.abierta) * tramo(s, EMBARQUE.entra, EMBARQUE.cierra) : ANIMACION.cerrada * (1 - tramo(s, EMBARQUE.alza, EMBARQUE.alza + ANIMACION.recoge));
  const u = Math.max(0, s - EMBARQUE.alza), w = Math.max(0, s - EMBARQUE.avanza); return { t, alto: SUBE * u * u, avance: AVANZA * w * w, motor: suave(tramo(s, EMBARQUE.cierra - 0.3, EMBARQUE.alza + 0.4)) };
}
function andando(chispa, de, a, k, dura) {
  const d = Math.hypot(a[0] - de[0], a[2] - de[2]), rapidez = d / Math.max(0.1, dura), [x, y, z] = entre(de, a, k); return figura(chispa, { x, y, z, rumbo: Math.atan2(a[0] - de[0], a[2] - de[2]), paso: k * d * 5.2, fuerza: Math.min(1.4, rapidez / 2.7) });
}
/** `sitio`: dónde estaba Chispa. `camara`: la que había. */
export function crearEmbarque(sitio, camara) {
  const lejos = Math.hypot(sitio.x - PIE[0], sitio.z - PIE[2]) > EMBARQUE.lejos, de = lejos ? CERCA : [sitio.x, 0, sitio.z]; let s = 0;
  return {
    avanzar(dt) { s += dt; }, segundos: () => s, acabado: () => s >= EMBARQUE.fin, tapa: () => s >= EMBARQUE.velo,
    omitir() { if (s < EMBARQUE.minimo) return false; s = Math.max(s, EMBARQUE.velo); return true; }, sePuedeCancelar: () => s < EMBARQUE.cancela,
    cuadro(chispa) {
      const n = naveEn(s), k = lejos ? 1 : suave(s / VISTA.funde), sigue = [0, 1.0 + n.alto, 9.6 - n.avance], q = suave(tramo(s, EMBARQUE.cierra, EMBARQUE.alza + 0.6)), mira = entre(VISTA.mira, sigue, q);
      return {
        camara: { ojo: entre(camara.ojo, VISTA.ojo, k), objetivo: entre(camara.objetivo, mira, k), fov: VISTA.fov },
        chispa: s >= EMBARQUE.entra ? { ...chispa, pos: [PUERTA[0], PUERTA[1] + ALTURA, PUERTA[2]], oculta: true } : s < EMBARQUE.camina ? andando(chispa, de, PIE, suave(s / EMBARQUE.camina), EMBARQUE.camina) : andando(chispa, PIE, PUERTA, tramo(s, EMBARQUE.camina, EMBARQUE.entra), EMBARQUE.entra - EMBARQUE.camina),
      };
    },
  };
}
/** Bajar de la nave: dentro hasta que se abre la rampa, y andando hasta `sitio`. null: ya ha llegado. */
export function saliendo(chispa, s, sitio) {
  if (s >= DESEMBARCO.fin) return null; if (s < DESEMBARCO.sale) return { ...chispa, pos: [PUERTA[0], PUERTA[1] + ALTURA, PUERTA[2]], oculta: true };
  return s < DESEMBARCO.pisa ? andando(chispa, PUERTA, PIE, tramo(s, DESEMBARCO.sale, DESEMBARCO.pisa), DESEMBARCO.pisa - DESEMBARCO.sale) : andando(chispa, PIE, [sitio.x, 0, sitio.z], tramo(s, DESEMBARCO.pisa, DESEMBARCO.fin), DESEMBARCO.fin - DESEMBARCO.pisa);
}
