// Seno, coseno y compañía con el mismo resultado en cualquier navegador. El lenguaje solo garantiza exactas las cuatro operaciones y la raíz:
// lo demás cambia entre Chrome, Safari y Firefox, y con eso una repetición acabaría distinta. Coeficientes de fdlibm (Sun Microsystems, uso libre).
const MEDIO = 1.5707963267948966, M1 = 1.5707963267341256, M2 = 6.077100506506192e-11, LN2A = 0.6931471803691238, LN2B = 1.9082149292705877e-10;
const kSin = (x) => { const z = x * x; return x + x * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795 + z * (0.0000027557313707070068 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10))))); };
const kCos = (x) => { const z = x * x; return 1 - 0.5 * z + z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (0.00002480158728947673 + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 + z * -1.1359647557788195e-11))))); };
const trozo = (x, mas) => { const n = Math.round(x / MEDIO), r = (x - n * M1) - n * M2; switch ((((n + mas) % 4) + 4) % 4) { case 0: return kSin(r); case 1: return kCos(r); case 2: return -kSin(r); default: return -kCos(r); } };
export const sin = (x) => trozo(x, 0), cos = (x) => trozo(x, 1);
const AT = [0.3333333333333293, -0.19999999999876483, 0.14285714272503466, -0.11111110405462356, 0.09090887133436507, -0.0769187620504483, 0.06661073137387531, -0.058335701337905735, 0.049768779946159324, -0.036531572744216916, 0.016285820115365782];
const BASE = [0.4636476090008061, 0.7853981633974483, 0.982793723247329, 1.5707963267948966];
function atan(v) {
  const neg = v < 0; let x = neg ? -v : v, id = -1; if (x >= 0.4375) { if (x < 0.6875) { id = 0; x = (2 * x - 1) / (2 + x); } else if (x < 1.1875) { id = 1; x = (x - 1) / (x + 1); } else if (x < 2.4375) { id = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { id = 3; x = -1 / x; } }
  const z = x * x; let s = 0; for (let i = 10; i >= 0; i--) s = AT[i] + z * s; s *= z; const r = id < 0 ? x - x * s : BASE[id] - (x * s - x); return neg ? -r : r;
}
export const atan2 = (y, x) => { if (x === 0) return y === 0 ? 0 : y > 0 ? MEDIO : -MEDIO; const a = atan(y / x); return x > 0 ? a : y >= 0 ? a + Math.PI : a - Math.PI; };
export const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z);
export const asin = (x) => atan2(x, Math.sqrt(Math.max(0, 1 - x * x)));
/** Potencia de exponente entero. */
export const pot = (b, n) => { let e = n < 0 ? -n : n, q = b, r = 1; while (e > 0) { if (e & 1) r *= q; q *= q; e >>= 1; } return n < 0 ? 1 / r : r; };
export const exp = (x) => { if (x < -700) return 0; const k = Math.round(x / 0.6931471805599453), r = (x - k * LN2A) - k * LN2B; let s = 1; for (let i = 14; i > 0; i--) s = 1 + s * r / i; return s * pot(2, k); };
/** Sorteo con el estado a la vista: se puede guardar a medias y seguir igual. Da los mismos números que crearSorteo. */
export function crearAzar(semilla) {
  let s = semilla >>> 0; const dar = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  dar.estado = () => s; dar.poner = (v) => { s = v >>> 0; }; return dar;
}
/** Mezcla números y textos en una semilla. */
export const semillaDe = (...L) => { let h = 2166136261; for (const x of L) for (const c of String(x) + '|') h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
/** Huella corta de cualquier estado, para comparar dos partidas sin mandarlas enteras. */
const enOrden = (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
/** Da lo mismo aunque los campos vengan en otro orden: una base de datos o un contrato pueden cambiarlo. */
export const huella = (x) => semillaDe(typeof x === 'string' ? x : JSON.stringify(x, enOrden));
