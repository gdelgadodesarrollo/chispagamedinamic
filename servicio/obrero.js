// Vuelve a jugar partidas en un hilo aparte, para que comprobar una no frene a las salas. Recibe { id, tipo, datos } y contesta { id, mal } o { id, ...lo que salió }.
import { parentPort } from 'node:worker_threads';
import { comprobar, revisar } from '../juego/repeticion.js'; import { prepararRescate, revisarRescate, verRescate } from '../juego/rescate.js'; import { medir } from '../juego/salon.js';
const HACE = {
  PARTIDA(r) { const mal = revisar(r); if (mal) return { mal }; const q = comprobar(r); if (!q.igual) return { mal: 'El resultado no coincide con las órdenes' }; if (!['GANADO', 'PERDIDO'].includes(q.fase)) return { mal: 'La partida no está acabada' }; return { marca: medir(q.p, { entera: true }), estrellas: q.gana ? q.p.estrellas() : 0 }; },
  DERROTA(r) { const q = prepararRescate(r); return q.mal ? q : { desde: q.desde, marca: medir(comprobar(r).p, { entera: true }) }; },
  RAMA(s) { const mal = revisarRescate(s); if (mal) return { mal }; const p = verRescate(s).correr(); return ['GANADO', 'PERDIDO'].includes(p.est.fase) ? { gana: p.est.fase === 'GANADO', marca: { ...medir(p, { entera: true, modo: 'RESCATE' }), libre: '' } } : { mal: 'El rescate no está acabado' }; },
};
parentPort.on('message', ({ id, tipo, datos }) => { let r; try { r = HACE[tipo](datos); } catch { r = { mal: 'No se puede reproducir' }; } parentPort.postMessage({ id, ...r }); });
