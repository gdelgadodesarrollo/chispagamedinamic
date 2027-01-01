import { idioma } from './idioma.js';
import { DEMO,XP,LIMITE,abrirExpediciones,crearLocal,local,acreditar,guia as guiaLocal,mandos,navegar,leer } from './expediciones.js';
import { PORTADA, presentar, constelacion } from './portada.js';
import { movimientoRed, RITMO_RED } from './movimiento-red.js';
import { crearGuiaVoz } from './guia-voz.js';
// GameLoop & UIController: estados, cámara, entrada, interfaz y el reparto de lo que pasa en el núcleo a imagen y sonido.
import { crearContexto } from '../motor/comun/gl.js';
import { m4 } from '../motor/comun/mat.js';
import { crearModelos } from '../motor/escena/render/modelos.js';
import { crearLista, MALLA } from '../motor/escena/render/piezas.js';
import { crearPincel } from '../motor/escena/render/espacio/fuegos.js';
import { crearMundo } from './mundo.js';
import { crearChispa, FUENTES_CHISPA } from './chispa.js';
import { crearPartida, FASE, DE_ENEMIGO, DE_PAD } from './nucleo.js';
import { NOMBRES as OBRAS_INICIO, desafioDeZona, ajustarOferta, DESAFIOS, DESDE, ESTILOS, preferencias, guardarPreferencias, prepararViaje, conservar } from './preparativos.js';
import { abrirPreparativos } from './taller-inicial.js';
import { seguirPlano } from './plano.js';
import { AFINADO, NIVELES, TIPO, MONEDA, EDIFICIOS, ENEMIGOS, DIFICULTAD, PODER, RAMAS, CARTAS, METEORO, RITMOS } from './niveles.js';
import { PRIMERO, REGLAS, TALLER, TODOS, VIAJE, ZONAS, rotulo } from './viaje.js';
import { crearMemoria } from './memoria.js';
import { abrirAlmacen, MODO } from './almacen.js';
import { cuantizar, PASO } from './ordenes.js';
import { grabar } from './repeticion.js';
import { crearAvance } from './avance.js';
import { nombreDe, explica, guia, consejo, consejos, anuncio, parte } from './consejos.js';
import { mapaDe } from './mapa.js';
import { crearVista, COLOR, DE_PODER, FIESTA, JUNTO, TRAJE } from './vista.js';
import { afinarLetras, crearEfectos, aPantalla, letrero, barraDe, icono } from './efectos.js';
import { crearSonido } from './sonido.js';
import { ALTO_MUNECO, muneco } from './muneco.js';
import { bocadillo, crearBocadillos, enPequeno, portadores, disfraz, enrojecer, estandarte, nombreDe as nombreJefe } from './disfraz.js';
import { crearVistaViva, esBicho } from './vista-viva.js';
import { ASALTOS } from './asaltos.js';
import { CIVILIZACIONES, EDADES, edadDe } from './civilizaciones.js';
import { TACTICAS, conMemoria, saludo } from './nemesis.js';
import { crearPronostico } from './pronostico.js';
import { crearPanel, NOMBRE_HEROE } from './panel.js';
import { apuntarMuseo, dibujarHogar, MASCOTAS, obrero, recorrido, TRAJES } from './hogar.js';
import { crearRed } from './red.js';
import { crearEnLinea } from './en-linea.js';
import { crearRanking } from './ranking.js';
import { crearSeguidor } from './seguidor.js';
import { SABOTAJES } from './versus.js';
import { crearSalon } from './salon-vista.js';
import { CATEGORIAS, medir as medirMarca, records } from './salon.js';
import { abrirRama, cerrarRescate, exportarReto, fantasma, importarReto, prepararRescate, revisarRescate, verRescate } from './rescate.js';
import { reproducir, revisar } from './repeticion.js';
import { EN } from './estrella.js';
import { DE_FUSION } from './vista-viva.js';
import { RECETAS } from './fusiones.js';
import { CONSEJO_JEFE } from './jefes.js';
import { JEFES_DE, MODO as JUEGO, OFERTAS, RESPUESTAS, SUCESOS, estiloDe, pronosticar, tendencia } from './escenarios.js';
import { TACTIL, alTocar, aPantallaCompleta, crearPalanca, sinTeclas } from './tactil.js';
import { instalar, prepararInstalacion, sePuedeInstalar } from './instalar.js';
import { PREMIO_OBJETIVO, cobroDe, objetivoDe } from './objetivos.js';
import { GRAFICOS, calidadDe, modoDe } from './graficos.js';
import MODELOS from './modelos-usados.js';

const ESTADO = Object.freeze({ CARGA: 'CARGA', TITLE: 'TITLE', PLAYING: 'PLAYING', LEVEL_CLEAR: 'LEVEL_CLEAR', GAME_OVER: 'GAME_OVER', VICTORY: 'VICTORY' });
const CAMARA = Object.freeze({ inclina: 0.93, campo: 0.72, sigue: 5.5, adelanta: 1.1 }), DT_MAX = 0.05;
let calidad = TACTIL ? 'movil' : 'alta', MODO_G = modoDe(calidad, TACTIL); // se decide al arrancar, cuando ya se han leído las opciones
const PACIENCIA = TACTIL ? 8 : 1, CERCA = TACTIL ? 0.9 : 1; // un móvil va a 60 como mucho: se prueba a subir con más calma
const $ = (id) => document.getElementById(id), lienzo = $('lienzo'), encima = $('encima'), c2 = encima.getContext('2d'), gl = crearContexto(lienzo);
const modelos = crearModelos({ traer: async (n) => ({ default: MODELOS[n] }) }), nombres = Object.keys(MODELOS).filter((n) => n !== 'paneles'), sonido = crearSonido(), fx = crearEfectos(); let memoria = null;
// `propia`: lo guardado en el navegador es de esta partida. `aviso`: el consejo que se enseña ahora. `anunciada`: lo que se dijo de la oleada que llega.
let pilotoInicio = null;
let propia = false, puesto = -1, aviso = null, avisoFin = 0, calla = {}, anunciada = null, abreFlanco = false, pestana = PORTADA, elegido = -1;
/** Qué héroe se maneja, y el papel de la partida cuando no es una normal: { tipo: 'VER' | 'RESCATE', … }. */
let soy = 0, papel = null, final = null; const yo = (p = partida) => p.jugadores[soy], viendo = () => papel?.tipo === 'VER', enRed = () => papel?.tipo === 'RED', oficial = () => papel?.tipo === 'RETO';
let viva = null, modo = JUEGO.VIAJE, condiciones = null, estado = ESTADO.CARGA, pausado = false, partida = null, mundo = null, chispa = null, vista = null, cargando = false, t = 0, antes = 0, acabo = 0, resto = 0, escala = TACTIL ? 0.95 : 1, mitad = false, escalon = TACTIL ? 2 : 0, cuadros = 0, W = 1, H = 1, dpr = 1;
const cam = { x: 0, z: 6, dist: 16, tiembla: 0, golpe: 0, giro: 0 }, teclas = new Set(), medidas = { suma: 0, n: 0, fps: 0, lentos: 0 }; let empezada = 0,  ultimaCamara = null, dibujado = {};

// ------------------------------------------------------------------ tamaño: si el equipo no llega, baja la resolución, nunca la fluidez
function medir() { W = innerWidth; H = innerHeight; const z = TACTIL ? Math.min(1.25, Math.max(0.62, H / 540)) : Math.min(1.5, Math.max(0.85, H / 1000)); $('hud').style.zoom = z; document.body.style.setProperty('--zh', z); document.body.style.setProperty('--z', TACTIL ? Math.min(1.25, Math.max(0.68, Math.min(H / 480, W / 900))) : 1); const depie = TACTIL && H > W; ver('gira', depie); if (depie) pausar(true); dpr = Math.min(devicePixelRatio || 1, calidad === 'basica' ? 1.5 : 2); const pide = W * H * dpr * dpr, k = Math.min(1, Math.sqrt(MODO_G.pixeles / pide)) * escala, w = Math.max(320, Math.round(W * dpr * k)), h = Math.max(200, Math.round(H * dpr * k)); if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; } const a = Math.round(W * dpr), b = Math.round(H * dpr); if (encima.width !== a || encima.height !== b) { encima.width = a; encima.height = b; } }
addEventListener('resize', medir);
function fijarEscalon(k) { escalon = Math.max(0, Math.min(MODO_G.escalones.length - 1, k)); escala = MODO_G.escalones[escalon].escala; medidas.lentos = medidas.suma = medidas.n = 0; medidas.salta = 6; medir(); }
const elige = () => opcion('graficos', GRAFICOS.AUTO);
/** Esta gráfica no llega ni recortando: la próxima vez se arranca en ligeros. Va con su nombre, por si cambia de equipo. */
function apuntarFloja() { const g = GRAFICA || 'sin nombre'; if (memoria.ajustes.floja === g) return; memoria.ajustar({ floja: g }); cartel(TACTIL ? 'Tu teléfono va justo' : 'Tu gráfica va justa', 'La próxima vez que abras el juego irá en gráficos ligeros'); }
/** Marca que se está cargando. Si la próxima vez sigue puesta, el teléfono cerró el juego a medias (suele ser falta de memoria) y toca lo básico. Salir o cambiar de aplicación la quita: eso no es un fallo. */
const CARGANDO = 'refugio-cargando', marcaCarga = { hay() { try { return !!localStorage.getItem(CARGANDO); } catch { return false; } }, pon() { try { localStorage.setItem(CARGANDO, '1'); } catch { /* sin permiso para guardar */ } }, quita() { try { localStorage.removeItem(CARGANDO); } catch { /* igual */ } } };
function vigilar(ms) { // los primeros cuadros tras un cambio no cuentan; si va muy mal, baja dos de golpe
  if (medidas.salta > 0) { medidas.salta--; return; } medidas.suma += ms; if (++medidas.n < 24 && medidas.suma < 700) return; const media = medidas.suma / medidas.n; medidas.fps = 1000 / media; medidas.suma = medidas.n = 0;
  const limite = mitad ? 38 : 18.5, sobra = mitad ? 35 : TACTIL ? 17.4 : 12.5;
  if (media > limite) {
    medidas.bien = 0; if (++medidas.lentos < 2 && media < limite * 1.6) return; medidas.fallo = { k: escalon, veces: medidas.fallo?.k === escalon ? medidas.fallo.veces + 1 : 1 };
    // un móvil que no llega a 60 ni recortando: 30 fijos y con mejor imagen, que se ven más suaves que 45 a tirones
    if (!mitad && escalon >= MODO_G.mitad) { mitad = true; medidas.fallo = null; return fijarEscalon(2); }
    if ((calidad === 'alta' && escalon >= 3 || calidad === 'movil' && mitad && escalon >= 4) && elige() === GRAFICOS.AUTO) apuntarFloja();
    return fijarEscalon(escalon + (!TACTIL && media > 45 ? 2 : 1));
  }
  medidas.lentos = 0; const espera = medidas.fallo?.k === escalon - 1 ? 12 * PACIENCIA * medidas.fallo.veces ** 2 : 5 * PACIENCIA; // donde ya falló, tarda cada vez más en volver a probar
  if (escalon > 0 && media < sobra) { if (++medidas.bien > espera) { medidas.bien = 0; fijarEscalon(escalon - 1); } } else medidas.bien = 0;
}

// ------------------------------------------------------------------ interfaz
const ver = (id, si) => $(id).classList.toggle('oculto', !si), escrito = {}; const poner = (id, texto) => { if (escrito[id] !== texto) { escrito[id] = texto; $(id).textContent = texto; } };
const animar = (id, clase) => { const e = $(id); e.classList.remove(clase); void e.offsetWidth; e.classList.add(clase); };
function cartel(texto, menor = '', jefe = false) { const e = $('cartel'); e.classList.toggle('jefe', jefe); e.textContent = texto; if (menor) { const s = document.createElement('small'); s.textContent = menor; e.append(s); } animar('cartel', 'va'); }
function pantallas() {
  $('guia-local').textContent='';
  const plano = $('b-plano');
  plano.hidden = !(pausado && !papel && partida?.est.plano?.length);
  if (!plano.hidden) {
    plano.textContent = 'Guardar inicio (' + partida.est.plano.length + ')';
    plano.onclick = () => {
      if (guardarPreferencias(memoria,{...preferencias(memoria), ruta:partida.est.plano, automatico:true})) {
        plano.textContent = 'Plano guardado · Activo';
        pilotoInicio = null;
      }
    };
  }
  linea.presencia();
  if (pausado || cargando || estado !== ESTADO.PLAYING) narrador.parar();
  actualizarGuia();
 if (estado !== ESTADO.PLAYING || pausado) dibujarMenu(); ver('inicio', estado === ESTADO.TITLE && !cargando); ver('hud', estado === ESTADO.PLAYING); ver('pausa', estado === ESTADO.PLAYING && pausado); ver('fin', [ESTADO.LEVEL_CLEAR, ESTADO.GAME_OVER, ESTADO.VICTORY].includes(estado)); ver('carga', estado === ESTADO.CARGA || cargando); ver('cartas', !pausado && !cargando && hayCartas()); document.body.classList.toggle('viendo', viendo()); if (estado !== ESTADO.TITLE) ver('historial', false); document.body.classList.toggle('jugando', estado === ESTADO.PLAYING && !pausado && !cargando && !hayCartas() && !viendo()); }
const hayCartas = () => estado === ESTADO.PLAYING && !!partida?.est.cartas && !viendo();
function dibujarCartas() {
  const e = partida.est, caja = $('c-lista');
  caja.textContent = '';
  $('c-texto').textContent = e.fase === FASE.OLEADA
    ? `Invasión en curso · Oleada ${e.oleada} de ${partida.totalOleadas()}. Elige una mejora para seguir defendiendo.`
    : `Oleada ${e.oleada} superada. La siguiente será un poco más dura.`;
  caja.style.gridTemplateColumns = `repeat(${e.cartas.length},1fr)`; e.cartas.forEach((k, i) => { const b = document.createElement('button'), n = e.mejoras[k] || 0; b.className = 'carta'; b.innerHTML = `<b>${CARTAS[k].nombre}</b><span>${CARTAS[k].texto.replace(' %', '\u00a0%')}</span><small>${n ? `Ya tienes ${n} · ` : ''}${TACTIL ? '' : `tecla ${i + 1}`}</small>`; b.onclick = () => tomarCarta(i); caja.append(b); }); pantallas();
}
function tomarCarta(i) { if (!hayCartas() || pausado && !enRed()) return; if (enRed()) { pedir('CARTA', [i]); $('c-texto').textContent = 'Elegida. Un momento…'; return; } partida.ordenar('CARTA', [i], soy); partida.atender(); if (hayCartas()) return; delete escrito.ola; apuntarPunto(); pantallas(); }
function apuntarPunto() { if (papel) return; if (!propia) memoria.olvidar(); propia = true; memoria.punto(partida.guardar(), partida.registro); }
function dibujarHistorial() {
  const L = memoria.historial().slice(-24).reverse(), puede = (r) => !!memoria.repeticion(r.id); $('h-lista').innerHTML = L.length ? `<table><tr><th>Día</th><th>Nivel</th><th>Resultado</th><th>Oleada</th><th>Minutos</th><th>Bajas</th><th>Oro sin gastar</th><th></th></tr>${L.map((r) => `<tr><td>${new Date(r.dia).toLocaleDateString('es')}</td><td>${TODOS[r.nivel - 1] ? rotulo(TODOS[r.nivel - 1]) : r.nivel} · ${DIFICULTAD[r.dificultad].nombre}</td><td>${r.rescate ? (r.gana ? 'Rescate' : 'Rescate fallido') : r.gana ? '★'.repeat(r.estrellas) : r.sinFin ? 'Sin fin' : 'Derrota'}</td><td>${r.oleada}</td><td>${r.minutos}</td><td>${r.bajas}</td><td>${r.oro}</td><td>${puede(r) ? `<button class="otro mini" data-ver="${r.id}">Ver</button>${r.gana || r.sinFin ? '' : `<button class="otro mini" data-rescata="${r.id}">Rescatar</button><button class="otro mini" data-saca="${r.id}">Compartir</button>`}` : ''}</td></tr>`).join('')}</table>` : '<p class="sub">Aún no hay partidas acabadas. Se apuntan desde esta versión.</p>'; for (const [k, f] of [['ver', (r) => verPartida(r)], ['rescata', (r) => rescatar(r)], ['saca', (r) => bajar(exportarReto(r), 'refugio-reto.json')]]) for (const b of $('h-lista').querySelectorAll(`[data-${k}]`)) b.onclick = () => f(memoria.repeticion(b.dataset[k])); ver('historial', true);
}
function dibujarSonido() { $('b-sonido').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff" stroke-linejoin="round"/>${sonido.mudo() ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9q2 3 0 6M19.500 6.500q4 5.500 0 11"/>'}</svg>`; }
const estrellasDe = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const CRISTAL = '<svg class="cristal" viewBox="0 0 24 24"><path d="M12 1l7 8-7 14L5 9z" fill="#8f7bff"/><path d="M12 1l3 8-3 14L9 9z" fill="#d9d0ff"/></svg>';
/** Un nivel ya abierto con unas condiciones que solo salen hoy: sale de la fecha, sin internet. */
function retoDeHoy() { const h = new Date(), dia = h.getFullYear() * 372 + h.getMonth() * 31 + h.getDate(), abiertos = memoria.siguiente() - PRIMERO + 1, i = PRIMERO + dia * 7 % abiertos, escenario = pronosticar(TODOS[i], { semilla: dia }); verPronostico(i, { con: { semilla: dia, dificultad: memoria.dificultad(), escenario: conMemoria(escenario, memoria.historial()) } }); }
const minuscula = (s) => s[0].toLowerCase() + s.slice(1);
/** ¿Se cobró ya el objetivo extra de ese nivel? */
const logrado = (i) => memoria.cobrado(cobroDe(i));
/** El objetivo que cuenta en esa partida: solo jugando el viaje normal, sin ayuda, y si falta por conseguir. */
const objetivoEn = (p) => (p.jugadores.length === 1 && !viendo() && !oficial() && !p.est.sinFin && p.escenario && (p.escenario.modo || JUEGO.VIAJE) === JUEGO.VIAJE && !logrado(p.est.indice) ? objetivoDe(p.est.indice) : null);
/** El mapa del viaje, de 20 en 20: paradas en un camino que va y vuelve. Se elige una y abajo se ve qué tiene de especial. */
let ampliarZona = false;
function dibujarViaje(dif) {
  if (elegido < PRIMERO) elegido = memoria.siguiente(); const caja = $('mapa'), tramo = Math.floor((elegido - PRIMERO) / 20), base = tramo * 20, sitio = (m) => { const n = m - base, fila = n < 10 ? 0 : 1, c = fila ? 19 - n : n; return [5 + c * 10, (fila ? 74 : 26) + Math.sin(c * 1.15 + fila * 2) * 8]; }; caja.textContent = '';
  const hasta = memoria.siguiente() - PRIMERO, P = VIAJE.map((_, n) => sitio(n)), camino = (a, b) => P.slice(base + a, base + b + 1).map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(''); caja.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${camino(0, 19)}" class="ruta"/><path d="${camino(0, Math.min(19, Math.max(0, hasta - base)))}" class="ruta hecha"/></svg>`;
  if (VIAJE.length > 20) for (const [v, t, x] of [[-1, '◀', 'left:-6px'], [1, '▶', 'right:-6px']]) { const q = tramo + v; if (q < 0 || q * 20 >= VIAJE.length) continue; const b = document.createElement('button'); b.className = 'tramo'; b.dataset.tramo = q; b.style.cssText = x; b.textContent = t; b.setAttribute('aria-label', `Niveles ${q * 20 + 1} a ${q * 20 + 20}`); b.title = `Niveles ${q * 20 + 1} a ${q * 20 + 20}`; b.onclick = () => { elegido = PRIMERO + q * 20; dibujarMenu(); }; caja.append(b); }
  for (let k = 0; k < 4; k++) {
    const [nombre, color] = ZONAS[tramo * 4 + k], zona = document.createElement('span');
    zona.className = 'orbita';
    zona.style.left = [10,28,72,90][k] + '%';
    zona.style.color = color;
    zona.textContent = (memoria.ganado(PRIMERO + base + k * 5 + 4) ? '✦ ' : '') + nombre;
    caja.append(zona);
  }
  VIAJE.forEach((d, n) => { if (Math.floor(n / 20) !== tramo) return; const i = PRIMERO + n, abierto = memoria.abierto(i), b = document.createElement('button'); b.className = `nodo${d.pico ? ' pico' : ''}${abierto ? '' : ' cerrado'}${i === elegido ? ' si' : ''}${n === hasta && !memoria.ganado(i) ? ' toca' : ''}`; b.style.cssText = `left:${P[n][0]}%;top:${P[n][1]}%;--z:${ZONAS[n / 5 | 0][1]}`; b.dataset.nivel = d.viaje; b.setAttribute('aria-label', `${d.viaje}. ${d.nombre}`); b.innerHTML = `${d.viaje}<i>${abierto ? estrellasDe(memoria.estrellas(i, dif)) : ''}</i>`; b.onclick = () => { elegido = i; dibujarMenu(); }; b.ondblclick = () => abierto && verPronostico(i, { modo }); caja.append(b); });
  const d = TODOS[elegido], abierto = memoria.abierto(elegido), f = $('ficha'); f.innerHTML = `<div><em style="color:${ZONAS[(d.viaje - 1) / 5 | 0][1]}">${ZONAS[(d.viaje - 1) / 5 | 0][0]} · nivel ${d.viaje}${d.pico ? ' · pico de dificultad' : ''}</em><b>${d.nombre}</b><span><strong>${REGLAS[d.regla].nombre}.</strong> ${REGLAS[d.regla].texto} · ${d.oleadas.length} oleadas</span><span class="meta${logrado(elegido) ? ' si' : ''}">${logrado(elegido) ? '✓ Objetivo extra conseguido' : `◎ Objetivo extra (+${PREMIO_OBJETIVO}): ${minuscula(objetivoDe(elegido).texto)}`}</span></div>`;
  const b = document.createElement('button'); b.className = abierto ? 'grande' : 'otro'; b.id = 'b-viaje'; b.textContent = abierto ? 'Jugar' : `Gana antes el ${d.viaje - 1}`; b.disabled = !abierto; b.onclick = () => verPronostico(elegido, { modo }); const hecho = memoria.ganado(elegido); if (!hecho) modo = JUEGO.VIAJE; if (hecho) { const c = document.createElement('div'); c.className = 'dificultad modos'; for (const [k, nombre] of [[JUEGO.VIAJE, 'Normal'], [JUEGO.RELAMPAGO, 'Relámpago'], [JUEGO.JEFE, 'Reto de jefe']]) { const q = document.createElement('button'); q.textContent = nombre; q.dataset.modo = k; q.className = k === modo ? 'si' : ''; q.onclick = () => { modo = k; dibujarMenu(); }; c.append(q); } f.append(c); } if (memoria.siguiente() > PRIMERO + 2) { const r = document.createElement('button'); r.className = 'otro'; r.id = 'b-hoy'; r.textContent = 'Reto de hoy'; r.onclick = retoDeHoy; f.append(r); } f.append(b);
  constelacion(caja, elegido, ampliarZona, valor => { ampliarZona = valor; dibujarMenu(); });
}
function dibujarTaller() {
  const boton = $('b-preparativos'), n = TODOS[memoria.siguiente()].viaje;
  boton.disabled = n < DESDE;
  boton.textContent = boton.disabled ? 'Preparativos · Viaje ' + DESDE : 'Preparativos · ' + ESTILOS[preferencias(memoria).estilo];
  boton.onclick = () => abrirPreparativos(memoria,n,dibujarTaller);
  const caja = $('estante'); caja.textContent = ''; const GRUPO = { q: 'Habilidad', rama: 'Torre nueva', talisman: 'Talismán' };
  for (const [k, q] of Object.entries(TALLER)) { const tiene = memoria.tiene(k), puesto = q.tipo === 'rama' ? tiene : memoria.puesto(k), b = document.createElement('button'); b.className = `nivel${puesto ? ' puesto' : ''}`; b.dataset.taller = k; b.disabled = !tiene && memoria.cristales() < q.precio; b.innerHTML = `<em>${GRUPO[q.tipo]}</em><b>${q.nombre}</b><span>${sinTeclas(q.texto)}</span><u>${tiene ? (q.tipo === 'rama' ? 'Ya es tuya' : puesto ? 'Puesto' : 'Poner') : `${CRISTAL} ${q.precio}`}</u>`; b.onclick = () => { if (tiene) memoria.equipar(k); else if (memoria.comprar(k)) { sonido.efecto('ACORDE_ASCENDENTE', 0.8); linea.poner(); } dibujarMenu(); }; caja.append(b); }
}
const GRAFICA = (() => { try { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).slice(0, 70); } catch { return ''; } })();
function dibujarMenu() {
  const portada = pestana === PORTADA;
  $('inicio').classList.toggle('en-portada', portada);
  $('portada').hidden = !portada;
  if (portada && estado === ESTADO.TITLE && !cargando) {
    presentar(memoria, i => verPronostico(i, {modo:JUEGO.VIAJE}), rescatar);
    for (const [id, destino] of Object.entries({'mi-hogar':'hogar','a-juntos':'juntos','a-viaje':'viaje','a-taller':'taller','a-mas':'clasicos'})) {
      $(id).onclick = () => { elegido = -1; pestana = destino; dibujarMenu(); };
    }
    $('a-juntos').hidden = $('t-juntos').classList.contains('oculto');
    if(DEMO){
      $('destino').textContent='Demo · 1–5';
      $('salir-viaje').onclick=()=>$('a-expediciones').click();
    }
    $('a-archivo').onclick = () => $('b-historial').click();
    $('a-opciones').onclick = () => document.querySelector('#inicio [data-opciones]').click();
  }
  $('a-portada').onclick = () => { pestana = PORTADA; dibujarMenu(); };
  linea.presencia();
  $('v-cristales').innerHTML = `${CRISTAL} ${memoria.cristales()}`; for (const b of document.querySelectorAll('[data-pestana]')) { b.classList.toggle('si', b.dataset.pestana === pestana); b.onclick = () => { pestana = b.dataset.pestana; dibujarMenu(); }; $('p-' + b.dataset.pestana).style.display = b.dataset.pestana === pestana ? '' : 'none'; }
  dibujarViaje(memoria.dificultad()); dibujarTaller(); if (pestana === 'salon' && estado === ESTADO.TITLE) salon.dibujar(elegido); if (pestana === 'hogar' && estado === ESTADO.TITLE) dibujarHogar(memoria, (que) => { if (que) sonido.efecto('ACORDE_ASCENDENTE', 0.8); vestir(); dibujarMenu(); linea.poner(); }); if (pestana === 'juntos' && estado === ESTADO.TITLE && !cargando) linea.dibujar(); if (pestana === 'ranking' && estado === ESTADO.TITLE && !cargando) ranking.abrir(); if (partida && estado === ESTADO.PLAYING) { const R = reglaDe(partida); $('p-regla').textContent = R.nombre ? `${R.nombre}: ${R.texto}` : ''; if (TACTIL) $('p-equipo').textContent = `${Math.round(medidas.fps || 0)} FPS${mitad ? ' (fijado a 30)' : ''} · calidad ${MODO_G.escalones.length - escalon}/${MODO_G.escalones.length} (${calidad}) · ${lienzo.width}×${lienzo.height} · ${GRAFICA}`; }
  const dif = memoria.dificultad(), record = memoria.record(dif), boton = (caja, clase, html, f) => { const b = document.createElement('button'); b.className = clase; b.innerHTML = html; b.onclick = f; caja.append(b); };
  for (const caja of document.querySelectorAll('[data-dificultad]')) { caja.textContent = ''; for (const [k, d] of Object.entries(DIFICULTAD)) boton(caja, k === dif ? 'si' : '', d.nombre, () => { memoria.elegir(k); dibujarMenu(); }); if (DIFICULTAD[dif].nota) { const s = document.createElement('small'); s.textContent = DIFICULTAD[dif].nota; caja.append(s); } }
  for (const caja of document.querySelectorAll('[data-niveles]')) { caja.textContent = ''; NIVELES.forEach((n, i) => boton(caja, 'nivel', `<em>NIVEL ${n.id} · ${n.oleadas.length} oleadas</em><b>${n.nombre}</b><span>${n.lema}</span><i>${estrellasDe(memoria.estrellas(i, dif))}</i>${record && i === NIVELES.length - 1 ? `<span>Récord sin fin: ${record}</span>` : ''}`, () => empezar(i))); }
  const q = memoria.pendiente(), b = $('b-continuar'), jugada = estado === ESTADO.PLAYING ? partida : null, suya = papel ? null : jugada ? jugada.est.dificultad : q?.guardado.dificultad;
  for (const caja of document.querySelectorAll('[data-partida]')) { caja.textContent = ''; caja.parentNode.style.display = suya ? '' : 'none'; if (suya) for (const [k, d] of Object.entries(DIFICULTAD)) boton(caja, k === suya ? 'si' : '', d.nombre, () => { if (jugada) { jugada.ordenar('DIFICULTAD', [k]); jugada.atender(); delete escrito.ola; if (propia) memoria.cambiar(k); hud(); } else memoria.cambiar(k); dibujarMenu(); }); }
  ver('b-continuar', !!q); b.style.display = q ? '' : 'none'; if (q) { const g = q.guardado; b.textContent = `${q.perdida ? 'Volver a intentarlo' : 'Continuar'}: ${TODOS[g.indice].nombre}, oleada ${g.est.oleada + 1} (${DIFICULTAD[g.dificultad].nombre})`; b.onclick = () => volverA(g, q.perdida); }
}
const verRitmo = () => { $('b-ritmo').textContent = `×${String(memoria.ritmo()).replace('.', ',')}`; }, cambiarRitmo = () => { if (!memoria) return; memoria.ponerRitmo(RITMOS[(RITMOS.indexOf(memoria.ritmo()) + 1) % RITMOS.length]); verRitmo(); };
const ramasDe = (q) => Object.entries(RAMAS[q.tipo]).filter(([k, r]) => r.nombre && (!r.compra || partida.est.equipo.ramas?.includes(k)) && (!r.civ || partida.defensas.includes(k))), NOMBRE_Q = { METEORO: 'meteoro', TORRETA: 'torreta', CONGELA: 'ventisca' };
function hud() {
  const e = partida.est, p = partida; const J = yo(p); for (const q of ['oro', 'comida']) poner('v-' + q, String(Math.floor(p.saldo(J, q) + 1e-6))); poner('v-ritmo', e.ritmo >= 1 ? `+${Math.round(e.ritmo)}/min` : ''); poner('v-gente', `${p.trabajadores.length}/${e.def.topeTrabajadores}${e.cuadrilla ? ` ★${e.cuadrilla}` : ''}`);
  const total = e.sinFin ? '∞' : p.totalOleadas(), n = Math.max(1, e.fase === FASE.ESPERA ? e.oleada + 1 : e.oleada); poner('titulo-ola', `${rotulo(e.def)} · ${DIFICULTAD[e.dificultad].nombre} · ${e.fase === FASE.ESPERA ? 'Próxima oleada' : 'Oleada'} ${n}${e.asalto?.k === 'CONQUISTA' ? '' : `/${total}`}${e.fase === FASE.OLEADA ? (e.asalto?.k === 'INVASION' && n < total ? ` · más en ${Math.max(0, Math.ceil(e.asalto.prox - e.reloj))} s` : e.asalto?.k === 'CONQUISTA' ? ` · 🚩 ${e.asalto.caidos}/${e.asalto.hay}` : ` · quedan ${p.quedan()}`) : ''}`);
  const k = p.castillo.hp / p.castillo.maxHp, v = $('vida'); if (Math.abs((escrito.vida ?? -1) - k) > 0.001) { escrito.vida = k; v.firstElementChild.style.transform = `scaleX(${k})`; v.lastElementChild.textContent = `Refugio ${Math.ceil(p.castillo.hp)} / ${p.castillo.maxHp}`; v.classList.toggle('baja', k < 0.35); }
  const espera = e.fase === FASE.ESPERA, s = Math.max(0, Math.ceil(e.reloj)); ver('siguiente', espera); if (espera && !e.vs && escrito.sig !== s) { escrito.sig = s; $('siguiente').innerHTML = `Siguiente oleada<small>llega en ${s} s · adelantar: +${Math.ceil(s * 1.2)} oro${TACTIL ? '' : ' · Espacio'}</small>`; }
  if (espera && escrito.ola !== e.oleada) { escrito.ola = e.oleada; const a = anunciada = anuncio(p); const O = p.mente?.orden(), Q = O?.n === a.n ? TACTICAS[O.k] : null, edad = p.bando ? edadDe(a.n) : 0; $('ola').innerHTML = `<h3>PRÓXIMA OLEADA${a.estilo ? ` · <em>${a.estilo}</em>` : ''}</h3>` + (p.bando ? `<p class="civ" style="--c:${CIVILIZACIONES[p.bando].color}">${CIVILIZACIONES[p.bando].icono} ${CIVILIZACIONES[p.bando].nombre}<small>${EDADES[edad].nombre}: ${EDADES[edad].texto}</small></p>` : '') + (Q ? `<p class="nem">${Q.icono} Némesis prueba: ${Q.nombre}<small>«${Q.dice}» → ${Q.haz}</small></p>` : '') + a.mutaciones.map((m) => `<p class="n">${m.nombre}<small>${m.texto}</small></p>`).join('') + a.que.map(([tipo, texto, nuevo]) => `<p class="${nuevo && ENEMIGOS[tipo].pista ? 'n' : ''}">${texto}${nuevo && ENEMIGOS[tipo].pista ? `<small>¡Nuevo! ${ENEMIGOS[tipo].pista}</small>` : ''}</p>`).join('') + (a.por ? `<small>${a.por}</small>` : ''); } ver('ola', espera);
  const r = p.regla, cielo = r.nombre && e.def.regla !== 'CALMA' ? `<span class="regla">${reglaDe(p).nombre}${r.tormenta && !espera ? ` · apagón en ${Math.max(0, Math.ceil(e.cielo))} s` : ''}</span>` : ''; const efectos = cielo + ['RAYO', 'BOTAS', 'FESTIN'].filter((k) => e[k.toLowerCase()] > 0).map((k) => `<span>${PODER[k]?.nombre || 'Festín'} · ${Math.ceil(e[k.toLowerCase()])} s</span>`).join(''); if (escrito.efectos !== efectos) { escrito.efectos = efectos; $('efectos').innerHTML = efectos; }
  for (const [id, tecla, nombre, queda, tope] of [['pulso', 'E', J.quien === 'IRIA' ? 'amparo' : 'pulso', J.pulso, e.pulsoMax], ['meteoro', 'Q', NOMBRE_Q[e.equipo.q], J.meteoro, e.meteoroMax]]) { const carga = Math.ceil(queda * 10); if (escrito[id] === carga) continue; escrito[id] = carga; const b = $('b-' + id); b.style.setProperty('--k', 1 - queda / tope); b.classList.toggle('lista', !carga); $('v-' + id).innerHTML = carga ? String(Math.ceil(queda)) : TACTIL ? `<small>${nombre}</small>` : `${tecla}<small>${nombre}</small>`; } ver('b-meteoro', p.castillo.nivel > 0);
  const el = J.eligiendo >= 0 && !viendo() ? p.pads[J.eligiendo] : null; ver('ramas', !!el); if (escrito.rama !== (el ? el.id : -1)) { escrito.rama = el ? el.id : -1; const caja = $('ramas'); caja.textContent = ''; document.body.classList.toggle('muchas', !!el && ramasDe(el).length > 3); if (el) ramasDe(el).forEach(([k, r], i) => { const b = document.createElement('button'); b.className = 'rama'; b.innerHTML = `<b>${TACTIL ? '' : `${i + 1} · `}${r.nombre}</b>${r.texto}${r.bueno ? `<u>Fuerte: ${r.bueno}</u><s>Floja: ${r.malo}</s>` : ''}`; alTocar(b, () => pedir('RAMA', [el.id, k])); caja.append(b); }); }
  hudRed(); panel.dibujar(p); ver('eclipse', e.suceso?.cual === 'ECLIPSE' && e.suceso.fase === 'ACTIVO'); elegirAviso(); ver('pista', !!aviso && !el && !panel.mira() && !e.trato); if (aviso) poner('pista', sinTeclas(aviso.texto)); if (!papel && estado === ESTADO.PLAYING && !pausado && !cargando && !document.hidden && guiaActiva() && !sonido.mudo()) {
    const mover = TACTIL ? 'Arrastra el dedo para moverte.' : 'Muévete con las flechas del teclado.';
    const pista = aviso && sinTeclas(aviso.texto);
    if (hayCartas()) narrador.decir('cartas', 'Elige una carta para mejorar tu refugio.');
    else if (el) narrador.decir('rama', 'Elige una especialidad para continuar la construcción.');
    else if (e.trato || panel.mira()) narrador.parar();
    else if (pista) {
      const inicio = aviso.id === 'guia' && !p.trabajadores.length && e.oleada === 0;
      narrador.decir(aviso.id === 'guia' ? pista : aviso.id, inicio ? mover + ' Sigue la flecha. ' + pista : pista);
    }
    else if (e.fase === FASE.OLEADA) narrador.decir('ataque' + e.oleada, 'Se acercan enemigos. Quédate cerca del camino para atacar automáticamente.');
    else narrador.parar();
  }
  ver('fps', opcion('fps', false)); if (medidas.fps) poner('fps', `${Math.round(medidas.fps)} FPS · calidad ${MODO_G.escalones.length - escalon}/${MODO_G.escalones.length} (${calidad})`);
}
/** Primero los pasos iniciales; luego, un consejo cada vez, que se va al cumplirse y tarda en repetirse. */
function elegirAviso() {
  const g = (memoria.ganado(partida.est.indice) && !opcion('guiaVoz', false)) || papel ? null : guia(partida); if (g) { aviso = g; avisoFin = 0; return; } if (![FASE.ESPERA, FASE.OLEADA].includes(partida.est.fase)) { aviso = null; return; }
  if (aviso && aviso.id !== 'guia' && t < avisoFin) { const sigue = [...consejos(partida)].find((q) => q.id === aviso.id); if (sigue) { aviso = sigue; return; } }
  aviso = consejo(partida, (id) => t >= (calla[id] || 0)); if (aviso) { const roba = aviso.id === 'roban'; avisoFin = t + (roba ? 3 : 8); calla[aviso.id] = t + (roba ? 3 : 55); }
}

/** Si el navegador no deja guardar, se dice y se ofrece llevarse una copia. */
function avisarGuardado(modo) { ver('sin-disco', modo !== MODO.DISCO); $('sd-texto').textContent = modo === MODO.LLENO ? 'El navegador se quedó sin sitio: lo que juegues ahora puede perderse.' : 'Este navegador no deja guardar: al cerrar se perderá lo que juegues.'; }
function bajar(texto, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const bajarCopia = () => bajar(memoria.almacen.exportar(memoria.quien()), `refugio-estelar-${new Date().toISOString().slice(0, 10)}.json`);
/** Abre un archivo con la derrota de otra persona. */
async function abrirReto(archivo) { const q = archivo.size > 2.5e6 ? { mal: 'El archivo es demasiado grande' } : importarReto(await archivo.text()); $('h-aviso').textContent = q.mal || ''; if (!q.mal) { ver('historial', false); rescatar(q.partida, { ajena: true }); } }

// ------------------------------------------------------------------ estados
async function preparar(i, guardado = null, { hecha = null, equipo = null, semilla = Math.floor(Math.random() * 1e6), escenario = null, afinado = AFINADO, dificultad = memoria.dificultad() } = {}) {
  pilotoInicio = null; partida = null; bocas.limpiar(); fx.limpiar(); const nueva = hecha || crearPartida(i, { semilla, dificultad, guardado, equipo: equipo || memoria.equipo(), registro: guardado ? memoria.registro() : [], escenario, afinado }), def = nueva.def, suelo = `${i}${def.trazado ? 't' + def.trazado : ''}${def.pads.length !== TODOS[i].pads.length ? '-' + def.pads.map((q) => q.x + ',' + q.z).join() : ''}`; // la veta remota añade una mina y su claro
  if (puesto !== suelo) { const mapa = mapaDe(def); await mundo.poner(mapa); vista.preparar(def, mapa); puesto = suelo; } vista.deBando(nueva.bando); partida = nueva; resto = 0; lento = fiesta = momento = 0; empezada = Date.now(); propia = !!guardado; soy = 0; papel = null; aviso = anunciada = null; calla = {}; abreFlanco = false; acabo = 0; Object.assign(cam, { x: yo().x, z: yo().z, dist: def.zoom, tiembla: 0, golpe: 0 }); for (const k of Object.keys(escrito)) delete escrito[k];
}
/** La pantalla de antes de jugar. `con`: { semilla, escenario } para repetir las mismas condiciones; `evita`: el escenario que no se quiere repetir. */
function verPronostico(i, { modo: m = JUEGO.VIAJE, con = null, evita = null, desafio = null } = {}) {
  if(DEMO&&(i<PRIMERO||i>=LIMITE))return cartel('Demo','Incluye los primeros cinco niveles del viaje');
  if (cargando || !mundo) return; sonido.despertar(); if (i < PRIMERO) return empezar(i); const semilla = con?.semilla ?? Math.floor(Math.random() * 1e6), suyos = memoria.historial().filter((r) => r.nivel === i + 1), L = Object.keys(CONSEJO_JEFE).filter((k) => k !== 'ESTELAR'), relajado = suyos.length > 2 && !suyos.slice(-3).some((r) => r.gana);
  actualizarGuia();
  if (guiaActiva() && !sonido.mudo()) narrador.decir('oferta', instruccionOferta);
  const adapta = memoria.ajustes.adapta !== false, base = con ? { ...con.escenario, elegida: null } : pronosticar(TODOS[i], { semilla, evita, modo: m, jefe: m === JUEGO.JEFE ? L.filter((k) => k !== evita?.jefe)[semilla % (L.length - (evita?.jefe ? 1 : 0))] : null, relajado, estreno: !suyos.length && m !== JUEGO.JEFE, respuesta: !adapta || m !== JUEGO.VIAJE ? null : tendencia(suyos) }), escenario = con ? base : adapta ? conMemoria(base, memoria.historial()) : { ...base, mente: null };
  if (!con && m === JUEGO.VIAJE) {
    const inicio = prepararViaje(memoria, TODOS[i].viaje, memoria.dificultad());
    if (inicio) {
      if (desafio) inicio.reto=desafio;
      escenario.inicio = inicio;
      ajustarOferta(escenario);
    }
  }
  pronostico.abrir({ indice: i, semilla, dificultad: con?.dificultad || memoria.dificultad(), equipo: memoria.equipo(), escenario, fija: !!con, cambiada: false, logrado, teclas: !TACTIL, nota: con ? 'Las mismas condiciones de antes. Puedes elegir la otra oferta.' : relajado ? 'Llevas varias derrotas aquí: esta vez el terreno no cambiará de golpe.' : '' }); ver('pronostico', true);
}
async function empezar(i, guardado = null, opciones = {}) {
  if(DEMO&&(i>=LIMITE||i<PRIMERO))return cartel('Demo','Los cinco primeros niveles están disponibles');
  if (cargando || !mundo) return; aPantallaCompleta(); sonido.despertar(); cargando = true; pausado = false; $('carga-texto').textContent = `${rotulo(TODOS[i])}: ${TODOS[i].nombre}`; pantallas(); await new Promise((r) => setTimeout(r, 30));
  ver('pronostico', false); await preparar(i, guardado, opciones); papel = opciones.papel || null;
  if (!guardado && !papel && partida.escenario?.modo === JUEGO.VIAJE && partida.def.viaje >= DESDE) {
    const p = preferencias(memoria);
    if (p.reto !== 'NINGUNO' && partida.escenario.inicio?.reto === p.reto) guardarPreferencias(memoria,{...p,reto:'NINGUNO'});
    if (p.automatico && p.ruta.length && partida.escenario.inicio?.reto === 'NINGUNO') {
      pilotoInicio = seguirPlano(partida,p.ruta,mensaje=>{pilotoInicio=null; cartel('Plano',mensaje);});
    }
  }
  condiciones = partida.escenario && !papel ? { indice: i, semilla: partida.inicial?.semilla ?? opciones.semilla, dificultad: partida.est.dificultad, escenario: partida.escenario } : null; if (condiciones && !guardado) memoria.almacen.guardar(memoria.quien(), 'VARIANTE', 'actual', condiciones); if (i >= PRIMERO) { elegido = i; pestana = 'viaje'; } cam.dist = TODOS[i].zoom + 7; medidas.salta = 90; estado = ESTADO.PLAYING; cargando = false; pantallas(); if (hayCartas()) dibujarCartas(); sonido.dormir(false); sonido.musica('TALLER', 0.45); const voz = !guardado && !papel && partida.mente ? saludo(partida.escenario, memoria.perfil?.().alias || 'Chispa') : null; if (voz) setTimeout(() => { if (estado === ESTADO.PLAYING && partida.est.oleada === 0) cartel(partida.escenario.jefe ? nombreJefe(partida.escenario.jefe, i) : 'Némesis', voz); }, 3200); cartel(TODOS[i].nombre, pilotoInicio ? 'Plano automático · Muévete para cancelar' : guardado ? `Oleada ${partida.est.oleada + 1}` : partida.asalto ? `${ASALTOS[partida.asalto.k].nombre} · ${ASALTOS[partida.asalto.k].texto}` : partida.regla.nombre && TODOS[i].regla !== 'CALMA' ? reglaDe(partida).texto : `${rotulo(TODOS[i])} · ${DIFICULTAD[partida.est.dificultad].nombre}`);
}
/** Enseña una partida que ya está en marcha en el núcleo: una repetición o la rama de un rescate. */
async function ponerEnPantalla(p, { heroe = 0, papel: q = null } = {}) { cargando = true; pausado = false; pantallas(); await new Promise((r) => setTimeout(r, 30)); await preparar(p.est.indice, null, { hecha: p }); soy = heroe; papel = q; condiciones = null; cam.x = yo().x; cam.z = yo().z; cam.dist = p.def.zoom; estado = ESTADO.PLAYING; cargando = false; pantallas(); if (hayCartas()) dibujarCartas(); sonido.dormir(false); sonido.musica('TENSION', 0.6); }
/** Los últimos `s` segundos de una partida grabada, o entera si `s` es 0. */
async function verPartida(r, s = 0, { q = reproducir(r), pasos = r.pasos, volver = null, prisa = 1 } = {}) { const desde = s ? pasos - s * 40 : 0; while (q.p.est.paso < desde && q.dar()) q.p.avisos.length = 0; const atras = volver || (estado === ESTADO.TITLE ? aInicio : (() => { const e = estado; return () => { papel = null; estado = e; pantallas(); }; })()); await ponerEnPantalla(q.p, { papel: { tipo: 'VER', q, prisa, fin: () => setTimeout(() => { if (viendo()) atras(); }, 1800), salir: atras } }); cartel('Repetición', s ? `Últimos ${s} segundos` : ''); }
/** Entra IRIA en la derrota, medio minuto antes del final, mientras la Chispa de entonces repite lo que hizo. */
async function rescatar(r, origen = null) { if(DEMO&&(r.indice>=LIMITE||r.indice<PRIMERO))return cartel('Demo','Fuera de la demo'); const q = prepararRescate(r); if (q.mal) return cartel('No se puede rescatar', q.mal); await ponerEnPantalla(abrirRama(r, q.desde), { heroe: 1, papel: { tipo: 'RESCATE', r, desde: q.desde, origen, antes: fantasma(r, q.desde) } }); cartel('¡Cambia el final!', `Eres Iria. Chispa cae en ${Math.round((r.pasos - q.desde) / 40)} segundos`); }
function acabarRescate(gana) {
  const { r, desde, origen } = papel, dif = partida.est.menor, vale = gana && !origen && !partida.est.sinFin && (partida.escenario?.modo || JUEGO.VIAJE) === JUEGO.VIAJE && memoria.abierto(r.indice), primera = vale && !memoria.estrellas(r.indice, dif), s = cerrarRescate(r, desde, partida), marca = { ...medirMarca(partida, { entera: true, modo: 'RESCATE' }), libre: '' }; estado = gana ? ESTADO.LEVEL_CLEAR : ESTADO.GAME_OVER; const id = memoria.apuntar({ dia: Date.now(), nivel: r.indice + 1, dificultad: partida.est.dificultad, gana, rescate: true, estrellas: 0, sinFin: partida.est.sinFin, oleada: partida.est.oleada, minutos: +((partida.est.paso - desde) / 2400).toFixed(1), bajas: partida.est.bajas, oro: Math.round(partida.est.oro), marca, origen: r.huella, desde, semilla: r.semilla, escenario: r.crea.escenario || undefined }); memoria.almacen.guardar(memoria.quien(), 'RESCATE', id, s); final = null; origen?.entregar?.(s);
  let premio = 0; if (primera) { premio = memoria.cobrar({ nivel: r.indice, d: dif, gana: true, estrellas: 1, olas: partida.est.oleada }); memoria.ganar(r.indice, dif, 1); } if (vale && memoria.pendiente()?.guardado.indice === r.indice) memoria.olvidar(); // salvar una derrota propia también supera el nivel, con una estrella
  $('fin').classList.toggle('triunfo', gana);
  $('f-titulo').textContent = gana ? '¡Rescate conseguido!' : 'Esta vez tampoco'; $('f-estrellas').textContent = vale ? estrellasDe(memoria.estrellas(r.indice, dif)) : ''; $('f-cristales').innerHTML = premio ? `${CRISTAL} +${premio} <small>tienes ${memoria.cristales()}</small>` : ''; $('f-marca').textContent = ''; $('f-objetivo').textContent = ''; $('f-texto').textContent = gana ? `El refugio aguantó al ${Math.round(100 * partida.castillo.hp / partida.castillo.maxHp)} %. ${primera ? 'Nivel superado con una estrella: para las otras dos, gánalo sin rescate.' : vale ? 'Este nivel ya lo tenías superado.' : 'La derrota original sigue guardada.'}` : `Aguantasteis ${Math.max(0, Math.round((partida.est.paso - r.pasos) / 40))} segundos más que la primera vez.`; $('f-olas').textContent = partida.est.oleada; $('f-bajas').textContent = partida.est.bajas; $('f-obras').textContent = partida.est.construidos; $('f-motivos').textContent = ''; $('f-reparto').textContent = '';
  const caja = $('f-acciones'); caja.textContent = ''; const boton = (texto, clase, f) => { const b = document.createElement('button'); b.className = clase; b.textContent = texto; const que = AYUDA[texto.replace(/ \d+$/, '')]; if (que) b.dataset.ayuda = que; b.onclick = f; caja.append(b); }; if (vale && r.indice < TODOS.length - 1 && r.indice >= PRIMERO) boton('Siguiente nivel', 'grande', () => verPronostico(r.indice + 1)); boton('Volver a intervenir', vale ? 'otro' : 'grande', () => rescatar(r, origen)); boton('Ver la derrota', 'otro', () => verPartida(r, 25)); boton('Ver este final', 'otro', () => { const q = verRescate(s); verPartida(r, Math.min(45, Math.floor((s.pasos - desde) / 40)), { q, pasos: s.pasos }); }); boton('Inicio', 'otro', () => { pestana = PORTADA; aInicio(); }); sonido.musica(gana ? 'VICTORIA' : 'SILENCIO', 0.7); pantallas();
}
/** Antes de publicar una derrota se dice qué se comparte, con quién y hasta cuándo. Cancelar no manda nada. */
function compartir(r) {
  $('k-que').textContent = `Se comparte tu nombre (${linea.yo().alias}) y esta partida: lo que construiste y cómo cayó. Nada de tu progreso. Puedes retirarla cuando quieras en «Juntos»; los finales que ya hayan jugado se quedan.`; $('k-aviso').textContent = ''; $('k-si').disabled = false; ver('compartir', true); $('k-no').onclick = () => ver('compartir', false);
  $('k-si').onclick = async () => { $('k-si').disabled = true; $('k-aviso').textContent = 'Publicando…'; try { const dias = +$('k-dias').value, visibilidad = $('k-quien').value, q = await linea.pedirRescate(r, { dias, visibilidad }); let copiado = true; try { await navigator.clipboard.writeText(q.enlace); } catch { copiado = false; /* sin portapapeles se lee en pantalla */ } ver('compartir', false); $('f-texto').textContent = `Código ${q.codigo}, hasta el ${new Date(q.vence).toLocaleDateString('es')}${visibilidad === 'AMIGOS' ? ', solo para tus amigos: ya les sale en «Juntos»' : ''}. ${copiado ? 'Enlace copiado: ' : ''}${q.enlace}`; } catch (e) { $('k-aviso').textContent = e.message; $('k-si').disabled = false; } };
}
/** Lo que hace cada botón del final, en pocas palabras. */
const AYUDA = Object.freeze({ 'Desde la oleada': 'Como mucho, dos estrellas', Rescatarme: 'Vuelves antes de caer, con Iria: una estrella', 'Volver a intervenir': 'El mismo rescate otra vez', 'Repetir condiciones': 'Los mismos enemigos', 'Nueva variante': 'Este nivel, con otros enemigos' });
/** Sigue desde un punto guardado. `reintento`: ya se perdió desde ahí, así que como mucho dará dos estrellas. */
const volverA = (g, reintento) => { return empezar(g.indice, reintento ? { ...g, est: { ...g.est, reintento: true } } : g); };
async function aInicio() { if (oficial() && estado === ESTADO.PLAYING) papel.avance?.ya(partida); cargando = true; pausado = false; pantallas(); elegido = -1; await preparar(memoria.siguiente()); estado = ESTADO.TITLE; cargando = false; sonido.dormir(false); sonido.musica('TALLER', 0.4); pantallas(); }
function pausar(si = !pausado, solo = false) { if (estado !== ESTADO.PLAYING || cargando) return; if (enRed()) { if (solo) return; if (papel.modo === 'DUO') red.canal()?.manda({ t: 'PAUSA', si }); pausado = si; pantallas(); return; } if (si) palanca.soltar(); pausado = si; sonido.dormir(si); pantallas(); }
// Un aviso atrasado nunca debe convertir una oleada en un resultado.
function victoriaValida() {
  return partida.est.fase === FASE.GANADO && (enRed() || (
    partida.quedan() === 0 && !partida.est.naves?.length &&
    (partida.asalto ? partida.asalto.gana() : partida.est.oleada >= partida.totalOleadas())
  ));
}
let insignia=null;
addEventListener('insignias',({detail:d})=>{insignia=d.rescates>=5?[0.43,1,0.65]:d.veterano?[0.82,0.5,1]:d.rescates?[1,0.72,0.24]:null});
function lanzarLocal(modo,i){
  const opciones=crearLocal(memoria,modo,i);
  opciones.papel.maestria=leer(memoria);
  return empezar(i,null,opciones);
}
$('a-expediciones').onclick=()=>abrirExpediciones(memoria,lanzarLocal,rescatar);
function finLocal(gana){
  const {modo,duo,rivalLocal}=papel,e=partida.est;
  if(rivalLocal?.est.fase===FASE.GANADO&&rivalLocal.est.paso<e.paso)gana=false;
  acreditar(memoria,partida,gana,modo);
  estado=gana?ESTADO.LEVEL_CLEAR:ESTADO.GAME_OVER;
  $('fin').classList.toggle('triunfo',gana);
  for(const id of ['f-estrellas','f-cristales','f-objetivo','f-motivos','f-reparto','f-acciones'])$(id).textContent='';
  $('f-titulo').textContent=gana?'¡Victoria!':rivalLocal?'Gana la CPU':'El refugio ha caído';
  $('f-texto').textContent=guiaLocal(partida,papel);
  $('f-marca').textContent='Partida local · Chispa '+leer(memoria).chispa+' XP · Iria '+leer(memoria).iria+' XP';
  $('f-olas').textContent=e.oleada;$('f-bajas').textContent=e.bajas;$('f-obras').textContent=e.construidos;
  const siguiente=duo&&gana&&e.indice+1<LIMITE;
  for(const [t,f] of [[siguiente?'Seguir juntos':'Reintentar',()=>lanzarLocal(modo,e.indice+Number(siguiente))],['Inicio',()=>{pestana=PORTADA;aInicio()}]]){
    const b=document.createElement('button');b.className='otro';b.textContent=t;b.onclick=f;$('f-acciones').append(b);
  }
  pantallas();
}
function terminar(gana) {
  if (gana ? !victoriaValida() : partida.est.fase !== FASE.PERDIDO) return;
  if (viendo() || enRed()) return;
  if(local(papel))return finLocal(gana);
  if(!oficial())acreditar(memoria,partida,gana,papel?.tipo==='RESCATE'?'rescate':'solo');
  if (papel?.tipo === 'RESCATE') return acabarRescate(gana); const e = partida.est, dif = e.menor, propio = (partida.escenario?.modo || JUEGO.VIAJE) === JUEGO.VIAJE && !oficial(), ultimo = propio && (e.indice === PRIMERO - 1 || e.indice === TODOS.length - 1); estado = !gana ? ESTADO.GAME_OVER : ultimo ? ESTADO.VICTORY : ESTADO.LEVEL_CLEAR; const olas = gana || e.fase === FASE.ESPERA ? e.oleada : Math.max(0, e.oleada - 1), puntos = propia && !gana ? memoria.puntos() : [], record = e.sinFin && memoria.sinFin(dif, olas), n = gana ? partida.estrellas() : 0, q = parte(partida);
  const marca = medirMarca(partida), previas = memoria.resultados(), suyo = { perfil: memoria.quien(), nivel: e.indice + 1, dificultad: e.dificultad, marca }, batidos = records(suyo, previas), id = memoria.apuntar({ dia: Date.now(), marca, semilla: partida.capturar().semilla, escenario: partida.escenario || undefined, real: Math.round((Date.now() - empezada) / 1000), nivel: e.indice + 1, dificultad: e.dificultad, gana, estrellas: n, sinFin: e.sinFin, reintento: e.reintento, oleada: e.oleada, minutos: +(e.t / 60).toFixed(1), bajas: e.bajas, oro: Math.round(e.oro), ritmo: q.ritmo, peor: +e.peor.toFixed(2), pulsos: e.pulsos, meteoros: e.meteoros, fue: e.fue, vino: e.vino, estilo: estiloDe(partida), modo: partida.escenario?.modo || JUEGO.VIAJE, oferta: partida.escenario?.elegida || null, amenaza: partida.escenario?.amenaza || null, jefe: partida.escenario?.jefe || null, robos: e.estrella?.robos || 0, fusiones: e.fusiones || 0, dobles: e.dobles || 0, golpes: e.golpes.map(Math.round), bando: partida.bando || undefined, nemesis: e.mente?.hechos, torres: partida.pads.filter((x) => x.tipo === TIPO.TORRE).map((x) => `${x.nivel}${x.rama || ''}`), barreras: partida.pads.filter((x) => x.tipo === TIPO.BARRERA).map((x) => `${x.nivel}${x.rama || ''}`), cartas: e.mejoras });
  apuntarMuseo(memoria, partida, gana); vestir();
  final = null; if (partida.entero()) { final = { r: grabar(partida), id }; memoria.guardarRepeticion(id, final.r); if (oficial()) entregarReto(papel, final.r); else if (!marca.libre) { if (gana) ranking.apunta(id, true); else linea.publicar(final.r); } } queueMicrotask(() => linea.poner());
  $('f-marca').innerHTML = marca.libre ? `${marca.puntos.total} puntos · no cuenta para el Salón: ${marca.libre.toLowerCase()}` : `<b>${marca.puntos.total} puntos</b> · ${marca.puntos.desglose.map(([k, n]) => `${k} ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join(' · ')}${batidos.length ? `<br><u>${batidos.map((b) => `★ ${b.antes ? 'Récord' : 'Primera marca'} de ${CATEGORIAS[b.cat].nombre}${b.antes ? ` (antes, ${b.antes})` : ''}`).join(' · ')}</u>` : ''}`;
  const O = objetivoEn(partida), cumple = gana && O?.mira(partida).bien; if (cumple) memoria.abonar(cobroDe(e.indice), PREMIO_OBJETIVO); $('f-objetivo').className = cumple ? 'si' : ''; $('f-objetivo').textContent = !O ? '' : cumple ? `◎ Objetivo extra conseguido: +${PREMIO_OBJETIVO} cristales` : `◎ Objetivo extra pendiente: ${minuscula(O.texto)}`;
  const nuevos = memoria.cobrar({ nivel: e.indice, d: dif, gana, estrellas: propio ? n : 0, olas: e.sinFin ? olas - partida.totalOleadas() : olas, reintento: e.reintento }); $('f-cristales').innerHTML = nuevos > 0 ? `${CRISTAL} +${nuevos} <small>tienes ${memoria.cristales()}</small>` : '';
  const heredadas = gana && propio && !papel && conservar(memoria, partida);
  if (gana) { if (propio) memoria.ganar(e.indice, dif, n); if (propia) memoria.olvidar(); propia = false; } else if (propia) memoria.perder();
  $('fin').classList.toggle('triunfo', gana);
  $('f-titulo').textContent = estado === ESTADO.VICTORY ? '¡Victoria!' : gana ? '¡Nivel superado!' : 'El refugio ha caído'; $('f-estrellas').textContent = gana ? estrellasDe(n) : '';
  $('f-texto').textContent = gana ? (n === 3 ? 'Defensa impecable: el refugio casi no sufrió.' : n === 2 && e.reintento && e.peor >= 0.8 ? 'Para la tercera estrella, gánalo sin volver atrás.' : `El refugio bajó al ${Math.round(e.peor * 100)} %. Con el 80 % o más hay tres estrellas.`) : e.sinFin ? `Aguantaste ${olas} oleadas en el modo sin fin.${record ? ' ¡Récord!' : ''}` : `Cayó en la oleada ${e.oleada} de ${partida.totalOleadas()}. Esto fue lo que más pesó:`;
  $('f-olas').textContent = olas; $('f-bajas').textContent = e.bajas; $('f-obras').textContent = e.construidos; const lista = $('f-motivos'); lista.textContent = ''; if (!gana) for (const m of q.motivos) { const li = document.createElement('li'); li.textContent = m; lista.append(li); }
  $('f-reparto').innerHTML = q.reparto.length ? `Ganaste ${q.ritmo} de oro por minuto. Lo gastaste en:<div class="barra">${q.reparto.map(([, k, c]) => `<div style="width:${k}%;background:${c}"></div>`).join('')}</div>${q.reparto.map(([nombre, k, c]) => `<s style="--c:${c}">${nombre} ${k} %</s>`).join(' ')}` : '';
  const caja = $('f-acciones'); caja.textContent = ''; const boton = (texto, clase, f) => { const b = document.createElement('button'); b.className = clase; b.textContent = texto; const que = AYUDA[texto.replace(/ \d+$/, '')]; if (que) b.dataset.ayuda = que; b.onclick = f; caja.append(b); };
  if (gana && !ultimo && !oficial() && e.indice < TODOS.length - 1 && memoria.abierto(e.indice + 1)) boton('Siguiente nivel', 'grande', () => verPronostico(e.indice + 1));
  if (gana && TODOS[e.indice].pico && !oficial()) {
    const zona = ZONAS[Math.floor((TODOS[e.indice].viaje - 1) / 5)];
    if (zona) $('f-texto').prepend('✦ ' + zona[0] + ' vuelve a brillar. ');
  }
  if (heredadas) $('f-texto').append(' · Para el siguiente nivel llevas ' + heredadas.map(k=>OBRAS_INICIO[k].toLowerCase()).join(', '));
  const desafio = gana && propio && !papel && partida.escenario?.inicio?.reto === 'NINGUNO' && desafioDeZona(partida.def.viaje);
  if (desafio) boton('Desafío · ' + DESAFIOS[desafio].split(' · ')[0], 'otro', () => verPronostico(e.indice, { desafio }));
  if (puntos.length) { const a = puntos[puntos.length - 1], b = puntos[puntos.length - 3]; boton(`Desde la oleada ${a.est.oleada + 1}`, 'grande', () => volverA(a, true)); if (b && !TACTIL) boton(`Desde la oleada ${b.est.oleada + 1}`, 'otro', () => volverA(b, true)); }
  if (final) { const { r } = final; if (!gana && !oficial()) { boton('Rescatarme', 'otro', () => rescatar(r)); if (linea.yo()) boton('Pedir rescate', 'otro', () => compartir(r)); } const jugada = gana && momento ? Math.min(60, Math.ceil((r.pasos - momento) / 40) + 12) : gana ? 45 : 25; boton(gana ? 'Ver la jugada' : 'Ver final', 'otro', () => verPartida(r, jugada)); }
  if (gana && e.indice < PRIMERO) boton('Modo sin fin', ultimo ? 'grande' : 'otro', () => { partida.ordenar('SIN_FIN'); partida.atender(); estado = ESTADO.PLAYING; acabo = 0; delete escrito.ola; sonido.musica('TALLER', 0.45); dibujarCartas(); });
  const c = condiciones; if (oficial()) boton('Volver a «Juntos»', 'grande', () => { pestana = 'juntos'; aInicio(); }); else if (c) { boton('Repetir condiciones', gana || puntos.length ? 'otro' : 'grande', () => verPronostico(c.indice, { con: c })); boton('Nueva variante', 'otro', () => verPronostico(c.indice, { modo: c.escenario.modo, evita: c.escenario })); } else boton(gana ? 'Rejugar' : 'Empezar de nuevo', gana || puntos.length ? 'otro' : 'grande', () => empezar(e.indice)); if (e.def.viaje && !TACTIL) boton('Taller', 'otro', async () => { pestana = 'taller'; await aInicio(); }); boton('Inicio', 'otro', () => { pestana = PORTADA; aInicio(); }); sonido.musica(gana ? 'VICTORIA' : 'SILENCIO', 0.7); pantallas();
}

// ------------------------------------------------------------------ entrada
const palanca = crearPalanca(lienzo, $('palanca')), DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (ev) => {
  sonido.despertar(); if (pronostico?.abierto()) { if (!ev.repeat && pronostico.tecla(ev.code)) ev.preventDefault(); return; } if (DIR[ev.code]) { teclas.add(ev.code); ev.preventDefault(); return; } if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return; if (estado === ESTADO.PLAYING && !pausado && partida && !hayCartas() && panel.tecla(ev.code)) return; const num = /^(Digit|Numpad)([1-5])$/.exec(ev.code); if (num && estado === ESTADO.PLAYING && !pausado && partida) { const i = num[2] - 1; if (hayCartas()) tomarCarta(i); else if (yo().eligiendo >= 0) { const q = partida.pads[yo().eligiendo]; if (ramasDe(q)[i]) pedir('RAMA', [q.id, ramasDe(q)[i][0]]); } return; }
  if (viendo() && ['KeyP', 'Escape', 'Space', 'Enter'].includes(ev.code)) papel.salir(); else if (ev.code === 'KeyP' || ev.code === 'Escape') pausar(); else if (ev.code === 'KeyV') cambiarRitmo(); else if (ev.code === 'KeyM') { sonido.alternar(); if (sonido.mudo()) narrador.parar(); dibujarSonido(); } else if (ev.code === 'KeyR' && partida && estado !== ESTADO.TITLE && estado !== ESTADO.CARGA) { reiniciar(); } else if (ev.code === 'Space' && estado === ESTADO.PLAYING && !pausado) { pedir('ADELANTA'); ev.preventDefault(); } else if (ev.code === 'KeyE' && estado === ESTADO.PLAYING && !pausado && !hayCartas()) pedir('PULSO'); else if (ev.code === 'KeyQ' && estado === ESTADO.PLAYING && !pausado && !hayCartas()) pedir('HABILIDAD');
});
addEventListener('keyup', (ev) => teclas.delete(ev.code));
// Congelar al instante sin tapar la imagen que se va a capturar.
const FOCO_BREVE_MS = 600;
let fueraDesde = null;
addEventListener('blur', () => {
  teclas.clear();
  palanca.soltar();
  if (enRed()) papel.movimiento.enviar([0, 0], pedir, performance.now());
  if (estado !== ESTADO.PLAYING || enRed() || cargando || pausado) return;
  fueraDesde ??= performance.now();
  narrador.parar();
  sonido.dormir(true);
});
addEventListener('focus', () => {
  if (fueraDesde === null) return;
  const largo = performance.now() - fueraDesde >= FOCO_BREVE_MS;
  fueraDesde = null;
  antes = performance.now();
  if (estado !== ESTADO.PLAYING || pausado || cargando || enRed()) return;
  if (largo && !hayCartas() && enJuego()) pausar(true, true);
  else sonido.dormir(false);
});
 for (const e of ['pointerdown', 'pointerup']) addEventListener(e, () => sonido.despertar()); // con el dedo, el sonido solo se puede abrir al levantarlo
document.addEventListener('fullscreenchange', () => { if (TACTIL && !document.fullscreenElement) pausar(true, true); }); if (TACTIL) { document.body.classList.add('tactil'); addEventListener('contextmenu', (ev) => ev.preventDefault()); } $('b-gira').onclick = aPantallaCompleta;
 document.addEventListener('visibilitychange', () => { if (document.hidden) { if (oficial() && estado === ESTADO.PLAYING) papel.avance?.ya(partida); teclas.clear(); pausar(true, true); } });
prepararInstalacion(() => ver('b-instalar', sePuedeInstalar())); ver('b-instalar', sePuedeInstalar()); $('b-instalar').onclick = async () => { const L = await instalar(); if (!L) return; $('pasos-lista').innerHTML = L.map((s) => `<li>${s}</li>`).join(''); ver('pasos', true); }; $('b-pasos').onclick = () => ver('pasos', false);
alTocar($('b-pausa'), () => (viendo() ? papel.salir() : pausar())); $('b-dejar').onclick = () => { if (viendo()) papel.salir(); }; $('b-seguir').onclick = () => { aPantallaCompleta(); pausar(false); }; $('b-reiniciar').onclick = () => reiniciar(); alTocar($('b-sonido'), () => { sonido.alternar(); if (sonido.mudo()) narrador.parar(); dibujarSonido(); }); alTocar($('b-ritmo'), cambiarRitmo); $('b-inicio').onclick = () => { if (enRed()) { linea.dejar(); pestana = 'juntos'; } else pestana = oficial() ? 'juntos' : PORTADA; aInicio(); }; $('b-historial').onclick = dibujarHistorial; $('b-copia').onclick = bajarCopia; $('b-cerrar').onclick = () => ver('historial', false); $('b-reto').onclick = () => $('h-archivo').click(); $('h-archivo').onchange = (ev) => { const f = ev.target.files[0]; ev.target.value = ''; if (f) abrirReto(f); }; alTocar($('b-meteoro'), () => pedir('HABILIDAD')); alTocar($('b-pulso'), () => pedir('PULSO')); alTocar($('siguiente'), () => pedir('ADELANTA'));
const pedir = (tipo, datos = []) => (tipo === 'ADELANTA' && enRed() && papel.modo === 'VERSUS' ?
  (papel.rival?.falta && !papel.rival.vote && red.canal()?.manda({ t:'ANTICIPAR', ronda:papel.rival.ronda })) : enRed() ? red.canal()?.manda({ t: 'ORDEN', o: [tipo, ...datos] }) : !viendo() && partida?.ordenar(tipo, datos, soy));
/** El mismo nivel con las mismas condiciones y la misma oferta, sin volver a preguntar. */
const reiniciar = () => { if (viendo() || enRed() || oficial()) return; pausar(false); if(local(papel))return lanzarLocal(papel.modo,partida.est.indice); if (papel?.tipo === 'RESCATE') { rescatar(papel.r, papel.origen); return; } const c = condiciones; if (c) empezar(c.indice, null, c); else empezar(partida.est.indice); };
/** Pone el traje y la mascota del perfil, si de verdad los tiene. */
const vestir = () => { const H = memoria.hogar(), h = recorrido(memoria), T = TRAJES[H.traje]; chispa.vestir(T?.vale(h) ? T : null); estela = T?.luz && T.vale(h) ? T : null; mascota = MASCOTAS[H.mascota]?.vale(h) ? H.mascota : null; };
const instruccionOferta = 'Elige una de las dos ofertas y pulsa A jugar.';
let sinVoz = false;
const narrador = crearGuiaVoz(() => { sinVoz = true; actualizarGuia(); });
const guiaActiva = () => narrador.disponible && !sinVoz && opcion('guiaVoz', false);
function actualizarGuia() {
  for (const b of document.querySelectorAll('[data-guia]')) {
    b.hidden = !!papel && estado === ESTADO.PLAYING;
    b.disabled = !narrador.disponible;
    b.textContent = b.disabled ? 'Voz no disponible' : sinVoz ? 'Reintentar voz' : guiaActiva() ? 'Desactivar voz' : 'Activar guía por voz';
    b.setAttribute('aria-pressed', String(guiaActiva()));
  }
}
for (const b of document.querySelectorAll('[data-guia]')) b.onclick = () => {
  const activar = !guiaActiva();
  sinVoz = false;
  memoria.ajustar({ guiaVoz: activar });
  narrador.parar();
  actualizarGuia();
  if (activar) {
    if (sonido.mudo()) { sonido.alternar(); dibujarSonido(); }
    narrador.decir('oferta', pausado ? 'Guía activada. Pulsa Seguir.' : instruccionOferta);
  }
};

$('b-pr-salir').addEventListener('click', narrador.parar);
document.addEventListener('visibilitychange', () => { if (document.hidden) narrador.parar(); });
function cambioDeJugador() { elegido = -1; Promise.resolve(linea.cambiar()).then(() => ranking.arrancar()); vestir(); dibujarMenu(); verRitmo(); }
function dibujarOpciones() {
  const poner = (id, k, d, alCambiar) => { const e = $(id), si = e.type === 'checkbox'; if (si) e.checked = opcion(k, d); else e.value = opcion(k, d) * 100; e.oninput = () => { memoria.ajustar({ [k]: si ? e.checked : e.value / 100 }); alCambiar?.(); }; }, suena = () => sonido.volumen(opcion('musica', 1), opcion('efectos', 1));
  poner('q-musica', 'musica', 1, suena); poner('q-efectos', 'efectos', 1, () => { suena(); sonido.efecto('MONEDA', 0.6); }); poner('q-calma', 'calma', calma()); poner('q-fiestas', 'fiestas', true); poner('q-adapta', 'adapta', true); poner('q-fps', 'fps', false); $('q-olvida').onclick = () => { memoria.olvidarEstilo(); $('q-olvida').textContent = 'Olvidado'; }; $('q-olvida').textContent = 'Olvidar cómo juego'; $('q-aviso').textContent = ''; const g = $('q-graficos'); g.value = elige(); g.options[0].textContent = `Automáticos (${['ligera', 'basica'].includes(calidad) ? 'ligeros' : TACTIL ? 'móvil' : 'altos'})`; g.onchange = async () => { await memoria.ajustar({ graficos: g.value, floja: '' }); if (estado === ESTADO.TITLE) { $('q-aviso').textContent = 'Aplicando…'; setTimeout(() => location.reload(), 400); } else $('q-aviso').textContent = 'Se aplicará la próxima vez que abras el juego.'; }; ver('q-trae', estado === ESTADO.TITLE); ver('opciones', true); // cambiar de jugador a media partida mezclaría sus progresos
  $('q-copia').onclick = () => { bajarCopia(); $('q-aviso').textContent = 'Copia descargada. Llévala al otro aparato y pulsa allí «Traer una copia».'; }; $('q-trae').onclick = () => $('q-archivo').click();
  $('q-archivo').onchange = async () => { const f = $('q-archivo').files[0]; $('q-archivo').value = ''; if (!f) return; try { memoria.traerCopia(await f.text()); cambioDeJugador(); $('q-aviso').textContent = `Hecho: ahora juega ${memoria.perfil().alias}, con el progreso de la copia. Lo que había aquí sigue en el Salón, como otro jugador.`; } catch (e) { $('q-aviso').textContent = e.message; } };
}
for (const b of document.querySelectorAll('[data-opciones]')) b.onclick = dibujarOpciones; $('b-opciones-fin').onclick = () => ver('opciones', false);
const salon = crearSalon({ memoria: () => memoria, hacer: { ver: (id) => verPartida(memoria.repeticion(id)), repetir: (r) => verPronostico(r.nivel - 1, { con: { semilla: r.semilla, dificultad: r.dificultad, escenario: r.escenario } }), cambio: cambioDeJugador, enLinea: (caja, f) => linea.tabla(caja, f) } });
const red = crearRed({ token: () => linea.token(), alCaducar: () => linea.caduca() }), linea = crearEnLinea({ red, memoria: () => memoria, hacer: {
  menu: () => estado === ESTADO.TITLE && !cargando,
  juntos: () => { pestana = 'juntos'; dibujarMenu(); },
  retar, cambio: () => { vestir(); if (estado === ESTADO.TITLE) dibujarMenu(); }, jugar: (sala) => red.unir(sala, oirRed),
  rescatar: (q) => rescatar(q.repeticion, { entregar: async (s) => { try { const resultado=await red.manda(`/rescates/${q.codigo}/ramas`, { filas: s.filas, pasos: s.pasos, huella: s.huella }); if(papel?.tipo!=='RESCATE'||papel.r!==q.repeticion)return;
      const amigo=document.createElement('button');amigo.className='otro';amigo.textContent='Pedir amistad a '+q.autor.alias;
      amigo.onclick=async()=>{try{await red.manda('/ramas/'+resultado.id+'/amistad',{});amigo.textContent='Solicitud enviada';amigo.disabled=true}catch(e){amigo.textContent=e.message}};
      $('f-acciones').append(amigo);
      $('f-texto').textContent += ` ${q.autor.alias} lo verá cuando vuelva.`; } catch (e) { $('f-texto').textContent += ` No se pudo entregar: ${e.message}`; } } }),
  ver: (d) => { const mal = d.original ? revisarRescate(d) : revisar(d); if (mal) { linea.avisar(mal); return; } if (d.original) verPartida(d.original, 45, { q: verRescate(d), pasos: d.pasos }); else verPartida(d, 0, { prisa: 2 }); },
} });
const ranking = crearRanking({ red, linea, memoria: () => memoria, alConectar: () => ver('t-juntos', true) });
/** Lo que llega de la sala: antes de jugar, durante y al acabar. */
async function oirRed(d) {
  if (d.t === 'EMPIEZA') { const p = crearPartida(d.captura.indice, { guardado: d.captura }), S = crearSeguidor(p, { alDescuadrar: () => red.canal()?.manda({ t: 'PIDE' }) }), q = { tipo: 'RED', modo: d.modo, S, puesto: d.puesto, partida: d.partida, movimiento: movimientoRed(p, d.soy), rival: enRed() ? papel.rival : null, cola: [] }; if (enRed() && papel.partida === d.partida && estado === ESTADO.PLAYING && !cargando) { partida = p; papel = q; soy = d.soy; resto = 0; pantallas(); return; } entrante = q; await ponerEnPantalla(p, { heroe: d.soy, papel: q }); entrante = null; cartel(TODOS[p.est.indice].nombre, p.jugadores.length > 1 ? `Eres ${NOMBRE_HEROE[p.jugadores[soy].quien]}` : 'Derrota a tu guardián antes que el rival al suyo'); return; }
  const P = entrante || (enRed() ? papel : null);
  if (d.t === 'PASOS') P?.S.llegan(d); else if (d.t === 'RIVAL') { if (P) P.rival = d; } else if (d.t === 'RONDA') contarRonda(d); else if (d.t === 'SOLO') cartel('Sigues sin compañía', `${d.alias} se ha ido. Si vuelve, entra otra vez. Esta partida ya no cuenta para las tablas.`); else if (d.t === 'CORTE') cartel('Sin conexión', 'Volviendo a entrar…'); else if (d.t === 'FIN') { if (P) setTimeout(() => finRed(d), 1600); }
  else if (linea.oir(d)) { if (d.t === 'SALA' && P) { P.pausa = d.pausa; P.faltan = d.miembros.filter((m) => !m.aqui).map((m) => m.alias); if (!d.pausa && pausado && P.modo === 'DUO') { pausado = false; pantallas(); } } else if ((d.t === 'ANULADA' || d.t === 'FUERA') && enRed()) { pestana = 'juntos'; await aInicio(); } else if (estado === ESTADO.TITLE && pestana === 'juntos') linea.dibujar(); }
}
let entrante = null; const NOMBRE_FIN = { PUNTOS: 'por puntos', REFUGIO: 'el refugio cayó', TIEMPO: 'en el desempate', ABANDONO: 'el rival se fue', EMPATE: 'empate' };
function contarRonda(d) { const S = SABOTAJES[d.k]; if (d.que === 'EMPIEZA_RONDA') cartel(`Ronda ${d.n}`, 'El guardián llega enseguida'); else if (d.que === 'DISPUTA') cartel(d.gana === 'TU' ? '¡La estrella es tuya!' : d.gana ? 'El rival se lleva la estrella' : 'Nadie se la lleva', d.gana === 'TU' ? 'Aguanta la ronda y suma un punto' : ''); else if (d.que === 'RONDA') cartel(`${d.puntos[0]} a ${d.puntos[1]}`, `Fin de la ronda ${d.n}`); else if (d.que === 'DESEMPATE') cartel('¡Desempate!', 'El primero que derrote a su guardián gana'); else if (d.que === 'ENVIO' && d.de === 'RIVAL') cartel(`${S.icono} ${S.nombre}`, S.defensa); }
/** El final de una partida compartida: lo dice el servicio, igual para los dos. */
function finRed(d) {
  if (!enRed()) return; const gana = d.gana === 'TU', m = d.marca, duo = d.modo === 'DUO'; estado = gana ? ESTADO.LEVEL_CLEAR : ESTADO.GAME_OVER; pausado = false; apuntarMuseo(memoria, partida, gana); memoria.apuntar({ dia: Date.now(), nivel: d.nivel, dificultad: d.dificultad, gana, estrellas: d.estrellas, sinFin: false, oleada: partida.est.oleada, minutos: +(m.pasos / 2400).toFixed(1), bajas: m.bajas, oro: Math.round(partida.est.oro), modo: d.modo, marca: m, enLinea: d.partida }); if (duo) { memoria.abonar(`duo:${d.partida}`, d.cristales); if (d.estrellas) memoria.ganar(d.nivel - 1, d.dificultad, d.estrellas); linea.poner(); }
  $('fin').classList.toggle('triunfo', gana);
  $('f-titulo').textContent = d.gana == null ? 'Empate' : gana ? (duo ? '¡Lo lograsteis!' : '¡Ganaste!') : duo ? 'El refugio ha caído' : 'Esta vez gana el rival'; $('f-estrellas').textContent = duo && gana ? estrellasDe(d.estrellas) : ''; $('f-cristales').innerHTML = duo && d.cristales ? `${CRISTAL} +${d.cristales} <small>tienes ${memoria.cristales()}</small>` : ''; $('f-marca').innerHTML = duo ? `<b>${m.puntos.total} puntos entre los dos</b>${m.libre ? ` · no cuenta: ${m.libre.toLowerCase()}` : ''}` : `<b>${d.puntos[0]} a ${d.puntos[1]}</b> · ${NOMBRE_FIN[d.motivo]}`; $('f-texto').textContent = `El refugio bajó al ${Math.round(m.peor * 100)} %.`; $('f-olas').textContent = m.olas; $('f-bajas').textContent = m.bajas; $('f-obras').textContent = partida.est.construidos; $('f-motivos').textContent = ''; $('f-reparto').textContent = ''; const caja = $('f-acciones'); caja.textContent = ''; const b = document.createElement('button'); b.className = 'grande'; b.id = 'b-sala'; b.textContent = duo && gana ? 'Seguir juntos' : 'Otra vez'; b.onclick = () => { pestana = 'juntos'; papel = null; aInicio(); }; caja.append(b);
  if (duo && partida.est.estrella?.pases) $('f-texto').append(' · Pases de estrella en equipo: ' + partida.est.estrella.pases);
  linea.final(caja, destino => { pestana = destino; papel = null; return aInicio(); });
  sonido.musica(gana ? 'VICTORIA' : 'SILENCIO', 0.7); pantallas();
}
/** Juega el reto de hoy. El oficial continúa siempre desde lo último que confirmó el servicio, en el mismo paso y con el mismo oro. */
async function retar(r, i) {
  const papelReto = { tipo: 'RETO', partida: i.partida, clase: i.clase }, c = { semilla: r.semilla, dificultad: r.dificultad, equipo: r.equipo, escenario: { ...r.escenario, elegida: i.oferta } }; let hecha = null;
  if (i.clase === 'OFICIAL') { const s = await red.dame(`/partidas/${i.partida}/avance`); if (s.pasos) { hecha = reproducir({ indice: r.indice, semilla: r.semilla, dificultad: r.dificultad, crea: { equipo: r.equipo, heroes: ['CHISPA'], amenaza: 1, escenario: c.escenario, ...(r.afinado ? { afinado: r.afinado } : {}) }, filas: s.filas, pasos: s.pasos }).correr(); if (hecha.huella() !== s.huella) throw new Error('Tu intento es de otra versión del juego y no se puede continuar.'); }
    papelReto.avance = crearAvance({ desde: { pasos: s.pasos, ordenes: s.filas.length }, mandar: (d) => red.manda(`/partidas/${i.partida}/avance`, d), alPerder: async (e) => { if (papel !== papelReto || estado !== ESTADO.PLAYING) return; linea.avisar(e.message); pestana = 'juntos'; await aInicio(); } }); }
  await empezar(r.indice, null, { ...c, hecha, papel: papelReto }); if (hecha) cartel('Tu intento sigue', `Oleada ${partida.est.oleada + (partida.est.fase === FASE.ESPERA ? 1 : 0)}, donde lo dejaste`);
}
/** Entrega un intento del reto. Si no hay red, queda guardado y se manda al volver. */
async function entregarReto(q, r) { const pend = { partida: q.partida, filas: r.filas, pasos: r.pasos, huella: r.huella }; memoria.ajustar({ retoPendiente: pend }); await mandarPendiente(); }
async function mandarPendiente() { const q = memoria.ajustes.retoPendiente; if (!q || !linea.yo()) return; const { partida: id, ...d } = q; try { const s = await red.manda(`/partidas/${id}/cierre`, d); memoria.ajustar({ retoPendiente: null }); $('f-texto').textContent += s.clase === 'OFICIAL' ? ' Marca oficial entregada.' : ' Práctica entregada.'; } catch (e) { if (e.codigo !== 'SIN_RED') memoria.ajustar({ retoPendiente: null }); $('f-texto').textContent += e.codigo === 'SIN_RED' ? ' Sin conexión: se entregará al volver.' : ` ${e.message}`; } }
/** Juega los pasos que el servicio ya cerró, un poco más deprisa si se acumulan. */
function seguirRed(dt) {
  const S = papel.S, f = S.faltan(), ahora = performance.now();
  if (f > 1200) {
    if (ahora >= (papel.reintento || 0) && red.canal()?.manda({ t: 'PIDE' })) papel.reintento = ahora + 2000;
    return;
  }
  const quieto = pausado || papel.pausa || papel.faltan?.length || hayCartas() || !enJuego();
  papel.movimiento.enviar(quieto ? [0, 0] : cuantizar(entradaPad||mando()), pedir, ahora);
  // Consumir el exceso de inmediato, con límite de trabajo por cuadro.
  const reserva = 3, maxPasos = 16;
  resto = Math.min(PASO * maxPasos, Math.max(resto + dt * RITMO_RED, (f - reserva) * PASO));
  while (resto >= PASO) {
    recordar();
    if (!S.dar()) { resto = 0; break; }
    resto -= PASO;
  }
  if (quieto) papel.movimiento.parar();
  papel.visual = quieto ? null : papel.movimiento.dibujar(dt, ahora);
  const c = !!partida.est.cartas; if (c !== papel.cartas) { papel.cartas = c; delete escrito.ola; if (c) dibujarCartas(); else pantallas(); }
}
const SENALES = ['¡Ayuda!', '¡Voy!', 'Guarda oro', 'Coge la estrella'];
/** Lo que solo hay a dos: señales y oro; o el rival y los sabotajes. */
function hudRed() {
  const duo = enRed() && papel.modo === 'DUO', vs = enRed() && papel.modo === 'VERSUS'; const pareja = enRed() && partida.jugadores.length > 1; ver('senales', pareja); $('senales').classList.toggle('pareja', pareja && vs); ver('rival', vs && !!papel.rival); if (!enRed()) return; if (papel.pausa || papel.faltan?.length) poner('titulo-ola', papel.faltan?.length ? `Esperando a ${papel.faltan.join()}…` : `En pausa (${papel.pausa.por === 'SERVICIO' ? 'esperando a los dos' : papel.pausa.por})`); const anticipar = vs && papel.rival?.falta > 0 && papel.rival?.total;
  ver('siguiente', !!anticipar || (duo && partida.est.fase === FASE.ESPERA));
  if (anticipar) {
    const r = papel.rival;
    const texto = (r.vote ? 'Esperando al resto' : 'Adelantar ronda') + ' · ' + r.votos + '/' + r.total;
    if ($('siguiente').textContent !== texto) $('siguiente').textContent = texto;
    delete escrito.sig;
  }
  if (pareja && !$('senales').children.length) { const abre = document.createElement('button'); abre.className = 'abre'; abre.textContent = 'Señales y oro'; alTocar(abre, () => $('senales').classList.toggle('abierto')); $('senales').append(abre); SENALES.forEach((s, k) => { const b = document.createElement('button'); b.textContent = s; alTocar(b, () => pedir('SENAL', [k])); $('senales').append(b); }); for (const [s, o] of [['50 al fondo', 'APORTA'], ['Darle 50', 'DA']]) { const b = document.createElement('button'); b.textContent = s; b.dataset.orden = o; alTocar(b, () => pedir(o, [50])); $('senales').append(b); } }
  if (vs && papel.rival) { const R = papel.rival, v = partida.est.vs, saldo = partida.saldo(yo(), 'oro'), firma = JSON.stringify([R, v.recargas.map(Math.ceil), Math.ceil(v.descanso), Math.floor(saldo)]); if (escrito.rival === firma) return; escrito.rival = firma; const caja = $('rival'); if (!caja.firstChild) { caja.innerHTML = '<div id="r-datos"></div><div class="manda"></div>'; SABOTAJES.forEach((S, k) => { const b = document.createElement('button'); b.title = S.texto; alTocar(b, () => pedir('ENVIA', [k])); caja.lastChild.append(b); }); } $('r-datos').innerHTML = `<b>${R.puntos[0]} · ${R.puntos[1]}</b> ${R.dueno === 'TU' ? '★ tuya' : R.dueno ? '★ del rival' : '★ de nadie'}<br>${R.falta ? `Ronda ${R.ronda + 1} en ${R.falta} s` : `Ronda ${R.ronda}`}<div class="barra-r"><i style="width:${R.rival.vida * 100}%"></i></div>Rival: ${R.rival.torres} torres, ${R.rival.minas} minas`; SABOTAJES.forEach((S, k) => { const b = caja.lastChild.children[k], espera = Math.ceil(Math.max(v.descanso, v.recargas[k])); b.textContent = `${S.icono} ${S.nombre} ${espera ? espera + ' s' : S.costo}`; b.disabled = espera > 0 || saldo < S.costo || !partida.est.oleada; }); }
}
const panel = crearPanel({ yo: () => soy, pedir, suena: () => sonido.efecto('ENCAJE', 0.5), objetivo: (p) => objetivoEn(p) });
const pronostico = crearPronostico({ alJugar: (q) => empezar(q.indice, null, { semilla: q.semilla, dificultad: q.dificultad, escenario: q.escenario }), alSalir: () => { ver('pronostico', false); if (estado !== ESTADO.TITLE) aInicio(); } });
const mando = () => { if (palanca.activa()) return { x: palanca.x(), z: palanca.z() }; let x = 0, z = 0; for (const k of teclas) { x += DIR[k][0]; z += DIR[k][1]; } return { x: Math.sign(x), z: Math.sign(z), ...(window.__mando || {}) }; };

// ------------------------------------------------------------------ lo que pasa, visto y oído
/** Lo que se elige en Opciones: vale para todo el aparato. */
const opcion = (k, d) => memoria?.ajustes[k] ?? d, calma = () => opcion('calma', matchMedia('(prefers-reduced-motion:reduce)').matches);
let fiesta = 0, lento = 0, mascota = null, estela = null, momento = 0; const rayos = [], DORADO = [1.0, 0.78, 0.2], ROJO = [0.85, 0.06, 0.04], CIAN = [0.35, 0.85, 1.0], TIERRA_C = [0.45, 0.28, 0.14], NARANJA = [1.0, 0.55, 0.18], HIELO = [0.55, 0.85, 1.0], VERDE = [0.4, 1.0, 0.5], ASTILLA = [[0.42, 0.18, 0.07], [0.15, 0.15, 0.2], [0.9, 0.65, 0.15]];
const cerca = (a) => Math.min(1, Math.max(0, 1.25 - Math.hypot(a.x - cam.x, a.z - cam.z) / 17)), alJugador = () => [yo().x, 0.8, yo().z], temblar = (k) => { if (!calma()) cam.tiembla = Math.min(1, Math.max(cam.tiembla, k)); };
const OIR = {
  DISPARA: (a) => { sonido.efecto(a.de === 'JUGADOR' ? 'CHISPAZO' : 'FLECHA', cerca(a) * 0.7); if (a.de === 'JUGADOR') chispa.disparar(); },
  IMPACTO: (a) => { sonido.efecto(a.critico ? 'CRITICO' : 'TOQUE', cerca(a) * 0.8); if (a.de === 'VENENO') return fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), { color: '#9cff7a', tam: 18 }); if (a.de === 'FUEGO') return fx.luz('fuego', a.x, a.y - 0.4, a.z, NARANJA, 0.5, 0.35); if (a.de === 'ESPINAS') return fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), { color: '#ffb27a', tam: 18 }); fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), a.critico ? { color: '#ffd23f', tam: 42, sube: 1.4 } : { color: a.de === 'JUGADOR' ? '#ffffff' : a.frio ? '#9fe4ff' : '#ffe2b0', tam: a.dano >= 13 ? 31 : 25 }); fx.luz('halo', a.x, a.y - 0.3, a.z, a.frio ? HIELO : NARANJA, a.critico ? 0.9 : 0.5, 0.16); },
  MUERE: (a) => { const g = a.que === 'GIGANTE' || a.que === 'JEFE', b = a.que === 'BRUTO' || a.que === 'BLINDADO'; sonido.efecto(g ? 'EXPLOSION' : 'PLOP', cerca(a)); if (ENEMIGOS[a.que].jefe) { momento = partida.est.paso; if (opcion('fiestas', true) && !calma() && !viendo()) lento = 1.3; { const D = disfraz(partida.est.indice); cartel('¡Jefe derrotado!', nombreJefe(a.que, partida.est.indice) + (D?.cae ? `. ${D.cae}` : '')); } } fx.estallar(a.x, 0.5 * a.tam, a.z, [ROJO, [0.2, 0.03, 0.05], [1, 0.6, 0.2]], g ? 60 : b ? 22 : 10, { fuerza: g ? 8 : 4, tam: g ? 0.32 : b ? 0.2 : 0.13, sube: g ? 7 : 4 }); fx.luz('fuego', a.x, 0.5 * a.tam, a.z, NARANJA, g ? 3.2 : b ? 1.4 : 0.8, g ? 0.8 : 0.4); if (g) { temblar(1); cam.golpe = 1; fx.luz('onda', a.x, 0.1, a.z, NARANJA, 6, 0.7); chispa.reir(); } else if (b) temblar(0.25); },
  GANA: (a) => { sonido.efecto(a.que === MONEDA.ORO ? 'MONEDA' : 'COMIDA', a.quien === 'TRABAJADOR' ? cerca(a) * 0.45 : 0.6); animar(a.que === MONEDA.ORO ? 'c-oro' : 'c-comida', 'salta'); if (a.quien === 'JUGADOR') fx.volar(a.que, [a.x, 0.5, a.z], alJugador, { dura: 0.26 }); else if (a.quien !== 'SUELTO') fx.numero(a.x, 1.6, a.z, `+${a.cuanto}`, { color: a.que === MONEDA.ORO ? '#ffd23f' : '#ffa36b', tam: a.quien === 'TRABAJADOR' ? 22 : 34 }); },
  PAGA: (a) => { const p = partida.pads[a.pad]; sonido.efecto('PAGO', Math.max(0.1, a.hecho)); fx.volar(a.que, alJugador(), [p.x, 0.1, p.z], { dura: 0.3 }); },
  TESORO: (a) => { const p = a.que === 'poder', c = p ? DE_PODER[a.cual] : a.que === MONEDA.ORO ? COLOR.oro : COLOR.comida; sonido.efecto(p ? 'ACORDE_ASCENDENTE' : 'CAMPANA', 0.6); fx.estallar(a.x, 0.5, a.z, [c, [1, 1, 1]], p ? 26 : 14, { sube: 4 }); if (p) { fx.numero(a.x, 1.9, a.z, `¡${PODER[a.cual].nombre}!`, { color: '#fff3b8', tam: 34, sube: 0.8 }); chispa.reir(); } },
  ENTRENA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.7); fx.estallar(a.x, 0.7, a.z, [CIAN, [1, 1, 1]], 20, { sube: 4.5 }); fx.numero(a.x, 1.9, a.z, `¡Cuadrilla nivel ${a.nivel}!`, { color: '#bfe9ff', tam: 28, sube: 0.8 }); },
  FESTIN: (a) => { sonido.efecto('CORO', 0.6); fx.estallar(a.x, 0.7, a.z, [COLOR.comida, COLOR.hoja, [1, 1, 1]], 30, { sube: 6 }); cartel('¡Festín!', 'Todos trabajan y disparan más rápido'); chispa.reir(); },
  DEVUELVE: (a) => { sonido.efecto(a.que === MONEDA.ORO ? 'MONEDA' : 'COMIDA', 0.35); fx.volar(a.que, [a.x, 0.2, a.z], alJugador, { dura: 0.3 }); }, SECA: (a) => { sonido.efecto('AVERIA', cerca(a) * 0.6); fx.numero(a.x, 1.9, a.z, 'Filón agotado', { color: '#c9cde0', tam: 28, sube: 0.7 }); },
  ESCUDO: (a) => { sonido.efecto('REBOTE', cerca(a) * 0.35); if (a.de !== 'TORRE') fx.numero(a.x, a.y, a.z, String(Math.round(a.dano)), { color: '#8fdcff', tam: 24 }); }, ROMPE_ESCUDO: (a) => { sonido.efecto('ESCUDO', cerca(a)); fx.estallar(a.x, a.y, a.z, [CIAN, [1, 1, 1]], 24, { fuerza: 5, tam: 0.14 }); fx.numero(a.x, a.y + 0.3, a.z, '¡Sin escudo!', { color: '#8fdcff', tam: 28 }); },
  PULSO: (a) => { if (a.amparo) { sonido.efecto('ESCUDO', 0.8); sonido.efecto('ACORDE_ASCENDENTE', 0.5); fx.luz('onda', a.x, 0.1, a.z, VERDE, a.r, 0.7); fx.estallar(a.x, 0.6, a.z, [VERDE, [1, 1, 1]], 24, { fuerza: 5, sube: 4, tam: 0.12, dura: 0.7 }); return; } sonido.efecto('DESCARGA', 0.9); sonido.efecto('PULSO_GRAVE', 0.7); fx.luz('onda', a.x, 0.1, a.z, CIAN, a.r, 0.55); fx.luz('halo', a.x, 0.7, a.z, CIAN, 2.4, 0.3); fx.estallar(a.x, 0.5, a.z, [CIAN, [1, 1, 1]], 26, { fuerza: 8, sube: 3, tam: 0.12, dura: 0.5 }); chispa.saltar(1); temblar(a.dio ? 0.35 : 0.15); },
  ROBO: (a) => { sonido.efecto('ALARMA_ESCUDO', 0.45); animar('c-oro', 'falta'); fx.numero(a.x, 1.9, a.z, `-${a.cuanto} oro`, { color: '#ff8d86', tam: 30 }); }, ESCAPA: (a) => { if (a.botin) { sonido.efecto('AVERIA', 0.5); cartel('', `Una urraca escapó con ${a.botin} de oro`); } }, FLANCO: () => { abreFlanco = true; },
  FALTA: (a) => { animar(a.que === MONEDA.ORO ? 'c-oro' : 'c-comida', 'falta'); sonido.efecto('TOQUE', 0.3); },
  CONSTRUYE: (a) => { sonido.efecto('OBRA', cerca(a)); fx.estallar(a.x, 0.5, a.z, [COLOR.hecho, CIAN, [1, 1, 1], VERDE], 26, { fuerza: 4.5, sube: 5, tam: 0.15 }); fx.luz('onda', a.x, 0.08, a.z, COLOR.hecho, 2.6, 0.55); fx.numero(a.x, 2.2, a.z, a.nivel > 1 ? `¡Nivel ${a.nivel}!` : '¡Listo!', { color: '#fff3b8', tam: 32, sube: 0.8 }); chispa.saltar(0.6); temblar(0.12); },
  RECLUTA: (a) => { const quien = obrero(partida.est.reclutados - 1); sonido.efecto('ACORDE_ASCENDENTE', 0.7); fx.estallar(a.x, 0.7, a.z, [CIAN, [1, 1, 1]], 16, { sube: 4.5 }); fx.numero(a.x, 1.9, a.z, `¡${quien.nombre}, a la orden!`, { color: '#bfe9ff', tam: 28, sube: 0.8 }); chispa.reir(); },
  CARGA: (a) => sonido.efecto('COMIDA', cerca(a) * 0.2), REPARA: (a) => { sonido.efecto('MARTILLO', cerca(a) * 0.45); fx.estallar(a.x, 0.7, a.z, [COLOR.hecho], 3, { fuerza: 2, tam: 0.08, dura: 0.4 }); },
  GOLPE_MURO: (a) => { sonido.efecto('MURO', cerca(a) * (a.fuerte ? 1 : 0.5)); fx.estallar(a.x, 0.7, a.z, ASTILLA, a.fuerte ? 8 : 2, { fuerza: 3, tam: 0.11, dura: 0.5 }); if (a.fuerte) temblar(0.16 * cerca(a)); },
  ROMPE: (a) => { sonido.efecto('CHOQUE', cerca(a)); fx.estallar(a.x, 0.7, a.z, ASTILLA, 46, { fuerza: 6.5, sube: 6, tam: 0.24, dura: 1.1 }); fx.luz('onda', a.x, 0.08, a.z, NARANJA, 3, 0.5); temblar(0.5 * cerca(a)); fx.numero(a.x, 1.8, a.z, '¡Barrera rota!', { color: '#ff8d86', tam: 30, sube: 0.7 }); },
  GOLPE_CASTILLO: (a) => { sonido.efecto('GOLPE_CASCO', 0.9); temblar(a.dano > 30 ? 0.6 : 0.2); fx.numero(a.x, 1.7, a.z, `-${Math.round(a.dano)}`, { color: '#ff6b6b', tam: 30 }); },
  PISOTON: (a) => { sonido.efecto('GOLPE', 1); temblar(0.75 * Math.max(0.3, cerca(a))); fx.luz('onda', a.x, 0.08, a.z, [1, 0.35, 0.15], a.r, 0.5); fx.estallar(a.x, 0.1, a.z, [[0.7, 0.55, 0.35]], 18, { fuerza: 6, sube: 3, tam: 0.16 }); },
  PASO_GIGANTE: (a) => { sonido.efecto('PASO', cerca(a) * 0.9); temblar(0.13 * cerca(a)); }, GIGANTE: (a) => { const r = a.que === 'JEFE'; sonido.efecto('ALARMA', 0.8); const D = ENEMIGOS[a.que]?.jefe && disfraz(partida.est.indice); if (D) { cartel(`¡${D.nombre}!`, D.entra || CONSEJO_JEFE[a.que]); bocas.delJefe(D, partida.est.t); } else if (ENEMIGOS[a.que]?.jefe && !r) cartel(`¡${ENEMIGOS[a.que].nombre}!`, CONSEJO_JEFE[a.que]); else cartel(r ? '¡La Llorona!' : '¡Gigante a la vista!', r ? 'Llama a sus hijos y su llanto apaga las torres' : 'Aguanta con todo'); temblar(r ? 0.6 : 0.35); },
  RUGE: (a) => { sonido.efecto('GRIETA', 1); fx.luz('onda', a.x, 0.1, a.z, [1, 0.2, 0.7], a.r, 0.8); fx.numero(a.x, 3.2, a.z, a.n ? '¡Torres apagadas!' : '¡Grrr!', { color: '#ff9be0', tam: 34, sube: 0.7 }); temblar(0.5); }, REFUERZO: (a) => { sonido.efecto('CUERNO', 0.6); fx.estallar(a.x, 0.3, a.z, [[1, 0.2, 0.7], ROJO], 24, { sube: 5 }); fx.numero(a.x, 3.2, a.z, '¡Refuerzos!', { color: '#ff9be0', tam: 30, sube: 0.7 }); },
  RAMA: (a) => { sonido.efecto('ENCAJE', 0.8); fx.luz('onda', a.x, 0.08, a.z, CIAN, 1.8, 0.4); }, CARTA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.9); cartel(CARTAS[a.cual].nombre, CARTAS[a.cual].texto); chispa.reir(); },
  ESTALLA: (a) => { sonido.efecto('TOQUE', cerca(a) * 0.7); fx.luz('fuego', a.x, 0.4, a.z, NARANJA, a.r * 0.75, 0.32); fx.luz('onda', a.x, 0.08, a.z, NARANJA, a.r, 0.3); }, SALTA: (a) => { rayos.push({ puntos: a.puntos, t: 0.16, cadena: a.cadena }); if (rayos.length > 24) rayos.shift(); },
  LLAMA: () => sonido.efecto('SISEO', 0.7), METEORO: (a) => { sonido.efecto('METEORO', 1); sonido.efecto('EXPLOSION', 0.7); fx.luz('fuego', a.x, 0.6, a.z, NARANJA, 3.4, 0.7); fx.luz('onda', a.x, 0.1, a.z, NARANJA, a.r * 1.3, 0.6); fx.estallar(a.x, 0.4, a.z, [[1, 0.5, 0.1], [0.25, 0.12, 0.08], [1, 0.8, 0.3]], 46, { fuerza: 7, sube: 7, tam: 0.2, dura: 1 }); temblar(0.7 * Math.max(0.4, cerca(a))); },
  PLANTA: (a) => { sonido.efecto('OBRA', 0.8); fx.estallar(a.x, 0.4, a.z, [CIAN, [1, 1, 1]], 18, { sube: 4 }); fx.luz('onda', a.x, 0.08, a.z, CIAN, 6.5, 0.6); },
  VENTISCA: (a) => { sonido.efecto('SISEO', 1); sonido.efecto('PULSO_GRAVE', 0.7); fx.luz('onda', a.x, 0.1, a.z, HIELO, a.r, 0.7); fx.estallar(a.x, 0.6, a.z, [HIELO, [1, 1, 1]], 60, { fuerza: 10, sube: 4, tam: 0.14, dura: 0.9 }); temblar(0.35); },
  ESTRELLA: (a) => {
    const q = a.que; if (q === 'COGE' || q === 'RECIBE') { sonido.efecto('CAMPANA', 0.8); fx.estallar(a.x, 1, a.z, [DORADO, [1, 1, 1]], 18, { sube: 4 }); chispa.reir(); } else if (q === 'PONE') { sonido.efecto('ACORDE_ASCENDENTE', 0.9); fx.luz('onda', a.x, 0.1, a.z, DORADO, 3.2, 0.6); fx.estallar(a.x, 1.2, a.z, [DORADO, [1, 1, 1]], 30, { sube: 6 }); } else if (q === 'LANZA') sonido.efecto('METEORO', 0.5);
    else if (q === 'ROBA') { sonido.efecto('ALARMA', 0.9); cartel('¡Roban la estrella!', 'Alcanza al ladrón antes de que salga del mapa'); temblar(0.4); } else if (q === 'CAE') { sonido.efecto('AVERIA', 0.5); fx.numero(a.x, 1.6, a.z, '¡Cógela!', { color: '#ffd23f', tam: 34 }); } else if (q === 'ESCAPA') { sonido.efecto('GRIETA', 0.8); cartel('Se llevaron la estrella', 'Vuelve al refugio en la próxima oleada'); } else if (q === 'VUELVE') { sonido.efecto('CAMPANA', 0.5); fx.luz('halo', a.x, 2.6, a.z, DORADO, 2.6, 0.6); }
  },
  DISIPA: (a) => fx.numero(a.x, 1.8, a.z, 'La carga se pierde', { color: '#c9cde0', tam: 22 }), NOVA: (a) => { sonido.efecto('EXPLOSION', 1); fx.luz('onda', a.x, 0.1, a.z, DORADO, a.r, 0.7); fx.luz('fuego', a.x, 0.8, a.z, DORADO, 3.4, 0.7); temblar(0.8); }, ESCUDO_REFUGIO: (a) => { sonido.efecto('REBOTE', 0.4); fx.luz('halo', a.x, 1.2, a.z, CIAN, 2.4, 0.25); if (a.queda <= 0) { sonido.efecto('ESCUDO', 0.9); fx.numero(a.x, 2.4, a.z, '¡Escudo agotado!', { color: '#8fdcff', tam: 28 }); } },
  VENDE: (a) => { sonido.efecto('MONEDA', 0.9); sonido.efecto('OBRA', 0.5); fx.estallar(a.x, 0.8, a.z, [[1, 0.8, 0.2], [0.8, 0.8, 0.9]], 26, { fuerza: 4, sube: 5, tam: 0.14 }); fx.numero(a.x, 2, a.z, `+${a.cuanto}`, { color: '#ffd84a', tam: 26 }); },
  MUDA: (a) => { sonido.efecto('OBRA', 0.9); for (const [x, z] of [[a.dx, a.dz], [a.x, a.z]]) { fx.luz('onda', x, 0.1, z, [0.4, 0.85, 1], 2.6, 0.6); fx.estallar(x, 0.7, z, [[0.5, 0.9, 1], [1, 1, 1]], 22, { fuerza: 4, sube: 5, tam: 0.13 }); } },
  FUSION: (a) => { const c = DE_FUSION[a.receta]; sonido.efecto('CORO', 0.9); sonido.efecto('OBRA', 0.8); for (const [x, z] of [[a.x, a.z], [a.bx, a.bz]]) { fx.luz('onda', x, 0.1, z, c, 3.4, 0.8); fx.estallar(x, 0.8, z, [c, [1, 1, 1]], 40, { fuerza: 6, sube: 7, tam: 0.17 }); } cartel(RECETAS[a.receta].nombre, RECETAS[a.receta].texto); chispa.reir(); temblar(0.4); },
  CAMINO: () => { sonido.efecto('GRIETA', 1); temblar(0.6); cartel('¡Se abre otro camino!', 'Se une a uno de los tuyos: refuerza donde se juntan'); }, ANUNCIO: (a) => { sonido.efecto('ALARMA', 0.6); cartel(SUCESOS[a.cual].nombre, SUCESOS[a.cual].texto); }, SUCESO: (a) => { if (a.cual === 'TERREMOTO') { sonido.efecto('GRIETA', 1); temblar(1); if (partida.est.grieta) cartel('La tierra se agrieta', 'Al acabar esta oleada se abrirá otro camino: prepara torres'); else cartel('¡Se abre otro camino!'); } else if (a.cual === 'ECLIPSE') sonido.efecto('PULSO_GRAVE', 1); else if (a.cual === 'CRIATURA') { sonido.efecto('PASO', 1); temblar(0.5); } else sonido.efecto('CAMPANA', 0.5); },
  HUNDE: (a) => { sonido.efecto('CHOQUE', 1); temblar(0.8); fx.estallar(a.x, 0.4, a.z, ASTILLA, 50, { fuerza: 7, sube: 6, tam: 0.26, dura: 1.1 }); fx.numero(a.x, 1.8, a.z, a.n ? `¡${a.n} al agujero!` : 'Puente hundido', { color: '#fff3b8', tam: 32 }); }, TECNOLOGIA: (a) => { sonido.efecto('CORO', 0.8); fx.estallar(a.x, 1, a.z, [CIAN, [1, 1, 1]], 36, { sube: 6 }); if (CARTAS[a.cual]) cartel(CARTAS[a.cual].nombre, CARTAS[a.cual].texto); chispa.reir(); }, ACABA: () => {},
  ENVIA: () => { sonido.efecto('CUERNO', 0.5); }, SABOTAJE: (a) => { sonido.efecto('ALARMA_ESCUDO', 0.9); fx.luz('onda', a.x, 0.1, a.z, ROJO, 3, 0.8); }, PARADO: (a) => { sonido.efecto('CORO', 0.6); fx.numero(a.x, 2.2, a.z, '¡Parado!', { color: '#8ff0b2', tam: 28 }); }, GUARDIAN: () => { sonido.efecto('ALARMA_ESCUDO', 0.7); cartel('¡El guardián!', 'Derrótalo antes que el rival'); }, CAE_GUARDIAN: (a) => { fx.estallar(a.x, 1.5, a.z, [DORADO, CIAN], 26, { fuerza: 5, sube: 4, tam: 0.16, dura: 1.1 }); }, POSESION: (a) => { sonido.efecto(a.si ? 'CORO' : 'AVERIA', 0.9); fx.luz('onda', a.x, 0.1, a.z, a.si ? DORADO : ROJO, 4, 0.9); },
  CAVA: (a) => { sonido.efecto('GRIETA', cerca(a) * (a.jefe ? 1 : 0.5)); fx.estallar(a.x, 0.2, a.z, [TIERRA_C], a.jefe ? 40 : 14, { fuerza: 4, sube: 4 }); }, EMERGE: (a) => { sonido.efecto('GRIETA', cerca(a) * (a.jefe ? 1 : 0.6)); fx.estallar(a.x, 0.2, a.z, [TIERRA_C, [0.7, 0.55, 0.35]], a.jefe ? 60 : 24, { fuerza: 5, sube: 6 }); if (a.jefe) temblar(0.6); else if (!calla.tunel) { calla.tunel = 1; cartel('¡Salen del suelo!', 'Cavan por debajo de las primeras barreras'); } },
  TEJE: (a) => { sonido.efecto('ESCUDO', cerca(a) * 0.7); rayos.push({ puntos: [[a.a[0], 0.8, a.a[1]], [a.x, 1.8, a.z]], t: 0.3 }); if (!calla.tela) { calla.tela = 1; cartel('¡Torre enredada!', 'Dispara a la mitad: pasa a su lado y la limpias'); } }, LIMPIA: (a) => { sonido.efecto('TOQUE', 0.6); fx.estallar(a.x, 1.4, a.z, [[1, 1, 1]], 16, { sube: 4 }); },
  REVIENTA: (a) => { sonido.efecto('EXPLOSION', cerca(a)); fx.luz('fuego', a.x, 0.5, a.z, NARANJA, a.r, 0.4); fx.luz('onda', a.x, 0.08, a.z, NARANJA, a.r * 1.3, 0.4); fx.estallar(a.x, 0.4, a.z, [ROJO, [1, 0.6, 0.1], [0.2, 0.1, 0.1]], 34, { fuerza: 7, sube: 6 }); temblar(0.35 * cerca(a)); if (a.suya) fx.numero(a.x, 2.2, a.z, '¡Entre los suyos!', { color: '#ffd23f', tam: 24 }); },
  CURAN: (a) => { fx.luz('onda', a.x, 0.08, a.z, VERDE, a.r, 0.35); }, SALTAN: (a) => { sonido.efecto('DESCARGA', cerca(a) * 0.8); fx.luz('onda', a.x, 0.1, a.z, CIAN, a.r * 1.4, 0.5); fx.estallar(a.x, 0.8, a.z, [CIAN, [1, 1, 1]], 22, { sube: 5 }); }, ESQUIVA: (a) => { fx.luz('onda', a.x, 0.5, a.z, [0.7, 0.8, 1], 0.7, 0.25); },
  ESCUPE: (a) => { sonido.efecto('DISPARO', cerca(a)); rayos.push({ puntos: [[a.x, 0.9, a.z], [(a.x + a.a[0]) / 2, 3, (a.z + a.a[1]) / 2], [a.a[0], 1, a.a[1]]], t: 0.25 }); fx.luz('fuego', a.a[0], 0.9, a.a[1], NARANJA, 1.2, 0.35); if (a.torre) fx.numero(a.a[0], 2.8, a.a[1], 'Apagada', { color: '#ff8d86', tam: 22 }); }, EMBISTE: (a) => { sonido.efecto('ALARMA_ESCUDO', cerca(a) * 0.6); fx.numero(a.x, 2.2, a.z, '¡Embiste!', { color: '#ff8d86', tam: 26 }); }, ENFURECE: (a) => { sonido.efecto('GRIETA', cerca(a) * 0.7); fx.numero(a.x, 2.6, a.z, '¡Furioso!', { color: '#ff8d86', tam: 28 }); },
  NAVE: (a) => { sonido.efecto('ALARMA', cerca(a) * 0.5); if (!calla.nave) { calla.nave = 1; cartel('¡Desembarco!', 'La marca roja es donde caerá la nave'); } }, DESEMBARCO: (a) => { sonido.efecto('PASO', cerca(a)); fx.estallar(a.x, 0.2, a.z, [TIERRA_C, CIAN], 26, { fuerza: 5, sube: 3 }); fx.luz('onda', a.x, 0.08, a.z, ROJO, 2.4, 0.4); },
  HUEVOS: (a) => { sonido.efecto('CUERNO', 0.9); cartel('¡Huevos!', 'Rómpelos antes de que nazcan'); fx.luz('onda', a.x, 0.1, a.z, ROJO, 6, 0.8); }, ECLOSIONA: (a) => { sonido.efecto('GRIETA', cerca(a)); fx.estallar(a.x, 0.5, a.z, [[1, 0.9, 0.6]], 24, { sube: 5 }); }, PIEZA: (a) => { sonido.efecto('EXPLOSION', 0.7); fx.estallar(a.x, 1, a.z, [ROJO, [1, 0.6, 0.1]], 30, { fuerza: 6, sube: 6 }); fx.numero(a.x, 3, a.z, a.quedan ? `Quedan ${a.quedan}` : a.que === 'ANILLO' ? '¡Sin coraza!' : '¡Desmontada!', { color: '#ffd23f', tam: 32 }); },
  AGUIJON: (a) => { sonido.efecto(a.dio ? 'GOLPE' : 'ACORDE_ASCENDENTE', 0.9); fx.luz('onda', a.x, 0.1, a.z, a.dio ? ROJO : VERDE, 1.9, 0.5); rayos.push({ puntos: [[a.a[0], 3, a.a[1]], [a.x, 0.2, a.z]], t: 0.25 }); fx.numero(a.x, 2.4, a.z, a.dio ? '¡Te alcanzó!' : '¡Se clavó! Pégale', { color: a.dio ? '#ff8d86' : '#8ff0b2', tam: 32 }); temblar(a.dio ? 0.6 : 0.2); }, CAMBIAN: (a) => { sonido.efecto('DESCARGA', 0.9); for (const q of [[a.x, a.z], a.a]) fx.estallar(q[0], 1, q[1], [CIAN, [1, 1, 1]], 26, { sube: 6 }); },
  TIRA: (a) => { rayos.push({ puntos: [[a.a[0], 1.9, a.a[1]], [a.x, 0.7, a.z]], t: 0.18 }); },
  CAE_UNO: (a) => { sonido.efecto('CAMPANA', 1); cartel('¡Cayó uno!', `Tumba al otro en ${a.s} segundos o lo levanta`); }, LEVANTA_UNO: (a) => { sonido.efecto('CUERNO', 0.9); cartel('Lo ha levantado', a.ultima ? 'Ya no pueden revivir. ¡Acaba con ellos!' : 'Tienen que caer casi a la vez'); }, NEMESIS: () => {},
  SENAL_JEFE: (a) => { bocas.delJefe(disfraz(partida.est.indice), partida.est.t); sonido.efecto(a.cual === 'VERDUGO' ? 'CORO' : 'ALARMA_ESCUDO', 0.8); fx.luz('onda', a.x, 0.1, a.z, ROJO, 3, 0.7); }, ROBA_TORRE: (a) => { sonido.efecto('GRIETA', 1); fx.numero(a.x, 3, a.z, '¡Torre robada!', { color: '#ff8d86', tam: 34, sube: 0.7 }); cartel('', 'Acércate a la torre robada para recuperarla'); }, DEVUELTA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.8); fx.estallar(a.x, 1.4, a.z, [VERDE, [1, 1, 1]], 26, { sube: 5 }); fx.numero(a.x, 3, a.z, '¡Recuperada!', { color: '#8ff0b2', tam: 30 }); },
  FALLA: (a) => { sonido.efecto('GOLPE', 1); temblar(0.5); fx.numero(a.x, 3, a.z, '¡Falló! Ahora es más débil', { color: '#8ff0b2', tam: 32, sube: 0.7 }); chispa.reir(); }, MUERDE: (a) => { sonido.efecto('CHOQUE', 1); temblar(0.7); fx.estallar(a.x, 1, a.z, ASTILLA, 40, { fuerza: 6, sube: 6, tam: 0.24 }); fx.numero(a.x, 2.6, a.z, '¡Mordido! Parado un rato', { color: '#ff8d86', tam: 28 }); }, RETROCEDE: (a) => { sonido.efecto('PULSO_GRAVE', 1); fx.luz('onda', a.x, 0.1, a.z, [0.6, 0.5, 1], 14, 0.9); fx.numero(a.x, 3.2, a.z, '¡Atrás en el tiempo!', { color: '#d9c9ff', tam: 32, sube: 0.7 }); },
  TRATO: () => { sonido.efecto('CAMPANA', 1); }, TRATO_SI: (a) => { sonido.efecto('MONEDA', 1); fx.estallar(a.x, 1.5, a.z, [DORADO, ROJO], 40, { sube: 6 }); }, TRATO_NO: () => sonido.efecto('TOQUE', 0.6), NIDOS: (a) => { sonido.efecto('CUERNO', 0.9); cartel('¡Nidos!', 'Sal a romperlos: sacan tropa y curan a Ah Muzen Cab'); fx.luz('onda', a.x, 0.1, a.z, ROJO, 6, 0.8); }, IMITA: (a) => { sonido.efecto('ESCUDO', 1); fx.numero(a.x, 3.2, a.z, '¡Copia lo que uses!', { color: '#e8ecff', tam: 32, sube: 0.7 }); }, COPIA: (a) => { sonido.efecto('DESCARGA', 1); fx.luz('onda', a.x, 0.1, a.z, [0.8, 0.9, 1], 6, 0.6); fx.numero(a.x, 3.2, a.z, a.cual === 'PULSO' ? '¡Copió el pulso!' : '¡Copió tu habilidad!', { color: '#ff9be0', tam: 32 }); },
  SALE_CARAVANA: () => cartel('¡Sale la caravana!', 'Ve a su lado: si llega, trae ayuda'), CARAVANA: (a) => { if (a.llega) { sonido.efecto('CORO', 0.8); cartel('¡La caravana llegó!', 'Dos trabajadores y oro para el refugio'); chispa.reir(); } else { sonido.efecto('EXPLOSION', 0.7); fx.estallar(a.x, 0.6, a.z, ASTILLA, 40, { fuerza: 6, sube: 5 }); cartel('Perdiste la caravana'); } }, TRUENO: (a) => { sonido.efecto('DESCARGA', cerca(a)); rayos.push({ puntos: [[a.x + 1.5, 12, a.z - 1], [a.x, 0.3, a.z]], t: 0.2 }); fx.luz('fuego', a.x, 0.5, a.z, [0.7, 0.7, 1], 1.8, 0.35); }, INTERFIERE: (a) => { sonido.efecto('AVERIA', 0.7); fx.numero(a.x, 3, a.z, 'Interferencia', { color: '#ff8d86', tam: 26 }); }, CAE_GUARDIA: (a) => { sonido.efecto('EXPLOSION', 0.9); fx.estallar(a.x, 1.2, a.z, ASTILLA, 50, { fuerza: 7, sube: 7 }); cartel('Cayó la torre prestada', 'Su sitio queda libre para construir'); }, ABREN: () => { sonido.efecto('CAMPANA', 0.9); cartel('¡Minas abiertas!', 'Ya puedes construirlas'); },
  DOBLE: () => { sonido.efecto('CUERNO', 1); cartel('¡Doble o nada!', 'Dos oleadas a la vez'); temblar(0.4); }, FIN_DOBLE: (a) => { sonido.efecto(a.bien ? 'CORO' : 'AVERIA', 0.9); cartel(a.bien ? `¡Doble! +${a.premio} de oro` : 'Nada: el refugio sufrió demasiado', a.bien ? 'Y eliges una carta de más' : 'Sin oro esta vez'); }, CAE_HEROE: (a) => { sonido.efecto('GOLPE_CASCO', 1); fx.numero(a.x, 2, a.z, '¡Caída!', { color: '#ff8d86', tam: 34 }); }, LEVANTA: (a) => { sonido.efecto('ACORDE_ASCENDENTE', 0.9); fx.estallar(a.x, 0.8, a.z, [VERDE, [1, 1, 1]], 26, { sube: 5 }); }, APORTA: () => sonido.efecto('MONEDA', 0.7), DA: (a) => { sonido.efecto('MONEDA', 0.7); fx.numero(a.x, 1.9, a.z, `+${a.cuanto}`, { color: '#ffd23f', tam: 30 }); }, SENAL: (a) => { sonido.efecto('CAMPANA', 0.8); if (SENALES[a.k]) fx.numero(a.x, 2.6, a.z, SENALES[a.k], { color: '#ffe9a8', tam: 28, sube: 0.5, dura: 1.8 }); fx.luz('onda', a.x, 0.1, a.z, a.j ? [1, 0.5, 0.9] : CIAN, 4, 1); },
  APAGON: (a) => { sonido.efecto('GRIETA', 0.9); sonido.efecto('AVERIA', 0.6); temblar(0.35); for (const p of partida.pads) if (p.tipo === TIPO.TORRE && p.nivel) fx.luz('halo', p.ex, 1.4, p.ez, [0.6, 0.5, 1], 2.2, 0.4); fx.numero(yo().x, 2.4, yo().z, `¡Apagón! ${String(a.dura).replace('.', ',')} s`, { color: '#d9c9ff', tam: 32, sube: 0.7 }); },
  EMPUJON: () => { sonido.efecto('GOLPE', 0.6); temblar(0.3); cam.golpe = 0.4; },
  OLEADA: (a) => { sonido.efecto('CUERNO', 0.9); const D = disfraz(partida.est.indice); bocas.deChispa(D, a.n, partida.est.t); if (a.jefe && (D || a.jefe !== 'JEFE')) cartel(nombreJefe(a.jefe, partida.est.indice), CONSEJO_JEFE[a.jefe], true); else cartel(a.ultima ? '¡Oleada final!' : `Oleada ${a.n}`, anunciada?.n === a.n ? [...anunciada.mutaciones.map((m) => m.nombre), anunciada.estilo, anunciada.por].filter(Boolean).join(' · ') : ''); sonido.musica('TENSION', a.ultima ? 0.9 : Math.min(0.85, 0.45 + a.n * 0.06)); },
  ETAPA: (a) => { sonido.efecto('CUERNO', 0.7); apuntarPunto(); if (hayCartas()) dibujarCartas(); pantallas(); cartel(`¡Siguen llegando! ${a.n}/${partida.totalOleadas()}`, 'Invasión continua: no hay pausa'); },
  BANDERAS: () => { sonido.efecto('CUERNO', 0.8); }, CAE_BANDERA: (a) => { sonido.efecto('CORO', 0.9); temblar(0.5); fx.luz('onda', a.x, 0.1, a.z, DORADO, 6, 0.8); fx.estallar(a.x, 1.6, a.z, [DORADO, ROJO, [1, 1, 1]], 50, { fuerza: 6, sube: 7 }); cartel(a.quedan ? '¡Estandarte tomado!' : '¡Conquista completa!', a.quedan ? `Quedan ${a.quedan}: ahora salen de más lejos` : 'Acaba con los que quedan'); },
  HUYE_JEFE: (a) => { sonido.efecto('CUERNO', 0.9); fx.estallar(a.x, 1, a.z, [[0.6, 0.6, 0.7], [0.3, 0.3, 0.4]], 60, { fuerza: 6, sube: 5 }); fx.luz('onda', a.x, 0.1, a.z, CIAN, 5, 0.6); cartel('¡Huye herido!', `${nombreJefe(a.que, partida.est.indice)} volverá con el ${Math.round(a.vida * 100)} % de vida`); },
  FIN_OLEADA: (a) => { if (opcion('fiestas', true)) fiesta = 2.4; sonido.efecto('ACORDE_ASCENDENTE', 0.8); if (abreFlanco) sonido.efecto('ALARMA', 0.6); cartel(`¡Oleada ${a.n} superada!`, abreFlanco ? 'Se abre otro camino: ahora vienen también por la izquierda' : ''); abreFlanco = false; if (partida.est.fase === FASE.ESPERA) { apuntarPunto(); if (hayCartas()) dibujarCartas(); } sonido.musica('TALLER', 0.5); chispa.reir(); }, GANA_NIVEL: () => { if (!victoriaValida()) return; sonido.efecto('CORO', 1); if (partida.est.peor < 0.15) cartel('¡Por los pelos!', `El refugio llegó a estar al ${Math.round(partida.est.peor * 100)} %`); else cartel('¡Lo lograste!'); if (opcion('fiestas', true)) { fiesta = 3; const c = partida.castillo; for (let i = 0; i < 5; i++) { const x = c.x + Math.sin(i * 1.26) * 4, z = c.z + Math.cos(i * 1.26) * 3; fx.estallar(x, 3, z, [DORADO, CIAN, VERDE, [1, 0.5, 0.8]], 26, { fuerza: 5, sube: 5, tam: 0.16, dura: 1.4 }); } } chispa.reir(); acabo = 2.6; }, PIERDE: (a) => { sonido.efecto('EXPLOSION', 1); const c = partida.castillo; fx.luz('fuego', c.x, 1.2, c.z, NARANJA, 4, 1.2); fx.estallar(c.x, 1, c.z, [[0.9, 0.9, 0.95], CIAN, NARANJA], 80, { fuerza: 8, sube: 8, tam: 0.3, dura: 1.6 }); temblar(1); acabo = 2.0; },
};

// ------------------------------------------------------------------ cuadro
function camaraDe(dt) {
  const pareja=local(papel)&&papel.duo&&estado===ESTADO.PLAYING?partida.jugadores[1]:null, a1=yo();
  const j=pareja?{x:(a1.x+pareja.x)/2,z:(a1.z+pareja.z)/2,vx:0,vz:0}:a1;
  const distancia=pareja?Math.hypot((a1.x-pareja.x)*lienzo.height/lienzo.width,a1.z-pareja.z):0;
  const titulo = estado === ESTADO.TITLE, zoom = titulo ? (pestana === PORTADA ? 16 : 30) : Math.max(partida.est.def.zoom * CERCA,distancia*1.85+8) + (partida.enemigos.some((m) => ENEMIGOS[m.tipo].jefe) ? 2.8 : partida.enemigos.some((m) => m.tipo === 'GIGANTE') ? 1.6 : 0), k = 1 - Math.exp(-CAMARA.sigue * dt); cam.dist += (zoom - cam.dist) * (1 - Math.exp(-2.2 * dt)); cam.x += ((titulo ? (pestana === PORTADA ? partida.castillo.x - 4 : 0) : j.x + j.vx * 0.10) - cam.x) * k; cam.z += ((titulo ? (pestana === PORTADA ? partida.castillo.z : 1) : j.z + j.vz * 0.10 - CAMARA.adelanta) - cam.z) * k; cam.tiembla = Math.max(0, cam.tiembla - dt * 2.4); cam.golpe = Math.max(0, cam.golpe - dt * 2.5);
  const inc = titulo ? 0.62 : CAMARA.inclina, a = titulo ? (calidad === 'basica' ? 0 : Math.sin(t * 0.12) * (pestana === PORTADA ? 0.12 : 0.5)) : 0, s = cam.tiembla * cam.tiembla * 0.45, dx = Math.sin(t * 71) * s, dy = Math.sin(t * 83 + 1) * s, centro = [cam.x + dx, 0.5 + dy, cam.z], ojo = [centro[0] + Math.sin(a) * Math.cos(inc) * cam.dist, centro[1] + Math.sin(inc) * cam.dist, centro[2] + Math.cos(a) * Math.cos(inc) * cam.dist];
  const v = m4.mirar(ojo, centro, [0, 1, 0]), p = m4.perspectiva(CAMARA.campo, lienzo.width / lienzo.height, 0.1, 400); return { ojo, vista: v, proy: p, vistaInv: m4.invertir(v), proyInv: m4.invertir(p), vp: m4.mul(p, v) };
}
/** ¿Cae dentro de la pantalla, con `m` metros de margen? Lo que no se ve no se dibuja ni hace sombra. */
function seVe(vp, x, z, m) { const c = m4.aplicar(vp, [x, 0.6, z, 1]), k = c[3] + m; return c[3] > 0 && Math.abs(c[0]) < k * 1.02 + m && Math.abs(c[1]) < k * 1.02 + m * 1.4; }
function pintar(dt) {
  const p = partida, j = p.jugador, camara = ultimaCamara = camaraDe(dt), copias = vista.fijas().filter((c) => seVe(camara.vp, c.x, c.z, 2.2)), vivas = crearLista(), bulto = crearLista(), pincel = crearPincel(), pisan = [{ x: j.x, z: j.z, r: 0.5 }], focos = [], burbujas = [];
  vista.castillo(p.castillo, t, copias); for (const q of p.pads) { q[JUNTO] = Math.hypot(q.x - j.x, q.z - j.z) < 2.6; if (!seVe(camara.vp, q.ex, q.ez, 2.2)) continue; if (q.nivel && q.tipo !== TIPO.CASTILLO) vista.edificio(q, t, copias, vivas); if (estado !== ESTADO.TITLE) { const d = p.pide(q); vista.pad(q, d, vivas, t, d && p.est[d.moneda] + q.pagado >= d.costo, p.esperaDe(q)); } }
  fiesta = Math.max(0, fiesta - dt); p.trabajadores.forEach((w, i) => { w[TRAJE] = obrero(i).traje; w[FIESTA] = Math.min(1, fiesta) * (1 - Math.min(1, w.anda)); }); for (const w of p.trabajadores) if (seVe(camara.vp, w.x, w.z, 1)) { copias.push(vista.trabajador(w, t, vivas)); if (pisan.length < 6) pisan.push({ x: w.x, z: w.z, r: 0.35 }); } for (const m of p.enemigos) if (seVe(camara.vp, m.x, m.z, m.tam * 1.2)) { if (ENEMIGOS[m.tipo].jefe && disfraz(p.est.indice)?.traza) { if (!m.hondo) muneco(vivas, m, disfraz(p.est.indice).traza, t); } else copias.push(enrojecer(esBicho(m.tipo) ? viva.bicho(m, t) : vista.enemigo(m, t), m, p.est.indice)); if (m.escudo > 0 && m.estado !== DE_ENEMIGO.MUERE) burbujas.push({ pos: [m.x, 0.75 * m.tam, m.z], radio: 0.95 * m.tam, color: CIAN, fuerza: 0.35 + 0.5 * m.escudo / m.maxEscudo + m.destello * 0.6 }); }
  for (const c of p.sueltos) vivas.pon(MALLA.CILINDRO, [c.x, c.y + (c.va ? 0 : Math.abs(Math.sin(c.t * 3)) * 0.05), c.z], [0.32, 0.09, 0.32], COLOR.oro, { giro: c.t * 4, inclina: 1.25, brillo: 0.6, emite: 0.05 });
  for (const c of p.tesoros) { if (c.que === 'cristal' || !seVe(camara.vp, c.x, c.z, 1)) continue; const y = 0.34 + Math.sin(t * 2.6 + c.id) * 0.08, e = Math.min(1, c.t * 3); if (c.que === 'poder') { vista.poder(c, t, vivas); pincel.aro([c.x, 0.06, c.z], [0, 1, 0], DE_PODER[c.cual], 1.1, 0.95, 0); pincel.halo([c.x, 0.7, c.z], DE_PODER[c.cual], 0.5, 1.1); continue; } for (let i = 0; i < 3; i++) { const a = i * 2.094 + t * 1.1, x = c.x + Math.sin(a) * 0.3, z = c.z + Math.cos(a) * 0.3; if (c.que === MONEDA.ORO) vivas.pon(MALLA.CILINDRO, [x, y, z], [0.42 * e, 0.12 * e, 0.42 * e], COLOR.oro, { giro: t * 2 + i, inclina: 1.25, brillo: 0.6, emite: 0.05 }); else vista.fruta(vivas, x, y, z, 0.36 * e); } pincel.aro([c.x, 0.06, c.z], [0, 1, 0], c.que === MONEDA.ORO ? NARANJA : VERDE, 0.7, 0.75, 0); }
  for (const f of p.tiros) { const b = [f.x, f.y, f.z], col = f.de === 'JUGADOR' ? CIAN : f.rama === 'RAYO' ? [0.8, 0.45, 1.0] : f.rama === 'HIELO' ? HIELO : f.rama === 'CANON' || f.rama === 'MORTERO' ? NARANJA : f.rama === 'VENENO' ? VERDE : f.de === 'TORRETA' ? CIAN : f.nivel === 2 ? VERDE : NARANJA; pincel.trazo([f.x - (f.dx || 0) * 0.7, f.y - (f.dy || 0) * 0.7, f.z - (f.dz || 0) * 0.7], b, col, f.critico ? 1.6 : 1, f.critico ? 0.16 : 0.10, 0.95); vivas.pon(MALLA.ESFERA, b, f.rama === 'MORTERO' ? [0.42, 0.42, 0.42] : f.critico || f.rama === 'CANON' ? [0.24, 0.24, 0.24] : [0.15, 0.15, 0.15], col, { emite: 1 }); if (focos.length < 3) focos.push({ pos: b, fuerza: 0.6, color: col }); }
  const torre = estado === ESTADO.PLAYING && p.pads.find((q) => q.tipo === TIPO.TORRE && Math.min(Math.hypot(q.x - j.x, q.z - j.z), Math.hypot(q.ex - j.x, q.ez - j.z)) < 1.6); if (torre) { const n = torre.nivel, A = (k) => p.torreDe(torre, k).alcance; pincel.aro([torre.ex, 0.07, torre.ez], [0, 1, 0], [0.35, 0.65, 1.0], 0.32, A(Math.max(1, n)), 0); if (n && n < 5) pincel.aro([torre.ex, 0.07, torre.ez], [0, 1, 0], VERDE, 0.2, A(n + 1), 0); } // hasta dónde llega, y hasta dónde llegaría
  const g = estado === ESTADO.PLAYING && aviso?.pad ? aviso : null; if (g) { const y = 1.75 + Math.sin(t * 5) * 0.18; vivas.pon(MALLA.CONO, [g.pad.x, y, g.pad.z], [0.62, 0.62, 0.62], [1.0, 0.50, 0.04], { inclina: Math.PI, emite: 0.08 }); vivas.pon(MALLA.CILINDRO, [g.pad.x, y + 0.5, g.pad.z], [0.24, 0.42, 0.24], [1.0, 0.50, 0.04], { emite: 0.08 }); }
  for (let i = rayos.length - 1; i >= 0; i--) { const r = rayos[i]; if ((r.t -= dt) <= 0) { rayos.splice(i, 1); continue; } for (let k = 1; k < r.puntos.length; k++) pincel.trazo(r.puntos[r.cadena ? k - 1 : 0], r.puntos[k], r.cadena ? HIELO : [0.8, 0.5, 1.0], r.t * 9, 0.11, 0); }
  for (const c of p.caidas) { const k = Math.max(0, c.t / METEORO.tarda), y = 0.5 + k * 13, q = [c.x + k * 5, y, c.z - k * 3]; vivas.pon(MALLA.ESFERA, q, [1.0, 1.0, 1.0], [1.0, 0.35, 0.05], { emite: 1 }); pincel.trazo([q[0] + 2, q[1] + 5, q[2] - 1.2], q, NARANJA, 1.4, 0.55, 0.9); pincel.aro([c.x, 0.08, c.z], [0, 1, 0], [1, 0.3, 0.1], 0.9, METEORO.radio, 0); }
  for (const q of p.torretas) copias.push(vista.torreta(q, t)); for (const m of p.enemigos) if (m.veneno > 0 && m.estado !== DE_ENEMIGO.MUERE) for (let i = 0; i < 2; i++) { const f = (t * 1.3 + i / 2 + m.id * 0.37) % 1; vivas.pon(MALLA.ESFERA, [m.x + Math.sin(i * 3 + m.id) * 0.25 * m.tam, 0.7 * m.tam + f * 0.8, m.z], [0.2 * (1 - f), 0.2 * (1 - f), 0.2 * (1 - f)], [0.30, 1.0, 0.12], { emite: 0.8 }); }
  if(insignia&&estado===ESTADO.PLAYING){
    const h=yo();pincel.aro([h.x,0.22,h.z],[0,1,0],insignia,1.4,0.9,0);
  }
  if(local(papel)) for(const [n,h] of p.jugadores.entries()){
    if(papel.maestria[n?'iria':'chispa']>=XP)pincel.aro([h.x,0.12,h.z],[0,1,0],n?CIAN:DORADO,1.15,1,0);
  }
  viva.dibujar(p, { t, vivas, pincel, copias, ve: (x, z, m) => seVe(camara.vp, x, z, m), jugando: estado === ESTADO.PLAYING, fusion: panel.mira(), destinos: panel.destinos() });
  if (mascota && estado !== ESTADO.TITLE) viva.mascota(mascota, p.jugadores[0], t, copias); if (estela && estado === ESTADO.PLAYING && enJuego() && !hayCartas() && !calma() && j.anda > 0.4 && Math.random() < dt * (estela.estela ? 40 : 20)) fx.estallar(j.x, 0.3, j.z, [estela.luz, estela.borde], 1, { fuerza: 0.8, sube: 1.4, tam: estela.estela ? 0.17 : 0.13, dura: 0.8 });
  fx.dibujar(vivas, pincel, vista.fruta);
  const blanco = p.enemigos.find((m) => m.id === j.apunta), s = { x: j.x, z: j.z, y: 0, rumbo: j.rumbo, paso: j.paso, anda: acabo > 0 ? 0 : j.anda, apunta: null, cara: p.est.fase === FASE.PERDIDO ? 'triste' : 'feliz', alza: p.est.fase === FASE.GANADO }; if (blanco) { const dx = blanco.x - j.x, dz = blanco.z - j.z, dy = 0.45 * blanco.tam + (ENEMIGOS[blanco.tipo].alto || 0) - 0.75, l = Math.hypot(dx, dy, dz) || 1; s.apunta = [dx / l, dy / l, dz / l]; }
  chispa.animar(s, dt, t); const pos = chispa.pos(s); bulto.pon(MALLA.ESFERA, [pos[0], pos[1] + 0.32, pos[2]], [0.72, 0.62, 0.66], [1, 1, 1]); bulto.pon(MALLA.ESFERA, [pos[0], pos[1] - 0.2, pos[2]], [0.42, 0.62, 0.40], [1, 1, 1]);
  const q = MODO_G.escalones[escalon]; if (!window.__fijo) Object.assign(mundo.ajustes, { muestras: q.muestras, densidad: q.densidad, brillo: q.brillo, sombra: cuadros++ % q.cada === 0 });
  mundo.dibujar({ camara, t, copias, vivas, bulto, chispa: { x: j.x, z: j.z, pos }, dibujarChispa: () => chispa.dibujar(camara, pos, mundo.solEnVista(camara)), focos, pisan, pincel, burbujas, sentir: cam.golpe > 0 && !calma() ? { prisa: 0, golpe: cam.golpe * 0.6, sacudida: 0 } : null, clima: p.est.def.clima });
  dibujado = { x: yo().x, z: yo().z, copias: copias.length, piezas: vivas.piezas() }; rotular(camara);
}
const bocas = crearBocadillos();
/** El estandarte de quien se disfraza de jefe y lo que se dicen. */
function disfrazar(c, p, en, u, t) {
  const D = disfraz(p.est.indice); if (!D) return; const J = p.enemigos.find((m) => ENEMIGOS[m.tipo].jefe && m.estado !== DE_ENEMIGO.MUERE && !m.hondo), a = J && en([J.x, J.tam * (D.traza ? ALTO_MUNECO : 0.95), J.z]), h = yo(p), b = en([h.x, 1.7, h.z]); for (const m of portadores(p)) { const q = en([m.x, (ENEMIGOS[m.tipo].alto || 0) + m.tam * 0.85, m.z]); if (q && q[0] > 0 && q[0] < W && q[1] > 0) estandarte(c, D, q[0], q[1], enPequeno(u), t + m.id); }
  if (a) estandarte(c, D, a[0], a[1], u, t);
  for (const q of bocas.vivos(p.est.t)) { const s = q.quien === 'CHISPA' ? b : a && [a[0] + 150 * u, a[1] - 50 * u]; if (s) bocadillo(c, q.texto, s[0], s[1], u, W); }
}
function rotular({ vp }) {
  afinarLetras(dpr);
  const c = c2, p = partida, en = (q) => aPantalla(vp, q, W, H), u = Math.min(1.5, Math.max(TACTIL ? 0.8 : 0.75, H / 950)); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); if (estado === ESTADO.TITLE) return; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const q of p.pads) { // qué es cada círculo, cuánto falta y en qué nivel está
    const d = p.pide(q), viva = q.tipo === TIPO.BARRERA && q.nivel && q.estado !== DE_PAD.ROTO; if (viva && q.hp < q.maxHp) { const a = en([q.x, 1.9, q.z]); if (a) barraDe(c, a[0], a[1], 74 * u, 9 * u, q.hp / q.maxHp, q.hp < q.maxHp * 0.35 ? '#ff5a5f' : '#5cc8ff'); }
    if (!d || (viva && !q[JUNTO])) continue; const a = en([q.x, 0.05, q.z]), b = en([q.x, 0.05, q.z + 1.28]); if (!a || a[0] < -80 || a[0] > W + 80 || a[1] < -60 || a[1] > H + 60) continue;
    const falta = Math.ceil(d.costo - q.pagado - 1e-6), llega = p.est[d.moneda] >= falta, nombre = nombreDe(q, d), max = q.tipo === TIPO.CHOZA ? '' : q.nivel ? ` · Nv ${q.nivel}→${q.nivel + 1}` : '', encimaDe = Math.hypot(q.x - yo(p).x, q.z - yo(p).z) < 1.05;
    c.globalAlpha = llega || q[JUNTO] ? 1 : 0.78; const bajoBarra = Math.abs(a[0] - W / 2) < 230 * u ? 104 * u : 40 * u, y = Math.max(bajoBarra, encimaDe ? b[1] + 14 * u : a[1]); if (!encimaDe && y > a[1] + 30 * u) { c.globalAlpha = 1; continue; } icono(c, d.moneda, a[0] - 17 * u, y, 10.5 * u); c.textAlign = 'left'; letrero(c, String(falta), a[0] - 3 * u, y + 1, 21 * u, llega ? '#fff' : '#ff9b96'); c.textAlign = 'center'; letrero(c, nombre + (q.estado === DE_PAD.ROTO ? '' : max), b[0], encimaDe ? y + 22 * u : b[1], 14 * u, '#e8ecff', '#1b1238', 800);
    if (encimaDe && p.est.eligiendo !== q.id) letrero(c, sinTeclas(explica(q, p)), b[0], y + 43 * u, 15 * u, '#ffe9a8', '#1b1238', 800); if (q.pagando && q.ayudan) letrero(c, `+${35 * q.ayudan}% ayuda`, b[0], y + 62 * u, 14 * u, '#8ff0b2'); c.globalAlpha = 1;
  }
  for (const q of p.pads) if (q.nivel && q.tipo === TIPO.MINA) { const seca = q.seca, llena = q.pila >= EDIFICIOS.MINA.tope; if (!seca && !llena && !(p.def.reserva && !p.est.sinFin && q[JUNTO])) continue; const a = en([q.ex, 2.0, q.ez]); if (a) letrero(c, llena ? '¡Llena!' : seca ? 'Agotada' : `Filón: ${q.queda * EDIFICIOS.MINA.produce * q.rica} de oro`, a[0], a[1] + (llena ? Math.sin(t * 6) * 3 : 0), (llena ? 22 : 16) * u, llena ? '#ffd23f' : '#d5d9ea'); }
  for (const m of p.enemigos) { if (m.estado === DE_ENEMIGO.MUERE || (!m.escudo && m.hp >= m.maxHp && m.tipo !== 'GIGANTE') || ENEMIGOS[m.tipo].jefe) continue; if (m.hondo || m.falso || m.sigue && m.hp >= m.maxHp) continue; const E = ENEMIGOS[m.tipo], a = en([m.x, (E.alto || 0) + m.tam * (m.tipo === 'GIGANTE' ? 1.15 : E.vuela ? 0.5 : m.maxEscudo ? 1.3 : 1.05) + 0.25, m.z]); if (a && m.escudo > 0) barraDe(c, a[0], a[1] - 9 * u, 58 * u, 5 * u, m.escudo / m.maxEscudo, '#5cc8ff'); if (a && E.roba) letrero(c, m.botin ? `¡${m.botin}!` : '!', a[0], a[1] - 16 * u, 24 * u, '#ffd23f'); if (a) barraDe(c, a[0], a[1], (m.tipo === 'GIGANTE' ? 120 : m.tipo === 'BRUTO' || m.maxEscudo ? 58 : 34) * u, (m.tipo === 'GIGANTE' ? 11 : 6) * u, m.hp / m.maxHp, '#ff5a5f'); }
  disfrazar(c, p, en, u, t); p.enemigos.filter((m) => ENEMIGOS[m.tipo].jefe && m.estado !== DE_ENEMIGO.MUERE).slice(0, 2).forEach((reina, i, L) => { const y = i * 20 * u; if (!i) letrero(c, nombreJefe(reina.tipo, p.est.indice) + (L.some((q) => q.levanta > 0) ? ` · ¡túmbalo en ${Math.ceil(L.find((q) => q.levanta > 0).levanta)}!` : reina.debil > 0 ? ' · ¡débil!' : reina.hondo ? ' · bajo tierra' : ''), W / 2, 92 * u, 19 * u, '#ff9be0'); barraDe(c, W / 2, 106 * u + y, 420 * u, 13 * u, reina.hp / reina.maxHp, '#e23ba6'); if (reina.escudo > 0) barraDe(c, W / 2, 97 * u + y, 420 * u, 5 * u, reina.escudo / reina.maxEscudo, '#5cc8ff'); });
  const S = p.est.suceso, E = p.est.estrella; if (S && S.cual !== 'ECLIPSE') { const a = en([S.mx ?? S.x, 2.3, S.mz ?? S.z]); if (a) letrero(c, S.cual === 'PUENTE' && !S.roto ? 'Párate aquí para hundirlo' : S.cual === 'NAVE' ? 'Quédate cerca para rescatarla' : S.cual === 'MERCADER' ? 'Sube tu torre más floja: 60 de oro' : SUCESOS[S.cual].nombre, a[0], a[1], 17 * u, '#ffe9a8'); }
  for (const q of p.pads) { if (q.prestada) { const a = en([q.ex, 3.1, q.ez]); if (a) { barraDe(c, a[0], a[1], 80 * u, 8 * u, q.hp / q.maxHp, '#ffd23f'); letrero(c, 'Prestada', a[0], a[1] - 15 * u, 15 * u, '#ffe9a8'); } } else if (q.robada > 0) { const a = en([q.ex, 3.6, q.ez]); if (a) { letrero(c, `¡Robada! ${Math.ceil(q.robada)} s`, a[0], a[1], 20 * u, '#ff8d86'); if (q.rescate > 0) barraDe(c, a[0], a[1] + 18 * u, 80 * u, 8 * u, q.rescate / 1.1, '#58d68d'); } } else if (q.fusion) { const a = q[JUNTO] && en([q.ex, 2.9, q.ez]); if (a) letrero(c, RECETAS[q.fusion].nombre, a[0], a[1], 16 * u, '#fff3b8'); } if (E?.en === EN.PAD && E.pad === q.id && E.carga > 0) { const a = en([q.ex, 2.5, q.ez]); if (a) letrero(c, `Guarda ${Math.round(E.carga)}`, a[0], a[1], 17 * u, '#ffd23f'); } }
  if (p.est.caravana?.x != null) { const K = p.est.caravana, a = en([K.x, 1.9, K.z]); if (a) barraDe(c, a[0], a[1], 80 * u, 8 * u, K.hp / K.maxHp, '#58d68d'); }
  for (const n of fx.numeros) { const k = n.t / n.dura, a = en([n.x, n.y, n.z]); if (!a) continue; const salto = k < 0.18 ? 0.5 + k / 0.18 * 0.75 : Math.max(1, 1.25 - (k - 0.18) * 1.6); c.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1; letrero(c, n.texto, a[0], a[1] - (1 - (1 - k) ** 2) * 58 * n.sube * u, n.tam * salto * u, n.color); } c.globalAlpha = 1;
  const guiado = estado === ESTADO.PLAYING && aviso?.pad ? aviso : null, puntos = []; for (const m of p.enemigos) if (m.bandera && p.asalto.abierta(m)) puntos.push([[m.x, 1, m.z], '#ff5a5f', '🚩']); else if (['ACECHA', 'ROBA'].includes(m.estado)) puntos.push([[m.x, 1, m.z], '#ffc93c', '!']); if (guiado) puntos.push([[guiado.pad.x, 0, guiado.pad.z], '#ffc93c', '']); if (E && [EN.LADRON, EN.CAIDA].includes(E.en)) { const s = p.estrella.sitio(); puntos.push([[s.x, 0.8, s.z], '#ffd23f', '★']); } if (S && S.cual !== 'ECLIPSE') puntos.push([[S.mx ?? S.x, 0.5, S.mz ?? S.z], '#b48cff', '!']); if (p.est.caravana?.x != null) puntos.push([[p.est.caravana.x, 0.8, p.est.caravana.z], '#58d68d', '']); for (const q of p.pads) if (q.robada > 0) puntos.push([[q.ex, 1, q.ez], '#ff5a5f', '!']); for (const m of p.enemigos) if (m.tipo === 'NIDO' && m.estado !== DE_ENEMIGO.MUERE) puntos.push([[m.x, 0.5, m.z], '#e23ba6', '']); for (let r = 0; r < p.rutas.length; r++) { const lider = p.enemigos.filter((m) => m.ruta === r && m.estado !== DE_ENEMIGO.MUERE).sort((a, b) => b.s - a.s)[0]; if (lider) puntos.push([[lider.x, 0.5, lider.z], '#ff5a5f', '!']); else if (p.est.fase === FASE.ESPERA && p.est.reloj < 8 && p.proxima().caminos[r]) puntos.push([[p.rutas[r][8].x, 0.5, p.rutas[r][8].z], '#ff5a5f', '!']); }
  for (const [q, color, marca] of puntos) { // flechas en el borde hacia lo que no se ve
    const a = en(q); if (!a || (a[0] > 30 && a[0] < W - 30 && a[1] > 30 && a[1] < H - 30)) continue; const cx = W / 2, cy = H / 2, dx = a[0] - cx, dy = a[1] - cy, k = Math.min((W / 2 - 54) / Math.abs(dx || 1), (H / 2 - 110) / Math.abs(dy || 1)), x = cx + dx * k, y = cy + dy * k, ang = Math.atan2(dy, dx), r = (19 + Math.sin(t * 6) * 2) * u;
    c.save(); c.translate(x, y); c.fillStyle = color; c.strokeStyle = '#1b1238'; c.lineWidth = 4; c.rotate(ang); c.beginPath(); c.moveTo(r * 1.65, 0); c.arc(0, 0, r, 0.62, Math.PI * 2 - 0.62); c.closePath(); c.stroke(); c.fill(); c.rotate(-ang); if (marca) letrero(c, marca, 0, 1, 24 * u, '#fff'); c.restore();
  }
}
/** La regla del nivel; en los picos, la de su jefe de esta vez. */
const reglaDe = (p) => { const j = p.escenario?.jefe; return j && p.est.def.regla === 'REINA' ? { nombre: nombreJefe(j, p.est.indice), texto: CONSEJO_JEFE[j] } : p.regla; };
const enJuego = () => partida.est.fase === FASE.ESPERA || partida.est.fase === FASE.OLEADA;
/** La simulación va a pasos iguales, vaya como vaya la pantalla; el ritmo cambia cuántos se dan, no lo que duran. */
let entradaPad=null;
function simular(dt) {
  if(local(papel)){
    const msg=guiaLocal(partida,papel);
    if($('guia-local').textContent!==msg)$('guia-local').textContent=msg;
    if(papel.reto===3){
      if(partida.est.estrella.en===EN.HEROE)papel.recuperada=true;
      if(!papel.recuperada&&partida.est.estrella.en==='CAIDA')partida.est.estrella.t=Math.min(1,partida.est.estrella.t);
      if(!papel.recuperada&&partida.est.t>=20){acabo=0;return finLocal(false)}
    }
  }
  if (enRed()) return seguirRed(dt);
  const ritmo = memoria.ritmo(); if (!viendo() && Math.round(partida.est.prisa * 10) !== Math.round(ritmo * 10)) pedir('PRISA', [Math.round(ritmo * 10)]);
  if (viendo()) { for (resto += dt * papel.prisa; resto >= PASO; resto -= PASO) { recordar(); if (!papel.q.dar()) { resto = 0; const f = papel.fin; papel.fin = null; f?.(); break; } } return; }
  if (papel?.avance?.mira(partida, t)) { if (!papel.parado) { papel.parado = true; cartel('Sin conexión', 'Tu intento espera aquí hasta que vuelva'); } return; } if (papel?.parado) { papel.parado = false; cartel('¡Seguimos!', ''); }
  if (lento > 0) { lento -= dt; dt *= 0.28; }
  for (resto += dt * ritmo; resto >= PASO; resto -= PASO) { if (hayCartas() || !enJuego()) { resto = 0; break; } papel?.antes?.(partida); const entrada = entradaPad||mando(), q = cuantizar(pilotoInicio ? pilotoInicio(entrada) : entrada), m = partida.mandos[soy]; if (Math.round(m.x * 16) !== q[0] || Math.round(m.z * 16) !== q[1]) pedir('MUEVE', q); recordar(); partida.dar(); }
}
const ANTES = Symbol('dónde estaba'), moviles = function* () { for (const L of [partida.jugadores, partida.trabajadores, partida.enemigos, partida.tiros, partida.sueltos]) yield* L; };
const recordar = () => { for (const q of moviles()) { const a = q[ANTES] ||= {}; a.x = q.x; a.y = q.y; a.z = q.z; } };
/** Pinta entre el paso anterior y el último, para que a 60, 90 o 120 cuadros se vea igual de suave. Devuelve cómo deshacerlo. */
function entreMedias(k) {
  const L = []; for (const q of moviles()) { const a = q[ANTES]; if (!a || Math.abs(q.x - a.x) + Math.abs(q.z - a.z) > 2) continue; L.push([q, q.x, q.y, q.z]); q.x = a.x + (q.x - a.x) * k; q.z = a.z + (q.z - a.z) * k; if (q.y != null) q.y = a.y + (q.y - a.y) * k; }
  return () => { for (const [q, x, y, z] of L) { q.x = x; q.z = z; if (y != null) q.y = y; } };
}
const REPOSO_MS = 250;
let ultimoFondo = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  if (estado === ESTADO.TITLE && calidad === 'basica' && cuadros > 90) {
    if (ahora - ultimoFondo < REPOSO_MS) { antes = ahora; return; }
    ultimoFondo = ahora;
  }
  if(!cargando&&!document.hidden&&(estado!==ESTADO.PLAYING||pausado))navegar();
  if(partida&&!cargando&&!pausado&&estado===ESTADO.PLAYING&&!viendo()&&!document.hidden&&navigator.getGamepads){
    entradaPad=mandos({p:partida,q:papel,soy,mover:null,pedir,pausa:()=>pausar(),carta:tomarCarta,ramas:ramasDe});
  }else entradaPad=null;
  if (mitad && ahora - antes < 26) return; const real = antes ? ahora - antes : 16; antes = ahora; if (!partida || cargando || fueraDesde !== null || document.hidden || !document.hasFocus() && cuadros > 90 && !window.__prueba || (pausado && !enRed() && estado === ESTADO.PLAYING)) return; if (real < 1500 && !(estado === ESTADO.TITLE && calidad === 'basica')) vigilar(real);
  const dt = Math.min(real / 1000, DT_MAX), jugando = estado === ESTADO.PLAYING && !hayCartas(); t += dt;
  if (estado === ESTADO.PLAYING) { if (enRed() || jugando && enJuego()) simular(dt);if(estado!==ESTADO.PLAYING)return; for (const a of partida.avisos.splice(0))OIR[a.tipo]?.(a); hud(); if (acabo > 0 && (acabo -= dt) <= 0) { acabo = 0; terminar(partida.est.fase === FASE.GANADO); } }
  fx.avanzar(dt); const k = resto / PASO, devolver = estado === ESTADO.PLAYING && (jugando || enRed()) && enJuego() ? entreMedias(Math.min(1, k)) : null;
  const j = yo(), visual = enRed() && enJuego() && papel.visual;
  const original = visual && { x: j.x, z: j.z, vx: j.vx, vz: j.vz, anda: j.anda, paso: j.paso };
  if (visual) for (const campo in original) j[campo] = visual[campo];
  try { pintar(dt); } finally {
    if (visual) Object.assign(j, original);
    devolver?.();
  }
}
(async () => {
  medir(); dibujarSonido(); const barra = $('barra').firstElementChild; const almacen = await abrirAlmacen({ alFallar: avisarGuardado }); memoria = crearMemoria(almacen); avisarGuardado(almacen.modo()); verRitmo();
  if (TACTIL && marcaCarga.hay()) await memoria.ajustar({ floja: GRAFICA || 'sin nombre' });
  calidad = calidadDe({ pide: location.search, elige: elige(), tactil: TACTIL, grafica: GRAFICA || 'sin nombre', floja: memoria.ajustes.floja, memoria: navigator.deviceMemory, nucleos: navigator.hardwareConcurrency });
  if (TACTIL) { marcaCarga.pon(); addEventListener('pagehide', marcaCarga.quita); document.addEventListener('visibilitychange', () => { if (document.hidden) marcaCarga.quita(); else if (estado === ESTADO.CARGA) marcaCarga.pon(); }); } MODO_G = modoDe(calidad, TACTIL); fijarEscalon(MODO_G.empieza);
  try { mundo = await crearMundo(gl, modelos, nombres, { calidad, otras: [FUENTES_CHISPA], alAvanzar: (k) => { barra.style.transform = `scaleX(${k})`; } }); chispa = crearChispa(gl); vista = crearVista(modelos); viva = crearVistaViva(vista); medir(); sonido.volumen(opcion('musica', 1), opcion('efectos', 1)); vestir(); await preparar(memoria.siguiente()); } catch (e) { $('carga-texto').textContent = 'No se pudo arrancar: ' + e.message.slice(0, 300); throw e; }
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (TACTIL && !document.hidden && calidad === 'movil') memoria.ajustar({ floja: GRAFICA || 'sin nombre' }); setTimeout(() => location.reload(), 150); }); estado = ESTADO.TITLE; marcaCarga.quita(); pantallas(); requestAnimationFrame(cuadro); const L = await linea.arrancar(); ver('t-juntos', L.hay || location.protocol !== 'https:'); /* una página segura no puede hablar con un PC de casa */ if (L.nuevos) $('v-nuevos').textContent = L.nuevos; if (L.invitado && L.hay) pestana = 'juntos'; if (linea.yo()) mandarPendiente(); if (estado === ESTADO.TITLE) dibujarMenu(); ranking.arrancar();
})();
// Para las pruebas automáticas y para curiosear desde la consola.
idioma();
window.juego = { get grafica() { return { nombre: GRAFICA, calidad, escalon, mitad, fps: Math.round(medidas.fps) }; }, verPronostico, pronostico, panel, red, linea, ranking, get papel() { return papel; }, get memoria() { return memoria; }, grabar: () => grabar(partida), get mundo() { return mundo; }, empezar, pausar, pintar, ver: () => ({ estado, pausado, fps: medidas.fps, escala, escalon, mitad, dibujado, lienzo: [lienzo.width, lienzo.height], est: partida && { ...partida.est, def: undefined }, jugador: partida?.jugador, trabajadores: partida?.trabajadores.length, enemigos: partida?.enemigos.length }), get partida() { return partida; }, get camara() { return ultimaCamara; } };
