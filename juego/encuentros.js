const MODOS = { DUO: ['Cooperativo', 'Buscar partida'], VERSUS: ['Versus 1 vs 1', 'Buscar rival'], PAREJAS: ['Versus 2 vs 2', 'Buscar equipo'] };
const RECONEXION = 4000;
export function crearEncuentros({ red, cambios, disponible, comenzar, el, fila, bloque }) {
  let ws, llave, reintento, conectados = [], listo = false;
  const dialogo = el('dialog', 'encuentro'), estado = el('p', 'sub');
  dialogo.setAttribute('aria-label', 'Partida en línea');
  estado.setAttribute('role', 'status');
  document.body.append(dialogo);
  const boton = (nombre, accion, clase = 'otro') => {
    const b = el('button', clase, nombre);
    b.onclick = accion;
    return b;
  };
  function enviar(t, datos = {}) {
    if (ws?.readyState === 1) ws.send(JSON.stringify({ t, ...datos }));
    else estado.textContent = 'Reconectando…';
  }
  function pintar() {
    for (const b of document.querySelectorAll('[data-buscar]')) b.disabled = !listo;
    for (const e of document.querySelectorAll('[data-amistad]')) {
      const hay = conectados.includes(e.dataset.amistad);
      e.querySelector('small').textContent = hay ? '🟢 En línea' : '⚪ Sin conexión';
      for (const b of e.querySelectorAll('button')) b.hidden = !hay;
      e.parentElement.style.order = hay ? '-1' : '0';
    }
  }
  function cerrar() {
    dialogo.close();
    dialogo.replaceChildren();
  }
  function cancelar() { enviar('CANCELAR'); cerrar(); }
  dialogo.oncancel = e => { e.preventDefault(); cancelar(); };
  function recibir(d) {
    if (d.t === 'AMISTADES') return cambios();
    if (d.t === 'PRESENCIA') {
      if (!listo) estado.textContent = '';
      listo = true;
      conectados = d.amigos;
      pintar();
      return;
    }
    cerrar();
    if (d.t === 'UNIR') return comenzar(d.sala);
    if (d.t === 'LIBRE' || d.t === 'ERROR') { estado.textContent = d.mensaje; return; }
    estado.textContent = '';
    const espera = d.t === 'COLA';
    const titulo = espera ? 'Buscando jugadores…' : d.aceptada ? 'Esperando respuesta…' :
      d.directa ? '¡Te invitan a jugar!' : d.jugadores.length === 1 ? '¡Jugador encontrado!' : '¡Equipo encontrado!';
    dialogo.append(el('h3', '', titulo), el('b', '', MODOS[d.tipo][0]));
    for (const j of d.jugadores || []) dialogo.append(el('p', '', '🟢 ' + j.alias + ' · ⭐ Nivel ' + j.nivel));
    const acciones = fila();
    if (!espera && !d.aceptada) {
      const aceptar = boton('Aceptar', () => {
        aceptar.disabled = true;
        enviar('RESPONDER', { id: d.id, si: true });
      }, 'grande');
      aceptar.id = 'l-aceptar';
      acciones.append(aceptar);
      if (!d.directa) acciones.append(boton('Buscar otro', () => enviar('RESPONDER', { id: d.id, si: false })));
    }
    acciones.append(boton(d.directa && !d.aceptada ? 'Rechazar' : 'Cancelar', cancelar));
    if(espera) {
      const campo=el('div'), blanco=boton('✦',()=>{
        blanco.style.left=Math.random()*80+'%'; blanco.style.top=Math.random()*66+'%';
        nota.textContent='Pulsos acertados · '+ ++aciertos;
      }), nota=el('small','','Entrena tu puntería · pulsa la estrella');
      let aciertos=0;
      campo.style.cssText='position:relative;height:120px;background:#091d36;border-radius:14px';
      blanco.style.cssText='position:absolute;color:#ffdf78;font-size:22px;left:40%;top:30%';
      campo.append(blanco);dialogo.append(nota,campo);
    }
    dialogo.append(acciones);
    dialogo.showModal();
  }
  function conectar() {
    const token = disponible();
    if (token && llave === token && ws) return;
    clearTimeout(reintento);
    llave = token;
    if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; ws.close(); ws = null; }
    listo = false;
    conectados = [];
    cerrar();
    pintar();
    if (!token) return;
    estado.textContent = 'Conectando…';
    ws = new WebSocket((red.base() || location.origin).replace(/^http/, 'ws') + '/api/v1/juego');
    ws.onopen = () => enviar('SOCIAL', { token });
    ws.onmessage = e => recibir(JSON.parse(e.data));
    ws.onclose = e => {
      ws = null;
      listo = false;
      conectados = [];
      cerrar();
      pintar();
      if (e.code === 4001) { estado.textContent = 'Juntos está abierto en otra ventana.'; return; }
      estado.textContent = 'Conexión interrumpida. Reconectando…';
      reintento = setTimeout(conectar, RECONEXION);
    };
  }
  return {
    conectar, pintar,
    actualizar(vinculo) { if (listo) enviar('ACTUALIZAR', { vinculo }); },
    panel() {
      const opciones = fila();
      opciones.classList.add('rapidas');
      for (const [tipo, [nombre, accion]] of Object.entries(MODOS)) {
        const b = boton(nombre, () => enviar('BUSCAR', { tipo }), tipo === 'DUO' ? 'grande' : 'otro');
        b.dataset.buscar = tipo;
        b.append(el('small', '', accion));
        b.disabled = !listo;
        opciones.append(b);
      }
      return bloque('Jugar en línea', opciones, estado);
    },
    amigo(v) {
      const e = fila(el('small'));
      e.dataset.amistad = v.id;
      for (const tipo of ['DUO', 'VERSUS','PAREJAS']) e.append(boton(tipo === 'DUO' ? 'Invitar a cooperativo' : tipo==='PAREJAS'?'Buscar 2 vs 2 juntos':'Invitar a versus',
        () => enviar('INVITAR', { vinculo: v.id, tipo }), 'otro mini'));
      return e;
    }
  };
}