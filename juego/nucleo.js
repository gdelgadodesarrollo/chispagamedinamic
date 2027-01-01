// Las reglas del juego, sin gráficos ni sonido: se puede jugar entero desde una prueba. Lo que pasa se cuenta en `avisos`,
// y quien dibuja decide cómo se ve y cómo suena. Cada entidad lleva su estado con nombre.
import * as MT from '../motor/comun/mates.js';
import { TIPO, MONEDA, EDIFICIOS, CASTILLO, JUGADOR, AMPARO, PULSO, TRABAJADOR, CUADRILLA, MUDANZA, PAGO, PUESTO, APRIETO, durezaDe, FURIA, ENEMIGOS, ESCUDO, TESORO, PODER, SIN_TOPE, RAMAS, DEBIL, CARTAS, METEORO, FESTIN, PRESION, MUTACION, DIFICULTAD, mutacionesDe, val, trazar, oleadaSinFin, fuerzaSinFin, sortearOleadas } from './niveles.js';
import { mapaDe } from './mapa.js';
import { TODOS, REGLAS } from './viaje.js';
import { ORDENES, PASO } from './ordenes.js';
import { crearVersus, nuevoVersus, VERSUS } from './versus.js';
import { crearEstrella, nuevaEstrella } from './estrella.js';
import { crearFusiones, RECETAS } from './fusiones.js';
import { ATAJO, crearTerreno, VIVO } from './terreno-vivo.js';
import { crearJefes } from './jefes.js';
import { crearAsalto } from './asaltos.js';
import { desplegar, ventajas, MAX_RUTA, NOMBRES, ESQUEMA_INICIO, compatible } from './preparativos.js';
import { valida } from './esquemas.js';
import { crearTropa } from './tropa.js';
import { CIVILIZACIONES, DEFENSAS } from './civilizaciones.js';
import { cicatriz, crearMente } from './nemesis.js';
import { AMBIENTES, OFERTAS, ajustarNivel, componer } from './escenarios.js';
import { aCamino, costa, crearSorteo } from '../motor/escena/render/suelo/terreno.js';

export const FASE = Object.freeze({ ESPERA: 'ESPERA', OLEADA: 'OLEADA', GANADO: 'GANADO', PERDIDO: 'PERDIDO' });
export const DE_JUGADOR = Object.freeze({ QUIETO: 'QUIETO', CORRE: 'CORRE', GOLPEADO: 'GOLPEADO' });
export const DE_TRABAJADOR = Object.freeze({ LIBRE: 'LIBRE', A_RECOGER: 'A_RECOGER', A_ENTREGAR: 'A_ENTREGAR', AYUDA: 'AYUDA', REPARA: 'REPARA' });
export const DE_ENEMIGO = Object.freeze({ MARCHA: 'MARCHA', ATACA: 'ATACA', ACECHA: 'ACECHA', ROBA: 'ROBA', HUYE: 'HUYE', MUERE: 'MUERE' });
export const DE_PAD = Object.freeze({ VACIO: 'VACIO', EN_PIE: 'EN_PIE', ROTO: 'ROTO', COMPLETO: 'COMPLETO' });
const MENOR = 0.6, MUERE_S = 0.55, BORDE = 1.0, PAD_R = 1.05, DELANTE = 1.75, SUELTO_S = 0.35, VENTANA_S = 30, ACECHO = 0.05, QUEMA_S = 0.5, CAIDO_S = 24; // ACECHO: por dónde va del camino la urraca cuando se desvía hacia una mina

/** «Doble o nada»: cuándo sale (oleada casi limpia y refugio entero) y qué se juega. Medido con herramientas/doble.mjs. */
const DOBLE = Object.freeze({ quedan: 4, vida: 0.6, tope: 0.15, premio: 2, descanso: 12 });
const pesado = (t) => t === 'GIGANTE' || !!ENEMIGOS[t].jefe || ENEMIGOS[t].como === 'GIGANTE', contraDe = (rama, t) => { const k = RAMAS.TORRE[rama]?.contra; return k ? k[t] ?? k[ENEMIGOS[t].como] ?? (ENEMIGOS[t].jefe ? k.JEFE : null) ?? 1 : 1; };
const lejos = (a, b) => MT.hypot(a.x - b.x, a.z - b.z);
const girar = (de, a, k) => { let d = (a - de) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return de + d * k; };

/** Las suertes van por separado: gastar una no cambia lo que saldrá en las otras. */
const SUERTES = ['combate', 'oleadas', 'cartas', 'botin', 'suceso'];
/** Un claro lejos del refugio para la veta remota: ni en un camino ni encima de nada. */
function sitioVeta(def, azar) { const mapa = mapaDe(def), [cx, cz] = def.castillo; let mejor = null, nota = 0; for (let v = 0; v < 500; v++) { const a = azar() * 6.283, r = costa(a) * Math.sqrt(azar()), x = MT.sin(a) * r, z = MT.cos(a) * r, d = MT.hypot(x - cx, z - cz); if (d < 9 || d < nota || costa(MT.atan2(x, z + DELANTE)) - MT.hypot(x, z + DELANTE) < 2 || costa(a) - r < 2 || aCamino(mapa, x, z) < 0.8 || aCamino(mapa, x, z + DELANTE) < 0.3) continue; nota = d; mejor = { x: +x.toFixed(2), z: +z.toFixed(2) }; } return mejor; }
/** `guardado`: lo que devolvió guardar() o capturar(). Con el formato antiguo (v1) la partida sigue en la oleada en la que estaba; con el nuevo (v2), en el mismo instante. */
export function crearPartida(indice = 0, { semilla = 7, dificultad = 'NORMAL', guardado = null, equipo = {}, version = 2, heroes = ['CHISPA'], amenaza = 1, registro: previo = [], escenario = null, afinado = 0, dureza: prueba = 0, especial = null } = {}) {
  if (guardado) { ({ indice, semilla, dificultad } = guardado); version = guardado.v; if (version === 2) ({ equipo, heroes, amenaza, escenario = null, afinado = 0 } = guardado.crea); } const V2 = version === 2, VS = V2 && escenario?.modo === 'VERSUS', crea = { equipo, heroes, amenaza, escenario, ...(afinado ? { afinado } : {}) }, espera = afinado ? PAGO.agil : PAGO.espera, inicial = guardado?.inicial || dificultad;
  const ofe = OFERTAS[escenario?.elegida] || {}, amb = AMBIENTES[escenario?.ambiente] || {}, resp = escenario?.respuesta || null, bando = escenario?.bando || null, cicatrices = cicatriz(escenario), defensas = Object.keys(DEFENSAS).filter((k) => CIVILIZACIONES[bando]?.defensa === k), def = ajustarNivel(TODOS[indice], escenario, MT.crearAzar(MT.semillaDe(semilla, indice, 'veta')), sitioVeta); const DUREZA = bando && def.civ || def.dureza; let dureza = prueba || durezaDe(DUREZA, dificultad); const regla = REGLAS[def.regla] || {}, unico = MT.crearAzar(semilla + indice * 101 + (guardado ? guardado.est.oleada * 977 : 0)), azar = Object.fromEntries(SUERTES.map((k) => [k, V2 ? MT.crearAzar(MT.semillaDe(semilla, indice, k)) : unico])), plan = escenario ? componer(def, escenario, azar.oleadas) : sortearOleadas(def, V2 ? azar.oleadas : crearSorteo(semilla * 31 + indice * 17 + 5)), rutas = def.rutas.map((p) => trazar(p));
  const enRuta = (r, s) => { const L = rutas[r]; let a = 0, b = L.length - 1; if (s <= 0) b = 1; else if (s >= L[b].s) a = b - 1; else while (b - a > 1) { const m = (a + b) >> 1; if (L[m].s <= s) a = m; else b = m; } const A = L[a], B = L[a + 1], d = B.s - A.s || 1, k = (s - A.s) / d, tx = (B.x - A.x) / d, tz = (B.z - A.z) / d; return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, tx, tz }; };
  const inicio = escenario?.inicio;
  if (inicio && (valida(ESQUEMA_INICIO,inicio) || !compatible(inicio,def.viaje,escenario.modo))) throw new Error('Preparativos incompatibles con el nivel');
  const ventaja = ventajas(inicio);
  const largo = rutas.map((L) => L[L.length - 1].s), avisos = [], avisar = (tipo, datos = {}) => { avisos.push({ tipo, ...datos }); };
  const castillo = { x: def.castillo[0], z: def.castillo[1], nivel: 0, hp: CASTILLO.hp[0], maxHp: CASTILLO.hp[0], sacude: 0 };
  const jugadores = heroes.map((quien, n) => ({ n, quien, estado: DE_JUGADOR.QUIETO, x: def.inicio[0] + n * 1.4, z: def.inicio[1], rumbo: 0.3, paso: 0, anda: 0, enfria: 0, apunta: null, aturdido: 0, vx: 0, vz: 0, quieto: 0, pulso: 0, meteoro: 0, eligiendo: -1, oro: 0, vida: 100, caido: 0 })), jugador = jugadores[0], DUO = jugadores.length > 1;
  /** Qué quiere hacer cada uno ahora mismo con la palanca. Es estado: va en la captura. */
  const mandos = jugadores.map(() => ({ x: 0, z: 0 }));
  const pads = def.pads.map((p, id) => {
    const q = { id, tipo: p.tipo, rica: p.rica || 1, ...(p.veta ? { veta: true } : {}), estado: DE_PAD.VACIO, nivel: 0, pagado: 0, encima: 0, ayudan: 0, nace: 0, pila: 0, reloj: 0, queda: 0, ladrones: 0, enfria: 0, giro: 0, hp: 0, maxHp: 0, sacude: 0, rama: null, apagada: 0, seca: false };
    if (p.tipo === TIPO.BARRERA) { const s = largo[p.ruta] * p.en, e = enRuta(p.ruta, s); Object.assign(q, { x: e.x, z: e.z, ex: e.x, ez: e.z, giro: MT.atan2(e.tx, e.tz) + Math.PI, cruces: rutas.map((L, r) => { let mejor = null, d = 0.8; for (const u of L) { const k = MT.hypot(u.x - e.x, u.z - e.z); if (k < d) { d = k; mejor = u.s; } } return r === p.ruta ? s : mejor; }) }); }
    else Object.assign(q, { ex: p.x, ez: p.z, x: p.x, z: p.z + DELANTE });
    return q;
  });
  const est = { indice, def, fase: FASE.ESPERA, oleada: 0, reloj: def.primera, t: 0, oro: def.oro + (equipo.talisman === 'BOLSA' ? 90 : 0), comida: def.comida, equipo: { q: 'METEORO', ...equipo }, cielo: 6, sinFin: false, bajas: 0, construidos: 0, reclutados: 0, dificultad, cuadrilla: 0, festin: 0, festines: 0, presion: 1, menor: dificultad, herida: 0, mutaciones: [], rayo: 0, botas: 0, peor: 1, reintento: false, ritmo: 0, vino: { MINAS: 0, BAJAS: 0, PREMIOS: 0, TESOROS: 0 }, fue: { GRANJA: 0, MINA: 0, TORRE: 0, BARRERA: 0, CASTILLO: 0, REHACER: 0 }, robado: 0, pulsos: 0, meteoros: 0, pulsoMax: PULSO.espera, meteoroMax: METEORO.espera, cartas: null, mejoras: {}, golpes: def.rutas.map(() => 0), v: version, paso: 0, ordenes: 0, prisa: 1, gasto: 0, dano: 0, zonas: [], suceso: null, sucesos: escenario?.sucesos || null, hechos: [], caminoExtra: null, fusiones: 0, combina: escenario?.combina || null, trato: null, doble: null, dobles: 0, cartasPend: 0, cerradas: ofe.cierra || 0, caravana: null, estrella: V2 ? nuevaEstrella() : null, casa: 0, compras: [], oroMax: 0, ...(bando ? { naves: [], mente: null } : {}) };
  // la recarga y la elección son de cada héroe; `est` enseña las del primero
  for (const k of ['pulso', 'meteoro', 'eligiendo']) Object.defineProperty(est, k, { get: () => jugador[k], set: (v) => { jugador[k] = v; }, enumerable: false });
  let entradas = []; // lo que dieron las minas en los últimos segundos, para contar el oro por minuto
  const trabajadores = [], enemigos = [], tiros = [], sueltos = [], tesoros = [], caidas = [], torretas = [], mapa = mapaDe(def); let porSalir = [], ids = 0;
  /** El oro propio y, a dos, también el fondo común. */
  const saldo = (j, que) => (DUO && que === MONEDA.ORO ? j.oro + est.oro : est[que]), gastar = (j, que, n) => { if (que === MONEDA.ORO) est.gasto += n; if (!DUO || que !== MONEDA.ORO) { est[que] -= n; return; } const suyo = Math.min(j.oro, n); j.oro -= suyo; est.oro -= n - suyo; };
  const vivos = () => jugadores.filter((j) => !j.caido && !j.ausente), cercano = (q) => vivos().reduce((a, b) => (!a || lejos(b, q) < lejos(a, q) ? b : a), null) || jugador;

  const mas = (carta) => (est.mejoras[carta] || 0) * CARTAS[carta].suma, SUBE = [TIPO.TORRE, TIPO.BARRERA, TIPO.CASTILLO];
  const vidaBarrera = (p) => Math.round(val(EDIFICIOS.BARRERA.hp, p.nivel, SIN_TOPE.hp) * (RAMAS.BARRERA[p.rama]?.hp || 1) * (1 + mas('MURO')) * (p.fusion ? RECETAS.FORTALEZA.hp : 1)), vidaRefugio = () => Math.round(val(CASTILLO.hp, castillo.nivel + 1, SIN_TOPE.hp) * (1 + mas('REFUGIO')) * (ofe.refugio || 1));
  /** ¿Hay que elegir especialidad antes de esta mejora? */
  const faltaRama = (p) => !!RAMAS[p.tipo] && p.nivel >= RAMAS[p.tipo].en && !p.rama && p.estado !== DE_PAD.ROTO;
  function elegirRama(id, rama) { const p = pads[id]; if (!p || !faltaRama(p) || !RAMAS[p.tipo][rama]?.nombre || (RAMAS[p.tipo][rama].compra && !est.equipo.ramas?.includes(rama)) || (RAMAS[p.tipo][rama].civ && !defensas.includes(rama))) return false; p.rama = rama; for (const j of jugadores) if (j.eligiendo === id) j.eligiendo = -1; avisar('RAMA', { pad: id, x: p.x, z: p.z, rama }); return true; }
  /** Lo que hace una torre a ese nivel, con su especialidad y las cartas. */
  function torreDe(p, n = p.nivel, rama = p.rama) { const e = EDIFICIOS.TORRE, r = RAMAS.TORRE[rama] || {}, f = torreSola(p, n, rama, e, r); if (!est.estrella) return f; if (estrella.hay(p) && p.tipo === TIPO.TORRE) { f.dano *= 1.8; f.alcance *= 1.12; } if (est.vs?.tiene) f.dano *= VERSUS.poder; if (terreno.eclipse()) f.alcance *= VIVO.eclipse.alcance; return fusiones.mejora(p, f); }
  function torreSola(p, n, rama, e, r) { return { dano: val(e.dano, n, SIN_TOPE.dano) * (r.dano || 1) * (1 + mas('FILO')), cada: val(e.cada, n) * (r.cada || 1) / (1 + mas('CADENCIA') + (est.festin > 0 ? FESTIN.torres : 0)), alcance: val(e.alcance, n) * (1 + mas('ALCANCE')) * (r.alcance || 1) * (regla.alcance || 1) }; }
  function sacarCartas() { const L = Object.keys(CARTAS).filter((k) => (est.mejoras[k] || 0) < (CARTAS[k].max ?? Infinity) && (!CARTAS[k].rama || pads.some((p) => p.rama === CARTAS[k].rama)) && (k !== 'ORO' || pads.some((p) => p.tipo === TIPO.MINA)) && (k !== 'METEORO' || est.equipo.q === 'METEORO')), sale = []; while (sale.length < (est.equipo.talisman === 'BARAJA' ? 4 : 3) && L.length) sale.push(L.splice(Math.floor(azar.cartas() * L.length), 1)[0]); est.cartas = sale; }
  /** Una mejora de torres al azar, sin parar la partida. */
  function cartaDeRegalo() { const L = ['FILO', 'CADENCIA', 'ALCANCE'].filter((k) => (est.mejoras[k] || 0) < (CARTAS[k].max ?? Infinity)), k = L[Math.floor(azar.suceso() * L.length)]; est.mejoras[k] = (est.mejoras[k] || 0) + 1; return k; }
  function tomar(i) {
    const k = est.cartas?.[i]; if (!k) return false; est.mejoras[k] = (est.mejoras[k] || 0) + 1; est.cartas = null;
    if (k === 'MURO') for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel) { const q = p.hp / p.maxHp; p.maxHp = vidaBarrera(p); p.hp = p.maxHp * q; } if (k === 'REFUGIO') castillo.hp = castillo.maxHp = vidaRefugio(); avisar('CARTA', { cual: k }); if (est.cartasPend > 0) { est.cartasPend--; sacarCartas(); } return true;
  }
  const maxNivel = (p) => (p.tipo === TIPO.CHOZA || (est.sinFin && SUBE.includes(p.tipo)) ? Infinity : EDIFICIOS[p.tipo].costos.length);
  /** Qué pide ahora mismo ese pad: { moneda, costo, accion } o null si ya no se puede mejorar. */
  function pide(p) {
    if(especial?.reto===0 && p.tipo===TIPO.TORRE && !p.nivel && pads.some(o=>o.tipo===TIPO.TORRE&&o.nivel))return null;
    const e = EDIFICIOS[p.tipo];
    if (p.tipo === TIPO.CHOZA) return trabajadores.length < def.topeTrabajadores ? { moneda: e.moneda, costo: e.costoBase + e.costoMas * trabajadores.length, accion: 'Reclutar' } : est.cuadrilla < CUADRILLA.costos.length ? { moneda: e.moneda, costo: CUADRILLA.costos[est.cuadrilla], accion: 'Entrenar' } : est.festin > 0 ? null : { moneda: e.moneda, costo: FESTIN.costo + FESTIN.crece * est.festines, accion: 'Festín' };
    if (p.prestada || p.robada > 0 || (p.tipo === TIPO.MINA && est.cerradas > 0)) return null; const k = ((p.tipo === TIPO.BARRERA && ofe.barreras) || (p.tipo === TIPO.TORRE && ofe.torres) || 1) * (est.oleada === 0 ? ventaja.costo : 1);
    if (p.estado === DE_PAD.ROTO) return { moneda: e.moneda, costo: Math.round(val(e.costos, p.nivel, SIN_TOPE.costos) * e.rehacer * k), accion: 'Reconstruir' };
    if (p.nivel >= maxNivel(p)) return null;
    return { moneda: e.moneda, costo: Math.round(val(e.costos, p.nivel + 1, SIN_TOPE.costos) * k), accion: p.nivel || p.tipo === TIPO.CASTILLO ? 'Mejorar' : 'Construir' };
  }
  function devolver(p) { const que = EDIFICIOS[p.tipo].moneda; if (que === MONEDA.ORO) est.gasto -= p.pagado; if (DUO && que === MONEDA.ORO) jugadores[p.paga || 0].oro += p.pagado; else est[que] += p.pagado; }
  function terminar(p, costo) {
    if (inicio && costo > 0 && NOMBRES[p.tipo] && !p.prestada && !p.veta && p.estado !== DE_PAD.ROTO &&
      (p.tipo !== TIPO.CHOZA || trabajadores.length < def.topeTrabajadores) && est.oleada <= 1 && (est.plano?.length || 0) < MAX_RUTA) {
      const lugar = pads.filter(q => q.tipo === p.tipo && !q.veta && !q.prestada).indexOf(p);
      (est.plano ||= []).push({tipo:p.tipo,lugar,nivel:p.tipo === TIPO.CHOZA ? trabajadores.length+1 : p.nivel+1});
    }
    p.pagado = 0; p.encima = 0; p.nace = 0;
    if (p.tipo === TIPO.CHOZA && trabajadores.length >= def.topeTrabajadores) { if (est.cuadrilla >= CUADRILLA.costos.length) { est.festines++; est.festin = FESTIN.dura; return avisar('FESTIN', { x: p.ex, z: p.ez + 1 }); } est.cuadrilla++; return avisar('ENTRENA', { x: p.ex, z: p.ez + 1, nivel: est.cuadrilla }); }
    if (p.tipo === TIPO.CHOZA) { p.nivel = 1; p.estado = DE_PAD.EN_PIE; est.reclutados++; contratar(p.ex + 0.4, p.ez + 1.1); return avisar('RECLUTA', { x: p.ex, z: p.ez + 1 }); }
    acabarObra(p, costo);
  }
  // ---------------------------------------------------------------- vender y mover torres, entre oleadas
  /** Lo que daría y costaría esa torre ahora, o null si no se puede tocar: fundida, prestada, robada o con la estrella puesta. */
  function mudable(p) {
    if (!escenario?.mudanza || VS || est.fase !== FASE.ESPERA || p?.tipo !== TIPO.TORRE || !p.nivel || !(p.valor > 0) || p.estado === DE_PAD.ROTO || p.fusion || p.prestada || p.robada > 0 || p.poseida || (est.estrella.en === 'PAD' && est.estrella.pad === p.id)) return null;
    return { vuelve: Math.round(p.valor * MUDANZA.vuelve), cuesta: Math.max(1, Math.round(p.valor * MUDANZA.cuesta)) };
  }
  const huecos = () => pads.filter((p) => p.tipo === TIPO.TORRE && !p.nivel && p.estado === DE_PAD.VACIO), vaciar = (p) => { if (p.pagado > 0) devolver(p); Object.assign(p, { nivel: 0, rama: null, estado: DE_PAD.VACIO, pagado: 0, encima: MUDANZA.alejate, pila: 0, hp: 0, maxHp: 0, queda: 0, seca: false, apagada: 0, nace: 0, valor: 0 }); };
  function vender(j, id) {
    const p = pads[id], q = mudable(p); if (!q || lejos(p, j) > MUDANZA.cerca) return; vaciar(p); ganar(MONEDA.ORO, q.vuelve, p.x, p.z, 'PREMIO', j); avisar('VENDE', { pad: p.id, x: p.ex, z: p.ez, cuanto: q.vuelve });
  }
  function mudar(j, de, a) {
    const p = pads[de], b = pads[a], q = mudable(p); if (!q || !huecos().includes(b) || lejos(b, j) > MUDANZA.cerca) return; if (saldo(j, MONEDA.ORO) < q.cuesta) return avisar('FALTA', { pad: b.id, que: MONEDA.ORO });
    if (b.pagado > 0) devolver(b); const { nivel, rama, estado, valor } = p; gastar(j, MONEDA.ORO, q.cuesta); vaciar(p); Object.assign(b, { nivel, rama, estado, valor, pagado: 0, encima: MUDANZA.alejate, nace: 0, apagada: 0 }); avisar('MUDA', { pad: b.id, x: b.ex, z: b.ez, dx: p.ex, dz: p.ez });
  }
  function contratar(x, z) { trabajadores.push({ id: ++ids, estado: DE_TRABAJADOR.LIBRE, x, z, rumbo: 0, paso: azar.combate() * 6, anda: 0, carga: 0, que: null, meta: null, reloj: 0, nace: 0, lado: azar.combate() * Math.PI * 2 }); }
  function acabarObra(p, costo) {
    if (est.compras.length < 14) est.compras.push([est.paso, p.tipo, p.id, p.nivel + 1]);
    const roto = p.estado === DE_PAD.ROTO; if (escenario?.mudanza && p.tipo === TIPO.TORRE && !roto) p.valor = (p.nivel ? p.valor || 0 : 0) + costo; if (!roto) p.nivel++; est.construidos++; est.fue[roto ? 'REHACER' : p.tipo] += costo;
    p.estado = p.nivel >= maxNivel(p) ? DE_PAD.COMPLETO : DE_PAD.EN_PIE;
    if (p.tipo === TIPO.BARRERA) { p.maxHp = vidaBarrera(p); p.hp = p.maxHp; }
    if (p.tipo === TIPO.CASTILLO) { castillo.nivel = p.nivel; const antes = castillo.maxHp; castillo.maxHp = vidaRefugio(); castillo.hp = Math.min(castillo.maxHp, castillo.hp + (castillo.maxHp - antes) + 80); }
    if (p.tipo === TIPO.GRANJA || p.tipo === TIPO.MINA) { p.pila = Math.max(p.pila, 2); if (def.reserva && p.tipo === TIPO.MINA) p.queda += def.reserva[p.nivel - 1]; }
    avisar('CONSTRUYE', { pad: p.id, x: p.ex, z: p.ez, nivel: p.nivel, de: p.tipo });
  }
  const topar = (q, r, conRodeo) => { // no atraviesa edificios ni se sale del asteroide
    const contra = (x, z, R) => { const d = MT.hypot(q.x - x, q.z - z), m = R + r; if (d < m) { const nx = d > 1e-3 ? (q.x - x) / d : 1, nz = d > 1e-3 ? (q.z - z) / d : 0; q.x = x + nx * m; q.z = z + nz * m; if (conRodeo) { q.x += -nz * 0.03; q.z += nx * 0.03; } } };
    contra(castillo.x, castillo.z, EDIFICIOS.CASTILLO.radio); for (const p of pads) if (p.nivel && EDIFICIOS[p.tipo].radio && p.tipo !== TIPO.CASTILLO) contra(p.ex, p.ez, EDIFICIOS[p.tipo].radio * 0.85);
    const c = MT.hypot(q.x, q.z), tope = costa(MT.atan2(q.x, q.z)) - BORDE; if (c > tope) { q.x *= tope / c; q.z *= tope / c; }
  };
  const DE = { TRABAJADOR: 'MINAS', JUGADOR: 'MINAS', SUELTO: 'BAJAS', PREMIO: 'PREMIOS', ADELANTO: 'PREMIOS', TESORO: 'TESOROS' };
  const ganar = (que, cuanto, x, z, quien, j = null) => { if (DUO && j && que === MONEDA.ORO) j.oro += cuanto; else est[que] += cuanto; if (que === MONEDA.ORO) { est.vino[DE[quien]] += cuanto; if (DE[quien] === 'MINAS') entradas.push([est.t, cuanto]); } avisar('GANA', { que, cuanto, x, z, quien, j: j?.n || 0 }); };

  // ------------------------------------------------------------------ jugador
  const danoDeChispa = () => val(CASTILLO.danoJugador, castillo.nivel + 1, SIN_TOPE.danoJugador) * (1 + mas('CHISPA')) * (regla.chispa || 1) * (est.rayo > 0 ? 2 : 1) * (est.vs?.tiene ? VERSUS.poder : 1) * (ofe.chispa || 1) * (est.oleada <= 1 ? ventaja.fuerza : 1) * (amb.chispa || 1) * (est.suceso && terreno.eclipse() ? VIVO.eclipse.chispa : 1);
  /** Le quita vida (o escudo) a un enemigo y, si cae, suelta su oro. */
  function herir(m, dano, { de, critico = false, frio = 0, rama = null } = {}) {
    if (m.estado === DE_ENEMIGO.MUERE) return; if (de !== 'ESPINAS') dano *= (1 + (m.debil || 0)) * (m.frio > 0 ? 1 + mas('ESCARCHA') : 1); dano *= contraDe(rama, m.tipo); if (asalto && (dano = asalto.recibe(m, dano, de)) <= 0) return; if (bando && (dano = tropa.recibe(m, dano, de, rama)) <= 0) return;
    const E = ENEMIGOS[m.tipo], y = (E.alto || 0) + 0.85 * m.tam; m.destello = 1; if (frio) m.frio = Math.max(m.frio, frio);
    if (m.escudo > 0 && !RAMAS.TORRE[rama]?.atraviesa && de !== 'VENENO') { const quita = dano * (de === 'TORRE' || de === 'FUEGO' ? RAMAS.TORRE[rama]?.escudo ?? ESCUDO.torre : ESCUDO.chispa); m.escudo = Math.max(0, m.escudo - quita); avisar(m.escudo > 0 ? 'ESCUDO' : 'ROMPE_ESCUDO', { x: m.x, y, z: m.z, dano: quita, de }); return; }
    m.hp -= dano; avisar('IMPACTO', { x: m.x, y, z: m.z, dano, critico, de, frio, rama }); if (asalto?.huye(m) || m.hp > 0) return;
    m.estado = DE_ENEMIGO.MUERE; est.bajas++; if(E.jefe) yo.jefesLocales=(yo.jefesLocales||0)+1; const oro = m.regalo ? 0 : Math.round(E.oro * (regla.botin || 1) * (amb.botin || 1)) + (m.botin || 0), n = Math.min(10, Math.max(1, Math.round(oro / 4))); if (m.botin) { est.robado -= m.botin; est.vino.BAJAS -= m.botin; }
    if (oro) for (let q = 0; q < n; q++) { const a = azar.botin() * Math.PI * 2, r = n > 1 ? 0.3 + azar.botin() * 0.7 : 0.15; sueltos.push({ id: ++ids, x: m.x + MT.sin(a) * r, z: m.z + MT.cos(a) * r, y: 0.6, vy: 3 + azar.botin() * 2, cuanto: Math.floor(oro / n) + (q < oro % n ? 1 : 0), t: 0, va: false }); } avisar('MUERE', { x: m.x, z: m.z, que: m.tipo, tam: m.tam }); asalto?.cae(m); if (bando) tropa.cae(m);
  }
  function pulso(j = jugador) {
    if (j.pulso > 0 || j.caido || j.ausente || (est.fase !== FASE.ESPERA && est.fase !== FASE.OLEADA)) return false; j.pulso = est.pulsoMax; est.pulsos++; if(j.quien==='IRIA')yo.amparos=(yo.amparos||0)+1; if (V2) { fusiones.prender(j, PULSO.radio); jefes.alUsar(j, 'PULSO'); } if (j.quien === 'IRIA') return amparar(j); const dano = (danoDeChispa() * (estrella.lleva(j) ? 1.55 : 1) * PULSO.veces + PULSO.base) * (1 + mas('PULSO')) * (especial?.foco?1.3:1), radio = PULSO.radio * (especial?.foco?0.75:1) * (1 + 0.12 * (est.mejoras.PULSO || 0)); let dio = 0;
    for (const m of [...enemigos]) if (m.estado !== DE_ENEMIGO.MUERE && !m.hondo && lejos(m, j) - m.radio < radio) { const pesa = pesado(m.tipo) ? 0.3 : 1; dio++; m.quieto = PULSO.aturde * pesa; m.agarra = 0; if (!m.libre && (m.estado === DE_ENEMIGO.MARCHA || m.estado === DE_ENEMIGO.ATACA)) m.s = Math.max(0, m.s - PULSO.empuja * pesa); herir(m, dano, { de: 'PULSO' }); }
    avisar('PULSO', { x: j.x, z: j.z, r: radio, dio, j: j.n }); return true;
  }
  /** El de Iria: una cúpula que frena los golpes, repara y levanta. */
  function amparar(j) {
    const r = AMPARO.radio * (especial?.cura?0.75:1) * (1 + 0.12 * (est.mejoras.PULSO || 0)), dano = (danoDeChispa() * PULSO.veces + PULSO.base) * (1 + mas('PULSO')) * AMPARO.dano; let dio = 0; est.amparo = { x: j.x, z: j.z, r, t: AMPARO.dura * (estrella.lleva(j) ? 1.5 : 1) };
    for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && lejos(p, j) < r) {const antes=p.hp;p.hp = Math.min(p.maxHp, p.hp + p.maxHp * AMPARO.repara * (especial?.cura?1.4:1));yo.reparado=(yo.reparado||0)+p.hp-antes;} for (const o of jugadores) if (o.ausente || lejos(o, j) >= r) continue; else if (o.caido) o.caido = Math.min(o.caido, 0.3); else o.vida = Math.min(100, o.vida + AMPARO.vida);
    for (const m of [...enemigos]) if (m.estado !== DE_ENEMIGO.MUERE && !m.hondo && lejos(m, j) - m.radio < PULSO.radio) { dio++; m.quieto = Math.max(m.quieto, PULSO.aturde * AMPARO.aturde * (pesado(m.tipo) ? 0.3 : 1)); m.agarra = 0; herir(m, dano, { de: 'PULSO' }); }
    avisar('PULSO', { x: j.x, z: j.z, r, dio, j: j.n, amparo: true }); return true;
  }
  /** Lo que llega de un golpe en ese sitio: menos, si está bajo la cúpula. */
  const trasAmparo = (q, n) => (est.amparo && MT.hypot(est.amparo.x - q.x, est.amparo.z - q.z) < est.amparo.r ? n * (1 - AMPARO.para) : n);
  /** Llama un meteoro sobre el grupo más apretado que haya cerca. */
  function meteoro(j = jugador) { const va = llamar(j); if (va && V2) jefes.alUsar(j, 'METEORO'); return va; }
  function llamar(j) {
    if (j.meteoro > 0 || j.caido || j.ausente || !castillo.nivel || est.fase !== FASE.OLEADA) return false;
    if (est.equipo.q === 'TORRETA') { j.meteoro = est.meteoroMax; est.meteoros++; torretas.push({ x: j.x, z: j.z, t: 14, enfria: 0, giro: 0, nace: 0 }); avisar('PLANTA', { x: j.x, z: j.z }); return true; }
    if (est.equipo.q === 'CONGELA') { const C = enemigos.filter((m) => m.estado !== DE_ENEMIGO.MUERE && !m.hondo && lejos(m, j) < 8); if (!C.length) return false; j.meteoro = est.meteoroMax; est.meteoros++; for (const m of C) { m.frio = 5; m.quieto = Math.max(m.quieto, pesado(m.tipo) ? 0.9 : 2.8); herir(m, danoDeChispa() * 1.5, { de: 'PULSO' }); } avisar('VENTISCA', { x: j.x, z: j.z, r: 8 }); return true; }
    const L = enemigos.filter((m) => m.estado !== DE_ENEMIGO.MUERE && !m.hondo && lejos(m, j) < METEORO.busca); let mejor = null, nota = 0;
    for (const m of L) { const n = L.reduce((a, o) => a + (lejos(o, m) < METEORO.radio ? (pesado(o.tipo) ? 6 : o.tipo === 'SOLDADO' ? 1 : 2.5) : 0), 0); if (n > nota) { nota = n; mejor = m; } } if (!mejor) return false;
    j.meteoro = est.meteoroMax; est.meteoros++; caidas.push({ x: mejor.x, z: mejor.z, t: METEORO.tarda }); avisar('LLAMA', { x: mejor.x, z: mejor.z }); return true;
  }
  /** Lo que manda el cielo en algunos niveles del viaje: meteoritos sueltos o apagones. */
  function bajarCielo() {
    if (regla.tormenta) { est.cielo = regla.tormenta[0]; for (const p of pads) if (p.tipo === TIPO.TORRE && p.nivel) p.apagada = regla.tormenta[1]; return avisar('APAGON', { dura: regla.tormenta[1] }); }
    if (!regla.lluvia) { est.cielo = 99; return; } est.cielo = regla.lluvia * (0.7 + azar.suceso() * 0.6); const L = enemigos.filter((m) => m.estado !== DE_ENEMIGO.MUERE), M = pads.filter((p) => p.tipo === TIPO.TORRE && p.nivel), q = azar.suceso() < 0.6 && L.length ? L[Math.floor(azar.suceso() * L.length)] : M.length ? M[Math.floor(azar.suceso() * M.length)] : null; if (!q) return;
    caidas.push({ x: (q.ex ?? q.x) + azar.suceso() * 2 - 1, z: (q.ez ?? q.z) + azar.suceso() * 2 - 1, t: 1.5, lluvia: true });
  }
  function moverCaidas(dt) {
    est.pulsoMax = (PULSO.espera - PULSO.menos * Math.min(4, castillo.nivel)) * (1 - mas('RECARGA')) * (regla.recarga || 1) * (ofe.recarga || 1); est.meteoroMax = METEORO.espera * (1 - mas('RECARGA')) * (regla.recarga || 1) * (ofe.recarga || 1);
    if (est.fase === FASE.OLEADA && (est.cielo -= dt) <= 0) bajarCielo();
    for (let i = torretas.length - 1; i >= 0; i--) { const q = torretas[i]; q.nace += dt; if ((q.t -= dt) <= 0) { torretas.splice(i, 1); continue; } let m = null, d = 6.5; for (const e of enemigos) if (e.estado !== DE_ENEMIGO.MUERE && !e.hondo && lejos(e, q) < d) { d = lejos(e, q); m = e; } if (!m) continue; q.giro = MT.atan2(m.x - q.x, m.z - q.z); if ((q.enfria -= dt) <= 0) { q.enfria = 0.3; tiros.push({ id: ++ids, de: 'TORRETA', x: q.x, y: 0.8, z: q.z, meta: m.id, dano: danoDeChispa() * 0.9, critico: false, vel: 16, frio: 0, vida: 1.4 }); avisar('DISPARA', { de: 'TORRE', x: q.x, z: q.z }); } }
    for (let i = caidas.length - 1; i >= 0; i--) { const c = caidas[i]; if ((c.t -= dt) > 0) continue; caidas.splice(i, 1); if (c.lluvia) for (const p of pads) if (p.tipo === TIPO.TORRE && p.nivel && MT.hypot(p.ex - c.x, p.ez - c.z) < 2.2) p.apagada = 4; const dano = c.lluvia ? 45 * fuerzaDe(est.oleada) : (danoDeChispa() * METEORO.veces + METEORO.base) * (1 + mas('METEORO')); avisar('METEORO', { x: c.x, z: c.z, r: METEORO.radio }); for (const m of [...enemigos]) if (!m.hondo && lejos(m, c) - m.radio < METEORO.radio) { m.quieto = Math.max(m.quieto, METEORO.aturde * (pesado(m.tipo) ? 0.3 : 1)); herir(m, dano, { de: 'METEORO' }); } }
  }
  /** Solo a dos: los golpes tumban, y el otro levanta a quien cae acercándose (o se levanta solo, tarde). */
  function lastimar(j, n) { if (!DUO || j.caido || j.ausente) return; j.vida -= trasAmparo(j, n); if (j.vida <= 0) { j.vida = 0; j.caido = CAIDO_S; j.eligiendo = -1; avisar('CAE_HEROE', { x: j.x, z: j.z, j: j.n }); } }
  function levantar(j, dt) { const ayuda = vivos().some((o) => o !== j && lejos(o, j) < 1.7); j.caido -= dt * (ayuda ? 8 : 1); j.anda = 0; j.vx = j.vz = 0; if (j.caido <= 0) { j.caido = 0; j.vida = ayuda ? 70 : 45; avisar('LEVANTA', { x: j.x, z: j.z, j: j.n, ayuda }); } }
  function moverJugador(j, dt, mando) {
    if (j.ausente) { j.anda = j.vx = j.vz = 0; return; } if (j.caido) return levantar(j, dt); if (DUO) j.vida = Math.min(100, j.vida + dt * 4);
    const v = desplazar(j, dt, mando);
    j.enfria -= dt; let cerca = null, d = JUGADOR.alcance; for (const e of enemigos) if (e.estado !== DE_ENEMIGO.MUERE && !e.hondo) { const q = lejos(e, j) - e.radio * 0.5 - (e.lleva ? 2 : 0); if (q < d) { d = q; cerca = e; } }
    j.apunta = cerca ? cerca.id : null; const mira = cerca ? MT.atan2(cerca.x - j.x, cerca.z - j.z) : v > 0.12 ? MT.atan2(j.vx, j.vz) : j.rumbo; j.rumbo = girar(j.rumbo, mira, 1 - MT.exp(-13 * dt));
    if (cerca && j.enfria <= 0) { j.enfria = JUGADOR.cada; const critico = azar.combate() < JUGADOR.critico, dano = danoDeChispa() * (critico ? 2.2 : 1) * (estrella.lleva(j) ? 1.55 : 1); tiros.push({ id: ++ids, de: 'JUGADOR', j: j.n, x: j.x + MT.sin(j.rumbo) * 0.5, y: 0.75, z: j.z + MT.cos(j.rumbo) * 0.5, meta: cerca.id, dano, critico, vel: 17, frio: 0, vida: 1.4 }); avisar('DISPARA', { de: 'JUGADOR', x: j.x, z: j.z, j: j.n }); }
    if (cerca && !cerca.fijo && !ENEMIGOS[cerca.tipo].vuela && d < 0.55 && j.aturdido <= -0.8 + dt) { const a = MT.atan2(j.x - cerca.x, j.z - cerca.z); j.vx = MT.sin(a) * 9; j.vz = MT.cos(a) * 9; j.aturdido = 0.28; avisar('EMPUJON', { x: j.x, z: j.z, j: j.n }); lastimar(j, 18); } else if (j.aturdido <= 0) j.aturdido = Math.max(-0.8, j.aturdido - dt);
    for (const p of pads) if (p.pila > 0 && EDIFICIOS[p.tipo].da && MT.hypot(p.ex - j.x, p.ez + 0.9 - j.z) < JUGADOR.iman) { p.recoge = (p.recoge || 0) - dt; if (p.recoge <= 0) { p.recoge = 0.09; p.pila--; ganar(EDIFICIOS[p.tipo].da, EDIFICIOS[p.tipo].produce * p.rica * (p.tipo === TIPO.MINA ? (1 + mas('ORO')) * (amb.mina || 1) : amb.granja || 1), p.ex, p.ez + 0.9, 'JUGADOR', j); } }
  }
  /** Cuánto hay que quedarse en el círculo antes de que cobre. Si ese edificio se puede fundir o alguien le trae la estrella, lo de siempre: que dé tiempo a decidir antes de que se mejore solo. */
  const traen = (p) => est.estrella?.en === 'HEROE' && estrella.vale(p) && lejos(p, jugadores[est.estrella.j]) < PAD_R, esperaDe = (p) => (afinado && ((p.nivel >= 3 && fusiones.deEste(p).length) || traen(p)) ? PAGO.espera : espera);
  function cobrarPads(dt) {
    const duenos = new Map(); for (const j of jugadores) { j.eligiendo = -1; if (j.caido || j.ausente || (est.fase !== FASE.ESPERA && est.fase !== FASE.OLEADA)) continue; let mejor = null, d = PAD_R; for (const p of pads) { const q = lejos(p, j); if (q < d) { d = q; mejor = p; } } if (mejor && !duenos.has(mejor.id)) duenos.set(mejor.id, j); }
    for (const p of pads) {
      const j = duenos.get(p.id);
      p.nace += dt; p.sacude = Math.max(0, p.sacude - dt * 4); p.pagando = false;
      if (!j) { p.encima = 0; p.ayudan = 0; if (p.pagado > 0) { devolver(p); avisar('DEVUELVE', { pad: p.id, que: EDIFICIOS[p.tipo].moneda, x: p.x, z: p.z }); p.pagado = 0; } p.avisoFalta = false; continue; }
      const q = pide(p); if (!q) continue; if (faltaRama(p)) { j.eligiendo = p.id; p.encima = 0; continue; }
      if (p.encima < esperaDe(p)) { if (j.quieto > 0 && !(p.pila > 0 && EDIFICIOS[p.tipo].da)) p.encima += dt / est.prisa; continue; } // andando o recogiendo no cuenta
      if (saldo(j, q.moneda) + p.pagado < q.costo - 1e-6) { if (!p.avisoFalta) { p.avisoFalta = true; avisar('FALTA', { pad: p.id, que: q.moneda }); } continue; }
      p.ayudan = trabajadores.filter((w) => lejos(w, p) < TRABAJADOR.cerca).length + jugadores.filter((o) => o !== j && !o.caido && !o.ausente && lejos(o, p) < TRABAJADOR.cerca).length; const ritmo = Math.max(PAGO.minimo, q.costo / PAGO.segundos) * (1 + TRABAJADOR.ayuda * p.ayudan), pone = Math.min(ritmo * dt, q.costo - p.pagado);
      p.avisoFalta = false; gastar(j, q.moneda, pone); p.paga = j.n; p.pagado += pone; p.pagando = true; p.goteo = (p.goteo || 0) + pone; const salto = Math.max(3, q.costo / 14); if (p.goteo >= salto) { p.goteo = 0; avisar('PAGA', { pad: p.id, que: q.moneda, hecho: p.pagado / q.costo }); }
      if (p.pagado >= q.costo - 1e-6) { est[q.moneda] = Math.round(est[q.moneda]); j.oro = Math.round(j.oro); terminar(p, q.costo); }
    }
  }

  // ------------------------------------------------------------------ edificios
  /** Una torre (o el cañón de una fortaleza) busca a quién disparar. */
  function apuntar(p, nivel, rama, dt) {
    const f = torreDe(p, nivel, rama), r = RAMAS.TORRE[rama]; p.enfria -= p.tela > 0 ? dt * ENEMIGOS.TEJEDOR.teje.frena : dt; let meta = null, mejor = -1; // apunta a quien va más adelantado
    for (const m of enemigos) if (m.estado !== DE_ENEMIGO.MUERE && MT.hypot(m.x - p.ex, m.z - p.ez) - m.radio * 0.5 < f.alcance && !m.bandera && (!bando || tropa.seVe(m, p, rama))) { const k = (r && contraDe(rama, m.tipo) < 0.5 ? -0.5 : 0) + ( m.estado === DE_ENEMIGO.ROBA || m.estado === DE_ENEMIGO.HUYE ? 2 : (m.lleva ? 3 : m.libre ? 0.5 : m.s / largo[m.ruta])); if (k > mejor) { mejor = k; meta = m; } }
    if (!meta) return; p.giro = girar(p.giro, MT.atan2(meta.x - p.ex, meta.z - p.ez), 1 - MT.exp(-12 * dt));
    if (p.enfria <= 0) { p.enfria = f.cada; p.sacude = 1; tiros.push({ id: ++ids, de: 'TORRE', nivel, x: p.ex + MT.sin(p.giro) * 0.4, y: 1.7, z: p.ez + MT.cos(p.giro) * 0.4, meta: meta.id, dano: f.dano, critico: false, vel: 14, frio: r?.frio || 0, rama, vida: 1.6, ...(p.fusion && p.tipo === TIPO.TORRE ? { fusion: p.fusion, pad: p.id } : r?.tira ? { pad: p.id } : {}) }); if (p.fusion) fusiones.disparo(p); avisar('DISPARA', { de: 'TORRE', nivel: p.nivel, pad: p.id, x: p.ex, z: p.ez }); }
  }
  function trabajar(dt) {
    for (const p of pads) {
      if (!p.nivel || p.estado === DE_PAD.ROTO) continue; const e = EDIFICIOS[p.tipo], n = p.nivel - 1;
      if (p.prestada) { for (const m of enemigos) if (m.estado !== DE_ENEMIGO.MUERE && !ENEMIGOS[m.tipo].vuela && MT.hypot(m.x - p.ex, m.z - p.ez) < 3.3) p.hp -= ENEMIGOS[m.tipo].dano * 0.3 * dt; if (p.hp <= 0) { Object.assign(p, { nivel: 0, estado: DE_PAD.VACIO, prestada: false, hp: 0, maxHp: 0, rama: null, apagada: 0 }); estrella.seRompe(p); avisar('CAE_GUARDIA', { x: p.ex, z: p.ez, pad: p.id }); continue; } }
      if (e.da && p.apagada > 0) { p.apagada -= dt; continue; }
      if (e.da) { const seca = p.seca = !!def.reserva && !est.sinFin && p.tipo === TIPO.MINA && p.queda <= 0; if (p.pila < e.tope && !p.ladrones && !seca) { p.reloj += dt * (p.tipo === TIPO.MINA && estrella.hay(p) ? 2 : 1); if (p.reloj >= e.cada[n]) { p.reloj = 0; p.pila++; avisar('PRODUCE', { pad: p.id }); if (def.reserva && !est.sinFin && p.tipo === TIPO.MINA && --p.queda <= 0) avisar('SECA', { pad: p.id, x: p.ex, z: p.ez }); } } }
      else if (p.tipo === TIPO.TORRE) {
        if (p.apagada > 0) { p.apagada -= dt; continue; } if (!(p.robada > 0)) apuntar(p, p.nivel, p.rama, dt);
      } else if (p.tipo === TIPO.BARRERA && p.fusion === 'FORTALEZA' && (p.apagada = Math.max(0, p.apagada - dt)) <= 0) apuntar(p, p.nivelCanon, p.canon, dt);
      if (p.tipo === TIPO.BARRERA && p.hp < p.maxHp) for (const j of vivos()) if (lejos(p, j) < 1.6) {const antes=p.hp;p.hp = Math.min(p.maxHp, p.hp + JUGADOR.repara * (j.quien === 'IRIA' ? 3 : 1) * dt);if(j.quien==='IRIA')yo.reparado=(yo.reparado||0)+p.hp-antes;}
      if (p.rama === 'FUEGO' && p.nivel > 1 && (p.quema = (p.quema || 0) - dt) <= 0) { p.quema = QUEMA_S; const dano = val(RAMAS.BARRERA.FUEGO.quema, p.nivel, SIN_TOPE.dano) * QUEMA_S; for (const m of enemigos) if (m.estado === DE_ENEMIGO.ATACA && lejos(m, p) - m.radio < 2.4) herir(m, dano, { de: 'FUEGO' }); }
    }
    castillo.sacude = Math.max(0, castillo.sacude - dt * 4); if (est.fase === FASE.ESPERA) castillo.hp = Math.min(castillo.maxHp, castillo.hp + CASTILLO.reposa * dt);
  }

  // ------------------------------------------------------------------ trabajadores
  /** Hacia dónde andar para llegar a `ir` rodeando lo que haya en medio: se apunta al borde del primer estorbo y se mantiene el lado elegido. */
  function rodear(w, ir) {
    const d = lejos(w, ir), ux = (ir.x - w.x) / d, uz = (ir.z - w.z) / d, recto = MT.atan2(ux, uz); let peor = null, cerca = d;
    const mira = (x, z, R, id) => { if (MT.hypot(ir.x - x, ir.z - z) < R) return; const dx = x - w.x, dz = z - w.z, k = dx * ux + dz * uz, lado = dx * uz - dz * ux; if (k > 0 && k < cerca + R && Math.abs(lado) < R && k - R < d) { cerca = k; peor = { dx, dz, R, id, lado }; } };
    mira(castillo.x, castillo.z, EDIFICIOS.CASTILLO.radio + 0.35, -1); for (const p of pads) if (p.nivel && EDIFICIOS[p.tipo].radio && p.tipo !== TIPO.CASTILLO) mira(p.ex, p.ez, EDIFICIOS[p.tipo].radio + 0.35, p.id);
    if (!peor) { w.rodea = null; return recto; } if (w.rodea?.id !== peor.id) w.rodea = { id: peor.id, lado: peor.lado > 0 ? -1 : 1 };
    const c = MT.hypot(peor.dx, peor.dz), abre = c <= peor.R ? Math.PI / 2 : MT.asin(peor.R / c); return MT.atan2(peor.dx, peor.dz) + w.rodea.lado * abre;
  }
  let corro = null; // los sitios alrededor del refugio por donde no pasa nadie; se rehace si se abre un camino nuevo
  /** Dónde espera quien está libre: en la mina o granja con menos gente esperando, para cargar en cuanto salga algo. Conserva su sitio mientras siga dando. */
  function puestoDe(w) {
    const da = (p) => EDIFICIOS[p.tipo].da && p.nivel && p.estado !== DE_PAD.ROTO && !p.seca && !p.ladrones; let p = pads[w.puesto]; if (!p || !da(p)) { p = null; let menos = 99; for (const q of pads) if (da(q)) { const n = trabajadores.filter((o) => o !== w && o.puesto === q.id).length + lejos(w, q) * 0.01; if (n < menos) { menos = n; p = q; } } w.puesto = p ? p.id : null; }
    if (p) return { x: p.ex + MT.sin(w.lado) * PUESTO.ancho, z: p.ez + PUESTO.delante + MT.cos(w.lado) * 0.3 };
    if (corro?.rutas !== rutas.length) { const L = Array.from({ length: PUESTO.sitios }, (_, i) => { const a = i * Math.PI * 2 / PUESTO.sitios, x = castillo.x + MT.sin(a) * PUESTO.corro, z = castillo.z + MT.cos(a) * PUESTO.corro; let d = 99; for (const R of rutas) for (const u of R) d = Math.min(d, MT.hypot(u.x - x, u.z - z)); return { x, z, d }; }), libres = L.filter((q) => q.d > PUESTO.camino); corro = { rutas: rutas.length, L: libres.length ? libres : [L.reduce((a, q) => (q.d > a.d ? q : a))] }; }
    return corro.L[trabajadores.indexOf(w) * 3 % corro.L.length];
  }
  function moverTrabajadores(dt) {
    const W = DE_TRABAJADOR, rotas = pads.filter((p) => p.tipo === TIPO.BARRERA && p.estado !== DE_PAD.ROTO && p.nivel && p.hp < p.maxHp * 0.92).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp), obra = pads.find((p) => p.pagando), brio = 1 + CUADRILLA.cada * est.cuadrilla + mas('CUADRILLA') + (est.festin > 0 ? FESTIN.brio : 0), cabe = TRABAJADOR.carga + CUADRILLA.carga * est.cuadrilla, compra = pide(pads.find((p) => p.tipo === TIPO.CHOZA));
    const reparan = trabajadores.filter((w) => w.estado === W.REPARA).length, topeReparan = Math.max(1, Math.floor(trabajadores.length / 2));
    const milicia = est.fase === FASE.OLEADA && est.estrella?.en === 'PAD' && pads[est.estrella.pad].tipo === TIPO.GRANJA;
    for (const w of trabajadores) {
      w.nace += dt; let ir = null, cerca = 0.35; if (milicia) w.estado = 'MILICIA'; else if (w.estado === 'MILICIA') w.estado = W.LIBRE;
      if (w.carga >= cabe || (w.carga && w.estado === W.A_ENTREGAR)) w.estado = W.A_ENTREGAR;
      else if (w.estado === W.REPARA) { if (!rotas.length) w.estado = W.LIBRE; }
      else if (obra && lejos(w, obra) < 7 && w.estado !== W.A_RECOGER) { w.estado = W.AYUDA; w.meta = obra.id; }
      else if (w.estado === W.AYUDA) w.estado = W.LIBRE;
      if (w.estado === W.LIBRE) {
        if (rotas.length && reparan < topeReparan && !w.carga) w.estado = W.REPARA;
        else { // el montón que más compensa: lleno, cerca y con pocos ya de camino
          let mejor = null, nota = 0; const falta = !compra || est.comida >= compra.costo * 1.5 ? 0.45 : compra.accion === 'Reclutar' ? 1.4 : 0.9; // la comida siempre cuenta: nunca se queda olvidada
          for (const p of pads) if (p.pila > 0 && (!w.que || w.que === EDIFICIOS[p.tipo].da)) { const van = trabajadores.filter((o) => o !== w && o.estado === W.A_RECOGER && o.meta === p.id).length, queda = p.pila - van * cabe, n = queda <= 0 ? 0 : (Math.min(queda, cabe) * (p.pila >= EDIFICIOS[p.tipo].tope ? 1.7 : 1) * (w.meta === p.id ? 1.25 : 1) * (EDIFICIOS[p.tipo].da === MONEDA.COMIDA ? falta : p.rica)) / (4 + lejos(w, p)); if (n > nota) { nota = n; mejor = p; } }
          if (mejor) { w.estado = W.A_RECOGER; w.meta = mejor.id; } else if (w.carga) w.estado = W.A_ENTREGAR;
        }
      }
      if (w.estado === W.A_RECOGER) {
        const p = pads[w.meta]; ir = { x: p.ex + MT.sin(w.lado) * 0.6, z: p.ez + 1.45 }; if (!p.pila && (p.seca || p.ladrones || p.estado === DE_PAD.VACIO || (lejos(w, ir) < 0.6 && (w.aguarda = (w.aguarda || 0) + dt) > 2.5))) { w.aguarda = 0; w.estado = w.carga ? W.A_ENTREGAR : W.LIBRE; } else if (p.pila && lejos(w, ir) < 0.5) { w.aguarda = 0; w.reloj -= dt; if (w.reloj <= 0) { w.reloj = TRABAJADOR.tarda * TRABAJADOR.carga / cabe / brio; p.pila--; w.carga++; w.rica = p.rica; w.que = EDIFICIOS[p.tipo].da; avisar('CARGA', { x: w.x, z: w.z }); } }
      } else if (w.estado === W.A_ENTREGAR) {
        ir = castillo; cerca = EDIFICIOS.CASTILLO.radio + 0.75; if (lejos(w, castillo) < cerca + 0.15) { const e = w.que === MONEDA.ORO ? EDIFICIOS.MINA : EDIFICIOS.GRANJA; ganar(w.que, e.produce * w.carga * (w.rica || 1) * (w.que === MONEDA.ORO ? (1 + mas('ORO')) * (amb.mina || 1) : amb.granja || 1), w.x, w.z, 'TRABAJADOR'); w.carga = 0; w.que = null; w.estado = W.LIBRE; }
      } else if (w.estado === W.AYUDA) { const p = pads[w.meta]; ir = { x: p.x + MT.sin(w.lado) * 1.5, z: p.z + MT.cos(w.lado) * 1.5 }; }
      else if (w.estado === W.REPARA && rotas.length) { const p = rotas[0], atras = { x: p.x - MT.sin(p.giro + MT.sin(w.lado) * 0.7) * 1.0, z: p.z - MT.cos(p.giro + MT.sin(w.lado) * 0.7) * 1.0 }; ir = atras; if (lejos(w, atras) < 0.6) { p.hp = Math.min(p.maxHp, p.hp + TRABAJADOR.repara * dt); w.reloj -= dt; w.mira = MT.atan2(p.x - w.x, p.z - w.z); if (w.reloj <= 0) { w.reloj = 0.55; avisar('REPARA', { x: p.x, z: p.z, pad: p.id }); } } }
      else if (w.estado === 'MILICIA' && enemigos.some((m) => m.estado !== DE_ENEMIGO.MUERE && lejos(m, castillo) < 13)) { const m = enemigos.filter((q) => q.estado !== DE_ENEMIGO.MUERE).reduce((a, q) => (!a || lejos(q, w) < lejos(a, w) ? q : a), null), d = lejos(m, w); ir = d > 3.4 ? m : w; }
      else if (afinado) ir = puestoDe(w);
      else ir = { x: castillo.x + MT.sin(w.lado) * 3.4, z: castillo.z - 0.6 + MT.cos(w.lado) * 3.2 };
      let v = 0; if (ir && ir !== w) { const d = lejos(w, ir); if (d > cerca) { v = Math.min(TRABAJADOR.vel * brio, d * 5); const a = rodear(w, ir), x = w.x, z = w.z; w.x += MT.sin(a) * v * dt; w.z += MT.cos(a) * v * dt; w.rumbo = girar(w.rumbo, a, 1 - MT.exp(-10 * dt)); if (w.pasa > 0) w.pasa -= dt; else topar(w, 0.2, false); w.trabado = MT.hypot(w.x - x, w.z - z) < v * dt * 0.35 ? (w.trabado || 0) + dt : 0; if (w.trabado > 0.6) { w.trabado = 0; if (w.rodea) w.rodea.lado *= -1; if ((w.vueltas = (w.vueltas || 0) + 1) > 1) { w.vueltas = 0; w.pasa = 0.9; } } } else if (w.mira != null && w.estado === W.REPARA) w.rumbo = girar(w.rumbo, w.mira, 0.2); }
      w.anda += (v / TRABAJADOR.vel - w.anda) * Math.min(1, dt * 10); w.paso += v * dt * 3.6;
    }
    for (let i = 0; i < trabajadores.length; i++) for (let k = i + 1; k < trabajadores.length; k++) { const a = trabajadores[i], b = trabajadores[k], d = lejos(a, b); if (d < 0.4 && d > 1e-3) { const e = (0.4 - d) * 0.12, x = (a.x - b.x) / d * e, z = (a.z - b.z) / d * e; a.x += x; a.z += z; b.x -= x; b.z -= z; } }
  }

  // ------------------------------------------------------------------ enemigos
  /** Cuánto más fuertes son los enemigos de esa oleada. Las dos primeras apenas notan la dificultad elegida. */
  /** En los niveles de jefe va a la mitad: el jefe ya aprieta por sí solo. */
  const aprieto = () => { const A = APRIETO[dificultad]; return def.pico ? { base: (1 + A.base) / 2, racha: A.racha / 2, tope: (1 + A.tope) / 2 } : A; };
  // En Sola ante todos la escolta llega por dos rutas a la vez que los gemelos.
  const escoltaFinal = escenario?.xibalba && def.regla === 'HEROE' && def.rutas.length === 2 ? 0.82 : 1;
  const fuerzaDe = (n) => (n === def.oleadas.length ? escoltaFinal : 1) * (def.fuerza[n - 1] ?? fuerzaSinFin(def, n)) * (n < 3 ? 1 + (dureza - 1) * 0.3 : dureza) * (CIVILIZACIONES[bando]?.fuerza || 1) * (asalto?.fuerza || 1) * (est.sinFin ? est.presion : 1) * (afinado >= 2 ? aprieto().base * (est.racha || 1) : 1);
  const muta = (que) => est.mutaciones.reduce((a, k) => a + (MUTACION[k][que] || 0), 0);
  function sale(tipo, ruta, n = est.oleada) {
    const e = ENEMIGOS[tipo], tam = e.tam * def.grande, g = fuerzaDe(n) * (e.jefe ? 1 : plan[n - 1]?.ajuste || 1), f = g * reparte, /* a dos llegan más y aguantan más, pero cada uno pega igual */ lat = pesado(tipo) ? 0 : (azar.combate() * 2 - 1) * (tipo === 'BRUTO' ? 0.35 : 0.8);
    const p = enRuta(ruta, 0), m = { id: ++ids, tipo, ruta, estado: DE_ENEMIGO.MARCHA, s: 0, lat, hp: e.hp * f, maxHp: e.hp * f, vel: e.vel * (0.93 + azar.combate() * 0.14) * (amb.enemigo || 1), dano: e.dano * Math.sqrt(g), radio: e.radio * def.grande, tam, escudo: (e.escudo || 0) * Math.sqrt(f), maxEscudo: (e.escudo || 0) * Math.sqrt(f), quieto: 0, debil: 0, poder: 5, ruge: false, terco: 0, botin: 0, robos: 0, x: p.x, z: p.z, rumbo: MT.atan2(p.tx, p.tz), paso: azar.combate() * 6, anda: 1, golpe: 0, destello: 0, frio: 0, cola: tipo === 'SOLDADO' ? azar.combate() * 1.1 : 0, muerto: 0, embiste: 0, turno: 0 };
    if (e.jefe && escenario?.menor) m.hp = m.maxHp *= MENOR; if (e.jefe && cicatrices && !e.pieza) { m.vel *= cicatrices.vel || 1; if (cicatrices.escudo) m.escudo = m.maxEscudo = m.maxHp * cicatrices.escudo; } m.vel *= muta('vel') || 1; if (muta('escudo') && !m.escudo) m.escudo = m.maxEscudo = m.maxHp * muta('escudo'); enemigos.push(m); if (pesado(tipo) && !e.pieza) avisar('GIGANTE', { x: m.x, z: m.z, que: tipo }); if (bando) tropa.nacer(m, n); return m;
  }
  function danarBarrera(p, golpe, empuja) { const dano = trasAmparo(p, golpe); p.hp -= dano; estrella.cargar(p, dano); p.sacude = empuja ? 1.6 : 1; if (p.hp <= 0) { p.hp = 0; p.estado = DE_PAD.ROTO; p.pagado = 0; mente?.rota(); avisar('ROMPE', { x: p.x, z: p.z, pad: p.id }); estrella.seRompe(p); } else avisar('GOLPE_MURO', { x: p.x, z: p.z, dano, pad: p.id, fuerte: !!empuja }); }
  /** La urraca: a mitad de camino se desvía a la mejor mina, la para, se lleva oro y vuelve por donde vino. Devuelve true si ya va por libre. */
  function robar(m, E, dt) {
    const S = DE_ENEMIGO; if (m.estado === S.MARCHA || m.estado === S.ATACA) { if (m.s < largo[m.ruta] * ACECHO) return false; const mina = pads.filter((p) => p.tipo === TIPO.MINA && p.nivel).sort((a, b) => (estrella.hay(b) ? 99 : 0) - (estrella.hay(a) ? 99 : 0) || b.nivel * b.rica - a.nivel * a.rica || lejos({ x: a.ex, z: a.ez }, m) - lejos({ x: b.ex, z: b.ez }, m))[0]; m.presa = mina ? mina.id : -1; m.estado = S.ACECHA; m.libre = true; m.golpe = 0.6; }
    const mina = pads[m.presa], fin = m.estado === S.HUYE ? enRuta(m.ruta, 0) : mina ? { x: mina.ex, z: mina.ez } : castillo, d = MT.hypot(fin.x - m.x, fin.z - m.z), para = m.estado === S.HUYE ? 0.4 : mina ? 0.9 : 1.6; m.anda += (1 - m.anda) * Math.min(1, dt * 6);
    if (d > para) { const a = MT.atan2(fin.x - m.x, fin.z - m.z), v = Math.min(d, m.vel * (m.estado === S.HUYE ? 1.15 : 1) * (m.frio > 0 ? 0.55 : 1) * dt); m.x += MT.sin(a) * v; m.z += MT.cos(a) * v; m.rumbo = girar(m.rumbo, a, 1 - MT.exp(-7 * dt)); m.paso += dt * 6; return true; }
    if (m.estado === S.HUYE) { m.estado = S.MUERE; m.muerto = MUERE_S + 1; avisar('ESCAPA', { x: m.x, z: m.z, botin: m.botin }); return true; }
    m.estado = S.ROBA; m.paso += dt * 6; m.golpe -= dt; if (mina) mina.ladrones = 0.3;
    if (m.golpe <= 0) { m.golpe = E.cada; m.embiste = 1; const quita = Math.min(Math.floor(est.oro), E.roba.base + E.roba.crece * est.oleada); if (quita > 0) { est.oro -= quita; est.robado += quita; m.botin += quita; avisar('ROBO', { x: m.x, z: m.z, cuanto: quita }); } if (++m.robos >= E.roba.golpes) m.estado = S.HUYE; }
    return true;
  }
  /** La reina alterna dos poderes: llamar refuerzos y rugir, que apaga un rato las torres cercanas. */
  function reinar(m, J, dt) {
    if ((m.poder -= dt) > 0) return; m.poder = J.cada; m.ruge = !m.ruge; m.embiste = 1;
    if (m.ruge) { let n = 0; for (const p of pads) if (p.tipo === TIPO.TORRE && p.nivel && MT.hypot(p.ex - m.x, p.ez - m.z) < J.ruge) { p.apagada = J.apaga; n++; } return avisar('RUGE', { x: m.x, z: m.z, r: J.ruge, n }); }
    for (let i = 0; i < J.llama; i++) { const q = sale('SOLDADO', m.ruta); q.s = Math.max(0, m.s - 0.6 - i * 0.35); const u = enRuta(m.ruta, q.s); q.x = u.x; q.z = u.z; } avisar('REFUERZO', { x: m.x, z: m.z });
  }
  function moverEnemigos(dt) {
    for (const p of pads) p.ladrones = Math.max(0, p.ladrones - dt);
    for (const m of enemigos) {
      const E = ENEMIGOS[m.tipo]; m.destello = Math.max(0, m.destello - dt * 7); m.embiste = Math.max(0, m.embiste - dt * 3.5); m.frio = Math.max(0, m.frio - (resp === 'TERMICA' ? dt * 2 : dt)); m.quieto = Math.max(0, m.quieto - dt); if (m.veneno > 0 && m.estado !== DE_ENEMIGO.MUERE) { m.veneno -= dt; if ((m.pica = (m.pica || 0) - dt) <= 0) { m.pica = 0.5; herir(m, m.ponzona * 0.5, { de: 'VENENO' }); } if (m.veneno <= 0) m.ponzona = 0; }
      if (m.estado === DE_ENEMIGO.MUERE) { m.muerto += dt; continue; }
      if (bando) { tropa.pasa(m, E, dt); if (m.estado === DE_ENEMIGO.MUERE) continue; }
      if (est.mutaciones.length && muta('cura') && m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + m.maxHp * muta('cura') * dt * (E.jefe ? 0.3 : 1));
      if (m.fijo) { m.paso += dt; continue; } if (E.jefe) { if (m.tipo === 'JEFE') reinar(m, E.jefe, dt); else jefes.mandar(m, E.jefe, dt); }
      if (m.quieto > 0) { const p = m.x, q = enRuta(m.ruta, m.s); if (!m.libre && (!E.roba || m.estado === DE_ENEMIGO.MARCHA)) { m.x += (q.x - q.tz * m.lat - p) * Math.min(1, dt * 10); m.z += (q.z + q.tx * m.lat - m.z) * Math.min(1, dt * 10); } m.anda *= 0.9; continue; }
      if (bando && tropa.mueve(m, E, dt)) continue;
      if (E.roba && robar(m, E, dt)) continue;
      if (m.cruza) { const q = enRuta(m.cruza.ruta, m.cruza.s); m.libre = true; if (andar(m, q, 0.3, dt)) continue; m.ruta = m.cruza.ruta; m.s = m.cruza.s; m.lat = 0; m.libre = false; m.cruza = null; }
      if (m.aCamino) { estrella.alLibrar(m); if (m.libre) continue; m.aCamino = false; }
      if (m.objetivo >= 0 && m.s > largo[m.ruta] * 0.18) { const p = pads[m.objetivo]; if (!p.nivel || p.estado === DE_PAD.ROTO) { m.objetivo = -1; m.aCamino = m.libre; } else { m.libre = true; m.estado = DE_ENEMIGO.MARCHA; if (andar(m, { x: p.ex, z: p.ez }, 1.5, dt)) continue; p.apagada = Math.max(p.apagada, 10); avisar('MUERDE', { x: p.ex, z: p.ez, pad: p.id }); m.objetivo = -1; m.aCamino = true; m.embiste = 1; } continue; }
      if (m.marcado && estrella.perseguir(m, dt)) continue;
      let muro = null, hasta = largo[m.ruta] - Math.max(0, EDIFICIOS.CASTILLO.radio + E.alcance - faltaFin[m.ruta]); if (!E.vuela && !m.hondo) for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && p.cruces[m.ruta] != null) { const h = p.cruces[m.ruta] - 0.35 - E.alcance; if (p.cruces[m.ruta] > m.s && h < hasta) { hasta = h; muro = p; } }
      const parada = hasta - m.cola;
      if (m.s >= parada) {
        m.estado = DE_ENEMIGO.ATACA; const pega = muro && muro.nivel > 1 && muro.rama === 'PEGA'; m.debil = muro ? (pega ? RAMAS.BARRERA.PEGA.debil : DEBIL) : 0; if (pega) m.frio = Math.max(m.frio, RAMAS.BARRERA.PEGA.frio); m.golpe -= dt * (pega ? 0.8 : 1); m.anda += (0 - m.anda) * Math.min(1, dt * 9);
        if (m.golpe <= 0) {
          m.golpe = E.cada; m.embiste = 1; m.terco += E.cada; const furia = 1 + FURIA.crece * Math.max(0, m.terco - FURIA.tras), propio = bando ? tropa.golpea(m, E, muro) : 1, dano = m.dano * furia * propio; if (!propio) continue;
          if (E.area) { avisar('PISOTON', { x: m.x, z: m.z, r: E.area }); for (const p of pads) if (p !== muro && p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && MT.hypot(p.x - m.x, p.z - m.z) < E.area) danarBarrera(p, dano * 0.5, true); for (const j of vivos()) if (lejos(m, j) < E.area && j.aturdido <= 0) { const a = MT.atan2(j.x - m.x, j.z - m.z); j.vx = MT.sin(a) * 13; j.vz = MT.cos(a) * 13; j.aturdido = 0.5; avisar('EMPUJON', { x: j.x, z: j.z, j: j.n }); lastimar(j, 34); } }
          if (muro) { danarBarrera(muro, dano * (muta('muro') || 1), E.empuja); herir(m, val(EDIFICIOS.BARRERA.espinas, muro.nivel, SIN_TOPE.espinas), { de: 'ESPINAS' }); } else { const pasa = estrella.parar(trasAmparo(castillo, m.dano)); castillo.hp -= pasa; est.dano += pasa; est.golpes[m.ruta] += m.dano; est.herida += pasa; est.peor = Math.min(est.peor, Math.max(0, castillo.hp) / castillo.maxHp); castillo.sacude = 1; avisar('GOLPE_CASTILLO', { x: m.x, z: m.z, dano: m.dano }); if (castillo.hp <= 0) { castillo.hp = 0; est.fase = FASE.PERDIDO; mente?.alCaer(); avisar('PIERDE'); } }
        }
      } else { m.estado = DE_ENEMIGO.MARCHA; m.terco = 0; m.debil = 0; const v = m.vel * (m.frio > 0 ? 0.55 : 1) * terreno.lento(m) * (bando ? tropa.prisa(m, E, parada) : 1); m.s = Math.min(parada, m.s + v * dt); m.anda += (1 - m.anda) * Math.min(1, dt * 6); const antes = Math.floor(m.paso / Math.PI); m.paso += v * dt * (pesado(m.tipo) ? 2.0 : m.tipo === 'BRUTO' ? 3.4 : 5.2); if (pesado(m.tipo) && Math.floor(m.paso / Math.PI) !== antes) avisar('PASO_GIGANTE', { x: m.x, z: m.z }); m.golpe = Math.min(m.golpe, 0.35); }
      const p = enRuta(m.ruta, m.s); m.x = p.x - p.tz * m.lat; m.z = p.z + p.tx * m.lat; m.rumbo = girar(m.rumbo, MT.atan2(p.tx, p.tz), 1 - MT.exp(-7 * dt));
    }
    for (let i = 0; i < enemigos.length; i++) for (let k = i + 1; k < enemigos.length; k++) { // se apartan de lado sin salirse del camino
      const a = enemigos[i], b = enemigos[k]; if (a.ruta !== b.ruta || a.libre || b.libre || a.sigue || b.sigue || a.pegado || b.pegado || Math.abs(a.s - b.s) > 1.6 || a.estado === DE_ENEMIGO.MUERE || b.estado === DE_ENEMIGO.MUERE) continue; const d = lejos(a, b), m = (a.radio + b.radio) * 0.85; if (d >= m) continue;
      const e = (m - d) * Math.min(1, dt * 5), lado = a.lat === b.lat ? 1 : Math.sign(a.lat - b.lat), pa = a.radio > b.radio * 1.3 ? 0.05 : 0.5, pb = b.radio > a.radio * 1.3 ? 0.05 : 0.5, cabe = def.ancho - 0.25; a.lat = Math.max(-cabe, Math.min(cabe, a.lat + lado * e * pa)); b.lat = Math.max(-cabe, Math.min(cabe, b.lat - lado * e * pb));
    }
    for (let i = enemigos.length - 1; i >= 0; i--) if (enemigos[i].estado === DE_ENEMIGO.MUERE && enemigos[i].muerto > MUERE_S) enemigos.splice(i, 1);
  }
  /** Anda en línea recta hasta `fin`, rodeando edificios. Devuelve false al llegar. */
  function andar(m, fin, para, dt, brio = 1) { const d = MT.hypot(fin.x - m.x, fin.z - m.z); if (d <= para) return false; const a = MT.atan2(fin.x - m.x, fin.z - m.z), v = Math.min(d, m.vel * brio * (m.frio > 0 ? 0.55 : 1) * dt); m.x += MT.sin(a) * v; m.z += MT.cos(a) * v; m.anda += (1 - m.anda) * Math.min(1, dt * 6); m.paso += m.vel * dt * (m.tipo === 'BRUTO' ? 3.4 : 5.2); m.rumbo = girar(m.rumbo, a, 1 - MT.exp(-7 * dt)); if (!ENEMIGOS[m.tipo].vuela && d > para + 0.6) topar(m, 0.3, true); return true; }
  function empujar(j, de, fuerza) { const a = MT.atan2(j.x - de.x, j.z - de.z); j.vx = MT.sin(a) * fuerza; j.vz = MT.cos(a) * fuerza; j.aturdido = 0.35; avisar('EMPUJON', { x: j.x, z: j.z, j: j.n }); }
  const faltaFin = rutas.map((L) => lejos(L[L.length - 1], castillo)); // a qué distancia del castillo acaba cada camino
  function moverTiros(dt) {
    for (let i = tiros.length - 1; i >= 0; i--) {
      const f = tiros[i], m = enemigos.find((e) => e.id === f.meta && e.estado !== DE_ENEMIGO.MUERE); f.vida -= dt; if (!m || f.vida <= 0) { tiros.splice(i, 1); continue; }
      const y = 0.45 * m.tam + (ENEMIGOS[m.tipo].alto || 0), dx = m.x - f.x, dy = y - f.y, dz = m.z - f.z, d = MT.hypot(dx, dy, dz), v = f.vel * dt;
      if (d <= v + 0.15) {
        tiros.splice(i, 1); herir(m, f.dano, f); if (f.fusion) fusiones.alDar(pads[f.pad], m, f); const r = RAMAS.TORRE[f.rama]; if (r?.veneno) { m.veneno = r.veneno; m.ponzona = Math.max(m.ponzona || 0, f.dano * 0.75); } if (r?.tira && est.t > (m.tirado || 0) && !ENEMIGOS[m.tipo].pesado && !ENEMIGOS[m.tipo].jefe && !ENEMIGOS[m.tipo].pieza) { m.tirado = est.t + 1.6; m.s = Math.max(0, m.s - r.tira); avisar('TIRA', { x: m.x, z: m.z, a: [pads[f.pad].x, pads[f.pad].z] }); } if (!r?.resto) continue; const otros = enemigos.filter((o) => o !== m && o.estado !== DE_ENEMIGO.MUERE).map((o) => [lejos(o, m) - o.radio * 0.5, o]).sort((a, b) => a[0] - b[0]);
        if (r.area) { const R2 = r.area * (1 + mas('METRALLA')); for (const [k, o] of otros) if (k < R2) herir(o, f.dano * r.resto, f); avisar('ESTALLA', { x: m.x, z: m.z, r: R2 }); }
        else { const van = otros.filter(([k]) => k < 3.4).slice(0, r.salta + mas('CADENA')).map(([, o]) => o); if (van.length) avisar('SALTA', { puntos: [m, ...van].map((o) => [o.x, 0.45 * o.tam + (ENEMIGOS[o.tipo].alto || 0), o.z]) }); for (const o of van) herir(o, f.dano * r.resto, f); }
      } else { f.dx = dx / d; f.dy = dy / d; f.dz = dz / d; f.x += f.dx * v; f.y += f.dy * v; f.z += f.dz * v; }
    }
  }
  function moverSueltos(dt) { // las monedas que dejan caer; al acabar la oleada vuelan solas
    for (let i = sueltos.length - 1; i >= 0; i--) {
      const c = sueltos[i]; c.t += dt; if (!c.va) { c.vy -= 14 * dt; c.y += c.vy * dt; if (c.y < 0.16) { c.y = 0.16; c.vy = Math.abs(c.vy) > 1 ? -c.vy * 0.4 : 0; } }
      const quien = cercano(c), d = lejos(c, quien); if (!c.va && c.t > SUELTO_S && (d < JUGADOR.iman || est.fase !== FASE.OLEADA || c.t > 14)) c.va = true;
      if (c.va) { c.v = (c.v || 3) + 26 * dt; const k = Math.min(1, c.v * dt / Math.max(d, 0.01)); c.x += (quien.x - c.x) * k; c.z += (quien.z - c.z) * k; c.y += (0.7 - c.y) * Math.min(1, dt * 8); if (d < 0.45) { ganar(MONEDA.ORO, c.cuanto, c.x, c.z, 'SUELTO', quien); sueltos.splice(i, 1); } }
    }
  }

  function esconderTesoros(n) {
    const vale = 1 + TESORO.crece * est.oleada; for (let i = 0, vueltas = 0; i < n && tesoros.length < TESORO.max && vueltas < 300; vueltas++) {
      const a = azar.botin() * Math.PI * 2, r = (costa(a) - 2.2) * Math.sqrt(azar.botin()), x = MT.sin(a) * r, z = MT.cos(a) * r; if (MT.hypot(x - jugador.x, z - jugador.z) < 4 || aCamino(mapa, x, z) < 0.7 || tesoros.some((q) => MT.hypot(q.x - x, q.z - z) < 4)) continue;
      const que = i % 3 === 2 ? MONEDA.COMIDA : MONEDA.ORO; tesoros.push({ id: ++ids, x, z, que, cuanto: Math.round(TESORO[que] * vale), t: 0 }); i++;
    }
  }
  function dejarPoder() { // tras cada oleada, uno que ayuda un rato y no es oro
    for (const q of tesoros) if (q.que === 'poder') return; for (let v = 0; v < 200; v++) { const a = azar.botin() * Math.PI * 2, r = (costa(a) - 3) * Math.sqrt(azar.botin()), x = MT.sin(a) * r, z = MT.cos(a) * r; if (MT.hypot(x - jugador.x, z - jugador.z) < 5 || aCamino(mapa, x, z) < 0.7 || tesoros.some((q) => MT.hypot(q.x - x, q.z - z) < 3)) continue; const cual = castillo.hp < castillo.maxHp * 0.7 ? 'CURA' : azar.botin() < 0.55 ? 'RAYO' : 'BOTAS'; tesoros.push({ id: ++ids, x, z, que: 'poder', cual, cuanto: 0, t: 0 }); return; }
  }
  function recogerTesoros(dt) {
    for (let i = tesoros.length - 1; i >= 0; i--) {
      const q = tesoros[i]; q.t += dt; if (q.dura && q.t > q.dura) { tesoros.splice(i, 1); continue; } const j = cercano(q); if (j.caido || lejos(q, j) >= TESORO.iman) continue; tesoros.splice(i, 1);
      if (q.que === 'cristal') { ganar(MONEDA.ORO, q.cuanto, q.x, q.z, 'TESORO', j); j.pulso = Math.max(0, j.pulso - 3); } else if (q.que !== 'poder') ganar(q.que, q.cuanto, q.x, q.z, 'TESORO', j); else if (q.cual === 'CURA') { castillo.hp = Math.min(castillo.maxHp, castillo.hp + castillo.maxHp * PODER.CURA.cura); for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO) p.hp = p.maxHp; } else est[q.cual.toLowerCase()] = PODER[q.cual].dura; avisar('TESORO', q);
    }
  }

  // ------------------------------------------------------------------ oleadas
  const total = () => def.oleadas.length, gruposDe = (n) => (est.mente?.orden?.n === n ? est.mente.orden.plan : plan[n - 1]) || { estilo: null, grupos: oleadaSinFin(n, rutas.length) };
  /** Quién sale en esa oleada, cuándo y por dónde. Lo usan el anuncio y la oleada: no pueden decir cosas distintas. */
  function filasDe(n) { const L = [], N = def.rutas.length; for (const [tipo, c, cada, desde = 0, ruta = -1] of (especial?.reto===2?[['JEFE',1,1]]:gruposDe(n).grupos)) for (let i = 0; i < c; i++) L.push({ t: desde + i * cada, tipo, ruta: ruta < 0 ? i % N : ruta }); function reforzar(extra) { const de = L.filter((q) => !ENEMIGOS[q.tipo].jefe); de.forEach((q, i) => { if (Math.floor((i + 1) * extra) > Math.floor(i * extra)) L.push({ t: q.t + 0.4, tipo: q.tipo, ruta: (q.ruta + 1) % N }); }); }
    // En las salas nuevas la estrella refuerza la oleada ya ampliada para dos héroes.
    if (amenaza > 1) reforzar(EXTRA_DUO);
    if (est.vs?.tiene && (amenaza <= 1 || escenario.refuerzoParejas === 1)) reforzar(VERSUS.extra);
    L.sort((a, b) => a.t - b.t); if (est.caminoExtra) L.forEach((q, i) => { if (est.junta ? i % ATAJO.cada === ATAJO.cada - 1 && !pesado(q.tipo) : i % 3 === 2 && !ENEMIGOS[q.tipo].jefe) q.ruta = N; }); return asalto ? asalto.filas(n, L) : L; }
  /** Qué trae la próxima oleada: { n, estilo, tipos: { SOLDADO: 8 }, caminos: [8, 0], nuevos: [tipo] }. */
  function proxima(n = est.oleada + 1) {
    const tipos = {}, caminos = rutas.map(() => 0), vistos = new Set(); for (let k = 1; k < n; k++) for (const g of gruposDe(k).grupos) vistos.add(g[0]);
    for (const q of filasDe(n)) { tipos[q.tipo] = (tipos[q.tipo] || 0) + 1; caminos[q.ruta]++; } return { n, estilo: gruposDe(n).estilo, tipos, caminos, mutaciones: est.sinFin ? mutacionesDe(def, n, dificultad) : [], nuevos: Object.keys(tipos).filter((q) => !vistos.has(q)) };
  }
  /** Todo el estado, a mitad de lo que sea: con esto la partida sigue idéntica en este aparato o en otro. */
  function capturar(tipo = 'CAPTURA') { const { def: _, ...resto } = est; return JSON.parse(JSON.stringify({ v: 2, tipo, indice, semilla, dificultad, inicial, crea, est: resto, castillo, jugadores, mandos, pads, trabajadores, enemigos, tiros, sueltos, tesoros, caidas, torretas, porSalir, entradas, ids, azar: SUERTES.map((k) => azar[k].estado()) })); }
  function restaurar(g) {
    g = JSON.parse(JSON.stringify(g)); Object.assign(est, g.est); Object.assign(castillo, g.castillo); g.jugadores.forEach((q, i) => Object.assign(jugadores[i], q)); g.mandos.forEach((q, i) => Object.assign(mandos[i], q)); g.pads.forEach((q, i) => Object.assign(pads[i] ??= {}, q)); pads.length = g.pads.length;
    for (const [L, de] of [[trabajadores, g.trabajadores], [enemigos, g.enemigos], [tiros, g.tiros], [sueltos, g.sueltos], [tesoros, g.tesoros], [caidas, g.caidas], [torretas, g.torretas]]) L.splice(0, L.length, ...de);
    if (est.caminoExtra && rutas.length === def.rutas.length) sumarRuta(est.caminoExtra);
    porSalir = g.porSalir; entradas = g.entradas; ids = g.ids; SUERTES.forEach((k, i) => azar[k].poner(g.azar[i])); cambiarDureza(g.est.dificultad);
  }
  /** Con `junta`, el camino nuevo sigue por el otro desde ahí: mismas torres, mismas barreras. */
  function sumarRuta(P) {
    const L = trazar(P), J = est.junta; if (J) { const fin = L[L.length - 1].s; for (const q of rutas[J.ruta]) if (q.s > J.s + 0.05) L.push({ x: q.x, z: q.z, s: q.s - J.s + fin }); for (const p of pads) if (p.tipo === TIPO.BARRERA) { const c = p.cruces[J.ruta]; p.cruces[rutas.length] = c != null && c > J.s ? c - J.s + fin : null; } }
    rutas.push(L); largo.push(L[L.length - 1].s); faltaFin.push(lejos(L[L.length - 1], castillo)); }
  const cambiarDureza = (d) => { dificultad = est.dificultad = d; dureza = durezaDe(DUREZA, d); };
  /** Un punto al que volver, entre oleadas. En v2 es la captura entera; en v1, el resumen de siempre. */
  function guardar() { if (V2) return capturar('PUNTO'); const { def: _, ...resto } = est, oro = sueltos.reduce((a, c) => a + c.cuanto, 0); return JSON.parse(JSON.stringify({ v: 1, indice, semilla, dificultad, est: { ...resto, oro: est.oro + oro + pads.reduce((a, p) => a + (EDIFICIOS[p.tipo].moneda === MONEDA.ORO ? p.pagado : 0), 0) }, castillo, pads: pads.map((p) => ({ ...p, pagado: 0, encima: 0, pagando: false })), trabajadores, tesoros, jugador: { x: jugador.x, z: jugador.z }, ids })); }
  const EXTRA_DUO = 0.6, reparte = amenaza > 1 ? amenaza / (1 + EXTRA_DUO) : 1, W = { xibalba: escenario?.xibalba === 1, atajos: !!escenario?.camino, est, def, castillo, pads, enemigos, trabajadores, tesoros, jugadores, rutas, largo, azar, mapa, avisar, ganar, gastar, saldo, herir, enRuta, lejos, andar, empujar, lastimar, torreDe, danoDeChispa, vidaBarrera, sale, vivos, cercano, danarBarrera, fuerzaDe, faltaRama, pesado, cartaDeRegalo, DE_ENEMIGO, id: () => ++ids, jugando: () => est.fase === FASE.ESPERA || est.fase === FASE.OLEADA, castilloCerca: (q) => lejos(q, castillo) < 1.2, sacar, tirar: (q) => tiros.push({ id: ++ids, critico: false, frio: 0, vida: 1.4, ...q }), abrirRuta: (P) => { sumarRuta(P); est.golpes.push(0); }, desviar: () => porSalir.forEach((q, i) => { if (i % 3 === 2 && !ENEMIGOS[q.tipo].jefe) q.ruta = def.rutas.length; }) };
  const estrella = W.estrella = crearEstrella(W), fusiones = W.fusiones = crearFusiones(W), terreno = W.terreno = crearTerreno(W), jefes = W.jefes = crearJefes(W), tropa = W.tropa = crearTropa(W), mente = W.mente = bando && escenario.mente ? crearMente(W, { escenario, plan, semilla, indice, total }) : null, asalto = W.asalto = bando && escenario.asalto ? crearAsalto(Object.assign(W, { jefe: escenario.jefe }), { k: escenario.asalto, total }) : null, versus = W.versus = VS ? crearVersus(W) : null;
  /** Lo que da y lo que quita la oferta elegida, al empezar. */
  function abrirOferta() {
    est.oro += ofe.oro && escenario.elegida !== 'CARAVANA' ? ofe.oro : 0; if (ofe.refugio) castillo.hp = castillo.maxHp = vidaRefugio(); const f = Math.min(escenario?.flanco || 0, rutas.length - 1);
    if (escenario?.elegida === 'GUARDIA') { const ve = (p) => rutas[f].filter((q) => MT.hypot(q.x - p.ex, q.z - p.ez) < 5.6).length, p = pads.filter((q) => q.tipo === TIPO.TORRE).sort((a, b) => ve(b) - ve(a))[0]; Object.assign(p, { nivel: ofe.nivel, estado: DE_PAD.COMPLETO, prestada: true, hp: ofe.vida, maxHp: ofe.vida, nace: 0 }); }
    if (escenario?.elegida === 'VETA') { const p = pads.find((q) => q.veta); if (p) { p.nivel = 1; p.estado = DE_PAD.EN_PIE; p.pila = 2; } } if (escenario?.elegida === 'CONSTRUCTOR') for (let i = 0; i < ofe.gente; i++) contratar(castillo.x + 2.4 + i * 0.7, castillo.z + 2);
    if (escenario?.elegida === 'BARRICADA') { const p = pads.find((q) => q.tipo === TIPO.BARRERA && q.cruces[f] != null); if (p) { p.nivel = 1; p.maxHp = vidaBarrera(p); p.hp = p.maxHp; p.estado = DE_PAD.EN_PIE; } }
  }
  /** La caravana, los rayos del norte y las interferencias: lo que va por su cuenta durante el combate. */
  function andarEscenario(dt) {
    est.oroMax = Math.max(est.oroMax, est.oro); if (lejos(jugador, castillo) < 5.5) est.casa += dt; const c = est.caravana;
    if (c) { const q = enRuta(c.ruta, c.s), guarda = vivos().some((j) => lejos(j, q) < 3.6); c.s += 1.25 * dt; c.x = q.x; c.z = q.z; c.rumbo = MT.atan2(q.tx, q.tz); for (const m of enemigos) if (m.estado !== DE_ENEMIGO.MUERE && lejos(m, q) < 1.5) c.hp -= Math.max(3, ENEMIGOS[m.tipo].dano) * (guarda ? 0.35 : 0.8) * dt; if (c.hp <= 0) { est.caravana = null; est.hechos.push([est.oleada, 'CARAVANA', 'PERDIDA']); avisar('CARAVANA', { x: q.x, z: q.z, llega: false }); } else if (c.s > largo[c.ruta] - 2) { est.caravana = null; est.hechos.push([est.oleada, 'CARAVANA', 'LLEGA']); for (let i = 0; i < ofe.gente && trabajadores.length < def.topeTrabajadores; i++) contratar(q.x + i * 0.6, q.z + 0.5); ganar(MONEDA.ORO, ofe.oro, q.x, q.z, 'PREMIO'); avisar('CARAVANA', { x: q.x, z: q.z, llega: true }); } }
    if (est.fase !== FASE.OLEADA) return; if (escenario?.elegida === 'TORMENTA' && (est.truena = (est.truena ?? 4) - dt) <= 0) { est.truena = ofe.cada; const L = enemigos.filter((m) => m.estado !== DE_ENEMIGO.MUERE && m.z < castillo.z - 5); for (let i = 0; i < 3 && L.length; i++) { const m = L.splice(Math.floor(azar.suceso() * L.length), 1)[0]; avisar('TRUENO', { x: m.x, z: m.z }); for (const p of pads) if (p.tipo === TIPO.TORRE && p.nivel && MT.hypot(p.ex - m.x, p.ez - m.z) < 2.6) p.apagada = Math.max(p.apagada, ofe.apaga); m.quieto = Math.max(m.quieto, 0.5); herir(m, ofe.dano * fuerzaDe(est.oleada), { de: 'METEORO' }); } }
    if (resp === 'INTERFERENCIA' && (est.zumba = (est.zumba ?? 9) - dt) <= 0) { est.zumba = 18; const p = pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel).sort((a, b) => b.nivel - a.nivel || a.id - b.id)[0]; if (p) { p.apagada = 3; avisar('INTERFIERE', { x: p.ex, z: p.ez, pad: p.id }); } }
  }
  if (VS && !guardado) { est.vs = nuevoVersus(); est.estrella.en = 'PERDIDA'; }
  if (guardado && V2) restaurar(guardado); else if (guardado) { const g = JSON.parse(JSON.stringify(guardado)); Object.assign(est, { menor: dificultad }, g.est, { v: 1, equipo: est.equipo, dificultad, fase: FASE.ESPERA, reloj: def.espera }); Object.assign(castillo, g.castillo); g.pads.forEach((p, i) => Object.assign(pads[i], p)); trabajadores.push(...g.trabajadores); tesoros.push(...g.tesoros); Object.assign(jugador, g.jugador); ids = g.ids; } else { if (escenario) abrirOferta();
    if (inicio) {
      const antes = avisos.length;
      desplegar(inicio,{est,pads,trabajadores,def,castillo,jugador,contratar,terminar,enRuta,largo,roto:DE_PAD.ROTO});
      avisos.length = antes;
    }
    esconderTesoros(def.tesoros); }
  function empezarOleada(adelantada) {
    if (est.fase !== FASE.ESPERA || est.cartas) return false; if (adelantada) { const premio = Math.ceil(est.reloj * 1.2); if (premio > 0) ganar(MONEDA.ORO, premio, jugador.x, jugador.z, 'ADELANTO'); }
    est.herida = 0; est.fase = FASE.OLEADA; est.reloj = 0; porSalir = []; if (asalto && !est.oleada) asalto.plantar(); lanzar(); asalto?.apunta(); return true;
  }
  /** Pone en marcha la siguiente oleada, encima de lo que haya. */
  function lanzar() {
    est.oleada++; const n = est.oleada, L = filasDe(n), v = est.reloj; est.mutaciones = est.sinFin ? mutacionesDe(def, n, dificultad) : []; for (const q of L) { q.t += v; q.n = n; }
    if (V2) { // los marcados salen de la tropa de a pie, hacia la mitad
      const C = CIVILIZACIONES[bando], pie = L.filter((q) => q.tipo === 'SOLDADO' || q.tipo === 'BRUTO' || (C && (q.tipo === C.raso || q.tipo === C.fuerte))), k = Math.min(estrella.marcados(n), pie.length); for (let i = 0; i < k; i++) pie[Math.floor(pie.length * (0.35 + 0.4 * i / k))].marcado = true; if (est.estrella.en === 'PAD' && pads[est.estrella.pad].tipo === TIPO.MINA) L.push({ t: v + 5, tipo: 'LADRON', ruta: 0, n });
      const manda = resp === 'SABOTEADORES' && n === 2 ? pads.filter((p) => p.tipo === TIPO.MINA && p.nivel)[0] : resp === 'INCURSION' && n === 3 ? pads.filter((p) => p.nivel && p.tipo !== TIPO.BARRERA && p.tipo !== TIPO.CASTILLO).sort((a, b) => lejos(b, castillo) - lejos(a, castillo))[0] : null; if (manda) for (let i = 0; i < 2; i++) L.push({ t: v + 4 + i, tipo: 'BRUTO', ruta: 0, n, objetivo: manda.id });
      if (!VS || est.vs.tiene) estrella.alEmpezar(); versus?.alEmpezar(); terreno.alEmpezar(n); mente?.alEmpezar(n); if (bando) { let k = 0; for (const q of L) if (ENEMIGOS[q.tipo].desembarca && k++ % 5 > 1) q.nave = true; } if (n === 1 && escenario?.elegida === 'CARAVANA') { est.caravana = { ruta: escenario.flanco, s: 1.5, hp: ofe.vida, maxHp: ofe.vida, x: 0, z: 0, rumbo: 0 }; avisar('SALE_CARAVANA', {}); }
    }
    porSalir.push(...L); porSalir.sort((a, b) => a.t - b.t); est.deOleada = porSalir.length; avisar('OLEADA', { n, ultima: !est.sinFin && n === total(), jefe: L.find((q) => ENEMIGOS[q.tipo].jefe)?.tipo || null });
  }
  /** Lo que se juega en «Doble o nada». Los escenarios sin `apuesta` son los de antes: se quedan igual para que sus repeticiones salgan idénticas. */
  const apuesta = () => { const suma = 60 + (est.oleada * 2 + 1) * 16; return escenario?.apuesta ? { premio: suma * DOBLE.premio, tope: Math.round(castillo.maxHp * DOBLE.tope) } : { premio: Math.round(suma * 1.7), tope: Math.round(castillo.maxHp * 0.1) }; };
  /** «Doble o nada»: la siguiente llega ya, encima de esta. Si el refugio casi no sufre, premio doble y otra carta; si no, las dos se quedan sin premio. */
  const puedeDoblar = () => V2 && !VS && !asalto && est.fase === FASE.OLEADA && !est.doble && est.reloj > 2 && (est.sinFin || est.oleada + 1 < total()) && !est.trato && !enemigos.some((m) => ENEMIGOS[m.tipo].jefe) && (!escenario?.apuesta || (!porSalir.length && enemigos.length <= DOBLE.quedan && castillo.hp >= castillo.maxHp * DOBLE.vida));
  function doblar() { if (!puedeDoblar()) return false; const A = apuesta(); est.doble = { desde: est.oleada, dano: est.dano, tope: A.tope, premio: A.premio }; if (escenario?.apuesta) for (const j of jugadores) j.pulso = j.meteoro = 0; lanzar(); avisar('DOBLE', { premio: est.doble.premio }); return true; }
  /** Saca a uno de la lista de la oleada. */
  function sacar(q) { const m = sale(q.tipo, q.ruta, q.n); if (q.marcado) { m.marcado = true; m.hp *= 1.4; m.maxHp *= 1.4; } if (q.objetivo != null) m.objetivo = q.objetivo; asalto?.sale(m, q); return m; }
  function llevarOleadas(dt) {
    if (est.fase === FASE.ESPERA) { if (est.cartas || VS) return; est.reloj -= dt; if (est.reloj <= 0) empezarOleada(false); }
    else if (est.fase === FASE.OLEADA) {
      est.reloj += dt; while (porSalir.length && porSalir[0].t <= est.reloj) { const q = porSalir.shift(); if (bando && ENEMIGOS[q.tipo].desembarca && !q.marcado && q.nave) tropa.desembarcar(q); else sacar(q); }
      if (asalto) { const vacio = !porSalir.length && !asalto.quedan() && !est.naves?.length; if (asalto.sigue(vacio)) { const n = est.oleada; ganar(MONEDA.ORO, 30 + n * 16, jugador.x, jugador.z, 'PREMIO'); if (est.cerradas > 0 && --est.cerradas === 0) avisar('ABREN', {}); terreno.alAcabar(); esconderTesoros(def.tesoros); dejarPoder(); mente?.alAcabar(n); if (def.cartas) sacarCartas(); avisar('ETAPA', { n: n + 1 }); lanzar(); asalto.apunta(); return; } if (asalto.k === 'CONQUISTA' && asalto.gana() && porSalir.length) porSalir.length = 0; }
      if (!porSalir.length && !(asalto ? asalto.quedan() : enemigos.length) && !est.naves?.length) { const D = est.doble, bien = !D || est.dano - D.dano <= D.tope, premio = D ? (bien ? D.premio : 0) : 30 + est.oleada * 16; if (premio) ganar(MONEDA.ORO, premio, jugador.x, jugador.z, 'PREMIO'); if (D) { est.doble = null; if (bien) est.dobles++; est.cartasPend = bien ? 2 : 1; avisar('FIN_DOBLE', { bien, premio }); } if (est.cerradas > 0 && (est.cerradas = Math.max(0, est.cerradas - (D ? 2 : 1))) === 0) avisar('ABREN', {}); if (V2) terreno.alAcabar(); est.zonas.length = 0; est.trato = null; if (est.caravana) { est.caravana.s = largo[est.caravana.ruta] - 1; } esconderTesoros(def.tesoros); dejarPoder(); if (!est.sinFin && !VS && (asalto ? asalto.gana() : est.oleada >= total())) { est.fase = FASE.GANADO; mente?.alAcabar(est.oleada, true); avisar('GANA_NIVEL'); } else { est.fase = FASE.ESPERA; est.reloj = def.espera + (est.sinFin ? SIN_TOPE.espera : 0) + (D && escenario?.apuesta ? DOBLE.descanso : 0); if (def.cartas) sacarCartas(); if (afinado >= 2 && !est.sinFin) { const A = aprieto(), r = est.racha || 1; est.racha = est.herida <= 0 ? Math.min(A.tope, r + A.racha) : 1 + (r - 1) / 2; } if (est.sinFin) { const h = est.herida / castillo.maxHp; est.presion = Math.min(PRESION.max, est.presion * DIFICULTAD[dificultad].aprieta * (h <= 0 ? PRESION.sube : h < 0.25 ? PRESION.leve : PRESION.baja)); est.mutaciones = []; sacarCartas(); } if (def.flanco && !est.sinFin && est.oleada + 1 === def.flanco.desde) avisar('FLANCO'); mente?.alAcabar(est.oleada); avisar('FIN_OLEADA', { n: est.oleada }); } }
    }
  }
  // ------------------------------------------------------------------ órdenes: la única forma de tocar una partida que se pueda repetir
  const cola = [], registro = V2 && previo.length >= est.ordenes ? previo.slice(0, est.ordenes) : [], entero = V2 && registro.length === est.ordenes;
  const HACER = {
    MUEVE: (j, [x, z]) => { mandos[j.n].x = x / 16; mandos[j.n].z = z / 16; }, PULSO: (j) => pulso(j), HABILIDAD: (j) => meteoro(j), RAMA: (j, [id, rama]) => j.eligiendo === id && elegirRama(id, rama), CARTA: (_, [i]) => tomar(i),
    ADELANTA: () => !VS && empezarOleada(true), PRISA: (_, [r]) => { est.prisa = r / 10; }, DIFICULTAD: (_, [d]) => yo.cambiarDificultad(d), SIN_FIN: () => est.fase === FASE.GANADO && yo.seguirSinFin(),
    APORTA: (j, [n]) => { const x = Math.min(n, Math.floor(j.oro)); if (!DUO || x <= 0) return; j.oro -= x; est.oro += x; avisar('APORTA', { j: j.n, cuanto: x }); }, DA: (j, [n]) => { const x = Math.min(n, Math.floor(j.oro)), o = jugadores[1 - j.n]; if (!DUO || x <= 0) return; j.oro -= x; o.oro += x; avisar('DA', { j: j.n, cuanto: x, x: o.x, z: o.z }); },
    ESTRELLA: (j) => estrella.usar(j), VENDER: (j, [id]) => vender(j, id), MUDAR: (j, [de, a]) => mudar(j, de, a), FUSION: (j, [a, b, r]) => fusiones.fundir(j, a, b, r), DOBLE: () => doblar(), GASTO: (_, [id]) => { const p = pads[id]; if (p?.fusion === 'CANON_ORO') p.gasta = !p.gasta; }, TRATO: (_, [k]) => jefes.tratar(!!k),
    ENVIA: (j, [k]) => versus?.enviar(j, k), SABOTAJE: (_, [k]) => versus?.recibir(k), POSESION: (_, [k]) => versus?.poseer(!!k), AUSENTE: (j, [k]) => { if (!DUO) return; if (!k) { delete j.ausente; return; } j.ausente = 1; j.eligiendo = -1; mandos[j.n].x = mandos[j.n].z = 0; }, LANZA: () => { if (!VS || !W.jugando()) return; if (est.cartas) tomar(0); if (est.fase === FASE.ESPERA) empezarOleada(false); else lanzar(); }, FIN: (_, [k]) => { if (!VS || !W.jugando()) return; est.fase = k ? FASE.GANADO : FASE.PERDIDO; avisar(k ? 'GANA_NIVEL' : 'PIERDE'); },
    SENAL: (j, [k]) => avisar('SENAL', { j: j.n, k, x: j.x, z: j.z }),
  };
  /** Pide algo: [tipo, ...datos]. Se hace al empezar el siguiente paso, en orden de llegada. Devuelve false si no tiene sentido. */
  function ordenar(tipo, datos = [], n = 0) { if (!ORDENES[tipo]?.(datos) || !HACER[tipo] || !jugadores[n]) return false; cola.push([n, tipo, datos]); return true; }
  /** Un paso exacto de simulación. Todo lo que se dibuja, se graba o se comprueba avanza así. */
  function atender() { for (const [n, tipo, datos] of cola.splice(0)) { registro.push([est.paso, ++est.ordenes, n, tipo, ...datos]); HACER[tipo](jugadores[n], datos); } }
  function dar() { atender(); est.paso++; avanzar(PASO); }
  function avanzar(dt, mando) {
    if (mando) { mandos[0].x = mando.x || 0; mandos[0].z = mando.z || 0; est.prisa = mando.ritmo || 1; } est.t += dt; for (const j of jugadores) { const v = est.suceso && terreno.eclipse() ? dt * VIVO.eclipse.recarga : dt; j.pulso = Math.max(0, j.pulso - v); j.meteoro = Math.max(0, j.meteoro - v); } moverCaidas(dt); if (est.amparo && (est.amparo.t -= dt) <= 0) delete est.amparo; est.rayo = Math.max(0, est.rayo - dt); est.botas = Math.max(0, est.botas - dt); est.festin = Math.max(0, est.festin - dt);
    if (inicio && est.oleada <= 1 && ventaja.recarga < 1) {
      for (const j of jugadores) for (const tipo of ['pulso','meteoro']) j[tipo] = Math.max(0,j[tipo] - dt * (1/ventaja.recarga - 1));
    }
    while (entradas.length && entradas[0][0] < est.t - VENTANA_S) entradas.shift(); est.ritmo = entradas.reduce((a, q) => a + q[1], 0) * 60 / Math.min(VENTANA_S, Math.max(8, est.t)); jugadores.forEach((j) => moverJugador(j, dt, mandos[j.n])); if (est.fase === FASE.PERDIDO) return; cobrarPads(dt); trabajar(dt); moverTrabajadores(dt); moverTiros(dt); moverEnemigos(dt); moverSueltos(dt); if (V2) { estrella.mover(dt); fusiones.mover(dt); terreno.mover(dt); jefes.mover(dt); if (bando) tropa.mover(dt); versus?.mover(dt); andarEscenario(dt); } recogerTesoros(dt); if (est.fase !== FASE.PERDIDO) llevarOleadas(dt);
  }
  // La vista en red usa las mismas colisiones sobre una copia, sin disparar ni cobrar.
  function desplazar(j, dt, mando) {
    let mx = mando.x || 0, mz = mando.z || 0; const l = MT.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (j.aturdido > 0) { j.aturdido -= dt; j.estado = DE_JUGADOR.GOLPEADO; mx *= 0.25; mz *= 0.25; } else j.estado = l > 0.08 ? DE_JUGADOR.CORRE : DE_JUGADOR.QUIETO;
    const k = 1 - MT.exp(-14 * dt); const vel = JUGADOR.vel * (est.equipo.talisman === 'ALAS' ? 1.15 : 1) * (est.botas > 0 ? 1.45 : 1) * (amb.jugador || 1) * (estrella.lleva(j) ? 1.08 : 1); j.vx += (mx * vel - j.vx) * k; j.vz += (mz * vel - j.vz) * k; j.x += j.vx * dt; j.z += j.vz * dt; topar(j, 0.35);
    const v = MT.hypot(j.vx, j.vz) / JUGADOR.vel; j.anda += (Math.min(1, v) - j.anda) * Math.min(1, dt * 12); j.paso += v * dt * 11; j.quieto = v < 0.12 ? j.quieto + dt : 0;
    return v;
  }
  const yo = {
    desplazar,
    esperaDe, ordenar, mudable, huecos, atender, dar, registro, inicial, /** ¿Están todas las órdenes desde el principio? Sin eso no se puede repetir. */ entero: () => entero, capturar, restaurar, saldo, jugadores, mandos, plan, huella: () => MT.huella(capturar()),
    estrella, fusiones, terreno, jefes, tropa, mente, bando, defensas, escenario, puedeDoblar, apuesta, asalto, vivos, enRuta, faltaFin,
    def, est, castillo, jugador, pads, trabajadores, enemigos, tiros, sueltos, tesoros, avisos, rutas, largo, caidas, torretas, regla, pide, maxNivel, pulso, meteoro, faltaRama, elegirRama, torreDe, vidaBarrera, tomar, proxima, guardar, fuerzaDe,
    /** De una a tres, según lo entero que siguió el refugio. Volver a una oleada anterior deja como mucho dos. */
    estrellas: () => Math.min(est.reintento ? 2 : 3, est.peor >= 0.8 ? 3 : est.peor >= 0.4 ? 2 : 1),
    quedan: () => porSalir.length + (est.naves || []).reduce((a, q) => a + q.lleva.length, 0) + enemigos.filter((e) => !e.bandera && e.estado !== DE_ENEMIGO.MUERE).length, totalOleadas: total, adelantar: () => empezarOleada(true),
    /** Cambia la dificultad con la partida en marcha: la notan los que salgan desde ahora. Las estrellas y el récord cuentan para la más baja que se haya usado. */
    cambiarDificultad(d) { const L = Object.keys(DIFICULTAD); if (!L.includes(d)) return; if (L.indexOf(d) < L.indexOf(est.menor)) est.menor = d; cambiarDureza(d); },
    seguirSinFin() { est.sinFin = true; est.fase = FASE.ESPERA; est.reloj = def.espera; sacarCartas(); },
    avanzar,
  }; return yo;
}
