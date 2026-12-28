// Lo que cambia el mapa a mitad de partida. Siempre igual: se anuncia, se señala el sitio, da tiempo a decidir, pasa y se resuelve.
import * as MT from '../motor/comun/mates.js';
import { TIPO, trazar } from './niveles.js';
import { SUCESOS } from './escenarios.js';
import { aCamino, costa } from '../motor/escena/render/suelo/terreno.js';
export const VIVO = Object.freeze({ dura: { TERREMOTO: 0, PUENTE: 24, ISLA: 26, CRATER: 16, NAVE: 24, MERCADER: 26, CRIATURA: 13, ECLIPSE: 20 }, junto: 1.5, orilla: 1.6, hunde: 1.1, puenteDano: 120, vado: 0.38, cristales: 5, cristal: 18, nave: 3, precio: 60, aplasta: 160, criatura: 2.2, muerde: 90, eclipse: { alcance: 0.72, recarga: 3, chispa: 1.5 } });
/** El camino del terremoto: en qué parte del otro desemboca, cuánto mide como poco (del más corto) y a qué distancia lo ve una torre. */
export const ATAJO = Object.freeze({ junta: [0.15, 0.5], minimo: 0.85, ve: 5, pruebas: 900, caben: 40, cada: 4 });
export function crearTerreno(W) {
  const { est, def, pads, enemigos, castillo, avisar } = W, S = () => est.suceso, azar = W.azar.suceso;
  /** Un sitio libre: fuera de los caminos y de los círculos. */
  function libre(min, max, holgura = 1.2, de = castillo) { for (let v = 0; v < 260; v++) { const a = azar() * 6.283, r = min + (max - min) * azar(), x = de.x + MT.sin(a) * r, z = de.z + MT.cos(a) * r; if (costa(MT.atan2(x, z)) - MT.hypot(x, z) < 2.2 || aCamino(W.mapa, x, z) < holgura || pads.some((p) => MT.hypot(p.x - x, p.z - z) < 1.9 || MT.hypot(p.ex - x, p.ez - z) < 2)) continue; return { x: +x.toFixed(2), z: +z.toFixed(2) }; } return null; }
  const enCamino = (r, en) => { const q = W.enRuta(r, W.largo[r] * en); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, ruta: r, s: W.largo[r] * en }; };
  /** Un camino nuevo del borde al refugio que no pisa ningún edificio. */
  function otroCamino() {
    const ya = def.rutas.map((r) => MT.atan2(r[0][0], r[0][1])); for (let v = 0; v < 400; v++) {
      const a = azar() * 6.283; if (ya.some((b) => Math.abs(MT.atan2(MT.sin(a - b), MT.cos(a - b))) < 0.55)) continue; const R = costa(a) - 1.6, ini = [MT.sin(a) * R, MT.cos(a) * R], dx = castillo.x - ini[0], dz = castillo.z - ini[1], D = MT.hypot(dx, dz), w = (azar() * 2 - 1) * 5; if (D < 9) continue; const m = [ini[0] + dx * 0.5 - dz / D * w, ini[1] + dz * 0.5 + dx / D * w], e = MT.hypot(castillo.x - m[0], castillo.z - m[1]), P = [ini, m, [castillo.x + (m[0] - castillo.x) / e * 2.3, castillo.z + (m[1] - castillo.z) / e * 2.3]].map((q) => q.map((k) => +k.toFixed(2)));
      const L = trazar(P); if (L.slice(5).some((q) => costa(MT.atan2(q.x, q.z)) - MT.hypot(q.x, q.z) < 1.8) || L.some((q) => pads.some((p) => MT.hypot(p.ex - q.x, p.ez - q.z) < (p.tipo === TIPO.BARRERA ? 0.9 : 1.55) || MT.hypot(p.x - q.x, p.z - q.z) < 1.1))) continue; return P;
    } return null;
  }
  /** El camino nuevo desemboca en uno de siempre, antes de sus barreras: así lo que ya está construido también lo defiende. De los que caben, el que tiene más torres al alcance. */
  function atajo() {
    const T = pads.filter((p) => p.tipo === TIPO.TORRE), ya = def.rutas.map((r) => MT.atan2(r[0][0], r[0][1])), corto = Math.min(...W.largo) * ATAJO.minimo; let mejor = null, nota = -1;
    for (let v = 0, caben = 0; v < ATAJO.pruebas && caben < ATAJO.caben; v++) {
      const a = azar() * 6.283, r = Math.floor(azar() * def.rutas.length), en = ATAJO.junta[0] + azar() * (ATAJO.junta[1] - ATAJO.junta[0]), w = (azar() * 2 - 1) * 5; if (ya.some((b) => Math.abs(MT.atan2(MT.sin(a - b), MT.cos(a - b))) < 0.55)) continue;
      const R = costa(a) - 1.6, ini = [MT.sin(a) * R, MT.cos(a) * R], fin = enCamino(r, en), dx = fin.x - ini[0], dz = fin.z - ini[1], D = MT.hypot(dx, dz), s = W.largo[r] * en; if (D < 6 || D + W.largo[r] - s < corto) continue;
      const P = [ini, [ini[0] + dx * 0.5 - dz / D * w, ini[1] + dz * 0.5 + dx / D * w], [fin.x, fin.z]].map((q) => q.map((k) => +k.toFixed(2))), L = trazar(P);
      if (L.slice(5).some((q) => costa(MT.atan2(q.x, q.z)) - MT.hypot(q.x, q.z) < 1.8 || MT.hypot(q.x - castillo.x, q.z - castillo.z) < 3) || L.some((q) => pads.some((p) => MT.hypot(p.ex - q.x, p.ez - q.z) < (p.tipo === TIPO.BARRERA ? 0.9 : 1.55) || MT.hypot(p.x - q.x, p.z - q.z) < 1.1))) continue;
      const todo = L.concat(W.rutas[r].filter((q) => q.s > s)), k = T.reduce((n, p) => n + (todo.some((q) => MT.hypot(q.x - p.x, q.z - p.z) < ATAJO.ve) ? 1 + p.nivel : 0), 0); caben++; if (k > nota) { nota = k; mejor = { camino: P, junta: { ruta: r, s } }; }
    } return mejor;
  }
  const cierra = () => { const s = S(); if (s) { if (s.junta) { est.grieta = { camino: s.camino, junta: s.junta }; s.fin = 'ABIERTO'; } est.hechos.push([est.oleada, s.cual, s.fin || 'PASA']); est.suceso = null; } };
  /** Se prepara al empezar la oleada que lo trae. */
  function alEmpezar(n) {
    if (S()) cierra(); let cual = est.sucesos?.[n]; if (!cual) return; const s = { cual, fase: 'AVISA', t: SUCESOS[cual].avisa, x: 0, z: 0, hecho: 0, fin: null }, r = Math.floor(azar() * def.rutas.length);
    if (cual === 'TERREMOTO' && W.atajos) { const A = est.caminoExtra || est.grieta ? null : atajo(); if (A) { Object.assign(s, A); s.x = A.camino[1][0]; s.z = A.camino[1][1]; } else s.cual = cual = 'PUENTE'; }
    else if (cual === 'TERREMOTO') { const P = est.caminoExtra ? null : otroCamino(); if (P) { s.camino = P; s.x = P[1][0]; s.z = P[1][1]; } else s.cual = cual = 'PUENTE'; }
    if (cual === 'PUENTE') { let q = null; for (const en of [0.5, 0.42, 0.6, 0.34, 0.68]) { const c = enCamino(r, en); if (pads.every((p) => MT.hypot(p.x - c.x, p.z - c.z) > 2.6)) { q = c; break; } } q ||= enCamino(r, 0.5); Object.assign(s, q, { mx: q.x - q.tz * 2.3, mz: q.z + q.tx * 2.3 }); if (costa(MT.atan2(s.mx, s.mz)) - MT.hypot(s.mx, s.mz) < 1.6 || pads.some((p) => MT.hypot(p.ex - s.mx, p.ez - s.mz) < 1.4)) { s.mx = q.x + q.tz * 2.3; s.mz = q.z - q.tx * 2.3; } }
    else if (cual === 'ISLA') { const a = enCamino(r, 0.42), otra = (r + 1) % def.rutas.length, b = enCamino(otra, 0.48); Object.assign(s, { ruta: r, s: a.s, a: r, b: otra, sb: b.s, ax: a.x, az: a.z, bx: b.x, bz: b.z, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, pasan: 0 }); }
    else if (cual === 'CRATER') Object.assign(s, libre(6, 13, 0.9) || enCamino(r, 0.5)); else if (cual === 'NAVE' || cual === 'MERCADER') Object.assign(s, libre(6.5, 13, 0.6, castillo) || enCamino(r, 0.55));
    else if (cual === 'CRIATURA') { const q = enCamino(r, 0.5), lado = MT.atan2(q.x, q.z) + 1.57, R = 15; Object.assign(s, { ox: q.x + MT.sin(lado) * R, oz: q.z + MT.cos(lado) * R, fx: q.x - MT.sin(lado) * R, fz: q.z - MT.cos(lado) * R, mx: q.x, mz: q.z, pisa: [] }); s.x = s.ox; s.z = s.oz; }
    est.suceso = s; avisar('ANUNCIO', { cual: s.cual, x: s.mx ?? s.x, z: s.mz ?? s.z });
  }
  function abrir(P) { est.caminoExtra = P; W.abrirRuta(P); }
  /** El anuncio terminó: pasa. */
  function pasa(s) {
    s.fase = 'ACTIVO'; s.t = VIVO.dura[s.cual]; avisar('SUCESO', { cual: s.cual, x: s.x, z: s.z }); if (s.cual === 'TERREMOTO' && s.junta) cierra(); else if (s.cual === 'TERREMOTO') { abrir(s.camino); W.desviar(); s.fin = 'ABIERTO'; cierra(); }
    if (s.cual === 'CRATER') { avisar('METEORO', { x: s.x, z: s.z, r: 3 }); for (const m of enemigos) if (m.estado !== 'MUERE' && W.lejos(m, s) < 3) W.herir(m, 60 * W.fuerzaDe(est.oleada), { de: 'METEORO' }); for (let i = 0; i < VIVO.cristales; i++) { const a = i * 1.257 + 0.4; W.tesoros.push({ id: W.id(), x: s.x + MT.sin(a) * 1.5, z: s.z + MT.cos(a) * 1.5, que: 'cristal', cuanto: Math.round(VIVO.cristal * (1 + est.oleada * 0.15)), t: 0, dura: VIVO.dura.CRATER }); } s.fin = 'CAE'; }
  }
  function mover(dt) {
    const s = S(); if (!s) return; if (s.fase === 'AVISA') { if ((s.t -= dt) <= 0) pasa(s); return; } s.t -= dt; const junto = (x, z) => W.vivos().find((j) => MT.hypot(j.x - x, j.z - z) < VIVO.junto);
    if (s.cual === 'PUENTE') {
      if (!s.roto) { const j = junto(s.mx, s.mz); s.hecho = j ? s.hecho + dt : Math.max(0, s.hecho - dt * 2); if (s.hecho >= VIVO.hunde) { s.roto = true; s.fin = 'HUNDIDO'; s.t = Math.max(s.t, 14); let n = 0; for (const m of enemigos) if (m.estado !== 'MUERE' && !m.libre && m.ruta === s.ruta && Math.abs(m.s - s.s) < 3) { n++; W.herir(m, VIVO.puenteDano * W.fuerzaDe(est.oleada), { de: 'METEORO' }); m.quieto = Math.max(m.quieto, 1.2); } avisar('HUNDE', { x: s.x, z: s.z, n }); } }
    } else if (s.cual === 'ISLA') { for (const m of enemigos) if (m.ruta === s.a && !m.libre && !m.cruza && !m.vuela && !W.pesado(m.tipo) && m.estado === 'MARCHA' && Math.abs(m.s - s.s) < 0.2 && !m.visto) { m.visto = true; if (s.pasan++ % 2 === 0) m.cruza = { ruta: s.b, s: s.sb }; } }
    else if (s.cual === 'NAVE') { if (junto(s.x, s.z)) { s.hecho += dt; if (s.hecho >= VIVO.nave) { s.fin = 'RESCATADA'; s.t = 0; const k = W.cartaDeRegalo(); avisar('TECNOLOGIA', { x: s.x, z: s.z, cual: k }); } } }
    else if (s.cual === 'MERCADER') { const j = junto(s.x, s.z); s.hecho = j ? s.hecho + dt : 0; if (j && s.hecho > 1) { const p = pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel && q.nivel < 5 && !q.prestada && !q.robada && !W.faltaRama(q)).sort((a, b) => a.nivel - b.nivel)[0]; if (p && W.saldo(j, 'oro') >= VIVO.precio) { W.gastar(j, 'oro', VIVO.precio); est.fue.TORRE += VIVO.precio; p.nivel++; p.nace = 0; p.estado = p.nivel >= 5 ? 'COMPLETO' : 'EN_PIE'; s.fin = 'TRATO'; s.t = 0; avisar('CONSTRUYE', { pad: p.id, x: p.ex, z: p.ez, nivel: p.nivel, de: p.tipo }); } else if (!s.falta) { s.falta = true; avisar('FALTA', { pad: -1, que: 'oro' }); } } }
    else if (s.cual === 'CRIATURA') { const k = 1 - Math.max(0, s.t) / VIVO.dura.CRIATURA; s.x = s.ox + (s.fx - s.ox) * k; s.z = s.oz + (s.fz - s.oz) * k; for (const m of enemigos) if (m.estado !== 'MUERE' && !s.pisa.includes(m.id) && W.lejos(m, s) - m.radio < VIVO.criatura) { s.pisa.push(m.id); W.herir(m, VIVO.aplasta * W.fuerzaDe(est.oleada), { de: 'METEORO' }); m.quieto = Math.max(m.quieto, 0.8); } for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== 'ROTO' && !s.pisa.includes(-1 - p.id) && MT.hypot(p.x - s.x, p.z - s.z) < VIVO.criatura) { s.pisa.push(-1 - p.id); W.danarBarrera(p, p.maxHp * 0.45, true); } for (const j of W.vivos()) if (W.lejos(j, s) < 1.8 && j.aturdido <= 0) W.empujar(j, s, 11); if (k >= 1) s.fin = 'CRUZA'; }
    if (s.t <= 0) { avisar('ACABA', { cual: s.cual, fin: s.fin }); cierra(); }
  }
  return { alEmpezar, mover, libre, enCamino, /** El suceso no pasa de su oleada. */ alAcabar: () => { cierra(); if (est.grieta) { const g = est.grieta; delete est.grieta; est.junta = g.junta; abrir(g.camino); avisar('CAMINO', { x: g.camino[0][0], z: g.camino[0][1] }); } }, lento: (m) => { const s = S(); return s?.cual === 'PUENTE' && s.roto && m.ruta === s.ruta && Math.abs(m.s - s.s) < VIVO.orilla ? VIVO.vado : 1; }, eclipse: () => S()?.cual === 'ECLIPSE' && S().fase === 'ACTIVO' };
}
