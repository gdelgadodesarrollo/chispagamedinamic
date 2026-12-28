// Los botones que solo salen cuando sirven: la estrella, fundir, doble o nada, el trato del mercader y lo que está pasando en el mapa.
import { ENEMIGOS, TIPO } from './niveles.js';
import { DESTINO, EN } from './estrella.js';
import { RECETAS } from './fusiones.js';
import { JEFE } from './jefes.js';
import { VIVO } from './terreno-vivo.js';
import { SUCESOS } from './escenarios.js';
import { TACTIL, alTocar } from './tactil.js';
const $ = (id) => document.getElementById(id), tecla = (k) => (TACTIL ? '' : ` · ${k}`);
export const NOMBRE_HEROE = Object.freeze({ CHISPA: 'Chispa', IRIA: 'Iria' });
/** `pedir(tipo, datos)`: manda una orden a la partida. `suena()`: al abrir la vista previa. */
export function crearPanel({ yo, pedir, suena }) {
  let p = null, mira = null, puestos = {}; const escribir = (id, html) => { if (puestos[id] === html) return false; puestos[id] = html; $(id).innerHTML = html; return true; }, ver = (id, si) => $(id).classList.toggle('oculto', !si);
  /** El edificio que Chispa tiene al lado, si con él se puede fundir algo. */
  const J = () => p.jugadores[yo()];
  function cerca() { const j = J(), L = p.pads.filter((q) => q.nivel >= 3 && Math.hypot(q.x - j.x, q.z - j.z) < 2.3).sort((a, b) => Math.hypot(a.x - j.x, a.z - j.z) - Math.hypot(b.x - j.x, b.z - j.z)); for (const q of L) { const R = p.fusiones.deEste(q); if (R.length) return R; } return []; }
  const canon = () => p.pads.find((q) => q.fusion === 'CANON_ORO' && Math.hypot(q.x - J().x, q.z - J().z) < 2.3);
  const fundir = () => { if (mira) { pedir('FUSION', [mira.a, mira.b, mira.receta]); mira = null; } }, usar = () => { if (p?.estrella.puede(J())) pedir('ESTRELLA'); }, doblar = () => { if (p?.puedeDoblar()) pedir('DOBLE'); }, tratar = (k) => { if (p?.est.trato) pedir('TRATO', [k]); };
  alTocar($('b-estrella'), usar); alTocar($('b-doble'), doblar); alTocar($('t-si'), () => tratar(1)); alTocar($('t-no'), () => tratar(0));
  const boton = (caja, html, clase, f) => { const b = document.createElement('button'); b.className = clase; b.innerHTML = html; alTocar(b, f); caja.append(b); };
  function fusion(R) {
    if (mira && !R.some((q) => q.receta === mira.receta && q.a === mira.a && q.b === mira.b)) mira = null; const c = !mira && canon(), firma = (mira ? `v${mira.receta}` : 'l') + R.map((q) => q.receta + q.a + q.b + (p.saldo(J(), 'oro') >= q.costo)).join() + (c ? `c${c.id}${c.gasta}` : ''); ver('fusion', R.length || c); if (puestos.fusion === firma) return; puestos.fusion = firma; const caja = $('fusion'); caja.textContent = '';
    if (mira) { const r = RECETAS[mira.receta], b = p.pads[mira.b]; caja.insertAdjacentHTML('beforeend', `<p><b>${r.nombre}</b>${r.texto}.<br>Cuesta ${mira.costo} de oro. ${r.ambas ? 'Usa las dos torres.' : `Se gasta ${nombre(b)}: su sitio queda libre.`} No se puede deshacer.</p>`); boton(caja, `Fundir${tecla('G')}`, 'grande', fundir); boton(caja, `Cancelar${tecla('X')}`, 'otro', () => { mira = null; }); return; }
    R.slice(0, 3).forEach((q, i) => boton(caja, `<b>${RECETAS[q.receta].nombre}</b>Fundir por ${q.costo} de oro${i ? '' : tecla('G')}`, `rama${p.saldo(J(), 'oro') >= q.costo ? '' : ' caro'}`, () => { mira = q; suena(); }));
    if (c) boton(caja, `<b>Balas de oro: ${c.gasta ? 'sí' : 'no'}</b>${c.gasta ? 'Gasta 2 de oro por disparo y pega el triple' : 'No gasta nada y pega normal'}${tecla('G')}`, 'rama', () => pedir('GASTO', [c.id]));
  }
  const nombre = (q) => ({ [TIPO.MINA]: 'la mina', [TIPO.BARRERA]: 'la barrera' })[q.tipo] || 'la otra torre';
  /** Qué pasa con la estrella, en una línea. */
  function ficha() { const e = p.est.estrella; if (e.en === EN.PAD) return `★ ${DESTINO[p.pads[e.pad].tipo].nombre}`; if (e.en === EN.HEROE) return e.j === yo() ? '★ contigo' : `★ con ${NOMBRE_HEROE[p.jugadores[e.j].quien]}`; if (e.en === EN.REFUGIO) return `★ escudo ${Math.ceil(e.escudo)}`; if (e.en === EN.LADRON) return '¡Se llevan la ★!'; if (e.en === EN.CAIDA) return `★ en el suelo · ${Math.max(0, Math.ceil(9 - e.t))} s`; return e.en === EN.PERDIDA ? p.est.vs && !p.est.vs.tiene ? '★ derrota a tu guardián para ganarla' : '★ vuelve en la próxima oleada' : '★ en el aire'; }
  /** Etiquetas de lo que dura un rato: la estrella y el suceso. */
  function etiquetas() {
    const e = p.est, L = []; if (!e.estrella) return ''; if (p.jugadores.length > 1) for (const j of p.jugadores) L.push(`<span class="${j.caido ? 'peligro' : ''}">${NOMBRE_HEROE[j.quien]}${j.n === yo() ? ' (tú)' : ''}: ${j.ausente ? 'no está' : j.caido ? '¡caída! Acércate' : `${Math.ceil(j.vida)} % · ${Math.floor(j.oro)} suyo`}</span>`); L.push(`<span class="${[EN.LADRON, EN.CAIDA].includes(e.estrella.en) ? 'peligro' : ''}">${ficha()}</span>`); const s = e.suceso; if (s) L.push(`<span class="suceso">${SUCESOS[s.cual].nombre}${s.fase === 'AVISA' ? ` en ${Math.max(0, Math.ceil(s.t))} s` : VIVO.dura[s.cual] ? ` · ${Math.max(0, Math.ceil(s.t))} s` : ''}</span>`);
    if (e.cerradas > 0) L.push(`<span class="peligro">Minas cerradas: ${e.cerradas} ${e.cerradas === 1 ? 'oleada' : 'oleadas'}</span>`); if (e.caravana) L.push(`<span class="suceso">Caravana ${Math.ceil(100 * e.caravana.hp / e.caravana.maxHp)} %</span>`); if (e.doble) L.push(`<span class="${e.dano - e.doble.dano > e.doble.tope ? 'peligro' : 'suceso'}">Doble o nada: ${Math.round(e.dano - e.doble.dano)}/${e.doble.tope} de daño</span>`); return L.join('');
  }
  function dibujar(partida) {
    if (p !== partida) { p = partida; mira = null; puestos = {}; } const e = p.est, q = e.estrella ? p.estrella.puede(J()) : null, elige = J().eligiendo >= 0; ver('b-estrella', !!q);
    if (q) { const d = DESTINO[q.destino], t = q.accion === 'COGER' ? (q.espera > 0 ? `Lista en ${Math.ceil(q.espera)} s` : 'Coger la estrella') : q.accion === 'LANZAR' ? 'Lanzársela' : `Poner en ${d.nombre}`; escribir('b-estrella', `<b>★ ${t}${q.espera > 0 ? '' : tecla('F')}</b>${q.accion === 'PONER' || q.accion === 'COGER' ? `<small>${d.texto}</small>` : ''}`); $('b-estrella').classList.toggle('espera', q.espera > 0); }
    fusion(e.estrella && !elige && !e.trato ? cerca() : []); const dobla = e.estrella && p.puedeDoblar() && !elige; ver('b-doble', dobla); if (dobla) { const n = p.proxima(e.oleada + 1), tropas = Object.entries(n.tipos).map(([k, c]) => `${c} ${(c === 1 ? ENEMIGOS[k].nombre : ENEMIGOS[k].plural).toLowerCase()}`).join(', '); escribir('b-doble', `¿Doble o nada?${tecla('N')}<small>Llega ya la oleada ${e.oleada + 1}: ${tropas}</small><small>Si el refugio pierde menos de ${Math.round(p.castillo.maxHp * 0.1)}: +${Math.round((60 + (e.oleada * 2 + 1) * 16) * 1.7)} de oro y una carta de más. Si no, sin oro</small>`); }
    ver('trato', !!e.trato); if (e.trato) escribir('t-texto', `<b>El Mercader Oscuro ofrece un trato (${Math.ceil(e.trato.t)} s)</b>+${JEFE.tratoOro} de oro y ${JEFE.tratoRayo} s de rayo para ti. Él gana un ${Math.round((JEFE.tratoVida - 1) * 100)} % de vida y corre más.`); escribir('vivo', etiquetas());
  }
  return { dibujar, mira: () => mira, soltar() { mira = null; }, tecla(code) { if (!p) return false; if (p.est.trato && (code === 'Digit1' || code === 'Digit2')) { tratar(code === 'Digit1' ? 1 : 0); return true; } if (code === 'KeyF') usar(); else if (code === 'KeyN') doblar(); else if (code === 'KeyX' && mira) mira = null; else if (code === 'KeyG') { if (mira) fundir(); else { const R = cerca(), c = canon(); if (R.length) { mira = R[0]; suena(); } else if (c) pedir('GASTO', [c.id]); } } else return false; return true; } };
}
