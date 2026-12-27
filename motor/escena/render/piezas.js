// EV09.1 · Piezas de la colonia: mallas sencillas repetidas (cubo, cilindro, esfera y cono) y la lista de las que forman cada
// edificio y cada persona. Sin WebGL: solo números, para poder probarlo.
import { lucesDePlaza } from '../plaza-obras.js';
import { SUELO } from '../superficie.js';
import { MODELOS_DE_OBRA } from './modelos.js';

export const MALLA = Object.freeze({ CUBO: 0, CILINDRO: 1, ESFERA: 2, CONO: 3 });
// Por pieza: posición 3, tamaño 3, giro e inclinación, color 3, luz propia y brillo.
export const DATOS_POR_PIEZA = 13;
const { CUBO, CILINDRO, ESFERA, CONO } = MALLA;
const PI = Math.PI, TUMBADO = PI / 2;

// ------------------------------------------------------------------ mallas (diámetro y alto 1, centradas)
function revolucion(perfil, lados) {
  // perfil: [[radio, alto, normalRadial, normalAlto], …] de abajo arriba, por parejas de caras
  const v = [], indices = [];
  for (const [r, y, nr, ny] of perfil) for (let i = 0; i <= lados; i++) { const a = (i / lados) * PI * 2, s = Math.sin(a), c = Math.cos(a); v.push(r * s, y, r * c, nr * s, ny, nr * c); }
  const fila = lados + 1;
  for (let k = 0; k + 1 < perfil.length; k++) {
    if (perfil[k].corte) continue;
    for (let i = 0; i < lados; i++) { const a = k * fila + i, b = a + fila; indices.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  return { v: new Float32Array(v), indices: new Uint16Array(indices) };
}
const anillo = (r, y, nr, ny, corte = false) => Object.assign([r, y, nr, ny], { corte });
function cubo() {
  const v = [], indices = [];
  for (const [nx, ny, nz, ux, uy, uz] of [[1, 0, 0, 0, 0, -1], [-1, 0, 0, 0, 0, 1], [0, 1, 0, 1, 0, 0], [0, -1, 0, 1, 0, 0], [0, 0, 1, 1, 0, 0], [0, 0, -1, -1, 0, 0]]) {
    const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux, base = v.length / 6;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push((nx + a * ux + b * wx) / 2, (ny + a * uy + b * wy) / 2, (nz + a * uz + b * wz) / 2, nx, ny, nz);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { v: new Float32Array(v), indices: new Uint16Array(indices) };
}
/** Las cuatro mallas, en el orden de MALLA. */
export function crearMallas() {
  const bola = Array.from({ length: 13 }, (_, i) => { const a = -PI / 2 + (i / 12) * PI; return anillo(0.5 * Math.cos(a), 0.5 * Math.sin(a), Math.cos(a), Math.sin(a)); });
  return [
    cubo(),
    revolucion([anillo(0, -0.5, 0, -1), anillo(0.5, -0.5, 0, -1, true), anillo(0.5, -0.5, 1, 0), anillo(0.5, 0.5, 1, 0, true), anillo(0.5, 0.5, 0, 1), anillo(0, 0.5, 0, 1)], 22),
    revolucion(bola, 22),
    revolucion([anillo(0, -0.5, 0, -1), anillo(0.5, -0.5, 0, -1, true), anillo(0.5, -0.5, 0.894, 0.447), anillo(0, 0.5, 0.894, 0.447)], 18),
  ];
}

// ------------------------------------------------------------------ listas de piezas
export function crearLista() {
  const listas = [[], [], [], []];
  return {
    listas,
    pon(malla, pos, tam, color, { giro = 0, inclina = 0, emite = 0, brillo = 0.1 } = {}) {
      listas[malla].push(pos[0], pos[1], pos[2], tam[0], tam[1], tam[2], giro, inclina, color[0], color[1], color[2], emite, brillo);
    },
    piezas: () => listas.reduce((n, l) => n + l.length / DATOS_POR_PIEZA, 0),
  };
}

const TONO = Object.freeze({
  casco: [0.36, 0.42, 0.5], oscuro: [0.07, 0.09, 0.13], muro: [0.46, 0.5, 0.56], teja: [0.12, 0.34, 0.4], cobre: [0.5, 0.2, 0.08], madera: [0.24, 0.13, 0.07],
  tierra: [0.09, 0.055, 0.035], planta: [0.1, 0.36, 0.13], roca: [0.13, 0.15, 0.19], turquesa: [0.1, 0.9, 0.82], ambar: [1, 0.55, 0.17], calida: [1, 0.72, 0.38], magenta: [0.85, 0.15, 0.36], hormigon: [0.25, 0.28, 0.32],
});

function nave(L) {
  L.pon(ESFERA, [0, 1.15, 10], [2.1, 1.25, 2.5], TONO.casco, { brillo: 0.55 });
  L.pon(CILINDRO, [0, 1.1, 10], [2.22, 0.2, 2.6], TONO.turquesa, { brillo: 0.4, emite: 0.25 });
  L.pon(ESFERA, [0, 1.5, 9.35], [1.05, 0.72, 1.1], TONO.oscuro, { brillo: 0.9 });
  for (const s of [-1, 1]) {
    L.pon(CILINDRO, [s * 1.02, 1.12, 10.55], [0.52, 1.3, 0.52], TONO.oscuro, { inclina: TUMBADO, brillo: 0.4 });
    L.pon(ESFERA, [s * 1.02, 1.12, 11.2], [0.4, 0.4, 0.2], TONO.turquesa, { emite: 1.3 });
    L.pon(CILINDRO, [s * 0.75, 0.33, 9.4], [0.12, 0.72, 0.12], TONO.hormigon, { giro: s * 0.9, inclina: 0.25 });
    L.pon(CILINDRO, [s * 0.85, 0.04, 9.25], [0.42, 0.08, 0.42], TONO.oscuro);
  }
  L.pon(CILINDRO, [0, 0.33, 11], [0.12, 0.72, 0.12], TONO.hormigon, { inclina: -0.25 });
  L.pon(CILINDRO, [0, 0.04, 11.1], [0.42, 0.08, 0.42], TONO.oscuro);
  L.pon(CUBO, [0, 0.36, 8.75], [0.72, 0.05, 1.05], TONO.casco, { inclina: 0.62, brillo: 0.4 });
  for (const s of [-1, 1]) L.pon(CUBO, [s * 0.32, 0.4, 8.72], [0.05, 0.04, 1], TONO.turquesa, { inclina: 0.62, emite: 1 });
}
function plataforma(L) {
  L.pon(CILINDRO, [0, 0.012, 8], [2.7, 0.02, 2.7], TONO.hormigon);
  L.pon(CILINDRO, [0, 0.016, 8], [2.2, 0.02, 2.2], [0.13, 0.16, 0.2]);
}
function edificioPuerto(L, a) {
  L.pon(CUBO, [-7.4, 0.8, 2.4], [4, 1.6, 3.2], TONO.muro);
  L.pon(CUBO, [-7.4, 1.68, 2.4], [4.3, 0.16, 3.5], TONO.teja, { brillo: 0.3 });
  L.pon(CUBO, [-7.4, 0.1, 2.4], [4.12, 0.2, 3.32], TONO.hormigon);
  L.pon(CUBO, [-5.38, 0.62, 2.4], [0.06, 1.16, 1.02], TONO.calida, { emite: 0.95 });
  L.pon(CUBO, [-5.36, 0.62, 2.4], [0.08, 1.16, 0.06], TONO.oscuro);
  for (const z of [1.25, 3.55]) L.pon(CUBO, [-5.38, 0.98, z], [0.05, 0.4, 0.52], TONO.calida, { emite: a.danada && z > 2 ? 0 : 0.7 });
  L.pon(CUBO, [-5.1, 1.36, 2.4], [0.6, 0.07, 1.5], TONO.magenta, { brillo: 0.2 });
  // Faro
  L.pon(CILINDRO, [-8.6, 1.9, 1.3], [0.9, 3.8, 0.9], TONO.muro);
  for (const y of [2.35, 3.1]) L.pon(CILINDRO, [-8.6, y, 1.3], [0.94, 0.26, 0.94], TONO.magenta);
  L.pon(CILINDRO, [-8.6, 3.88, 1.3], [1.2, 0.12, 1.2], TONO.oscuro);
  L.pon(CILINDRO, [-8.6, 4.16, 1.3], [0.62, 0.46, 0.62], TONO.calida, { emite: 1.7 });
  L.pon(CONO, [-8.6, 4.6, 1.3], [0.92, 0.42, 0.92], TONO.teja, { brillo: 0.3 });
}
function puerto(L, a, con) {
  if (!con.puerto && !con.lonja) edificioPuerto(L, a);
  if (!con.muelle) muelle(L);
  if (a.embajada && !con.embajada) embajada(L);
}
function muelle(L) {
  // Muelle sobre el mar
  for (let i = 0; i < 9; i++) L.pon(CUBO, [-9.75 - i * 0.72, 0.1, 2.9], [0.66, 0.1, 1.5], TONO.madera);
  for (let i = 0; i < 4; i++) for (const z of [2.12, 3.68]) L.pon(CILINDRO, [-10.4 - i * 1.7, 0, z], [0.16, 1.1, 0.16], TONO.madera);
  L.pon(ESFERA, [-15.4, 0.75, 2.12], [0.22, 0.22, 0.22], TONO.calida, { emite: 1.6 });
  // Barca amarrada
  L.pon(ESFERA, [-13.2, 0.05, 4.55], [2, 0.7, 0.85], TONO.cobre, { brillo: 0.3 });
  L.pon(CUBO, [-13.2, 0.28, 4.55], [1.3, 0.08, 0.5], TONO.madera);
}
function embajada(L) {
  L.pon(CILINDRO, [-5.1, 1.5, 0.55], [0.07, 3, 0.07], TONO.casco);
  L.pon(CUBO, [-5.1, 2.6, 0.95], [0.04, 0.66, 0.78], [0.2, 0.62, 0.4], { emite: 0.35 });
  L.pon(ESFERA, [-5.1, 3.05, 0.55], [0.14, 0.14, 0.14], TONO.ambar, { emite: 1 });
}
function taller(L, a) {
  L.pon(CUBO, [7.4, 0.7, 1.6], [4, 1.4, 3.6], TONO.hormigon);
  L.pon(CILINDRO, [7.4, 1.4, 1.6], [4.05, 3.64, 1.5], TONO.cobre, { inclina: TUMBADO, brillo: 0.35 });
  L.pon(CUBO, [5.38, 0.64, 1.6], [0.06, 1.22, 1.5], TONO.ambar, { emite: a.danada ? 0.3 : 0.9 });
  for (let i = 0; i < 4; i++) L.pon(CUBO, [5.34, 0.24 + i * 0.29, 1.6], [0.08, 0.05, 1.52], TONO.oscuro);
  L.pon(CILINDRO, [8.6, 2.2, 0.6], [0.36, 1.5, 0.36], TONO.oscuro);
  L.pon(CILINDRO, [8.6, 2.98, 0.6], [0.46, 0.12, 0.46], TONO.cobre);
  // Rueda dentada del rótulo
  L.pon(CILINDRO, [5.3, 1.72, 1.6], [0.66, 0.1, 0.66], TONO.ambar, { giro: PI / 2, inclina: TUMBADO, emite: 0.6 });
  L.pon(CILINDRO, [5.24, 1.72, 1.6], [0.26, 0.12, 0.26], TONO.oscuro, { giro: PI / 2, inclina: TUMBADO });
  // Banco de trabajo, al lado de la puerta
  L.pon(CUBO, [5.75, 0.42, 4.05], [0.9, 0.07, 0.5], TONO.madera);
  for (const x of [5.4, 6.1]) L.pon(CUBO, [x, 0.2, 4.05], [0.08, 0.4, 0.4], TONO.madera);
  L.pon(CUBO, [5.7, 0.53, 4.05], [0.34, 0.16, 0.22], TONO.casco, { giro: 0.4, brillo: 0.6 });
}
function refugio(L, a) {
  L.pon(ESFERA, [0, 0, -8], [4.8, 4.5, 4.8], [0.5, 0.56, 0.62], { brillo: 0.35 });
  L.pon(CILINDRO, [0, 0.14, -8], [5, 0.28, 5], TONO.hormigon);
  L.pon(CILINDRO, [0, 0.5, -5.75], [1.7, 1.1, 1.7], TONO.casco, { inclina: TUMBADO, brillo: 0.3 });
  L.pon(CUBO, [0, 0.52, -5.18], [0.82, 1.02, 0.06], TONO.turquesa, { emite: 0.85 });
  L.pon(CUBO, [0, 0.52, -5.15], [0.05, 1.02, 0.07], TONO.oscuro);
  for (let i = 0; i < 9; i++) {
    const g = -1.75 + i * 0.4375;
    if (Math.abs(g) < 0.5) continue;
    L.pon(ESFERA, [Math.sin(g) * 2.2, 1, -8 + Math.cos(g) * 2.2], [0.36, 0.36, 0.36], a.refugio ? TONO.calida : TONO.turquesa, { emite: a.refugio ? 1.1 : 0.55 });
  }
  L.pon(CILINDRO, [0, 2.55, -8], [0.08, 0.8, 0.08], TONO.casco);
  L.pon(ESFERA, [0, 2.98, -8], [0.2, 0.2, 0.2], TONO.magenta, { emite: 1.4 });
}
function plaza(L) {
  L.pon(CILINDRO, [0, 0.13, 0], [1.5, 0.26, 1.5], TONO.hormigon);
  L.pon(CILINDRO, [0, 0.32, 0], [0.9, 0.14, 0.9], TONO.casco, { brillo: 0.4 });
  L.pon(CILINDRO, [0, 1.05, 0], [0.12, 1.5, 0.12], TONO.casco, { brillo: 0.4 });
  L.pon(ESFERA, [0, 1.95, 0], [0.46, 0.46, 0.46], TONO.turquesa, { emite: 1.5 });
  L.pon(CILINDRO, [0, 1.72, 0], [0.62, 0.05, 0.62], TONO.cobre, { brillo: 0.6 });
}
function exterior(L, a, con) {
  if (!con.huerto) for (const z of [-4.2, -5.7]) {
    L.pon(CUBO, [-5.8, 0.12, z], [3, 0.24, 0.84], TONO.madera);
    L.pon(CUBO, [-5.8, 0.24, z], [2.84, 0.04, 0.68], TONO.tierra);
    for (let i = 0; i < 9; i++) for (const s of [-0.17, 0.17]) {
      const alto = 0.2 + 0.09 * ((i * 7 + (s > 0 ? 3 : 0)) % 4) / 3;
      L.pon(CONO, [-7 + i * 0.3, 0.26 + alto / 2, z + s], [0.17, alto, 0.17], TONO.planta);
      if ((i + (s > 0 ? 1 : 0)) % 3 === 0) L.pon(ESFERA, [-7 + i * 0.3, 0.29 + alto, z + s], [0.075, 0.075, 0.075], TONO.magenta, { emite: 0.4 });
    }
  }
  if (!con.farola) [[-2.3, 4.6], [2.3, 4.6], [-2.5, -2.7], [2.5, -2.7]].forEach(([x, z], i) => {
    L.pon(CILINDRO, [x, 1.05, z], [0.09, 2.1, 0.09], TONO.oscuro);
    L.pon(CILINDRO, [x, 0.06, z], [0.24, 0.12, 0.24], TONO.hormigon);
    L.pon(ESFERA, [x, 2.2, z], [0.27, 0.27, 0.27], TONO.calida, { emite: a.danada && i % 3 === 1 ? 0.05 : 1.5 });
  });
  if (!con.cajas) {
    L.pon(CUBO, [-5.25, 0.26, 5.95], [0.56, 0.52, 0.56], TONO.madera, { giro: 0.12 });
    L.pon(CUBO, [-4.7, 0.21, 5.85], [0.42, 0.42, 0.42], TONO.teja, { giro: -0.2 });
    L.pon(CUBO, [-5.18, 0.72, 5.95], [0.4, 0.4, 0.4], TONO.cobre, { giro: 0.5 });
  }
  if (!con.bidones) for (const [x, z, c] of [[7.95, 5, TONO.teja], [8.5, 5.3, TONO.cobre]]) {
    L.pon(CILINDRO, [x, 0.42, z], [0.54, 0.84, 0.54], c, { brillo: 0.35 });
    L.pon(CILINDRO, [x, 0.42, z], [0.57, 0.08, 0.57], TONO.oscuro);
  }
  if (!con.jardinera) { L.pon(CUBO, [3.7, 0.33, -4.5], [3.2, 0.66, 0.3], TONO.hormigon); L.pon(CUBO, [3.7, 0.69, -4.5], [3.3, 0.08, 0.4], TONO.muro); }
  if (con.campo) return;
  // Orilla: rocas y plantas que alumbran, siempre fuera de donde se anda
  for (let i = 0; i < 30; i++) {
    const g = i * 2.39996, r = SUELO.paseo + 0.55 + ((i * 37) % 10) / 14, x = Math.sin(g) * r, z = Math.cos(g) * r, k = 0.32 + ((i * 53) % 10) / 14;
    if (x < -9 && Math.abs(z - 3) < 2.4) continue; // el muelle
    if (i % 3) L.pon(ESFERA, [x, 0.03, z], [k * 1.3, k, k], TONO.roca, { giro: g, brillo: 0.15 });
    else {
      L.pon(CILINDRO, [x, k * 0.6, z], [0.05, k * 1.2, 0.05], [0.07, 0.2, 0.18]);
      L.pon(ESFERA, [x, k * 1.25, z], [0.2, 0.26, 0.2], i % 2 ? TONO.magenta : TONO.turquesa, { emite: 0.9 });
    }
  }
}
function escombros(L) {
  const trozos = [[2.5, 0.5, 0.62, 0.42, 0.5], [2.95, 0.85, 0.5, 0.6, 0.42], [2.45, 1.35, 0.72, 0.5, 0.6], [2.9, 1.75, 0.55, 0.38, 0.66], [2.55, 2.2, 0.6, 0.55, 0.44], [2.95, 2.5, 0.42, 0.34, 0.4], [2.7, 1.1, 0.34, 0.8, 0.28], [2.68, 2, 0.3, 0.72, 0.3]];
  trozos.forEach(([x, z, a, b, c], i) => L.pon(CUBO, [x, b * 0.34, z], [a, b, c], i % 3 === 1 ? TONO.cobre : TONO.hormigon, { giro: i * 1.31, inclina: 0.35 * Math.sin(i * 2.1) }));
  for (const [x, z] of [[2.75, 0.75], [2.6, 1.7], [2.85, 2.3]]) L.pon(ESFERA, [x, 0.12, z], [0.26, 0.18, 0.26], TONO.ambar, { emite: 0.75 });
  for (const [x, z, g] of [[2.35, 0.95, 0.5], [3, 1.45, -0.7]]) L.pon(CILINDRO, [x, 0.42, z], [0.05, 0.9, 0.05], TONO.oscuro, { giro: g, inclina: 0.6 });
}

// EV09.3: lo que dejó cada encargo. Todo cae fuera de donde se anda (la orilla o el mar): no cambia rutas ni choques.
const OBRAS = Object.freeze({
  ESCUDO(L) {
    for (const g of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) {
      const x = Math.sin(g) * 12.75, z = Math.cos(g) * 12.75;
      L.pon(CILINDRO, [x, 0.14, z], [0.95, 0.28, 0.95], TONO.hormigon);
      L.pon(CONO, [x, 1.6, z], [0.62, 2.8, 0.62], TONO.casco, { brillo: 0.5 });
      L.pon(CILINDRO, [x, 2.35, z], [0.82, 0.08, 0.82], TONO.turquesa, { emite: 0.9 });
      L.pon(ESFERA, [x, 3.15, z], [0.42, 0.42, 0.42], TONO.turquesa, { emite: 1.6 });
    }
  },
  BARRIO(L) {
    [[14.6, -3.2, TONO.teja], [15.3, -0.9, TONO.cobre], [14.6, 1.5, TONO.teja]].forEach(([x, z, tejado]) => {
      for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) L.pon(CILINDRO, [x + a, 0.1, z + b], [0.13, 0.8, 0.13], TONO.madera);
      L.pon(CUBO, [x, 0.5, z], [1.7, 0.1, 1.7], TONO.madera);
      L.pon(CUBO, [x, 1.05, z], [1.35, 1, 1.35], TONO.muro);
      L.pon(CONO, [x, 1.9, z], [2.05, 0.75, 2.05], tejado, { brillo: 0.2 });
      L.pon(CUBO, [x - 0.69, 1.05, z], [0.04, 0.42, 0.5], TONO.calida, { emite: 1 });
    });
    L.pon(CUBO, [13.5, 0.46, -0.9], [2.1, 0.08, 0.6], TONO.madera);
    L.pon(CUBO, [14.3, 0.46, -0.9], [0.5, 0.08, 5.4], TONO.madera);
  },
  COLONIA_LUNAR(L) {
    L.pon(CILINDRO, [-3.4, 0.7, -12.15], [0.24, 1.4, 0.24], TONO.casco, { brillo: 0.4 });
    L.pon(CONO, [-3.4, 1.75, -12.15], [1.7, 0.6, 1.7], TONO.muro, { giro: 0.4, inclina: PI - 0.6, brillo: 0.4 });
    L.pon(ESFERA, [-3.2, 2.2, -11.75], [0.18, 0.18, 0.18], TONO.calida, { emite: 1.6 });
  },
  MERCADO(L) {
    L.pon(ESFERA, [-13.4, 0.1, 0.6], [3.2, 1, 1.35], TONO.madera, { brillo: 0.2 });
    L.pon(CUBO, [-13.4, 0.5, 0.6], [2.4, 0.1, 0.95], TONO.cobre);
    L.pon(CILINDRO, [-13.4, 1.7, 0.6], [0.09, 2.4, 0.09], TONO.oscuro);
    L.pon(CUBO, [-13.4, 1.9, 0.6], [1.5, 1.2, 0.04], [0.2, 0.62, 0.4], { giro: 0.25, emite: 0.15 });
    [[-12.7, TONO.ambar], [-13.05, TONO.magenta], [-14.1, TONO.turquesa]].forEach(([x, c], i) => L.pon(CUBO, [x, 0.72, 0.6 + (i - 1) * 0.16], [0.3, 0.34, 0.3], c, { giro: i * 0.4 }));
    L.pon(ESFERA, [-13.4, 2.95, 0.6], [0.16, 0.16, 0.16], TONO.calida, { emite: 1.5 });
  },
  FARO(L) {
    L.pon(CILINDRO, [7.2, 0.1, 13.6], [1.5, 0.4, 1.5], TONO.magenta, { brillo: 0.3 });
    L.pon(CONO, [7.2, 1.5, 13.6], [0.8, 2.6, 0.8], TONO.muro);
    L.pon(ESFERA, [7.2, 2.95, 13.6], [0.55, 0.55, 0.55], TONO.calida, { emite: 1.9 });
    L.pon(CILINDRO, [7.2, 2.95, 13.6], [0.85, 0.05, 0.85], TONO.oscuro);
  },
  DESPENSA(L) {
    for (const [x, z] of [[2.6, -12.35], [3.75, -12.05]]) {
      L.pon(CILINDRO, [x, 0.75, z], [0.95, 1.5, 0.95], TONO.casco, { brillo: 0.4 });
      L.pon(ESFERA, [x, 1.5, z], [0.95, 0.5, 0.95], TONO.casco, { brillo: 0.4 });
      L.pon(CILINDRO, [x, 0.95, z], [0.98, 0.1, 0.98], TONO.ambar, { emite: 0.8 });
    }
  },
});

/** Lo que no se mueve de la colonia. `aspecto`: superficie.aspectoDe(). `con`: qué hay ya como modelo y no hace falta con piezas. */
export function piezasFijas(aspecto = {}, con = {}) {
  const L = crearLista();
  if (!con.nave) nave(L);
  if (!con.campo) plataforma(L); // el campo nuevo ya trae la pista, las rocas y las plantas
  puerto(L, aspecto, con); if (!con.taller) taller(L, aspecto); if (!con.cupula) refugio(L, aspecto); if (!con.fuente) plaza(L); exterior(L, aspecto, con);
  if (aspecto.danada && !con.escombros) escombros(L);
  for (const o of aspecto.obras || []) if (!MODELOS_DE_OBRA[o]?.every((n) => con[n])) OBRAS[o]?.(L);
  return L;
}

/** Luces que alumbran alrededor: posición, fuerza y color. */
export function lucesDe(aspecto = {}) {
  const calida = [1, 0.62, 0.28], turquesa = [0.12, 0.75, 0.7];
  return [
    ...[[-2.3, 4.6], [2.3, 4.6], [-2.5, -2.7], [2.5, -2.7]].map(([x, z], i) => ({ pos: [x, 2.1, z], fuerza: aspecto.danada && i % 3 === 1 ? 0 : 2.4, color: calida })),
    { pos: [0, 1.95, 0], fuerza: 2.2, color: turquesa },
    { pos: [-4.7, 0.9, 2.4], fuerza: 1.5, color: calida },
    { pos: [4.7, 0.9, 1.6], fuerza: aspecto.danada ? 0.5 : 1.5, color: [1, 0.5, 0.16] },
    { pos: [0, 0.8, -4.7], fuerza: 1.4, color: turquesa },
    ...lucesDePlaza(aspecto.plaza),
  ];
}

// ------------------------------------------------------------------ personas
const PIEL = [[0.62, 0.38, 0.25], [0.36, 0.2, 0.12], [0.72, 0.48, 0.34], [0.28, 0.16, 0.1], [0.55, 0.33, 0.21], [0.45, 0.27, 0.17]];
const PELO = [[0.32, 0.12, 0.05], [0.03, 0.025, 0.03], [0.1, 0.05, 0.03], [0.05, 0.035, 0.03], [0.40, 0.255, 0.105], [0.16, 0.16, 0.18]];
const ROPA = Object.freeze({
  AGRICULTORA: [[0.16, 0.4, 0.2], [0.16, 0.12, 0.09]], MECANICO: [[0.62, 0.25, 0.06], [0.08, 0.1, 0.16]], MEDICA: [[0.66, 0.74, 0.78], [0.12, 0.34, 0.38]],
  CARTOGRAFO: [[0.13, 0.2, 0.46], [0.2, 0.15, 0.1]], COCINERO: [[0.7, 0.68, 0.62], [0.12, 0.12, 0.15]], GUARDIA: [[0.09, 0.14, 0.25], [0.05, 0.07, 0.11]],
});
const OJOS = [0.01, 0.012, 0.02];

/** Añade a la lista las piezas de una persona. `p`: x, z, rumbo, paso, anda (0 a 1), oficio y actividad; `t`: reloj de escena. */
export function piezasPersona(L, p, i, t, quieto = false) {
  const s = Math.sin(p.rumbo), c = Math.cos(p.rumbo), reloj = quieto ? 0 : t + i * 1.7;
  const [camisa, pantalon] = ROPA[p.oficio] || ROPA.GUARDIA, piel = PIEL[i % PIEL.length], pelo = PELO[i % PELO.length];
  const parado = 1 - p.anda, sentada = p.actividad === 'DESCANSAR' ? parado : 0;
  const baja = -0.27 * sentada, respira = Math.sin(reloj * 1.9) * 0.008;
  const lugar = (x, y, z) => [p.x + c * x + s * z, y + baja, p.z - s * x + c * z];
  const pon = (malla, [x, y, z], tam, color, mas = {}) => L.pon(malla, lugar(x, y, z), tam, color, { ...mas, giro: p.rumbo + (mas.giro || 0) });
  // Extremidad colgada de una articulación: `a` la adelanta (negativo) o la atrasa.
  const miembro = (x, y, z, largo, grosor, a, color) => {
    pon(CILINDRO, [x, y - Math.cos(a) * largo / 2, z - Math.sin(a) * largo / 2], [grosor, largo, grosor], color, { inclina: a });
    return [x, y - Math.cos(a) * largo, z - Math.sin(a) * largo];
  };
  const zancada = Math.sin(p.paso) * 0.62 * p.anda;
  for (const lado of [-1, 1]) {
    const [px, py, pz] = miembro(lado * 0.085, 0.45, 0, 0.4, 0.13, lado * zancada - 1.35 * sentada, pantalon);
    pon(CUBO, [px, Math.max(0.05 - baja, py), pz + 0.04], [0.12, 0.09, 0.21], OJOS);
  }
  pon(ESFERA, [0, 0.66 + respira, 0], [0.37, 0.52, 0.27], camisa);
  pon(CILINDRO, [0, 0.48, 0], [0.3, 0.08, 0.22], pantalon);
  // Brazos según lo que hace: trabaja, come, charla o descansa
  let izq = -zancada * 0.9, der = zancada * 0.9;
  if (p.actividad === 'TRABAJAR') { const golpe = p.oficio === 'MECANICO' ? Math.abs(Math.sin(reloj * 3.1)) : 0.5 + 0.5 * Math.sin(reloj * 1.4); der += parado * (-1.7 + golpe * 0.95); izq += parado * -0.75; }
  else if (p.actividad === 'COMER') der += parado * (-1.5 - 0.5 * Math.sin(reloj * 1.6));
  else if (p.actividad === 'SOCIALIZAR') { der += parado * (-0.8 + 0.4 * Math.sin(reloj * 2.3)); izq += parado * (-0.5 - 0.3 * Math.sin(reloj * 1.7)); }
  else { der += parado * -0.7; izq += parado * -0.7; }
  const manos = [[-1, izq], [1, der]].map(([lado, a]) => { const m = miembro(lado * 0.215, 0.82, 0, 0.34, 0.09, a, camisa); pon(ESFERA, m, [0.1, 0.1, 0.1], piel); return m; });
  // Cabeza, pelo y ojos
  pon(CILINDRO, [0, 0.9, 0], [0.1, 0.1, 0.1], piel);
  pon(ESFERA, [0, 1.05, 0], [0.27, 0.29, 0.27], piel);
  pon(ESFERA, [0, 1.095, -0.03], [0.3, 0.25, 0.28], pelo);
  for (const lado of [-1, 1]) pon(ESFERA, [lado * 0.052, 1.05, 0.121], [0.036, 0.05, 0.03], OJOS, { brillo: 0.8 });
  distintivo(p.oficio, (parte, malla, [x, y, z], tam, color, mas) => { const m = parte === 'mano' ? manos[1] : [0, 0, 0]; pon(malla, [m[0] + x, m[1] + y, m[2] + z], tam, color, mas); });
}

// Lo que distingue su oficio, con forma y no solo con color. `poner(parte, …)`: en la cabeza y el torso, medido desde el suelo;
// en la mano, desde la mano.
function distintivo(oficio, poner) {
  switch (oficio) {
    case 'AGRICULTORA':
      poner('cabeza', CILINDRO, [0, 1.18, 0], [0.56, 0.035, 0.56], [0.62, 0.46, 0.2]); poner('cabeza', CILINDRO, [0, 1.24, 0], [0.28, 0.13, 0.28], [0.58, 0.42, 0.18]); break;
    case 'MECANICO':
      poner('cabeza', ESFERA, [0, 1.13, 0], [0.33, 0.24, 0.33], [0.85, 0.42, 0.06], { brillo: 0.5 }); poner('cabeza', CUBO, [0, 1.12, 0.17], [0.26, 0.03, 0.14], [0.85, 0.42, 0.06]);
      poner('mano', CUBO, [0, 0.02, 0.09], [0.05, 0.05, 0.28], [0.4, 0.45, 0.5], { brillo: 0.8 }); break;
    case 'MEDICA':
      poner('torso', CILINDRO, [0, 0.47, 0], [0.36, 0.3, 0.27], ROPA.MEDICA[0]); poner('torso', CUBO, [0.1, 0.74, 0.125], [0.09, 0.09, 0.02], [0.1, 0.9, 0.82], { emite: 0.7 }); break;
    case 'CARTOGRAFO':
      poner('torso', CILINDRO, [0, 0.87, 0.01], [0.24, 0.1, 0.24], [0.8, 0.2, 0.36]); poner('mano', CILINDRO, [0, 0.03, 0.1], [0.07, 0.34, 0.07], [0.6, 0.4, 0.14], { inclina: TUMBADO, brillo: 0.7 }); break;
    case 'COCINERO':
      poner('cabeza', CILINDRO, [0, 1.24, -0.01], [0.24, 0.2, 0.24], [0.85, 0.85, 0.82]); poner('cabeza', ESFERA, [0, 1.35, -0.01], [0.34, 0.16, 0.34], [0.85, 0.85, 0.82]); break;
    default:
      poner('cabeza', ESFERA, [0, 1.09, 0], [0.34, 0.31, 0.34], [0.1, 0.16, 0.28], { brillo: 0.6 }); poner('cabeza', CUBO, [0, 1.06, 0.14], [0.22, 0.06, 0.05], [0.1, 0.9, 0.82], { emite: 0.9 });
  }
}

// ------------------------------------------------------------------ con el modelo (EV10.2)
const VAQUERO = [0.060, 0.115, 0.250], BATA = [0.70, 0.735, 0.77], COCINA = [0.74, 0.72, 0.67], AZUL = [0.085, 0.175, 0.43], NOCHE = [0.060, 0.095, 0.190];
const VESTUARIO = Object.freeze({ // lo que lleva puesto cada oficio (herramientas/arte/gente.py)
  AGRICULTORA: { camisa: [0.105, 0.335, 0.125], manga: [0.105, 0.335, 0.125], prenda: VAQUERO, pantalon: VAQUERO, adorno: [0.74, 0.115, 0.105], cuero: [0.215, 0.098, 0.042] },
  MECANICO: { camisa: [0.60, 0.215, 0.045], manga: [0.60, 0.215, 0.045], prenda: [0.055, 0.078, 0.150], pantalon: [0.085, 0.105, 0.165], adorno: [0.88, 0.46, 0.030], cuero: [0.235, 0.115, 0.050] },
  MEDICA: { camisa: [0.050, 0.315, 0.335], manga: BATA, prenda: BATA, pantalon: [0.050, 0.285, 0.305], adorno: [0.74, 0.115, 0.150], cuero: [0.300, 0.125, 0.055] },
  CARTOGRAFO: { camisa: [0.72, 0.67, 0.56], manga: AZUL, prenda: AZUL, pantalon: [0.340, 0.240, 0.140], adorno: [0.70, 0.085, 0.235], cuero: [0.265, 0.120, 0.050] },
  COCINERO: { camisa: COCINA, manga: COCINA, prenda: COCINA, pantalon: [0.075, 0.080, 0.110], adorno: [0.66, 0.130, 0.050], cuero: [0.095, 0.052, 0.034] },
  GUARDIA: { camisa: NOCHE, manga: NOCHE, prenda: [0.165, 0.260, 0.430], pantalon: [0.050, 0.068, 0.125], adorno: [0.020, 0.310, 0.330], cuero: [0.085, 0.070, 0.070] },
});
/** El color de un material del habitante para esa persona, o null si es el suyo de siempre. */
export function colorPersona(p, i, material) {
  if (p.ropa) return p.ropa[material] || null; // quien no es del censo trae su ropa (plaza-obras.js)
  return (material === 'piel' ? PIEL[i % PIEL.length] : material === 'pelo' ? PELO[i % PELO.length] : (VESTUARIO[p.oficio] || VESTUARIO.GUARDIA)[material]) || null;
}
// EV10.3 · El polvo que levanta la nave al tocar suelo. `t`: segundos desde que empezó a bajar.
export const CONTACTO_S = 1.5; // cuándo pisa el tren en la animación «Aterrizar»
const PATAS = [[-0.72, 9.45], [0.72, 9.45], [0, 10.85]], POLVO_S = 1.1;
export function piezasPolvo(L, t) {
  const k = t === null ? -1 : (t - CONTACTO_S) / POLVO_S;
  if (k <= 0 || k >= 1) return;
  PATAS.forEach(([x, z], i) => { for (let n = 0; n < 5; n++) {
    const a = n * 1.2566 + i, r = 0.25 + 0.75 * Math.sqrt(k), alto = 0.16 * Math.sin(Math.PI * k) + 0.01;
    L.pon(ESFERA, [x + Math.sin(a) * r, alto * 0.5, z + Math.cos(a) * r], [0.34 * (0.5 + k), alto, 0.34 * (0.5 + k)], [0.34, 0.33, 0.31], { brillo: 0 });
  } });
}
