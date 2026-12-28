// SaveSystem: estrellas, récords y la partida en curso, en el navegador. Si no deja guardar, se juega igual.
const PROGRESO = 'refugio-progreso', PARTIDA = 'refugio-partida', HISTORIAL = 'refugio-historial', PUNTOS_MAX = 5, HISTORIAL_MAX = 80;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, escribir = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin sitio o sin permiso */ } };
import { CRISTALES, PRIMERO, TALLER, TODOS } from './viaje.js';
export function crearMemoria() {
  const progreso = { estrellas: {}, record: {}, dificultad: 'NORMAL', ritmo: 1.2, ...leer(PROGRESO) }; let partida = leer(PARTIDA); if (partida?.v !== 1 || !partida.puntos?.length) partida = null;
  // quien ya jugaba empieza con cristales por sus estrellas y su récord
  if (progreso.cristales == null) Object.assign(progreso, { cristales: Object.values(progreso.estrellas).reduce((a, n) => a + n * CRISTALES.estrella, 0) + Math.min(40, Math.max(0, ...Object.values(progreso.record))), compras: [], q: 'METEORO', talisman: null });
  // siempre se lleva un talismán si se tiene alguno: antes un segundo toque lo quitaba sin querer
  progreso.talisman ||= progreso.compras.find((k) => TALLER[k]?.tipo === 'talisman') || null; const tiene = (k) => TALLER[k].precio === 0 || progreso.compras.includes(k);
  const ganado = (nivel) => Object.entries(progreso.estrellas).some(([k, n]) => n && k.split('-')[0] === String(nivel));
  const clave = (nivel, dificultad) => `${nivel}-${dificultad}`;
  return {
    ganado, /** ¿Se puede jugar? El viaje se abre de uno en uno; los clásicos, siempre. */ abierto: (nivel) => nivel <= PRIMERO || ganado(nivel - 1),
    siguiente: () => { for (let i = PRIMERO; i < TODOS.length; i++) if (!ganado(i)) return i; return TODOS.length - 1; },
    cristales: () => progreso.cristales, tiene, puesto: (k) => progreso.q === k || progreso.talisman === k,
    /** Lo que lleva Chispa a la partida. */
    equipo: () => ({ q: progreso.q, talisman: progreso.talisman, ramas: progreso.compras.filter((k) => TALLER[k]?.tipo === 'rama') }),
    comprar(k) { if (tiene(k) || progreso.cristales < TALLER[k].precio) return false; progreso.cristales -= TALLER[k].precio; progreso.compras.push(k); if (TALLER[k].tipo === 'q') progreso.q = k; if (TALLER[k].tipo === 'talisman') progreso.talisman = k; escribir(PROGRESO, progreso); return true; },
    /** Pone una habilidad o un talismán en lugar del que hubiera. */
    equipar(k) { if (!tiene(k) || TALLER[k].tipo === 'rama') return; progreso[TALLER[k].tipo] = k; escribir(PROGRESO, progreso); },
    /** Cristales de una partida acabada. Hay que llamarla antes de ganar(). También se cobran al perder. */
    cobrar({ nivel, d, gana, estrellas, olas, reintento }) { const nuevas = Math.max(0, estrellas - (progreso.estrellas[clave(nivel, d)] || 0)), n = gana ? (ganado(nivel) ? 0 : CRISTALES.gana + (TODOS[nivel].pico ? CRISTALES.pico : 0)) + nuevas * CRISTALES.estrella || CRISTALES.repite : reintento ? CRISTALES.oleada : Math.min(CRISTALES.tope, olas * CRISTALES.oleada); progreso.cristales += n; escribir(PROGRESO, progreso); return n; },
    dificultad: () => progreso.dificultad, elegir(d) { progreso.dificultad = d; escribir(PROGRESO, progreso); },
    ritmo: () => progreso.ritmo, ponerRitmo(r) { progreso.ritmo = r; escribir(PROGRESO, progreso); },
    estrellas: (nivel, d) => progreso.estrellas[clave(nivel, d)] || 0, record: (d) => progreso.record[d] || 0,
    /** Apunta una victoria. Devuelve true si mejora lo que había. */
    ganar(nivel, d, n) { const k = clave(nivel, d), mejora = n > (progreso.estrellas[k] || 0); if (mejora) { progreso.estrellas[k] = n; escribir(PROGRESO, progreso); } return mejora; },
    /** Un resumen de cada partida acabada: sirve para verlas y para ajustar el juego con datos de verdad. */
    apuntar(r) { escribir(HISTORIAL, [...(leer(HISTORIAL) || []), r].slice(-HISTORIAL_MAX)); }, historial: () => leer(HISTORIAL) || [],
    sinFin(d, olas) { const mejora = olas > (progreso.record[d] || 0); if (mejora) { progreso.record[d] = olas; escribir(PROGRESO, progreso); } return mejora; },
    /** Un punto al que volver, al acabar cada oleada. Aguanta un corte de luz: se sigue desde ahí. */
    punto(p) { partida = { v: 1, perdida: false, puntos: [...(partida?.puntos || []).filter((q) => q.est.oleada < p.est.oleada), p].slice(-PUNTOS_MAX) }; escribir(PARTIDA, partida); },
    /** Pasa la partida guardada a otra dificultad. */
    cambiar(d) { if (!partida) return; for (const q of partida.puntos) { q.est.menor ??= q.dificultad; if (['NORMAL', 'DIFICIL', 'PESADILLA'].indexOf(d) < ['NORMAL', 'DIFICIL', 'PESADILLA'].indexOf(q.est.menor)) q.est.menor = d; q.dificultad = q.est.dificultad = d; } escribir(PARTIDA, partida); },
    olvidar() { partida = null; escribir(PARTIDA, null); }, perder() { if (partida) { partida.perdida = true; escribir(PARTIDA, partida); } },
    /** La partida a medias, si hay: { guardado, perdida }. */
    pendiente: () => partida && { guardado: partida.puntos[partida.puntos.length - 1], perdida: partida.perdida }, puntos: () => partida?.puntos || [],
  };
}
