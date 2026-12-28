// Jugadores simulados que fallan como una persona: tardan en decidir, ven solo lo cercano, se despistan y gastan a su manera.
// Son modelos: sirven para comparar reglas y planes entre sí, no para saber cuánta gente gana.
import { crearPartida, FASE, DE_PAD } from '../juego/nucleo.js';
import { EDIFICIOS, NIVELES, TIPO } from '../juego/niveles.js';
const T = TIPO, DT = 1 / 30;
export const suerte = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const GUIA = [T.GRANJA, T.CHOZA, T.TORRE, T.MINA, T.BARRERA];
/** Alguien al azar: siempre el mismo para la misma semilla. */
export function alguien(s) {
  const r = suerte(s * 104729 + 7), u = (a, b) => a + (b - a) * r(), de = (...l) => l[Math.floor(r() * l.length)];
  return { decide: u(0.8, 4), recluta: de(1, 2, 3, 4, 6), pesos: { GRANJA: u(3, 10), MINA: u(3, 10), TORRE: u(5, 11), BARRERA: u(3, 9), CASTILLO: u(0, 8), CHOZA: u(6, 11) }, escalon: u(0.3, 1.8), tope: { MINA: de(1, 2, 3, 5, 5), TORRE: de(3, 5, 5) }, ve: u(8, 20), pelea: u(0, 1), tesoros: r() < 0.6, recoge: r() < 0.7, repara: r() < 0.4, ausente: de(0, 0, 0.004, 0.012), duda: u(0, 3), pulsa: u(0.1, 0.9), persigue: u(0.1, 0.9), guia: GUIA };
}
/** Un plan de gasto: metas [tipo, cuál, nivel] en orden; ahorra para la siguiente. `minas` la va mudando cuando se agotan. */
export const plan = (metas, { recluta = 99, rehace = false } = {}) => (p, lista) => {
  const peligro = (q) => p.enemigos.some((m) => m.estado !== 'MUERE' && Math.hypot(m.x - q.x, m.z - q.z) < 3), ch = lista.find((x) => x.q.tipo === T.CHOZA), de = (t, i) => p.pads.filter((q) => q.tipo === t)[i];
  if (ch && p.trabajadores.length < recluta && p.est.comida >= ch.c.costo) return { ...ch, v: 99 }; if (rehace) for (const x of lista) if (x.q.estado === DE_PAD.ROTO && p.est.oro >= x.c.costo && x.q.tipo === T.BARRERA) return { ...x, v: 99 };
  if (p.def.reserva) { const viva = p.pads.filter((q) => q.tipo === T.MINA && q.nivel && q.queda > 25).length; if (viva < 2) { const x = lista.filter((y) => y.q.tipo === T.MINA && !peligro(y.q)).sort((a, b) => a.c.costo / a.q.rica - b.c.costo / b.q.rica)[0]; if (x) return p.est.oro >= x.c.costo ? { ...x, v: 99 } : null; } }
  for (const [tipo, cual, nivel] of metas) { const q = de(tipo, cual); if (!q || q.nivel >= nivel || q.estado === DE_PAD.ROTO) continue; const x = lista.find((y) => y.q === q); if (!x || (peligro(q) && tipo !== T.BARRERA)) continue; return p.est.oro >= x.c.costo ? { ...x, v: 99 } : null; } return null;
};
const M = (i, n) => [T.MINA, i, n], O = (i, n) => [T.TORRE, i, n], B = (i, n) => [T.BARRERA, i, n], R = (n) => [T.CASTILLO, 0, n], G = (i, n) => [T.GRANJA, i, n];
const RECETA = { // por nivel: torres y minas a la vez
  0: [O(0, 2), O(1, 2), M(0, 1), M(1, 1), O(0, 3), O(1, 3), M(0, 2), M(1, 2), O(0, 4), O(1, 4), M(0, 3), M(1, 3), O(0, 5), O(1, 5), R(4), O(2, 5), O(3, 5)],
  1: [O(0, 2), O(1, 2), M(0, 1), M(1, 1), M(2, 1), O(0, 3), O(1, 3), M(2, 2), M(0, 2), M(1, 2), O(2, 2), O(3, 2), O(0, 4), O(1, 4), M(2, 3), M(0, 3), M(1, 3), O(0, 5), O(1, 5), O(2, 5), O(3, 5), R(4), O(4, 5), O(5, 5)],
  2: [O(0, 2), M(0, 1), M(1, 1), O(1, 2), O(2, 2), M(2, 1), O(0, 3), O(1, 3), O(2, 3), M(0, 2), M(1, 2), O(0, 4), O(1, 4), O(2, 4), R(1), O(3, 3), O(4, 3), O(0, 5), O(1, 5), O(2, 5), R(4), O(3, 5), O(4, 5), O(5, 5)],
};
/** Sin fin: siempre la mejora más barata, primero torres. */
export const SUBIR = (p, lista) => { const x = lista.filter((y) => [T.TORRE, T.CASTILLO, T.BARRERA, T.MINA].includes(y.q.tipo) && !p.enemigos.some((m) => m.estado !== 'MUERE' && Math.hypot(m.x - y.q.x, m.z - y.q.z) < 2.5)).map((y) => ({ ...y, k: y.c.costo * (y.q.tipo === T.TORRE ? 1 : y.q.tipo === T.CASTILLO ? 1.3 : 2) })).sort((a, b) => a.k - b.k)[0]; return x && p.est.oro >= x.c.costo ? { ...x, v: 99 } : null; };
export const PLANES = {
  'a su aire': null,
  'receta fija': (i) => plan(RECETA[Math.min(i, 2)]),
  'receta que mira el flanco': (i) => plan(i ? RECETA[Math.min(i, 2)] : [O(0, 2), O(1, 2), M(0, 1), M(1, 1), O(0, 3), O(1, 3), M(0, 2), M(1, 2), O(0, 4), O(2, 3), M(0, 3), M(1, 3), O(3, 2), O(1, 4), O(2, 4), O(0, 5), O(2, 5), R(2), O(1, 5), O(3, 5), R(4)]),
  'con barreras a tiempo': (i) => plan(i ? [...RECETA[Math.min(i, 2)].slice(0, 12), B(0, 2), B(1, 2), ...RECETA[Math.min(i, 2)].slice(12, 17), B(0, 3), B(1, 3), ...RECETA[Math.min(i, 2)].slice(17)] : [O(0, 2), O(1, 2), M(0, 1), M(1, 1), O(0, 3), O(1, 3), M(0, 2), M(1, 2), B(0, 2), B(4, 2), O(0, 4), O(2, 3), M(0, 3), M(1, 3), B(1, 2), O(3, 2), O(1, 4), B(0, 3), B(4, 3), O(2, 4), O(0, 5), O(2, 5), R(2), O(1, 5), O(3, 5), R(4)], { rehace: true }),
  'primero barreras': () => plan([B(0, 2), B(1, 2), B(2, 2), B(3, 2), M(0, 1), M(1, 1), O(0, 3), O(1, 3), M(0, 2), M(1, 2), B(0, 3), B(1, 3), O(0, 5), O(1, 5)], { rehace: true }),
  'primero granjas': (i) => plan([G(0, 3), G(1, 3), ...RECETA[Math.min(i, 2)]]),
};
/** Cuatro formas de abrir, para compararlas con la misma semilla. Después de la apertura todas siguen igual. */
const LUEGO = [O(0, 2), M(0, 1), O(1, 2), M(1, 1), O(0, 3), O(1, 3), M(0, 2), M(1, 2), B(0, 2), R(1), O(0, 4), O(1, 4), M(0, 3), B(1, 2), O(2, 3), R(2), O(0, 5), O(1, 5), O(2, 5), O(3, 4), R(4)];
export const APERTURAS = {
  economía: [M(0, 1), M(1, 1), M(0, 2), O(0, 1), O(0, 2)], barreras: [B(0, 1), B(1, 1), B(0, 2), M(0, 1), O(0, 1)], torres: [O(0, 1), O(0, 2), O(1, 1), O(1, 2), M(0, 1)], 'refugio y Chispa': [R(1), M(0, 1), O(0, 1), R(2)],
};
for (const [k, L] of Object.entries(APERTURAS)) PLANES['abre: ' + k] = () => plan([...L, ...LUEGO], { rehace: k === 'barreras' });
/** Las especialidades se reparten; quien juega a su aire, al azar. */
export function elegir(p, azar, conCabeza) { const e = p.est; if (e.cartas) p.tomar(conCabeza ? Math.max(0, e.cartas.findIndex((c) => ['FILO', 'CADENCIA', 'CHISPA', 'ESCARCHA', 'METRALLA'].includes(c))) : Math.floor(azar() * e.cartas.length)); if (e.eligiendo >= 0) { const q = p.pads[e.eligiendo], L = q.tipo === T.TORRE ? ['HIELO', 'CANON', 'RAYO'] : ['PEGA', 'MURO', 'FUEGO'], k = p.pads.filter((x) => x.tipo === q.tipo && x.rama).length; p.elegirRama(q.id, L[conCabeza ? k % 3 : Math.floor(azar() * 3)]); } }
export function mover(p, o, semilla = 1) {
  const azar = suerte(semilla * 7919 + 13); let meta = null, piensa = 0, rodeo = 0, ultimo = { x: 0, z: 0 }, atasco = 0, fuera = 0, dudaPulso = 0;
  return (dt) => {
    piensa -= dt; dudaPulso -= dt; const j = p.jugador, e = p.est; if (o.ausente && fuera <= 0 && azar() < o.ausente * dt) fuera = 6 + azar() * 8; if (fuera > 0) { fuera -= dt; return {}; }
    const vivos = p.enemigos.filter((m) => m.estado !== 'MUERE'), veo = (q) => Math.hypot((q.x - j.x) / 1.35, q.z - j.z) < o.ve;
    if (dudaPulso <= 0) { dudaPulso = 0.7; if (e.pulso <= 0 && azar() < o.pulsa && vivos.filter((m) => Math.hypot(m.x - j.x, m.z - j.z) < 4).length >= 3) p.pulso(); if (e.meteoro <= 0 && azar() < o.pulsa && vivos.filter((m) => Math.hypot(m.x - j.x, m.z - j.z) < 9).length >= 5) p.meteoro(); }
    elegir(p, azar, !!o.receta);
    if (piensa <= 0) {
      piensa = o.decide * (0.75 + azar() * 0.5); const n = (t) => p.pads.filter((q) => q.tipo === t && q.nivel).length;
      const valor = ({ q, c }) => {
        if ((c.moneda === 'oro' ? e.oro : e.comida) + q.pagado < c.costo) return -1; if (q.nivel >= (o.tope?.[q.tipo] ?? 9) && q.estado !== DE_PAD.ROTO && q.tipo !== T.CHOZA) return -1; if (q.tipo === T.CHOZA && p.trabajadores.length >= o.recluta) return -1;
        if (q.tipo !== T.BARRERA && vivos.some((m) => Math.hypot(m.x - q.x, m.z - q.z) < 3)) return -1; const seca = p.def.reserva && q.tipo === T.MINA && q.seca ? 2 : 0;
        const base = { GRANJA: 4, MINA: 6, TORRE: 6.5, CHOZA: 9.5, BARRERA: 4.5, CASTILLO: 4, ...o.pesos }[q.tipo]; return base + seca - q.nivel * (o.escalon ?? 1.2) - Math.hypot(j.x - q.x, j.z - q.z) * 0.05 + (azar() - 0.5) * (o.duda ?? 0);
      };
      const lista = p.pads.map((q) => ({ q, c: p.pide(q) })).filter((x) => x.c), falta = o.guia && !e.indice && e.oleada <= 1 && o.guia.find((t) => n(t) === 0), paso = falta && lista.find((x) => x.q.tipo === falta && !x.q.nivel);
      const mejor = paso ? { ...paso, v: 99 } : o.receta ? o.receta(p, lista) : lista.map((x) => ({ ...x, v: valor(x) })).sort((a, b) => b.v - a.v)[0];
      const cerca = vivos.filter((m) => veo(m) && !m.libre).sort((a, b) => b.s / p.largo[b.ruta] - a.s / p.largo[a.ruta])[0], urge = cerca && cerca.s > p.largo[cerca.ruta] * 0.45, ladrona = vivos.find((m) => m.libre && veo(m));
      const aPelear = (m) => { const dx = p.castillo.x - m.x, dz = p.castillo.z - m.z, d = Math.hypot(dx, dz) || 1; meta = { x: m.x + dx / d * 3.6, z: m.z + dz / d * 3.6, r: 0.6 }; };
      const rota = o.repara && p.pads.filter((q) => q.tipo === T.BARRERA && q.nivel && q.estado !== DE_PAD.ROTO && q.hp < q.maxHp * 0.7)[0];
      if (ladrona && azar() < o.persigue) meta = { x: ladrona.x + 1.5, z: ladrona.z + 1, r: 1.5 }; else if (urge && azar() < o.pelea) aPelear(cerca);
      else if (mejor && mejor.v > 0) meta = { x: mejor.q.x, z: mejor.q.z, r: 0.4 }; else if (rota) meta = { x: rota.x - Math.sin(rota.giro) * 1.3, z: rota.z - Math.cos(rota.giro) * 1.3, r: 0.25 };
      else { const pila = p.pads.filter((q) => q.pila > 1).sort((a, b) => b.pila - a.pila)[0]; if (urge) aPelear(cerca); else if (o.tesoros && p.tesoros.length && e.fase === FASE.ESPERA) { const q = [...p.tesoros].sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z))[0]; meta = { x: q.x, z: q.z, r: 0.8 }; } else if (pila && o.recoge) meta = { x: pila.ex, z: pila.ez + 2, r: 0.8 }; else meta = null; }
    }
    if (!meta) return {}; const dx = meta.x - j.x, dz = meta.z - j.z, d = Math.hypot(dx, dz); if (d < meta.r) return {};
    atasco = Math.hypot(j.x - ultimo.x, j.z - ultimo.z) < 0.02 ? atasco + dt : 0; ultimo = { x: j.x, z: j.z }; if (atasco > 0.2) { rodeo = 0.5; atasco = 0; } rodeo -= dt; const a = Math.atan2(dx, dz) + (rodeo > 0 ? 1.3 : 0); return { x: Math.sin(a), z: Math.cos(a) };
  };
}
/** Una partida entera. `quieto`: no toca nada. */
export function jugar({ nivel = 0, semilla = 1, plan: nombre = 'a su aire', dificultad = 'NORMAL', quieto = false, cambia = {}, sinFin = false, guardado = null }) {
  const cual = APERTURAS[nombre] ? 'abre: ' + nombre : nombre, compras = [], p = crearPartida(nivel, { semilla, dificultad, guardado }), o = { ...alguien(semilla), ...cambia }; if (guardado) { o.receta = SUBIR; o.recluta = 99; } if (PLANES[cual]) { o.receta = PLANES[cual](nivel); o.recluta = 99; } const b = quieto ? () => ({}) : mover(p, o, semilla), malas = []; let primero = null;
  while (p.est.t < (sinFin ? 5400 : 2400) && p.est.fase !== FASE.PERDIDO) {
    if (p.est.fase === FASE.GANADO) { if (!sinFin) break; p.seguirSinFin(); o.receta = SUBIR; }
    p.avanzar(DT, b(DT)); for (const a of p.avisos.splice(0)) { if (a.tipo === 'CONSTRUYE' && compras.length < 12) compras.push([Math.round(p.est.t / DT), a.de, a.pad, a.nivel]); if (a.tipo === 'GOLPE_CASTILLO' && primero?.ola !== p.est.oleada) primero = { ola: p.est.oleada, t: p.est.t }; }
    for (const q of [p.jugador, ...p.trabajadores, ...p.enemigos]) if (!Number.isFinite(q.x + q.z)) { malas.push('posición rota'); p.est.fase = FASE.PERDIDO; } if (p.est.oro < -1e-6 || p.est.comida < -1e-6) malas.push('recursos negativos');
  }
  const gano = p.est.fase === FASE.GANADO; return { gano, compras, atascada: p.est.t >= 2400, ola: p.est.oleada, t: p.est.t, caida: gano || !primero ? null : p.est.t - primero.t, peor: p.est.peor, estrellas: gano ? p.estrellas() : 0, vino: p.est.vino, fue: p.est.fue, robado: p.est.robado, sobra: p.est.oro, trab: p.trabajadores.length, cuadrilla: p.est.cuadrilla, malas, torres: p.pads.filter((q) => q.tipo === T.TORRE).map((q) => q.nivel), refugio: p.castillo.nivel };
}
