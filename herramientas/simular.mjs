// Juega partidas enteras sin gráficos para comprobar reglas y balance. Uso: npm run simular
import { crearPartida, FASE, DE_PAD } from '../juego/nucleo.js';
import { EDIFICIOS, NIVELES, TIPO } from '../juego/niveles.js';
import { aCamino, costa } from '../motor/escena/render/suelo/terreno.js';
import { mapaDe } from '../juego/mapa.js';
const T = TIPO, DT = 1 / 30, falla = []; const exige = (si, que) => { if (!si) falla.push(que); };

// --- los mapas son coherentes
NIVELES.forEach((def, i) => {
  const p = crearPartida(i), mapa = mapaDe(def); const cuenta = (t) => p.pads.filter((q) => q.tipo === t).length; console.log(`Nivel ${i + 1}: caminos ${p.largo.map((l) => l.toFixed(0) + ' m').join(' y ')}, tramos ${mapa.caminos.length}, granjas ${cuenta(T.GRANJA)}, minas ${cuenta(T.MINA)}, barreras ${cuenta(T.BARRERA)}, torres ${cuenta(T.TORRE)}`);
  const soloCamino = { ...mapa, claros: [], plaza: [99, 99, 0] };
  for (const q of p.pads) { const n = `N${i + 1} ${q.tipo}#${q.id}`; if (q.tipo !== T.BARRERA) { exige(aCamino(soloCamino, q.ex, q.ez) > 0.75, `${n} edificio pisa el camino (${aCamino(soloCamino, q.ex, q.ez).toFixed(2)})`); exige(aCamino(soloCamino, q.x, q.z) > 0.2, `${n} pad pisa el camino (${aCamino(soloCamino, q.x, q.z).toFixed(2)})`); } exige(costa(Math.atan2(q.x, q.z)) - Math.hypot(q.x, q.z) > 1.8, `${n} demasiado al borde`); for (const o of p.pads) if (o.id > q.id) { exige(Math.hypot(o.x - q.x, o.z - q.z) > 2.15, `${n} pad pegado a #${o.id}`); if (q.tipo !== T.BARRERA && o.tipo !== T.BARRERA) exige(Math.hypot(o.ex - q.ex, o.ez - q.ez) > 2.2, `${n} edificio pegado a #${o.id}`); } }
  if (rutasFuera(p)) exige(false, `N${i + 1} un camino se sale del asteroide`);
});
function rutasFuera(p) { return p.rutas.some((L) => L.slice(4).some((q) => costa(Math.atan2(q.x, q.z)) - Math.hypot(q.x, q.z) < 0.3)); }

// --- un jugador de mentira: va a lo que más urge, espera a tener dinero y recoge lo que producen las minas
function bot(p, { maña = 1 } = {}) {
  let meta = null, piensa = 0, rodeo = 0, ultimo = { x: 0, z: 0 }, atasco = 0;
  return (dt) => {
    piensa -= dt; const j = p.jugador, e = p.est;
    if (piensa <= 0) {
      piensa = 0.6 / maña; const lista = p.pads.map((q) => ({ q, c: p.pide(q) })).filter((x) => x.c), n = (t) => p.pads.filter((q) => q.tipo === t && q.nivel).length, valor = ({ q, c }) => {
        const hay = c.moneda === 'oro' ? e.oro : e.comida; if (hay + q.pagado < c.costo) return -1; const peligro = p.enemigos.some((m) => m.estado !== 'MUERE' && Math.hypot(m.x - q.x, m.z - q.z) < 3); if (peligro && q.tipo !== T.BARRERA) return -1;
        const base = { GRANJA: n(T.GRANJA) ? 4 : 10, MINA: n(T.MINA) < 1 ? 8.5 : 6, TORRE: n(T.TORRE) < 1 ? 9 : n(T.TORRE) < 2 ? 7 : 6.5, CHOZA: 9.5, BARRERA: q.estado === DE_PAD.ROTO ? 5 : n(T.BARRERA) < 1 ? 7.2 : 4.5, CASTILLO: 4 }[q.tipo]; return base - q.nivel * 1.2 - Math.hypot(j.x - q.x, j.z - q.z) * 0.05 - (q.z < -3 ? 1.5 : 0); };
      const mejor = lista.map((x) => ({ ...x, v: valor(x) })).sort((a, b) => b.v - a.v)[0];
      if (mejor && mejor.v > 0) meta = { x: mejor.q.x, z: mejor.q.z, r: 0.4 };
      else { const cerca = p.enemigos.filter((m) => m.estado !== 'MUERE').sort((a, b) => b.s / p.largo[b.ruta] - a.s / p.largo[a.ruta])[0], pila = p.pads.filter((q) => q.pila > 1).sort((a, b) => b.pila - a.pila)[0]; if (cerca && cerca.s > p.largo[cerca.ruta] * 0.45) { const dx = p.castillo.x - cerca.x, dz = p.castillo.z - cerca.z, d = Math.hypot(dx, dz) || 1; meta = { x: cerca.x + dx / d * 3.6, z: cerca.z + dz / d * 3.6, r: 0.6 }; } else if (p.tesoros.length && e.fase === FASE.ESPERA) { const q = [...p.tesoros].sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]; meta = { x: q.x, z: q.z, r: 0.8 }; } else if (pila) meta = { x: pila.ex, z: pila.ez + 2, r: 0.8 }; else meta = null; }
    }
    if (!meta) return {}; const dx = meta.x - j.x, dz = meta.z - j.z, d = Math.hypot(dx, dz); if (d < meta.r) return {};
    atasco = Math.hypot(j.x - ultimo.x, j.z - ultimo.z) < 0.02 ? atasco + dt : 0; ultimo = { x: j.x, z: j.z }; if (atasco > 0.2) { rodeo = 0.5; atasco = 0; } rodeo -= dt; const a = Math.atan2(dx, dz) + (rodeo > 0 ? 1.3 : 0); return { x: Math.sin(a) * maña, z: Math.cos(a) * maña };
  };
}
function partida(i, opciones, sinBot = false, semilla = 1) {
  const p = crearPartida(i, { semilla }), b = bot(p, opciones), h = { granja: 0, torre: 0, recluta: 0, castilloMin: 1, maxEnemigos: 0, rotas: 0 }, oleadas = [];
  while (p.est.t < 2400 && ![FASE.GANADO, FASE.PERDIDO].includes(p.est.fase)) {
    p.avanzar(DT, sinBot ? {} : b(DT)); for (const a of p.avisos.splice(0)) { if (a.tipo === 'CONSTRUYE' && a.de === T.GRANJA) h.granja ||= p.est.t; if (a.tipo === 'CONSTRUYE' && a.de === T.TORRE) h.torre ||= p.est.t; if (a.tipo === 'RECLUTA') h.recluta ||= p.est.t; if (a.tipo === 'ROMPE') h.rotas++; if (a.tipo === 'FIN_OLEADA' || a.tipo === 'GANA_NIVEL') oleadas.push(`${Math.round(100 * p.castillo.hp / p.castillo.maxHp)}%`); }
    h.castilloMin = Math.min(h.castilloMin, p.castillo.hp / p.castillo.maxHp); h.maxEnemigos = Math.max(h.maxEnemigos, p.enemigos.length); for (const q of [p.jugador, ...p.trabajadores, ...p.enemigos]) if (!Number.isFinite(q.x + q.z)) { exige(false, 'posición rota'); return p; } exige(p.est.oro > -1e-6 && p.est.comida > -1e-6, 'recursos negativos');
  }
  const costes = p.pads.filter((q) => q.tipo !== T.CHOZA).map((q) => EDIFICIOS[q.tipo].costos), total = costes.flat().reduce((a, b) => a + b, 0), puesto = p.pads.filter((q) => q.tipo !== T.CHOZA).reduce((a, q) => a + EDIFICIOS[q.tipo].costos.slice(0, q.nivel).reduce((x, y) => x + y, 0), 0);
  return { tope: Math.round(100 * puesto / total), total, fase: p.est.fase, t: Math.round(p.est.t), ola: p.est.oleada, bajas: p.est.bajas, trab: p.trabajadores.length, oro: Math.round(p.est.oro), castillo: oleadas.join(' '), h, niveles: p.pads.map((q) => q.tipo[0] + q.nivel).join('') };
}
const cuenta = (r) => console.log(`   ${r.fase} mejoras ${r.tope}% de ${r.total} oro · t=${r.t}s ola=${r.ola} bajas=${r.bajas} trab=${r.trab} oro=${r.oro} castillo[${r.castillo}] rotas=${r.h.rotas} maxEnem=${r.h.maxEnemigos} 1ª granja ${r.h.granja.toFixed(1)}s torre ${r.h.torre.toFixed(1)}s recluta ${r.h.recluta.toFixed(1)}s  ${r.niveles}`);
for (const i of [0, 1]) for (const [n, o, sin] of [['hábil', { maña: 1 }], ['torpe', { maña: 0.55 }], ['quieto', {}, true]]) { console.log(`N${i + 1} ${n}`); let ganadas = 0; for (const s of sin ? [1] : [1, 2, 3]) { const r = partida(i, o, sin, s); cuenta(r); if (sin) exige(r.fase === FASE.PERDIDO, `N${i + 1}: sin hacer nada debería perderse`); else if (n === 'hábil') { ganadas += r.fase === FASE.GANADO; if (!i) exige(Math.max(r.h.granja, r.h.torre, r.h.recluta) < 20, 'N1: granja, torre y trabajador antes de 20 s'); } } if (n === 'hábil') exige(ganadas >= 2, `N${i + 1}: un jugador atento debería ganar casi siempre (${ganadas} de 3)`); }
console.log(falla.length ? `\nFALLOS (${falla.length}):\n- ` + [...new Set(falla)].slice(0, 25).join('\n- ') : '\nTodo correcto'); process.exit(falla.length ? 1 : 0);
