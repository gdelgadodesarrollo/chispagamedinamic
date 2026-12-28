// Los jefes nuevos. Todos avisan (`senal`) antes de actuar y todos tienen una respuesta que está al alcance de cualquiera.
import * as MT from '../motor/comun/mates.js';
import { EDIFICIOS, ENEMIGOS, TIPO } from './niveles.js';
export const JEFE = Object.freeze({ avisa: 2.2, junto: 2.1, roba: 9, suelta: 1.1, muerde: 11, tropieza: 2.6, debil: 0.5, atras: 4, trato: 8, tratoOro: 150, tratoRayo: 16, tratoVida: 1.22, nidos: 3, nidoCada: 6.5, nidoTope: 14, nidoCura: 0.006, imita: 8, descansa: 7 });
const PODERES = ['COLECCIONISTA', 'ESPEJO', 'DEVORAMUNDOS', 'RELOJERO', 'MERCADER_OSCURO', 'COLMENA'];
export const CONSEJO_JEFE = Object.freeze({
  JEFE: 'Llama refuerzos y apaga las torres cercanas: que no dependan todas del mismo sitio', COLECCIONISTA: 'Roba una torre: párate junto a ella y la recuperas', ESPEJO: 'Cuando brilla, copia tus poderes: guárdalos hasta que se apague', DEVORAMUNDOS: 'Marca un edificio: ponte al lado y falla el bocado', RELOJERO: 'Hace retroceder a los suyos: aprovecha para volver a pegarles',
  MERCADER: 'Ofrece un trato que también lo fortalece: puedes decir que no', COLMENA: 'Sus nidos sacan tropa y lo curan: sal a romperlos', ESTELAR: 'Junta dos poderes anunciados: mira cuáles en el pronóstico',
});
export function crearJefes(W) {
  const { est, pads, enemigos, avisar } = W, torres = () => pads.filter((p) => p.tipo === TIPO.TORRE && p.nivel && !p.robada && !p.prestada), vivo = (m) => m.estado !== 'MUERE';
  const poderDe = (m) => (m.tipo === 'ESTELAR' ? est.combina[m.turno % 2] : m.tipo === 'MERCADER' ? 'MERCADER_OSCURO' : m.tipo);
  /** Qué hace cada poder al avisar y al cumplirse. */
  const PODER = {
    COLECCIONISTA: { avisa(m) { const p = torres().sort((a, b) => (W.estrella.hay(b) ? 9 : 0) - (W.estrella.hay(a) ? 9 : 0) || b.nivel - a.nivel || a.id - b.id)[0]; m.blanco = p ? p.id : -1; return p && { x: p.ex, z: p.ez }; }, hace(m) { const p = pads[m.blanco]; if (!p || !p.nivel || p.robada) return; p.robada = JEFE.roba; p.rescate = 0; avisar('ROBA_TORRE', { x: p.ex, z: p.ez, pad: p.id }); } },
    DEVORAMUNDOS: { avisa(m) { const L = pads.filter((p) => p.nivel && [TIPO.TORRE, TIPO.MINA, TIPO.GRANJA].includes(p.tipo) && !(p.apagada > 0) && !p.prestada), p = L.sort((a, b) => MT.hypot(a.ex - m.x, a.ez - m.z) - MT.hypot(b.ex - m.x, b.ez - m.z) || a.id - b.id)[0]; m.blanco = p ? p.id : -1; return p && { x: p.ex, z: p.ez }; }, hace(m) { const p = pads[m.blanco]; if (!p) return; if (W.vivos().some((j) => Math.min(W.lejos(p, j), MT.hypot(p.ex - j.x, p.ez - j.z)) < JEFE.junto)) { m.quieto = JEFE.tropieza; m.debil = JEFE.debil; m.aguanta = est.t + JEFE.tropieza + 1.5; return avisar('FALLA', { x: m.x, z: m.z }); } p.apagada = JEFE.muerde; avisar('MUERDE', { x: p.ex, z: p.ez, pad: p.id }); } },
    RELOJERO: { avisa: (m) => ({ x: m.x, z: m.z }), hace(m) { let n = 0; for (const q of enemigos) { if (!vivo(q) || q.libre || !q.hist?.length) continue; const [s, hp] = q.hist[0]; q.s = Math.min(q.s, s); if (!ENEMIGOS[q.tipo].jefe) q.hp = Math.min(q.maxHp, Math.max(q.hp, hp)); q.hist = []; n++; } avisar('RETROCEDE', { x: m.x, z: m.z, n }); } },
    MERCADER_OSCURO: { avisa: (m) => ({ x: m.x, z: m.z }), hace(m) { if ((m.tratos = (m.tratos || 0) + 1) > 2) return; est.trato = { t: JEFE.trato, jefe: m.id }; avisar('TRATO', { x: m.x, z: m.z }); } },
    COLMENA: { avisa: (m) => ({ x: m.x, z: m.z }), hace(m) { const hay = enemigos.filter((q) => q.tipo === 'NIDO' && vivo(q)).length; if (hay || (m.puestas = (m.puestas || 0) + 1) > 2) return; for (let i = 0; i < JEFE.nidos; i++) { const s = W.terreno.libre(5.5, 11, 0.4); if (!s) continue; const q = W.sale('NIDO', m.ruta); Object.assign(q, { x: s.x, z: s.z, libre: true, fijo: true, criar: JEFE.nidoCada * (0.5 + i * 0.3), crias: 0 }); } avisar('NIDOS', { x: m.x, z: m.z }); } },
    ESPEJO: { avisa: (m) => ({ x: m.x, z: m.z }), hace(m) { m.copia = JEFE.imita; avisar('IMITA', { x: m.x, z: m.z }); } },
  };
  function mandar(m, J, dt) {
    const k = poderDe(m), P = PODER[k]; if (!P) return; if (m.copia > 0) m.copia -= dt; if (m.senal > 0) { m.senal -= dt; if (m.senal <= 0) { m.senal = 0; P.hace(m); m.turno++; m.donde = null; } return; }
    if ((m.poder -= dt) > 0) return; m.poder = J.cada; const donde = P.avisa(m); if (!donde) { m.turno++; return; } m.senal = JEFE.avisa; m.donde = donde; m.embiste = 1; avisar('SENAL_JEFE', { x: donde.x, z: donde.z, cual: k });
  }
  /** El espejo devuelve, más flojo, el poder que acabas de usar mientras brilla. */
  function alUsar(j, cual) { for (const m of enemigos) if (vivo(m) && m.copia > 0) { m.escudo = Math.min(m.maxHp * 0.25, m.escudo + m.maxHp * 0.08); m.maxEscudo = Math.max(m.maxEscudo, m.escudo); if (cual === 'PULSO') { if (W.lejos(j, m) < 6) W.empujar(j, m, 12); for (const p of torres()) if (MT.hypot(p.ex - m.x, p.ez - m.z) < 5) p.apagada = Math.max(p.apagada, 2); } else { const p = torres().sort((a, b) => MT.hypot(a.ex - m.x, a.ez - m.z) - MT.hypot(b.ex - m.x, b.ez - m.z))[0]; if (p) p.apagada = Math.max(p.apagada, 3.5); } avisar('COPIA', { x: m.x, z: m.z, cual }); } }
  function tratar(acepta) { const T = est.trato; if (!T) return false; est.trato = null; const m = enemigos.find((q) => q.id === T.jefe && vivo(q)); if (!acepta || !m) { avisar('TRATO_NO', {}); return true; } W.ganar('oro', JEFE.tratoOro, m.x, m.z, 'PREMIO'); est.rayo = Math.max(est.rayo, JEFE.tratoRayo); const k = JEFE.tratoVida; m.hp *= k; m.maxHp *= k; m.vel *= 1.12; avisar('TRATO_SI', { x: m.x, z: m.z }); return true; }
  function mover(dt) {
    if (est.trato && (est.trato.t -= dt) <= 0) tratar(false); const jefe = enemigos.find((m) => vivo(m) && ENEMIGOS[m.tipo].jefe);
    for (const p of pads) if (p.robada > 0) { // dispara a Chispa hasta que se acerca, pasa el tiempo o cae el jefe
      p.robada -= dt; const j = W.cercano({ x: p.ex, z: p.ez }), d = Math.min(MT.hypot(p.ex - j.x, p.ez - j.z), W.lejos(p, j)); p.rescate = d < JEFE.junto ? p.rescate + dt : 0; if (p.rescate >= JEFE.suelta || p.robada <= 0 || !jefe) { p.robada = 0; avisar('DEVUELTA', { x: p.ex, z: p.ez, pad: p.id }); continue; }
      p.giro = MT.atan2(j.x - p.ex, j.z - p.ez); if ((p.enfria -= dt) <= 0 && d < 8 && !j.caido) { p.enfria = 1.5; avisar('DISPARA', { de: 'TORRE', x: p.ex, z: p.ez, pad: p.id }); if (j.aturdido <= 0) { W.empujar(j, { x: p.ex, z: p.ez }, 5); W.lastimar(j, 12); } }
    }
    for (const m of enemigos) { if (m.tipo !== 'NIDO' || !vivo(m)) continue; if (!jefe) { m.hp = 0; W.herir(m, 1, { de: 'METEORO' }); continue; } jefe.hp = Math.min(jefe.maxHp, jefe.hp + jefe.maxHp * JEFE.nidoCura * dt); if ((m.criar -= dt) <= 0 && m.crias < JEFE.nidoTope && enemigos.length < 70) { m.criar = JEFE.nidoCada; m.crias++; const q = W.sale('SOLDADO', m.ruta); q.x = m.x; q.z = m.z; q.regalo = true; q.libre = true; q.aCamino = true; } }
    if (jefe && (jefe.tipo === 'RELOJERO' || (jefe.tipo === 'ESTELAR' && est.combina.includes('RELOJERO'))) && (est.muestra = (est.muestra || 0) - dt) <= 0) { est.muestra = 1; for (const q of enemigos) if (vivo(q) && !q.libre) { q.hist ||= []; q.hist.push([q.s, q.hp]); if (q.hist.length > JEFE.atras) q.hist.shift(); } }
  }
  return { mandar, alUsar, tratar, mover, propio: (t) => t !== 'JEFE' && !!ENEMIGOS[t].jefe, PODERES, radio: EDIFICIOS.TORRE.radio };
}
