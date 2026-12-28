// Dos construcciones que se funden en una nueva. Se ve antes lo que se gasta y lo que se gana; fundir es para siempre.
import * as MT from '../motor/comun/mates.js';
import { EDIFICIOS, TIPO } from './niveles.js';
export const FUSION = Object.freeze({ lejos: 10, nivel: 3 });
const T = TIPO, torre = (rama) => (p) => p.tipo === T.TORRE && (!rama || p.rama === rama), barrera = (rama) => (p) => p.tipo === T.BARRERA && (!rama || p.rama === rama);
/** `a` se queda con la obra; `b` se consume (menos en la cerca, que usa las dos). */
export const RECETAS = Object.freeze({
  TORMENTA: { nombre: 'Tormenta helada', texto: 'El rayo salta entre todos los que estén congelados', costo: 160, a: torre('RAYO'), b: torre('HIELO'), dano: 1.5, salta: 6, frio: 1.8 },
  NUBE: { nombre: 'Nube inflamable', texto: 'Deja gas: el pulso de Chispa lo hace estallar', costo: 160, a: torre('VENENO'), b: barrera('FUEGO'), dano: 1.5, gas: 5, radio: 2.1, estalla: 9 },
  METEORITOS: { nombre: 'Meteoritos de hielo', texto: 'Cada disparo deja el suelo congelado', costo: 170, a: torre('MORTERO'), b: torre('HIELO'), dano: 1.45, hielo: 3.4, radio: 2.4 },
  CANON_ORO: { nombre: 'Cañón de oro', texto: 'Cada disparo gasta 2 de oro y pega el triple', costo: 140, a: torre(), b: (p) => p.tipo === T.MINA, dano: 3, bala: 2 },
  FORTALEZA: { nombre: 'Fortaleza', texto: 'Una barrera que dispara mientras aguanta', costo: 150, a: barrera(), b: torre(), hp: 1.6 },
  CERCA: { nombre: 'Cerca eléctrica', texto: 'Descarga entre las dos torres al que la cruza', costo: 150, a: torre('RAYO'), b: torre('RAYO'), ambas: true, veces: 5, cada: 1.6, para: 0.9 },
});
export function crearFusiones(W) {
  const { est, pads, enemigos, avisar } = W, lista = (p) => p.nivel >= FUSION.nivel && p.estado !== 'ROTO' && !p.fusion && !p.prestada && !p.robada && !(p.pagado > 0);
  /** Lo que se puede fundir con ese edificio: [{ receta, a, b, costo }]. */
  function deEste(p) { if (!est.estrella || !lista(p)) return []; const sale = []; for (const q of pads) { if (q === p || !lista(q) || MT.hypot(q.ex - p.ex, q.ez - p.ez) > FUSION.lejos) continue; for (const [k, r] of Object.entries(RECETAS)) if (r.a(p) && r.b(q) && !(k === 'FORTALEZA' && !q.rama)) sale.push({ receta: k, a: p.id, b: q.id, costo: r.costo }); else if (r.b(p) && r.a(q) && !(k === 'FORTALEZA' && !p.rama)) sale.push({ receta: k, a: q.id, b: p.id, costo: r.costo }); } return sale.filter((x, i) => sale.findIndex((y) => y.receta === x.receta) === i); }
  function fundir(j, a, b, receta) {
    const A = pads[a], B = pads[b], r = RECETAS[receta]; if (!A || !B || !r) return false; const q = [...deEste(A), ...deEste(B)].find((x) => x.receta === receta && x.a === a && x.b === b); if (!q || (W.lejos(A, j) > 2.6 && W.lejos(B, j) > 2.6)) return false; if (W.saldo(j, 'oro') < r.costo) { avisar('FALTA', { pad: a, que: 'oro' }); return false; }
    W.gastar(j, 'oro', r.costo); est.fue.TORRE += r.costo; W.estrella.soltarDe(B); const nivel = Math.max(A.nivel, B.nivel); A.fusion = receta; A.nace = 0; est.fusiones++; est.construidos++;
    if (r.ambas) { B.fusion = receta; B.nace = 0; A.par = b; B.par = a; A.nivel = B.nivel = nivel; } else { if (receta === 'FORTALEZA') { A.canon = B.rama; A.nivelCanon = B.nivel; A.maxHp = W.vidaBarrera(A); A.hp = A.maxHp; } else A.nivel = nivel; if (receta === 'CANON_ORO') A.gasta = true; Object.assign(B, { nivel: 0, rama: null, estado: 'VACIO', pagado: 0, encima: 0, pila: 0, hp: 0, maxHp: 0, queda: 0, seca: false, apagada: 0, nace: 0 }); }
    avisar('FUSION', { x: A.ex, z: A.ez, bx: B.ex, bz: B.ez, receta }); return true;
  }
  const zona = (q) => { est.zonas.push({ id: W.id(), t: 0, ...q }); if (est.zonas.length > 24) est.zonas.shift(); };
  /** Cómo cambia lo que hace la torre. */
  const mejora = (p, f) => { const r = RECETAS[p.fusion]; return r?.dano && !(p.fusion === 'CANON_ORO' && !(p.gasta && est.oro >= r.bala)) ? { ...f, dano: f.dano * r.dano } : f; };
  /** Un disparo de torre fundida acaba de dar. */
  function alDar(p, m, f) {
    const r = RECETAS[f.fusion]; if (!r) return; if (r.gas) zona({ que: 'GAS', x: m.x, z: m.z, r: r.radio, dura: r.gas, dano: f.dano }); if (r.hielo) zona({ que: 'HIELO', x: m.x, z: m.z, r: r.radio, dura: r.hielo });
    if (r.salta) { m.frio = Math.max(m.frio, r.frio); const dados = [m]; let de = m; for (let i = 0; i < r.salta; i++) { let o = null, d = 4.2; for (const q of enemigos) if (q.estado !== 'MUERE' && !dados.includes(q) && (q.frio > 0 || i < 2) && W.lejos(q, de) < d) { d = W.lejos(q, de); o = q; } if (!o) break; dados.push(o); de = o; } if (dados.length > 1) avisar('SALTA', { cadena: true, puntos: dados.map((o) => [o.x, 0.5 * o.tam, o.z]) }); for (const o of dados.slice(1)) { o.frio = Math.max(o.frio, r.frio); W.herir(o, f.dano * 0.6, { de: 'TORRE', rama: 'RAYO', frio: r.frio }); } }
  }
  /** El pulso de Chispa prende el gas que tenga cerca. */
  function prender(j, radio) { for (let i = est.zonas.length - 1; i >= 0; i--) { const z = est.zonas[i]; if (z.que !== 'GAS' || W.lejos(z, j) > radio + z.r) continue; est.zonas.splice(i, 1); avisar('METEORO', { x: z.x, z: z.z, r: z.r }); for (const m of enemigos) if (m.estado !== 'MUERE' && W.lejos(m, z) - m.radio < z.r * 1.3) W.herir(m, z.dano * RECETAS.NUBE.estalla, { de: 'FUEGO' }); } }
  function mover(dt) {
    for (let i = est.zonas.length - 1; i >= 0; i--) { const z = est.zonas[i]; if ((z.t += dt) > z.dura) { est.zonas.splice(i, 1); continue; } for (const m of enemigos) if (m.estado !== 'MUERE' && W.lejos(m, z) - m.radio * 0.5 < z.r) { if (z.que === 'HIELO') m.frio = Math.max(m.frio, 0.4); else if (z.que === 'GAS') { m.veneno = Math.max(m.veneno || 0, 1); m.ponzona = Math.max(m.ponzona || 0, z.dano * 0.5); } } }
    for (const a of pads) if (a.fusion === 'CERCA' && a.par > a.id && !(a.apagada > 0) && !a.robada) { // cada enemigo que toca la línea recibe una descarga y no otra hasta pasado un rato
      const b = pads[a.par], r = RECETAS.CERCA, dx = b.ex - a.ex, dz = b.ez - a.ez, l2 = dx * dx + dz * dz || 1; for (const m of enemigos) { if (m.estado === 'MUERE' || (m.cerca || 0) > est.t) continue; const k = Math.max(0, Math.min(1, ((m.x - a.ex) * dx + (m.z - a.ez) * dz) / l2)); if (MT.hypot(a.ex + dx * k - m.x, a.ez + dz * k - m.z) - m.radio * 0.5 > 0.35) continue; m.cerca = est.t + r.cada; m.quieto = Math.max(m.quieto, W.pesado(m.tipo) ? 0.2 : r.para); W.herir(m, W.torreDe(a).dano * r.veces, { de: 'TORRE', rama: 'RAYO' }); avisar('SALTA', { puntos: [[a.ex, 1.2, a.ez], [m.x, 0.5, m.z], [b.ex, 1.2, b.ez]] }); } }
  }
  /** Cobra la bala del cañón de oro. */
  const disparo = (p) => { if (p.fusion === 'CANON_ORO' && p.gasta && est.oro >= RECETAS.CANON_ORO.bala) { est.oro -= RECETAS.CANON_ORO.bala; est.gasto += RECETAS.CANON_ORO.bala; } };
  return { deEste, fundir, mejora, alDar, prender, mover, disparo, zona, alcanceDe: (p) => EDIFICIOS.TORRE.alcance[Math.min(5, p.nivel) - 1] };
}
