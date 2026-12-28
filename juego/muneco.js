// Un muñeco cabezón de dibujos hecho con piezas sueltas: traje, peinado y complementos se eligen con una «traza».
import { MALLA } from '../motor/escena/render/piezas.js';
const { CUBO, CILINDRO, ESFERA, CONO } = MALLA, NEGRO = [0.004, 0.004, 0.006], BLANCO = [0.92, 0.92, 0.9], ORO = [1, 0.62, 0.08], TUMBADO = Math.PI / 2;
/** Lo que se puede decir en una traza; lo que falte sale de aquí. */
const BASE = Object.freeze({ piel: [0.74, 0.42, 0.26], traje: [0.02, 0.04, 0.12], camisa: BLANCO, corbata: null, pelo: 'corto', tinte: NEGRO, ancho: 1, alto: 1, lentes: false, bigote: false, sonrisa: false, boina: false, microfono: false, mazo: false, pajarito: false, diablo: false });
const BRASA = [1, 0.1, 0.01], AMARILLO = [1, 0.6, 0.03], CUERNO = [0.32, 0.01, 0.012], COLMILLO = [0.95, 0.9, 0.76];
/** Alto del muñeco por metro de tamaño del enemigo al que sustituye. */
export const ALTO_MUNECO = 1.12;
export function muneco(vivas, m, traza, t) {
  const T = { ...BASE, ...traza }, muere = m.estado === 'MUERE', c = muere ? Math.min(1, m.muerto / 0.55) : 0, e = m.tam * ALTO_MUNECO / 2.5 * (muere ? Math.max(0.01, 1 - c * c) : 1), golpe = m.embiste > 0 ? Math.sin(m.embiste * Math.PI) : 0, r = m.rumbo + (muere ? c * 5 : 0), sen = Math.sin(r), cos = Math.cos(r), bote = Math.abs(Math.sin(m.paso)) * 0.09 * m.anda, zancada = Math.sin(m.paso) * 0.24 * m.anda, luz = Math.min(1, m.destello || 0) * 0.12, frio = m.frio > 0;
  const x0 = m.x + sen * golpe * 0.5, z0 = m.z + cos * golpe * 0.5, tono = ([a, b, d]) => (frio ? [a * 0.6, b * 0.75 + 0.1, d * 0.6 + 0.35] : [a, b, d]);
  /** x: a su izquierda; y: arriba; z: hacia delante. */
  const pon = (malla, x, y, z, tam, color, o = {}) => vivas.pon(malla, [x0 + (x * cos + z * sen) * e, (y * T.alto + bote) * e, z0 + (z * cos - x * sen) * e], [tam[0] * e, tam[1] * e, tam[2] * e], tono(color), { brillo: 0.12, ...o, giro: r + (o.giro || 0), emite: Math.max(o.emite || 0, luz) });
  const A = T.ancho, cab = 1.72, /** Algo alta: la cámara mira desde arriba. */ cara = cab + 0.11;
  for (const s of [-1, 1]) { const z = zancada * s; pon(CILINDRO, s * 0.2 * A, 0.3, z * 0.5, [0.26, 0.6, 0.26], T.traje, { inclina: -z }); pon(ESFERA, s * 0.2 * A, 0.08, z + 0.09, [0.27, 0.2, 0.42], NEGRO, { brillo: 0.6 }); }
  pon(ESFERA, 0, 0.86, 0, [0.86 * A, 0.95, 0.66 * A], T.traje); pon(ESFERA, 0, 1.0, 0.13 * A, [0.4, 0.6, 0.46 * A], T.camisa); if (T.corbata) { pon(CUBO, 0, 0.92, 0.37 * A, [0.11, 0.42, 0.05], T.corbata); pon(ESFERA, 0, 1.17, 0.33 * A, [0.13, 0.11, 0.1], T.corbata); }
  for (const s of [-1, 1]) pon(CUBO, s * 0.19, 1.04, 0.31 * A, [0.1, 0.42, 0.07], T.traje, { giro: s * 0.35 });
  const mazazo = T.mazo ? Math.max(golpe, 0.5 + 0.5 * Math.sin(t * 3)) : 0, mano = (s) => (s > 0 && (T.mazo || T.microfono) ? (T.mazo ? [0.62 * A, 1.12 + 0.3 * mazazo, 0.3] : [0.24, 1.18, 0.62]) : [s * 0.56 * A, 0.62, -zancada * s + 0.08]);
  for (const s of [-1, 1]) { const [hx, hy, hz] = mano(s), ax = s * 0.42 * A; for (let i = 0; i < 4; i++) { const k = i / 3; pon(ESFERA, ax + (hx - ax) * k, 1.08 + (hy - 1.08) * k, hz * k, [0.25, 0.25, 0.25], T.traje); } pon(ESFERA, hx, hy, hz + 0.04, [0.23, 0.23, 0.23], T.piel); }
  // cabeza
  pon(ESFERA, 0, cab, 0, [0.98, 1.02, 0.94], T.piel, { brillo: T.pelo === 'calvo' ? 0.45 : 0.12 }); for (const s of [-1, 1]) { pon(ESFERA, s * 0.49, cara - 0.03, 0, [0.16, 0.24, 0.16], T.piel); pon(ESFERA, s * 0.18, cara + 0.05, 0.41, [0.2, 0.23, 0.12], BLANCO); pon(ESFERA, s * 0.17, cara + 0.04, 0.465, [0.09, 0.11, 0.06], NEGRO, { brillo: 0.8 }); if (!T.diablo) pon(CUBO, s * 0.19, cara + 0.21, 0.43, [0.22, 0.05, 0.07], T.pelo === 'calvo' ? [0.2, 0.11, 0.07] : T.tinte); }
  if (T.diablo) {
    const ceja = T.pelo === 'calvo' ? [0.03, 0.015, 0.01] : T.tinte, boca = cara - 0.3;
    for (const s of [-1, 1]) {
      pon(ESFERA, s * 0.18, cara + 0.05, 0.425, [0.21, 0.22, 0.12], AMARILLO, { emite: 0.5 }); pon(ESFERA, s * 0.165, cara + 0.04, 0.475, [0.11, 0.13, 0.06], BRASA, { emite: 0.9 }); pon(ESFERA, s * 0.165, cara + 0.04, 0.505, [0.035, 0.12, 0.03], NEGRO);
      for (let i = 0; i < 6; i++) pon(ESFERA, s * (0.05 + i * 0.062), cara + 0.115 + i * 0.036, 0.5 - i * 0.022, [0.1, 0.1 - i * 0.008, 0.08], ceja);
      for (let i = 0; i < 5; i++) pon(ESFERA, s * (0.31 - i * 0.012), cara - 0.13 - i * 0.03, 0.385, [0.05, 0.06, 0.05], T.piel.map((v) => v * 0.5));
      for (let i = 0; i < 5; i++) pon(CONO, s * (0.3 + i * 0.035 + (i > 2 ? (2 - i) * 0.03 : 0)), cab + 0.42 + i * 0.085 + (T.boina ? 0.1 : 0), 0.16, [0.2 - i * 0.034, 0.2, 0.2 - i * 0.034], CUERNO.map((v) => v * (1 + i * 0.35)), { brillo: 0.6 });
    }
    for (let i = -4; i <= 4; i++) pon(ESFERA, i * 0.058, boca + i * i * 0.0068, 0.435 - Math.abs(i) * 0.014, [0.09, 0.13 - Math.abs(i) * 0.014, 0.08], [0.07, 0.004, 0.006]);
    for (let i = -3; i <= 3; i++) { const colmillo = Math.abs(i) === 2; pon(CONO, i * 0.062, boca + 0.028 + i * i * 0.0068 - (colmillo ? 0.03 : 0), 0.485 - Math.abs(i) * 0.014, [colmillo ? 0.075 : 0.06, colmillo ? 0.16 : 0.08, 0.05], COLMILLO, { inclina: Math.PI, emite: 0.15 }); }
    for (let i = 0; i < 9; i++) pon(ESFERA, Math.sin(t * 2.5 + i * 0.35) * 0.05 * i, 0.55 - Math.sin(i * 0.5) * 0.3 + i * 0.06, -0.3 - i * 0.09, [0.11, 0.11, 0.13], CUERNO); pon(CONO, Math.sin(t * 2.5 + 3.15) * 0.45, 1.12, -1.1, [0.26, 0.3, 0.12], CUERNO, { emite: 0.1 });
  }
  pon(ESFERA, 0, cara - 0.09, 0.49, [0.17, 0.17, 0.17], T.piel.map((v) => v * 0.9)); if (T.diablo) { /* la boca ya va puesta */ } else if (T.sonrisa) { pon(ESFERA, 0, cara - 0.28, 0.4, [0.38, 0.15, 0.13], BLANCO); } else pon(CUBO, 0, cara - 0.29, 0.43, [0.22, 0.045, 0.05], [0.32, 0.06, 0.05]);
  if (T.bigote) for (const s of [-1, 1]) pon(ESFERA, s * 0.12, cara - 0.2, 0.46, [0.3, 0.14, 0.13], T.tinte);
  if (T.lentes) { for (const s of [-1, 1]) { for (let i = 0; i < 22; i++) { const a = i * Math.PI / 11; pon(ESFERA, s * 0.2 + Math.cos(a) * 0.16, cara + 0.05 + Math.sin(a) * 0.145, 0.49, [0.055, 0.055, 0.05], NEGRO, { brillo: 0.7 }); } pon(CUBO, s * 0.43, cara + 0.07, 0.26, [0.05, 0.05, 0.46], NEGRO); } pon(CUBO, 0, cara + 0.07, 0.51, [0.09, 0.05, 0.05], NEGRO); }
  if (T.pelo === 'corto') { pon(ESFERA, 0, cab + 0.19, -0.09, [1.04, 0.82, 0.92], T.tinte); pon(ESFERA, 0, cab + 0.42, 0.13, [0.78, 0.27, 0.5], T.tinte); }
  else if (T.pelo === 'entradas') pon(ESFERA, 0, cab + 0.13, -0.16, [1.03, 0.84, 0.82], T.tinte);
  else if (T.pelo === 'rizado') for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 16); pon(ESFERA, Math.sin(a) * 0.45 * q, cab + 0.24 + 0.27 * (1 - q * q), Math.cos(a) * 0.4 * q - 0.05, [0.32, 0.3, 0.32], T.tinte); }
  else if (T.pelo === 'largo') { pon(ESFERA, 0, cab + 0.19, -0.09, [1.1, 0.88, 0.98], T.tinte); for (const s of [-1, 1]) { pon(ESFERA, s * 0.46, cab - 0.2, -0.04, [0.29, 0.98, 0.5], T.tinte); pon(ESFERA, s * 0.27, cab + 0.4, 0.22, [0.5, 0.25, 0.42], T.tinte); } pon(ESFERA, 0, cab - 0.24, -0.3, [0.92, 1.0, 0.42], T.tinte); }
  if (T.boina) { const R = [0.62, 0.015, 0.02]; pon(CILINDRO, 0, cab + 0.4, -0.14, [0.98, 0.1, 0.94], R.map((v) => v * 0.6)); pon(ESFERA, -0.12, cab + 0.5, -0.16, [1.2, 0.34, 1.08], R); pon(ESFERA, 0.2, cab + 0.5, 0.33, [0.13, 0.13, 0.07], ORO, { emite: 0.25 }); }
  if (T.microfono) { pon(CILINDRO, 0.24, 1.24, 0.68, [0.07, 0.3, 0.07], NEGRO); pon(ESFERA, 0.24, 1.43, 0.68, [0.17, 0.17, 0.17], [0.12, 0.12, 0.14], { brillo: 0.8 }); }
  if (T.mazo) { const y = 1.12 + 0.3 * mazazo; pon(CILINDRO, 0.62 * A, y + 0.35, 0.34, [0.1, 1.15, 0.1], [0.3, 0.15, 0.06]); pon(CILINDRO, 0.62 * A, y + 0.95, 0.34, [0.46, 0.74, 0.46], [0.42, 0.2, 0.07], { inclina: TUMBADO }); for (const s of [-1, 1]) pon(CILINDRO, 0.62 * A, y + 0.95, 0.34 + s * 0.28, [0.5, 0.08, 0.5], ORO, { inclina: TUMBADO, brillo: 0.6 }); }
  if (T.pajarito) { const y = 1.42 + Math.abs(Math.sin(t * 6)) * 0.07, x = -0.62 * A, C = [0.95, 0.6, 0.03]; pon(ESFERA, x, y, 0, [0.24, 0.22, 0.3], C); pon(ESFERA, x, y + 0.15, 0.1, [0.18, 0.18, 0.18], C); pon(CONO, x, y + 0.14, 0.23, [0.07, 0.13, 0.07], [0.9, 0.2, 0.02], { inclina: TUMBADO }); for (const s of [-1, 1]) { pon(ESFERA, x + s * 0.06, y + 0.18, 0.17, [0.04, 0.04, 0.04], NEGRO); pon(ESFERA, x + s * 0.14, y + 0.03, -0.03, [0.07, 0.16 + 0.05 * Math.sin(t * 14), 0.22], [0.1, 0.35, 0.75]); } }
}
