import { puntuar } from '../repositorios/liga.js';
import { plazas, lado, personaje } from '../../juego/parejas.js';
import { inicio, obrasDe } from '../../juego/preparativos.js';
const parejaDe = v => v.miembros.map(m=>m.perfil).sort().join('.');
const opciones = v => ({ ...(v.legado ? {legado:v.legado} : {}), nivel: v.nivel, dificultad: v.dificultad, parejas: v.parejas, aliado: v.aliado });
// Las salas en marcha. El servicio lleva la única partida que vale: numera los pasos, pone cada orden en el suyo y manda a todos lo mismo; los aparatos repiten esos pasos.
import { crearPartida, FASE } from '../../juego/nucleo.js'; import { ORDENES, DE_SISTEMA, SOLO_EN_CASA, PASOS_S } from '../../juego/ordenes.js'; import { MODO, OFERTAS, pronosticar } from '../../juego/escenarios.js'; import { PRIMERO, premio, TODOS } from '../../juego/viaje.js'; import { REGLAMENTO } from '../../juego/repeticion.js'; import { medir } from '../../juego/salon.js'; import { resumir } from '../../juego/versus.js';
import { randomInt } from 'node:crypto'; import { AFINADO } from '../../juego/niveles.js'; import { LIMITES, SALA as PLAZOS } from '../config.js'; import { conflicto, noExiste, prohibido, regla } from '../errores.js'; import { juego } from '../repositorios/juego.js'; import { salas } from '../repositorios/salas.js'; import { cuentas } from '../repositorios/cuentas.js'; import { codigoAlAzar } from './sesiones.js'; import { EQUIPO_BASE } from './partidas.js'; import { acabar, arbitrar, cuenta, FINAL, nuevoArbitro } from './versus.js';
const HEROES = ['CHISPA', 'IRIA'], enMarcha = (p) => p.est.fase === FASE.ESPERA || p.est.fase === FASE.OLEADA, copia = (v) => JSON.parse(JSON.stringify(v));
export function crearVivas({ bd, P, sistema, partidas, sesiones, plazos = {}, registrar = console.error }) {
  const SALA = { ...PLAZOS, ...plazos }, V = new Map(), abriendo = new Map(); let reloj = null, antes = 0;
  const publica = (s) => ({ parejas: !!s.opciones.parejas, id: s.id, codigo: s.codigo, modo: s.modo, estado: s.estado, clasificatoria: s.clasificatoria, nivel: s.opciones.nivel, dificultad: s.opciones.dificultad, miembros: (s.miembros || []).map(({ alias, avatar, puesto }) => ({ alias, avatar, puesto })) });
  const decir = (m, d) => { if (m?.ws?.readyState === 1) m.ws.send(JSON.stringify(d)); }, todos = (v, d) => v.miembros.forEach((m) => decir(m, d)), equipoDe = (v, m) => v.parejas ? lado(v, m.puesto) : (v.modo === MODO.VERSUS ? m.puesto : 0), heroeDe = (v, m) => v.parejas ? personaje(v, m.puesto) : (v.modo === MODO.VERSUS ? 0 : m.puesto);
  // ---------------------------------------------------------------- sala
  const previa = (v) => (v.previa?.clave === `${v.nivel}|${v.modo}` ? v.previa : (() => { const semilla = randomInt(1e6), indice = v.nivel - 1; return (v.previa = { clave: `${v.nivel}|${v.modo}`, semilla, escenario: pronosticar(TODOS[indice], { semilla, modo: v.modo }) }); })());
  const estado = (v) => ({ t: 'SALA', parejas: v.parejas, aliado: v.aliado, id: v.id, codigo: v.codigo, modo: v.modo, clasificatoria: v.clasificatoria, nivel: v.nivel, dificultad: v.dificultad, tope: v.tope, oferta: v.oferta, ofertas: v.modo === MODO.DUO ? previa(v).escenario.oferta : [], jugando: !!v.juego, pausa: v.juego?.pausa || null, miembros: v.miembros.map((m) => ({ puesto: m.puesto, alias: m.alias, avatar: m.avatar, listo: m.listo, aqui: !!m.ws })) }), contar = (v) => todos(v, estado(v));
  async function tope(v) { v.tope = v.modo === MODO.VERSUS ? TODOS.length : PRIMERO + 1; if (v.modo === MODO.DUO && v.miembros.length === 2) v.tope = Math.min(TODOS.length, Math.max(PRIMERO, await juego.pareja(bd, P, v.miembros[0].perfil, v.miembros[1].perfil)) + 1); }
  async function cargar(id) {
    const s = await salas.leer(bd, P, id); if (!s || s.estado === 'CERRADA') throw noExiste('Esa sala'); const v = { legado: s.opciones.legado, parejas: !!s.opciones.parejas, aliado: s.opciones.aliado || 1, id, codigo: s.codigo, modo: s.modo, clasificatoria: s.clasificatoria, nivel: s.opciones.nivel, dificultad: s.opciones.dificultad, oferta: 0, miembros: (s.miembros || []).map((m) => ({ ...m, listo: false, ws: null, ausente: 0 })), juego: null, vacia: 0 }; await tope(v);
    const viva = await salas.viva(bd, P, id); if (viva) await retomar(v, viva); V.set(id, v); return v;
  }
  const abrir = (id) => { if (V.has(id)) return Promise.resolve(V.get(id)); if (!abriendo.has(id)) abriendo.set(id, cargar(id).finally(() => abriendo.delete(id))); return abriendo.get(id); };
  /** Después de apagarse el servicio: la última captura y sus órdenes. */
  async function retomar(v, id) {
    const p = await juego.leer(bd, P, id), E = await juego.equipos(bd, P, id), islas = []; let arbitro = null; for (const e of E) { const c = await juego.ultima(bd, P, e.id); if (!c) { await juego.cerrar(bd, P, id, 'ANULADA', 0, 0); return; } const g = c.datos.captura, registro = await juego.filas(bd, P, e.id); arbitro = c.datos.arbitro || arbitro; islas.push(crearPartida(g.indice, { guardado: g, registro })); }
    v.juego = nuevo(id, E.map((e) => e.id), islas, arbitro); v.juego.reglas = p.reglas; v.juego.pausa = { por: 'SERVICIO', hasta: Date.now() + SALA.pausa * 1000 };
  }
  const nuevo = (id, equipos, islas, arbitro) => ({ id, equipos, islas, arbitro, reglas: REGLAMENTO, enviado: islas.map((p) => p.registro.length), guardado: islas.map((p) => p.registro.length), acumula: 0, carta: 0, pausa: null, solo: islas[0].registro.some((f) => f[3] === 'AUSENTE'), captura: Date.now(), huella: 0, rival: 0, cerrando: false, guardando: null });
  async function empezar(v) {
    const legado = v.legado?.nivel === v.nivel && v.legado?.dificultad === v.dificultad && v.legado?.pareja === parejaDe(v) ? v.legado.obras : [];
    const plan = v.modo === MODO.DUO ? inicio(v.nivel-PRIMERO,{},legado) : null;
    const indice = v.nivel - 1, { semilla, escenario: e } = previa(v), duo = v.modo === MODO.DUO, escenario = { ...e, ...(v.parejas ? { refuerzoParejas: 1 } : {}), ...(plan ? {inicio:plan} : {}), elegida: duo ? e.oferta[v.oferta] : null }, crea = { equipo: { ...EQUIPO_BASE }, heroes: duo || v.parejas ? HEROES : ['CHISPA'], amenaza: duo || v.parejas ? SALA.presion : 1, afinado: AFINADO, escenario }, hacer = () => crearPartida(indice, { semilla, dificultad: v.dificultad, ...copia(crea) }), islas = duo ? [hacer()] : [hacer(), hacer()], arbitro = duo ? null : nuevoArbitro(), M = [...v.miembros].sort((a, b) => a.puesto - b.puesto);
    const p = await bd.tx(async (c) => { const s = await partidas.escenario(c, sistema, { indice, reglas: REGLAMENTO, semilla, modo: v.modo, dificultad: v.dificultad, condiciones: crea }), q = await juego.partida(c, P, sistema, s, islas.map((_, k) => M.filter(m => equipoDe(v, m) === k).map(m => ({ perfil: m.perfil, personaje: HEROES[heroeDe(v, m)] }))), { sala: v.id }); for (const [i, x] of islas.entries()) await juego.captura(c, P, sistema, q.equipos[i], 0, { captura: x.capturar(), arbitro }); await salas.poner(c, P, v.id, 'JUGANDO', opciones(v)); return q; });
    v.juego = nuevo(p.id, p.equipos, islas, arbitro); v.previa = null; for (const m of v.miembros) { delete m.voto; m.listo = false; m.ausente = 0; m.fuera = 0; } contar(v); v.miembros.forEach((m) => mandarPartida(v, m));
  }
  const mandarPartida = (v, m) => { const J = v.juego, k = equipoDe(v, m); decir(m, { t: 'EMPIEZA', partida: J.id, modo: v.modo, soy: heroeDe(v, m), puesto: m.puesto, captura: J.islas[k].capturar(), registro: J.islas[k].registro.length }); if (J.arbitro) decir(m, rival(v, m)); };
  const votaron = (v,a) => v.miembros.filter(q=>q.ws && q.voto === a.ronda).length;
  const rival = (v, m) => { const J = v.juego, a = J.arbitro; return { t: 'RIVAL', votos: votaron(v,a), total: plazas(v), vote: m.voto === a.ronda, rival: resumir(J.islas[1 - equipoDe(v, m)]), puntos: [a.puntos[equipoDe(v, m)], a.puntos[1 - equipoDe(v, m)]], dueno: a.dueno < 0 ? null : a.dueno === equipoDe(v, m) ? 'TU' : 'RIVAL', ronda: a.ronda, falta: cuenta(a, J.islas[0].est.paso), desempate: a.extra }; };
  // ---------------------------------------------------------------- reloj
  function tic() {
    const ahora = Date.now(), dt = Math.min(0.5, (ahora - antes) / 1000); antes = ahora; for (const v of V.values()) try { if (v.juego) mover(v, dt, ahora); else if (v.miembros.every((m) => !m.ws)) { v.vacia ||= ahora; if (ahora - v.vacia > SALA.vacia * 1000) V.delete(v.id); } else v.vacia = 0; } catch (e) { registrar('sala', v.id, e); anular(v, 'Algo falló en la partida.'); }
  }
  function mover(v, dt, ahora) {
    const J = v.juego; if (J.cerrando) return; const faltan = v.miembros.filter((m) => !m.ws); if (faltan.length === v.miembros.length) { if (!v.vacia) { v.vacia = ahora; guardar(v); } else if (ahora - v.vacia > SALA.vacia * 1000 && !J.guardando) V.delete(v.id); return; } v.vacia = 0;
    if (J.pausa && !faltan.length && (ahora > J.pausa.hasta || (J.pausa.por === 'SERVICIO'))) { J.pausa = null; contar(v); } if (J.pausa) { if (ahora > J.pausa.hasta) { J.pausa = null; contar(v); } else return; }
    if (faltan.length && !J.solo) { for (const m of faltan) m.fuera = (m.fuera || 0) + dt; const harto = faltan.find((m) => m.fuera > SALA.ausencia); if (!harto) return; if (v.modo === MODO.VERSUS) { acabar(J.arbitro, 1 - equipoDe(v, harto), FINAL.ABANDONO, J.islas, (n, t, d) => J.islas[n].ordenar(t, d)); for (const p of J.islas) p.atender(); repartir(v); return cerrar(v); } J.solo = true; todos(v, { t: 'SOLO', alias: harto.alias }); } if (J.solo) for (const m of faltan) if (!J.islas[0].jugadores[m.puesto].ausente) J.islas[0].ordenar('AUSENTE', [1], m.puesto);
    const p0 = J.islas[0]; if (v.modo === MODO.DUO && p0.est.cartas && !J.elige) { J.carta ||= ahora; if (ahora - J.carta < SALA.carta * 1000) return; p0.ordenar('CARTA', [0], 0); } J.carta = 0; J.elige = false;
    J.acumula += dt * SALA.ritmo * PASOS_S; let n = Math.floor(J.acumula); J.acumula -= n; n = Math.min(n, 24); const dicho = [];
    while (n-- > 0) { for (const p of J.islas) p.dar(); if (J.arbitro) { dicho.push(...arbitrar(J.arbitro, J.islas, (k, t, d) => J.islas[k].ordenar(t, d))); if (J.arbitro.fin) for (const p of J.islas) p.atender(); } for (const p of J.islas) p.avisos.length = 0; if (J.arbitro ? J.arbitro.fin : !enMarcha(p0)) break; if (!J.arbitro && p0.est.cartas) break; }
    const toca = ahora - J.huella > SALA.huellaCada * 1000; if (toca) J.huella = ahora; repartir(v, toca); for (const d of dicho) if (d.que !== 'FIN') v.miembros.forEach((m) => decir(m, { t: 'RONDA', ...relativo(d, equipoDe(v, m)) })); if (J.arbitro && ahora - J.rival > 500) { J.rival = ahora; v.miembros.forEach((m) => decir(m, rival(v, m))); }
    if (J.arbitro ? J.arbitro.fin : !enMarcha(p0)) return cerrar(v); if (ahora - J.captura > SALA.capturaCada * 1000) { J.captura = ahora; guardar(v); }
  }
  /** Lo mismo, dicho desde el lado de cada uno. */
  const relativo = (d, yo) => { const q = { ...d }; for (const k of ['de', 'gana', 'dueno']) if (k in q) q[k] = q[k] < 0 ? null : q[k] === yo ? 'TU' : 'RIVAL'; if (q.puntos) q.puntos = [d.puntos[yo], d.puntos[1 - yo]]; return q; };
  function repartir(v, conHuella = false) { const J = v.juego; J.islas.forEach((p, k) => { const filas = p.registro.slice(J.enviado[k]); J.enviado[k] = p.registro.length; const d = { t: 'PASOS', hasta: p.est.paso, filas, ...(conHuella ? { h: p.huella() } : {}) }; for (const m of v.miembros) if (equipoDe(v, m) === k && !m.espera) decir(m, d); }); }
  function guardar(v) { const J = v.juego; if (!J || J.guardando || J.cerrando) return J?.guardando; const L = J.islas.map((p, k) => ({ equipo: J.equipos[k], paso: p.est.paso, filas: p.registro.slice(J.guardado[k]).map((f) => [...f]), datos: { captura: p.capturar(), arbitro: J.arbitro && copia(J.arbitro) }, hasta: p.registro.length })); J.guardando = bd.tx(async (c) => { for (const q of L) { if (q.filas.length) await juego.ordenes(c, P, sistema, q.equipo, q.filas); await juego.captura(c, P, sistema, q.equipo, q.paso, q.datos); } }).then(() => { L.forEach((q, k) => { J.guardado[k] = q.hasta; }); }).catch((e) => registrar('guardar', e)).finally(() => { J.guardando = null; }); return J.guardando; }
  async function cerrar(v) {
    const J = v.juego; J.cerrando = true; await J.guardando; const duo = v.modo === MODO.DUO, a = J.arbitro, marcas = J.islas.map((p, k) => { const m = medir(p, { entera: p.entero(), modo: v.modo }); if (duo && J.solo) m.libre = 'Un jugador se fue a mitad'; if (!duo) { m.gana = a.fin.gana === k; m.libre = v.clasificatoria ? '' : 'Sala amistosa'; } return m; }), estrellas = duo && marcas[0].gana ? J.islas[0].estrellas() : 0;
    if (duo && marcas[0].gana && !J.solo) v.legado = {nivel:v.nivel+1,dificultad:v.dificultad,pareja:parejaDe(v),obras:obrasDe(J.islas[0])};
    try { await bd.tx(async (c) => { if (!await juego.cerrar(c, P, J.id, 'ACABADA', J.islas[0].est.paso, J.islas[0].huella())) return; for (const [k, p] of J.islas.entries()) { await juego.ordenes(c, P, sistema, J.equipos[k], p.registro.slice(J.guardado[k])); await juego.cerrarEquipo(c, P, J.equipos[k], p.est.paso, p.huella()); await juego.resultado(c, P, sistema, J.equipos[k], v.modo, marcas[k], a ? { marcador: a.puntos[k] } : {}); } if (!duo && v.clasificatoria && [0,1].includes(a.fin.gana)) await puntuar(c,P,sistema,[0,1].map(k=>v.miembros.filter(m=>equipoDe(v,m)===k).map(m=>m.perfil)),a.fin.gana);
      if (duo) for (const m of v.miembros) await acreditar(c, v, m, marcas[0], estrellas); await salas.poner(c, P, v.id, 'ABIERTA', opciones(v)); }); } catch (e) { registrar('cerrar', e); return anular(v, 'No se pudo guardar el resultado.'); }
    const nivel = v.nivel; v.ultimoNivel = nivel; v.juego = null; await tope(v); v.miembros.forEach((m) => decir(m, { t: 'FIN', partida: J.id, modo: v.modo, nivel, dificultad: v.dificultad, estrellas: J.solo ? 0 : estrellas, cristales: m.cristales || 0, marca: marcas[equipoDe(v, m)], ...(a ? { gana: a.fin.gana < 0 ? null : a.fin.gana === equipoDe(v, m) ? 'TU' : 'RIVAL', motivo: a.fin.motivo, puntos: [a.puntos[equipoDe(v, m)], a.puntos[1 - equipoDe(v, m)]] } : { gana: marcas[0].gana ? 'TU' : 'RIVAL', motivo: null, puntos: null }) }));
    if (duo && marcas[0].gana && v.nivel < v.tope) v.nivel++; if (a && !v.parejas) for (const m of v.miembros) m.puesto = 1 - m.puesto; if (a && !v.parejas) await cambiarLados(v); contar(v);
  }
  /** Cristales y estrellas de una campaña a dos, una sola vez por partida y también para quien se cortó. Quien la dejó a mitad no cobra. */
  async function acreditar(c, v, m, marca, estrellas) {
    const J = v.juego; m.cristales = 0; if (J.solo && !m.ws) return; const L = (await juego.progreso(c, P, m.perfil)).filter((q) => q.nivel === v.nivel), n = premio({ nivel: v.nivel - 1, gana: marca.gana, estrellas, olas: marca.olas, antes: L.find((q) => q.dificultad === v.dificultad)?.estrellas || 0, ganado: L.some((q) => q.estrellas) });
    if (n && (await cuentas.abonar(c, P, sistema, m.perfil, [{ clave: `duo:${J.id}`, motivo: 'DUO', cantidad: n }])).length) m.cristales = n; if (estrellas && !J.solo) await juego.estrella(c, P, sistema, m.perfil, v.nivel, v.dificultad, estrellas);
  }
  /** En la revancha se cambian los lados. */
  const cambiarLados = (v) => bd.tx(async (c) => { await c.q('UPDATE miembro SET deleted_at = now() WHERE proyecto_id = $1 AND sala_id = $2 AND deleted_at IS NULL', [P, v.id]); for (const m of v.miembros) await salas.entrar(c, P, sistema, v.id, m.perfil, m.puesto); }).catch((e) => registrar('lados', e));
  async function anular(v, porque) { const J = v.juego; v.juego = null; if (J) await juego.cerrar(bd, P, J.id, 'ANULADA', 0, 0).catch(() => {}); todos(v, { t: 'ANULADA', mensaje: porque }); contar(v); }
  // ---------------------------------------------------------------- lo que piden los jugadores
  const HACE = {
    ALIADO(v, m, { puesto }) {
      if (!v.parejas || v.juego || v.naciendo || m.puesto !== 0 || !v.miembros.some(q => q.puesto === puesto)) return;
      v.aliado = puesto;
      for (const q of v.miembros) q.listo = false;
      contar(v);
    },
    ANTICIPAR(v,m,{ronda}) {
      const a = v.juego?.arbitro;
      if (!a || a.fin || a.abierta || ronda !== a.ronda || v.juego.pausa) return;
      m.voto = ronda;
      if (votaron(v,a) === plazas(v)) a.anticipar = true;
    },
    REVANCHA(v, m) {
      if (!v.ultimoNivel || v.juego || v.naciendo) return;
      if (v.nivel !== v.ultimoNivel) HACE.NIVEL(v, m, { nivel: v.ultimoNivel, dificultad: v.dificultad, oferta: v.oferta });
      HACE.LISTO(v, m, { si: true });
    },
    LISTO(v, m, { si }) { if (v.juego || v.naciendo) return; m.listo = si; contar(v); if (v.miembros.length === plazas(v) && v.miembros.every((q) => q.listo && q.ws) && !v.naciendo) { v.naciendo = true; empezar(v).catch((e) => { registrar('empezar', e); anular(v, 'No se pudo empezar.'); }).finally(() => { v.naciendo = false; }); } },
    NIVEL(v, m, { nivel, dificultad, oferta }) { if (v.juego || v.naciendo) return; if (nivel <= PRIMERO || nivel > v.tope) return decir(m, { t: 'ERROR', codigo: 'REGLA', mensaje: 'Ese nivel aún no lo habéis abierto juntos.' }); Object.assign(v, { nivel, dificultad, oferta }); for (const q of v.miembros) q.listo = false; contar(v); salas.poner(bd, P, v.id, 'ABIERTA', opciones(v)).catch((e) => registrar('nivel', e)); },
    ORDEN(v, m, { o: [tipo, ...datos] }) { const J = v.juego; if (!J || J.cerrando) return; const s = Math.floor(Date.now() / 1000); if (m.seg !== s) { m.seg = s; m.van = 0; } if (++m.van > LIMITES.ordenesPorSegundo) return; if (typeof tipo !== 'string' || !Object.hasOwn(ORDENES, tipo) || DE_SISTEMA.includes(tipo) || SOLO_EN_CASA.includes(tipo) || !ORDENES[tipo](datos)) return decir(m, { t: 'ERROR', codigo: 'REGLA', mensaje: 'Esa orden no vale aquí.' }); const p = J.islas[equipoDe(v, m)]; if (tipo === 'CARTA') { if (!p.est.cartas || J.elige) return; if (v.modo === MODO.DUO) J.elige = true; } p.ordenar(tipo, datos, heroeDe(v, m)); },
    PAUSA(v, m, { si }) { const J = v.juego; if (!J || v.modo === MODO.VERSUS) return; J.pausa = si ? { por: m.alias, hasta: Date.now() + SALA.pausa * 1000 } : null; contar(v); }, PIDE(v, m) { if (v.juego) mandarPartida(v, m); }, SEGUIR(v) { const J = v.juego; if (J && v.modo === MODO.DUO && v.miembros.some((q) => !q.ws)) for (const q of v.miembros) if (!q.ws) q.fuera = 1e9; }, ECO(v, m, { n }) { decir(m, { t: 'ECO', n }); },
    async SALE(v, m) { if (v.juego) { m.ws?.close(4000, 'salida'); return; } await salir(v, m); },
  };
  async function salir(v, m) { v.miembros = v.miembros.filter((q) => q !== m); await salas.salir(bd, P, v.id, m.perfil); if (!v.miembros.length) { await salas.poner(bd, P, v.id, 'CERRADA', opciones(v)); V.delete(v.id); } else { for (const q of v.miembros) q.listo = false; await tope(v); contar(v); } m.ws?.close(4000, 'salida'); }
  const ingresos = new Map();
  async function ingresar(yo, codigo) { const s = await salas.porCodigo(bd, P, codigo); if (!s) throw noExiste('Esa sala'); if (!s.miembros?.some((m) => m.perfil === yo.id)) { if ((s.miembros || []).length >= plazas(s.opciones)) throw conflicto('Esa sala ya está llena.'); if (s.estado !== 'ABIERTA') throw conflicto('Esa sala ya está jugando.'); const puesto = Array.from({ length: plazas(s.opciones) }, (_, i) => i).find(i => !s.miembros?.some(m => m.puesto === i)); try { await salas.entrar(bd, P, yo.actor_id, s.id, yo.id, puesto); } catch (e) { if (e.code === '23505') throw conflicto('Esa sala ya está llena.'); throw e; } const v = V.get(s.id); if (v) { v.miembros.push({ perfil: yo.id, alias: yo.alias, avatar: yo.avatar, puesto, listo: false, ws: null, ausente: 0 }); await tope(v); contar(v); } } return publica(await salas.leer(bd, P, s.id)); }
  return {
    publica, arrancar() { antes = Date.now(); reloj = setInterval(tic, SALA.tic); }, async parar() { clearInterval(reloj); for (const v of V.values()) { if (v.juego) { await v.juego.guardando; await guardar(v); } for (const m of v.miembros) m.ws?.close(1012, 'reinicio'); } V.clear(); },
    async amistad(yo, { sala, alias }) {
      const s = await salas.leer(bd, P, sala);
      const otro = s?.miembros?.find(m => m.alias === alias);
      if (!otro || !s.miembros.some(m => m.perfil === yo.id)) throw prohibido('Necesitas compartir sala.');
      return sesiones.solicitar(yo, otro.perfil);
    },
    async reunir(grupo, tipo, directa=false) {
      for (const yo of grupo) if ((await salas.mias(bd, P, yo.id)).length >= 5) throw regla('Alguien tiene demasiadas salas abiertas.');
      const duo = tipo === 'DUO';
      const nivel = duo ? Math.min(TODOS.length, Math.max(PRIMERO, await juego.pareja(bd, P, grupo[0].id, grupo[1].id))+1) : PRIMERO+2;
      return bd.tx(async c => {
        const s = await salas.crear(c, P, grupo[0].actor_id, {
          codigo: codigoAlAzar(SALA.codigo), modo: duo ? MODO.DUO : MODO.VERSUS, clasificatoria: !duo && !directa,
          opciones: { nivel, dificultad: 'NORMAL', parejas: tipo === 'PAREJAS' }
        });
        for (const [puesto, yo] of grupo.entries()) await salas.entrar(c, P, yo.actor_id, s.id, yo.id, puesto);
        return s.id;
      });
    },
    async crear(yo, { modo, nivel, dificultad, clasificatoria, parejas }) { if (parejas && (modo !== MODO.VERSUS || clasificatoria)) throw regla('El 2 contra 2 es amistoso.'); const vivas = await salas.mias(bd, P, yo.id); if (vivas.length >= 5) throw regla('Tienes demasiadas salas abiertas: sal de alguna.'); if (modo === MODO.DUO ? nivel !== PRIMERO + 1 : nivel <= PRIMERO || nivel > TODOS.length) throw regla('Ese nivel aún no está abierto para los dos.'); return bd.tx(async (c) => { const s = await salas.crear(c, P, yo.actor_id, { codigo: codigoAlAzar(SALA.codigo), modo, clasificatoria: modo === MODO.VERSUS && clasificatoria, opciones: { nivel, dificultad, parejas } }); await salas.entrar(c, P, yo.actor_id, s.id, yo.id, 0); return publica(await salas.leer(c, P, s.id)); }); },
    entrar(yo, codigo) {
      // Los invitados pueden abrir el mismo enlace a la vez.
      const turno = (ingresos.get(codigo) || Promise.resolve()).then(() => ingresar(yo, codigo));
      const fin = turno.catch(() => {}).finally(() => {
        if (ingresos.get(codigo) === fin) ingresos.delete(codigo);
      });
      ingresos.set(codigo, fin);
      return turno;
    },
    async mias(yo) { return { salas: (await salas.mias(bd, P, yo.id)).map(publica), progreso: V.size }; },
    async dejar(yo, id) { const v = await abrir(id), m = v.miembros.find((q) => q.perfil === yo.id); if (!m) throw noExiste('Esa sala'); if (v.juego) await anular(v, `${m.alias} ha dejado la sala.`); await salir(v, m); },
    /** Un jugador conecta su canal. Devuelve qué hacer con cada mensaje suyo. */
    async conectar(yo, sala, ws) { const v = await abrir(sala), m = v.miembros.find((q) => q.perfil === yo.id); if (!m) throw prohibido('No estás en esa sala.'); if (m.ws && m.ws !== ws) m.ws.close(4001, 'otra ventana'); m.ws = ws; m.fuera = 0; m.espera = true; if (v.juego?.pausa?.por === 'SERVICIO' && v.miembros.every(q => q.ws)) v.juego.pausa = null; contar(v); if (v.juego && !v.juego.cerrando) { if (v.juego.solo && v.juego.islas[0].jugadores[m.puesto].ausente) v.juego.islas[0].ordenar('AUSENTE', [0], m.puesto); mandarPartida(v, m); } m.espera = false; return { recibir: (d) => HACE[d.t]?.(v, m, d), cerrar() { if (m.ws !== ws) return; m.ws = null; m.listo = false; delete m.voto; if (v.juego?.arbitro) delete v.juego.arbitro.anticipar; if (v.juego) { const p = v.juego.islas[equipoDe(v, m)]; if (enMarcha(p)) p.ordenar('MUEVE', [0, 0], heroeDe(v, m)); } contar(v); } }; },
    /** Para las pruebas. */ ver: (id) => V.get(id),
  };
}
