// La estrella: hay una sola y siempre está en un sitio. Donde se pone, da poder; y los enemigos marcados van a por ella.
import * as MT from '../motor/comun/mates.js';
import { EDIFICIOS, TIPO } from './niveles.js';
export const EN = Object.freeze({ REFUGIO: 'REFUGIO', PAD: 'PAD', HEROE: 'HEROE', VUELO: 'VUELO', CAIDA: 'CAIDA', LADRON: 'LADRON', PERDIDA: 'PERDIDA' });
export const ESTRELLA = Object.freeze({ traslado: 6, cerca: 2.7, vuelve: 9, forcejeo: 2.6, huida: 0.62, escudo: 130, recarga: 65, mina: 2, torre: 1.8, alcance: 1.12, chispa: 1.55, corre: 1.08, estalla: 4.2, estallaBase: 70, estallaVeces: 1.3, tope: 1400, miliciano: 0.45, milicia: 4.8, cadencia: 0.8, sale: 0.16, lanza: 11, danoPase: 1.6, pasaAturde: 1.1, pasaRepara: 0.25, pasaRecarga: 3 });
/** Qué pasa en cada sitio, para enseñarlo antes de ponerla. */
export const DESTINO = Object.freeze({
  MINA: { nombre: 'la mina', texto: 'Da el doble de oro, y las urracas irán a por ella' }, TORRE: { nombre: 'la torre', texto: 'Legendaria: pega un 80 % más y llega más lejos' }, BARRERA: { nombre: 'la barrera', texto: 'Guarda los golpes y los devuelve estallando al romperse' },
  CASTILLO: { nombre: 'el refugio', texto: 'Un escudo que aguanta golpes; se rellena un poco en cada oleada' }, GRANJA: { nombre: 'la granja', texto: 'Los trabajadores dejan todo y pelean' }, HEROE: { nombre: 'Chispa', texto: 'Pega un 55 % más y corre más, pero la persiguen' },
});
const ACEPTA = [TIPO.MINA, TIPO.TORRE, TIPO.BARRERA, TIPO.GRANJA];
export const nuevaEstrella = () => ({ en: EN.REFUGIO, pad: -1, j: -1, ladron: 0, x: 0, z: 0, espera: 0, t: 0, escudo: ESTRELLA.escudo, carga: 0, robos: 0, recuperadas: 0, pases: 0, dano: 0 });
export function crearEstrella(W) {
  const { est, castillo, pads, enemigos, jugadores, avisar, lejos } = W, E = () => est.estrella;
  /** Dónde está ahora mismo. */
  function sitio() { const e = E(); if (e.en === EN.REFUGIO) return castillo; if (e.en === EN.PAD) return { x: pads[e.pad].ex, z: pads[e.pad].ez }; if (e.en === EN.HEROE) return jugadores[e.j]; if (e.en === EN.LADRON) return enemigos.find((m) => m.id === e.ladron) || e; return e; }
  const poner = (en, mas = {}) => Object.assign(E(), { en, pad: -1, j: -1, ladron: 0, t: 0 }, mas);
  const vale = (p) => ACEPTA.includes(p.tipo) && p.nivel > 0 && p.estado !== 'ROTO' && !p.prestada && !(p.pagado > 0);
  /** Qué haría la tecla de la estrella para este héroe: { accion, pad, destino } o null. */
  function puede(j) {
    const e = E(); if (!e || j.caido || j.ausente || !W.jugando()) return null; if (e.en === EN.HEROE && e.j === j.n) { const p = pads.filter((q) => vale(q) && Math.min(lejos(q, j), MT.hypot(q.ex - j.x, q.ez - j.z)) < ESTRELLA.cerca).sort((a, b) => lejos(a, j) - lejos(b, j))[0]; if (p) return { accion: 'PONER', pad: p.id, destino: p.tipo }; if (lejos(castillo, j) < ESTRELLA.cerca + 1.2) return { accion: 'PONER', pad: -1, destino: 'CASTILLO' }; const o = jugadores[1 - j.n]; if (o && !o.caido && !o.ausente && lejos(o, j) < ESTRELLA.lanza) return { accion: 'LANZAR', pad: -1, destino: 'HEROE' }; return null; }
    if ((e.en === EN.REFUGIO && lejos(castillo, j) < ESTRELLA.cerca + 1.2) || (e.en === EN.PAD && Math.min(lejos(pads[e.pad], j), MT.hypot(pads[e.pad].ex - j.x, pads[e.pad].ez - j.z)) < ESTRELLA.cerca)) return { accion: 'COGER', pad: e.pad, destino: 'HEROE', espera: e.espera }; return null;
  }
  function usar(j) {
    const q = puede(j), e = E(); if (!q || q.espera > 0) return false; if (q.accion === 'COGER') { if (e.carga) avisar('DISIPA', { x: j.x, z: j.z }); e.carga = 0; poner(EN.HEROE, { j: j.n }); avisar('ESTRELLA', { que: 'COGE', x: j.x, z: j.z, j: j.n }); return true; }
    if (q.accion === 'LANZAR') { const o = jugadores[1 - j.n]; poner(EN.VUELO, { j: o.n, x: j.x, z: j.z }); e.pases++; e.dados = []; e.de = j.n; avisar('ESTRELLA', { que: 'LANZA', x: j.x, z: j.z, j: j.n }); return true; }
    e.espera = ESTRELLA.traslado; if (q.pad < 0) poner(EN.REFUGIO); else poner(EN.PAD, { pad: q.pad }); const s = sitio(); avisar('ESTRELLA', { que: 'PONE', destino: q.destino, x: s.x, z: s.z, j: j.n }); return true;
  }
  const cae = (x, z) => { poner(EN.CAIDA, { x, z }); avisar('ESTRELLA', { que: 'CAE', x, z }); };
  /** La barrera que la tenía se rompe: devuelve lo guardado. */
  function seRompe(p) { const e = E(); if (!e || e.en !== EN.PAD || e.pad !== p.id) return; if (p.tipo === TIPO.BARRERA) { const dano = Math.min(ESTRELLA.tope, ESTRELLA.estallaBase + e.carga * ESTRELLA.estallaVeces); avisar('NOVA', { x: p.x, z: p.z, r: ESTRELLA.estalla }); for (const m of enemigos) if (m.estado !== 'MUERE' && lejos(m, p) - m.radio < ESTRELLA.estalla) W.herir(m, dano, { de: 'ESTRELLA' }); } e.carga = 0; cae(p.ex, p.ez); }
  const hay = (p) => { const e = E(); return !!e && e.en === EN.PAD && e.pad === p.id; }, lleva = (j) => { const e = E(); return !!e && e.en === EN.HEROE && e.j === j.n; };
  /** Los marcados dejan el camino y van a por ella. Devuelve true si este ya se movió. */
  function perseguir(m, dt) {
    const e = E(); if (!e) return false; const S = W.DE_ENEMIGO, largo = W.largo[m.ruta]; if (e.en === EN.LADRON && e.ladron === m.id) {
      const fin = W.enRuta(m.ruta, 0); if (W.andar(m, fin, 0.5, dt, ESTRELLA.huida)) return true; poner(EN.PERDIDA); m.estado = S.MUERE; m.muerto = 9; avisar('ESTRELLA', { que: 'ESCAPA', x: m.x, z: m.z }); return true;
    }
    const s = sitio(), fuera = e.en !== EN.REFUGIO && e.en !== EN.PERDIDA && e.en !== EN.LADRON && !W.castilloCerca(s); if (!fuera) { if (m.libre) volver(m); return false; } if (!m.libre && m.s < largo * ESTRELLA.sale) return false; m.libre = true; m.estado = S.MARCHA; m.debil = 0;
    if (W.andar(m, s, e.en === EN.PAD ? 1.25 + (EDIFICIOS[pads[e.pad].tipo].radio || 0) * 0.5 : 0.85, dt)) { m.agarra = Math.max(0, (m.agarra || 0) - dt); return true; }
    m.anda *= 0.9; m.agarra = (m.agarra || 0) + dt * (e.en === EN.HEROE ? 2 : 1); m.embiste = Math.max(m.embiste, 0.3 + 0.3 * MT.sin(m.agarra * 14)); if (m.agarra < ESTRELLA.forcejeo) return true; m.agarra = 0; m.golpe = 1; e.robos++; e.carga = 0; if (e.en === EN.HEROE) W.empujar(jugadores[e.j], m, 9); poner(EN.LADRON, { ladron: m.id }); avisar('ESTRELLA', { que: 'ROBA', x: m.x, z: m.z }); return true;
  }
  /** Vuelve al camino por el punto más cercano. */
  function volver(m) { let mejor = 0, d = 1e9; for (const q of W.rutas[m.ruta]) { const k = MT.hypot(q.x - m.x, q.z - m.z); if (k < d) { d = k; mejor = q.s; } } if (d > 0.7) { W.andar(m, W.enRuta(m.ruta, mejor), 0.3, 1 / 40, 1); m.s = mejor; return; } m.s = mejor; m.lat = 0; m.libre = false; m.agarra = 0; }
  function mover(dt) {
    const e = E(); if (!e) return; e.espera = Math.max(0, e.espera - dt); e.t += dt;
    if (e.en === EN.LADRON) { const m = enemigos.find((q) => q.id === e.ladron); if (m && m.estado !== 'MUERE') { e.x = m.x; e.z = m.z; } else { e.recuperadas++; cae(e.x, e.z); } }
    if (e.en === EN.HEROE) { const j = jugadores[e.j]; e.x = j.x; e.z = j.z; if (j.caido || j.ausente) cae(j.x, j.z); }
    if (e.en === EN.PAD && (!pads[e.pad].nivel || pads[e.pad].estado === 'ROTO')) cae(pads[e.pad].ex, pads[e.pad].ez);
    if (e.en === EN.CAIDA) { if (e.t > 0.6) for (const j of W.vivos()) if (lejos(j, e) < 1.3) { poner(EN.HEROE, { j: j.n }); avisar('ESTRELLA', { que: 'COGE', x: j.x, z: j.z, j: j.n }); break; } if (e.en === EN.CAIDA && e.t > ESTRELLA.vuelve) { poner(EN.REFUGIO); avisar('ESTRELLA', { que: 'VUELVE', x: castillo.x, z: castillo.z }); } }
    if (e.en === EN.VUELO) { const o = jugadores[e.j]; if (!o || o.caido || o.ausente) return cae(e.x, e.z); const repara = jugadores[e.de]?.quien === 'IRIA'; if (repara) for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== 'ROTO' && !e.dados.includes(-1 - p.id) && lejos(p, e) < 1.8) { e.dados.push(-1 - p.id); p.hp = Math.min(p.maxHp, p.hp + p.maxHp * ESTRELLA.pasaRepara); } const d = lejos(o, e), v = 15 * dt; for (const m of enemigos) if (m.estado !== 'MUERE' && !e.dados.includes(m.id) && lejos(m, e) - m.radio < 0.9) { e.dados.push(m.id); W.herir(m, W.danoDeChispa() * 4 * ESTRELLA.danoPase, { de: 'ESTRELLA' }); m.quieto = Math.max(m.quieto, repara ? 0.4 : ESTRELLA.pasaAturde); } if (d < v + 0.4) { poner(EN.HEROE, { j: o.n }); o.pulso = Math.max(0, o.pulso - ESTRELLA.pasaRecarga); avisar('ESTRELLA', { que: 'RECIBE', x: o.x, z: o.z, j: o.n }); } else { e.x += (o.x - e.x) / d * v; e.z += (o.z - e.z) / d * v; } }
    if (e.en === EN.PAD && pads[e.pad].tipo === TIPO.GRANJA && est.fase === 'OLEADA') for (const w of W.trabajadores) { if ((w.dispara = (w.dispara || 0) - dt) > 0) continue; let m = null, d = ESTRELLA.milicia; for (const q of enemigos) if (q.estado !== 'MUERE' && lejos(q, w) < d) { d = lejos(q, w); m = q; } if (!m) continue; w.dispara = ESTRELLA.cadencia; w.rumbo = MT.atan2(m.x - w.x, m.z - w.z); W.tirar({ de: 'MILICIA', x: w.x, y: 0.7, z: w.z, meta: m.id, dano: W.danoDeChispa() * ESTRELLA.miliciano, vel: 14 }); }
  }
  /** Al empezar cada oleada: si se la llevaron, vuelve; y el escudo del refugio recupera una parte. */
  function alEmpezar() { const e = E(); if (!e) return; if (e.en === EN.PERDIDA) { poner(EN.REFUGIO); avisar('ESTRELLA', { que: 'VUELVE', x: castillo.x, z: castillo.z }); } e.escudo = Math.min(escudoMax(), e.escudo + ESTRELLA.recarga * (1 + est.oleada * 0.25)); }
  const escudoMax = () => ESTRELLA.escudo * (1 + castillo.nivel * 0.4);
  /** Lo que para el escudo de un golpe al refugio. Devuelve lo que sigue pasando. */
  function parar(dano) { const e = E(); if (!e || e.en !== EN.REFUGIO || e.escudo <= 0) return dano; const p = Math.min(e.escudo, dano); e.escudo -= p; avisar('ESCUDO_REFUGIO', { x: castillo.x, z: castillo.z, queda: e.escudo }); return dano - p; }
  /** Cuántos marcados salen: ninguno en la primera, y nunca una mayoría. */
  const marcados = (n) => (!E() || n < 2 ? 0 : 1 + (n > 3 ? 1 : 0));
  return { sitio, puede, usar, seRompe, hay, lleva, perseguir, mover, alEmpezar, parar, escudoMax, marcados, vale, cargar: (p, n) => { if (hay(p)) E().carga += n; }, soltarDe(p) { if (hay(p)) { E().carga = 0; poner(EN.REFUGIO); avisar('ESTRELLA', { que: 'VUELVE', x: castillo.x, z: castillo.z }); } }, alLibrar: volver };
}
