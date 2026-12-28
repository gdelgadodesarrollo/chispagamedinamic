// Disfraces de los jefes finales, para versiones de casa: otro nombre, un estandarte, tropa de otro color y bocadillos. Solo se ve: las reglas, los puntos y las repeticiones no cambian.
import { ENEMIGOS } from './niveles.js';
import { PRIMERO } from './viaje.js';
import { DISFRACES } from './disfraces.js';
import { letrero } from './efectos.js';
/** Cuántos de la tropa llevan la foto a la vez, y a qué escala. */
const LLEVAN = 4, CHICO = 0.68;
const DICE_S = 5.5, FRANJAS = ['#ffcc00', '#00247d', '#cf142b'], fotos = new Map();
export const disfraz = (indice) => DISFRACES[indice - PRIMERO + 1] || null;
export const nombreDe = (tipo, indice) => (ENEMIGOS[tipo].jefe && disfraz(indice)?.nombre) || ENEMIGOS[tipo].nombre;
/** Tiñe de rojo a quien ataca, conservando sus luces y sombras. Los helados siguen azules: eso avisa de algo. */
export function enrojecer(copia, m, indice) {
  if (!disfraz(indice)?.roja || m.frio > 0) return copia; const de = copia.color; copia.color = (q) => { const [r, g, b, luz] = de(q), l = r * 0.3 + g * 0.59 + b * 0.11; return [Math.min(1, 0.34 + l * 0.7), l * 0.16 + g * 0.06, l * 0.13 + b * 0.06, luz]; }; return copia;
}
function foto(d) { if (!d.foto) return null; let i = fotos.get(d.foto); if (!i) { i = new Image(); i.src = d.foto; fotos.set(d.foto, i); } return i.complete && i.naturalWidth ? i : null; }
/** El estandarte, con la foto tal cual o las siglas. (x, y) es el pie. */
export function estandarte(c, d, x, y, u, t) {
  const w = 104 * u, h = 128 * u, palo = 34 * u, arriba = y - palo - h, i = foto(d), cx = x + Math.sin(t * 2.2) * 2 * u; c.save(); c.fillStyle = '#5b3a1c'; c.fillRect(x - 3 * u, arriba - 10 * u, 6 * u, h + palo + 10 * u); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, arriba - 12 * u, 6 * u, 0, 7); c.fill();
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10 * u; FRANJAS.forEach((f, k) => { c.fillStyle = f; c.fillRect(cx - w / 2, arriba + k * h / 3, w, h / 3 + 1); c.shadowBlur = 0; });
  const m = 7 * u, a = w - m * 2, b = h - m * 2; if (i) { const N = i.naturalWidth, A = i.naturalHeight, [ex, ey, an] = d.encuadre || [0.5, 0.4, 1], sw = Math.min(N * an, A * a / b), sh = sw * b / a, dentro = (v, tope) => Math.max(0, Math.min(tope, v)); c.drawImage(i, dentro(N * ex - sw / 2, N - sw), dentro(A * ey - sh / 2, A - sh), sw, sh, cx - a / 2, arriba + m, a, b); } else { c.fillStyle = '#7d0f1c'; c.fillRect(cx - a / 2, arriba + m, a, b); }
  c.restore(); if (!i) letrero(c, d.siglas, cx, arriba + h / 2, 44 * u, '#ffd23f');
}
/** Los de la tropa que cargan un estandarte: siempre los mismos mientras vivan, y separados entre sí. */
export function portadores(p) { const L = []; for (const m of p.enemigos) if (L.length < LLEVAN && m.id % 3 === 0 && m.estado !== 'MUERE' && !m.hondo && !m.falso && !ENEMIGOS[m.tipo].jefe && !ENEMIGOS[m.tipo].pieza && !L.some((q) => Math.hypot(q.x - m.x, q.z - m.z) < 3)) L.push(m); return L; }
export const enPequeno = (u) => u * CHICO;
/** Lo que se dice en voz alta: quién, qué y hasta cuándo. */
export function crearBocadillos() {
  let L = [], vez = 0; const decir = (quien, texto, t) => { if (texto) L = [...L.filter((q) => q.quien !== quien), { quien, texto, hasta: t + DICE_S }]; };
  return { limpiar() { L = []; vez = 0; }, deChispa(d, n, t) { if (d?.chispa?.length) decir('CHISPA', d.chispa[Math.min(n, d.chispa.length) - 1], t); }, delJefe(d, t) { if (d?.frases?.length) decir('JEFE', d.frases[vez++ % d.frases.length], t); }, vivos(t) { L = L.filter((q) => q.hasta > t && q.hasta <= t + DICE_S); return L; } };
}
export function bocadillo(c, texto, x, y, u, ancho) {
  const tam = 16 * u, max = 250 * u, pad = 11 * u, filas = ['']; c.save(); c.font = `800 ${tam}px system-ui, sans-serif`; for (const p of texto.split(' ')) { const n = (filas.at(-1) + ' ' + p).trim(); if (c.measureText(n).width > max) filas.push(p); else filas[filas.length - 1] = n; }
  const w = Math.max(...filas.map((f) => c.measureText(f).width)) + pad * 2, h = filas.length * tam * 1.25 + pad * 1.6, cx = Math.max(w / 2 + 6, Math.min(ancho - w / 2 - 6, x)), top = Math.max(6, y - h - 14 * u);
  c.fillStyle = '#fffdf4'; c.strokeStyle = '#1b1238'; c.lineWidth = 3 * u; c.beginPath(); c.roundRect(cx - w / 2, top, w, h, 12 * u); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x - 9 * u, top + h - 1); c.lineTo(x, top + h + 13 * u); c.lineTo(x + 9 * u, top + h - 1); c.fill(); c.stroke(); c.fillRect(x - 10 * u, top + h - 3 * u, 20 * u, 3 * u);
  c.fillStyle = '#1b1238'; c.textAlign = 'center'; c.textBaseline = 'middle'; filas.forEach((f, i) => c.fillText(f, cx, top + pad * 0.8 + tam * 1.25 * (i + 0.5))); c.restore();
}
