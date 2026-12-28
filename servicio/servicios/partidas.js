// Partidas que se juegan en casa y se comprueban aquí: marcas libres y reto diario. El resultado sale de repetir las órdenes; lo que diga el jugador no cuenta.
import { createHash, createHmac } from 'node:crypto';
import { PRIMERO, TODOS } from '../../juego/viaje.js'; import { AFINADO, RITMOS } from '../../juego/niveles.js'; import { escenarioValido, MODO, pronosticar } from '../../juego/escenarios.js'; import { SOLO_EN_CASA, DE_SISTEMA } from '../../juego/ordenes.js'; import { REGLAMENTO } from '../../juego/repeticion.js';
import { AVANCE } from '../../juego/avance.js'; import { PUNTOS } from '../../juego/salon.js'; import { LIMITES } from '../config.js'; import { conflicto, noExiste, prohibido, regla } from '../errores.js'; import { juego, marcaDe } from '../repositorios/juego.js'; import { retos } from '../repositorios/retos.js'; import { rescates } from '../repositorios/rescates.js';
export const EQUIPO_BASE = Object.freeze({ q: 'METEORO', talisman: null, ramas: [] }), MODO_RETO = 'RETO';
export const huellaEscenario = (d) => createHash('sha256').update(JSON.stringify([d.indice, d.reglas, d.semilla, d.modo, d.dificultad, d.condiciones])).digest('hex');
export const hoy = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
export function crearPartidas({ bd, P, sistema, cfg, verificador, reloj = Date.now }) {
  const escenario = (c, autor, d) => juego.escenario(c, P, autor, { ...d, huella: huellaEscenario(d) });
  const fuera = (m) => ({ victoria: m.gana, pasos: m.pasos, puntos: m.puntos.total, dano: m.dano, gasto: m.gasto, oleadas: m.olas, integridad: +(+m.peor).toFixed(3), elegible: !m.libre, motivo: m.libre || null });
  /** Guarda una partida ya comprobada, entera o nada. */
  async function guardar(c, actor, id, equipo, r, clase, m) { if (!await juego.cerrar(c, P, id, 'ACABADA', r.pasos, r.huella)) return false; await juego.cerrarEquipo(c, P, equipo, r.pasos, r.huella); await juego.ordenes(c, P, actor, equipo, r.filas); await juego.resultado(c, P, actor, equipo, clase, m); return true; }
  async function delDia(dia = hoy(reloj())) {
    const ya = await retos.delDia(bd, P, dia); if (ya) return ya; const h = createHmac('sha256', cfg.secreto).update('reto:' + dia).digest(), indice = PRIMERO + h.readUInt32LE(0) % (TODOS.length - PRIMERO), semilla = h.readUInt32LE(4) % 1e6, dificultad = h[8] % 3 ? 'NORMAL' : 'DIFICIL';
    await bd.tx(async (c) => { const e = await escenario(c, sistema, { indice, reglas: REGLAMENTO, semilla, modo: MODO_RETO, dificultad, condiciones: { equipo: EQUIPO_BASE, heroes: ['CHISPA'], amenaza: 1, afinado: AFINADO, escenario: { ...pronosticar(TODOS[indice], { semilla }), elegida: null } } }); await retos.crear(c, P, sistema, dia, e); }); return retos.delDia(bd, P, dia);
  }
  /** Las repeticiones de los demás se pueden ver, así que alguien podría presentar una como suya, tal cual o retocada. Dos personas no dan las mismas órdenes en el mismo cuarentavo de segundo. */
  async function noEsCopia(yo, r) {
    const suyas = new Set(r.filas.map(([paso, , ...que]) => paso + que.join())); for (const o of await juego.deOtros(bd, P, yo.id, r.indice + 1, r.semilla, LIMITES.parecidas)) { const L = Number(o.huella) === r.huella ? null : await juego.filas(bd, P, o.equipo); if (!L || (L.length && suyas.size && L.filter(([paso, , ...que]) => suyas.has(paso + que.join())).length / Math.min(L.length, suyas.size) > LIMITES.copia)) throw regla('Esa partida ya la publicó otra persona.'); }
  }
  const yaHecha = async (id, yo) => { const [q] = await juego.equipos(bd, P, id); return q?.quienes.some((x) => x.perfil === yo.id) ? marcaDe(q) : null; };
  return {
    guardar, escenario, fuera, delDia,
    async reto(yo) { const r = await delDia(), o = await retos.oficial(bd, P, r.id, yo.id); return { id: r.id, dia: r.dia, fin: new Date(r.fin_utc).toISOString(), reglas: r.reglas, indice: r.nivel - 1, semilla: r.semilla, dificultad: r.dificultad, equipo: r.condiciones.equipo, escenario: r.condiciones.escenario, ...(r.condiciones.afinado ? { afinado: r.condiciones.afinado } : {}), oficial: o ? { partida: o.partida_id, estado: o.estado, oferta: o.oferta, marca: marcaDe(o) } : null }; },
    /** Reserva el intento. El oficial es uno por reto y perfil: pedirlo otra vez devuelve el mismo. */
    async inscribir(yo, { oferta, clase }) {
      const r = await delDia(); if (r.reglas !== REGLAMENTO) throw regla('El reto de hoy es de otra versión del juego.'); if (!r.condiciones.escenario.oferta.includes(oferta)) throw regla('Esa oferta no está en el reto de hoy.');
      return bd.tx(async (c) => { const s = await retos.inscribir(c, P, yo.actor_id, r.id, yo.id), o = await retos.oficial(c, P, r.id, yo.id); if (clase === 'OFICIAL' && o) return { partida: o.partida_id, clase, oferta: o.oferta, nueva: false }; if (clase === 'PRACTICA' && (!o || o.estado === 'JUGANDO')) throw regla('Acaba antes tu intento oficial: practicar con las mismas condiciones sería ventaja.');
        const e = await escenario(c, sistema, { indice: r.nivel - 1, reglas: r.reglas, semilla: r.semilla, modo: MODO_RETO, dificultad: r.dificultad, condiciones: { ...r.condiciones, escenario: { ...r.condiciones.escenario, elegida: oferta } } }), p = await juego.partida(c, P, yo.actor_id, e, [[{ perfil: yo.id, personaje: 'CHISPA' }]]); await retos.intento(c, P, yo.actor_id, s, p.id, clase, oferta); return { partida: p.id, clase, oferta, nueva: true }; });
    },
    /** Por dónde va el intento oficial: con esto cualquier aparato lo continúa justo ahí. */
    async sigue(yo, id) { const { p, e } = await enCurso(bd, yo, id); return { pasos: e.duro || 0, huella: e.duro ? Number(e.huella) : null, filas: await juego.filas(bd, P, e.id), estado: p.estado }; },
    /** Confirma un trozo más del intento oficial. Lo confirmado ya no cambia: recargar, cambiar de aparato o empezar otra vez no lo borra. */
    async avanzar(yo, id, { desde, filas, pasos, huella }) {
      return bd.tx(async (c) => {
        const { p, e } = await enCurso(c, yo, id, true); if (p.estado !== 'JUGANDO') throw conflicto('Ese intento ya está cerrado.'); const van = e.duro || 0, guardadas = await juego.filasDesde(c, P, e.id, desde); sigueBien({ van, guardadas, filas, desde, pasos }); const tarde = pasos / 40 / Math.max(...RITMOS) > (reloj() - new Date(p.created_at).getTime()) / 1000 + LIMITES.holgura; if (tarde) throw regla('No ha pasado tiempo suficiente para jugar tanto.');
        await juego.ordenes(c, P, yo.actor_id, e.id, filas.slice(guardadas.length)); await juego.cerrarEquipo(c, P, e.id, pasos, huella); return { pasos, ordenes: desde + filas.length };
      });
    },
    /** Deja el intento sin marca. Desde ahí ya se puede practicar. */
    async renunciar(yo, id) { await bd.tx(async (c) => { const { p, e } = await enCurso(c, yo, id, true); if (p.estado === 'JUGANDO') await juego.cerrar(c, P, id, 'ANULADA', e.duro || 0, null); }); },
    async cerrar(yo, id, { filas, pasos, huella }) {
      const i = await retos.deEsta(bd, P, id, yo.id); if (!i) throw noExiste('Esa partida'); const p = await juego.leer(bd, P, id); if (p.estado !== 'JUGANDO') { if (Number(p.huella) === huella) return { partida: id, clase: i.clase, marca: await yaHecha(id, yo), nueva: false }; throw conflicto('Ese intento ya está cerrado.'); }
      if (reloj() > new Date(i.fin_utc).getTime() + LIMITES.retoHoras * 36e5) throw regla('El plazo de este reto ya pasó.'); if (filas.some((f) => ['DIFICULTAD', 'SIN_FIN', ...DE_SISTEMA].includes(f[3]))) throw regla('En el reto no se pueden cambiar las condiciones.');
      const minimo = pasos / 40 / Math.max(...RITMOS); if (minimo > (reloj() - new Date(p.created_at).getTime()) / 1000 + LIMITES.holgura) throw regla('No ha pasado tiempo suficiente para jugar esa partida.');
      const [e] = await juego.equipos(bd, P, id), encaja = async (c) => { if (i.clase !== 'OFICIAL') return; const { e: a } = await enCurso(c, yo, id, c !== bd); sigueBien({ van: a.duro || 0, guardadas: await juego.filas(c, P, e.id), filas, desde: 0, pasos }); }; await encaja(bd); // antes de gastar tiempo en repetirla
      const r = { v: 1, reglas: p.reglas, indice: p.nivel - 1, semilla: p.semilla, dificultad: p.dificultad, crea: p.condiciones, filas, pasos, huella }, q = await verificador.comprobar('PARTIDA', r); const nueva = await bd.tx(async (c) => { await encaja(c); return guardar(c, yo.actor_id, id, e.id, r, i.clase, q.marca); }); return { partida: id, clase: i.clase, marca: await yaHecha(id, yo), nueva };
    },
    /** Una partida de casa: se comprueba y entra en las tablas. Mandarla dos veces no la duplica. */
    async publicar(yo, r) {
      const E = r.crea.escenario, modo = E?.modo || MODO.VIAJE; if (r.reglas !== REGLAMENTO) throw regla(`Es de otra versión del juego (${r.reglas}).`); if (![MODO.VIAJE, MODO.RELAMPAGO, MODO.JEFE].includes(modo) || r.crea.heroes.join() !== 'CHISPA' || r.crea.amenaza !== 1 || !TODOS[r.indice]) throw regla('Esa partida no se puede publicar.');
      if (!escenarioValido(E)) throw regla('Las condiciones de esa partida no son del juego.'); if (r.filas.some((f) => DE_SISTEMA.includes(f[3]))) throw regla('Esa partida tiene órdenes que no son de un jugador.');
      const [ya] = await bd.q("SELECT p.id FROM partida p JOIN participante t ON t.proyecto_id = p.proyecto_id AND t.partida_id = p.id JOIN resultado r ON r.proyecto_id = p.proyecto_id AND r.equipo_id = t.equipo_id WHERE p.proyecto_id = $1 AND t.perfil_id = $2 AND p.huella = $3 AND r.clase = 'LIBRE'", [P, yo.id, r.huella]); if (ya) return { partida: ya.id, clase: 'LIBRE', marca: await yaHecha(ya.id, yo), nueva: false };
      await noEsCopia(yo, r); const q = await verificador.comprobar('PARTIDA', r); const id = await bd.tx(async (c) => { const e = await escenario(c, yo.actor_id, { indice: r.indice, reglas: r.reglas, semilla: r.semilla, modo, dificultad: r.dificultad, condiciones: r.crea }), p = await juego.partida(c, P, yo.actor_id, e, [[{ perfil: yo.id, personaje: 'CHISPA' }]]); await guardar(c, yo.actor_id, p.id, p.equipos[0], r, 'LIBRE', q.marca); if (q.estrellas) await juego.estrella(c, P, yo.actor_id, yo.id, r.indice + 1, r.dificultad, q.estrellas); return p.id; }); return { partida: id, clase: 'LIBRE', marca: await yaHecha(id, yo), nueva: true };
    },
    async leer(yo, id) { const p = await juego.leer(bd, P, id); if (!p) throw noExiste('Esa partida'); const L = await juego.equipos(bd, P, id); await puede(yo, p, L); return { id, estado: p.estado, modo: p.modo, nivel: p.nivel, dificultad: p.dificultad, marcas: L.filter((e) => marcaDe(e)).map((e) => ({ ...marcaDe(e), puesto: e.puesto, quienes: e.quienes.map(({ alias, avatar }) => ({ alias, avatar })) })) }; },
    async repeticion(yo, id) {
      const p = await juego.leer(bd, P, id); if (!p) throw noExiste('Esa partida'); const L = await juego.equipos(bd, P, id); await puede(yo, p, L); if (p.estado !== 'ACABADA') throw regla('Esa partida aún no ha acabado.'); const una = async (e, q) => ({ puesto: e.puesto, v: 1, reglas: q.reglas, indice: q.nivel - 1, semilla: q.semilla, dificultad: q.dificultad, crea: q.condiciones, filas: await juego.filas(bd, P, e.id), pasos: e.duro, huella: Number(e.huella) }), m = await rescates.deRama(bd, P, id); if (!m) return { repeticiones: await Promise.all(L.map((e) => una(e, p))) };
      const o = await juego.leer(bd, P, m.original), [eo] = await juego.equipos(bd, P, m.original), { puesto: _, ...original } = await una(eo, o); return { repeticiones: [{ puesto: 0, v: 1, reglas: p.reglas, original, desde: m.desde, filas: await juego.filas(bd, P, L[0].id), pasos: L[0].duro, huella: Number(L[0].huella) }] };
    },
    async tabla(yo, f) { const r = await juego.tabla(bd, P, yo.id, { ...f, reglas: REGLAMENTO, puntos: PUNTOS.version }, LIMITES.pagina); return { filas: r.filas.map((q) => ({ puesto: Number(q.puesto), partida: q.partida, quienes: q.quienes, mia: q.mia, nivel: q.nivel, dificultad: q.dificultad, modo: q.modo, variante: q.variante, oferta: q.oferta, ayudas: q.ayudas, origen: q.origen, desde: q.desde, marca: marcaDe(q) })), mia: r.mia, pagina: f.pagina, hay: r.hay }; },
    async general(yo, f) { const r = await juego.general(bd, P, yo?.id || null, { ...f, reglas: REGLAMENTO, puntos: PUNTOS.version }, LIMITES.pagina); return { filas: r.filas.map((q) => ({ puesto: Number(q.puesto), quien: { alias: q.alias, avatar: q.avatar }, puntos: q.puntos, niveles: q.niveles, estrellas: q.estrellas, mia: q.mia })), mia: r.mia, pagina: f.pagina, hay: r.hay }; },
    async versus(yo, f) { const r = await juego.versus(bd, P, yo.id, f, LIMITES.pagina); return { filas: r.filas.map((q) => ({ puesto: Number(q.puesto), quien: { alias: q.alias, avatar: q.avatar }, ganadas: q.ganadas, jugadas: q.jugadas, diferencia: q.diferencia, mia: q.mia })), mia: r.mia, pagina: f.pagina, hay: r.hay }; },
  };
  /** El intento oficial de este perfil, con su equipo. `cerrojo`: nadie más lo toca hasta acabar. */
  async function enCurso(c, yo, id, cerrojo = false) { const i = await retos.deEsta(c, P, id, yo.id); if (!i || i.clase !== 'OFICIAL') throw noExiste('Ese intento'); const p = await juego.leer(c, P, id, { cerrar: cerrojo }), [e] = await juego.equipos(c, P, id); return { p, e }; }
  /** Lo nuevo tiene que continuar lo confirmado: mismas órdenes, ninguna anterior a ese paso, y sin un hueco largo sin confirmar. */
  function sigueBien({ van, guardadas, filas, desde, pasos }) {
    const otra = () => conflicto('Ese intento siguió por otro camino. Vuelve a abrirlo para continuar donde estaba.'); if (pasos < van || filas.length < guardadas.length) throw otra(); if (guardadas.some((f, k) => JSON.stringify(f) !== JSON.stringify(filas[k]))) throw otra();
    let n = desde, paso = 0; for (const [k, f] of filas.entries()) { if (f[1] !== ++n || f[0] < paso || f[0] > pasos) throw regla('Las órdenes no van seguidas.'); if (k >= guardadas.length && f[0] < van) throw otra(); paso = f[0]; if (['DIFICULTAD', 'SIN_FIN', ...DE_SISTEMA].includes(f[3])) throw regla('En el reto no se pueden cambiar las condiciones.'); }
    if (pasos - van > AVANCE.salto) throw conflicto('Falta confirmar un trozo de ese intento. Vuelve a abrirlo para continuar donde estaba.');
  }
  /** Ve una partida quien la jugó; y las que están en las tablas, quien pueda ver a sus jugadores. */
  async function puede(yo, p, L) { const Q = L.flatMap((e) => e.quienes); if (Q.some((q) => q.perfil === yo.id)) return; const [m] = await bd.q('SELECT bool_and(f.visible = \'TODOS\' OR (f.visible = \'AMIGOS\' AND EXISTS (SELECT 1 FROM amistad a WHERE a.proyecto_id = $1 AND a.perfil_id = $2 AND a.amigo_id = f.id))) AS si FROM perfil f WHERE f.proyecto_id = $1 AND f.id = ANY($3::uuid[])', [P, yo.id, Q.map((q) => q.perfil)]), a = await rescates.deRama(bd, P, p.id), autor = a ? (await juego.equipos(bd, P, a.original))[0].quienes[0].perfil : null; if (autor === yo.id) return; if (!m.si || !L.some((e) => e.elegible) || a) throw prohibido('Esa partida es privada.'); }
}
export { SOLO_EN_CASA };
