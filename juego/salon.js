// El Salón de la Fama: cómo se mide una partida, cuántos puntos da y en qué orden se comparan. Solo cálculo: sirve igual aquí y en el servicio.
import { PASOS_S } from './ordenes.js';
import { MODO } from './escenarios.js';
import { REGLAMENTO } from './repeticion.js';
/** Pesos de los puntos. Si cambia alguno, cambia la versión: los puntos de versiones distintas no se comparan. */
export const PUNTOS = Object.freeze({ version: 1, oleada: 100, gana: 500, integridad: 400, jefe: 200, doble: 150, dobles: 3, suceso: 60, sucesos: 4, fusion: 40, fusiones: 3, deOleada: 40, segundo: 2, reanudada: 0.8 });
const BUENOS = ['HUNDIDO', 'RESCATADA', 'TRATO', 'LLEGA'];
/** Los puntos, desglosados. No cuentan las bajas ni el tiempo de más: alargar una oleada solo resta. */
export function puntuar(m) {
  const P = PUNTOS, L = [['Oleadas completas', m.olas * P.oleada], ['Victoria', m.gana ? P.gana : 0], ['Refugio entero', m.gana ? Math.round(m.peor * P.integridad) : 0], ['Jefe', m.gana && m.jefe ? P.jefe : 0], ['Dobles ganados', Math.min(P.dobles, m.dobles) * P.doble], ['Sucesos aprovechados', Math.min(P.sucesos, m.aprovechados) * P.suceso], ['Fusiones', Math.min(P.fusiones, m.fusiones) * P.fusion], ['Tiempo de más', -Math.round(Math.max(0, m.pasos / PASOS_S - m.olas * P.deOleada) * P.segundo)]].filter((q) => q[1]);
  return { version: P.version, total: Math.max(0, L.reduce((a, q) => a + q[1], 0)), desglose: L };
}
/** Lo que se apunta de una partida acabada. `libre`: por qué no puede ser marca, o ''. */
export function medir(p, { entera = p.entero(), modo = p.escenario?.modo || MODO.VIAJE } = {}) {
  const e = p.est, gana = e.fase === 'GANADO', olas = gana || e.fase === 'ESPERA' ? e.oleada : Math.max(0, e.oleada - 1), ayudas = [p.escenario?.inicio && (p.escenario.inicio.estilo !== 'CLASICO' || p.escenario.inicio.reto !== 'NINGUNO') ? 'PREPARATIVOS' : null, e.equipo.talisman, ...(e.equipo.ramas || []), e.equipo.q !== 'METEORO' ? e.equipo.q : null].filter(Boolean);
  const m = { jefes:p.jefesLocales||0,gana, olas, pasos: e.paso, peor: +e.peor.toFixed(3), dano: Math.round(e.dano), gasto: Math.round(e.gasto), jefe: p.escenario?.jefe || null, dobles: e.dobles || 0, fusiones: e.fusiones || 0, aprovechados: (e.hechos || []).filter((h) => BUENOS.includes(h[2])).length, bajas: e.bajas, sinFin: !!e.sinFin, modo, ayudas, reglas: REGLAMENTO };
  return { ...m, puntos: puntuar(m), libre: e.v !== 2 ? 'Se jugó con reglas de una versión anterior' : e.reintento ? 'Volviste a una oleada anterior' : e.menor !== p.inicial || e.dificultad !== p.inicial ? 'Cambiaste la dificultad a mitad' : !entera ? 'Faltan órdenes para comprobarla' : '' };
}
const antes = (...f) => (a, b) => { for (const g of f) { const d = g(a) - g(b); if (d) return d; } return 0; }, reloj = (n) => { const s = n / PASOS_S; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; };
export const enTiempo = reloj;
/** Cada categoría: quién puede entrar, cómo se ordena y qué se enseña. */
export const CATEGORIAS = Object.freeze({
  VELOCISTA: { nombre: 'Velocista', texto: 'Ganar en menos tiempo', entra: (m) => m.gana && !m.sinFin, orden: antes((m) => m.pasos), valor: (m) => reloj(m.pasos) },
  ESTRATEGA: { nombre: 'Estratega', texto: 'Más puntos', entra: (m) => !m.sinFin, orden: antes((m) => -m.puntos.total, (m) => m.pasos), valor: (m) => `${m.puntos.total} puntos` },
  INTOCABLE: { nombre: 'Intocable', texto: 'Ganar sin que toquen el refugio, ni aunque se cure', entra: (m) => m.gana && !m.sinFin && m.dano === 0, orden: antes((m) => m.pasos), valor: (m) => `Sin daño · ${reloj(m.pasos)}` },
  ECONOMISTA: { nombre: 'Economista', texto: 'Ganar gastando menos oro', entra: (m) => m.gana && !m.sinFin, orden: antes((m) => m.gasto, (m) => m.pasos), valor: (m) => `${m.gasto} de oro` },
  LEYENDA: { nombre: 'Leyenda', texto: 'Más oleadas en el modo sin fin', sinFin: true, entra: (m) => m.sinFin, orden: antes((m) => -m.olas, (m) => -m.puntos.total), valor: (m) => `${m.olas} oleadas` },
  DUO: { nombre: 'Dúo perfecto', texto: 'Los mejores puntos entre dos', modo: MODO.DUO, entra: () => true, orden: antes((m) => -m.puntos.total, (m) => m.pasos), valor: (m) => `${m.puntos.total} puntos` },
  RESCATE: { nombre: 'Rescate', texto: 'Darle la vuelta a una derrota', modo: 'RESCATE', entra: (m) => m.gana, orden: antes((m) => m.pasos, (m) => -m.peor), valor: (m) => `Refugio al ${Math.round(m.peor * 100)} %` },
});
/** Las condiciones exactas de un resultado, para comparar solo iguales. Un rescate se compara con los de su misma derrota y su mismo punto de entrada. */
export const varianteDe = (r) => (r.origen != null ? `R|${r.origen}|${r.desde}` : r.escenario && r.semilla != null ? `V|${JSON.stringify([r.nivel, r.dificultad, r.marca?.modo, r.semilla, r.escenario.elegida, r.escenario])}` : null);
/** ¿Puede esta marca estar en la tabla? */
export const cabe = (cat, m) => { const C = CATEGORIAS[cat]; return !m.libre && m.reglas === REGLAMENTO && m.puntos?.version === PUNTOS.version && (C.modo ? m.modo === C.modo : ![MODO.DUO, 'RESCATE'].includes(m.modo)) && C.entra(m); };
/** La tabla de una categoría: la mejor de cada perfil, con puesto compartido si empatan del todo. `L`: [{ id, perfil, nivel, dificultad, marca }]. */
export function clasificar(L, cat, { nivel = null, dificultad = null, modo = null, perfil = null, sinAyudas = false, todas = false, variante = null, origen = null } = {}) {
  const C = CATEGORIAS[cat], vale = L.filter((r) => r.marca && cabe(cat, r.marca) && (nivel == null || r.nivel === nivel) && (!dificultad || r.dificultad === dificultad) && (!modo || C.modo || r.marca.modo === modo) && (!perfil || r.perfil === perfil) && (!sinAyudas || !r.marca.ayudas.length) && (!variante || varianteDe(r) === variante) && (origen == null || r.origen === origen)).sort((a, b) => C.orden(a.marca, b.marca) || (a.id < b.id ? -1 : 1));
  const vistos = new Set(), sale = []; for (const r of vale) { if (!todas && vistos.has(r.perfil)) continue; vistos.add(r.perfil); const u = sale[sale.length - 1]; sale.push({ ...r, puesto: u && !C.orden(u.marca, r.marca) ? u.puesto : sale.length + 1 }); } return sale;
}
/** Qué récords propios bate esta marca frente a las anteriores: [{ cat, antes }]. */
export function records(nueva, previas) { const iguales = previas.filter((r) => r.nivel === nueva.nivel && r.dificultad === nueva.dificultad && r.perfil === nueva.perfil && r.marca?.modo === nueva.marca.modo); return Object.keys(CATEGORIAS).filter((k) => cabe(k, nueva.marca)).map((k) => { const mejor = clasificar(iguales, k)[0]; return !mejor || CATEGORIAS[k].orden(nueva.marca, mejor.marca) < 0 ? { cat: k, antes: mejor ? CATEGORIAS[k].valor(mejor.marca) : null } : null; }).filter(Boolean); }
