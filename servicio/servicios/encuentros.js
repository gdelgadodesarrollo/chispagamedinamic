import { puntos } from '../repositorios/liga.js';
import { randomUUID } from 'node:crypto';
import { SOCIAL } from '../contratos.js';
import { identidad } from '../repositorios/identidad.js';
import { juego } from '../repositorios/juego.js';
import { conflicto, prohibido } from '../errores.js';

const PLAZAS = { DUO: 2, VERSUS: 2, PAREJAS: 4 }, RESPUESTA_MS = 45000;
const enviar = (u, d) => { if (u.ws.readyState === 1) u.ws.send(JSON.stringify(SOCIAL.parse(d))); };

// Una instancia por proyecto. El único estado duradero es la sala ya aceptada.
export function crearEncuentros({ bd, P, vivas }) {
  const activos = new Map(), cola = new Set();
  const vigente = u => activos.get(u.yo.id) === u && u.ws.readyState === 1;
  const libre = u => vigente(u) && !u.grupo && !cola.has(u);
  const amigos = async u => (await identidad.vinculos(bd, P, u.yo.id)).filter(v => v.estado === 'ACEPTADO');
  function presencia(u) {
    enviar(u, { t: 'PRESENCIA', amigos: u.amigos.filter(v => activos.has(v.otro)).map(v => v.id) });
  }
  function avisar(u) {
    for (const v of u.amigos) {
      const otro = activos.get(v.otro);
      if (otro) presencia(otro);
    }
  }
  function soltar(u, mensaje = '') {
    if(u.socio){const v=u.socio;u.socio=v.socio=null;soltar(v,mensaje);}
    cola.delete(u);
    u.grupo = null;
    enviar(u, { t: 'LIBRE', mensaje });
  }
  function disolver(g, mensaje) {
    clearTimeout(g.reloj);
    for (const u of g.lista) soltar(u, mensaje);
  }
  function proponer(lista, tipo, directa = false) {
    const g = { lista, tipo, directa, id: randomUUID(), si: new Set(), creando: false };
    g.reloj = setTimeout(() => disolver(g, 'Se agotó el tiempo para aceptar.'), RESPUESTA_MS);
    g.premontado=lista.some(v=>v.socio);
    if (directa) g.si.add(lista[0]);
    for (const u of lista) {
      u.socio=null;
      cola.delete(u);
      u.grupo = g;
      mostrar(u);
    }
  }
  function mostrar(u) {
    const g = u.grupo;
    enviar(u, { t: 'PROPUESTA', id: g.id, tipo: g.tipo, directa: g.directa, aceptada: g.si.has(u),
      jugadores: g.lista.filter(v => v !== u).map(v => ({ alias: v.yo.alias, nivel: v.nivel })) });
  }
  function buscar(u, tipo) {
    u.tipo = tipo;
    cola.add(u);
    enviar(u, { t: 'COLA', tipo });
    // Cada alta, incluso tras un rechazo, solo añade combinaciones que incluyen a u.
    const compatibles = (a, b) => !a.evitar.has(b.yo.id) && !b.evitar.has(a.yo.id);
    const cerca=(a,b)=>Math.abs(a.elo-b.elo);
    const activosTipo=Array.from(cola).filter(v=>v.tipo===tipo && vigente(v));
    const UMBRAL=12, MARGEN=200;
    const candidatos=activosTipo.filter(v=>v!==u && compatibles(u,v) &&
      (tipo==='DUO'||activosTipo.length<UMBRAL||cerca(u,v)<=MARGEN||u.socio===v))
      .sort((a,b)=>cerca(u,a)-cerca(u,b));
    const lista = [], faltan = PLAZAS[tipo] - 1;
    function completar(desde) {
      if (lista.length === faltan) return [u,...lista].every(v=>!v.socio||v.socio===u||lista.includes(v.socio));
      for (let i = desde; candidatos.length - i >= faltan - lista.length; i++) {
        const v = candidatos[i];
        if (!lista.every(q => compatibles(q, v))) continue;
        lista.push(v);
        if (completar(i + 1)) return true;
        lista.pop();
      }
      return false;
    }
    if (completar(0)) {
      const todos=[...lista,u], lider=todos.find(v=>v.socio);
      proponer(lider?[lider,lider.socio,...todos.filter(v=>v!==lider&&v!==lider.socio)]:todos,tipo);
    }
  }
  function cancelar(u) {
    if (u.grupo?.creando) return;
    if (u.grupo) disolver(u.grupo, 'Se canceló el encuentro.');
    else soltar(u);
  }
  async function responder(u, d) {
    const g = u.grupo;
    if (!g || g.id !== d.id || g.creando) return;
    if (!d.si) {
      disolver(g, 'Un jugador rechazó la propuesta.');
      if (!g.directa && !g.premontado) {
        for (const v of g.lista) if (v !== u) u.evitar.add(v.yo.id);
        for (const v of g.lista) if (vigente(v)) buscar(v, g.tipo);
      }
      return;
    }
    g.si.add(u);
    mostrar(u);
    if (g.si.size !== g.lista.length) return;
    g.creando = true;
    clearTimeout(g.reloj);
    try {
      if (g.directa && !(await amigos(u)).some(v => v.otro === g.lista[0].yo.id)) throw prohibido('La amistad ya no está activa.');
      if (!g.lista.every(vigente)) return disolver(g, 'Se perdió la conexión.');
      if(g.directa && g.tipo==='PAREJAS'){
        const [a,b]=g.lista;
        a.evitar.clear(); b.evitar.clear(); a.grupo=b.grupo=null; a.socio=b; b.socio=a;
        b.tipo=g.tipo;cola.add(b);enviar(b,{t:'COLA',tipo:g.tipo});
        buscar(a,g.tipo);return;
      }
      const sala = await vivas.reunir(g.lista.map(v => v.yo), g.tipo,g.directa);
      for (const v of g.lista) enviar(v, { t: 'UNIR', sala });
    } catch (e) { disolver(g, 'No se pudo abrir la sala. Revisa tus salas abiertas.'); throw e; }
  }
  return {
    async conectar(yo, ws, limitar) {
      limitar();
      const u = { yo, ws, evitar: new Set() };
      u.elo=await puntos(bd,P,yo.id);
      u.amigos = await amigos(u);
      const avance = await juego.progreso(bd, P, yo.id);
      u.nivel = Math.max(1, ...avance.filter(r => r.estrellas > 0).map(r => Number(r.nivel)));
      if (ws.readyState !== 1) return { cerrar() {} };
      const anterior = activos.get(yo.id);
      if (anterior) { cancelar(anterior); anterior.ws.close(4001); }
      activos.set(yo.id, u);
      presencia(u);
      avisar(u);
      return {
        cerrar() {
          if (activos.get(yo.id) !== u) return;
          activos.delete(yo.id);
          cancelar(u);
          avisar(u);
        },
        async recibir(d) {
          limitar();
          if (!vigente(u)) return;
          if (d.t === 'CANCELAR') return cancelar(u);
          if (d.t === 'RESPONDER') return responder(u, d);
          if (d.t === 'ACTUALIZAR') {
            const antes = u.amigos;
            const vinculos = await identidad.vinculos(bd, P, u.yo.id);
            u.amigos = vinculos.filter(v => v.estado === 'ACEPTADO');
            presencia(u);
            const cambios = [...antes, ...vinculos].filter(v => v.id === d.vinculo);
            for (const id of new Set(cambios.map(v => v.otro))) {
              const otro = activos.get(id);
              if (otro) { otro.amigos = await amigos(otro); presencia(otro); enviar(otro, { t: 'AMISTADES' }); }
            }
            return;
          }
          if (!libre(u)) throw conflicto('Ya tienes una búsqueda activa.');
          if (d.t === 'BUSCAR') { u.evitar.clear(); buscar(u, d.tipo); }
          if (d.t === 'INVITAR') {
            const v = (await amigos(u)).find(a => a.id === d.vinculo);
            if (!v) throw prohibido('Solo puedes invitar a tus amigos.');
            const otro = activos.get(v.otro);
            if (!libre(u) || !otro || !libre(otro)) throw conflicto('Tu amigo ya no está disponible.');
            proponer([u, otro], d.tipo, true);
          }
        }
      };
    }
  };
}
