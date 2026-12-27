// Cuerpos que flotan: posición, velocidad, orientación y giro, con su masa. Lo usan la nave, el remolcador y los cazas. Puro.
// Orientación: cuaternión [x, y, z, w] que lleva de los ejes del cuerpo a los de la escena. En una nave, +X derecha, +Y arriba y -Z la proa.
// El giro `w` va en los ejes del cuerpo, en radianes por segundo.
export const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const restar = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const sumar = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const escalar = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const largo = (a) => Math.hypot(a[0], a[1], a[2]);
export const unitario = (a, otro = [0, 0, -1]) => { const l = largo(a); return l > 1e-9 ? escalar(a, 1 / l) : otro.slice(); };
export const angulo = (a, b) => Math.atan2(largo(cruz(a, b)), punto(a, b));

export const QUIETO = Object.freeze([0, 0, 0, 1]);
export function rotar([x, y, z, w], v) {
  const t = escalar(cruz([x, y, z], v), 2), u = cruz([x, y, z], t);
  return [v[0] + w * t[0] + u[0], v[1] + w * t[1] + u[1], v[2] + w * t[2] + u[2]];
}
export const desrotar = (q, v) => rotar([-q[0], -q[1], -q[2], q[3]], v);
export const porQ = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
export function girarQ(q, w, dt) {
  const g = largo(w), a = g * dt / 2, s = g > 1e-9 ? Math.sin(a) / g : dt / 2, r = porQ(q, [w[0] * s, w[1] * s, w[2] * s, Math.cos(a)]), l = Math.hypot(...r);
  return r.map((v) => v / l);
}
/** La orientación con la proa hacia `frente` y el lomo lo más cerca posible de `arriba`. */
export function mirandoA(frente, arriba = [0, 1, 0]) {
  const z = escalar(unitario(frente), -1); let x = cruz(arriba, z);
  if (largo(x) < 1e-4) x = cruz([1, 0, 0], z);
  x = unitario(x, [1, 0, 0]); const y = cruz(z, x), t = x[0] + y[1] + z[2];
  let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  const l = Math.hypot(...q); return q.map((v) => v / l);
}
/** Entre dos orientaciones, para dibujar entre dos pasos. */
export function mezclarQ(a, b, k) {
  const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * k), l = Math.hypot(...q);
  return q.map((v) => v / l);
}
export const ejesDeQ = (q) => ({ derecha: rotar(q, [1, 0, 0]), arriba: rotar(q, [0, 1, 0]), frente: rotar(q, [0, 0, -1]) });

/** `inercia`: lo que cuesta hacerlo girar. Sin decirla, la de una bola maciza de ese radio. */
export const crearCuerpo = ({ id, pos, vel = [0, 0, 0], q = QUIETO, w = [0, 0, 0], masa, radio, inercia = 0.4 * masa * radio * radio, ...resto }) => ({ ...resto, id, pos: pos.slice(), vel: vel.slice(), q: q.slice(), w: w.slice(), masa, radio, inercia, anterior: pos.slice() });
/** Dónde está un punto del cuerpo y a qué velocidad va, contando el giro: v = v_centro + ω × brazo. */
export function puntoDe(c, local) {
  const brazo = rotar(c.q, local), giro = cruz(rotar(c.q, c.w), brazo);
  return { pos: sumar(c.pos, brazo), vel: sumar(c.vel, giro), brazo };
}
/** Un empujón `j` (masa por velocidad) en un punto de la escena: cambia la velocidad y, si no pasa por el centro, el giro. */
export function empujar(c, j, donde = c.pos) {
  c.vel = sumar(c.vel, j, 1 / c.masa);
  c.w = sumar(c.w, desrotar(c.q, cruz(restar(donde, c.pos), j)), 1 / c.inercia);
}
/** Dónde está algo entre dos pasos de la simulación. Las naves van a pasos fijos y la pantalla a su ritmo: sin esto, a 144 Hz un cuadro de cada seis repite el anterior y se ve a tirones. */
export const entrePasos = (c, dt) => (dt > 0 ? { pos: sumar(c.pos, c.vel, dt), q: girarQ(c.q, c.w, dt) } : { pos: c.pos, q: c.q });
export function flotar(c, dt) { c.anterior = c.pos; c.pos = sumar(c.pos, c.vel, dt); c.q = girarQ(c.q, c.w, dt); }

const ROCE = 0.25;
/** Dos cuerpos que se tocan se separan y se empujan según su masa. `b` sin masa es algo fijo. -> { rapidez, normal, punto } del golpe o null. */
export function chocarCon(a, b, rebote = 0.25) {
  const v = restar(a.pos, b.pos), d = largo(v), minimo = a.radio + b.radio;
  if (d >= minimo) return null;
  const n = d > 1e-6 ? escalar(v, 1 / d) : [0, 1, 0], ia = 1 / a.masa, ib = b.masa ? 1 / b.masa : 0, hueco = (minimo - d) / (ia + ib), donde = sumar(b.pos, n, b.radio);
  a.pos = sumar(a.pos, n, hueco * ia); if (ib) b.pos = sumar(b.pos, n, -hueco * ib);
  const relativa = restar(a.vel, b.vel || [0, 0, 0]), entra = punto(relativa, n);
  if (entra >= 0) return { rapidez: 0, normal: n, punto: donde };
  const j = -(1 + rebote) * entra / (ia + ib), roza = sumar(relativa, n, -entra), jr = Math.min(ROCE * j, largo(roza) / (ia + ib));
  const golpe = sumar(escalar(n, j), unitario(roza, [0, 0, 0]), -jr);
  a.vel = sumar(a.vel, golpe, ia); if (ib) empujar(b, escalar(golpe, -1), donde);
  return { rapidez: -entra, normal: n, punto: donde };
}
/** Primer contacto, de 0 a 1, entre algo que va de `a0` a `a1` y una bola que a la vez va de `b0` a `b1`. Infinity si no se tocan. */
export function barrido(a0, a1, b0, b1, r) {
  const o = restar(a0, b0), d = restar(restar(a1, a0), restar(b1, b0)), c = punto(o, o) - r * r;
  if (c <= 0) return 0;
  const a = punto(d, d), b = punto(o, d), q = b * b - a * c;
  if (!a || b >= 0 || q < 0) return Infinity;
  const t = (-b - Math.sqrt(q)) / a; return t <= 1 ? t : Infinity;
}
/** Azar con memoria de un solo número, para poder seguir donde estaba al reanudar. */
export function crearAzar(semilla) {
  let s = semilla >>> 0;
  const tirar = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { tirar, entre: (a, b) => a + (b - a) * tirar(), estado: () => s };
}
