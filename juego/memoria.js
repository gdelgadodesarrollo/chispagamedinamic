// SaveSystem: perfiles, estrellas, récords, historial y la partida en curso. Lo de antes (localStorage) se trae una vez y no se toca.
import { CRISTALES, PRIMERO, TALLER, TODOS } from './viaje.js';
import { APARATO, HEREDADO, nuevoId } from './almacen.js';
const PROGRESO = 'refugio-progreso', PARTIDA = 'refugio-partida', HISTORIAL = 'refugio-historial', RESPALDO = 'refugio-respaldo-v1', PUNTOS_MAX = 5, HISTORIAL_MAX = 200, REPETICIONES_MAX = 12;
export const AVATARES = Object.freeze({ CHISPA: '#ff8a4c', ESTRELLA: '#ffd23f', LUNA: '#b48cff', HOJA: '#58d68d', OLA: '#5cc8ff', BRASA: '#ff5a5f' });
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin sitio o sin permiso */ } };
const DE_FABRICA = { estrellas: {}, record: {}, dificultad: 'NORMAL', ritmo: 1.2, cristales: 0, compras: [], q: 'METEORO', talisman: null };
/** Trae lo guardado por la versión anterior al primer perfil. Repetirla no suma nada: solo actúa si ese perfil no existe. */
export function migrar(almacen, viejo = { progreso: leer(PROGRESO), partida: leer(PARTIDA), historial: leer(HISTORIAL) }) {
  if (almacen.leer(HEREDADO, 'PERFIL')) return false; if ((viejo.progreso || viejo.historial) && !leer(RESPALDO)) escribir(RESPALDO, viejo); almacen.guardar(HEREDADO, 'PERFIL', 'actual', { alias: 'Chispa', avatar: 'CHISPA' });
  const p = { ...DE_FABRICA, ...viejo.progreso }; if (viejo.progreso && viejo.progreso.cristales == null) p.cristales = Object.values(p.estrellas).reduce((a, n) => a + n * CRISTALES.estrella, 0) + Math.min(40, Math.max(0, ...Object.values(p.record))); // quien ya jugaba empieza con cristales por sus estrellas y su récord
  if (!almacen.guardar(HEREDADO, 'PROGRESO', 'actual', p)) almacen.guardar(HEREDADO, 'PROGRESO', 'actual', DE_FABRICA); if (viejo.partida?.puntos?.length) almacen.guardar(HEREDADO, 'PARTIDA', 'actual', viejo.partida);
  (Array.isArray(viejo.historial) ? viejo.historial : []).forEach((r, i) => almacen.guardar(HEREDADO, 'RESULTADO', `v1-${r?.dia}-${i}`, { ...r, aproximado: true }, { creado: r?.dia })); almacen.guardar(APARATO, 'AJUSTES', 'actual', { activo: HEREDADO }); return true;
}
export function crearMemoria(almacen) {
  migrar(almacen); let yo = HEREDADO, progreso, partida; const ajustes = { activo: HEREDADO, ...almacen.leer(APARATO, 'AJUSTES') };
  /** Deja también una copia que entiende la versión anterior del juego, por si se vuelve a ella. */
  const apuntarProgreso = () => { almacen.guardar(yo, 'PROGRESO', 'actual', progreso); if (yo === HEREDADO) escribir(PROGRESO, progreso); }, apuntarPartida = () => (partida ? almacen.guardar(yo, 'PARTIDA', 'actual', partida) : almacen.borrar(yo, 'PARTIDA')), ajustar = (q) => almacen.guardar(APARATO, 'AJUSTES', 'actual', Object.assign(ajustes, q));
  function entrar(id) { yo = almacen.leer(id, 'PERFIL') ? id : HEREDADO; progreso = { ...DE_FABRICA, ...almacen.leer(yo, 'PROGRESO') }; partida = almacen.leer(yo, 'PARTIDA'); progreso.talisman ||= progreso.compras.find((k) => TALLER[k]?.tipo === 'talisman') || null; if (ajustes.activo !== yo) ajustar({ activo: yo }); }
  entrar(ajustes.activo); const tiene = (k) => TALLER[k].precio === 0 || progreso.compras.includes(k);
  const ganado = (nivel) => Object.entries(progreso.estrellas).some(([k, n]) => n && k.split('-')[0] === String(nivel));
  const clave = (nivel, dificultad) => `${nivel}-${dificultad}`;
  return {
    ganado, /** ¿Se puede jugar? El viaje se abre de uno en uno; los clásicos, siempre. */ abierto: (nivel) => nivel <= PRIMERO || ganado(nivel - 1),
    siguiente: () => { for (let i = PRIMERO; i < TODOS.length; i++) if (!ganado(i)) return i; return TODOS.length - 1; },
    cristales: () => progreso.cristales, tiene, puesto: (k) => progreso.q === k || progreso.talisman === k,
    /** Lo que lleva Chispa a la partida. */
    equipo: () => ({ q: progreso.q, talisman: progreso.talisman, ramas: progreso.compras.filter((k) => TALLER[k]?.tipo === 'rama') }),
    comprar(k) { if (tiene(k) || progreso.cristales < TALLER[k].precio) return false; progreso.cristales -= TALLER[k].precio; progreso.compras.push(k); if (TALLER[k].tipo === 'q') progreso.q = k; if (TALLER[k].tipo === 'talisman') progreso.talisman = k; apuntarProgreso(); return true; },
    /** Pone una habilidad o un talismán en lugar del que hubiera. */
    equipar(k) { if (!tiene(k) || TALLER[k].tipo === 'rama') return; progreso[TALLER[k].tipo] = k; apuntarProgreso(); },
    /** Cristales de una partida acabada. Hay que llamarla antes de ganar(). También se cobran al perder. */
    cobrar({ nivel, d, gana, estrellas, olas, reintento }) { const nuevas = Math.max(0, estrellas - (progreso.estrellas[clave(nivel, d)] || 0)), n = gana ? (ganado(nivel) ? 0 : CRISTALES.gana + (TODOS[nivel].pico ? CRISTALES.pico : 0)) + nuevas * CRISTALES.estrella || CRISTALES.repite : reintento ? CRISTALES.oleada : Math.min(CRISTALES.tope, olas * CRISTALES.oleada); progreso.cristales += n; apuntarProgreso(); return n; },
    dificultad: () => progreso.dificultad, elegir(d) { progreso.dificultad = d; apuntarProgreso(); },
    ritmo: () => progreso.ritmo, ponerRitmo(r) { progreso.ritmo = r; apuntarProgreso(); },
    estrellas: (nivel, d) => progreso.estrellas[clave(nivel, d)] || 0, record: (d) => progreso.record[d] || 0,
    /** Apunta una victoria. Devuelve true si mejora lo que había. */
    ganar(nivel, d, n) { const k = clave(nivel, d), mejora = n > (progreso.estrellas[k] || 0); if (mejora) { progreso.estrellas[k] = n; apuntarProgreso(); } return mejora; },
    /** Un resumen de cada partida acabada: sirve para verlas y para ajustar el juego con datos de verdad. */
    apuntar(r) { const id = nuevoId(), L = almacen.lista(yo, 'RESULTADO'); almacen.guardar(yo, 'RESULTADO', id, r); for (const q of L.slice(0, Math.max(0, L.length + 1 - HISTORIAL_MAX))) almacen.borrar(yo, 'RESULTADO', q.id); if (yo === HEREDADO) escribir(HISTORIAL, [...(leer(HISTORIAL) || []), r].slice(-80)); return id; }, historial: () => almacen.lista(yo, 'RESULTADO').map((q) => ({ ...q.datos, id: q.id })),
    /** Los resultados de todos los que juegan en este aparato. */
    resultados: () => almacen.lista('*', 'RESULTADO').map((q) => ({ ...q.datos, id: q.id, perfil: q.perfil_id })),
    almacen, ajustes, ajustar, quien: () => yo, perfiles: () => almacen.lista('*', 'PERFIL').map((q) => ({ id: q.perfil_id, ...q.datos })), perfil: () => almacen.leer(yo, 'PERFIL'), entrar,
    /** Una copia entra como otro jugador del aparato: lo que ya había no se toca. Si está dañada, lanza el motivo y no guarda nada. */
    traerCopia(texto) { const id = nuevoId(); almacen.importar(id, texto); if (!almacen.leer(id, 'PERFIL')) almacen.guardar(id, 'PERFIL', 'actual', { alias: 'Copia', avatar: Object.keys(AVATARES)[0] }); entrar(id); return id; },
    crearPerfil(alias, avatar) { const id = nuevoId(); alias = String(alias).trim().slice(0, 16); if (!alias || !AVATARES[avatar] || !almacen.guardar(id, 'PERFIL', 'actual', { alias, avatar })) return null; almacen.guardar(id, 'PROGRESO', 'actual', DE_FABRICA); entrar(id); return id; }, renombrar(alias, avatar) { alias = String(alias).trim().slice(0, 16); return !!alias && !!AVATARES[avatar] && almacen.guardar(yo, 'PERFIL', 'actual', { alias, avatar }); },
    hogar: () => ({ vistos: {}, traje: 'CLASICO', mascota: null, limite: 0, ...almacen.leer(yo, 'HOGAR') }), guardarHogar: (h) => almacen.guardar(yo, 'HOGAR', 'actual', h),
    /** Olvida cómo juega este perfil: el enemigo deja de adaptarse hasta que haya partidas nuevas. */
    olvidarEstilo() { for (const q of almacen.lista(yo, 'RESULTADO')) if (q.datos.estilo) { const { estilo: _, ...r } = q.datos; almacen.guardar(yo, 'RESULTADO', q.id, r); } },
    repeticion: (id) => almacen.leer(yo, 'REPETICION', id) || almacen.lista('*', 'REPETICION').find((q) => q.id === id)?.datos || null, guardarRepeticion(id, r) { almacen.guardar(yo, 'REPETICION', id, r); const L = almacen.lista(yo, 'REPETICION').filter((q) => !q.datos.fija); for (const q of L.slice(0, Math.max(0, L.length - REPETICIONES_MAX))) almacen.borrar(yo, 'REPETICION', q.id); },
    sinFin(d, olas) { const mejora = olas > (progreso.record[d] || 0); if (mejora) { progreso.record[d] = olas; apuntarProgreso(); } return mejora; },
    /** Un punto al que volver, al acabar cada oleada. Aguanta un corte de luz: se sigue desde ahí. */
    punto(p, registro = []) { partida = { v: p.v, perdida: false, puntos: [...(partida?.puntos || []).filter((q) => q.est.oleada < p.est.oleada), p].slice(-PUNTOS_MAX), registro }; apuntarPartida(); },
    /** Pasa la partida guardada a otra dificultad. */
    cambiar(d) { if (!partida) return; for (const q of partida.puntos) { q.est.menor ??= q.dificultad; if (['NORMAL', 'DIFICIL', 'PESADILLA'].indexOf(d) < ['NORMAL', 'DIFICIL', 'PESADILLA'].indexOf(q.est.menor)) q.est.menor = d; q.dificultad = q.est.dificultad = d; } apuntarPartida(); },
    olvidar() { partida = null; apuntarPartida(); }, perder() { if (partida) { partida.perdida = true; apuntarPartida(); } },
    /** La partida a medias, si hay: { guardado, perdida }. */
    pendiente: () => partida && { guardado: partida.puntos[partida.puntos.length - 1], perdida: partida.perdida }, puntos: () => partida?.puntos || [], registro: () => partida?.registro || [],
  };
}
