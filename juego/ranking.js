// El usuario sin contraseña ni correo y el ranking por internet. Todo funciona sin conexión: lo que falte por mandar espera en el aparato y sale solo cuando la haya.
import { cabe } from './salon.js';
import { cara } from './salon-vista.js';
/** La página publicada y el servicio que comprueba y guarda sus puntos. Solo se conectan entre sí: una copia en casa o una prueba no toca el ranking de verdad. */
export const PUBLICA = 'https://gdelgadodesarrollo.github.io', SERVICIO = 'https://refugio-estelar.onrender.com';
export const servicioDe = (origen) => (origen === PUBLICA ? SERVICIO : '');
const $ = (id) => document.getElementById(id), el = (tag, clase = '', texto = '') => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; };
/** En un alojamiento gratuito el servicio se duerme, y despertarlo lleva un rato. */
const DESPIERTA_MS = 90000, ENVIO_MS = 150000, COLA_MAX = 40, PAGINA = 20, REINTENTO_MS = 5 * 60000;
/** Fallos pasajeros: lo que no se mandó se vuelve a intentar. Con los demás, esa partida no vale y se quita. */
const PASAJERO = new Set(['SIN_RED', 'DEMASIADO', 'INTERNO', 'SIN_SESION']);
/** Lo que sumarían las victorias de este aparato: la mejor de cada nivel. Es la misma cuenta que hace el servicio, pero sin comprobar. */
export function totalPropio(resultados, perfil) { const M = new Map(); for (const r of resultados) if (r.perfil === perfil && r.marca && cabe('VELOCISTA', r.marca)) M.set(r.nivel, Math.max(M.get(r.nivel) || 0, r.marca.puntos.total)); return { puntos: [...M.values()].reduce((a, b) => a + b, 0), niveles: M.size }; }
/** Añade a la cola sin repetir y sin pasar del tope: se van las más viejas. */
export const encolar = (L, id) => [...L.filter((x) => x !== id), id].slice(-COLA_MAX);
/** `linea`: { yo, entrar(respuesta, {unir}), salir() }. `alConectar()`: hay servicio nuevo. */
export function crearRanking({ red, memoria, linea, alConectar = () => {}, servicio = servicioDe(location.origin) }) {
  let mandando = false, conectando = null, ocupado = false, aviso = '', hoja = 1, ver = false, saliendo = false, reloj = 0;
  const de = (k, d) => memoria().ajustes[k]?.[memoria().quien()] ?? d, pon = (k, v) => { const L = { ...(memoria().ajustes[k] || {}) }; if (v == null) delete L[memoria().quien()]; else L[memoria().quien()] = v; memoria().ajustar({ [k]: L }); };
  const cola = () => de('cola', []), cuenta = () => de('enLinea', null), quiere = () => de('quiere', null), abierta = () => !$('p-ranking').classList.contains('oculto') && $('p-ranking').offsetParent !== null;
  /** Busca el servicio, entra, crea el usuario que esperaba, manda lo pendiente y trae la tabla. Se puede llamar cuantas veces se quiera. */
  async function conectar() {
    if (conectando) return conectando; const quien = memoria().quien(); conectando = (async () => {
      if (!red.hay()) { const donde = servicio || memoria().ajustes.servicio; if (!donde || window.top !== window || navigator.onLine === false || !await red.probar(donde, DESPIERTA_MS)) return false; alConectar(); }
      if (memoria().quien() !== quien) return true; if (cuenta() && !linea.yo()) await linea.reentrar(); if (!cuenta() && quiere()) await crear(quiere()); if (linea.yo()) await vaciar(); await traer(); aviso = ''; return true;
    })().catch((e) => { if (!PASAJERO.has(e.codigo)) aviso = e.message; return false; }).finally(() => { conectando = null; clearTimeout(reloj); if (cola().length || quiere()) reloj = setTimeout(conectar, REINTENTO_MS); if (abierta()) dibujar(); }); return conectando;
  }
  async function crear(alias) {
    let r; try { r = await red.manda('/sesiones', { alias, avatar: memoria().perfil()?.avatar || 'ESTRELLA' }); } catch (e) { if (!PASAJERO.has(e.codigo)) pon('quiere', null); throw e; }
    pon('quiere', null); await linea.entrar(r); ver = true; let L = cola(); for (const x of memoria().resultados()) if (x.perfil === memoria().quien() && x.marca && cabe('VELOCISTA', x.marca) && memoria().repeticion(x.id)) L = encolar(L, x.id); pon('cola', L);
  }
  async function vaciar() {
    if (mandando) return; mandando = true; const quien = memoria().quien(); try { for (const id of [...cola()]) { if (memoria().quien() !== quien || !linea.yo()) return; const r = memoria().repeticion(id); if (r) try { await red.pide('POST', '/partidas', { repeticion: r }, { plazo: ENVIO_MS }); } catch (e) { if (PASAJERO.has(e.codigo)) return; } if (memoria().quien() !== quien) return; pon('cola', cola().filter((x) => x !== id)); if (abierta()) dibujar(); } } finally { mandando = false; }
  }
  async function traer(pagina = 1) { const r = await red.dame(`/clasificaciones/general?pagina=${pagina}`); hoja = pagina; memoria().ajustar({ ranking: { dia: Date.now(), ...r } }); }
  // ---------------------------------------------------------------- pantalla
  const haz = (f) => async () => { if (ocupado) return; ocupado = true; aviso = ''; try { await f(); } catch (e) { aviso = e.message; } ocupado = false; dibujar(); }, boton = (texto, clase, f, id = '') => { const b = el('button', clase, texto); if (id) b.id = id; b.onclick = haz(f); return b; }, texto = (t) => el('p', 'sub', t), fila = (...q) => { const e = el('div', 'fila'); e.append(...q.filter(Boolean)); return e; }, bloque = (titulo, ...q) => { const e = el('section'); e.append(el('h3', '', titulo), ...q.filter(Boolean)); return e; }, campo = (id, hint, max) => { const t = el('input'); t.id = id; t.maxLength = max; t.placeholder = hint; t.autocomplete = 'off'; t.setAttribute('aria-label', hint); return t; };
  const nombreDe = () => { const a = memoria().perfil()?.alias || ''; return a === 'Chispa' ? '' : a; }, exigeRed = () => { if (!red.hay()) throw new Error('Para esto hace falta conexión con el ranking.'); };
  function sinUsuario() {
    if (quiere()) return bloque('Tu usuario', texto(`«${quiere()}» se creará solo en cuanto haya conexión.`), fila(boton('Elegir otro nombre', 'otro', async () => pon('quiere', null), 'r-otro')));
    const t = campo('r-alias', 'Tu nombre de usuario', 16), n = campo('r-nombre', 'Tu nombre de usuario', 16), c = campo('r-codigo', 'XXXX-XXXX-XXXX', 20); t.value = nombreDe();
    return el2(bloque('Crea tu usuario', texto('Solo un nombre: sin contraseña ni correo. En el ranking se verán tu nombre y tus victorias, las guardadas aquí y las que vengan. Tus estrellas y cristales se guardan también en tu usuario, para recuperarlos si cambias de aparato.'), fila(t, boton('Crear usuario', 'grande', async () => { const a = t.value.trim(); if (!/^[\p{L}\p{N} ._-]{1,16}$/u.test(a)) throw new Error('Usa letras, números, espacios, puntos o guiones: hasta 16.'); pon('quiere', a); conectar(); }, 'r-crea'))),
      bloque('¿Ya tienes usuario?', texto('Escribe tu nombre y el código privado que te dio el juego.'), fila(n, c, boton('Entrar', 'otro', async () => { exigeRed(); await linea.entrar(await red.manda('/sesiones/recuperacion', { alias: n.value.trim(), codigo: c.value })); pon('recupera', c.value.trim().toUpperCase()); conectar(); }, 'r-entra'))));
  }
  const el2 = (...q) => { const e = document.createDocumentFragment(); e.append(...q); return e; };
  function usuario() {
    const codigo = de('recupera', null), quien = linea.yo()?.alias || cuenta().alias || nombreDe(), b = [];
    if (codigo) { const m = el('b', 'codigo', ver ? codigo : '••••-••••-••••'); m.id = 'r-privado'; b.push(texto(ver ? 'Este es tu código privado. Apúntalo o hazle una foto: es la única forma de volver a entrar si cambias de aparato o borras el navegador. Quien lo tenga entra como tú.' : 'Tu código privado, para entrar desde otro aparato:'), m); }
    else b.push(texto('Todavía no tienes código privado: sin él no podrás volver a entrar si pierdes este aparato.'));
    b.push(fila(codigo ? boton(ver ? 'Ya lo he guardado' : 'Ver mi código', ver ? 'grande' : 'otro', async () => { ver = !ver; }, 'r-ver') : null, boton(codigo ? 'Cambiar código' : 'Crear código', 'otro', async () => { exigeRed(); pon('recupera', (await red.manda('/yo/recuperacion')).recuperacion); ver = true; }, 'r-nuevo'), boton('Cerrar en los demás aparatos', 'otro', async () => { exigeRed(); await red.pide('DELETE', '/sesiones/otras'); aviso = 'Hecho: solo queda abierta en este aparato.'; }, 'r-otras'), boton(saliendo ? '¿Seguro? Ten tu código a mano' : 'Salir', 'otro', async () => { if (!saliendo) { saliendo = true; return; } saliendo = false; await linea.salir(); pon('recupera', null); pon('cola', null); }, 'r-sale')));
    return bloque(`Hola, ${quien}`, ...b);
  }
  function tabla() {
    const R = memoria().ajustes.ranking, mio = totalPropio(memoria().resultados(), memoria().quien()), n = cola().length, L = [], dia = R && new Date(R.dia).toLocaleString('es', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    L.push(texto('La mejor victoria de cada nivel, sumadas. El servicio vuelve a jugar cada partida para comprobarla: nadie puede inventarse los puntos.')); if (!servicio && !red.hay()) L.push(texto('El ranking por internet está en la página pública: gdelgadodesarrollo.github.io/chispagamedinamic. Esta copia no se conecta a él.'));
    else if (!red.hay() || navigator.onLine === false) L.push(texto(conectando ? 'Conectando… si nadie lo ha usado en un rato, tarda cerca de un minuto en despertar.' : `Sin conexión${R ? `: esta es la tabla del ${dia}` : ''}. Se actualizará sola.`)); else if (R) L.push(texto(`Actualizado el ${dia}.`)); if (n && cuenta()) L.push(texto(`${n} ${n === 1 ? 'partida' : 'partidas'} por comprobar${mandando ? '…' : ': se mandarán solas'}.`));
    if (R?.filas.length) { const t = el('table'); t.id = 'r-tabla'; for (const q of R.filas) { const f = el('tr', q.mia ? 'mia' : ''), k = el('td'); k.append(cara(q.quien), document.createTextNode(' ' + q.quien.alias)); f.append(el('td', '', String(q.puesto)), k, el('td', '', `${q.puntos} puntos`), el('td', '', `${q.niveles} ${q.niveles === 1 ? 'nivel' : 'niveles'} · ★ ${q.estrellas}`)); t.append(f); } L.push(t); if (R.mia) L.push(texto(`Tu puesto: ${R.mia} de ${R.hay}`)); } else if (R) L.push(texto('Todavía no hay nadie. ¡Estrénalo!'));
    if (red.hay() && R && (hoja > 1 || R.hay > hoja * PAGINA)) L.push(fila(hoja > 1 ? boton('Anteriores', 'otro mini', () => traer(hoja - 1)) : null, R.hay > hoja * PAGINA ? boton('Siguientes', 'otro mini', () => traer(hoja + 1)) : null)); if (mio.niveles) L.push(texto(`En este aparato llevas ${mio.puntos} puntos en ${mio.niveles} ${mio.niveles === 1 ? 'nivel' : 'niveles'}.`)); return bloque('Ranking', ...L);
  }
  function dibujar() { const caja = $('p-ranking'), foco = document.activeElement; if (caja.contains(foco) && foco.tagName === 'INPUT' && !ocupado && foco.value && !aviso) return; const arriba = caja.scrollTop; caja.textContent = ''; if (aviso) { const p = el('p', 'aviso-red', aviso); p.setAttribute('role', 'status'); caja.append(p); } caja.append(...(cuenta() ? (ver ? [usuario(), tabla()] : [tabla(), usuario()]) : [sinUsuario(), tabla()])); caja.scrollTop = arriba; }
  addEventListener('online', () => { conectar(); });
  return { conectar, /** Al abrir el juego: quien no usa el ranking no despierta al servicio. */ arrancar() { if (red.hay() || cuenta() || quiere()) conectar(); }, dibujar, /** Al abrir la pestaña. */ abrir() { saliendo = false; dibujar(); conectar(); },
    /** Una partida acabada: las victorias esperan su turno para mandarse. */
    apunta(id, gana) { if (gana && (cuenta() || quiere())) pon('cola', encolar(cola(), id)); this.arrancar(); }, cola };
}
