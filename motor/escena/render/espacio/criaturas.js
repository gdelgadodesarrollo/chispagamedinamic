// Cómo se mueven las criaturas (herramientas/arte/companeros.py): las alas de una no baten como las de otra, y cada una avisa con su parte del cuerpo.
// Sirve igual para la que vive en su zona, la que va a bordo y la que duerme en el puerto. Sin WebGL.
import { giroDe, porGiro } from '../glb.js';
import { MODELO } from '../modelos.js';
import { escalar, sumar, unitario } from '../../solidos.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], gira = (l, eje, a) => { l.r = porGiro(l.r, giroDe(eje, a)); }, talla = (l, k) => { l.s = l.s.map((v) => v * k); }, mezcla = (a, b, k) => a + (b - a) * k;
const lado = (n) => (n[4] === 'd' ? 1 : -1), vela = (c) => 1 - (c.duerme || 0);
/** `c`: { gesto 0–1, giroCabeza?, alzaCabeza?, ladeo, esconde, duerme, posada, paso }. `t`: segundos. */
const cabeza = (l, c, t, k = 1) => { gira(l, Y, (c.giroCabeza || 0) * k + 0.12 * Math.sin(t * 0.7) * vela(c)); gira(l, X, -(c.alzaCabeza || 0) * k + 0.55 * (c.duerme || 0)); };
const MUEVE = Object.freeze({
  FARO(n, l, c, t) { if (n.startsWith('ala')) gira(l, Z, lado(n) * (c.posada ? -1.05 + 0.75 * c.gesto + 0.04 * Math.sin(t * 1.6) : 0.15 + 0.62 * Math.sin(t * 11))); else if (n.startsWith('luz')) { gira(l, X, 0.16 * Math.sin(t * 2.1) + 0.5 * (c.duerme || 0)); talla(l, 0.75 + 0.45 * c.gesto - 0.25 * (c.duerme || 0)); } },
  REMACHE(n, l, c, t) { const k = /^placa_(\d)/.exec(n)?.[1]; if (k) { const s = +k % 2 ? -1 : 1, abre = Math.max(0, Math.min(1, c.gesto * 1.35 - 0.12 * Math.floor(k / 2))); gira(l, Z, s * (0.98 * abre + 0.03 * Math.sin(t * 3 + +k))); } },
  NIMBO(n, l, c, t) { const alza = c.gesto; if (n.startsWith('cabeza')) cabeza(l, c, t); else if (n.startsWith('cola')) { gira(l, Y, 0.28 * Math.sin(t * (1.6 + 5 * alza)) * vela(c)); gira(l, X, 0.35 * alza); } else if (n.startsWith('puas')) { talla(l, 0.55 + 0.85 * alza); gira(l, Y, 0.2 * Math.sin(t * 1.6)); } },
  COMETA(n, l, c, t) { if (n.startsWith('ala')) gira(l, Z, lado(n) * (c.posada ? -1.0 * (1 - Math.min(1, c.gesto * 1.2)) : 0.10 + 0.13 * Math.sin(t * 1.8)) + (c.ladeo || 0) * 0.35 * (c.posada ? c.gesto : 1)); else if (n.startsWith('cola')) { gira(l, Y, 0.22 * Math.sin(t * 1.3) - (c.ladeo || 0) * 0.4); gira(l, X, -0.8 * (c.duerme || 0)); } },
  TIZON(n, l, c, t) { if (n.startsWith('cabeza')) cabeza(l, c, t); else if (n.startsWith('garganta')) talla(l, 0.35 + 0.95 * c.gesto * (0.88 + 0.12 * Math.sin(t * 17)) + 0.05 * Math.sin(t * 1.4)); else if (n.startsWith('cola')) gira(l, Y, 0.35 * Math.sin(t * 1.1) * vela(c) + 1.2 * (c.duerme || 0)); },
  MIGA(n, l, c, t) { if (n.startsWith('ala')) gira(l, Z, lado(n) * mezcla(1.28 + 0.05 * Math.sin(t * 2), 0.05 + 0.22 * Math.sin(t * 9), Math.min(1, c.gesto))); },
  VELO(n, l, c, t) { const e = Math.max(c.esconde || 0, 0.75 * (c.duerme || 0)); if (n.startsWith('cabeza')) { cabeza(l, c, t, 1 - e); l.t = [l.t[0], l.t[1] - 0.02 * e, l.t[2] - 0.30 * e + 0.09 * c.gesto * (1 - e)]; talla(l, 1 - 0.45 * e); } else { const k = /^pata_(\d)/.exec(n)?.[1]; if (k) { talla(l, 1 - 0.62 * e); if (c.paso) gira(l, X, 0.45 * Math.sin(c.paso * 9 + (+k % 3 ? Math.PI : 0)) * (1 - e)); } } },
});
export const CRIATURA = Object.freeze(Object.fromEntries(Object.entries(MUEVE).map(([k, retoque]) => [k, { modelo: MODELO[`C_${k}`], retoque: (n, l, c, t) => retoque(n, l, { gesto: 0, ...c }, t) }])));
const deZona = (f) => ({ modelo: f.modelo, escala: (c) => c.escala || 1, hasta: (c) => 0.75 * (c.escala || 1), retoque: f.retoque });
/** Para la lista de modelos de las salidas (salida.js). */
export const FORMAS_CRIATURAS = Object.freeze({
  ...Object.fromEntries(Object.values(CRIATURA).map((f) => [f.modelo, deZona(f)])),
  cria_copa: { modelo: MODELO.CRIA_COPA, escala: (c) => c.escala || 1, hasta: 0.6, retoque: (n, l, c, t) => MUEVE.COMETA(n, l, { gesto: 0, ...c, posada: false }, t * 6) },
  lampara_sol: { modelo: MODELO.LAMPARA_SOL, escala: (c) => c.escala || 1, hasta: 3, retoque: (n, l, c) => { if (n.startsWith('fuego')) talla(l, c.brasa ? 1 : 0.001); } }, brasa_solar: { modelo: MODELO.BRASA_SOLAR, escala: (c) => c.escala || 1, hasta: 1.1 },
  placa_hielo: { modelo: MODELO.PLACA_HIELO, escala: (c) => (c.escala || 1) * (1 - 0.35 * (c.funde || 0)), hasta: 2.1 }, nido_copa: { modelo: MODELO.NIDO_COPA, escala: (c) => c.escala || 1, hasta: 2.8 }, pecio_brasas: { modelo: MODELO.PECIO_BRASAS, escala: (c) => c.escala || 1, hasta: 5.4 },
  espejo_pie: { modelo: MODELO.ESPEJO_PIE, escala: (c) => c.escala || 1, hasta: 1.8, retoque: (n, l, c) => { if (n.startsWith('puerta')) gira(l, Y, -1.5 * (c.gesto || 0)); } }, nidada: { modelo: MODELO.NIDADA, escala: (c) => c.escala || 1, hasta: 1.4 }, capsula_vieja: { modelo: MODELO.CAPSULA_VIEJA, escala: (c) => c.escala || 1, hasta: 1.2 },
  lienzo_claro: { modelo: MODELO.LIENZO_CLARO, escala: (c) => c.escala || 1, hasta: 1.4 }, sombra_miga: { modelo: MODELO.SOMBRA_MIGA, escala: (c) => c.escala || 1, hasta: 0.9 },
});

/** Dónde se pone cada una, en los ejes de la nave: derecha, arriba, delante. `pie`: lo que baja el modelo por debajo de su centro. */
const PIE = Object.freeze({ FARO: 0.24, REMACHE: 0.19, NIMBO: 0.37, COMETA: 0.09, TIZON: 0.12, MIGA: 0.18, VELO: 0.17 }), LOMO = Object.freeze({ donde: [0, 0.135, 0.02], talla: 0.26 }), CUADRO = Object.freeze({ donde: [0.30, -0.150, 0.64], talla: 0.085 });
/** La que va a bordo: encogida en el lomo si se mira desde fuera, y en el salpicadero si se mira desde el asiento. */
export function colocarCompanera(pon, nave, t) {
  const c = nave?.companera, f = c && CRIATURA[c.quien]; if (!f) return; const dentro = !!nave.cabina, S = dentro ? CUADRO : LOMO, { derecha, arriba, frente } = nave.ejes, ojo = dentro ? nave.cabina.ojo : nave.pos;
  const m = c.mira, k = m ? Math.min(1, c.gesto * 1.6) * (1 - c.esconde) : 0, casa = dentro ? 2.5 : 0, hacia = m ? Math.atan2(m[0], -m[2]) : 0, a = casa + Math.atan2(Math.sin(hacia - casa), Math.cos(hacia - casa)) * k, alza = m ? Math.asin(Math.max(-1, Math.min(1, m[1]))) * k : 0, propia = c.quien === 'NIMBO' || c.quien === 'TIZON' || c.quien === 'VELO';
  // De cuerpo entero hacia donde mira, salvo lo que la cabeza alcanza a girar sola; asustada, se aplasta contra el casco.
  const cuello = propia ? Math.max(-0.7, Math.min(0.7, a - casa)) : 0, vuelta = a - cuello, fr = unitario(sumar(escalar(frente, Math.cos(vuelta)), derecha, Math.sin(vuelta))), de = unitario(sumar(escalar(derecha, Math.cos(vuelta)), frente, -Math.sin(vuelta))), bota = 0.03 * Math.abs(Math.sin(t * 5)) * c.gesto, h = S.talla * (1 - 0.18 * c.esconde), v = h * (1 - 0.35 * c.esconde - 0.12 * c.duerme), rol = (c.ladeo || 0) * 0.5 * c.gesto;
  const D = unitario(sumar(de, arriba, -Math.sin(rol))), A = unitario(sumar(arriba, de, Math.sin(rol))), pos = sumar(sumar(sumar(ojo, derecha, S.donde[0]), arriba, S.donde[1] + (PIE[c.quien] + bota) * v), frente, S.donde[2]);
  pon('companera', f.modelo, pos, { ...(dentro ? { ver: 2 } : {}), radio: S.talla, mundo: new Float32Array([...D.map((x) => -x * h), 0, ...A.map((x) => x * v), 0, ...fr.map((x) => x * h), 0, ...pos, 1]), retoque: (n, l) => f.retoque(n, l, { ...c, posada: true, giroCabeza: -cuello, alzaCabeza: propia ? alza : 0 }, t) });
}
