// De la definición de un nivel al dibujo del suelo (caminos y claros) y al decorado, siempre igual para el mismo nivel.
import * as MT from '../motor/comun/mates.js';
import { trazar, EDIFICIOS, TIPO } from './niveles.js';
import { aCamino, costa, crearSorteo } from '../motor/escena/render/suelo/terreno.js';
const TRAMO = 2.1, TRAMO_LARGO = 2.4, DELANTE = 1.75;
export function mapaDe(def) {
  const caminos = []; for (const p of def.rutas) { const L = trazar(p), fin = L[L.length - 1].s, n = Math.ceil(fin / (def.rutas.length > 2 ? TRAMO_LARGO : TRAMO)); let a = L[0]; for (let k = 1; k <= n; k++) { const b = L.reduce((m, q) => (Math.abs(q.s - fin * k / n) < Math.abs(m.s - fin * k / n) ? q : m), L[0]); caminos.push([a.x, a.z, b.x, b.z, def.ancho]); a = b; } }
  return { caminos, claros: def.pads.filter((p) => p.tipo !== TIPO.BARRERA).flatMap((p) => { const circulo = [p.x, p.z + DELANTE, 0.86]; return p.tipo === TIPO.CASTILLO ? [circulo] : [[p.x, p.z + 0.1, EDIFICIOS[p.tipo].radio * 0.95], circulo]; }), plaza: [...def.castillo, 2.9] };
}
/** Árboles, rocas y adornos donde no estorban: [{ modelo, x, z, rumbo, escala }]. */
export function decorar(def, mapa) {
  const azar = crearSorteo((def.viaje || def.id) * 977 + (def.viaje ? 5 : 0)), puestos = [], sitio = (cerca, lejos, holgura) => { for (let i = 0; i < 400; i++) { const a = azar() * Math.PI * 2, r = costa(a) * (cerca + (lejos - cerca) * Math.sqrt(azar())), x = MT.sin(a) * r, z = MT.cos(a) * r; if (costa(a) - r > 0.7 && aCamino(mapa, x, z) > holgura && puestos.every((p) => MT.hypot(p.x - x, p.z - z) > holgura + 0.5) && def.pads.every((p) => p.tipo === TIPO.BARRERA || MT.hypot(p.x - x, p.z + DELANTE - z) > 1.5 + holgura)) return { x, z }; } return null; };
  const frio = def.clima === 'NIVAL' || def.clima === 'VELA', seco = ['BRASA', 'AMBAR', 'ESCAMA'].includes(def.clima);
  const mezcla = def.viaje && seco ? [['roca', 24, 0.45, 0.45, 1.35, 1.0, 0.7], ['palma', 9, 0.6, 0.6, 0.85, 1.0, 0.6], ['cuarzo', 16, 0.3, 0.5, 1.1, 1.0, 0.35], ['brote', 10, 0.1, 0.5, 0.8, 1.0, 0.25]]
    : def.viaje && frio ? [['roca', 8, 0.62, 0.45, 1.1, 1.0, 0.7], ['aguja_hielo', 26, 0.45, 0.5, 1.1, 1.0, 0.5], ['arbol_cristal', 12, 0.5, 0.75, 1.1, 1.0, 0.6], ['cuarzo', 14, 0.2, 0.5, 1.2, 1.0, 0.35]]
    : def.id === 1 || (def.viaje && !def.clima) ? [['roca', 11, 0.62, 0.45, 1.25, 1.0, 0.7], ['arbol', 30, 0.5, 0.62, 0.95, 1.0, 0.6], ['palma', 7, 0.7, 0.6, 0.8, 1.0, 0.6], ['mata', 26, 0.1, 0.7, 1.2, 1.0, 0.25], ['brote', 14, 0.1, 0.5, 0.8, 1.0, 0.25], ['cuarzo', 9, 0.4, 0.5, 0.95, 1.0, 0.35]]
    : [['roca', 12, 0.62, 0.45, 1.2, 1.0, 0.7], ['arbol_cristal', 20, 0.5, 0.75, 1.15, 1.0, 0.6], ['aguja_hielo', 10, 0.5, 0.5, 0.95, 1.0, 0.5], ['cuarzo', 20, 0.2, 0.5, 1.2, 1.0, 0.35], ['mata', 18, 0.1, 0.7, 1.2, 1.0, 0.25], ['brote', 20, 0.1, 0.5, 0.9, 1.0, 0.25]];
  for (const [modelo, n, cerca, e0, e1, lejos, holgura] of mezcla) for (let i = 0; i < n; i++) { const p = sitio(cerca, lejos, holgura); if (p) puestos.push({ modelo, ...p, rumbo: azar() * Math.PI * 2, escala: e0 + (e1 - e0) * azar() }); }
  const [cx, cz] = def.castillo; for (const [dx, dz] of [[-2.5, -2.0], [2.5, -2.0]]) puestos.push({ modelo: 'farola', x: cx + dx, z: cz + dz, rumbo: dx > 0 ? -0.5 : 0.5, escala: 0.6 });
  puestos.push({ modelo: 'cajas', x: cx + 2.2, z: cz + 0.4, rumbo: 0.6, escala: 0.62 }, { modelo: 'bidones', x: cx - 2.2, z: cz + 0.5, rumbo: -0.4, escala: 0.6 }); return puestos;
}
