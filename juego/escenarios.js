import { valida } from './esquemas.js';
import { ESQUEMA_INICIO } from './preparativos.js';
// El pronóstico: qué cambia en cada partida del viaje antes de gastar nada. Una semilla da siempre el mismo escenario; lo que se enseña es lo que se juega.
import { otroMapa, TRAZADOS } from './viaje.js';
import { ASALTOS, asaltoDe, asaltoPara } from './asaltos.js';
import * as MT from '../motor/comun/mates.js';
import { ENEMIGOS, TIPO, sortearOleadas } from './niveles.js';
import { CIVILIZACIONES, bandoDe, jefeDe, RECETA } from './civilizaciones.js';
import { menteValida } from './nemesis.js';
const de = (def, t) => def.pads.filter((p) => p.tipo === t).length;
/** Qué lado de la partida favorece cada oferta: nunca se enseñan dos del mismo. */
export const LADO = Object.freeze({ ECONOMIA: 'Economía', DEFENSA: 'Defensa', CHISPA: 'Chispa' });
export const OFERTAS = Object.freeze({
  PACTO: { nombre: 'Pacto del mercader', lado: 'ECONOMIA', icono: '💰', da: 'Empiezas con 170 de oro más', pide: 'Las minas están cerradas las dos primeras oleadas', dura: 'Abren al terminar la oleada 2', oro: 170, cierra: 2, vale: (d) => de(d, TIPO.MINA) > 0 },
  GUARDIA: { nombre: 'Última guardia', lado: 'DEFENSA', icono: '🗼', da: 'Una torre legendaria prestada en el camino más atacado', pide: 'No se repara: los que pasan cerca la golpean y, si cae, se pierde', dura: 'Hasta que la destruyan', vida: 420, nivel: 4, vale: () => true },
  VETA: { nombre: 'Veta remota', lado: 'ECONOMIA', icono: '⛏️', da: 'Una mina triple ya abierta, lejos del refugio', pide: 'Vienen urracas a por ella en cada oleada', dura: 'Toda la partida', rica: 3, urracas: 1, vale: (d) => d.regla !== 'SECO' && d.regla !== 'PLAGA' },
  TORMENTA: { nombre: 'Tormenta del norte', lado: 'DEFENSA', icono: '⛈️', da: 'Caen rayos sobre los enemigos en la mitad norte', pide: 'Cada rayo apaga 3 segundos las torres que tenga cerca', dura: 'Cada 7 segundos de combate', cada: 7, apaga: 3, dano: 34, vale: (d) => !['TORMENTA', 'LLUVIA'].includes(d.regla) },
  CARAVANA: { nombre: 'Escoltar la caravana', lado: 'CHISPA', icono: '🐪', da: 'Si llega: dos trabajadores y 90 de oro', pide: 'Cruza el camino durante la oleada 1 y los enemigos la golpean', dura: 'Se decide en la primera oleada', vida: 150, gente: 2, oro: 90, vale: () => true },
  CONSTRUCTOR: { nombre: 'Cuadrilla de constructores', lado: 'ECONOMIA', icono: '👷', da: 'Empiezas con dos trabajadores', pide: 'Empiezas con 60 de oro menos', dura: 'Desde el principio', gente: 2, oro: -60, vale: () => true },
  AVENTURERA: { nombre: 'Chispa aventurera', lado: 'CHISPA', icono: '⚡', da: 'Chispa pega un 60 % más y recarga antes', pide: 'Las torres cuestan un 25 % más', dura: 'Toda la partida', chispa: 1.6, recarga: 0.75, torres: 1.25, vale: (d) => d.regla !== 'HEROE' },
  BARRICADA: { nombre: 'Barricadas', lado: 'DEFENSA', icono: '🧱', da: 'Las barreras cuestan la mitad y empiezas con una de nivel 2', pide: 'El refugio tiene un 20 % menos de vida', dura: 'Toda la partida', barreras: 0.5, refugio: 0.8, vale: () => true },
});
export const AMBIENTES = Object.freeze({
  CALMA: { nombre: 'Cielo en calma', texto: 'Nada raro en el aire' }, VIENTO: { nombre: 'Viento de cola', texto: 'Chispa corre un 15 % más; los enemigos, un 8 %', jugador: 1.15, enemigo: 1.08 },
  LUNA: { nombre: 'Luna roja', texto: 'Corren un 10 % más, pero sueltan un 30 % más de oro', enemigo: 1.1, botin: 1.3 }, COSECHA: { nombre: 'Gran cosecha', texto: 'Las granjas dan el doble; las minas, un 12 % menos', granja: 2, mina: 0.88, vale: (d) => de(d, TIPO.MINA) > 0 },
  VETAS: { nombre: 'Vetas al aire', texto: 'Las minas dan un 20 % más; Chispa pega un 15 % menos', mina: 1.2, chispa: 0.85, vale: (d) => de(d, TIPO.MINA) > 0 },
});
/** Quién llega. `parte`: cuánta vida de la tropa se cambia por ese tipo. La vida total de la oleada no cambia. */
export const AMENAZAS = Object.freeze({
  MAREA: { nombre: 'Marea', texto: 'Muchos y pequeños', tipo: 'SOLDADO', parte: 0.9, bueno: 'daño en grupo' }, MANADA: { nombre: 'Manada', texto: 'Los pesados, a embestir barreras', tipo: 'BRUTO', parte: 0.5, bueno: 'hielo y barreras' }, ALAS: { nombre: 'Alas', texto: 'Voladores que saltan las barreras', tipo: 'VOLADOR', parte: 0.45, bueno: 'rayo y Chispa', desde: 2 },
  RATERAS: { nombre: 'Rateras', texto: 'Urracas a por tus minas', tipo: 'LADRON', parte: 0.22, bueno: 'defender las minas', desde: 2, vale: (d) => de(d, TIPO.MINA) > 0 && d.regla !== 'PLAGA' }, ASEDIO: { nombre: 'Asedio', texto: 'Centinelas con escudo', tipo: 'BLINDADO', parte: 0.4, bueno: 'pulso y rayo', desde: 3 },
});
export const LLEGADAS = Object.freeze({ GOTEO: { nombre: 'en fila' }, GOLPES: { nombre: 'en golpes' }, RIADA: { nombre: 'en riada' }, LANZA: { nombre: 'en punta de lanza' }, TENAZA: { nombre: 'en tenaza' }, RELEVO: { nombre: 'por relevos' } });
/** Con civilizaciones, cada oleada llega de una forma distinta: empieza por la del escenario y va rotando. */
export const llegadaDe = (e, n) => { const L = Object.keys(LLEGADAS); return L[(L.indexOf(e.llegada) + (n - 1) * 5) % L.length]; };
export const FINALES = Object.freeze({ GIGANTES: { nombre: 'Gigantes', texto: 'La última trae gigantes' }, ALADO: { nombre: 'Cielo lleno', texto: 'La última trae una nube de voladores', tipo: 'VOLADOR' }, ACORAZADO: { nombre: 'Muro de escudos', texto: 'La última viene acorazada', tipo: 'BLINDADO', desde: 4 }, ESTAMPIDA: { nombre: 'Estampida', texto: 'La última llega toda de golpe', tipo: 'BRUTO' } });
/** Qué jefes pueden salir en cada pico. */
export const JEFES_DE = Object.freeze({ 5: ['JEFE', 'COLECCIONISTA', 'COLMENA'], 10: ['ESPEJO', 'MERCADER', 'JEFE'], 15: ['RELOJERO', 'DEVORAMUNDOS', 'ESPEJO'], 20: ['ESTELAR', 'COLMENA', 'RELOJERO'] });
/** Lo que aprende el enemigo de tus últimas partidas en el nivel. Se anuncia y siempre tiene respuesta. */
export const RESPUESTAS = Object.freeze({
  SABOTEADORES: { nombre: 'Saboteadores', por: 'Sueles abrir con minas', texto: 'Dos cadejos irán a pararlas en la oleada 2', haz: 'Una torre o Chispa junto a las minas', vale: (d) => de(d, TIPO.MINA) > 0 }, INTERFERENCIA: { nombre: 'Interferencias', por: 'Confías todo a las torres', texto: 'Tu mejor torre se apaga 3 segundos cada 18', haz: 'Reparte el gasto, o ayuda con Chispa' },
  TERMICA: { nombre: 'Protección térmica', por: 'Repites mucho el hielo', texto: 'El frío les dura la mitad', haz: 'Mezcla cañones, rayo o barreras' }, INCURSION: { nombre: 'Incursión', por: 'Te quedas cerca del refugio', texto: 'Dos cadejos irán a tu edificio más lejano', haz: 'Sal a cubrirlo en la oleada 3' }, LADRONES: { nombre: 'Rumor de oro', por: 'Acumulas mucho oro', texto: 'Vienen dos urracas más en las oleadas 2 y 4', haz: 'Gasta pronto', vale: (d) => de(d, TIPO.MINA) > 0 },
});
/** Los ocho sucesos que cambian el terreno a mitad de partida. `rutas`: cuántos caminos necesita. */
export const SUCESOS = Object.freeze({
  TERREMOTO: { nombre: 'Terremoto', texto: 'Mira las grietas: tras esta oleada vendrán también por ahí', grupo: 'TERRENO', avisa: 7 }, PUENTE: { nombre: 'Puente viejo', texto: 'Párate en la marca para hundirlo bajo los enemigos', grupo: 'TERRENO', avisa: 6 }, ISLA: { nombre: 'Isla flotante', texto: 'Une dos caminos: parte de la tropa cambiará de lado', grupo: 'TERRENO', avisa: 7, rutas: 2 },
  CRATER: { nombre: 'Cráter de cristales', texto: 'Cae un meteorito y deja premios: duran poco', grupo: 'PREMIO', avisa: 5 }, NAVE: { nombre: 'Nave estrellada', texto: 'Quédate junto a ella para sacar una mejora', grupo: 'PREMIO', avisa: 5 }, MERCADER: { nombre: 'Mercader perdido', texto: 'Por 60 de oro sube tu torre más floja', grupo: 'PREMIO', avisa: 5 },
  CRIATURA: { nombre: 'Ballena de roca', texto: 'Cruza aplastando todo: a ellos y a tus barreras', grupo: 'CIELO', avisa: 6 }, ECLIPSE: { nombre: 'Eclipse', texto: 'Las torres ven menos, pero Chispa recarga el triple', grupo: 'CIELO', avisa: 4 },
});
export const MODO = Object.freeze({ VIAJE: 'VIAJE', RELAMPAGO: 'RELAMPAGO', JEFE: 'JEFE', DUO: 'DUO', VERSUS: 'VERSUS' });

/** Todo lo que se decide antes de empezar. `evita`: el escenario anterior, para no repetirlo si hay otro. */
export function pronosticar(def, { semilla, evita = null, respuesta = null, modo = MODO.VIAJE, jefe = null, relajado = false, estreno = false }) {
  const azar = MT.crearAzar(MT.semillaDe(semilla, def.viaje, 'escenario')), n = def.viaje, uno = (L) => L[Math.floor(azar() * L.length)], posible = (C) => Object.keys(C).filter((k) => (C[k].vale?.(def) ?? true) && n >= (C[k].desde || 0) && def.rutas.length >= (C[k].rutas || 0)), sin = (L, k) => (L.length > 1 ? L.filter((q) => q !== k) : L);
  let oferta; for (let v = 0; v < 40; v++) { const L = n === 1 ? ['CONSTRUCTOR', 'GUARDIA', 'PACTO'] : posible(OFERTAS), a = uno(L), b = uno(L.filter((k) => OFERTAS[k].lado !== OFERTAS[a].lado)); oferta = [a, b]; if (!evita || [...evita.oferta].sort().join() !== [...oferta].sort().join()) break; }
  const amenaza = n === 1 ? 'MAREA' : uno(sin(posible(AMENAZAS), evita?.amenaza)), ambiente = n === 1 ? 'CALMA' : uno(sin(posible(AMBIENTES), evita?.ambiente)), flanco = def.rutas.length > 1 ? Math.floor(azar() * def.rutas.length) : 0, llegada = uno(Object.keys(LLEGADAS));
  const final = def.pico || modo === MODO.JEFE ? null : uno(sin(posible(FINALES), evita?.final)), manda = modo === MODO.JEFE ? jefe : def.pico ? uno(sin(JEFES_DE[n] || JEFES_DE[20], evita?.jefe)) : null, sucesos = {}, S = (g) => Object.keys(SUCESOS).filter((k) => SUCESOS[k].grupo === g && def.rutas.length >= (SUCESOS[k].rutas || 0));
  if (n > 1 && !relajado) sucesos[3] = uno(S('TERRENO')); if (n > 2) sucesos[2] = uno(S('PREMIO')); if (n > 6) sucesos[4] = uno(S('CIELO')); if (modo === MODO.RELAMPAGO) for (const k of [3, 4]) delete sucesos[k];
  // La primera vez, cada nivel tiene su civilización y su jefe; después, otra que ya se conozca
  if (modo !== MODO.VERSUS) {
    const conocidas = Object.keys(CIVILIZACIONES).filter((k) => CIVILIZACIONES[k].desde <= Math.max(3, n)), bando = estreno || n === 1 ? bandoDe(n) : uno(sin(conocidas, evita?.bando)), suyos = CIVILIZACIONES[bando].jefes, pone = modo === MODO.JEFE ? jefe : n === 1 ? null : estreno ? jefeDe(n) : n % 20 === 0 ? 'ESTELAR' : uno(sin(suyos, evita?.jefe)), menor = !!pone && !def.pico && modo !== MODO.JEFE, asalto = modo !== MODO.VIAJE || def.pico || n < 4 ? null : asaltoPara(estreno ? asaltoDe(n) : uno([null, null, 'INVASION', 'CACERIA', 'CONQUISTA'].filter((k) => !k || k !== evita?.asalto)), pone);
    return { v: 1, modo, oferta, elegida: null, amenaza, ambiente, flanco, llegada, final: pone ? null : 'GIGANTES', jefe: pone, ...(pone === 'GEMELO' ? { xibalba: 1 } : {}), combina: combinar(pone, uno), sucesos, respuesta: respuesta && (RESPUESTAS[respuesta].vale?.(def) ?? true) ? respuesta : null, bando, menor, apuesta: 1, camino: 1, mudanza: 1, asalto, trazado: estreno || n === 1 || modo !== MODO.VIAJE || relajado ? 0 : uno(sin(Array.from({ length: TRAZADOS + 1 }, (_, k) => k), evita?.trazado)), mente: { v: 1, n: 0, sabe: {} } };
  }
  return { v: 1, modo, camino: 1, oferta, elegida: null, amenaza, ambiente, flanco, llegada: ['GOTEO', 'GOLPES'].includes(llegada) ? llegada : 'GOTEO', final, jefe: manda, combina: manda === 'ESTELAR' ? [uno(['COLECCIONISTA', 'DEVORAMUNDOS']), uno(['RELOJERO', 'COLMENA'])] : null, sucesos, respuesta: respuesta && (RESPUESTAS[respuesta].vale?.(def) ?? true) ? respuesta : null };
}
const combinar = (jefe, uno) => (jefe === 'ESTELAR' ? [uno(['COLECCIONISTA', 'DEVORAMUNDOS']), uno(['RELOJERO', 'COLMENA'])] : null);
/** ¿Está bien formado? Lo que llega de un archivo o de la red pasa por aquí. */
export const escenarioValido = (e) => e == null || (typeof e === 'object' && e.v === 1 && (e.refuerzoParejas == null || (e.refuerzoParejas === 1 && e.modo === MODO.VERSUS)) && (e.xibalba == null || (e.xibalba === 1 && e.jefe === 'GEMELO')) && (e.inicio == null || ([MODO.VIAJE, MODO.DUO].includes(e.modo) && !valida(ESQUEMA_INICIO,e.inicio))) && (e.trazado == null || (Number.isInteger(e.trazado) && e.trazado >= 0 && e.trazado <= TRAZADOS)) && (e.apuesta == null || e.apuesta === 1) && (e.camino == null || e.camino === 1) && (e.mudanza == null || e.mudanza === 1) && (e.asalto == null || (e.bando != null && Object.hasOwn(ASALTOS, e.asalto) && asaltoPara(e.asalto, e.jefe) === e.asalto)) && Array.isArray(e.oferta) && e.oferta.length === 2 && e.oferta.every((k) => Object.hasOwn(OFERTAS, k)) && (e.elegida === null || e.oferta.includes(e.elegida)) && Object.hasOwn(AMENAZAS, e.amenaza) && Object.hasOwn(AMBIENTES, e.ambiente) && Object.hasOwn(LLEGADAS, e.llegada) && Object.hasOwn(MODO, e.modo) && (e.final === null || Object.hasOwn(FINALES, e.final)) && (e.jefe === null || !!ENEMIGOS[e.jefe]?.jefe) && (e.respuesta === null || Object.hasOwn(RESPUESTAS, e.respuesta)) && Number.isInteger(e.flanco) && e.flanco >= 0 && e.flanco < 4 && typeof e.sucesos === 'object' && Object.values(e.sucesos).every((k) => Object.hasOwn(SUCESOS, k)) && (e.bando == null ? e.mente == null : Object.hasOwn(CIVILIZACIONES, e.bando)) && menteValida(e.mente));

/** Lo que cuenta cada uno al repartir la oleada: su vida, o más si lo que molesta no es la vida. */
export const pesa = (t) => ENEMIGOS[t].peso || ENEMIGOS[t].hp + (ENEMIGOS[t].escudo || 0) * 0.5; const vidaDe = (L) => L.reduce((a, g) => a + g[1] * pesa(g[0]), 0), TROPA = ['SOLDADO', 'BRUTO'];
/** Cambia parte de la tropa por otro tipo, con la misma vida en total. */
function cambiar(grupos, tipo, parte) {
  let quita = 0; const sale = []; for (const g of grupos) { if (!TROPA.includes(g[0]) || g[0] === tipo) { sale.push([...g]); continue; } const c = Math.max(tipo === 'SOLDADO' ? 0 : 1, Math.round(g[1] * (1 - parte))); quita += (g[1] - c) * pesa(g[0]); if (c) sale.push([g[0], c, g[2] * g[1] / c, g[3] || 0, g[4] ?? -1]); }
  const n = Math.round(quita / pesa(tipo)); if (n > 0) sale.push([tipo, n, Math.max(0.35, Math.min(3.5, 14 / n)), 2, -1]); return sale;
}
/** Lo que se quita de vida a cambio de lo que añaden sucesos, ofertas y jefes. Medido con herramientas/equilibrio.mjs. */
const ALIVIO = Object.freeze({ oleada: 0.92, final: 0.9, jefe: 0.72, menor: 0.78 });
/** Las oleadas de verdad: { estilo, grupos, ajuste }. `ajuste` compensa los redondeos para que la vida total sea la del nivel. */
/** Con civilización: cada oleada se arma con su tropa, según la edad. La vida total sigue siendo la del nivel. */
function componerBando(def, e, azar) {
  const C = CIVILIZACIONES[e.bando], caminos = def.rutas.length, ultima = def.oleadas.length; return sortearOleadas(def, azar).map(({ grupos }, i) => {
    const n = i + 1, ladrones = grupos.filter((g) => g[0] === 'LADRON'), base = grupos.filter((g) => !ENEMIGOS[g[0]].jefe && g[0] !== 'LADRON' && !(n === ultima && g[0] === 'GIGANTE')), total = vidaDe(base), R = { ...RECETA[n === ultima ? Math.min(6, Math.max(5, n)) : Math.min(5, n)] }, llega = llegadaDe(e, n);
    const suma = (k, x) => { R[k] = (R[k] || 0) + x; }; if (n > 1) { if (e.amenaza === 'MAREA') suma('raso', 0.25); if (e.amenaza === 'MANADA') suma('fuerte', 0.25); if (e.amenaza === 'ALAS') suma('alas', 0.25); if (e.amenaza === 'ASEDIO') suma(n > 2 ? 'segunda' : 'fuerte', 0.25); } if (def.regla === 'ENJAMBRE') suma('raso', 0.8); if (def.regla === 'GIGANTES') suma('fuerte', 0.5);
    const pesos = Object.values(R).reduce((a, b) => a + b, 0), cada = { raso: 13, fuerte: 11, segunda: 10, tercera: 10, alas: 8 }, orden = { raso: 0, fuerte: 3, segunda: 5, tercera: 7, alas: 6 }, junta = {};
    for (const [k, x] of Object.entries(R)) { const t = k === 'alas' ? 'VOLADOR' : C[k]; if (!t) continue; const q = (junta[t] ||= { vida: 0, cada: cada[k], desde: orden[k] }); q.vida += total * x / pesos; q.desde = Math.min(q.desde, orden[k]); }
    let L = Object.entries(junta).map(([t, q]) => { const c = Math.max(1, Math.round(q.vida / pesa(t))); return [t, c, Math.max(0.28, Math.min(3.2, q.cada / c)), q.desde]; }); if (C.apoyo && n > 2) L.push([C.apoyo, n > 4 ? 2 : 1, 4, 4]);
    if (llega === 'RIADA') L = L.map(([t, c, s, d]) => [t, c, s * 0.4, c > 3 ? 8 : d]); else if (llega === 'LANZA') L = L.map(([t, c, s, d]) => [t, c, s, d ? d - 3 : 6]); else if (llega === 'RELEVO') L = L.map(([t, c, s], k) => [t, c, s * 0.7, k * 8]); else if (llega === 'GOLPES') L = L.flatMap(([t, c, s, d]) => { if (c < 6) return [[t, c, s, d]]; const M = []; for (let k = 0; k < c; k += 5) M.push([t, Math.min(5, c - k), s * 0.3, d + k * s]); return M; });
    if (caminos > 1) { const manda = n < 4 ? e.flanco : (e.flanco + 1) % caminos, k = llega === 'TENAZA' ? 1 / caminos : n === ultima ? 0.5 : 0.75; L = L.flatMap(([t, c, s, d]) => { const a = Math.round(c * k), M = a ? [[t, a, s * c / a, d, manda]] : []; let van = 0; for (let r = 0; r < caminos; r++) if (r !== manda) { const q = Math.floor((c - a) * (van + 1) / (caminos - 1)) - Math.floor((c - a) * van / (caminos - 1)); van++; if (q) M.push([t, q, s * c / q, d + (llega === 'TENAZA' ? 0 : 2), r]); } return M; }); } else L = L.flatMap(([t, c, s, d]) => (llega === 'TENAZA' && c > 3 ? [[t, Math.ceil(c / 2), s, d, 0], [t, Math.floor(c / 2), s, d + 11, 0]] : [[t, c, s, d, 0]]));
    const tropa = vidaDe(L), extra = ladrones.map((g) => [g[0], g[1], g[2], g[3] || 0, -1]); if (e.amenaza === 'RATERAS' && n > 1 && n < ultima) extra.push(['LADRON', 1 + (n >> 1), 3, 5, 0]); if (OFERTAS[e.elegida]?.urracas && n < ultima) extra.push(['LADRON', OFERTAS[e.elegida].urracas + (n > 3 ? 1 : 0), 3, 6, 0]); if (e.respuesta === 'LADRONES' && (n === 2 || n === 4)) extra.push(['LADRON', 2, 3, 5, 0]);
    if (n === ultima) extra.push(e.jefe ? [e.jefe, 1, 1, 7, Math.floor(azar() * caminos)] : ['GIGANTE', 1, 7, 9, 0]); return { estilo: llega, grupos: [...L, ...extra], ajuste: Math.max(0.6, Math.min(1.6, total / tropa)) * (n < ultima ? ALIVIO.oleada : e.jefe ? (e.menor ? ALIVIO.menor : ALIVIO.jefe) : ALIVIO.final) };
  });
}
export function componer(def, e, azar) {
  if (e.bando) return componerBando(def, e, azar);
  const plan = sortearOleadas(def, azar), caminos = def.rutas.length, ultima = plan.length, A = AMENAZAS[e.amenaza]; return plan.map(({ estilo, grupos }, i) => {
    const n = i + 1, antes = vidaDe(grupos); let L = grupos.map((g) => [...g]);
    if (n < ultima) L = cambiar(L, A.tipo, A.parte * (n === 1 ? 0.7 : 1)); else if (e.jefe) { L = L.filter((g) => !ENEMIGOS[g[0]].jefe && g[0] !== 'GIGANTE'); } else if (e.final && FINALES[e.final].tipo) L = cambiar(L.filter((g) => g[0] !== 'GIGANTE'), FINALES[e.final].tipo, 0.5);
    if (caminos > 1) { const manda = n < 4 ? e.flanco : (e.flanco + 1) % caminos, k = n === ultima ? 0.5 : 0.75; L = L.flatMap(([tipo, c, cada, desde = 0]) => { const a = Math.round(c * k), resto = c - a, M = []; if (a) M.push([tipo, a, cada * c / a, desde, manda]); for (let r = 0, van = 0, otros = caminos - 1; r < caminos; r++) if (r !== manda) { const q = Math.floor(resto * (van + 1) / otros) - Math.floor(resto * van / otros); van++; if (q) M.push([tipo, q, cada * c / q, desde + 2, r]); } return M; }); } else L = L.map(([tipo, c, cada, desde = 0]) => [tipo, c, cada, desde, 0]);
    if (e.llegada === 'GOLPES' && n < ultima) L = L.flatMap(([tipo, c, cada, desde, r]) => { if (c < 6) return [[tipo, c, cada, desde, r]]; const M = [], por = 5; for (let k = 0; k < c; k += por) M.push([tipo, Math.min(por, c - k), cada * 0.35, desde + k * cada, r]); return M; }); if (e.final === 'ESTAMPIDA' && n === ultima) L = L.map(([tipo, c, cada, desde, r]) => [tipo, c, cada * 0.5, desde * 0.5, r]);
    if (n === ultima && e.jefe) L.push([e.jefe, 1, 1, 7, Math.floor(azar() * caminos)]); if (OFERTAS[e.elegida]?.urracas && n < ultima) L.push(['LADRON', OFERTAS[e.elegida].urracas + (n > 3 ? 1 : 0), 3, 6, 0]); if (e.respuesta === 'LADRONES' && (n === 2 || n === 4)) L.push(['LADRON', 2, 3, 5, 0]);
    const extra = L.filter((g) => ENEMIGOS[g[0]].jefe || g[0] === 'LADRON'), tropa = L.filter((g) => !extra.includes(g)), quiere = antes - vidaDe(grupos.filter((g) => ENEMIGOS[g[0]].jefe)); return { estilo: null, grupos: L, ajuste: n < ultima && tropa.length ? Math.max(0.75, Math.min(1.3, quiere / vidaDe(tropa))) * ALIVIO.oleada : e.jefe ? ALIVIO.jefe : ALIVIO.final };
  });
}
/** Lo que se sabe del estilo de quien juega, por sus últimas partidas en el nivel: devuelve la respuesta del enemigo, o null. */
export function tendencia(partidas) {
  const L = partidas.filter((r) => r.estilo).slice(-4); if (L.length < 2) return null; const media = (k) => L.reduce((a, r) => a + (r.estilo[k] || 0), 0) / L.length, notas = [['SABOTEADORES', media('abreMinas')], ['LADRONES', media('sobra') / 350], ['TERMICA', media('hielo') * 1.4], ['INCURSION', media('encasa') * 1.25], ['INTERFERENCIA', media('torres') * 1.3]].sort((a, b) => b[1] - a[1]); return notas[0][1] >= 0.75 ? notas[0][0] : null;
}
/** Cómo se jugó una partida, en números de 0 a 1 (`sobra`, en oro): lo que `tendencia` compara. */
export function estiloDe(p) {
  const e = p.est, gasto = Object.values(e.fue).reduce((a, b) => a + b, 0) || 1, prim = (e.compras || []).slice(0, 3), T = p.pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel && !q.prestada); return { abreMinas: prim.length ? prim.filter((c) => c[1] === TIPO.MINA).length / prim.length * 1.2 : 0, sobra: Math.round((e.oro + (e.oroMax || 0)) / 2), hielo: T.length ? T.filter((q) => q.rama === 'HIELO').length / T.length : 0, encasa: e.t ? +(Math.min(1, (e.casa || 0) / e.t)).toFixed(2) : 0, torres: +(e.fue.TORRE / gasto).toFixed(2) };
}
/** El nivel tal como se juega con ese escenario: el relámpago lo acorta y la veta remota añade una mina. */
export function ajustarNivel(def, e, azar, sitio) {
  if (!e) return def; let d = def; const M = e.trazado ? otroMapa(def.viaje, e.trazado) : null; if (M) d = { ...d, ...M, trazado: e.trazado }; if (e.modo === MODO.RELAMPAGO) { const u = def.oleadas.length - 1; d = { ...d, oleadas: [def.oleadas[0], def.oleadas[2], def.oleadas[u]], fuerza: [def.fuerza[0], def.fuerza[2], def.fuerza[3]], oro: def.oro + 150, primera: 12, espera: 5, tesoros: 5 }; }
  if (e.elegida === 'VETA') { const q = sitio(d, azar); if (q) d = { ...d, pads: [...d.pads, { tipo: TIPO.MINA, x: q.x, z: q.z, rica: OFERTAS.VETA.rica, veta: true }] }; } return d;
}
