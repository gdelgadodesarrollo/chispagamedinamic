// Rescatar una derrota: la partida original se repite sola hasta un poco antes del final y ahí entra un segundo héroe. Desde entonces es otra historia; la primera no cambia.
import { crearPartida, FASE } from './nucleo.js';
import { filaValida, PASOS_S } from './ordenes.js';
import { grabar, REGLAMENTO, reproducir, revisar } from './repeticion.js';
import { DOCUMENTOS, valida } from './esquemas.js';
export const RESCATE = Object.freeze({ antes: 35, minimo: 12, bytes: 2.5e6 });
/** Repite la derrota entera y dice dónde se puede entrar: medio minuto antes de que caiga, sin salir de la última oleada, y con el refugio aún en pie. */
export function prepararRescate(r) {
  const mal = revisar(r); if (mal) return { mal }; const q = reproducir(r), vida = []; let oleada = 0, empieza = 0; while (q.dar()) { q.p.avisos.length = 0; const e = q.p.est; if (e.oleada !== oleada) { oleada = e.oleada; empieza = e.paso; } if (e.paso % PASOS_S === 0) vida.push([e.paso, q.p.castillo.hp / q.p.castillo.maxHp]); }
  if (q.p.huella() !== r.huella) return { mal: 'No se repite igual que cuando se jugó' }; if (q.p.est.fase !== FASE.PERDIDO) return { mal: 'Esa partida no acabó en derrota' }; const mitad = vida.filter((v) => v[1] > 0.5).pop()?.[0] ?? r.pasos, desde = Math.max(empieza + 1, Math.min(mitad, r.pasos - RESCATE.antes * PASOS_S)); return { desde: Math.max(1, Math.min(desde, r.pasos - RESCATE.minimo * PASOS_S)), oleada, pasos: r.pasos };
}
/** La partida en el punto de entrada, ya con los dos héroes. */
export function abrirRama(r, desde) { const c = reproducir(r, { hasta: desde }).correr().capturar(), [a] = c.jugadores, { x, z } = c.castillo; c.crea = { ...c.crea, heroes: ['CHISPA', 'IRIA'] }; c.jugadores = [a, { n: 1, quien: 'IRIA', x: x + 1.4, z: z + 3.4 }]; c.mandos = [c.mandos[0], { x: 0, z: 0 }]; return crearPartida(r.indice, { guardado: c, registro: r.filas.slice(0, c.est.ordenes) }); }
/** Lo que hizo la Chispa original desde ahí: hay que llamarla antes de cada paso. Las órdenes que ya no tienen sentido no hacen nada. */
export function fantasma(r, desde) { let i = r.filas.findIndex((f) => f[0] >= desde); if (i < 0) i = r.filas.length; return (p) => { while (i < r.filas.length && r.filas[i][0] <= p.est.paso) { const [, , , tipo, ...datos] = r.filas[i++]; if (!['PRISA', 'DIFICULTAD', 'SIN_FIN'].includes(tipo)) p.ordenar(tipo, datos, 0); } if (i >= r.filas.length && p.est.paso === r.pasos) p.ordenar('MUEVE', [0, 0], 0); }; }
/** El final alternativo, guardado aparte de la derrota. */
export const cerrarRescate = (r, desde, p) => ({ v: 1, reglas: REGLAMENTO, original: r, desde, filas: p.registro.slice(r.filas.filter((f) => f[0] < desde).length).map((f) => [...f]), pasos: p.est.paso, huella: p.huella(), gana: p.est.fase === FASE.GANADO, fase: p.est.fase });
/** Repite un rescate acabado: { p, dar, acabo }. */
export function verRescate(s) { const p = abrirRama(s.original, s.desde); let i = 0; const poner = () => { while (i < s.filas.length && s.filas[i][0] <= p.est.paso) { const [, , n, tipo, ...datos] = s.filas[i++]; p.ordenar(tipo, datos, n); } }, yo = { p, acabo: () => p.est.paso >= s.pasos, dar() { if (yo.acabo()) return false; poner(); p.dar(); if (yo.acabo()) { poner(); p.atender(); } return true; }, correr() { while (yo.dar()) p.avisos.length = 0; return p; } }; return yo; }
/** Comprueba que un rescate es de verdad: devuelve '' o el motivo. */
export function revisarRescate(s) { const mal = valida(DOCUMENTOS.RESCATE, s) || revisar(s.original); if (mal) return 'El rescate está dañado: ' + mal; if (s.reglas !== REGLAMENTO) return `Es de otra versión del juego (${s.reglas})`; if (s.desde > s.original.pasos) return 'Empieza después del final'; let k = s.desde - 1; for (const f of s.filas) { if (!filaValida(f) || f[0] < k) return 'Tiene órdenes que no son válidas'; k = f[0]; } return verRescate(s).correr().huella() === s.huella ? '' : 'El resultado no coincide con las órdenes'; }
/** Un archivo para compartir: la partida y nada de quién la jugó. */
export const exportarReto = (r) => JSON.stringify({ tipo: 'refugio-reto', v: 1, partida: r });
export function importarReto(texto) { if (texto.length > RESCATE.bytes) return { mal: 'El archivo es demasiado grande' }; let d; try { d = JSON.parse(texto); } catch { return { mal: 'No es un desafío del juego' }; } if (d?.tipo !== 'refugio-reto' || d.v !== 1) return { mal: 'No es un desafío del juego' }; const mal = revisar(d.partida); if (mal) return { mal }; let q; try { q = prepararRescate(d.partida); } catch { return { mal: 'No se puede reproducir' }; } return q.mal ? q : { partida: d.partida, ...q }; }
export { grabar };
