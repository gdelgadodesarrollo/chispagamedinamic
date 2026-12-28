// Vigila a los trabajadores en partidas enteras: rato seguido dando vueltas sin cargar, entregar, reparar ni ayudar habiendo montones. ~10 s. Uso: node herramientas/trabajadores.mjs
import { crearPartida, FASE } from '../juego/nucleo.js'; import { alguien, mover, PLANES } from './jugadores.mjs';
const DT = 1 / 30, MUCHO = 14; let mal = 0;
for (let nivel = 0; nivel < 3; nivel++) {
  let total = 0, perdido = 0, veces = 0, peor = 0, entregas = 0; const ejemplos = [];
  for (let s = 1; s <= 6; s++) {
    const p = crearPartida(nivel, { semilla: s }), b = mover(p, { ...alguien(s), receta: PLANES['receta fija'](nivel), recluta: 99 }, s), H = new Map();
    while (p.est.t < 700 && ![FASE.GANADO, FASE.PERDIDO].includes(p.est.fase)) {
      p.avanzar(DT, b(DT)); for (const a of p.avisos.splice(0)) if (a.tipo === 'GANA' && a.quien === 'TRABAJADOR') entregas++;
      const hay = p.pads.some((q) => q.pila > 2);
      for (const w of p.trabajadores) {
        const h = H.get(w.id) || H.set(w.id, { t: 0, carga: 0, log: [], u: '' }).get(w.id); total += DT;
        if (w.carga !== h.carga || w.estado === 'AYUDA' || w.estado === 'REPARA' || (!hay && !w.carga)) { h.carga = w.carga; h.t = 0; h.log = []; h.dicho = false; continue; }
        h.t += DT; const u = `${w.estado}>${w.meta}`; if (u !== h.u) { h.u = u; h.log.push(`${u}@${w.x.toFixed(1)},${w.z.toFixed(1)}`); }
        if (h.t > MUCHO) { perdido += DT; peor = Math.max(peor, h.t); if (!h.dicho) { h.dicho = true; veces++; if (ejemplos.length < 2) ejemplos.push(JSON.stringify({ s, t: p.est.t | 0, carga: w.carga, que: w.que, pos: [+w.x.toFixed(1), +w.z.toFixed(1)], anda: +w.anda.toFixed(1), meta: w.meta != null && [p.pads[w.meta].tipo, p.pads[w.meta].ex, p.pads[w.meta].ez, p.pads[w.meta].pila], cambios: h.log.length, log: h.log.slice(-4) })); } }
      }
    }
  }
  if (peor > 25) mal++; console.log(`N${nivel + 1} perdidos ${(100 * perdido / total).toFixed(2)}% del tiempo · ${veces} veces · el peor ${peor.toFixed(0)} s · entregas ${entregas}`); for (const e of ejemplos) console.log('   ', e);
}
console.log(mal ? 'HAY TRABAJADORES PERDIDOS' : 'Todo correcto'); process.exit(mal ? 1 : 0);
