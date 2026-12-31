// Catálogo compartido con los esquemas de almacenamiento y las repeticiones.
export const ZONA = 5, DESDE = ZONA + 1, PERSONAL = 31, MAX_RUTA = 8;
export const ESTILOS = {
  PROGRESO: 'Refugio en crecimiento', ECONOMISTA: 'Economista', DEFENSOR: 'Defensor',
  GUERRERO: 'Guerrero', CONSTRUCTOR: 'Constructor', PERSONAL: 'Personalizado', CLASICO: 'Fundación clásica'
};
export const DESAFIOS = {
  NINGUNO: 'Sin desafío',
  RUINAS: 'Fortaleza abandonada · recupera los muros caídos',
  EMBOSCADA: 'Emboscada · empieza el ataque con una torre',
  COMERCIO: 'Imperio comercial · minas activas, sin torres iniciales',
  ESTRELLA: 'Estrella perdida · recógela lejos del refugio',
  RESISTENCIA: 'Última resistencia · defensas avanzadas, poco oro',
  RECONQUISTA: 'Reconquista · acércate a las torres tomadas para liberarlas',
  EXPEDICION: 'Expedición · vuelve al refugio con un trabajador'
};
// Una invitación por zona completada. La partida normal nunca la activa sola.
export function desafioDeZona(n) {
  if (!n || n < DESDE || n % ZONA) return null;
  const lista = Object.keys(DESAFIOS).filter(k=>k!=='NINGUNO');
  return lista[(n/ZONA-2)%lista.length];
}
export function ajustarOferta(e) {
  const reto = e.inicio?.reto;
  const incompatibles = reto==='COMERCIO' ? ['GUARDIA','PACTO'] : reto==='RUINAS' ? ['BARRICADA'] : [];
  if (incompatibles.length) e.oferta=e.oferta.map(k => {
    if (!incompatibles.includes(k)) return k;
    if (k==='BARRICADA') return 'GUARDIA';
    if (k==='PACTO') return e.oferta.includes('CONSTRUCTOR')?'CARAVANA':'CONSTRUCTOR';
    return e.oferta.includes('CARAVANA')?'CONSTRUCTOR':'CARAVANA';
  });
}
export const NOMBRES = { CHOZA: 'Trabajador', MINA: 'Mina', TORRE: 'Torre', BARRERA: 'Barrera', GRANJA: 'Granja' };
const edificio = {type:'string', enum:Object.keys(NOMBRES)};
const lista = maxItems => ({type:'array', items:edificio, maxItems});
const objeto = properties => ({type:'object', properties, required:Object.keys(properties), additionalProperties:false});
const estilo = {type:'string',enum:Object.keys(ESTILOS)}, reto = {type:'string',enum:Object.keys(DESAFIOS)};
const si = {type:'boolean'}, entero = maximum => ({type:'integer', minimum:0, maximum});
export const PRESUPUESTO = 5;
export const ESQUEMA_PREPARATIVOS = objeto({estilo, piezas:lista(PRESUPUESTO), continuidad:si, automatico:si, reto,
  ruta:{type:'array', maxItems:MAX_RUTA, items:objeto({tipo:edificio, lugar:entero(60), nivel:entero(6)})}});
export const ESQUEMA_LEGADO = lista(ZONA - 1);
export const ESQUEMA_INICIO = objeto({estilo, piezas:lista(PRESUPUESTO), legado:ESQUEMA_LEGADO, reto});
export const etapa = n => (n - 1) % ZONA;
export const presupuesto = n => n < DESDE ? 0 : n < 11 ? 1 : n < 16 ? 2 : n < 21 ? 3 : PRESUPUESTO;
const PLANES = {
  PROGRESO: ['CHOZA','MINA','TORRE','CHOZA','MINA'],
  ECONOMISTA: ['MINA','CHOZA','MINA','GRANJA','CHOZA'],
  DEFENSOR: ['TORRE','BARRERA','TORRE','BARRERA','CHOZA']
};
export const preferencias = m => m.almacen.leer(m.quien(),'PREPARATIVOS') ||
  {estilo:'PROGRESO', piezas:[], continuidad:true, automatico:false, ruta:[], reto:'NINGUNO'};
export const guardarPreferencias = (m, p) => m.almacen.guardar(m.quien(),'PREPARATIVOS','actual',p);
export function inicio(n, p = {}, legado = []) {
  if (n < DESDE) return null;
  const estilo = p.estilo === 'PERSONAL' && n < PERSONAL ? 'PROGRESO' : p.estilo || 'PROGRESO';
  const piezas = (estilo === 'PERSONAL' ? p.piezas : PLANES[estilo] || []).slice(0,presupuesto(n));
  return {estilo, piezas, legado: p.continuidad === false || estilo === 'CLASICO' ? [] : legado.slice(0,etapa(n)), reto:p.reto || 'NINGUNO'};
}
export function compatible(plan, n, modo) {
  if (!(n >= DESDE) || !['VIAJE','DUO'].includes(modo)) return false;
  const valido = inicio(n, modo==='DUO' ? {} : plan, plan.legado);
  return plan.estilo===valido.estilo && plan.reto===valido.reto &&
    plan.piezas.join()===valido.piezas.join() && plan.legado.join()===valido.legado.join() &&
    !plan.legado.includes('CHOZA');
}
export function prepararViaje(m, n, dificultad) {
  const p = preferencias(m);
  const legado = m.almacen.leer(m.quien(),'LEGADO',dificultad + '-' + n) || [];
  return inicio(n, p, legado);
}
export function obrasDe(partida) {
  const n = partida.def.viaje;
  if (!n || n < DESDE || !etapa(n+1) || partida.est.sinFin || partida.escenario?.inicio?.reto !== 'NINGUNO') return [];
  const obras = partida.pads.filter(q => NOMBRES[q.tipo] && q.tipo !== 'CHOZA' && q.nivel && !q.prestada && !q.robada && q.estado !== 'ROTO')
    .sort((a,b) => b.nivel - a.nivel || a.id - b.id);
  return obras.slice(0,etapa(n+1)).map(q => q.tipo);
}
export function conservar(m, partida) {
  const n = partida.def.viaje, legado = obrasDe(partida);
  if (!legado.length || !preferencias(m).continuidad || partida.escenario.inicio.estilo==='CLASICO') return null;
  return m.almacen.guardar(m.quien(),'LEGADO',partida.est.menor + '-' + (n+1),legado) ? legado : null;
}

const REGLAS = { fuerza:1.25, recarga:0.75, descuento:0.75, limite:2, oroFinal:45, ocupacion:35 };
export function ventajas(inicio) {
  const guerrero = inicio?.estilo === 'GUERRERO';
  return { fuerza:guerrero ? REGLAS.fuerza : 1, recarga:guerrero ? REGLAS.recarga : 1,
    costo: inicio?.estilo === 'CONSTRUCTOR' ? REGLAS.descuento : 1 };
}
export function desplegar(plan, {est, pads, trabajadores, def, castillo, jugador, contratar, terminar, enRuta, largo, roto}) {
  const {reto} = plan;
  function dar(tipo, mejorar = false) {
    if (tipo === 'CHOZA') {
      if (trabajadores.length < def.topeTrabajadores) contratar(castillo.x + 2, castillo.z + 2 + trabajadores.length * 0.5);
      return;
    }
    if (tipo === 'MINA' && (est.cerradas || !pads.some(p=>p.tipo==='MINA'))) tipo = 'GRANJA';
    if (tipo === 'TORRE' && reto === 'COMERCIO') return;
    const opciones = pads.filter(p=>p.tipo===tipo && !p.prestada && !p.veta && p.nivel<REGLAS.limite);
    const objetivo = opciones.sort((a,b)=> (mejorar ? b.nivel-a.nivel : a.nivel-b.nivel) || a.id-b.id)[0];
    if (objetivo) terminar(objetivo,0);
  }
  for (const tipo of plan.piezas) dar(tipo, tipo==='MINA' && plan.estilo==='PROGRESO');
  for (const tipo of plan.legado) dar(tipo);
  const camino = enRuta(0,largo[0]*0.35);
  switch (reto) {
    case 'RUINAS':
      for (const p of pads.filter(p=>p.tipo==='BARRERA')) {
        if (!p.nivel) terminar(p,0);
        p.estado=roto; p.hp=0;
      }
      break;
    case 'EMBOSCADA': dar('TORRE'); est.reloj=0; break;
    case 'COMERCIO': dar('MINA'); dar('MINA'); dar('CHOZA'); break;
    case 'ESTRELLA': Object.assign(est.estrella,{en:'CAIDA',x:camino.x,z:camino.z}); break;
    case 'RESISTENCIA': dar('TORRE'); dar('TORRE',true); dar('BARRERA'); est.oro=REGLAS.oroFinal; break;
    case 'RECONQUISTA':
      dar('TORRE'); dar('TORRE');
      for (const p of pads.filter(q=>q.tipo==='TORRE' && q.nivel && !q.prestada)) Object.assign(p,{robada:REGLAS.ocupacion,poseida:true,rescate:0});
      break;
    case 'EXPEDICION':
      Object.assign(jugador,{x:camino.x,z:camino.z});
      if (trabajadores.length<def.topeTrabajadores) contratar(camino.x,camino.z);
      break;
  }
  // Las obras heredadas no son compras ni cuentan para objetivos de construcción.
  est.compras.length=0;
  est.construidos=0;
}
