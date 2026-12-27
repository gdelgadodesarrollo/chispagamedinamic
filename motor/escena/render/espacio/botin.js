// Los cristales: las vetas que brotan de algunas rocas y los que quedan flotando al sacarlos. Cada tipo tiene siempre su forma y su color,
// aquí y en el tablero: rayo ámbar, estrella celeste y hexágono violeta. Sin WebGL: solo números.
import { ROCAS } from '../../sector.js';
import { MODELO } from '../modelos.js';

export const CRISTAL = Object.freeze({
  ENERGIA: Object.freeze({ veta: MODELO.VETA_ENERGIA, suelto: MODELO.CRISTAL_ENERGIA, luz: Object.freeze([1, 0.50, 0.08]) }),
  POLVO: Object.freeze({ veta: MODELO.VETA_POLVO, suelto: MODELO.CRISTAL_POLVO, luz: Object.freeze([0.18, 0.68, 1]) }),
  MINERAL: Object.freeze({ veta: MODELO.VETA_MINERAL, suelto: MODELO.CRISTAL_MINERAL, luz: Object.freeze([0.50, 0.24, 1]) }),
});
const LATE = Object.freeze({ veta: 1.7, suelto: 2.6 }), SUBE = 0.028, BALANCEO = 0.55, LUZ_VETA = 0.16, LUZ_SUELTO = 0.05, TOPE_LUCES = 3;
/** Un número fijo de 0 a 1 por nombre, para que no latan todos a la vez. */
export const faseDe = (id) => { let n = 7; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) % 9973; return (n * 0.6180339887) % 1; };
const latido = (t, id, ritmo, quieto) => (quieto ? 0.5 : 0.5 + 0.5 * Math.sin(t * ritmo + faseDe(id) * 6.28));

const DE_SIEMPRE = new Set(ROCAS.map((r) => r.id));
/** Las rocas del sector: las de siempre y las que traiga una misión, que llegan entre los objetos con los mismos campos. */
export const rocasDe = (objetos) => { const suyas = objetos.filter((o) => o.clase === 'roca' && !DE_SIEMPRE.has(o.id)); return suyas.length ? [...ROCAS, ...suyas] : ROCAS; };

/** Las vetas de este cuadro por roca, y los sueltos. Lo que no se conozca se deja fuera. `botin`: { vetas: [{ id, tipo, queda, golpe }], sueltos: [{ id, pos, tipo, brillo }] }. */
export function repartirBotin(botin, { t, quieto = false, rocas = ROCAS } = {}) {
  const vetas = new Map(), sueltos = [], lista = botin?.vetas || [], roca = new Map(lista.length ? rocas.map((r) => [r.id, r]) : []);
  for (const v of lista) if (CRISTAL[v.tipo] && roca.has(v.id) && v.queda > 0) vetas.set(v.id, { ...v, roca: roca.get(v.id), golpe: v.golpe || 0, aspecto: CRISTAL[v.tipo], late: latido(t, v.id, LATE.veta, quieto) });
  for (const s of botin?.sueltos || []) if (CRISTAL[s.tipo] && (s.brillo ?? 1) > 0) sueltos.push({ ...s, brillo: s.brillo ?? 1, aspecto: CRISTAL[s.tipo], late: latido(t, s.id, LATE.suelto, quieto), sube: quieto ? 0 : Math.sin(t * 1.5 + faseDe(s.id) * 6.28) * SUBE, mece: quieto ? 0 : Math.sin(t * 1.25 + faseDe(s.id) * 9) * BALANCEO });
  return { vetas, sueltos };
}
/** Cuánta luz da el cristal de una veta: menos cuanto menos queda, y un fogonazo al darle. */
export const luzDeVeta = ({ queda, golpe, late }) => 0.45 + 0.45 * queda + 0.22 * late + 2.4 * golpe;
export const luzDeSuelto = ({ brillo, late }) => brillo * (0.95 + 0.35 * late);
/** Los que más cerca están alumbran a su alrededor: la veta, a su propia roca. */
export function lucesDeBotin({ vetas, sueltos }, ojo) {
  const l = [], d = (p) => Math.hypot(p[0] - ojo[0], p[1] - ojo[1], p[2] - ojo[2]);
  for (const v of vetas.values()) { const r = v.roca, lejos = d(r.pos) || 1; l.push({ lejos, pos: r.pos.map((p, i) => p + (ojo[i] - p) / lejos * r.radio * 1.55), color: v.aspecto.luz, fuerza: LUZ_VETA * (0.3 + 3.2 * r.radio * r.radio) * (0.4 + 0.6 * v.queda + 3 * v.golpe) }); }
  for (const s of sueltos) l.push({ lejos: d(s.pos), pos: [...s.pos], color: s.aspecto.luz, fuerza: LUZ_SUELTO * s.brillo });
  return l.sort((a, b) => a.lejos - b.lejos).slice(0, TOPE_LUCES).map(({ lejos, ...x }) => x);
}
