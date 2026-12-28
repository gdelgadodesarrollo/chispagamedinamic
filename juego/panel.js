// Los botones que solo salen cuando sirven: la estrella, fundir, doble o nada, el trato del mercader y lo que está pasando en el mapa.
import { ENEMIGOS, MONEDA, TIPO } from './niveles.js';
import { DESTINO, EN } from './estrella.js';
import { RECETAS } from './fusiones.js';
import { JEFE } from './jefes.js';
import { VIVO } from './terreno-vivo.js';
import { SUCESOS } from './escenarios.js';
import { TACTIL, alTocar } from './tactil.js';
const $ = (id) => document.getElementById(id), tecla = (k) => (TACTIL ? '' : ` · ${k}`);
export const NOMBRE_HEROE = Object.freeze({ CHISPA: 'Chispa', IRIA: 'Iria' });
/** `pedir(tipo, datos)`: manda una orden a la partida. `suena()`: al abrir la vista previa. */
export function crearPanel({ yo, pedir, suena, objetivo = () => null }) {
  let p = null, mira = null, puestos = {}, venta = null, lleva = -1; const escribir = (id, html) => { if (puestos[id] === html) return false; puestos[id] = html; $(id).innerHTML = html; return true; }, ver = (id, si) => $(id).classList.toggle('oculto', !si);
  /** El edificio que Chispa tiene al lado, si con él se puede fundir algo. */
  const J = () => p.jugadores[yo()];
  function cerca() { const j = J(), L = p.pads.filter((q) => q.nivel >= 3 && Math.hypot(q.x - j.x, q.z - j.z) < 2.3).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)); for (const q of L) { const R = p.fusiones.deEste(q); if (R.length) return R; } return []; }
  const canon = () => p.pads.find((q) => q.fusion === 'CANON_ORO' && Math.hypot(q.x - J().x, q.z - J().z) < 2.3);
  const fundir = () => { if (mira) { pedir('FUSION', [mira.a, mira.b, mira.receta]); mira = null; } }, usar = () => { if (p?.estrella.puede(J())) pedir('ESTRELLA'); }, doblar = () => { if (p?.escenario?.apuesta && p.puedeDoblar()) pedir('DOBLE'); }, tratar = (k) => { if (p?.est.trato) pedir('TRATO', [k]); };
  alTocar($('b-estrella'), usar); alTocar($('b-doble'), doblar); alTocar($('t-si'), () => tratar(1)); alTocar($('t-no'), () => tratar(0));
  const boton = (caja, html, clase, f) => { const b = document.createElement('button'); b.className = clase; b.innerHTML = html; alTocar(b, f); caja.append(b); };
  function fusion(R) {
    if (mira && !R.some((q) => q.receta === mira.receta && q.a === mira.a && q.b === mira.b)) mira = null; const c = !mira && canon(), firma = (mira ? `v${mira.receta}` : 'l') + R.map((q) => q.receta + q.a + q.b + (p.saldo(J(), 'oro') >= q.costo)).join() + (c ? `c${c.id}${c.gasta}` : ''); ver('fusion', R.length || c); if (puestos.fusion === firma) return; puestos.fusion = firma; const caja = $('fusion'); caja.textContent = '';
    if (mira) { const r = RECETAS[mira.receta], b = p.pads[mira.b]; caja.insertAdjacentHTML('beforeend', `<p><b>${r.nombre}</b>${r.texto}.<br>Cuesta ${mira.costo} de oro. ${r.ambas ? 'Usa las dos torres.' : `Se gasta ${nombre(b)}: su sitio queda libre.`} No se puede deshacer.</p>`); boton(caja, `Fundir${tecla('G')}`, 'grande', fundir); boton(caja, `Cancelar${tecla('X')}`, 'otro', () => { mira = null; }); return; }
    R.slice(0, 3).forEach((q, i) => boton(caja, `<b>${RECETAS[q.receta].nombre}</b>Fundir por ${q.costo} de oro${i ? '' : tecla('G')}`, `rama${p.saldo(J(), 'oro') >= q.costo ? '' : ' caro'}`, () => { mira = q; suena(); }));
    if (c) boton(caja, `<b>Balas de oro: ${c.gasta ? 'sí' : 'no'}</b>${c.gasta ? 'Gasta 2 de oro por disparo y pega el triple' : 'No gasta nada y pega normal'}${tecla('G')}`, 'rama', () => pedir('GASTO', [c.id]));
  }
  // ------------------------------------------------------------------ vender y mover torres
  const AL_LADO = 1.9, ENCIMA = 1.05, DUDA = 3000, a = (q) => Math.hypot(q.x - J().x, q.z - J().z);
  /** La torre que Chispa tiene al lado y que se puede tocar ahora. */
  const torre = () => p.pads.filter((q) => a(q) < AL_LADO && p.mudable(q)).sort((x, y) => a(x) - a(y))[0];
  /** Vender pide dos toques: el segundo, antes de tres segundos. */
  const vender = () => { const q = torre(); if (!q) return; if (venta?.id === q.id && Date.now() < venta.hasta) { pedir('VENDER', [q.id]); venta = null; } else { venta = { id: q.id, hasta: Date.now() + DUDA }; suena(); } };
  const mover = () => { const q = torre(); if (q && p.huecos().length) { lleva = q.id; venta = null; suena(); } }, dejar = () => { lleva = -1; };
  function mudanza(libre) {
    if (lleva >= 0) { if (!libre || !p.mudable(p.pads[lleva])) dejar(); else { const b = p.huecos().find((q) => a(q) < ENCIMA); if (b) { pedir('MUDAR', [lleva, b.id]); dejar(); } } }
    if (venta && Date.now() > venta.hasta) venta = null; const q = libre && lleva < 0 ? torre() : null, L = lleva >= 0 ? p.pads[lleva] : null; ver('mudanza', !!(q || L)); if (!q && !L) { puestos.mudanza = ''; return; }
    const m = p.mudable(q || L), hay = q && p.huecos().length > 0, firma = L ? `l${lleva}` : `${q.id}.${m.vuelve}.${hay}.${venta?.id === q.id}.${p.saldo(J(), MONEDA.ORO) >= m.cuesta}`; if (puestos.mudanza === firma) return; puestos.mudanza = firma; const caja = $('mudanza'); caja.textContent = '';
    if (L) { caja.insertAdjacentHTML('beforeend', `<p><b>Mover la torre</b>Pisa el círculo de torre libre donde la quieras. Cuesta ${m.cuesta} de oro.</p>`); boton(caja, `Cancelar${tecla('X')}`, 'otro', dejar); return; }
    boton(caja, venta?.id === q.id ? `¿Seguro? Vender por ${m.vuelve}${tecla('B')}` : `Vender: +${m.vuelve} de oro${tecla('B')}`, venta?.id === q.id ? 'otro duda' : 'otro', vender); if (hay) boton(caja, `Mover: ${m.cuesta} de oro${tecla('T')}`, `otro${p.saldo(J(), MONEDA.ORO) >= m.cuesta ? '' : ' caro'}`, mover);
  }
  const nombre = (q) => ({ [TIPO.MINA]: 'la mina', [TIPO.BARRERA]: 'la barrera' })[q.tipo] || 'la otra torre';
  /** Qué pasa con la estrella, en una línea. */
  function ficha() { const e = p.est.estrella; if (e.en === EN.PAD) return `★ ${DESTINO[p.pads[e.pad].tipo].nombre}`; if (e.en === EN.HEROE) return e.j === yo() ? '★ contigo' : `★ con ${NOMBRE_HEROE[p.jugadores[e.j].quien]}`; if (e.en === EN.REFUGIO) return `★ escudo ${Math.ceil(e.escudo)}`; if (e.en === EN.LADRON) return '¡Se llevan la ★!'; if (e.en === EN.CAIDA) return `★ en el suelo · ${Math.max(0, Math.ceil(9 - e.t))} s`; return e.en === EN.PERDIDA ? p.est.vs && !p.est.vs.tiene ? '★ derrota a tu guardián para ganarla' : '★ vuelve en la próxima oleada' : '★ en el aire'; }
  /** Etiquetas de lo que dura un rato: la estrella y el suceso. */
  function etiquetas() {
    const e = p.est, L = []; if (!e.estrella) return ''; const O = objetivo(p); if (O) { const q = O.mira(p); L.push(`<span class="${q.falla ? 'falla' : q.bien ? 'bien' : ''}">${q.falla ? '✗' : '◎'} ${O.texto} · ${q.va}</span>`); } if (p.jugadores.length > 1) for (const j of p.jugadores) L.push(`<span class="${j.caido ? 'peligro' : ''}">${NOMBRE_HEROE[j.quien]}${j.n === yo() ? ' (tú)' : ''}: ${j.ausente ? 'no está' : j.caido ? '¡caída! Acércate' : `${Math.ceil(j.vida)} % · ${Math.floor(j.oro)} suyo`}</span>`); L.push(`<span class="${[EN.LADRON, EN.CAIDA].includes(e.estrella.en) ? 'peligro' : ''}">${ficha()}</span>`); if (e.racha > 1.001) L.push(`<span class="peligro">🔥 Refugio intacto: enemigos +${Math.round((e.racha - 1) * 100)} %</span>`); const s = e.suceso; if (s) L.push(`<span class="suceso">${SUCESOS[s.cual].nombre}${s.fase === 'AVISA' ? ` en ${Math.max(0, Math.ceil(s.t))} s` : VIVO.dura[s.cual] ? ` · ${Math.max(0, Math.ceil(s.t))} s` : ''}</span>`);
    if (e.cerradas > 0) L.push(`<span class="peligro">Minas cerradas: ${e.cerradas} ${e.cerradas === 1 ? 'oleada' : 'oleadas'}</span>`); if (e.caravana) L.push(`<span class="suceso">Caravana ${Math.ceil(100 * e.caravana.hp / e.caravana.maxHp)} %</span>`); if (e.doble) L.push(`<span class="${e.dano - e.doble.dano > e.doble.tope ? 'peligro' : 'suceso'}">Doble o nada: ${Math.round(e.dano - e.doble.dano)}/${e.doble.tope} de daño</span>`); return L.join('');
  }
  function dibujar(partida) {
    if (p !== partida) { p = partida; mira = null; puestos = {}; venta = null; lleva = -1; } const e = p.est, q = e.estrella ? p.estrella.puede(J()) : null, elige = J().eligiendo >= 0; ver('b-estrella', !!q);
    if (q) { const d = DESTINO[q.destino], t = q.accion === 'COGER' ? (q.espera > 0 ? `Lista en ${Math.ceil(q.espera)} s` : 'Coger la estrella') : q.accion === 'LANZAR' ? 'Lanzársela' : `Poner en ${d.nombre}`; escribir('b-estrella', `<b>★ ${t}${q.espera > 0 ? '' : tecla('F')}</b>${q.accion === 'PONER' || q.accion === 'COGER' ? `<small>${d.texto}</small>` : ''}`); $('b-estrella').classList.toggle('espera', q.espera > 0); }
    fusion(e.estrella && !elige && !e.trato ? cerca() : []); mudanza(!!e.estrella && !elige && !e.trato && !mira && !e.cartas); const dobla = e.estrella && p.escenario?.apuesta && p.puedeDoblar() && !elige; ver('b-doble', dobla); if (dobla) { const n = p.proxima(e.oleada + 1), tropas = Object.entries(n.tipos).map(([k, c]) => `${c} ${(c === 1 ? ENEMIGOS[k].nombre : ENEMIGOS[k].plural).toLowerCase()}`).join(', '); escribir('b-doble', `¿Doble o nada?${tecla('N')}<small>Llega ya la oleada ${e.oleada + 1}: ${tropas}</small><small>Si el refugio pierde menos de ${p.apuesta().tope}: +${p.apuesta().premio} de oro y una carta de más. Si no, sin oro</small>`); }
    ver('trato', !!e.trato); if (e.trato) escribir('t-texto', `<b>El Familiar ofrece un trato (${Math.ceil(e.trato.t)} s)</b>+${JEFE.tratoOro} de oro y ${JEFE.tratoRayo} s de rayo para ti. Él gana un ${Math.round((JEFE.tratoVida - 1) * 100)} % de vida y corre más.`); escribir('vivo', etiquetas());
  }
  return { dibujar, mira: () => mira, /** Los círculos donde cabe la torre que se está moviendo. */ destinos: () => (p && lleva >= 0 ? p.huecos() : []), soltar() { mira = null; lleva = -1; venta = null; }, tecla(code) { if (!p) return false; if (p.est.trato && (code === 'Digit1' || code === 'Digit2')) { tratar(code === 'Digit1' ? 1 : 0); return true; } if (code === 'KeyF') usar(); else if (code === 'KeyN') doblar(); else if (code === 'KeyX' && mira) mira = null; else if (code === 'KeyX' && lleva >= 0) dejar(); else if (code === 'KeyB') vender(); else if (code === 'KeyT') mover(); else if (code === 'KeyG') { if (mira) fundir(); else { const R = cerca(), c = canon(); if (R.length) { mira = R[0]; suena(); } else if (c) pedir('GASTO', [c.id]); } } else return false; return true; } };
}
