// FloatingText & ParticleSystem: trocitos, monedas que vuelan, números de daño y etiquetas. Todo con topes fijos: nada crece sin límite.
import { MALLA } from '../motor/escena/render/piezas.js';
import { m4 } from '../motor/comun/mat.js';
import { MONEDA } from './niveles.js';
import { COLOR } from './vista.js';
const TROZOS = 420, NUMEROS = 60, VUELOS = 90, LUCES = 60;

export function crearEfectos() {
  const trozos = [], numeros = [], vuelos = [], luces = [];
  const meter = (lista, tope, x) => { if (lista.length >= tope) lista.shift(); lista.push(x); };
  const gastar = (lista, dt, paso) => { for (let i = lista.length - 1; i >= 0; i--) { const q = lista[i]; q.t += dt; if (q.t >= q.dura) { lista.splice(i, 1); q.alFin?.(); } else paso?.(q); } };
  return {
    limpiar() { trozos.length = numeros.length = vuelos.length = luces.length = 0; },
    estallar(x, y, z, colores, n, { fuerza = 4, tam = 0.14, sube = 3.5, dura = 0.8, malla = MALLA.CUBO } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = fuerza * (0.35 + Math.random() * 0.65); meter(trozos, TROZOS, { x, y, z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: sube * (0.5 + Math.random()), tam: tam * (0.6 + Math.random() * 0.8), color: colores[i % colores.length], malla, giro: a, t: 0, dura: dura * (0.7 + Math.random() * 0.6) }); } },
    numero(x, y, z, texto, { color = '#fff', tam = 24, sube = 1 } = {}) { meter(numeros, NUMEROS, { x: x + (Math.random() - 0.5) * 0.4, y, z, texto, color, tam, sube, t: 0, dura: 0.85 }); },
    volar(que, de, a, { dura = 0.38, retraso = 0, alFin = null } = {}) { meter(vuelos, VUELOS, { que, de, a, t: -retraso, dura, alFin }); },
    luz(tipo, x, y, z, color, r, dura = 0.35) { meter(luces, LUCES, { tipo, p: [x, y, z], color, r, t: 0, dura }); },
    avanzar(dt) { gastar(trozos, dt, (q) => { q.vy -= 13 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.35; q.vx *= 0.6; q.vz *= 0.6; } }); gastar(numeros, dt); gastar(vuelos, dt); gastar(luces, dt); },
    dibujar(vivas, pincel, fruta) {
      for (const q of trozos) { const s = q.tam * Math.min(1, (1 - q.t / q.dura) * 2.2); vivas.pon(q.malla, [q.x, q.y, q.z], [s, s, s], q.color, { giro: q.giro + q.t * 9, inclina: q.t * 7, emite: 0.15 }); }
      for (const v of vuelos) { if (v.t < 0) continue; const k = v.t / v.dura, a = typeof v.a === 'function' ? v.a() : v.a, p = [0, 1, 2].map((e) => v.de[e] + (a[e] - v.de[e]) * k); p[1] += Math.sin(k * Math.PI) * 1.3; if (v.que === MONEDA.ORO) vivas.pon(MALLA.CILINDRO, p, [0.30, 0.09, 0.30], COLOR.oro, { giro: v.t * 14, inclina: 1.2, brillo: 0.6, emite: 0.05 }); else fruta(vivas, ...p, 0.26); }
      for (const l of luces) { const k = l.t / l.dura; if (l.tipo === 'fuego') pincel.fuego(l.p, l.color, 0.9, l.r, k); else if (l.tipo === 'onda') pincel.aro(l.p, [0, 1, 0], l.color, (1 - k) * 1.4, l.r * (0.2 + 0.8 * Math.sqrt(k)), 0); else pincel.halo(l.p, l.color, (1 - k) * 1.2, l.r * (0.6 + 0.4 * k)); }
    },
    numeros,
  };
}

/** Del mundo a la pantalla: [x, y, profundidad] en píxeles, o null si queda detrás. */
export const aPantalla = (vp, p, W, H) => { const c = m4.aplicar(vp, [p[0], p[1], p[2], 1]); return c[3] > 0 ? [(c[0] / c[3] * 0.5 + 0.5) * W, (0.5 - c[1] / c[3] * 0.5) * H, c[3]] : null; };
const FUENTE = '"Baloo 2","Segoe UI Rounded","Nunito","Trebuchet MS","Segoe UI",system-ui,sans-serif';
const LETRAS = new Map(), LETRAS_MAX = 260, SALTO = 4; let finura = 1; // rótulos ya dibujados: trazar letras con borde en cada cuadro era lo más caro en un móvil
export const afinarLetras = (dpr) => { if (dpr !== finura) { finura = dpr; LETRAS.clear(); } };
function estampa(texto, tam, color, borde, peso) {
  const clave = `${tam}|${peso}|${color}|${borde}|${texto}`; let e = LETRAS.get(clave); if (e) { LETRAS.delete(clave); LETRAS.set(clave, e); return e; } // la recién usada, al final
  const l = document.createElement('canvas'), c = l.getContext('2d'), fuente = `${peso} ${tam}px ${FUENTE}`, grueso = Math.max(3, tam * 0.24); c.font = fuente; const ancho = c.measureText(texto).width, aire = grueso + 2, w = ancho + aire * 2, h = tam * 1.4 + aire * 2;
  l.width = Math.ceil(w * finura); l.height = Math.ceil(h * finura); c.setTransform(finura, 0, 0, finura, 0, 0); c.font = fuente; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = grueso; c.strokeStyle = borde; c.strokeText(texto, aire, h / 2); c.fillStyle = color; c.fillText(texto, aire, h / 2);
  e = { l, w: l.width / finura, h: l.height / finura, ancho, aire }; LETRAS.set(clave, e); if (LETRAS.size > LETRAS_MAX) LETRAS.delete(LETRAS.keys().next().value); return e;
}
export function letrero(c, texto, x, y, tam, color, borde = '#1b1238', peso = 900) { if (!texto || !(tam > 0)) return; const T = Math.ceil(tam / SALTO) * SALTO, e = estampa(texto, T, color, borde, peso), k = tam / T; c.drawImage(e.l, x - (c.textAlign === 'center' ? e.ancho / 2 + e.aire : e.aire) * k, y - e.h / 2 * k, e.w * k, e.h * k); }
export function barraDe(c, x, y, ancho, alto, k, color) { c.fillStyle = 'rgba(18,14,44,.86)'; c.beginPath(); c.roundRect(x - ancho / 2 - 2, y - 2, ancho + 4, alto + 4, alto / 2 + 2); c.fill(); if (k > 0.01) { c.fillStyle = color; c.beginPath(); c.roundRect(x - ancho / 2, y, Math.max(alto, ancho * k), alto, alto / 2); c.fill(); } }
export function icono(c, que, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = que === MONEDA.ORO ? '#c98208' : '#c2410f'; c.fill(); c.beginPath(); c.arc(x, y - r * 0.08, r * 0.84, 0, 7); c.fillStyle = que === MONEDA.ORO ? '#ffc93c' : '#ff8a4c'; c.fill(); if (que === MONEDA.ORO) { c.fillStyle = '#fff3b8'; c.beginPath(); c.arc(x - r * 0.22, y - r * 0.32, r * 0.24, 0, 7); c.fill(); } else { c.fillStyle = '#57c84d'; c.beginPath(); c.ellipse(x + r * 0.28, y - r * 0.95, r * 0.42, r * 0.22, -0.6, 0, 7); c.fill(); } }
