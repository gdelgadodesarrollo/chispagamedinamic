// El árbitro del versus: mira las dos islas en el mismo paso y decide rondas, posesión y ganador. Es puro: no sabe de red ni de base de datos.
import { VERSUS } from '../../juego/versus.js';
import { PASOS_S } from '../../juego/ordenes.js';
export const FINAL = Object.freeze({ PUNTOS: 'PUNTOS', REFUGIO: 'REFUGIO', TIEMPO: 'TIEMPO', ABANDONO: 'ABANDONO', EMPATE: 'EMPATE' });
const S = (n) => n * PASOS_S;
export const nuevoArbitro = () => ({ puntos: [0, 0], dueno: -1, desde: 0, ronda: 0, abierta: false, resuelta: true, extra: false, fin: null, robos: 0, primero: -1, leidos: [0, 0] });
/** Se llama después de cada paso de las dos islas. `mandar(isla, tipo, datos)`. Devuelve lo que hay que contar a los jugadores. */
export function arbitrar(a, [p, q], mandar) {
  if (a.fin) return []; const L = [], paso = p.est.paso, I = [p, q], caen = I.map((x) => x.est.fase === 'PERDIDO');
  if (caen[0] || caen[1]) return acabar(a, caen[0] && caen[1] ? -1 : caen[0] ? 1 : 0, caen[0] && caen[1] ? FINAL.EMPATE : FINAL.REFUGIO, I, mandar);
  I.forEach((x, i) => { for (const k of x.est.vs.envios.slice(a.leidos[i])) { mandar(1 - i, 'SABOTAJE', [k]); L.push({ que: 'ENVIO', de: i, k }); } a.leidos[i] = x.est.vs.envios.length; }); // solo se leen: borrarlos cambiaría la partida por fuera de las órdenes
  if (a.abierta && !a.resuelta) { // la disputa: quien derrota antes a su guardián se queda la estrella
    const [m, n] = I.map((x) => x.est.vs.mato || Infinity); if (m < Infinity || n < Infinity) {
      const sufrio = I.map((x) => x.est.dano - x.est.vs.danoRonda), gana = m !== n ? (m < n ? 0 : 1) : sufrio[0] !== sufrio[1] ? (sufrio[0] < sufrio[1] ? 0 : 1) : -1; a.resuelta = true;
      if (gana >= 0 && gana !== a.dueno) { if (a.dueno >= 0) { mandar(a.dueno, 'POSESION', [0]); a.robos++; } mandar(gana, 'POSESION', [1]); a.dueno = gana; if (a.primero < 0) a.primero = gana; } L.push({ que: 'DISPUTA', gana, dueno: a.dueno });
      if (a.extra && gana >= 0) return [...L, ...acabar(a, gana, FINAL.TIEMPO, I, mandar)];
    }
  }
  const limpias = I.every((x) => x.est.fase === 'ESPERA'), pasada = paso - a.desde > S(VERSUS.rondaMax);
  if (a.abierta && paso > a.desde + 1 && (limpias || pasada)) { // se cierra la ronda: punto para quien tenga la estrella
    a.abierta = false; a.desde = paso; if (a.extra) return [...L, ...acabar(a, -1, FINAL.EMPATE, I, mandar)]; if (a.dueno >= 0) a.puntos[a.dueno]++; L.push({ que: 'RONDA', n: a.ronda, puntos: [...a.puntos], dueno: a.dueno }); if (a.dueno >= 0 && a.puntos[a.dueno] >= VERSUS.puntos) return [...L, ...acabar(a, a.dueno, FINAL.PUNTOS, I, mandar)];
    if (paso > S(VERSUS.limite)) { const [x, y] = a.puntos, vida = I.map((r) => r.est.peor), gana = x !== y ? (x > y ? 0 : 1) : vida[0] !== vida[1] ? (vida[0] > vida[1] ? 0 : 1) : -1; if (gana >= 0) return [...L, ...acabar(a, gana, FINAL.TIEMPO, I, mandar)]; a.extra = true; L.push({ que: 'DESEMPATE' }); }
  }
  if (!a.abierta && (a.anticipar || paso - a.desde >= S(VERSUS.espera))) { delete a.anticipar; a.abierta = true; a.resuelta = false; a.desde = paso; a.ronda++; mandar(0, 'LANZA', []); mandar(1, 'LANZA', []); L.push({ que: 'EMPIEZA_RONDA', n: a.ronda }); }
  return L;
}
export function acabar(a, gana, motivo, I, mandar) { a.fin = { gana, motivo, puntos: [...a.puntos] }; I.forEach((x, i) => { if (x.est.fase === 'ESPERA' || x.est.fase === 'OLEADA') mandar(i, 'FIN', [gana === i ? 1 : 0]); }); return [{ que: 'FIN', ...a.fin }]; }
/** Cuánto falta para la siguiente ronda, en segundos, o 0 si ya está en marcha. */
export const cuenta = (a, paso) => (a.abierta || a.fin ? 0 : Math.max(0, Math.ceil((a.desde + S(VERSUS.espera) - paso) / PASOS_S)));
