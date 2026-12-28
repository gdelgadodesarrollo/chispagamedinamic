// SaveSystem: estrellas, récords y la partida en curso, en el navegador. Si no deja guardar, se juega igual.
const PROGRESO = 'refugio-progreso', PARTIDA = 'refugio-partida', HISTORIAL = 'refugio-historial', PUNTOS_MAX = 5, HISTORIAL_MAX = 80;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, escribir = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin sitio o sin permiso */ } };
export function crearMemoria() {
  const progreso = { estrellas: {}, record: {}, dificultad: 'NORMAL', ritmo: 1.2, ...leer(PROGRESO) }; let partida = leer(PARTIDA); if (partida?.v !== 1 || !partida.puntos?.length) partida = null;
  const clave = (nivel, dificultad) => `${nivel}-${dificultad}`;
  return {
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
