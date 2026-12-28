// GameLoop & UIController: estados, cámara, entrada, interfaz y el reparto de lo que pasa en el núcleo a imagen y sonido.
import { crearContexto } from '../motor/comun/gl.js';
import { m4 } from '../motor/comun/mat.js';
import { crearModelos } from '../motor/escena/render/modelos.js';
import { crearLista, MALLA } from '../motor/escena/render/piezas.js';
import { crearPincel } from '../motor/escena/render/espacio/fuegos.js';
import { crearMundo } from './mundo.js';
import { crearChispa, FUENTES_CHISPA } from './chispa.js';
import { crearPartida, FASE, DE_ENEMIGO, DE_PAD } from './nucleo.js';
import { NIVELES, TIPO, MONEDA, EDIFICIOS, ENEMIGOS, DIFICULTAD, PULSO, PODER } from './niveles.js';
import { crearMemoria } from './memoria.js';
import { nombreDe, explica, guia, consejo, consejos, anuncio, parte } from './consejos.js';
import { mapaDe } from './mapa.js';
import { crearVista, COLOR, DE_PODER } from './vista.js';
import { crearEfectos, aPantalla, letrero, barraDe, icono } from './efectos.js';
import { crearSonido } from './sonido.js';
import MODELOS from './modelos-usados.js';

const ESTADO = Object.freeze({ CARGA: 'CARGA', TITLE: 'TITLE', PLAYING: 'PLAYING', LEVEL_CLEAR: 'LEVEL_CLEAR', GAME_OVER: 'GAME_OVER', VICTORY: 'VICTORY' });
const CAMARA = Object.freeze({ inclina: 0.93, campo: 0.72, sigue: 5.5, adelanta: 1.1 }), DT_MAX = 0.05, PASO_MAX = 1 / 40, PIXELES = 3.8e6;
// De más bonito a más ligero. Se baja un escalón en cuanto no se llega a 60 cuadros y se vuelve a subir si sobra tiempo.
const ESCALONES = Object.freeze([{ escala: 1, muestras: 4, densidad: 1, brillo: true, cada: 1 }, { escala: 1, muestras: 2, densidad: 1, brillo: true, cada: 1 }, { escala: 0.86, muestras: 2, densidad: 0.9, brillo: true, cada: 1 }, { escala: 0.75, muestras: 2, densidad: 0.7, brillo: true, cada: 1 }, { escala: 0.62, muestras: 2, densidad: 0.5, brillo: true, cada: 2 }, { escala: 0.5, muestras: 2, densidad: 0.3, brillo: false, cada: 3 }]);
const CALIDAD = ['alta', 'media', 'baja'].find((c) => location.search.includes(c)) || 'alta'; // ?alta, ?media o ?baja en la dirección
const $ = (id) => document.getElementById(id), lienzo = $('lienzo'), encima = $('encima'), c2 = encima.getContext('2d'), gl = crearContexto(lienzo);
const modelos = crearModelos({ traer: async (n) => ({ default: MODELOS[n] }) }), nombres = Object.keys(MODELOS).filter((n) => n !== 'paneles'), sonido = crearSonido(), fx = crearEfectos(), memoria = crearMemoria();
// `propia`: lo guardado en el navegador es de esta partida. `aviso`: el consejo que se enseña ahora. `anunciada`: lo que se dijo de la oleada que llega.
let propia = false, puesto = -1, aviso = null, avisoFin = 0, calla = {}, anunciada = null, abreFlanco = false;
let estado = ESTADO.CARGA, pausado = false, partida = null, mundo = null, chispa = null, vista = null, cargando = false, t = 0, antes = 0, acabo = 0, escala = 1, escalon = 0, cuadros = 0, W = 1, H = 1, dpr = 1;
const cam = { x: 0, z: 6, dist: 16, tiembla: 0, golpe: 0, giro: 0 }, teclas = new Set(), medidas = { suma: 0, n: 0, fps: 0, lentos: 0 }; let ultimaCamara = null, dibujado = {};

// ------------------------------------------------------------------ tamaño: si el equipo no llega, baja la resolución, nunca la fluidez
function medir() { W = innerWidth; H = innerHeight; $('hud').style.zoom = Math.min(1.5, Math.max(0.85, H / 1000)); dpr = Math.min(devicePixelRatio || 1, 2); const pide = W * H * dpr * dpr, k = Math.min(1, Math.sqrt(PIXELES / pide)) * escala, w = Math.max(320, Math.round(W * dpr * k)), h = Math.max(200, Math.round(H * dpr * k)); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } const a = Math.round(W * dpr), b = Math.round(H * dpr); if (encima.width !== a || encima.height !== b) { encima.width = a; encima.height = b; } }
addEventListener('resize', medir);
function fijarEscalon(k) { escalon = Math.max(0, Math.min(ESCALONES.length - 1, k)); escala = ESCALONES[escalon].escala; medidas.lentos = medidas.suma = medidas.n = 0; medidas.salta = 6; medir(); }
function vigilar(ms) { // los primeros cuadros tras un cambio no cuentan; si va muy mal, baja dos de golpe
  if (medidas.salta > 0) { medidas.salta--; return; } medidas.suma += ms; if (++medidas.n < 24 && medidas.suma < 700) return; const media = medidas.suma / medidas.n; medidas.fps = 1000 / media; medidas.suma = medidas.n = 0;
  if (media > 18.5) { medidas.bien = 0; if (++medidas.lentos >= 2 || media > 30) { medidas.fallo = { k: escalon, veces: medidas.fallo?.k === escalon ? medidas.fallo.veces + 1 : 1 }; fijarEscalon(escalon + (media > 45 ? 2 : 1)); } return; }
  medidas.lentos = 0; const espera = medidas.fallo?.k === escalon - 1 ? 12 * medidas.fallo.veces ** 2 : 5; // donde ya falló, tarda cada vez más en volver a probar
  if (escalon > 0 && media < 12.5) { if (++medidas.bien > espera) { medidas.bien = 0; fijarEscalon(escalon - 1); } } else medidas.bien = 0;
}

// ------------------------------------------------------------------ interfaz
const ver = (id, si) => $(id).classList.toggle('oculto', !si), escrito = {}; const poner = (id, texto) => { if (escrito[id] !== texto) { escrito[id] = texto; $(id).textContent = texto; } };
const animar = (id, clase) => { const e = $(id); e.classList.remove(clase); void e.offsetWidth; e.classList.add(clase); };
function cartel(texto, menor = '') { const e = $('cartel'); e.textContent = texto; if (menor) { const s = document.createElement('small'); s.textContent = menor; e.append(s); } animar('cartel', 'va'); }
function pantallas() { if (estado !== ESTADO.PLAYING || pausado) dibujarMenu(); ver('inicio', estado === ESTADO.TITLE && !cargando); ver('hud', estado === ESTADO.PLAYING); ver('pausa', estado === ESTADO.PLAYING && pausado); ver('fin', [ESTADO.LEVEL_CLEAR, ESTADO.GAME_OVER, ESTADO.VICTORY].includes(estado)); ver('carga', estado === ESTADO.CARGA || cargando); }
function dibujarSonido() { $('b-sonido').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff" stroke-linejoin="round"/>${sonido.mudo() ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9q2 3 0 6M19.500 6.500q4 5.500 0 11"/>'}</svg>`; }
const estrellasDe = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function dibujarMenu() {
  const dif = memoria.dificultad(), record = memoria.record(dif), boton = (caja, clase, html, f) => { const b = document.createElement('button'); b.className = clase; b.innerHTML = html; b.onclick = f; caja.append(b); };
  for (const caja of document.querySelectorAll('[data-dificultad]')) { caja.textContent = ''; for (const [k, d] of Object.entries(DIFICULTAD)) boton(caja, k === dif ? 'si' : '', d.nombre, () => { memoria.elegir(k); dibujarMenu(); }); }
  for (const caja of document.querySelectorAll('[data-niveles]')) { caja.textContent = ''; NIVELES.forEach((n, i) => boton(caja, 'nivel', `<em>NIVEL ${n.id} · ${n.oleadas.length} oleadas</em><b>${n.nombre}</b><span>${n.lema}</span><i>${estrellasDe(memoria.estrellas(i, dif))}</i>${record && i === NIVELES.length - 1 ? `<span>Récord sin fin: ${record}</span>` : ''}`, () => empezar(i))); }
  const q = memoria.pendiente(), b = $('b-continuar'); ver('b-continuar', !!q); b.style.display = q ? '' : 'none'; if (q) { const g = q.guardado; b.textContent = `${q.perdida ? 'Volver a intentarlo' : 'Continuar'}: ${NIVELES[g.indice].nombre}, oleada ${g.est.oleada + 1} (${DIFICULTAD[g.dificultad].nombre})`; b.onclick = () => volverA(g, q.perdida); }
}
function hud() {
  const e = partida.est, p = partida; for (const q of ['oro', 'comida']) poner('v-' + q, String(Math.floor(e[q] + 1e-6))); poner('v-ritmo', e.ritmo >= 1 ? `+${Math.round(e.ritmo)}/min` : ''); poner('v-gente', `${p.trabajadores.length}/${e.def.topeTrabajadores}${e.cuadrilla ? ` ★${e.cuadrilla}` : ''}`);
  const total = e.sinFin ? '∞' : p.totalOleadas(), n = Math.max(1, e.fase === FASE.ESPERA ? e.oleada + 1 : e.oleada); poner('titulo-ola', `Nivel ${e.def.id} · ${e.fase === FASE.ESPERA ? 'Próxima oleada' : 'Oleada'} ${n}/${total}${e.fase === FASE.OLEADA ? ` · quedan ${p.quedan()}` : ''}`);
  const k = p.castillo.hp / p.castillo.maxHp, v = $('vida'); if (Math.abs((escrito.vida ?? -1) - k) > 0.001) { escrito.vida = k; v.firstElementChild.style.transform = `scaleX(${k})`; v.lastElementChild.textContent = `Refugio ${Math.ceil(p.castillo.hp)} / ${p.castillo.maxHp}`; v.classList.toggle('baja', k < 0.35); }
  const espera = e.fase === FASE.ESPERA, s = Math.max(0, Math.ceil(e.reloj)); ver('siguiente', espera); if (espera && escrito.sig !== s) { escrito.sig = s; $('siguiente').innerHTML = `Siguiente oleada<small>llega en ${s} s · adelantar: +${Math.ceil(s * 1.2)} oro · Espacio</small>`; }
  if (espera && escrito.ola !== e.oleada) { escrito.ola = e.oleada; const a = anunciada = anuncio(p); $('ola').innerHTML = `<h3>PRÓXIMA OLEADA${a.estilo ? ` · <em>${a.estilo}</em>` : ''}</h3>` + a.que.map(([tipo, texto, nuevo]) => `<p class="${nuevo && ENEMIGOS[tipo].pista ? 'n' : ''}">${texto}${nuevo && ENEMIGOS[tipo].pista ? `<small>¡Nuevo! ${ENEMIGOS[tipo].pista}</small>` : ''}</p>`).join('') + (a.por ? `<small>${a.por}</small>` : ''); } ver('ola', espera);
  const efectos = ['RAYO', 'BOTAS'].filter((k) => e[k.toLowerCase()] > 0).map((k) => `<span>${PODER[k].nombre} · ${Math.ceil(e[k.toLowerCase()])} s</span>`).join(''); if (escrito.efectos !== efectos) { escrito.efectos = efectos; $('efectos').innerHTML = efectos; }
  const carga = Math.ceil(e.pulso * 10); if (escrito.pulso !== carga) { escrito.pulso = carga; const b = $('b-pulso'); b.style.setProperty('--k', 1 - e.pulso / PULSO.espera); b.classList.toggle('lista', !carga); $('v-pulso').innerHTML = carga ? String(Math.ceil(e.pulso)) : 'E<small>pulso</small>'; }
  elegirAviso(); ver('pista', !!aviso); if (aviso) poner('pista', aviso.texto); if (medidas.fps) poner('fps', `${Math.round(medidas.fps)} FPS · calidad ${ESCALONES.length - escalon}/${ESCALONES.length}`);
}
/** Primero los pasos iniciales; luego, un consejo cada vez, que se va al cumplirse y tarda en repetirse. */
function elegirAviso() {
  const g = guia(partida); if (g) { aviso = g; avisoFin = 0; return; } if (![FASE.ESPERA, FASE.OLEADA].includes(partida.est.fase)) { aviso = null; return; }
  if (aviso && aviso.id !== 'guia' && t < avisoFin) { const sigue = [...consejos(partida)].find((q) => q.id === aviso.id); if (sigue) { aviso = sigue; return; } }
  aviso = consejo(partida, (id) => t >= (calla[id] || 0)); if (aviso) { const roba = aviso.id === 'roban'; avisoFin = t + (roba ? 3 : 8); calla[aviso.id] = t + (roba ? 3 : 55); }
}

// ------------------------------------------------------------------ estados
async function preparar(i, guardado = null) {
  const def = NIVELES[i]; partida = null; fx.limpiar(); if (puesto !== i) { const mapa = mapaDe(def); await mundo.poner(mapa); vista.preparar(def, mapa); puesto = i; }
  partida = crearPartida(i, { semilla: Math.floor(Math.random() * 1e6), dificultad: memoria.dificultad(), guardado }); propia = !!guardado; aviso = anunciada = null; calla = {}; abreFlanco = false; acabo = 0; Object.assign(cam, { x: partida.jugador.x, z: partida.jugador.z, dist: def.zoom, tiembla: 0, golpe: 0 }); for (const k of Object.keys(escrito)) delete escrito[k];
}
async function empezar(i, guardado = null) {
  if (cargando || !mundo) return; sonido.despertar(); cargando = true; pausado = false; $('carga-texto').textContent = `Nivel ${i + 1}: ${NIVELES[i].nombre}`; pantallas(); await new Promise((r) => setTimeout(r, 30));
  if (guardado || !partida || partida.est.t > 0 || partida.est.indice !== i || partida.est.dificultad !== memoria.dificultad()) await preparar(i, guardado); cam.dist = NIVELES[i].zoom + 7; estado = ESTADO.PLAYING; cargando = false; pantallas(); sonido.dormir(false); sonido.musica('TALLER', 0.45); cartel(NIVELES[i].nombre, guardado ? `Oleada ${partida.est.oleada + 1}` : `Nivel ${i + 1} · ${DIFICULTAD[partida.est.dificultad].nombre}`);
}
/** Sigue desde un punto guardado. `reintento`: ya se perdió desde ahí, así que como mucho dará dos estrellas. */
const volverA = (g, reintento) => { memoria.elegir(g.dificultad); return empezar(g.indice, reintento ? { ...g, est: { ...g.est, reintento: true } } : g); };
async function aInicio() { cargando = true; pausado = false; pantallas(); await preparar(0); estado = ESTADO.TITLE; cargando = false; sonido.dormir(false); sonido.musica('TALLER', 0.4); pantallas(); }
function pausar(si = !pausado) { if (estado !== ESTADO.PLAYING || cargando) return; pausado = si; sonido.dormir(si); pantallas(); }
function terminar(gana) {
  const e = partida.est, dif = e.dificultad, ultimo = e.indice + 1 >= NIVELES.length; estado = !gana ? ESTADO.GAME_OVER : ultimo ? ESTADO.VICTORY : ESTADO.LEVEL_CLEAR; const olas = gana || e.fase === FASE.ESPERA ? e.oleada : Math.max(0, e.oleada - 1), puntos = propia && !gana ? memoria.puntos() : [], record = e.sinFin && memoria.sinFin(dif, olas), n = gana ? partida.estrellas() : 0, q = parte(partida);
  if (gana) { memoria.ganar(e.indice, dif, n); if (propia) memoria.olvidar(); propia = false; } else if (propia) memoria.perder();
  $('f-titulo').textContent = estado === ESTADO.VICTORY ? '¡Victoria!' : gana ? '¡Nivel superado!' : 'El refugio ha caído'; $('f-estrellas').textContent = gana ? estrellasDe(n) : '';
  $('f-texto').textContent = gana ? (n === 3 ? 'Defensa impecable: el refugio casi no sufrió.' : n === 2 && e.reintento && e.peor >= 0.8 ? 'Para la tercera estrella, gánalo sin volver atrás.' : `El refugio bajó al ${Math.round(e.peor * 100)} %. Con el 80 % o más hay tres estrellas.`) : e.sinFin ? `Aguantaste ${olas} oleadas en el modo sin fin.${record ? ' ¡Récord!' : ''}` : `Cayó en la oleada ${e.oleada} de ${partida.totalOleadas()}. Esto fue lo que más pesó:`;
  $('f-olas').textContent = olas; $('f-bajas').textContent = e.bajas; $('f-obras').textContent = e.construidos; const lista = $('f-motivos'); lista.textContent = ''; if (!gana) for (const m of q.motivos) { const li = document.createElement('li'); li.textContent = m; lista.append(li); }
  $('f-reparto').innerHTML = q.reparto.length ? `Ganaste ${q.ritmo} de oro por minuto. Lo gastaste en:<div class="barra">${q.reparto.map(([, k, c]) => `<div style="width:${k}%;background:${c}"></div>`).join('')}</div>${q.reparto.map(([nombre, k, c]) => `<s style="--c:${c}">${nombre} ${k} %</s>`).join(' ')}` : '';
  const caja = $('f-acciones'); caja.textContent = ''; const boton = (texto, clase, f) => { const b = document.createElement('button'); b.className = clase; b.textContent = texto; b.onclick = f; caja.append(b); };
  if (gana && !ultimo) boton('Siguiente nivel', 'grande', () => empezar(e.indice + 1));
  if (puntos.length) { const a = puntos[puntos.length - 1], b = puntos[puntos.length - 3]; boton(`Desde la oleada ${a.est.oleada + 1}`, 'grande', () => volverA(a, true)); if (b) boton(`Desde la oleada ${b.est.oleada + 1}`, 'grande', () => volverA(b, true)); }
  if (gana) boton('Modo sin fin', ultimo ? 'grande' : 'otro', () => { partida.seguirSinFin(); estado = ESTADO.PLAYING; acabo = 0; delete escrito.ola; sonido.musica('TALLER', 0.45); pantallas(); });
  boton(gana ? 'Rejugar' : 'Empezar de nuevo', gana || puntos.length ? 'otro' : 'grande', () => empezar(e.indice)); boton('Inicio', 'otro', aInicio); sonido.musica(gana ? 'VICTORIA' : 'SILENCIO', 0.7); pantallas();
}

// ------------------------------------------------------------------ entrada
const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (ev) => {
  sonido.despertar(); if (DIR[ev.code]) { teclas.add(ev.code); ev.preventDefault(); return; } if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (ev.code === 'KeyP' || ev.code === 'Escape') pausar(); else if (ev.code === 'KeyM') { sonido.alternar(); dibujarSonido(); } else if (ev.code === 'KeyR' && partida && estado !== ESTADO.TITLE && estado !== ESTADO.CARGA) { if (pausado) pausar(false); empezar(partida.est.indice); } else if (ev.code === 'Space' && estado === ESTADO.PLAYING && !pausado) { partida?.adelantar(); ev.preventDefault(); } else if (ev.code === 'KeyE' && estado === ESTADO.PLAYING && !pausado) partida?.pulso();
});
addEventListener('keyup', (ev) => teclas.delete(ev.code)); addEventListener('blur', () => { teclas.clear(); pausar(true); }); addEventListener('pointerdown', () => sonido.despertar()); document.addEventListener('visibilitychange', () => { if (document.hidden) { teclas.clear(); pausar(true); } });
$('b-pausa').onclick = () => { pausar(); $('b-pausa').blur(); }; $('b-seguir').onclick = () => pausar(false); $('b-reiniciar').onclick = () => { pausar(false); empezar(partida.est.indice); }; $('b-sonido').onclick = () => { sonido.alternar(); dibujarSonido(); $('b-sonido').blur(); }; $('b-inicio').onclick = aInicio; $('b-pulso').onclick = () => { partida?.pulso(); $('b-pulso').blur(); }; $('siguiente').onclick = () => { partida?.adelantar(); $('siguiente').blur(); };
const mando = () => { let x = 0, z = 0; for (const k of teclas) { x += DIR[k][0]; z += DIR[k][1]; } return { x: Math.sign(x), z: Math.sign(z), ...(window.__mando || {}) }; };

// ------------------------------------------------------------------ lo que pasa, visto y oído
const ROJO = [0.85, 0.06, 0.04], CIAN = [0.35, 0.85, 1.0], NARANJA = [1.0, 0.55, 0.18], HIELO = [0.55, 0.85, 1.0], VERDE = [0.4, 1.0, 0.5], ASTILLA = [[0.42, 0.18, 0.07], [0.15, 0.15, 0.2], [0.9, 0.65, 0.15]];
const cerca = (a) => Math.min(1, Math.max(0, 1.25 - Math.hypot(a.x - cam.x, a.z - cam.z) / 17)), alJugador = () => [partida.jugador.x, 0.8, partida.jugador.z], temblar = (k) => { cam.tiembla = Math.min(1, Math.max(cam.tiembla, k)); };
const OIR = {
  DISPARA: (a) => { sonido.efecto(a.de === 'JUGADOR' ? 'CHISPAZO' : 'FLECHA', cerca(a) * 0.7); if (a.de === 'JUGADOR') chispa.disparar(); },
  IMPACTO: (a) => { sonido.efecto(a.critico ? 'CRITICO' : 'TOQUE', cerca(a) * 0.8); if (a.de === 'ESPINAS') return fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), { color: '#ffb27a', tam: 18 }); fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), a.critico ? { color: '#ffd23f', tam: 42, sube: 1.4 } : { color: a.de === 'JUGADOR' ? '#ffffff' : a.frio ? '#9fe4ff' : '#ffe2b0', tam: a.dano >= 13 ? 31 : 25 }); fx.luz('halo', a.x, a.y - 0.3, a.z, a.frio ? HIELO : NARANJA, a.critico ? 0.9 : 0.5, 0.16); },
  MUERE: (a) => { const g = a.que === 'GIGANTE', b = a.que === 'BRUTO' || a.que === 'BLINDADO'; sonido.efecto(g ? 'EXPLOSION' : 'PLOP', cerca(a)); fx.estallar(a.x, 0.5 * a.tam, a.z, [ROJO, [0.2, 0.03, 0.05], [1, 0.6, 0.2]], g ? 60 : b ? 22 : 10, { fuerza: g ? 8 : 4, tam: g ? 0.32 : b ? 0.2 : 0.13, sube: g ? 7 : 4 }); fx.luz('fuego', a.x, 0.5 * a.tam, a.z, NARANJA, g ? 3.2 : b ? 1.4 : 0.8, g ? 0.8 : 0.4); if (g) { temblar(1); cam.golpe = 1; fx.luz('onda', a.x, 0.1, a.z, NARANJA, 6, 0.7); chispa.reir(); } else if (b) temblar(0.25); },
  GANA: (a) => { sonido.efecto(a.que === MONEDA.ORO ? 'MONEDA' : 'COMIDA', a.quien === 'TRABAJADOR' ? cerca(a) * 0.45 : 0.6); animar(a.que === MONEDA.ORO ? 'c-oro' : 'c-comida', 'salta'); if (a.quien === 'JUGADOR') fx.volar(a.que, [a.x, 0.5, a.z], alJugador, { dura: 0.26 }); else if (a.quien !== 'SUELTO') fx.numero(a.x, 1.6, a.z, `+${a.cuanto}`, { color: a.que === MONEDA.ORO ? '#ffd23f' : '#ffa36b', tam: a.quien === 'TRABAJADOR' ? 22 : 34 }); },
  PAGA: (a) => { const p = partida.pads[a.pad]; sonido.efecto('PAGO', Math.max(0.1, a.hecho)); fx.volar(a.que, alJugador(), [p.x, 0.1, p.z], { dura: 0.3 }); },
  TESORO: (a) => { const p = a.que === 'poder', c = p ? DE_PODER[a.cual] : a.que === MONEDA.ORO ? COLOR.oro : COLOR.comida; sonido.efecto(p ? 'ACORDE_ASCENDENTE' : 'CAMPANA', 0.6); fx.estallar(a.x, 0.5, a.z, [c, [1, 1, 1]], p ? 26 : 14, { sube: 4 }); if (p) { fx.numero(a.x, 1.9, a.z, `¡${PODER[a.cual].nombre}!`, { color: '#fff3b8', tam: 34, sube: 0.8 }); chispa.reir(); } },
  ENTRENA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.7); fx.estallar(a.x, 0.7, a.z, [CIAN, [1, 1, 1]], 20, { sube: 4.5 }); fx.numero(a.x, 1.9, a.z, `¡Cuadrilla nivel ${a.nivel}!`, { color: '#bfe9ff', tam: 28, sube: 0.8 }); },
  DEVUELVE: (a) => { sonido.efecto(a.que === MONEDA.ORO ? 'MONEDA' : 'COMIDA', 0.35); fx.volar(a.que, [a.x, 0.2, a.z], alJugador, { dura: 0.3 }); }, SECA: (a) => { sonido.efecto('AVERIA', cerca(a) * 0.6); fx.numero(a.x, 1.9, a.z, 'Filón agotado', { color: '#c9cde0', tam: 28, sube: 0.7 }); },
  ESCUDO: (a) => { sonido.efecto('REBOTE', cerca(a) * 0.35); if (a.de !== 'TORRE') fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), { color: '#8fdcff', tam: 24 }); }, ROMPE_ESCUDO: (a) => { sonido.efecto('ESCUDO', cerca(a)); fx.estallar(a.x, a.y, a.z, [CIAN, [1, 1, 1]], 24, { fuerza: 5, tam: 0.14 }); fx.numero(a.x, a.y + 0.3, a.z, '¡Sin escudo!', { color: '#8fdcff', tam: 28 }); },
  PULSO: (a) => { sonido.efecto('DESCARGA', 0.9); sonido.efecto('PULSO_GRAVE', 0.7); fx.luz('onda', a.x, 0.1, a.z, CIAN, a.r, 0.55); fx.luz('halo', a.x, 0.7, a.z, CIAN, 2.4, 0.3); fx.estallar(a.x, 0.5, a.z, [CIAN, [1, 1, 1]], 26, { fuerza: 8, sube: 3, tam: 0.12, dura: 0.5 }); chispa.saltar(1); temblar(a.dio ? 0.35 : 0.15); },
  ROBO: (a) => { sonido.efecto('ALARMA_ESCUDO', 0.45); animar('c-oro', 'falta'); fx.numero(a.x, 1.9, a.z, `-${a.cuanto} oro`, { color: '#ff8d86', tam: 30 }); }, ESCAPA: (a) => { if (a.botin) { sonido.efecto('AVERIA', 0.5); cartel('', `Una urraca escapó con ${a.botin} de oro`); } }, FLANCO: () => { abreFlanco = true; },
  FALTA: (a) => { animar(a.que === MONEDA.ORO ? 'c-oro' : 'c-comida', 'falta'); sonido.efecto('TOQUE', 0.3); },
  CONSTRUYE: (a) => { sonido.efecto('OBRA', cerca(a)); fx.estallar(a.x, 0.5, a.z, [COLOR.hecho, CIAN, [1, 1, 1], VERDE], 26, { fuerza: 4.5, sube: 5, tam: 0.15 }); fx.luz('onda', a.x, 0.08, a.z, COLOR.hecho, 2.6, 0.55); fx.numero(a.x, 2.2, a.z, a.nivel > 1 ? `¡Nivel ${a.nivel}!` : '¡Listo!', { color: '#fff3b8', tam: 32, sube: 0.8 }); chispa.saltar(0.6); temblar(0.12); },
  RECLUTA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.7); fx.estallar(a.x, 0.7, a.z, [CIAN, [1, 1, 1]], 16, { sube: 4.5 }); fx.numero(a.x, 1.9, a.z, '¡A la orden!', { color: '#bfe9ff', tam: 28, sube: 0.8 }); chispa.reir(); },
  CARGA: (a) => sonido.efecto('COMIDA', cerca(a) * 0.2), REPARA: (a) => { sonido.efecto('MARTILLO', cerca(a) * 0.45); fx.estallar(a.x, 0.7, a.z, [COLOR.hecho], 3, { fuerza: 2, tam: 0.08, dura: 0.4 }); },
  GOLPE_MURO: (a) => { sonido.efecto('MURO', cerca(a) * (a.fuerte ? 1 : 0.5)); fx.estallar(a.x, 0.7, a.z, ASTILLA, a.fuerte ? 8 : 2, { fuerza: 3, tam: 0.11, dura: 0.5 }); if (a.fuerte) temblar(0.16 * cerca(a)); },
  ROMPE: (a) => { sonido.efecto('CHOQUE', cerca(a)); fx.estallar(a.x, 0.7, a.z, ASTILLA, 46, { fuerza: 6.5, sube: 6, tam: 0.24, dura: 1.1 }); fx.luz('onda', a.x, 0.08, a.z, NARANJA, 3, 0.5); temblar(0.5 * cerca(a)); fx.numero(a.x, 1.8, a.z, '¡Barrera rota!', { color: '#ff8d86', tam: 30, sube: 0.7 }); },
  GOLPE_CASTILLO: (a) => { sonido.efecto('GOLPE_CASCO', 0.9); temblar(a.dano > 30 ? 0.6 : 0.2); fx.numero(a.x, 1.7, a.z, `-${Math.round(a.dano)}`, { color: '#ff6b6b', tam: 30 }); },
  PISOTON: (a) => { sonido.efecto('GOLPE', 1); temblar(0.75 * Math.max(0.3, cerca(a))); fx.luz('onda', a.x, 0.08, a.z, [1, 0.35, 0.15], a.r, 0.5); fx.estallar(a.x, 0.1, a.z, [[0.7, 0.55, 0.35]], 18, { fuerza: 6, sube: 3, tam: 0.16 }); },
  PASO_GIGANTE: (a) => { sonido.efecto('PASO', cerca(a) * 0.9); temblar(0.13 * cerca(a)); }, GIGANTE: () => { sonido.efecto('ALARMA', 0.8); cartel('¡Gigante a la vista!', 'Aguanta con todo'); temblar(0.35); },
  EMPUJON: () => { sonido.efecto('GOLPE', 0.6); temblar(0.3); cam.golpe = 0.4; },
  OLEADA: (a) => { sonido.efecto('CUERNO', 0.9); cartel(a.ultima ? '¡Oleada final!' : `Oleada ${a.n}`, anunciada?.n === a.n ? [anunciada.estilo, anunciada.por].filter(Boolean).join(' · ') : ''); sonido.musica('TENSION', a.ultima ? 0.9 : Math.min(0.85, 0.45 + a.n * 0.06)); },
  FIN_OLEADA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.8); if (abreFlanco) sonido.efecto('ALARMA', 0.6); cartel(`¡Oleada ${a.n} superada!`, abreFlanco ? 'Se abre otro camino: ahora vienen también por la izquierda' : ''); abreFlanco = false; if (partida.est.fase === FASE.ESPERA) { if (!propia) memoria.olvidar(); propia = true; memoria.punto(partida.guardar()); } sonido.musica('TALLER', 0.5); chispa.reir(); }, GANA_NIVEL: () => { sonido.efecto('CORO', 1); cartel('¡Lo lograste!'); chispa.reir(); acabo = 2.6; }, PIERDE: (a) => { sonido.efecto('EXPLOSION', 1); const c = partida.castillo; fx.luz('fuego', c.x, 1.2, c.z, NARANJA, 4, 1.2); fx.estallar(c.x, 1, c.z, [[0.9, 0.9, 0.95], CIAN, NARANJA], 80, { fuerza: 8, sube: 8, tam: 0.3, dura: 1.6 }); temblar(1); acabo = 2.0; },
};

// ------------------------------------------------------------------ cuadro
function camaraDe(dt) {
  const j = partida.jugador, titulo = estado === ESTADO.TITLE, zoom = titulo ? 30 : partida.est.def.zoom + (partida.enemigos.some((m) => m.tipo === 'GIGANTE') ? 1.6 : 0), k = 1 - Math.exp(-CAMARA.sigue * dt); cam.dist += (zoom - cam.dist) * (1 - Math.exp(-2.2 * dt)); cam.x += ((titulo ? 0 : j.x + j.vx * 0.10) - cam.x) * k; cam.z += ((titulo ? 1 : j.z + j.vz * 0.10 - CAMARA.adelanta) - cam.z) * k; cam.tiembla = Math.max(0, cam.tiembla - dt * 2.4); cam.golpe = Math.max(0, cam.golpe - dt * 2.5);
  const inc = titulo ? 0.62 : CAMARA.inclina, a = titulo ? Math.sin(t * 0.12) * 0.5 : 0, s = cam.tiembla * cam.tiembla * 0.45, dx = Math.sin(t * 71) * s, dy = Math.sin(t * 83 + 1) * s, centro = [cam.x + dx, 0.5 + dy, cam.z], ojo = [centro[0] + Math.sin(a) * Math.cos(inc) * cam.dist, centro[1] + Math.sin(inc) * cam.dist, centro[2] + Math.cos(a) * Math.cos(inc) * cam.dist];
  const v = m4.mirar(ojo, centro, [0, 1, 0]), p = m4.perspectiva(CAMARA.campo, lienzo.width / lienzo.height, 0.1, 400); return { ojo, vista: v, proy: p, vistaInv: m4.invertir(v), proyInv: m4.invertir(p), vp: m4.mul(p, v) };
}
/** ¿Cae dentro de la pantalla, con `m` metros de margen? Lo que no se ve no se dibuja ni hace sombra. */
function seVe(vp, x, z, m) { const c = m4.aplicar(vp, [x, 0.6, z, 1]), k = c[3] + m; return c[3] > 0 && Math.abs(c[0]) < k * 1.02 + m && Math.abs(c[1]) < k * 1.02 + m * 1.4; }
function pintar(dt) {
  const p = partida, j = p.jugador, camara = ultimaCamara = camaraDe(dt), copias = vista.fijas().filter((c) => seVe(camara.vp, c.x, c.z, 2.2)), vivas = crearLista(), bulto = crearLista(), pincel = crearPincel(), pisan = [{ x: j.x, z: j.z, r: 0.5 }], focos = [], burbujas = [];
  vista.castillo(p.castillo, t, copias); for (const q of p.pads) { q.cerca = Math.hypot(q.x - j.x, q.z - j.z) < 2.6; if (!seVe(camara.vp, q.ex, q.ez, 2.2)) continue; if (q.nivel && q.tipo !== TIPO.CASTILLO) vista.edificio(q, t, copias, vivas); if (estado !== ESTADO.TITLE) { const d = p.pide(q); vista.pad(q, d, vivas, t, d && p.est[d.moneda] + q.pagado >= d.costo); } }
  for (const w of p.trabajadores) if (seVe(camara.vp, w.x, w.z, 1)) { copias.push(vista.trabajador(w, t, vivas)); if (pisan.length < 6) pisan.push({ x: w.x, z: w.z, r: 0.35 }); } for (const m of p.enemigos) if (seVe(camara.vp, m.x, m.z, m.tam * 1.2)) { copias.push(vista.enemigo(m, t)); if (m.escudo > 0 && m.estado !== DE_ENEMIGO.MUERE) burbujas.push({ pos: [m.x, 0.75 * m.tam, m.z], radio: 0.95 * m.tam, color: CIAN, fuerza: 0.35 + 0.5 * m.escudo / m.maxEscudo + m.destello * 0.6 }); }
  for (const c of p.sueltos) vivas.pon(MALLA.CILINDRO, [c.x, c.y + (c.va ? 0 : Math.abs(Math.sin(c.t * 3)) * 0.05), c.z], [0.32, 0.09, 0.32], COLOR.oro, { giro: c.t * 4, inclina: 1.25, brillo: 0.6, emite: 0.05 });
  for (const c of p.tesoros) { if (!seVe(camara.vp, c.x, c.z, 1)) continue; const y = 0.34 + Math.sin(t * 2.6 + c.id) * 0.08, e = Math.min(1, c.t * 3); if (c.que === 'poder') { vista.poder(c, t, vivas); pincel.aro([c.x, 0.06, c.z], [0, 1, 0], DE_PODER[c.cual], 1.1, 0.95, 0); pincel.halo([c.x, 0.7, c.z], DE_PODER[c.cual], 0.5, 1.1); continue; } for (let i = 0; i < 3; i++) { const a = i * 2.094 + t * 1.1, x = c.x + Math.sin(a) * 0.3, z = c.z + Math.cos(a) * 0.3; if (c.que === MONEDA.ORO) vivas.pon(MALLA.CILINDRO, [x, y, z], [0.42 * e, 0.12 * e, 0.42 * e], COLOR.oro, { giro: t * 2 + i, inclina: 1.25, brillo: 0.6, emite: 0.05 }); else vista.fruta(vivas, x, y, z, 0.36 * e); } pincel.aro([c.x, 0.06, c.z], [0, 1, 0], c.que === MONEDA.ORO ? NARANJA : VERDE, 0.7, 0.75, 0); }
  for (const f of p.tiros) { const b = [f.x, f.y, f.z], col = f.de === 'JUGADOR' ? CIAN : f.nivel === 4 ? [0.8, 0.45, 1.0] : f.nivel >= 3 ? HIELO : f.nivel === 2 ? VERDE : NARANJA; pincel.trazo([f.x - (f.dx || 0) * 0.7, f.y - (f.dy || 0) * 0.7, f.z - (f.dz || 0) * 0.7], b, col, f.critico ? 1.6 : 1, f.critico ? 0.16 : 0.10, 0.95); vivas.pon(MALLA.ESFERA, b, f.critico ? [0.22, 0.22, 0.22] : [0.15, 0.15, 0.15], col, { emite: 1 }); if (focos.length < 3) focos.push({ pos: b, fuerza: 0.6, color: col }); }
  const torre = estado === ESTADO.PLAYING && p.pads.find((q) => q.tipo === TIPO.TORRE && Math.min(Math.hypot(q.x - j.x, q.z - j.z), Math.hypot(q.ex - j.x, q.ez - j.z)) < 1.6); if (torre) { const A = EDIFICIOS.TORRE.alcance, n = torre.nivel; pincel.aro([torre.ex, 0.07, torre.ez], [0, 1, 0], [0.35, 0.65, 1.0], 0.32, A[Math.max(0, n - 1)], 0); if (n && n < A.length) pincel.aro([torre.ex, 0.07, torre.ez], [0, 1, 0], VERDE, 0.2, A[n], 0); } // hasta dónde llega, y hasta dónde llegaría
  const g = estado === ESTADO.PLAYING && aviso?.pad ? aviso : null; if (g) { const y = 1.75 + Math.sin(t * 5) * 0.18; vivas.pon(MALLA.CONO, [g.pad.x, y, g.pad.z], [0.62, 0.62, 0.62], [1.0, 0.50, 0.04], { inclina: Math.PI, emite: 0.08 }); vivas.pon(MALLA.CILINDRO, [g.pad.x, y + 0.5, g.pad.z], [0.24, 0.42, 0.24], [1.0, 0.50, 0.04], { emite: 0.08 }); }
  fx.dibujar(vivas, pincel, vista.fruta);
  const blanco = p.enemigos.find((m) => m.id === j.apunta), s = { x: j.x, z: j.z, y: 0, rumbo: j.rumbo, paso: j.paso, anda: j.anda, apunta: null, cara: p.est.fase === FASE.PERDIDO ? 'triste' : 'feliz', alza: p.est.fase === FASE.GANADO }; if (blanco) { const dx = blanco.x - j.x, dz = blanco.z - j.z, dy = 0.45 * blanco.tam + (ENEMIGOS[blanco.tipo].alto || 0) - 0.75, l = Math.hypot(dx, dy, dz) || 1; s.apunta = [dx / l, dy / l, dz / l]; }
  chispa.animar(s, dt, t); const pos = chispa.pos(s); bulto.pon(MALLA.ESFERA, [pos[0], pos[1] + 0.32, pos[2]], [0.72, 0.62, 0.66], [1, 1, 1]); bulto.pon(MALLA.ESFERA, [pos[0], pos[1] - 0.2, pos[2]], [0.42, 0.62, 0.40], [1, 1, 1]);
  const q = ESCALONES[escalon]; if (!window.__fijo) Object.assign(mundo.ajustes, { muestras: q.muestras, densidad: q.densidad, brillo: q.brillo, sombra: cuadros++ % q.cada === 0 });
  mundo.dibujar({ camara, t, copias, vivas, bulto, chispa: { x: j.x, z: j.z, pos }, dibujarChispa: () => chispa.dibujar(camara, pos, mundo.solEnVista(camara)), focos, pisan, pincel, burbujas, sentir: cam.golpe > 0 ? { prisa: 0, golpe: cam.golpe * 0.6, sacudida: 0 } : null, clima: p.est.def.clima });
  dibujado = { copias: copias.length, piezas: vivas.piezas() }; rotular(camara);
}
function rotular({ vp }) {
  const c = c2, p = partida, en = (q) => aPantalla(vp, q, W, H), u = Math.min(1.5, Math.max(0.75, H / 950)); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (estado === ESTADO.TITLE) return; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const q of p.pads) { // qué es cada círculo, cuánto falta y en qué nivel está
    const d = p.pide(q), viva = q.tipo === TIPO.BARRERA && q.nivel && q.estado !== DE_PAD.ROTO; if (viva && q.hp < q.maxHp) { const a = en([q.x, 1.9, q.z]); if (a) barraDe(c, a[0], a[1], 74 * u, 9 * u, q.hp / q.maxHp, q.hp < q.maxHp * 0.35 ? '#ff5a5f' : '#5cc8ff'); }
    if (!d || (viva && !q.cerca)) continue; const a = en([q.x, 0.05, q.z]), b = en([q.x, 0.05, q.z + 1.28]); if (!a || a[0] < -80 || a[0] > W + 80 || a[1] < -60 || a[1] > H + 60) continue;
    const falta = Math.ceil(d.costo - q.pagado - 1e-6), llega = p.est[d.moneda] >= falta, nombre = nombreDe(q, d), max = q.tipo === TIPO.CHOZA ? '' : q.nivel ? ` · Nv ${q.nivel}→${q.nivel + 1}` : '', encimaDe = Math.hypot(q.x - p.jugador.x, q.z - p.jugador.z) < 1.05;
    c.globalAlpha = llega || q.cerca ? 1 : 0.78; const bajoBarra = Math.abs(a[0] - W / 2) < 230 * u ? 104 * u : 40 * u, y = Math.max(bajoBarra, encimaDe ? b[1] + 14 * u : a[1]); if (!encimaDe && y > a[1] + 30 * u) { c.globalAlpha = 1; continue; } icono(c, d.moneda, a[0] - 17 * u, y, 10.5 * u); c.textAlign = 'left'; letrero(c, String(falta), a[0] - 3 * u, y + 1, 21 * u, llega ? '#fff' : '#ff9b96'); c.textAlign = 'center'; letrero(c, nombre + (q.estado === DE_PAD.ROTO ? '' : max), b[0], encimaDe ? y + 22 * u : b[1], 14 * u, '#e8ecff', '#1b1238', 800);
    if (encimaDe) letrero(c, explica(q, p), b[0], y + 43 * u, 15 * u, '#ffe9a8', '#1b1238', 800); if (q.pagando && q.ayudan) letrero(c, `+${35 * q.ayudan}% ayuda`, b[0], y + 62 * u, 14 * u, '#8ff0b2'); c.globalAlpha = 1;
  }
  for (const q of p.pads) if (q.nivel && q.tipo === TIPO.MINA) { const seca = p.def.reserva && q.queda <= 0, llena = q.pila >= EDIFICIOS.MINA.tope; if (!seca && !llena && !(p.def.reserva && q.cerca)) continue; const a = en([q.ex, 2.0, q.ez]); if (a) letrero(c, llena ? '¡Llena!' : seca ? 'Agotada' : `Filón: ${q.queda * EDIFICIOS.MINA.produce * q.rica} de oro`, a[0], a[1] + (llena ? Math.sin(t * 6) * 3 : 0), (llena ? 22 : 16) * u, llena ? '#ffd23f' : '#d5d9ea'); }
  for (const m of p.enemigos) { if (m.estado === DE_ENEMIGO.MUERE || (!m.escudo && m.hp >= m.maxHp && m.tipo !== 'GIGANTE')) continue; const E = ENEMIGOS[m.tipo], a = en([m.x, (E.alto || 0) + m.tam * (m.tipo === 'GIGANTE' ? 1.15 : E.vuela ? 0.5 : m.maxEscudo ? 1.3 : 1.05) + 0.25, m.z]); if (a && m.escudo > 0) barraDe(c, a[0], a[1] - 9 * u, 58 * u, 5 * u, m.escudo / m.maxEscudo, '#5cc8ff'); if (a && E.roba) letrero(c, m.botin ? `¡${m.botin}!` : '!', a[0], a[1] - 16 * u, 24 * u, '#ffd23f'); if (a) barraDe(c, a[0], a[1], (m.tipo === 'GIGANTE' ? 120 : m.tipo === 'BRUTO' || m.maxEscudo ? 58 : 34) * u, (m.tipo === 'GIGANTE' ? 11 : 6) * u, m.hp / m.maxHp, '#ff5a5f'); }
  for (const n of fx.numeros) { const k = n.t / n.dura, a = en([n.x, n.y, n.z]); if (!a) continue; const salto = k < 0.18 ? 0.5 + k / 0.18 * 0.75 : Math.max(1, 1.25 - (k - 0.18) * 1.6); c.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1; letrero(c, n.texto, a[0], a[1] - (1 - (1 - k) ** 2) * 58 * n.sube * u, n.tam * salto * u, n.color); } c.globalAlpha = 1;
  const guiado = estado === ESTADO.PLAYING && aviso?.pad ? aviso : null, puntos = []; for (const m of p.enemigos) if (['ACECHA', 'ROBA'].includes(m.estado)) puntos.push([[m.x, 1, m.z], '#ffc93c', '!']); if (guiado) puntos.push([[guiado.pad.x, 0, guiado.pad.z], '#ffc93c', '']); for (let r = 0; r < p.rutas.length; r++) { const lider = p.enemigos.filter((m) => m.ruta === r && m.estado !== DE_ENEMIGO.MUERE).sort((a, b) => b.s - a.s)[0]; if (lider) puntos.push([[lider.x, 0.5, lider.z], '#ff5a5f', '!']); else if (p.est.fase === FASE.ESPERA && p.est.reloj < 8 && p.proxima().caminos[r]) puntos.push([[p.rutas[r][8].x, 0.5, p.rutas[r][8].z], '#ff5a5f', '!']); }
  for (const [q, color, marca] of puntos) { // flechas en el borde hacia lo que no se ve
    const a = en(q); if (!a || (a[0] > 30 && a[0] < W - 30 && a[1] > 30 && a[1] < H - 30)) continue; const cx = W / 2, cy = H / 2, dx = a[0] - cx, dy = a[1] - cy, k = Math.min((W / 2 - 54) / Math.abs(dx || 1), (H / 2 - 110) / Math.abs(dy || 1)), x = cx + dx * k, y = cy + dy * k, ang = Math.atan2(dy, dx), r = (19 + Math.sin(t * 6) * 2) * u;
    c.save(); c.translate(x, y); c.fillStyle = color; c.strokeStyle = '#1b1238'; c.lineWidth = 4; c.rotate(ang); c.beginPath(); c.moveTo(r * 1.65, 0); c.arc(0, 0, r, 0.62, Math.PI * 2 - 0.62); c.closePath(); c.stroke(); c.fill(); c.rotate(-ang); if (marca) letrero(c, marca, 0, 1, 24 * u, '#fff'); c.restore();
  }
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro); const real = antes ? ahora - antes : 16; antes = ahora; if (!partida || cargando || document.hidden || !document.hasFocus() && cuadros > 90 && !window.__prueba || (pausado && estado === ESTADO.PLAYING)) return; if (real < 1500) vigilar(real);
  const dt = Math.min(real / 1000, DT_MAX), jugando = estado === ESTADO.PLAYING; t += dt;
  if (jugando) { const veces = Math.ceil(dt / PASO_MAX), m = mando(); for (let i = 0; i < veces && (partida.est.fase === FASE.ESPERA || partida.est.fase === FASE.OLEADA); i++) partida.avanzar(dt / veces, m); if (acabo > 0) partida.jugador.anda *= 0.9; for (const a of partida.avisos.splice(0)) OIR[a.tipo]?.(a); hud(); if (acabo > 0 && (acabo -= dt) <= 0) { acabo = 0; terminar(partida.est.fase === FASE.GANADO); } }
  fx.avanzar(dt); pintar(dt);
}
(async () => {
  medir(); dibujarSonido(); const barra = $('barra').firstElementChild;
  try { mundo = await crearMundo(gl, modelos, nombres, { calidad: CALIDAD, otras: [FUENTES_CHISPA], alAvanzar: (k) => { barra.style.transform = `scaleX(${k})`; } }); chispa = crearChispa(gl); vista = crearVista(modelos); medir(); await preparar(0); } catch (e) { $('carga-texto').textContent = 'No se pudo arrancar: ' + e.message.slice(0, 300); throw e; }
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); location.reload(); }); estado = ESTADO.TITLE; pantallas(); requestAnimationFrame(cuadro);
})();
// Para las pruebas automáticas y para curiosear desde la consola.
window.juego = { get mundo() { return mundo; }, empezar, pausar, pintar, ver: () => ({ estado, pausado, fps: medidas.fps, escala, escalon, dibujado, lienzo: [lienzo.width, lienzo.height], est: partida && { ...partida.est, def: undefined }, jugador: partida?.jugador, trabajadores: partida?.trabajadores.length, enemigos: partida?.enemigos.length }), get partida() { return partida; }, get camara() { return ultimaCamara; } };
