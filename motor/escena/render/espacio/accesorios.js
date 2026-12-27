// Lo que cuelga del soporte exterior de la nave (herramientas/arte/accesorios.py): dónde va, cómo se mueve al usarlo y lo que deja detrás: la red
// tendida, el cable y la garra del ancla. También lo del campo de pruebas. Sin WebGL.
import { giroDe, porGiro } from '../glb.js';
import { MODELO } from '../modelos.js';
import { largo, restar, sumar, unitario, escalar } from '../../solidos.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], gira = (l, eje, a) => { l.r = porGiro(l.r, giroDe(eje, a)); }, talla = (l, x, y = x, z = x) => { l.s = [l.s[0] * x, l.s[1] * y, l.s[2] * z]; }, NADA = 0.001;
/** `a`: lo que cuenta accesorio.js en su vista(). */
const MUEVE = Object.freeze({
  RED(n, l, a, t) { if (n.startsWith('tambor')) { gira(l, X, a.abre * 9); talla(l, 1, 1 - 0.35 * a.abre, 1 - 0.35 * a.abre); } else if (n.startsWith('brazo')) { const k = +n[6]; gira(l, X, (k < 2 ? 1 : -1) * 0.55 * a.abre + 0.02 * Math.sin(t * 5 + k)); } },
  SELLADOR(n, l, a) { const k = /^gel_(\d)/.exec(n)?.[1]; if (k) talla(l, 1, 1, a.cargas > +k ? 1 : NADA); },
  PRISMA_RUTA(n, l, a, t) { if (n.startsWith('anillo')) gira(l, Z, t * (0.4 + 5 * a.brilla)); else if (n.startsWith('cristal')) { gira(l, X, 0.25 * Math.sin(t * 0.8) * (1 - a.brilla)); gira(l, Z, t * (0.6 + 7 * a.brilla)); } },
  PRISMA_DESVIO(n, l, a, t) { const k = /^petalo_(\d)/.exec(n)?.[1]; if (k) { const g = Math.PI * +k / 3; gira(l, [-Math.sin(g), Math.cos(g), 0], 1.25 * a.brilla + 0.03 * Math.sin(t * 2 + +k)); } else if (n.startsWith('cristal')) talla(l, 1 + 0.5 * a.brilla); },
  ANCLA(n, l, a, t) { if (n.startsWith('arpon') && a.fuera) talla(l, NADA); else if (n.startsWith('tambor') && a.fuera) gira(l, X, Math.sin(t * 30) * 0.12 * a.tension); },
  REFUERZO(n, l, a, t) { const k = /^bobina_(\d)/.exec(n)?.[1]; if (k) { const e = Math.max(0, Math.min(1, a.brilla * 5 - +k)); talla(l, 1 + 0.16 * e); gira(l, Z, e * t * 9); } },
});
const SOPORTE = Object.freeze({ donde: [0, -0.095, 0.02], talla: 0.40 }), MODELO_SOPORTE = Object.freeze(Object.fromEntries(Object.keys(MUEVE).map((k) => [k, MODELO[`SOPORTE_${k}`]]))), BRILLO = Object.freeze({ PRISMA_RUTA: 'cristal_r', PRISMA_DESVIO: 'cristal_d', REFUERZO: 'arco_l' });
/** Para la vitrina del puerto: el mismo movimiento, sin nave. */
export const muestraDe = (cual) => ({ modelo: MODELO_SOPORTE[cual], retoque: (n, l, k, t) => MUEVE[cual](n, l, { abre: k, brilla: k, cargas: 2, fuera: false, tension: 0 }, t) });
export const modelosDeAccesorio = (a) => (a ? [MODELO_SOPORTE[a.cual], ...(a.cual === 'RED' ? [MODELO.RED_ABIERTA] : a.cual === 'ANCLA' ? [MODELO.ARPON_CLAVADO] : [])] : []);
const simple = (modelo, hasta, retoque = null) => ({ modelo, escala: (c) => c.escala || 1, hasta: (c) => hasta * (c.escala || 1), ...(retoque ? { retoque } : {}) });
export const FORMAS_ACCESORIOS = Object.freeze({
  placa_prueba: simple(MODELO.PLACA_PRUEBA, 1.6), fardo_suelto: simple(MODELO.FARDO_SUELTO, 0.6), torre_prueba: simple(MODELO.TORRE_PRUEBA, 1, (n, l, c) => { if (n.startsWith('cuello')) { gira(l, Y, c.vira || 0); gira(l, X, -(c.alza || 0)); } }),
  baliza_muda: simple(MODELO.BALIZA_MUDA, 0.9, (n, l, c, t) => { if (n.startsWith('luz')) { talla(l, c.despierta ? 1 + 0.06 * Math.sin(t * 5) : NADA); gira(l, Y, t); } }),
});
const mundo = (pos, D, A, F, k) => new Float32Array([...D.map((v) => -v * k), 0, ...A.map((v) => v * k), 0, ...F.map((v) => v * k), 0, ...pos, 1]);
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mirando = (pos, hacia, arriba, k) => { const F = unitario(hacia, [0, 0, 1]), D = unitario(cruz(F, Math.abs(F[0] * arriba[0] + F[1] * arriba[1] + F[2] * arriba[2]) > 0.96 ? [0.3, 0.1, 0.95] : arriba)), A = cruz(D, F); return mundo(pos, D, A, F, k); };
/** Desde dentro no se ve el soporte, que va debajo; sí lo que ha soltado. */
export function colocarAccesorio(pon, nave, t) {
  const a = nave?.accesorio; if (!a) return; const { derecha: D, arriba: A, frente: F } = nave.ejes;
  if (!nave.cabina) { const [x, y, z] = SOPORTE.donde, pos = sumar(sumar(sumar(nave.pos, D, x), A, y), F, z), luz = BRILLO[a.cual]; pon('soporte', MODELO_SOPORTE[a.cual], pos, { radio: 0.3, mundo: mundo(pos, D, A, F, SOPORTE.talla), retoque: (n, l) => MUEVE[a.cual](n, l, a, t), ...(luz ? { tinte: (m) => [...m.color, m.emite * (m.nombre === luz ? 0.5 + 2.6 * (a.brilla || 0) : 1)] } : {}) }); }
  if (a.red) { const r = a.red, hacia = r.presa ? F : restar(nave.pos, r.pos); pon('red', MODELO.RED_ABIERTA, r.pos, { radio: 1.3, mundo: mirando(r.pos, hacia, A, (r.presa ? 0.62 : 0.44) * Math.max(0.15, r.abre)) }); }
  if (a.cable) pon('garra', MODELO.ARPON_CLAVADO, a.cable.hasta, { radio: 0.3, mundo: mirando(a.cable.hasta, restar(a.cable.hasta, a.cable.desde), A, 0.38) });
}
/** Las cuerdas: cuatro tirantes a la red y el cable del ancla, que se pone rojo antes de soltarse. */
export function atarAccesorio(pincel, nave, colores, avisa) {
  const a = nave?.accesorio; if (!a) return; const { derecha: D, arriba: A, frente: F } = nave.ejes;
  if (a.red && !a.red.presa) { const popa = sumar(sumar(nave.pos, A, -0.14), F, -0.18); for (const [s, h] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) pincel.trazo(popa, sumar(sumar(a.red.pos, D, s * 0.30 * a.red.abre), A, h * 0.30 * a.red.abre), colores.verde, 0.35, 0.010); }
  const c = a.cable; if (c) { const color = c.tension >= avisa ? colores.alerta : colores.oro, n = 6; let antes = c.desde; const v = restar(c.hasta, c.desde), cuelga = 0.05 * largo(v) * Math.max(0, 0.5 - c.tension); for (let i = 1; i <= n; i++) { const k = i / n, p = sumar(sumar(c.desde, v, k), escalar(A, -Math.sin(k * Math.PI) * cuelga)); pincel.trazo(antes, p, color, 0.95, 0.018 + 0.012 * c.tension); antes = p; } pincel.halo(c.hasta, color, 0.4 + 0.4 * c.tension, 0.3); }
}
