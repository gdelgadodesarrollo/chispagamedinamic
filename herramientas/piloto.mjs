// Un jugador simulado que juega solo con órdenes, como el teclado: sus partidas se pueden grabar y repetir.
import { alguien, mover, PLANES, APERTURAS } from './jugadores.mjs'; import { cuantizar, PASO } from '../juego/ordenes.js';
/** Devuelve piloto(partida): hay que llamarlo antes de cada paso. `cambia` ajusta su manera de ser. */
/** Lo que se aprende enseguida de lo nuevo: poner la estrella en la mejor torre, recogerla, rescatar la torre robada, romper nidos y aprovechar los sucesos. Devuelve a dónde ir, o null. */
function encargo(p) {
  const e = p.est, E = e.estrella, j = p.jugador; if (!E || e.eligiendo >= 0) return null; const d = (q) => Math.hypot(q.x - j.x, q.z - j.z), vivos = p.enemigos.filter((m) => m.estado !== 'MUERE'), S = e.suceso, tranquilo = e.fase === 'ESPERA' || vivos.length < 8;
  const robada = p.pads.find((q) => q.robada > 0); if (robada) return { x: robada.x, z: robada.z }; if (E.en === 'CAIDA' && d(E) < 14) return E; if (E.en === 'LADRON' && d(E) < 12) return { x: E.x, z: E.z, cerca: 2.5 };
  const nido = vivos.find((m) => m.tipo === 'NIDO'); if (nido) return { x: nido.x, z: nido.z, cerca: 2.6 }; const muerde = vivos.find((m) => m.senal > 0 && m.blanco >= 0 && m.donde); if (muerde) return muerde.donde; if (S?.cual === 'PUENTE' && !S.roto && S.fase === 'ACTIVO' && vivos.some((m) => m.ruta === S.ruta && Math.abs(m.s - S.s) < 5)) return { x: S.mx, z: S.mz };
  if (S && S.fase === 'ACTIVO' && (S.cual === 'NAVE' || (S.cual === 'MERCADER' && e.oro >= 60)) && d(S) < 13) return S; const c = p.tesoros.find((q) => q.que === 'cristal' && d(q) < 9); if (c) return c;
  const T = p.pads.filter((q) => q.tipo === 'TORRE' && p.estrella.vale(q)).sort((a, b) => b.nivel - a.nivel || a.id - b.id)[0]; if (T && tranquilo && e.oleada >= 1) { if (E.en === 'REFUGIO' && E.espera <= 0) return { x: p.castillo.x, z: p.castillo.z, cerca: 3, usa: 'COGER' }; if (E.en === 'HEROE') return { x: T.x, z: T.z, usa: 'PONER' }; } return null;
}
const TRATO = 1; // siempre lo acepta: es la opción que más aprieta
export function crearPiloto(plan, semilla, nivel, cambia = {}) {
  let b = null, de = null, i = 0; const o = { ...alguien(semilla), ...cambia }, cual = APERTURAS[plan] ? 'abre: ' + plan : plan; if (PLANES[cual]) { o.receta = PLANES[cual](nivel); o.recluta = 99; }
  return (p) => {
    if (de !== p) { de = p; const espia = Object.create(p, { pulso: { value: () => p.ordenar('PULSO') }, meteoro: { value: () => p.ordenar('HABILIDAD') }, tomar: { value: (k) => p.ordenar('CARTA', [k]) }, elegirRama: { value: (id, r) => p.ordenar('RAMA', [id, r]) } }); b = mover(espia, o, semilla); }
    if (i++ % 2) return; let dir = b(PASO * 2); if (o.nuevo !== false) { if (i % 20 === 1) { const e = p.est; if (e.trato) p.ordenar('TRATO', [TRATO]); if (e.oro > 260 && e.oleada > 1) for (const q of p.pads) { const F = q.nivel >= 3 && Math.hypot(q.x - p.jugador.x, q.z - p.jugador.z) < 2.3 ? p.fusiones?.deEste(q).find((x) => x.receta !== 'CANON_ORO') : null; if (F) { p.ordenar('FUSION', [F.a, F.b, F.receta]); break; } } } const g = encargo(p); if (g) { const dx = g.x - p.jugador.x, dz = g.z - p.jugador.z, l = Math.hypot(dx, dz); if (g.usa && l < (g.cerca || 1.2) + 0.4) { const q = p.estrella.puede(p.jugador); if (q?.accion === g.usa) p.ordenar('ESTRELLA'); } dir = l > (g.cerca || 0.5) ? { x: dx / l, z: dz / l } : { x: 0, z: 0 }; } }
    const q = cuantizar(dir), m = p.mandos[0]; if (Math.round(m.x * 16) !== q[0] || Math.round(m.z * 16) !== q[1]) p.ordenar('MUEVE', q);
  };
}
