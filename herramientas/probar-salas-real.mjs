// Prueba las partidas en directo de verdad, por internet: dos jugadores, a dos y versus, y mide si el servidor lleva el paso. A mano, tras publicar. Uso: node herramientas/probar-salas-real.mjs [segundos=40]
import WebSocket from '../servicio/node_modules/ws/wrapper.mjs'; import { crearPartida } from '../juego/nucleo.js'; import { crearSeguidor } from '../juego/seguidor.js'; import { SERVICIO, PUBLICA } from '../juego/ranking.js';
const DURA = +(process.argv[2] || 40), PASOS_S = 40; let mal = 0; const exige = (si, que, q) => { console.log(si ? '  bien ' : '  MAL  ', que, si || q === undefined ? '' : JSON.stringify(q).slice(0, 300)); if (!si) mal++; }, dormir = (ms) => new Promise((r) => setTimeout(r, ms)), hasta = async (f, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await dormir(20); } return false; };
const pide = async (m, c, token, cuerpo) => { const r = await fetch(`${SERVICIO}/api/v1${c}`, { method: m, signal: AbortSignal.timeout(90000), headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(cuerpo ? { 'content-type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }), t = await r.text(); let d = {}; try { d = t ? JSON.parse(t) : {}; } catch { /* un error del alojamiento no es JSON */ } return { ...d, http: r.status }; };
function aparato(token, sala) {
  const a = { sala: null, partida: null, fin: null, malas: 0, errores: [], log: {}, huecos: [], ecos: [], ult: 0, manda: (d) => ws.readyState === 1 && ws.send(JSON.stringify(d)), ordena: (...o) => a.manda({ t: 'ORDEN', o }), eco() { a.salio = Date.now(); a.manda({ t: 'ECO', n: 1 }); }, corta: () => ws.close() }; const ws = new WebSocket(SERVICIO.replace(/^http/, 'ws') + '/api/v1/juego', { origin: PUBLICA });
  ws.on('open', () => ws.send(JSON.stringify({ t: 'HOLA', token, sala }))); ws.on('error', (e) => a.errores.push(e.message)); ws.on('close', (c) => { a.cerrado = c; });
  ws.on('message', (b) => { const d = JSON.parse(b), y = Date.now(); if (d.t === 'SALA') a.sala = d; else if (d.t === 'EMPIEZA') { a.empieza = d; a.partida = crearPartida(d.captura.indice, { guardado: d.captura }); a.seguidor = crearSeguidor(a.partida, { alDescuadrar: () => { a.malas++; a.manda({ t: 'PIDE' }); } }); } else if (d.t === 'PASOS') { if (a.ult) a.huecos.push(y - a.ult); a.ult = y; a.van = d.hasta; a.seguidor?.llegan(d); while (a.seguidor?.dar()) { a.partida.avisos.length = 0; if (a.partida.est.paso % 40 === 0) a.log[a.partida.est.paso] = a.partida.huella(); } } else if (d.t === 'ECO') a.ecos.push(y - a.salio); else if (d.t === 'ERROR') a.errores.push(d.mensaje); }); return a;
}
const base = Date.now() % 1e6, T = []; const pct = (L, k) => [...L].sort((x, y) => x - y)[Math.floor((L.length - 1) * k)];
async function juega(modo) {
  const S = await pide('POST', '/salas', T[0], modo === 'DUO' ? { modo } : { modo, nivel: 6 }), U = await pide('POST', `/salas/${S.codigo}/ingresos`, T[1]); exige(S.codigo && U.http < 300, `${modo}: se crea la sala y entra el otro`, [S, U]); if (!S.codigo) return; const L = T.map((t) => aparato(t, S.id)), [a, b] = L;
  exige(await hasta(() => a.sala?.miembros.length === 2 && a.sala.miembros.every((m) => m.aqui) && b.sala), `${modo}: los dos se ven en la sala`, a.errores); for (const x of L) x.manda({ t: 'LISTO', si: true }); if (!(await hasta(() => a.partida && b.partida))) { exige(false, `${modo}: empieza la partida`, a.errores); return; }
  const t0 = Date.now(), v0 = a.partida.est.paso;
  let cartaPendiente = null, resueltas = 0;
  for (let i = 0; Date.now() - t0 < DURA * 1000; i++) {
    // La partida a dos espera una elección compartida. Un solo jugador responde.
    if (modo === 'DUO' && a.partida.est.cartas && cartaPendiente === null) {
      cartaPendiente = a.partida.est.paso;
      a.ordena('CARTA', 0);
    }
    a.ordena('MUEVE', i % 2 ? 16 : -16, 0);
    b.ordena('MUEVE', 0, i % 2 ? 16 : -16);
    for (const x of L) x.eco();
    await dormir(1000);
    if (cartaPendiente !== null && L.every(x => !x.partida.est.cartas && x.partida.est.paso > cartaPendiente)) {
      resueltas++;
      cartaPendiente = null;
    }
    if (i === 3 && a.partida.est.fase === 'ESPERA') a.ordena('ADELANTA');
  }
  if (modo === 'DUO') exige(cartaPendiente === null, 'DUO: elecciones compartidas resueltas en ambos clientes (' + resueltas + ')');
  const ritmo = (a.van - v0) / ((Date.now() - t0) / 1000) / PASOS_S, H = [...a.huecos, ...b.huecos], E = [...a.ecos, ...b.ecos]; console.log(`        ${modo}: va al ${Math.round(ritmo * 100)} % del ritmo · ida y vuelta ${pct(E, 0.5)} ms (peor ${Math.max(...E)}) · entre envíos ${pct(H, 0.5)} ms, el 95 % en menos de ${pct(H, 0.95)}, peor ${Math.max(...H)}`);
  exige(ritmo > 0.95, `${modo}: el servidor lleva el paso`, ritmo); exige(a.malas + b.malas === 0, `${modo}: ninguno se descuadra`, [a.malas, b.malas]); if (modo === 'DUO') { const C = Object.keys(a.log).filter((k) => b.log[k] != null); exige(C.length > DURA / 2 && C.every((k) => a.log[k] === b.log[k]), `${modo}: los dos ven exactamente lo mismo (${C.length} comprobaciones)`); }
  for (const x of L) x.manda({ t: 'SALIR' }); await dormir(800); for (const x of L) x.corta();
}
try { for (const k of ['A', 'B']) { const s = await pide('POST', '/sesiones', null, { alias: `Prueba ${k}${String(base).padStart(6, '0')}`, avatar: 'ESTRELLA' }); if (s.token) T.push(s.token); else exige(false, 'se crea un usuario', s); } if (T.length === 2) for (const m of ['DUO', 'VERSUS']) await juega(m); } finally { for (const t of T) { const b = await pide('PATCH', '/yo', t, { visible: 'NADIE' }), f = await pide('DELETE', '/sesiones/actual', t); exige(b.http === 200 && f.http < 300, 'usuario de prueba oculto y sin sesión', [b, f]); } }
console.log(mal ? `\n${mal} FALLOS` : '\nTodo correcto'); process.exit(mal ? 1 : 0);
