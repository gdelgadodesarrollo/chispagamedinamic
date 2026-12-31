// Prueba las reglas del versus sin gráficos ni red: rondas, disputa, posesión, sabotajes, defensas y final. Uso: node herramientas/probar-versus.mjs [partidas]
import { crearPartida } from '../juego/nucleo.js'; import { grabar, comprobar } from '../juego/repeticion.js'; import { SABOTAJES, VERSUS } from '../juego/versus.js'; import { pronosticar, MODO } from '../juego/escenarios.js'; import { TODOS } from '../juego/viaje.js'; import { arbitrar, nuevoArbitro } from '../servicio/servicios/versus.js'; import { crearPiloto, desde } from './piloto.mjs';
import { SALA } from '../servicio/config.js';
import { AFINADO } from '../juego/niveles.js';
const parejas = process.argv.includes('parejas');
function pilotos(semilla, i) {
  const principal = crearPiloto('economía', semilla, i);
  if (!parejas) return principal;
  const aliado = crearPiloto('torres', semilla, i);
  let vistas;
  return p => {
    vistas ||= [desde(p, 0), desde(p, 1)];
    principal(vistas[0]);
    aliado(vistas[1]);
  };
}
let mal = 0; const exige = (si, que) => { console.log(si ? '  bien ' : '  MAL  ', que); if (!si) mal++; }, N = +(process.argv[2] || 12);
const isla = (i, semilla, aDos) => crearPartida(i, { semilla, dificultad: 'NORMAL', afinado: AFINADO, ...(aDos ? { heroes: ['CHISPA','IRIA'], amenaza: SALA.presion } : {}), equipo: { q: 'METEORO' }, escenario: { ...pronosticar(TODOS[i], { semilla, modo: MODO.VERSUS }), elegida: null, ...(aDos ? { refuerzoParejas: 1 } : {}) } });
const pareja = (i, s, aDos = false) => { const I = [isla(i, s, aDos), isla(i, s, aDos)], a = nuevoArbitro(), dicho = []; const mandar = (n, t, d) => { if (!I[n].ordenar(t, d)) throw new Error('orden rechazada: ' + t); }; return { I, a, dicho, paso(antes) { antes?.(I); for (const p of I) { if (p.est.fase === 'GANADO' || p.est.fase === 'PERDIDO') p.atender(); else p.dar(); } dicho.push(...arbitrar(a, I, mandar)); if (a.fin) for (const p of I) p.atender(); for (const p of I) p.avisos.length = 0; } }; };
const hasta = (v, f, s, antes) => { for (let k = 0; k < s * 40 && !v.a.fin; k++) { if (f()) return true; v.paso(antes); } return f(); };
{ const v = pareja(4, 9); exige(v.I[0].huella() === v.I[1].huella(), 'las dos islas empiezan idénticas'); exige(v.I[0].est.estrella.en === 'PERDIDA', 'nadie empieza con la estrella'); exige(!v.I[0].puedeDoblar() && (v.I[0].ordenar('ADELANTA'), v.I[0].atender(), v.I[0].est.fase === 'ESPERA'), 'un jugador no puede adelantar la ronda');
  exige(hasta(v, () => v.a.abierta, 30) && v.I.every((p) => p.est.oleada === 1 || p.est.fase === 'ESPERA'), 'la ronda empieza a la vez en las dos'); v.paso(); hasta(v, () => v.I[0].est.vs.guardian?.id > 0, 10); const g = v.I.map((p) => p.enemigos.find((m) => m.guardian)); exige(g[0] && g[1] && g[0].hp === g[1].hp, 'sale el mismo guardián en cada isla');
  g[0].hp = 0.01; hasta(v, () => v.a.dueno >= 0, 5, () => { v.I[0].jugador.x = g[0].x + 1; v.I[0].jugador.z = g[0].z; }); exige(v.a.dueno === 0 && (v.paso(), v.I[0].est.vs.tiene) && v.I[0].est.estrella.en === 'REFUGIO' && !v.I[1].est.vs.tiene, 'quien lo derrota primero se lleva la estrella');
  const p = v.I[0], q = v.I[1]; p.est.oro = 1000; p.ordenar('ENVIA', [0]); v.paso(); v.paso(); exige(q.est.vs.llegan.length === 1 && p.est.oro < 1000, 'un sabotaje se paga y se anuncia en la otra isla'); p.ordenar('ENVIA', [1]); v.paso(); v.paso(); exige(q.est.vs.llegan.length === 1, 'hay descanso entre sabotajes'); const antes = q.enemigos.length; hasta(v, () => !q.est.vs.llegan.length, 8); exige(q.enemigos.length >= antes + 5, 'si no se para, llegan las tropas'); }
{ const v = pareja(4, 10), [p, q] = v.I; hasta(v, () => v.a.abierta, 30); v.paso(); p.est.oro = 5000; p.ordenar('ENVIA', [3]); v.paso(); v.paso(); const s = q.est.vs.llegan[0]; q.jugador.x = s.x; q.jugador.z = s.z; hasta(v, () => !q.est.vs.llegan.length, 4); exige(q.est.vs.parados === 1, 'quedarse encima cierra el portal'); hasta(v, () => p.est.vs.descanso === 0, 20); Object.assign(q.pads.find((x) => x.tipo === 'TORRE'), { nivel: 2, estado: 'EN_PIE' }); p.ordenar('ENVIA', [2]); v.paso(); v.paso(); const r = q.est.vs.llegan[0]; hasta(v, () => !q.est.vs.llegan.length, 8, () => { q.jugador.x = r.x; q.jugador.z = r.z; }); exige(q.est.vs.parados === 2, 'ponerse junto a la torre la protege de la tormenta'); }
{ const v = pareja(4, 11); hasta(v, () => v.a.abierta, 30); v.paso(); for (const p of v.I) { p.est.fase = 'PERDIDO'; } v.paso(); exige(v.a.fin?.gana === -1 && v.a.fin.motivo === 'EMPATE', 'si caen los dos a la vez, empate'); }
{ const v = pareja(4, 12); hasta(v, () => v.a.abierta, 30); v.paso(); v.I[1].est.fase = 'PERDIDO'; v.paso(); exige(v.a.fin?.gana === 0 && v.I[0].est.fase === 'GANADO', 'si cae uno, gana el otro'); const n = v.dicho.filter((d) => d.que === 'FIN').length; v.paso(); exige(n === 1 && v.dicho.filter((d) => d.que === 'FIN').length === 1, 'el final se decide una sola vez'); }
// partidas enteras con dos pilotos
const cuenta = { PUNTOS: 0, REFUGIO: 0, TIEMPO: 0, EMPATE: 0 }, gana = [0, 0], G = { primero: 0, conPrimero: 0, min: 0, robos: 0 }; let iguales = true;
for (let s = 0; s < N; s++) { const i = [4, 6, 8, 11][s % 4], v = pareja(i, 100 + s, parejas), P = [pilotos(s * 2 + 1, i), pilotos(s * 2 + 2, i)], envia = (I) => I.forEach((p, n) => { if (p.est.paso % 200 === 7 * n && p.est.oleada > 1 && p.est.oro > 160) p.ordenar('ENVIA', [(p.est.paso / 200 + s + n | 0) % 4]); }); hasta(v, () => false, 20 * 60, (I) => { envia(I); I.forEach((p, n) => P[n](p)); }); if (!v.a.fin) { exige(false, `la partida ${s} no acaba`); continue; } cuenta[v.a.fin.motivo]++; if (v.a.fin.gana >= 0) gana[v.a.fin.gana]++; if (v.a.primero >= 0) { G.primero++; if (v.a.primero === v.a.fin.gana) G.conPrimero++; } G.min += v.I[0].est.paso / 2400 / N; G.robos += v.a.robos / N; if (s < 3) for (const p of v.I) if (!comprobar(grabar(p)).igual) iguales = false; }
exige(iguales, 'cada isla se repite igual desde sus órdenes'); console.log(`  ${N} partidas: ${JSON.stringify(cuenta)}, ganan ${gana.join(' y ')}, gana quien la tuvo primero ${G.conPrimero}/${G.primero}, ${G.min.toFixed(1)} min, ${G.robos.toFixed(1)} robos`);
console.log(mal ? `\n${mal} FALLOS` : '\nTodo correcto'); process.exit(mal ? 1 : 0);
