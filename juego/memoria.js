// SaveSystem: estrellas, récords y la partida en curso, en el navegador. Si no deja guardar, se juega igual.
const PROGRESO = 'refugio-progreso', PARTIDA = 'refugio-partida', PUNTOS_MAX = 5;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } }, escribir = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin sitio o sin permiso */ } };
export function crearMemoria() {
  const progreso = { estrellas: {}, record: {}, dificultad: 'NORMAL', ...leer(PROGRESO) }; let partida = leer(PARTIDA); if (partida?.v !== 1 || !partida.puntos?.length) partida = null;
  const clave = (nivel, dificultad) => `${nivel}-${dificultad}`;
  return {
    dificultad: () => progreso.dificultad, elegir(d) { progreso.dificultad = d; escribir(PROGRESO, progreso); },
    estrellas: (nivel, d) => progreso.estrellas[clave(nivel, d)] || 0, record: (d) => progreso.record[d] || 0,
    /** Apunta una victoria. Devuelve true si mejora lo que había. */
    ganar(nivel, d, n) { const k = clave(nivel, d), mejora = n > (progreso.estrellas[k] || 0); if (mejora) { progreso.estrellas[k] = n; escribir(PROGRESO, progreso); } return mejora; },
    sinFin(d, olas) { const mejora = olas > (progreso.record[d] || 0); if (mejora) { progreso.record[d] = olas; escribir(PROGRESO, progreso); } return mejora; },
    /** Un punto al que volver, al acabar cada oleada. Aguanta un corte de luz: se sigue desde ahí. */
    punto(p) { partida = { v: 1, perdida: false, puntos: [...(partida?.puntos || []).filter((q) => q.est.oleada < p.est.oleada), p].slice(-PUNTOS_MAX) }; escribir(PARTIDA, partida); },
    olvidar() { partida = null; escribir(PARTIDA, null); }, perder() { if (partida) { partida.perdida = true; escribir(PARTIDA, partida); } },
    /** La partida a medias, si hay: { guardado, perdida }. */
    pendiente: () => partida && { guardado: partida.puntos[partida.puntos.length - 1], perdida: partida.perdida }, puntos: () => partida?.puntos || [],
  };
}
