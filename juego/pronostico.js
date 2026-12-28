// La pantalla que se ve antes de cada partida del viaje: el mapa, qué viene, y dos ofertas de las que se elige una. Nada corre ni cuesta hasta confirmar.
import { crearPartida } from './nucleo.js';
import { ENEMIGOS, TIPO, trazar } from './niveles.js';
import { AMBIENTES, AMENAZAS, FINALES, LADO, LLEGADAS, MODO, OFERTAS, RESPUESTAS, SUCESOS, pronosticar } from './escenarios.js';
import { CONSEJO_JEFE } from './jefes.js';
import { TODOS, REGLAS, rotulo } from './viaje.js';
import { ladoDe } from './consejos.js';
import { costa } from '../motor/escena/render/suelo/terreno.js';
const $ = (id) => document.getElementById(id), COLOR_PAD = { GRANJA: '#58d68d', MINA: '#ffc93c', TORRE: '#5b8cff', BARRERA: '#ff8a4c', CHOZA: '#5cc8ff', CASTILLO: '#b48cff' };
const PODER = { COLECCIONISTA: 'roba torres', DEVORAMUNDOS: 'muerde edificios', RELOJERO: 'hace retroceder a los suyos', COLMENA: 'planta nidos' };
/** Una partida sin empezar con esa oferta: sirve para enseñar exactamente lo que pasará. */
const previa = (q, elegida) => crearPartida(q.indice, { semilla: q.semilla, dificultad: q.dificultad, equipo: q.equipo, escenario: { ...q.escenario, elegida } });
const tropa = (o) => Object.entries(o.tipos).map(([k, n]) => `${n} ${(n === 1 ? ENEMIGOS[k].nombre : ENEMIGOS[k].plural).toLowerCase()}`).join(', ');
function mapa(q, elegida) {
  const def = TODOS[q.indice], p = previa(q, elegida), borde = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 6.2832, r = costa(a); return `${(Math.sin(a) * r).toFixed(1)},${(Math.cos(a) * r).toFixed(1)}`; }).join(' '), f = q.escenario.flanco, uno = p.proxima(1), total = uno.caminos.reduce((a, b) => a + b, 0), via = (P) => trazar(P).map((k, i) => `${i ? 'L' : 'M'}${k.x.toFixed(1)} ${k.z.toFixed(1)}`).join(''), marca = [];
  for (const x of p.pads) { if (x.prestada) marca.push(`<circle cx="${x.ex}" cy="${x.ez}" r="2.3" class="m-bien"/>`); if (x.veta) marca.push(`<circle cx="${x.ex}" cy="${x.ez}" r="2.3" class="m-bien"/><text x="${x.ex}" y="${x.ez - 2.8}">Veta</text>`); if (elegida === 'BARRICADA' && x.tipo === TIPO.BARRERA && x.nivel) marca.push(`<circle cx="${x.x}" cy="${x.z}" r="2.1" class="m-bien"/>`); if (elegida === 'PACTO' && x.tipo === TIPO.MINA) marca.push(`<path d="M${x.ex - 1.2} ${x.ez - 1.2}l2.4 2.4m0-2.4l-2.4 2.4" class="m-mal"/>`); }
  if (elegida === 'TORMENTA') marca.push(`<rect x="-22" y="-22" width="44" height="${(22 + p.castillo.z - 5).toFixed(1)}" class="m-zona"/>`); if (elegida === 'CARAVANA') marca.push(`<path d="${via(def.rutas[f])}" class="m-ruta"/>`);
  return `<svg viewBox="-22 -22 44 44"><polygon points="${borde}" class="tierra"/>${def.rutas.map((P, r) => `<path d="${via(P)}" class="via${uno.caminos[r] / total > 0.5 ? ' brava' : ''}"/>`).join('')}${p.pads.map((x) => `<circle cx="${x.ex}" cy="${x.ez}" r="${x.tipo === TIPO.BARRERA ? 0.7 : 0.95}" fill="${COLOR_PAD[x.tipo]}"/>`).join('')}<circle cx="${p.castillo.x}" cy="${p.castillo.z}" r="1.9" class="casa"/>${def.rutas.map((P, r) => (uno.caminos[r] ? `<text x="${Math.max(-18, Math.min(18, P[0][0]))}" y="${Math.max(-19, Math.min(20.5, P[0][1] + (P[0][1] > 0 ? 2 : -0.8)))}">${Math.round(100 * uno.caminos[r] / total)} %</text>` : '')).join('')}${marca.join('')}</svg>`;
}
/** `alJugar(q)` recibe las condiciones completas al confirmar; `alSalir()`, si se vuelve. */
export function crearPronostico({ alJugar, alSalir, icono = '' }) {
  let q = null, mira = null;
  function dibujar() {
    const e = q.escenario, def = TODOS[q.indice], p = previa(q, e.elegida), A = AMENAZAS[e.amenaza], M = AMBIENTES[e.ambiente], filas = []; $('pr-titulo').textContent = `${rotulo(def)} · ${def.nombre}${e.modo === MODO.RELAMPAGO ? ' · Relámpago' : ''}`; $('pr-regla').textContent = def.regla === 'REINA' && e.jefe ? `Jefe de zona: ${ENEMIGOS[e.jefe].nombre}.` : def.regla === 'CALMA' ? 'Mira qué viene y elige una oferta.' : `${REGLAS[def.regla].nombre === def.nombre ? '' : REGLAS[def.regla].nombre + ': '}${REGLAS[def.regla].texto}.`; $('pr-mapa').innerHTML = mapa(q, mira || e.elegida);
    filas.push(['⚔️', `${A.nombre} ${LLEGADAS[e.llegada].nombre}`, `${A.texto}${def.rutas.length > 1 ? `, sobre todo por ${ladoDe(p.rutas[e.flanco])}` : ''}. Va bien: ${A.bueno}.`], ['1️⃣', 'Primera oleada', tropa(p.proxima(1))], ['2️⃣', 'Segunda', tropa(p.proxima(2))]); if (e.ambiente !== 'CALMA') filas.push(['🌤️', M.nombre, M.texto]);
    for (const [n, k] of Object.entries(e.sucesos)) filas.push(['🌋', `Oleada ${n}: ${SUCESOS[k].nombre}`, SUCESOS[k].texto]); filas.push(e.jefe ? ['👑', `Final: ${ENEMIGOS[e.jefe].nombre}`, e.combina ? `Junta dos poderes: ${e.combina.map((k) => PODER[k]).join(' y ')}.` : CONSEJO_JEFE[e.jefe] + '.'] : ['🏁', `Final: ${FINALES[e.final].nombre}`, FINALES[e.final].texto]);
    if (e.respuesta) { const R = RESPUESTAS[e.respuesta]; filas.push(['🧠', `Te conocen: ${R.nombre}`, `${R.por}. ${R.texto}. Contra eso: ${R.haz.toLowerCase()}.`]); } $('pr-lista').innerHTML = filas.map(([i, a, b]) => `<li><i>${i}</i><div><b>${a}</b>${b}</div></li>`).join('');
    const caja = $('pr-ofertas'); caja.textContent = ''; e.oferta.forEach((k, i) => { const o = OFERTAS[k], b = document.createElement('button'); b.className = `oferta${k === e.elegida ? ' si' : ''}`; b.dataset.oferta = k; b.innerHTML = `<em>${LADO[o.lado]}${q.teclas ? ` · tecla ${i + 1}` : ''}</em><b>${o.icono} ${o.nombre}</b><u>+ ${o.da}</u><s>− ${o.pide}</s><small>${o.dura}</small>`; b.onclick = () => elegir(k); b.onpointerenter = () => { if (mira !== k) { mira = k; $('pr-mapa').innerHTML = mapa(q, k); } }; b.onpointerleave = () => { mira = null; $('pr-mapa').innerHTML = mapa(q, e.elegida); }; caja.append(b); });
    $('b-pr-jugar').disabled = !e.elegida; $('b-pr-jugar').textContent = e.elegida ? '¡A jugar!' : 'Elige una oferta'; $('b-pr-cambiar').style.display = q.fija ? 'none' : ''; $('b-pr-cambiar').disabled = q.cambiada; $('b-pr-cambiar').textContent = q.cambiada ? 'Ya cambiaste' : 'Cambiar (una vez)'; $('pr-nota').textContent = q.nota || '';
  }
  function elegir(k) { mira = null; q.escenario.elegida = k; dibujar(); }
  $('b-pr-jugar').onclick = () => { if (q?.escenario.elegida) { const va = q; q = null; alJugar(va); } }; $('b-pr-salir').onclick = () => { q = null; alSalir(); };
  $('b-pr-cambiar').onclick = () => { if (q.cambiada || q.fija) return; const antes = q.escenario; q.semilla = (q.semilla * 7 + 101) % 1000000; q.escenario = pronosticar(TODOS[q.indice], { semilla: q.semilla, evita: antes, respuesta: antes.respuesta, modo: antes.modo }); q.cambiada = true; dibujar(); };
  return { abrir(condiciones) { q = condiciones; mira = null; dibujar(); }, abierto: () => !!q, condiciones: () => q, tecla(code) { if (!q) return false; const n = /^(?:Digit|Numpad)([12])$/.exec(code); if (n) elegir(q.escenario.oferta[n[1] - 1]); else if (code === 'Enter' || code === 'Space') $('b-pr-jugar').click(); else if (code === 'KeyC') $('b-pr-cambiar').click(); else if (code === 'Escape') $('b-pr-salir').click(); else return false; return true; } };
}
