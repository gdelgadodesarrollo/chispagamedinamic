// Lo que un héroe puede pedir en una partida. Cada orden comprueba sus datos: las que llegan por la red o de un archivo pasan por aquí igual que las del teclado.
import { DIFICULTAD, RITMOS } from './niveles.js';
/** Cuánto dura un paso de simulación, en segundos. Siempre igual, vaya como vaya la pantalla. */
export const PASO = 1 / 40, PASOS_S = 40, FINURA = 16;
const entero = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, nada = (d) => d.length === 0, clave = (v) => typeof v === 'string' && /^[A-Z_]{1,20}$/.test(v);
export const ORDENES = Object.freeze({
  MUEVE: (d) => d.length === 2 && d.every((v) => entero(v, -FINURA, FINURA)), PULSO: nada, HABILIDAD: nada, RAMA: (d) => d.length === 2 && entero(d[0], 0, 60) && clave(d[1]), CARTA: (d) => d.length === 1 && entero(d[0], 0, 5), ADELANTA: nada,
  PRISA: (d) => d.length === 1 && RITMOS.includes(d[0] / 10), DIFICULTAD: (d) => d.length === 1 && Object.hasOwn(DIFICULTAD, d[0]), SIN_FIN: nada, APORTA: (d) => d.length === 1 && entero(d[0], 1, 9999), DA: (d) => d.length === 1 && entero(d[0], 1, 9999), SENAL: (d) => d.length === 1 && entero(d[0], 0, 5),
  ESTRELLA: nada, FUSION: (d) => d.length === 3 && entero(d[0], 0, 60) && entero(d[1], 0, 60) && clave(d[2]), DOBLE: nada, GASTO: (d) => d.length === 1 && entero(d[0], 0, 60), TRATO: (d) => d.length === 1 && entero(d[0], 0, 1), ENVIA: (d) => d.length === 1 && entero(d[0], 0, 3),
  VENDER: (d) => d.length === 1 && entero(d[0], 0, 60), MUDAR: (d) => d.length === 2 && entero(d[0], 0, 60) && entero(d[1], 0, 60),
  LANZA: nada, AUSENTE: (d) => d.length === 1 && entero(d[0], 0, 1), SABOTAJE: (d) => d.length === 1 && entero(d[0], 0, 3), POSESION: (d) => d.length === 1 && entero(d[0], 0, 1), FIN: (d) => d.length === 1 && entero(d[0], 0, 1),
});
/** Las que solo da el servicio (versus, y quién se ha ido de una partida a dos): si llegan de un jugador, se rechazan. */
export const DE_SISTEMA = Object.freeze(['LANZA', 'AUSENTE', 'SABOTAJE', 'POSESION', 'FIN']);
/** Las que un jugador no puede dar en una partida compartida u oficial: cambiarían las condiciones. */
export const SOLO_EN_CASA = Object.freeze(['PRISA', 'DIFICULTAD', 'SIN_FIN']);
/** La palanca, en escalones enteros: así se graba igual que se jugó. */
export const cuantizar = ({ x = 0, z = 0 }) => { const l = Math.sqrt(x * x + z * z) || 1, k = l > 1 ? 1 / l : 1; return [Math.round(x * k * FINURA) || 0, Math.round(z * k * FINURA) || 0]; };
/** Una fila del registro ([paso, secuencia, héroe, tipo, ...datos]) ¿está bien formada? */
export const filaValida = (f) => Array.isArray(f) && entero(f[0], 0, 4e6) && entero(f[1], 0, 4e6) && entero(f[2], 0, 1) && typeof f[3] === 'string' && Object.hasOwn(ORDENES, f[3]) && ORDENES[f[3]](f.slice(4));
