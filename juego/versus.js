// La guerra de las dos islas: lo que pasa dentro de una isla. Quién gana cada ronda lo decide el coordinador (servicio/servicios/versus.js), que da las órdenes de SISTEMA.
import * as MT from '../motor/comun/mates.js';
import { TIPO } from './niveles.js';
export const VERSUS = Object.freeze({ puntos: 3, espera: 22, rondaMax: 95, limite: 14 * 60, descanso: 15, aviso: 5, protege: 2.6, cierra: 1.6, apaga: 7, poder: 1.2, extra: 0.25, guardian: { sale: 5, hp: 240, crece: 170, dano: 16, manda: 1.5 } });
/** Lo que se le puede mandar al rival. `defensa`: cómo se para, y se enseña al que lo recibe. */
export const SABOTAJES = Object.freeze([
  { id: 'TROPAS', nombre: 'Tropas', icono: '⚔️', costo: 70, recarga: 25, texto: 'Un pelotón extra por su camino', defensa: 'Refuerza ese camino: llegan más soldados' },
  { id: 'URRACAS', nombre: 'Urracas', icono: '🐦', costo: 60, recarga: 35, texto: 'Tres urracas van a por sus minas', defensa: 'Ponte junto a tus minas' },
  { id: 'TORMENTA', nombre: 'Tormenta', icono: '⚡', costo: 80, recarga: 45, texto: 'Un rayo apaga su mejor torre', defensa: 'Ponte junto a la torre marcada y el rayo no la apaga' },
  { id: 'PORTAL', nombre: 'Portal', icono: '🌀', costo: 100, recarga: 55, texto: 'Se abre un portal a medio camino', defensa: 'Quédate encima del portal y se cierra antes de abrirse' },
]);
export const nuevoVersus = () => ({ tiene: false, recargas: SABOTAJES.map(() => 0), descanso: 0, envios: [], llegan: [], guardian: null, mato: 0, ronda: 0, danoRonda: 0, parados: 0 });
export function crearVersus(W) {
  const { est, pads, enemigos, avisar, lejos } = W, V = () => est.vs;
  /** El jugador manda un sabotaje: se paga aquí y el coordinador lo entrega en la otra isla. */
  function enviar(j, k) { const v = V(), S = SABOTAJES[k]; if (!v || !S || !W.jugando() || v.descanso > 0 || v.recargas[k] > 0 || W.saldo(j, 'oro') < S.costo || est.oleada < 1) return false; W.gastar(j, 'oro', S.costo); v.recargas[k] = S.recarga; v.descanso = VERSUS.descanso; v.envios.push(k); avisar('ENVIA', { k, x: j.x, z: j.z }); return true; }
  /** Llega un sabotaje: se anuncia, y unos segundos después cae si nadie lo para. */
  function recibir(k) {
    const v = V(), S = SABOTAJES[k]; if (!v || !S) return; let x = 0, z = 0, pad = -1; const r = Math.floor(W.azar.suceso() * W.def.rutas.length);
    if (S.id === 'TORMENTA') { const p = pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel).sort((a, b) => b.nivel - a.nivel || a.id - b.id)[0]; if (p) { pad = p.id; x = p.x; z = p.z; } } else if (S.id === 'URRACAS') { const p = pads.filter((q) => q.tipo === TIPO.MINA && q.nivel)[0]; if (p) { x = p.x; z = p.z; } } else { const q = W.enRuta(r, S.id === 'PORTAL' ? W.largo[r] * 0.5 : 1); x = q.x; z = q.z; }
    v.llegan.push({ k, id: S.id, t: VERSUS.aviso, x, z, pad, ruta: r, cierra: 0 }); avisar('SABOTAJE', { k, x, z });
  }
  function cae(q) {
    const n = Math.max(1, est.oleada); if (q.id === 'TROPAS') for (let i = 0; i < 5 + n; i++) { const m = W.sale(i % 4 === 3 ? 'BRUTO' : 'SOLDADO', q.ruta, n); m.s = Math.max(0, m.s - i * 0.5); m.enviado = true; } else if (q.id === 'URRACAS') for (let i = 0; i < 3; i++) W.sale('LADRON', i % W.def.rutas.length, n).enviado = true;
    else if (q.id === 'TORMENTA') { const p = pads[q.pad]; if (p?.nivel) p.apagada = Math.max(p.apagada, VERSUS.apaga); avisar('TRUENO', { x: q.x, z: q.z }); } else for (let i = 0; i < 4 + (n >> 1); i++) { const m = W.sale('SOLDADO', q.ruta, n); m.s = W.largo[q.ruta] * 0.5 - i * 0.6; const c = W.enRuta(q.ruta, m.s); m.x = c.x; m.z = c.z; m.enviado = true; }
  }
  function mover(dt) {
    const v = V(); if (!v) return; v.descanso = Math.max(0, v.descanso - dt); for (let i = 0; i < v.recargas.length; i++) v.recargas[i] = Math.max(0, v.recargas[i] - dt); if (!W.jugando()) return;
    for (let i = v.llegan.length - 1; i >= 0; i--) {
      const q = v.llegan[i], cerca = W.vivos().some((j) => lejos(j, q) < VERSUS.protege); q.t -= dt; q.cierra = cerca ? q.cierra + dt : 0; const para = (q.id === 'PORTAL' && q.cierra > VERSUS.cierra) || (q.id === 'TORMENTA' && q.t <= 0 && cerca);
      if (para) { v.parados++; v.llegan.splice(i, 1); avisar('PARADO', { k: q.k, x: q.x, z: q.z }); } else if (q.t <= 0) { v.llegan.splice(i, 1); cae(q); }
    }
    if (v.guardian && v.guardian.sale > 0 && (v.guardian.sale -= dt) <= 0) { const G = VERSUS.guardian, m = W.sale('GIGANTE', 0, est.oleada); m.hp = m.maxHp = (G.hp + G.crece * est.oleada) * (v.tiene ? G.manda : 1); m.dano = G.dano + 4 * est.oleada; m.guardian = true; v.guardian.id = m.id; avisar('GUARDIAN', { x: m.x, z: m.z }); }
    if (v.guardian?.id && !v.mato) { const m = enemigos.find((q) => q.id === v.guardian.id); if (!m || m.estado === 'MUERE') { v.mato = est.paso; avisar('CAE_GUARDIAN', { x: m?.x ?? 0, z: m?.z ?? 0 }); } }
  }
  /** Empieza la ronda: la oleada de siempre y, unos segundos después, el guardián. */
  function alEmpezar() { const v = V(); if (v) Object.assign(v, { ronda: v.ronda + 1, mato: 0, danoRonda: est.dano, guardian: { sale: VERSUS.guardian.sale, id: 0 } }); }
  /** La estrella cambia de manos: da poder y trae más enemigos. */
  function poseer(si) { const v = V(), e = est.estrella; if (!v || v.tiene === si) return; v.tiene = si; Object.assign(e, { en: si ? 'REFUGIO' : 'PERDIDA', pad: -1, j: -1, ladron: 0, carga: 0, t: 0 }); avisar('POSESION', { si, x: W.castillo.x, z: W.castillo.z }); }
  return { enviar, recibir, mover, alEmpezar, poseer };
}
/** Lo que puede saber de ti el rival: nada de dónde están tus torres. */
export const resumir = (p) => ({ vida: +(p.castillo.hp / p.castillo.maxHp).toFixed(3), nivel: p.castillo.nivel, oleada: p.est.oleada, fase: p.est.fase, quedan: p.quedan(), torres: p.pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel).length, minas: p.pads.filter((q) => q.tipo === TIPO.MINA && q.nivel).length, oro: Math.round(p.est.oro / 50) * 50, mato: p.est.vs.mato });
export const huellaDe = (p) => MT.huella(p.capturar());
