import { rango,META } from './liga.js';
import { crearEncuentros } from './encuentros.js';
import { plazas, lado, personaje } from './parejas.js';
// La pestaña «Juntos»: reto de hoy, salas para dos, versus, amigos y rescates. Todo lo que se comparte se dice antes y lo decide quien juega.
import { DIFICULTAD } from './niveles.js';
import { PRIMERO, TODOS, rotulo } from './viaje.js';
import { AMENAZAS, OFERTAS } from './escenarios.js';
import { CATEGORIAS, enTiempo } from './salon.js';
import { cara } from './salon-vista.js';
const $ = (id) => document.getElementById(id), el = (tag, clase = '', texto = '') => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; }, marcaEn = (m) => `${m.puntos} puntos · ${enTiempo(m.pasos)}`, porciento = (v) => `${Math.round(v * 100)} %`;
/** Filas por página: las que manda el servicio. */ const PAGINA = 20;
/** `hacer`: { retar(reto, intento), jugar(sala), rescatar(codigo, abierto), ver(doc), cambio() }. */
export function crearEnLinea({ red, memoria, hacer }) {
  let yo = null, sala = null, aviso = '', dias = 0, ocupado = false, datos = {}, invitado = null, turno = 0; const puerta = () => memoria().ajustes.enLinea?.[memoria().quien()] || null, guardar = (v) => { const L = { ...(memoria().ajustes.enLinea || {}) }; if (v) L[memoria().quien()] = v; else delete L[memoria().quien()]; memoria().ajustar({ enLinea: L }); };
  /** Guarda la llave que da el servicio y, si viene, el código privado para volver a entrar. */
  function apuntar(r) { guardar({ token: r.token, alias: r.perfil.alias }); yo = r.perfil; if (r.recuperacion) memoria().ajustar({ recupera: { ...(memoria().ajustes.recupera || {}), [memoria().quien()]: r.recuperacion } }); }
  const haz = (f) => async () => { if (ocupado) return; ocupado = true; aviso = ''; try { await f(); } catch (e) { aviso = e.message; } ocupado = false; await dibujar(); }, boton = (texto, clase, f, id = '') => { const b = el('button', clase, texto); if (id) b.id = id; b.onclick = haz(f); return b; }, bloque = (titulo, ...que) => { const e = el('section'); e.append(el('h3', '', titulo), ...que.filter(Boolean)); return e; }, fila = (...que) => { const e = el('div', 'fila'); e.append(...que.filter(Boolean)); return e; }, texto = (t) => el('p', 'sub', t);
  async function actualizarAmigos() {
    const anterior = $('l-amistades');
    if (!yo || sala || !anterior || !hacer.menu()) return;
    const actuales = await red.dame('/vinculos');
    if (!anterior.isConnected || sala) return;
    datos.vinculos = actuales.vinculos;
    anterior.replaceWith(amigos());
    social.pintar();
  }
  const social = crearEncuentros({
    cambios: () => actualizarAmigos().catch(() => {}),
    red, el, fila, bloque,
    disponible: () => yo && red.salas() && !sala && hacer.menu() && puerta()?.token,
    comenzar(id) {
      if (!hacer.menu() || sala) return;
      unir({ id }, true);
      hacer.juntos();
    }
  });
  const copiar = async (t, b) => { try { await navigator.clipboard.writeText(t); b.textContent = '¡Copiado!'; } catch { b.textContent = t; } }, enlace = (k, v) => `${red.base() || location.origin}/?${k}=${v}`;
  /** Al abrir el juego: si viene del servicio, ya está; si no, se prueba la dirección guardada. */
  async function arrancar() { const u = new URLSearchParams(location.search); invitado = u.get('sala') ? ['sala', u.get('sala')] : u.get('rescate') ? ['rescate', u.get('rescate')] : null; /* dentro de otra página (un marco) no hay servicio al que preguntar, y preguntar está prohibido */ for (const d of [/^https?:$/.test(location.protocol) && window.top === window ? '' : null, memoria().ajustes.servicio]) if (d != null && await red.probar(d)) break; if (red.hay() && puerta()) await entrar(); return { invitado, hay: red.hay(), nuevos: datos.rescates?.nuevos || 0 }; }
  let restaurando = null;
  async function entrar() {
    const perfil = memoria().quien(), intento = {};
    restaurando = intento;
    const vigente = () => restaurando === intento && memoria().quien() === perfil;
    try {
      const cuenta = await red.dame('/yo');
      if (!vigente()) return;
      yo = cuenta;
      aviso = '';
      await sincronizar();
      if (!vigente()) return;
      const rescates = await red.dame('/yo/rescates');
      if (vigente()) datos.rescates = rescates;
    } catch (e) {
      if (!vigente()) return;
      if (e.codigo === 'SIN_SESION') guardar(null);
      else aviso = e.message;
      yo = null;
    } finally {
      if (restaurando === intento) restaurando = null;
    }
  }
  /** ¿Este perfil ya se unió con su cuenta? Hasta que lo decida, solo se trae lo ganado en partidas a dos. */
  const unido = () => memoria().ajustes.unido?.[memoria().quien()] === yo?.id, copiaVacia = (c) => !c.estrellas.length && !c.objetos.length && !c.movimientos.length && !c.herencia;
  async function sincronizar() { if (unido()) { const r = await red.manda('/yo/progreso/uniones', { copia: memoria().copiaCuenta(), confirmar: true }); if (memoria().unir(r.progreso)) hacer.cambio(); } else if (memoria().unir(await red.dame('/yo/progreso'), false)) hacer.cambio(); }
  const versusDe = () => `/clasificaciones/versus?periodo=${quePeriodo}&pagina=${queHoja}`; let quePeriodo = 'SEMANA', queHoja = 1, vista = null, codigoCuenta = null, compara = null;
  async function traer() { const [reto, vinculos, rescates, salas, versus] = await Promise.all(['/retos/diario', '/vinculos', '/yo/rescates', ...(red.salas() ? ['/salas', versusDe()] : [])].map((c) => red.dame(c))); const mundo=await red.dame('/mundo').catch(()=>null); datos = { mundo,reto, vinculos: vinculos.vinculos, rescates, salas: salas?.salas || [], versus }; datos.tabla = await red.dame(`/clasificaciones?categoria=ESTRATEGA&reto=${reto.dia}`); datos.finales = compara ? await red.dame(`/clasificaciones?categoria=RESCATE&origen=${compara}`) : null; }
  // ---------------------------------------------------------------- piezas
  function sinServicio() { const t = el('input'); t.id = 'l-donde'; t.placeholder = 'http://192.168.1.20:8760'; t.value = memoria().ajustes.servicio || ''; t.setAttribute('aria-label', 'Dirección del servicio'); return [bloque('Jugar con otra persona', texto('Para jugar juntos hace falta que un PC de casa tenga abierto «Jugar juntos.cmd». Ese PC enseña una dirección: ábrela en los dos aparatos.'), texto('Si este juego se abrió como archivo en el PC, también puedes escribirla aquí:'), fila(t, boton('Conectar', 'otro', async () => { const d = t.value.trim(); if (!/^https?:\/\//.test(d)) throw new Error('Escribe la dirección entera, con http://'); if (!await red.probar(d)) throw new Error('Ahí no hay ningún servicio encendido.'); memoria().ajustar({ servicio: d }); if (puerta()) await entrar(); }, 'l-conecta'))), texto('Todo lo demás funciona sin conexión: el viaje, el Salón de este aparato y rescatar tus derrotas.')]; }
  function alta() { const t = el('input'); t.id = 'l-alias'; t.maxLength = 16; t.value = memoria().perfil()?.alias || ''; t.setAttribute('aria-label', 'Tu nombre en línea'); return [bloque('Entrar en línea', texto('Se compartirá tu nombre, tu color y las partidas que termines a partir de ahora. Tu progreso, tus cristales y tu historial se quedan en este aparato.'), fila(t, boton('Entrar', 'grande', async () => { const r = await red.manda('/sesiones', { alias: t.value.trim(), avatar: memoria().perfil()?.avatar || 'ESTRELLA' }); apuntar(r); }, 'l-entra'))), otroAparato()]; }
  function otroAparato() { const t = el('input'); t.id = 'l-cuenta'; t.maxLength = 12; t.placeholder = 'Código de mi cuenta'; t.setAttribute('aria-label', 'Código de mi cuenta'); return bloque('¿Ya entraste desde otro aparato?', texto('Allí, en «Juntos», pulsa «Usar en otro aparato» y escribe aquí el código que salga.'), fila(t, boton('Entrar con mi cuenta', 'otro', async () => { const r = await red.manda(`/sesiones/enlaces/${t.value.trim().toUpperCase()}/usos`); apuntar(r); }, 'l-usa'))); }
  function reto() {
    const r = datos.reto, d = TODOS[r.indice], quedan = Math.max(0, new Date(r.fin) - Date.now()), O = r.oficial, B = []; if (!O || O.estado === 'JUGANDO') for (const k of O ? [O.oferta] : r.escenario.oferta) { const b = boton('', 'rama', async () => { const i = await red.manda('/retos/diario/intentos', { oferta: k, clase: 'OFICIAL' }); hacer.retar(r, i); }); b.innerHTML = `<b>${OFERTAS[k].nombre}</b>${OFERTAS[k].da}<br><small>${OFERTAS[k].pide}</small>`; b.dataset.reto = k; B.push(b); }
    if (O?.estado === 'JUGANDO') { const b = boton(dejaria ? '¿Seguro? Quedará sin marca' : 'Dejarlo sin marca', 'otro', async () => { if (!dejaria) { dejaria = true; return; } dejaria = false; await red.manda(`/partidas/${O.partida}/renuncia`); }, 'l-renuncia'); B.push(b); }
    else if (O) B.push(...r.escenario.oferta.map((k) => boton(`Practicar: ${OFERTAS[k].nombre}`, 'otro', async () => { hacer.retar(r, await red.manda('/retos/diario/intentos', { oferta: k, clase: 'PRACTICA' })); })));
    const tabla = datos.tabla.filas.length ? tablaDe(datos.tabla.filas) : texto('Nadie lo ha terminado todavía.'); return bloque('Reto de hoy', texto(`${rotulo(d)}, ${d.nombre} · ${DIFICULTAD[r.dificultad].nombre} · ${AMENAZAS[r.escenario.amenaza]?.nombre || ''} · acaba en ${Math.floor(quedan / 36e5)} h ${Math.floor(quedan / 6e4) % 60} min`), texto(!O ? 'Todos juegan lo mismo y sin mejoras del Taller. Solo cuenta el primer intento, y hace falta conexión mientras lo juegas.' : O.estado === 'JUGANDO' ? 'Tu intento está empezado: sigue donde lo dejaste, aunque recargues o cambies de aparato. Practicar se abre al acabarlo.' : O.estado === 'ANULADA' ? 'Dejaste tu intento sin marca. Puedes practicar.' : `Tu marca: ${O.marca ? marcaEn(O.marca) : 'sin terminar'}`), fila(...B), tabla);
  }
  let dejaria = false;
  const tablaDe = (L, comparar = null) => { const t = el('table'); for (const q of L) { const f = el('tr', q.mia ? 'mia' : ''), quien = el('td'); for (const x of q.quienes) quien.append(cara(x), document.createTextNode(` ${x.alias} `)); const ver = el('td'); if (comparar) { const b = el('button', 'otro mini', 'Comparar'); b.title = 'Ver solo las marcas con estas condiciones'; b.onclick = () => comparar(q.origen ? { clave: `origen=${q.origen}`, nombre: 'las intervenciones sobre esa derrota' } : { clave: `variante=${q.variante}`, nombre: 'las marcas con esas mismas condiciones' }); ver.append(b); } ver.append(boton('Ver', 'otro mini', async () => hacer.ver((await red.dame(`/partidas/${q.partida}/repeticion`)).repeticiones[0]))); f.append(el('td', '', String(q.puesto)), quien, el('td', '', `${marcaEn(q.marca)}${q.ayudas ? ' · con Taller' : ''}`), ver); t.append(f); } return t; };
  function desplegable(nombre, contenido, abierto = false) {
    const d = el('details');
    d.open = abierto;
    d.append(el('summary', '', nombre), contenido);
    return d;
  }
  function privada() {
    return desplegable('Sala privada · crear o entrar con código', salas(), invitado?.[0] === 'sala' || datos.salas.length > 0);
  }
  function salas() { const t = el('input'); t.id = 'l-codigo'; t.maxLength = 12; t.placeholder = 'Código'; t.setAttribute('aria-label', 'Código de la sala'); if (invitado?.[0] === 'sala') t.value = invitado[1]; const crear = (modo, clasificatoria = false, parejas = false) => async () => unir(await red.manda('/salas', { modo, nivel: PRIMERO + (modo === 'VERSUS' ? 2 : 1), parejas, clasificatoria })); return bloque('Crear sala', fila(boton('Campaña a dos', 'grande', crear('DUO'), 'l-duo'), boton('Versus amistoso', 'otro', crear('VERSUS'), 'l-versus'), boton('2 contra 2', 'grande', crear('VERSUS', false, true), 'l-parejas'), boton('Versus que cuenta', 'otro', crear('VERSUS', true))), fila(t, boton('Unirme', 'otro', async () => { unir(await red.manda(`/salas/${t.value.trim().toUpperCase()}/ingresos`)); invitado = null; }, 'l-une')), ...datos.salas.map((s) => fila(texto(`${s.parejas ? '2 contra 2' : s.modo === 'DUO' ? 'Campaña' : 'Versus'} con ${s.miembros.filter((m) => m.alias !== yo.alias).map((m) => m.alias).join() || 'nadie aún'} · ${s.codigo}${s.estado === 'JUGANDO' ? ' · a medias' : ''}`), boton(s.estado === 'JUGANDO' ? 'Retomar' : 'Volver', 'otro mini', async () => unir(s)), boton('Dejar', 'otro mini', () => red.pide('DELETE', '/salas/' + s.id))))); }
  function unir(s, automatica = false) { sala = { id: s.id, estado: null, automatica }; social.conectar(); hacer.jugar(s.id); }
  function lobby() {
    const S = sala.estado; if (!S) return [bloque('Sala', texto('Conectando…'), boton('Cancelar', 'otro', dejar))]; const suyo = S.miembros.find((m) => m.alias === yo.alias), duo = S.modo === 'DUO', C = red.canal(), nivel = el('select'), dif = el('select'); nivel.id = 'l-nivel'; for (let i = PRIMERO + 1; i <= S.tope; i++) { const o = el('option', '', `${rotulo(TODOS[i - 1])}: ${TODOS[i - 1].nombre}`); o.value = i; nivel.append(o); } nivel.value = S.nivel; for (const [k, d] of Object.entries(DIFICULTAD)) { const o = el('option', '', d.nombre); o.value = k; dif.append(o); } dif.value = S.dificultad; const cambia = (oferta = S.oferta) => C.manda({ t: 'NIVEL', nivel: +nivel.value, dificultad: dif.value, oferta }); nivel.onchange = dif.onchange = () => cambia(0);
    const codigo = el('b', 'codigo', S.codigo), copia = el('button', 'otro', 'Copiar enlace'); copia.onclick = () => copiar(enlace('sala', S.codigo), copia); const gente = fila(...S.miembros.map((m) => { const e = el('span', 'chapa'); e.classList.add(duo || !lado(S,m.puesto) ? 'equipo-sol' : 'equipo-luna'); e.append(cara(m), document.createTextNode(` ${m.alias} · ${S.parejas ? `Equipo ${lado(S,m.puesto) ? 'B' : 'A'} · ${personaje(S,m.puesto) ? 'Iria' : 'Chispa'}` : duo ? (m.puesto ? 'Iria' : 'Chispa') : m.puesto ? 'isla B' : 'isla A'}${!m.aqui ? ' · fuera' : m.listo ? ' · ¡a punto!' : ''}`)); return e; }), S.miembros.length < plazas(S) ? texto(`Faltan ${plazas(S) - S.miembros.length}. Comparte el código o el enlace.`) : null), listo = el('button', 'grande', suyo?.listo ? 'Esperando…' : '¡Listo!'); listo.id = 'l-listo'; listo.disabled = S.miembros.length < plazas(S); listo.onclick = () => C.manda({ t: 'LISTO', si: !suyo?.listo });
    const seleccion = S.parejas && suyo?.puesto === 0 ? fila(texto('Mi pareja'), ...S.miembros.filter(m => m.puesto).map(m => {
      const b = el('button', 'otro mini', (m.puesto === S.aliado ? '✓ ' : '') + m.alias);
      b.disabled = m.puesto === S.aliado;
      b.onclick = () => C.manda({ t: 'ALIADO', puesto: m.puesto });
      return b;
    })) : null;
    return [bloque(S.parejas ? '2 contra 2 · Amistoso' : duo ? 'Campaña a dos' : S.clasificatoria ? 'Versus que cuenta' : 'Versus amistoso', fila(codigo, copia), gente, seleccion, fila(nivel, dif), duo ? fila(...S.ofertas.map((k, i) => { const b = el('button', `rama${i === S.oferta ? ' si' : ''}`); b.innerHTML = `<b>${OFERTAS[k].nombre}</b>${OFERTAS[k].da}<br><small>${OFERTAS[k].pide}</small>`; b.onclick = () => cambia(i); return b; })) : null, texto(S.parejas ? 'Cada pareja defiende una isla. Iria repara más rápido. Comparten el fondo de oro y la recarga de sabotajes. Vence quien consiga tres puntos o derribe el otro refugio.' : duo ? 'Compartís refugio. Cada uno tiene su oro y hay un fondo común. Iria repara el triple de rápido. Llegan muchos más enemigos que jugando solo.' : 'Dos islas iguales. Quien derrota antes a su guardián se lleva la estrella, y tenerla al acabar la ronda da un punto. Gana quien llegue a tres o tumbe el otro refugio.'), fila(listo, boton('Salir de la sala', 'otro', async () => { const id = sala.id; dejar(); await red.pide('DELETE', '/salas/' + id); })))];
  }
  function dejar() { red.canal()?.dejar(); sala = null; }
  function amigos() { const t = el('input'); t.id = 'l-amigo'; t.maxLength = 12; t.placeholder = 'Código de tu amigo'; t.setAttribute('aria-label', 'Código de tu amigo'); const mio = el('button', 'otro', `Tu código: ${yo.codigo}`); mio.onclick = () => copiar(yo.codigo, mio); const lista = bloque('Amigos', ...datos.vinculos.map((v) => { const e = el('span', 'chapa'); e.append(cara(v.quien), document.createTextNode(` ${v.quien.alias}${v.estado === 'PENDIENTE' ? (v.mio ? ' · sin contestar' : ' quiere ser tu amigo') : ''}`)); return fila(e, v.estado === 'ACEPTADO' && red.salas() ? social.amigo(v) : null, v.estado === 'PENDIENTE' && !v.mio ? boton('Aceptar', 'otro mini', async () => { await red.pide('PATCH', '/vinculos/' + v.id, { estado: 'ACEPTADO' }); social.actualizar(v.id); }) : null, boton('Quitar', 'otro mini', async () => { await red.pide('DELETE', '/vinculos/' + v.id); social.actualizar(v.id); })); }), desplegable('Agregar amigo con código', fila(mio, t, boton('Añadir', 'otro', async () => {
      const v = await red.manda('/vinculos', { codigo: t.value.trim().toUpperCase() });
      social.actualizar(v.id);
    }, 'l-anade')))); lista.id = 'l-amistades'; return lista; }
  function rescates() {
    const R = datos.rescates, t = el('input'); t.id = 'l-rescate'; t.maxLength = 12; t.placeholder = 'Código de rescate'; t.setAttribute('aria-label', 'Código de rescate'); if (invitado?.[0] === 'rescate') t.value = invitado[1]; const abrir = (c) => async () => { const q = await red.dame('/rescates/' + c.trim().toUpperCase()); invitado = null; hacer.rescatar(q); }, L = [fila(t, boton('Jugarlo', 'otro', () => abrir(t.value)(), 'l-rescata'))];
    const m=datos.mundo;
    if(m){
      L.push(el('h3','','Señales de auxilio'));
      if(!m.senales.length)L.push(texto('No hay señales activas. Al perder puedes compartir tu partida con el mundo.'));
      for(const a of m.senales)L.push(fila(texto(a.alias+' · '+TODOS[a.nivel-1].nombre+' · '+DIFICULTAD[a.dificultad].nombre+' · '+a.segundos+' s · '+a.intentos+' rescatistas'),boton('Acudir al rescate','grande mini',abrir(a.codigo))));
      if(m.gracias.length)L.push(texto('Te agradecen tu ayuda · '+m.gracias.join(', ')));
      const tabla=el('details'), propio=m.perfiles.find(p=>p.mio);
      window.dispatchEvent(new CustomEvent('insignias',{detail:propio}));
      tabla.append(el('summary','','Rescatistas del mundo · '+m.temporada+' · '+rango(propio.elo)+' '+propio.elo));
      let puesto=0;
      for(const p of m.perfiles.sort((a,b)=>b.rescates-a.rescates||b.elo-a.elo)){
        const perfil=el('details');
        perfil.append(el('summary','',(p.publico?++puesto+'. ':'Privado · ')+p.avatar+' · '+p.alias+' · '+p.rescates+' rescates'),
          texto(p.jefes+' jefes vencidos · '+rango(p.elo)+' '+p.elo+' · '+p.victorias+' victorias · '+p.derrotas+' derrotas · Mejor compañero · '+(p.pareja||'—')),
          texto((p.rescates>=5?'🏅 Guardián · Aurora':p.rescates?'🏅 Socorrista':'Explorador')+(p.veterano?' · ✦ Veterano de temporada':'')));
        tabla.append(perfil);
      }
      L.push(tabla,texto('La gran invasión · '+m.invasion+' / '+META+' victorias válidas esta semana'+(m.invasion>=META?' ★ Amenaza vencida':'')));
    }
    for (const a of R.amigos) L.push(fila(texto(`${a.autor.alias} pide ayuda en ${TODOS[a.nivel - 1].nombre} (${DIFICULTAD[a.dificultad].nombre})`), boton('Rescatar', 'grande mini', abrir(a.codigo)))); for (const s of R.mios) { const b = el('button', 'otro mini', s.codigo); b.onclick = () => copiar(enlace('rescate', s.codigo), b); L.push(fila(texto(`Tu derrota en ${TODOS[s.nivel - 1].nombre}${s.vivo ? `, hasta el ${new Date(s.vence).toLocaleDateString('es')}` : ' · cerrada'}`), s.vivo ? b : null, s.vivo ? boton('Retirar', 'otro mini', () => red.pide('DELETE', '/rescates/' + s.id)) : null)); if (s.ramas.length) L.push(fila(boton(compara === s.origen ? 'Ocultar la tabla' : 'Comparar los finales', 'otro mini', async () => { compara = compara === s.origen ? null : s.origen; }))); if (compara === s.origen && datos.finales) L.push(datos.finales.filas.length ? tablaDe(datos.finales.filas) : texto('Nadie la ha salvado todavía.')); for (const r of s.ramas) L.push(fila(texto(`${r.nuevo ? '★ ' : ''}${r.quien.alias} ${r.gana ? `lo salvó con el refugio al ${porciento(r.integridad)}` : 'tampoco pudo'}`), boton('Dar las gracias','otro mini',()=>red.manda('/ramas/'+r.id+'/gracias',{})),boton('Pedir amistad','otro mini',()=>red.manda('/ramas/'+r.id+'/amistad',{})),boton('Ver ese final', 'otro mini', async () => hacer.ver((await red.dame(`/partidas/${r.partida}/repeticion`)).repeticiones[0])))); }
    if (R.nuevos) red.manda('/yo/rescates/vistos').catch(() => {}); return bloque('Rescates', ...L);
  }
  function conquista() {
    const V = datos.versus, s = el('select'), t = el('table'), mas = V.hay > queHoja * PAGINA, ir = (n) => async () => { queHoja = n; }; s.setAttribute('aria-label', 'De cuándo'); for (const [k, n] of [['SEMANA', 'Esta semana'], ['HOY', 'Hoy'], ['SIEMPRE', 'Desde siempre']]) { const o = el('option', '', n); o.value = k; s.append(o); } s.value = quePeriodo; s.onchange = haz(async () => { quePeriodo = s.value; queHoja = 1; }); t.id = 'l-conquista';
    for (const q of V.filas) { const f = el('tr', q.mia ? 'mia' : ''), n = el('td'); n.append(cara(q.quien), document.createTextNode(' ' + q.quien.alias)); f.append(el('td', '', String(q.puesto)), n, el('td', '', `${q.ganadas} de ${q.jugadas}`), el('td', '', `${q.diferencia > 0 ? '+' : ''}${q.diferencia} rondas`)); t.append(f); }
    return bloque('Conquistadores', fila(s), texto('Victorias en los versus que cuentan. A igualdad, la diferencia de rondas.'), V.filas.length ? t : texto('Nadie todavía.'), V.mia ? texto(`Tu puesto: ${V.mia} de ${V.hay}`) : null, queHoja > 1 || mas ? fila(queHoja > 1 ? boton('Anteriores', 'otro mini', ir(queHoja - 1)) : null, mas ? boton('Siguientes', 'otro mini', ir(queHoja + 1)) : null) : null);
  }
  function cuenta() { const s = el('select'); s.setAttribute('aria-label', 'Quién ve mis marcas'); for (const [k, n] of [['TODOS', 'Mis marcas las ve todo el mundo'], ['AMIGOS', 'Solo mis amigos'], ['NADIE', 'Nadie']]) { const o = el('option', '', n); o.value = k; s.append(o); } s.value = yo.visible; s.onchange = haz(async () => { yo = await red.pide('PATCH', '/yo', { visible: s.value }); }); return bloque('Tu sesión', fila(s, boton('Salir de línea', 'otro', async () => { await red.pide('DELETE', '/sesiones/actual'); guardar(null); yo = null; dejar(); }))); }
  /** Llevar el progreso de un aparato a otro. Siempre se enseña antes lo que va a pasar. */
  function llevar() {
    const linea = (q) => `${q.estrellas} estrellas, ${q.objetos.length} compras y ${q.cristales} cristales`, enlazar = boton('Usar en otro aparato', 'otro', async () => { codigoCuenta = await red.manda('/sesiones/enlaces'); }, 'l-enlaza'), L = [];
    if (unido()) L.push(texto('Tu progreso va contigo: se une solo al entrar y al acabar cada partida.')); else if (vista) L.push(texto(`En tu cuenta hay ${linea(vista.antes)}. Al unir quedarán ${linea(vista.despues)}, aquí y en tus otros aparatos. No se borra nada y no crea marcas oficiales.`), fila(boton('Unir', 'grande', async () => { const m = memoria(); m.ajustar({ unido: { ...(m.ajustes.unido || {}), [m.quien()]: yo.id } }); vista = null; await sincronizar(); hacer.cambio(); }, 'l-une-si'), boton('Ahora no', 'otro', async () => { vista = null; }, 'l-une-no'))); else L.push(texto('Tu progreso sigue solo en este aparato. Puedes unirlo a tu cuenta para llevarlo a otros.'), fila(boton('Ver qué pasaría', 'otro', async () => { vista = await red.manda('/yo/progreso/uniones', { copia: memoria().copiaCuenta(), confirmar: false }); }, 'l-une-ver')));
    L.push(fila(enlazar)); if (codigoCuenta && new Date(codigoCuenta.vence) > Date.now()) L.push(texto('Escribe este código en el otro aparato antes de diez minutos. Sirve una vez, y quien lo tenga entra como tú:'), el('b', 'codigo', codigoCuenta.codigo)); return bloque('Mi progreso en otros aparatos', ...L);
  }
  async function dibujar() {
    social.conectar(); const caja = $('p-juntos'), mio = ++turno; let que;
    if (!red.hay()) que = sinServicio();
    else if (restaurando) que = [texto('Recuperando tu partida en línea…')];
    else if (!yo && puerta()) que = [boton('Recuperar mi sesión', 'grande', entrar, 'l-recuperar')];
    else if (!yo) que = alta(); else if (sala) que = lobby(); else { try {
      if (red.salas() && !invitado && !caja.querySelector('[data-buscar]')) caja.replaceChildren(social.panel());
      await traer(); if (mio !== turno) return; que = [invitado?.[0] === 'sala' && red.salas() && privada(), red.salas() && social.panel(), amigos(), invitado?.[0] !== 'sala' && red.salas() && privada(), reto(), rescates(), red.salas() && conquista(), llevar(), cuenta()].filter(Boolean); } catch (e) { if (mio !== turno) return; aviso = e.message; que = yo ? [red.salas() && social.panel(), boton('Volver a intentarlo', 'otro', async () => {})].filter(Boolean) : alta(); } }
    const arriba = caja.scrollTop; caja.textContent = ''; if (aviso) { const p = el('p', 'aviso-red', aviso); p.setAttribute('role', 'status'); caja.append(p); } caja.append(...que); social.pintar(); caja.scrollTop = arriba;
  }
  return {
    presencia: social.conectar,
    final(caja, volver) {
      const s = sala?.estado;
      if (!s) return;
      function accion(nombre, f) {
        const b = el('button', 'otro', nombre);
        b.onclick = async () => {
          b.disabled = true;
          try { await f(b); } catch (e) { b.disabled = false; $('f-texto').textContent = e.message; }
        };
        caja.append(b);
      }
      accion('Revancha', async () => {
        await volver('juntos');
        const actual = sala?.estado;
        if (!actual || actual.id !== s.id) return;
        red.canal().manda({ t: 'REVANCHA' });
      });
      for (const m of s.miembros) if (m.alias !== yo.alias && !datos.vinculos?.some(v => v.quien.alias === m.alias && (v.mio || v.estado === 'ACEPTADO'))) {
        accion('Agregar a ' + m.alias, async b => {
          const r = await red.manda('/salas/amistades', { sala: s.id, alias: m.alias });
          b.textContent = r.estado === 'ACEPTADO' ? '¡Ya son amigos!' : 'Solicitud enviada';
        });
      }
      for (const [nombre, destino] of [['Otra modalidad', 'juntos'], ['Salir', 'viaje']]) accion(nombre, async () => {
        dejar();
        await volver(destino);
        await red.pide('DELETE', '/salas/' + s.id);
        if (destino === 'juntos') await dibujar();
      });
    },
    arrancar, dibujar, dejar, yo: () => yo, enSala: () => !!sala, cambiar() { restaurando = null; aviso = ''; yo = null; datos = {}; dejar(); social.conectar(); if (red.hay() && puerta()) return entrar(); }, token: () => puerta()?.token || null, caduca() { guardar(null); yo = null; social.conectar(); }, avisar(t) { aviso = t; }, invitado: () => invitado,
    /** Lo que llega por el canal mientras se está en la sala. */
    oir(d) { if (d.t === 'SALA' && sala) {
      sala.estado = d;
      if (sala.automatica && !d.jugando) {
        sala.automatica = false;
        red.canal().manda({ t: 'LISTO', si: true });
      }
    } else if (d.t === 'ERROR' || d.t === 'ANULADA') aviso = d.mensaje; else if (d.t === 'FUERA') { if (d.codigo === 4001) aviso = 'Has abierto esta sala en otra ventana.'; sala = null; } else return false; return true; },
    /** Manda una partida acabada si se está en línea. Nunca estorba: si falla, la marca sigue en este aparato. */
    async publicar(r) { if (!yo) return null; try { return await red.manda('/partidas', { repeticion: r }); } catch { return null; } },
    async reentrar() {
      await entrar();
      if (hacer.menu() && $('p-juntos').offsetWidth) await dibujar();
    }, /** Entra con lo que contestó el servicio y une el progreso de este aparato con el del usuario: no se borra nada. */ async entrar(r) { apuntar(r); const m = memoria(); m.ajustar({ unido: { ...(m.ajustes.unido || {}), [m.quien()]: yo.id } }); await sincronizar(); hacer.cambio(); },
    async salir() { if (red.hay() && yo) await red.pide('DELETE', '/sesiones/actual').catch(() => {}); guardar(null); yo = null; dejar(); },
    /** Sube y trae lo que falte, si este perfil se unió con su cuenta. Si no hay red, ya se hará. */ async poner() { if (yo && unido()) try { await sincronizar(); } catch { /* al volver a entrar */ } },
    async pedirRescate(r, { dias, visibilidad }) { const q = await red.manda('/rescates', { repeticion: r, dias, visibilidad }); return { ...q, enlace: enlace('rescate', q.codigo) }; },
    async tabla(caja, f) { const { cat, nivel, dificultad, donde, modo, sin, solo, comparar, rotular, pagina = 1 } = f; caja.textContent = ''; const nadie = (t) => caja.append(texto(t)); if (!yo) return nadie(red.hay() ? 'Entra en línea desde la pestaña «Juntos» para ver estas tablas.' : 'No hay servicio en línea ahora. La tabla de este aparato sigue aquí.'); const [ambito, periodo] = donde.split('-'), mio = ++turno; try { const r = await red.dame(`/clasificaciones?categoria=${cat}&ambito=${ambito}&periodo=${periodo}&dificultad=${dificultad}${nivel ? `&nivel=${nivel}` : ''}${modo ? `&modo=${modo}` : ''}${sin ? '&sinAyudas=1' : ''}${solo ? `&${solo.clave}` : ''}&pagina=${pagina}`); if (mio !== turno) return; if (r.filas.length || solo) rotular?.(caja); if (!r.filas.length) return nadie('Todavía no hay marcas aquí.'); caja.append(tablaDe(r.filas, solo ? null : comparar)); if (r.mia) nadie(`Tu puesto: ${r.mia} de ${r.hay}`); const ir = (t, n) => { const b = el('button', 'otro mini', t); b.onclick = () => this.tabla(caja, { ...f, pagina: n }); return b; }, mas = r.hay > pagina * PAGINA; if (pagina > 1 || mas) caja.append(fila(pagina > 1 ? ir('Anteriores', pagina - 1) : null, mas ? ir('Siguientes', pagina + 1) : null)); } catch (e) { nadie(e.message); } },
  };
}
export { CATEGORIAS };
