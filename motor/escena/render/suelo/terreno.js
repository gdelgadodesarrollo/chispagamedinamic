// El asteroide en números: su borde, los caminos y dónde crece la hierba. Sin WebGL. Cada nivel trae su `mapa`:
// { caminos: [[x1, z1, x2, z2, ancho], …], claros: [[x, z, r], …], plaza: [x, z, r] }. Adaptado de la isla de Chispagame.
import * as MT from '../../../comun/mates.js';
export const NIVEL_MAR = -60;              // aquí no hay mar: queda tan abajo que nada lo toca
export const MEDIO_MAPA = 24, ORILLA = 20; // el mapa del suelo cubre de -24 a 24
const ONDAS = Object.freeze([[3, 1.2, 0.8], [5, 0.4, 0.55], [9, 2.0, 0.3], [17, 0.7, 0.16]]);
const RALA = Object.freeze([1.9, 0.7]);    // a cuánto del borde empieza a faltar la hierba y dónde se acaba
export const TRAMOS_MAX = 72;

const rampa = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A qué distancia del centro se acaba el suelo en ese rumbo (atan2(x, z)). */
export const costa = (rumbo) => ONDAS.reduce((r, [n, f, k]) => r + MT.sin(rumbo * n + f) * k, ORILLA);
export const altura = () => 0;
/** Los caminos y los claros de un mapa, como tramos. */
export const tramosDe = (mapa) => [...mapa.caminos, ...(mapa.claros || []).map(([x, z, r]) => [x, z, x + 0.01, z, r])];
export function aCamino(mapa, x, z) {
  let d = MT.hypot(x - mapa.plaza[0], z - mapa.plaza[1]) - mapa.plaza[2];
  for (const [ax, az, bx, bz, ancho] of tramosDe(mapa)) {
    const vx = bx - ax, vz = bz - az, k = Math.min(1, Math.max(0, ((x - ax) * vx + (z - az) * vz) / Math.max(1e-6, vx * vx + vz * vz)));
    d = Math.min(d, MT.hypot(x - ax - vx * k, z - az - vz * k) - ancho);
  }
  return d;
}
const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export const GLSL_TERRENO = `
const float MEDIO_MAPA = ${f(MEDIO_MAPA)};
uniform vec3 uPlaza;
float costa(vec2 p){ float a = atan(p.x, p.y); return ${f(ORILLA)}${ONDAS.map(([n, g, k]) => ` + ${f(k)} * sin(a * ${f(n)} + ${f(g)})`).join('')}; }`;
export const GLSL_CAMINOS = `
uniform vec4 uCaminos[${TRAMOS_MAX}]; uniform float uAnchos[${TRAMOS_MAX}]; uniform int uTramos;
float aCamino(vec2 p){
  float d = distance(p, uPlaza.xy) - uPlaza.z;
  for (int i = 0; i < ${TRAMOS_MAX}; i++) { if (i >= uTramos) break; vec4 c = uCaminos[i]; vec2 v = c.zw - c.xy, q = p - c.xy; d = min(d, length(q - v * clamp(dot(q, v) / max(dot(v, v), 1e-6), 0.0, 1.0)) - uAnchos[i]); }
  return d;
}`;
export function uniformesMapa(mapa) {
  const t = tramosDe(mapa); if (t.length > TRAMOS_MAX) throw new Error(`demasiados caminos: ${t.length}`);
  const c = new Float32Array(TRAMOS_MAX * 4), a = new Float32Array(TRAMOS_MAX); t.forEach((x, i) => { c.set(x.slice(0, 4), i * 4); a[i] = x[4]; });
  return { uCaminos: c, uAnchos: a, uTramos: t.length, uPlaza: mapa.plaza };
}

// ------------------------------------------------------------------ malla
// La orilla y, por debajo, la roca que se estrecha: [parte del radio, alto].
const FALDA = [[1.004, -0.10], [1.0, -0.34], [0.985, -0.75], [0.955, -1.3], [0.90, -2.0], [0.82, -2.9], [0.70, -4.1], [0.54, -5.6], [0.34, -7.2], [0.12, -8.6]];
/** Malla del terreno: llana por arriba y roca suelta por debajo. Por vértice: posición y normal. */
export function mallaTerreno(lados = 224) {
  const pos = [0, 0, 0], indices = [], anillos = []; for (let k = 1; k <= 26; k++) anillos.push([k / 26, 0]); anillos.push(...FALDA);
  anillos.forEach(([r, y], n) => { for (let i = 0; i < lados; i++) {
    const a = (i / lados) * Math.PI * 2, bajo = n >= 26, bulto = bajo ? 1 + 0.035 * MT.sin(a * 13 + y * 2.1) + 0.045 * MT.sin(a * 7 - y * 1.3) * Math.min(1, -y) + 0.02 * MT.sin(a * 31 + y * 5) : 1;
    const R = costa(a) * r * (bajo ? 1 + (bulto - 1) * Math.min(1, -y * 0.9) : 1); pos.push(MT.sin(a) * R, bajo ? y * (1 + 0.16 * MT.sin(a * 5 + 1.3) + 0.10 * MT.sin(a * 11)) : y, MT.cos(a) * R);
  } });
  for (let i = 0; i < lados; i++) indices.push(0, 1 + i, 1 + (i + 1) % lados);
  for (let k = 0; k + 1 < anillos.length; k++) for (let i = 0; i < lados; i++) { const a = 1 + k * lados + i, b = 1 + k * lados + (i + 1) % lados; indices.push(a, a + lados, b, b, a + lados, b + lados); }
  const n = new Float32Array(pos.length);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3], u = [0, 1, 2].map((e) => pos[b + e] - pos[a + e]), v = [0, 1, 2].map((e) => pos[c + e] - pos[a + e]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const p of [a, b, c]) for (let e = 0; e < 3; e++) n[p + e] += q[e];
  }
  const v = new Float32Array(pos.length * 2);
  for (let i = 0; i < pos.length; i += 3) { const l = MT.hypot(n[i], n[i + 1], n[i + 2]) || 1; v.set([pos[i], pos[i + 1], pos[i + 2], n[i] / l, n[i + 1] / l, n[i + 2] / l], i * 2); }
  return { v, indices: new Uint16Array(indices) };
}

// ------------------------------------------------------------------ lo que crece
export function crearSorteo(semilla) { let s = semilla >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cruce = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function manchas(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = rampa(0, 1, x - i), w = rampa(0, 1, z - j);
  return (cruce(i, j) * (1 - u) + cruce(i + 1, j) * u) * (1 - w) + (cruce(i, j + 1) * (1 - u) + cruce(i + 1, j + 1) * u) * w;
}
/** Cuánta hierba hay ahí, de 0 a 1: ni en el camino, ni en los claros, ni junto al borde. */
export function crece(mapa, x, z) {
  const falta = costa(MT.atan2(x, z)) - MT.hypot(x, z) - (manchas(x * 0.9 + 40, z * 0.9) - 0.5) * 1.3; if (falta < RALA[1]) return 0;
  const camino = aCamino(mapa, x, z); if (camino < 0.02) return 0;
  return rampa(0.02, 0.42, camino) * rampa(RALA[1], RALA[0], falta) * (0.55 + 0.45 * rampa(0.25, 0.6, manchas(x * 1.7, z * 1.7)));
}
const CELDA = 4, POR_BRIZNA = 8, POR_TROZO = 500;
export function* brotarHierba(cuantas, semilla, mapa) {
  const azar = crearSorteo(semilla), celdas = new Map(), medio = ORILLA + 1.5;
  for (let n = 0, vueltas = 0; n < cuantas && vueltas < cuantas * 9; vueltas++) {
    if (vueltas % POR_TROZO === POR_TROZO - 1) yield;
    const x = (azar() * 2 - 1) * medio, z = (azar() * 2 - 1) * medio, k = crece(mapa, x, z);
    if (k <= 0 || azar() > 0.10 + 0.90 * k) continue;
    const alta = manchas(x * 0.55 + 9, z * 0.55), flor = manchas(x * 0.8 + 70, z * 0.8 + 20) > 0.55 && azar() < 0.05 ? 1 + Math.floor(manchas(x * 0.5 + 5, z * 0.5) * 2.99) : 0;
    const borde = rampa(0, 0.7, k), alto = (0.10 + 0.13 * alta * k + 0.05 * azar()) * (0.42 + 0.58 * borde) * (flor ? 1.35 : 1), clave = `${Math.floor(x / CELDA)},${Math.floor(z / CELDA)}`;
    let c = celdas.get(clave); if (!c) celdas.set(clave, c = []);
    c.push([x, z, alto, azar() * Math.PI * 2, Math.min(0.85, azar() * 0.86 + 0.3 * (1 - borde)), 0.012 + 0.010 * azar(), 0.25 + 0.55 * azar(), flor]); n++;
  }
  const datos = [], lista = [];
  for (const [clave, c] of celdas) { const [i, j] = clave.split(',').map(Number); lista.push({ desde: datos.length / POR_BRIZNA, cuantas: c.length, x: (i + 0.5) * CELDA, z: (j + 0.5) * CELDA, r: CELDA * 0.72 }); for (const b of c) datos.push(...b); }
  return { datos: new Float32Array(datos), celdas: lista };
}
