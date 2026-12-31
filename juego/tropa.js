// Cómo se comporta cada unidad de las civilizaciones: cavar, tejer, reventar, esconderse, poseer, desembarcar… Reglas puras, sin dibujo.
import * as MT from '../motor/comun/mates.js';
import { EDIFICIOS, ENEMIGOS, RAMAS, TIPO } from './niveles.js';
// Las repeticiones anteriores conservan el combate original.
const GEMELOS = Object.freeze({ plazo: 14, vidaAlVolver: 0.25, vidaDosRutas: 0.7, golpeDosRutas: 0.8, vulnerable: 1.5 });
export const TROPA = Object.freeze({ limpia: 1.9, brioLimpia: 6, desembarca: 2.6, playa: [0.32, 0.5], levanta: 10, levantaVida: 0.45, coraza: 0.35, farol: 0.55, anillo: 1.5, alivio: 1.07, eclosiona: 13, crias: 4, tope: 80, canonazo: 6, apagaCanon: 3.5, farolCura: 0.02, farolTope: 0.25, pieza: [[-1.5, 0.3], [1.5, 0.3], [0, -1.4]] });
export function crearTropa(W) {
  const { est, pads, enemigos, avisar, largo } = W, S = W.DE_ENEMIGO, vivo = (m) => m.estado !== S.MUERE, a = (p, m) => MT.hypot(p.ex - m.x, p.ez - m.z), torres = () => pads.filter((p) => p.tipo === TIPO.TORRE && p.nivel && !(p.robada > 0)), otro = (id) => enemigos.find((q) => q.id === id && vivo(q)), quitar = (m) => { m.estado = S.MUERE; m.muerto = 9; };
  let copiando = false;
  /** Lo propio de cada unidad al salir. */
  function nacer(m, n) {
    const E = ENEMIGOS[m.tipo]; if (E.esquiva) m.esquiva = E.esquiva; if (E.cierra) m.ciclo = E.cierra.abierta * (0.5 + (m.id % 5) / 10); if (E.dispara) m.tiro = E.dispara.cada * 0.6; if (E.teje) m.hila = 1; if (E.salta) m.salto = E.salta.cada * 0.7;
    if (E.engana && !copiando) { copiando = true; const q = W.sale(m.tipo, m.ruta, n); copiando = false; Object.assign(q, { falso: true, regalo: true, hp: 1, maxHp: 1, dano: 0, lat: -m.lat || 0.6 }); }
    if (E.anillos) for (let i = 0; i < E.anillos; i++) Object.assign(W.sale('ANILLO', m.ruta, n), { sigue: m.id, puesto: i + 1 }); if (m.tipo === 'FORTALEZA') ['CANONAZO', 'CANONAZO', 'GENERADOR'].forEach((t, i) => Object.assign(W.sale(t, m.ruta, n), { pegado: m.id, puesto: i, tiro: TROPA.canonazo * (0.6 + i * 0.5) }));
    if (W.xibalba && W.def.regla === 'HEROE' && (m.tipo === 'GEMELO' || m.tipo === 'GEMELA')) {
      m.hp = m.maxHp *= GEMELOS.vidaDosRutas;
      m.dano *= GEMELOS.golpeDosRutas;
    }
    if (m.tipo === 'GEMELO') { const q = W.sale('GEMELA', (m.ruta + 1) % W.def.rutas.length, n); q.par = m.id; m.par = q.id; if (W.def.rutas.length < 2) m.s = 3; }
  }
  /** El daño que de verdad le entra. */
  function recibe(m, dano, de, rama) {
    const E = ENEMIGOS[m.tipo], R = RAMAS.TORRE[rama], torre = de === 'TORRE'; if (m.hondo) { if (!R?.hondo) return 0; if (!E.jefe) { m.hondo = false; m.cavado = true; m.quieto = Math.max(m.quieto, 1.2); avisar('EMERGE', { x: m.x, z: m.z, sismo: true }); } }
    if (W.xibalba && m.levanta > 0) dano *= GEMELOS.vulnerable;
    if (m.falso) return m.hp + 1; if (m.esquiva > 0 && torre && !R?.revela) { m.esquiva--; avisar('ESQUIVA', { x: m.x, z: m.z }); return 0; } if (m.cerrada) { if (de === 'PULSO') { m.cerrada = false; m.ciclo = E.cierra.abierta; } else if (!R?.perfora && de !== 'VENENO') dano *= E.cierra.deja; }
    if (torre && !R?.perfora && !E.cubre) for (const q of enemigos) { const C = ENEMIGOS[q.tipo].cubre; if (C && vivo(q) && W.lejos(q, m) < C.radio) { dano *= C.deja; break; } }
    if (m.tipo === 'GUSANO' && enemigos.some((q) => q.sigue === m.id && vivo(q))) dano *= TROPA.coraza; if (m.tipo === 'FORTALEZA' && enemigos.some((q) => q.pegado === m.id && q.tipo === 'GENERADOR' && vivo(q))) dano *= TROPA.farol; return dano;
  }
  /** Lo que pasa cuando cae. */
  function cae(m) {
    const E = ENEMIGOS[m.tipo]; if (E.suelta && enemigos.length < TROPA.tope) for (let i = 0; i < E.suelta; i++) { const q = W.sale('CRIA', m.ruta); Object.assign(q, { regalo: true, s: Math.max(0, m.s - i * 0.3), x: m.x, z: m.z, lat: (i - 1) * 0.6 }); if (m.libre) q.libre = q.aCamino = true; }
    if (E.estalla && !m.reventada) { m.reventada = true; avisar('REVIENTA', { x: m.x, z: m.z, r: E.estalla.radio, suya: true }); const d = E.estalla.suyos * W.fuerzaDe(est.oleada); for (const q of [...enemigos]) if (q !== m && vivo(q) && !q.hondo && W.lejos(q, m) - q.radio < E.estalla.radio) W.herir(q, d, { de: 'METEORO' }); }
    if (m.sigue) { const c = otro(m.sigue); if (c) { c.vel *= TROPA.alivio; avisar('PIEZA', { x: m.x, z: m.z, que: m.tipo, quedan: enemigos.filter((q) => q.sigue === c.id && vivo(q)).length }); } } if (m.pegado) avisar('PIEZA', { x: m.x, z: m.z, que: m.tipo, quedan: enemigos.filter((q) => q.pegado === m.pegado && vivo(q)).length });
    if (m.tipo === 'GUSANO' || m.tipo === 'FORTALEZA') for (const q of [...enemigos]) if ((q.sigue === m.id || q.pegado === m.id) && vivo(q)) { q.hondo = false; W.herir(q, q.hp * 9 + 9, { de: 'METEORO' }); }
    if (m.par && !m.renacido) { const q = otro(m.par); if (q) { q.levanta = W.xibalba ? GEMELOS.plazo : TROPA.levanta; q.caido = { tipo: m.tipo, ruta: m.ruta, s: m.s, maxHp: m.maxHp }; avisar('CAE_UNO', { x: q.x, z: q.z, s: q.levanta }); } }
  }
  /** Relojes propios, corra o no corra. */
  function pasa(m, E, dt) {
    if (m.reventar) { m.reventada = true; quitar(m); est.bajas++; return; } const largoDe = largo[m.ruta];
    if (E.cierra && (m.ciclo -= dt) <= 0) { m.cerrada = !m.cerrada; m.ciclo = m.cerrada ? E.cierra.cerrada : E.cierra.abierta; } if (E.oculta) { m.vista = Math.max(0, (m.vista || 0) - dt); if (W.vivos().some((j) => W.lejos(j, m) < E.oculta.chispa)) m.vista = E.oculta.dura; }
    if (E.cava && !m.libre) { const f = m.s / largoDe, dentro = !m.cavado && f > E.cava[0] && f < E.cava[1]; if (dentro !== !!m.hondo) { m.hondo = dentro; if (!dentro) m.cavado = true; avisar(dentro ? 'CAVA' : 'EMERGE', { x: m.x, z: m.z }); } }
    if (E.cura && (m.cura = (m.cura ?? 0.5) - dt) <= 0) { m.cura = 0.5; let n = 0; for (const q of enemigos) if (q !== m && vivo(q) && !q.falso && q.hp < q.maxHp && W.lejos(q, m) < E.cura.radio) { n++; q.hp = Math.min(q.maxHp, q.hp + q.maxHp * E.cura.parte * 0.5 * (ENEMIGOS[q.tipo].jefe ? 0.15 : 1)); } if (n) avisar('CURAN', { x: m.x, z: m.z, r: E.cura.radio }); }
    if (E.teje && m.quieto <= 0 && (m.hila -= dt) <= 0) { const p = torres().filter((q) => !(q.tela > 0) && a(q, m) < E.teje.alcance).sort((x, y) => y.nivel - x.nivel || x.id - y.id)[0]; m.hila = p ? E.teje.cada : 0.5; if (p) { p.tela = E.teje.dura; m.embiste = 1; avisar('TEJE', { x: p.ex, z: p.ez, pad: p.id, a: [m.x, m.z] }); } }
    if (E.salta && !m.libre) { if (m.quieto > 0) m.salto = Math.max(m.salto, E.salta.cada * 0.6); else { m.salto -= dt; if (m.salto <= 0) { m.salto = E.salta.cada; let n = 0; for (const q of enemigos) if (vivo(q) && !q.libre && !q.pegado && !W.pesado(q.tipo) && q.ruta === m.ruta && W.lejos(q, m) < E.salta.radio) { q.s = Math.min(largo[q.ruta] - 4, q.s + E.salta.metros); q.estado = S.MARCHA; n++; } avisar('SALTAN', { x: m.x, z: m.z, r: E.salta.radio, n }); } } }
    if (m.tipo === 'HUEVO' && (m.criar -= dt) <= 0) { for (let i = 0; i < TROPA.crias && enemigos.length < TROPA.tope; i++) { const q = W.sale('CRIA', m.ruta); Object.assign(q, { x: m.x + (i % 2 - 0.5) * 0.8, z: m.z + ((i >> 1) - 0.5) * 0.8, regalo: true, libre: true, aCamino: true }); } avisar('ECLOSIONA', { x: m.x, z: m.z }); quitar(m); return; }
    if (m.tipo === 'CANONAZO' && (m.tiro -= dt) <= 0) { m.tiro = TROPA.canonazo; const p = torres().filter((q) => a(q, m) < 8 && !(q.apagada > 0)).sort((x, y) => a(x, m) - a(y, m) || x.id - y.id)[0]; if (p) { p.apagada = TROPA.apagaCanon; avisar('ESCUPE', { x: m.x, z: m.z, a: [p.ex, p.ez], torre: true }); } }
    if (m.tipo === 'GENERADOR') { const c = otro(m.pegado); if (c) { const tope = c.maxHp * TROPA.farolTope; c.maxEscudo = Math.max(c.maxEscudo, tope); c.escudo = Math.min(tope, c.escudo + c.maxHp * TROPA.farolCura * dt); } }
    if (m.levanta > 0 && (m.levanta -= dt) <= 0) { const c = m.caido; delete m.levanta; delete m.caido; copiando = true; const q = W.sale(c.tipo === 'GEMELO' ? 'GEMELA' : c.tipo, c.ruta); copiando = false; Object.assign(q, { tipo: c.tipo, s: c.s, maxHp: c.maxHp, hp: c.maxHp * (W.xibalba ? GEMELOS.vidaAlVolver : TROPA.levantaVida), par: m.id, regalo: true }); m.par = q.id; if (W.xibalba) m.renacido = q.renacido = true; avisar('LEVANTA_UNO', { ultima: !!W.xibalba, x: m.x, z: m.z }); }
    if (m.fosa && m.s >= m.fosa) { delete m.fosa; m.hondo = false; m.quieto = Math.max(m.quieto, 0.6); avisar('EMERGE', { x: m.x, z: m.z, jefe: true }); }
  }
  /** Las que no andan como las demás. Devuelve true si ya se ha movido. */
  function mueve(m, E, dt) {
    if (m.sigue) { const c = otro(m.sigue); if (!c) return false; m.hondo = !!c.hondo; m.s = Math.max(0, c.s - TROPA.anillo * m.puesto - 0.6); m.ruta = c.ruta; const p = W.enRuta(m.ruta, m.s); m.x = p.x; m.z = p.z; m.rumbo = MT.atan2(p.tx, p.tz); m.paso = c.paso - m.puesto; m.anda = c.anda; return true; }
    if (m.pegado) { const c = otro(m.pegado); if (!c) return false; const [l, f] = TROPA.pieza[m.puesto], s = MT.sin(c.rumbo), k = MT.cos(c.rumbo); m.s = c.s; m.x = c.x + k * l + s * f; m.z = c.z - s * l + k * f; m.rumbo = c.rumbo; m.anda = c.anda; return true; }
    if (E.posee && m.s > largo[m.ruta] * 0.12) { const p = torres().filter((q) => !q.prestada && !(q.poseida > 0)).sort((x, y) => a(x, m) - a(y, m) || x.id - y.id)[0]; if (!p) { if (m.libre) m.aCamino = true; return false; } m.libre = true; m.estado = S.MARCHA; if (W.andar(m, { x: p.ex, z: p.ez }, 0.5, dt)) return true; p.robada = E.posee; p.poseida = 1; p.rescate = 0; avisar('ROBA_TORRE', { x: p.ex, z: p.ez, pad: p.id }); quitar(m); return true; }
    if (E.dispara && !m.libre && m.s > largo[m.ruta] * 0.1 && m.estado !== S.ATACA) {
      m.tiro -= dt; if (m.tiro > 0.7) return false; const D = E.dispara, p = pads.filter((q) => q.nivel && !q.prestada && q.estado !== 'ROTO' && (q.tipo === TIPO.TORRE ? !(q.apagada > 0) && !(q.robada > 0) : q.tipo === TIPO.BARRERA) && a(q, m) < D.alcance).sort((x, y) => a(x, m) - a(y, m) || x.id - y.id)[0]; if (!p) { m.tiro = 0.9; return false; }
      m.anda *= 0.85; m.rumbo = MT.atan2(p.ex - m.x, p.ez - m.z); if (m.tiro <= 0) { m.tiro = D.cada; m.embiste = 1; if (p.tipo === TIPO.TORRE) p.apagada = Math.max(p.apagada, D.apaga); else W.danarBarrera(p, D.muro * Math.sqrt(W.fuerzaDe(est.oleada)), true); avisar('ESCUPE', { x: m.x, z: m.z, a: [p.ex, p.ez], torre: p.tipo === TIPO.TORRE }); } return true;
    } return false;
  }
  function prisa(m, E, hasta) { if (E.embiste) { const va = !m.chocado && hasta - m.s < E.embiste.desde && hasta - m.s > 0.05 && hasta < largo[m.ruta] - 4; if (va && !m.lanzado) avisar('EMBISTE', { x: m.x, z: m.z }); m.lanzado = va; return va ? E.embiste.brio : 1; } if (E.furia && m.hp < m.maxHp * E.furia.bajo) { if (!m.furioso) { m.furioso = true; avisar('ENFURECE', { x: m.x, z: m.z }); } return E.furia.brio; } return m.fosa ? 1.7 : 1; }
  /** Por cuánto multiplica su golpe; 0, si ya lo ha dado él. */
  function golpea(m, E, muro) {
    if (E.estalla) { if (!muro) { m.reventar = true; return 1; } m.reventada = true; avisar('REVIENTA', { x: m.x, z: m.z, r: E.estalla.radio }); W.danarBarrera(muro, E.estalla.muro * Math.sqrt(W.fuerzaDe(est.oleada)), true); for (const p of torres()) if (a(p, m) < E.estalla.radio + 0.6) p.apagada = Math.max(p.apagada, E.estalla.apaga); quitar(m); est.bajas++; return 0; }
    if (E.saquea && !muro) { const q = Math.min(Math.floor(est.oro), E.saquea); if (q > 0) { est.oro -= q; est.robado += q; m.botin += q; avisar('ROBO', { x: m.x, z: m.z, cuanto: q }); } } if (E.embiste && muro && !m.chocado) { m.chocado = true; m.quieto = E.embiste.mareo; return E.embiste.golpe; } return muro && E.corta ? E.corta : 1;
  }
  /** ¿La puede apuntar esa torre? Sin torre, Chispa. */
  const seVe = (m, p, rama) => (m.hondo ? !!RAMAS.TORRE[rama]?.hondo : !p || !ENEMIGOS[m.tipo].oculta || m.vista > 0 || m.estado === S.ATACA || !!RAMAS.TORRE[rama]?.revela);
  /** Llega en nave: primero la marca, luego la tropa. */
  function desembarcar(q) { const k = TROPA.playa, s = largo[q.ruta] * (k[0] + (k[1] - k[0]) * ((q.n * 37 + Math.round(q.t * 3) * 11) % 10) / 10), c = W.enRuta(q.ruta, s), cerca = est.naves.find((o) => o.ruta === q.ruta && o.t > TROPA.desembarca - 1.2 && o.lleva.length < 6); if (cerca) { cerca.lleva.push(q); return; } est.naves.push({ ruta: q.ruta, s, x: c.x, z: c.z, t: TROPA.desembarca, lleva: [q] }); avisar('NAVE', { x: c.x, z: c.z }); }
  function mover(dt) {
    for (const p of pads) if (p.tela > 0) { p.tela -= dt; if (W.vivos().some((j) => Math.min(W.lejos(p, j), MT.hypot(p.ex - j.x, p.ez - j.z)) < TROPA.limpia)) p.tela -= dt * TROPA.brioLimpia; if (p.tela <= 0) { p.tela = 0; avisar('LIMPIA', { x: p.ex, z: p.ez }); } }
    if ((est.otea = (est.otea || 0) - dt) <= 0) { est.otea = 0.25; for (const p of torres()) { if (!RAMAS.TORRE[p.rama]?.revela || p.apagada > 0) continue; const r = W.torreDe(p).alcance; for (const m of enemigos) if (vivo(m) && a(p, m) < r) { if (m.falso) W.herir(m, 1, { de: 'PULSO' }); else if (ENEMIGOS[m.tipo].oculta) m.vista = Math.max(m.vista || 0, 1); } } }
    if (est.naves) for (let i = est.naves.length - 1; i >= 0; i--) { const N = est.naves[i]; if ((N.t -= dt) > 0) continue; est.naves.splice(i, 1); N.lleva.forEach((q, k) => { const m = W.sacar(q); m.s = Math.max(1, N.s - k * 0.5); const c = W.enRuta(m.ruta, m.s); m.x = c.x; m.z = c.z; }); avisar('DESEMBARCO', { x: N.x, z: N.z, n: N.lleva.length }); }
  }
  return { nacer, recibe, cae, pasa, mueve, prisa, golpea, seVe, desembarcar, mover, radio: EDIFICIOS.TORRE.radio };
}
