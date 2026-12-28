// El viaje: 60 niveles cortos en doce zonas. El mapa sale de una semilla (siempre el mismo) y cada nivel tiene su propia regla, que obliga a jugar distinto.
import * as MT from '../motor/comun/mates.js';
import { NIVELES, TIPO, trazar } from './niveles.js';
import { mapaDe } from './mapa.js';
import { aCamino, costa, crearSorteo, tramosDe, TRAMOS_MAX } from '../motor/escena/render/suelo/terreno.js';
const T = TIPO;
/** Lo que cambia en el nivel. espera: s entre oleadas; botin: oro por enemigo; chispa: su daño; alcance: el de las torres; recarga: la de las habilidades; lluvia: un meteorito cada x s; tormenta: [cada, dura] apaga las torres. */
export const REGLAS = Object.freeze({
  CALMA: { nombre: 'Tierra tranquila', texto: 'Sin trucos: para coger ritmo' }, PRISA: { nombre: 'Sin respiro', texto: 'Casi no hay pausa entre oleadas', espera: 2 }, PLAGA: { nombre: 'Nido de urracas', texto: 'Vienen a robarte, pero cada enemigo da el doble de oro', botin: 2 },
  LLUVIA: { nombre: 'Lluvia de meteoritos', texto: 'Caen por todas partes: aplastan enemigos y apagan torres', lluvia: 3.2 }, TORMENTA: { nombre: 'Tormenta eléctrica', texto: 'Apaga todas las torres a ratos; Chispa pega el doble', tormenta: [13, 4.5], chispa: 2 }, SECO: { nombre: 'Sin minas', texto: 'Empiezas rico y el resto lo sacas de los enemigos', botin: 2.6 },
  HEROE: { nombre: 'Chispa al frente', texto: 'Solo dos torres; Chispa pega el triple y recarga antes', chispa: 3, recarga: 0.55 }, ENJAMBRE: { nombre: 'Enjambre', texto: 'Muchísimos y pequeños: busca el daño en grupo' }, NIEBLA: { nombre: 'Niebla', texto: 'Las torres ven mucho menos: elige bien dónde', alcance: 0.72 },
  GIGANTES: { nombre: 'Tierra de gigantes', texto: 'Pocos, enormes y lentos', botin: 1.3 }, REINA: { nombre: 'Jefe de zona', texto: 'Un jefe con toda su fuerza y su tropa detrás' },
});
// [nombre, regla, caminos, clima, semilla, dureza, y si hace falta cuánto sube en Difícil y en Pesadilla]. Los picos son 5, 10, 15 y 20; después de cada uno viene un respiro.
const LISTA = [
  ['Primer paso', 'CALMA', 1, null, 1, 1.35], ['Dos frentes', 'CALMA', 2, null, 2, 1.27], ['Nido de urracas', 'PLAGA', 1, null, 3, 2.25], ['Sin aliento', 'PRISA', 1, null, 4, 1.04], ['El llanto del Valle', 'REINA', 1, 'AMBAR', 5, 1.21, 1.27, 1.58],
  ['Cielo roto', 'LLUVIA', 1, 'BRASA', 6, 2.97], ['Chispa al frente', 'HEROE', 1, 'BRASA', 7, 1.8], ['Marea roja', 'ENJAMBRE', 2, 'BRASA', 8, 1.08], ['Bolsillos llenos', 'SECO', 1, 'AMBAR', 9, 1.95], ['El tiempo de Brasa', 'REINA', 2, 'BRASA', 10, 0.51],
  ['Bosque de cristal', 'CALMA', 2, 'VELA', 11, 1.0], ['Apagón', 'TORMENTA', 1, 'KERA', 12, 1.19], ['Tierra de gigantes', 'GIGANTES', 1, 'VELA', 13, 0.94], ['Niebla baja', 'NIEBLA', 2, 'NIVAL', 14, 0.68], ['El panal helado', 'REINA', 2, 'NIVAL', 15, 1.12],
  ['Doble nido', 'PLAGA', 3, 'KERA', 16, 0.71], ['Sola ante todos', 'HEROE', 2, 'KERA', 17, 1.08], ['Fuego del cielo', 'LLUVIA', 3, 'TRONO', 18, 0.57], ['Última veta', 'SECO', 2, 'TRONO', 19, 1.12], ['Las puertas del Mictlán', 'REINA', 3, 'TRONO', 20, 0.51],
];
/** Del 21 al 60: ocho zonas de cinco, con su cielo. La regla y los caminos rotan para que dos seguidos no se parezcan; la dureza está medida aparte (CON_BANDO). */
const LEJOS = [
  ['Los Llanos', '#ffd36b', null, ['Sabana abierta', 'El paso del jobo', 'Noche de espantos', 'Caño crecido', 'El silbido del llano']], ['El Amazonas', '#3fd17a', 'KERA', ['Selva adentro', 'Río de pirañas', 'La casa del Curupira', 'Lluvia sin fin', 'El dueño del monte']],
  ['El Caribe', '#4fd8e8', 'AMBAR', ['Cayo perdido', 'Huracán', 'La isla del tesoro', 'Arrecife', 'La ceiba sagrada']], ['Los Andes', '#b9d3ff', 'NIVAL', ['Páramo', 'El salto del cóndor', 'Camino del Inca', 'Nevado bravo', 'El guardián del sol']],
  ['Atacama', '#ffa86b', 'ESCAMA', ['Salar blanco', 'La mina del Tío', 'Camanchaca', 'Líneas de Nazca', 'La sombra del Alicanto']], ['La Pampa', '#c8e86b', 'VELA', ['Pampa larga', 'Luz mala', 'Tormenta de tierra', 'El Nahuelito', 'La salamanca']],
  ['Tierra del Fuego', '#7fb0ff', 'NIVAL', ['Viento del fin del mundo', 'El Caleuche', 'Hielo azul', 'Canal estrecho', 'La nave de los muertos']], ['El Mictlán', '#ff7fb0', 'TRONO', ['Primer río', 'Cerros que chocan', 'Viento de obsidiana', 'Nueve casas', 'El señor del Mictlán']],
], ROTAN = ['PLAGA', 'HEROE', 'LLUVIA', 'ENJAMBRE', 'SECO', 'GIGANTES', 'TORMENTA', 'NIEBLA', 'PRISA'];
LEJOS.forEach(([, , clima, nombres], z) => nombres.forEach((nombre, k) => { const n = 21 + z * 5 + k; LISTA.push([nombre, k === 4 ? 'REINA' : k === 0 ? 'CALMA' : ROTAN[(z * 3 + k - 1) % ROTAN.length], 1 + (z + k) % 3, clima, n, 0.9]); }));
/** Las zonas, de cinco niveles. */
export const ZONAS = Object.freeze([['El Valle', '#7be08a'], ['Brasa', '#ff9d5c'], ['Hielo', '#8fd8ff'], ['El Trono', '#c79bff'], ...LEJOS.map(([nombre, color]) => [nombre, color])]);
export const PICOS = Object.freeze(Array.from({ length: 12 }, (_, i) => (i + 1) * 5));
const lejos = (a, b, c, d) => MT.hypot(a - c, b - d);
/** Un mapa válido para esa semilla, o null: caminos que no se pisan y todos los círculos separados. */
function mapa(semilla, caminos, cuantos) {
  const azar = crearSorteo(semilla), u = (a, b) => a + (b - a) * azar(), ang = u(-0.7, 0.7), rc = caminos > 2 ? u(0, 3) : u(6, 11), C = [+(MT.sin(ang) * rc).toFixed(1), +(MT.cos(ang) * rc).toFixed(1)], rutas = [], hechas = [];
  for (let r = 0; r < caminos; r++) { let va = null; for (let k = 0; k < 260 && !va; k++) {
    const a = ang + Math.PI + (caminos === 1 ? u(-1, 1) : (r - (caminos - 1) / 2) * (caminos > 2 ? 2.0 : 1.7) + u(-0.45, 0.45)), R = costa(a) - 1.6, ini = [MT.sin(a) * R, MT.cos(a) * R], n = caminos > 2 ? 2 : 3, P = [ini], dx = C[0] - ini[0], dz = C[1] - ini[1], D = MT.hypot(dx, dz); let lado = azar() < 0.5 ? 1 : -1;
    for (let i = 1; i <= n; i++) { const f = i / (n + 1), w = lado * u(2, caminos > 2 ? 4 : 6.5); lado *= -1; P.push([ini[0] + dx * f - dz / D * w, ini[1] + dz * f + dx / D * w]); } const q = P[P.length - 1], e = MT.hypot(C[0] - q[0], C[1] - q[1]) || 1; P.push([C[0] + (q[0] - C[0]) / e * 2.3, C[1] + (q[1] - C[1]) / e * 2.3]);
    const L = trazar(P), fin = L[L.length - 1].s; if (fin < 22 || fin > (caminos > 2 ? 32 : 46)) continue;
    if (L.slice(5).some((p) => costa(MT.atan2(p.x, p.z)) - MT.hypot(p.x, p.z) < 2.2) || L.some((p) => p.s < fin - 3.2 && lejos(p.x, p.z, ...C) < 4.4)) continue;
    if (L.some((p, i) => i % 2 === 0 && L.some((o, k) => k % 2 === 0 && o.s - p.s > 6 && lejos(p.x, p.z, o.x, o.z) < 4)) || hechas.some((H) => L.some((p) => p.s < fin - 2.5 && H.some((o) => lejos(p.x, p.z, o.x, o.z) < 3.6 && o.s < H[H.length - 1].s - 2.5)))) continue; va = P.map((p) => p.map((v) => +v.toFixed(2))); hechas.push(L);
  } if (!va) return null; rutas.push(va); }
  const solo = { caminos: mapaDe({ rutas, pads: [], castillo: C, ancho: 1.15 }).caminos, claros: [], plaza: [99, 99, 0] }, pads = [], todos = hechas.flat(), circulo = (p) => (p.tipo === T.BARRERA ? [p.cx, p.cz] : [p.x, p.z + 1.75]);
  const cabe = (x, z) => aCamino(solo, x, z) > 0.85 && aCamino(solo, x, z + 1.75) > 0.3 && lejos(x, z + 1.75, ...C) > 3.3 && lejos(x, z, ...C) > 3.6 && costa(MT.atan2(x, z)) - MT.hypot(x, z) > 2.2 && costa(MT.atan2(x, z + 1.75)) - MT.hypot(x, z + 1.75) > 2.1 && pads.every((p) => { const [a, b] = circulo(p); return lejos(a, b, x, z + 1.75) > 2.4 && (p.tipo === T.BARRERA ? lejos(a, b, x, z) > 2.2 : lejos(p.x, p.z, x, z) > 2.5 && lejos(p.x, p.z, x, z + 1.75) > 2 && lejos(a, b, x, z) > 2); });
  hechas.forEach((L, ruta) => { for (const en of (caminos > 1 ? [0.74, 0.42] : [0.8, 0.56, 0.32]).slice(0, cuantos.barreras)) { const s = L[L.length - 1].s * en, p = L.reduce((m, q) => (Math.abs(q.s - s) < Math.abs(m.s - s) ? q : m)); pads.push({ tipo: T.BARRERA, ruta, en, cx: p.x, cz: p.z }); } });
  for (let i = 0; i < cuantos.torres; i++) { let mejor = null, nota = 0; for (let k = 0; k < 90; k++) { const p = todos[Math.floor(azar() * todos.length)], x = p.x + u(-3.6, 3.6), z = p.z + u(-3.6, 3.6); if (!cabe(x, z)) continue; const ve = todos.filter((q) => lejos(q.x, q.z, x, z) < 5.6).length, lej = Math.min(9, ...pads.filter((q) => q.tipo === T.TORRE).map((q) => lejos(q.x, q.z, x, z))), v = ve * (0.4 + lej / 9); if (v > nota) { nota = v; mejor = { tipo: T.TORRE, x, z }; } } if (!mejor) return null; pads.push(mejor); }
  for (const tipo of [T.CASTILLO, T.CHOZA, ...Array(cuantos.minas).fill(T.MINA), ...Array(cuantos.granjas).fill(T.GRANJA)]) { let va = null; for (let k = 0; k < 700 && !va; k++) { const a = u(0, 6.283), r = u(3.6, 5.5 + k / 70), x = C[0] + MT.sin(a) * r, z = C[1] + MT.cos(a) * r; if (cabe(x, z)) va = { tipo, x, z }; } if (!va) return null; pads.push(va); }
  const limpio = pads.map(({ cx, cz, ...p }) => (p.x == null ? p : { ...p, x: +p.x.toFixed(2), z: +p.z.toFixed(2) })), sale = { castillo: C, rutas, pads: limpio.sort((a, b) => (a.tipo === T.BARRERA) - (b.tipo === T.BARRERA)), inicio: [C[0] - 1.8, C[1] + 3] };
  return tramosDe(mapaDe({ ...sale, ancho: 1.15 })).length <= TRAMOS_MAX ? sale : null;
}
/** Las oleadas: cada nivel saca enemigos de lo que ya se conoce a esas alturas, con el toque de su regla. */
function oleadas(nivel, regla, caminos, azar) {
  const n = Math.min(nivel, 26);
  const total = PICOS.includes(nivel) ? 6 : 5, sale = []; for (let w = 1; w <= total; w++) {
    const L = [], k = regla === 'ENJAMBRE' ? 1.9 : regla === 'GIGANTES' ? 0.45 : regla === 'REINA' ? 0.8 : 1, sol = Math.round((6 + w * 2.6 + n * 0.25) * k); for (let r = 0; r < caminos; r++) L.push(['SOLDADO', Math.max(2, Math.round(sol / caminos)), (regla === 'ENJAMBRE' ? 0.38 : 0.8) * Math.sqrt(caminos), r * 2, r]);
    if (w > 1 && regla !== 'ENJAMBRE') L.push(['BRUTO', Math.round(w * 0.8 + n * 0.06), 2.6, 4]); if (regla === 'PLAGA') L.push(['LADRON', 1 + (w >> 1) + (caminos > 2 ? 1 : 0), 3, 5]); if (regla === 'GIGANTES') L.push(['GIGANTE', w < 3 ? 1 : w < 5 ? 2 : 3, 8, 3]);
    if (n > 3 && w > 2 && w % 2) L.push(['VOLADOR', 2 + w + (n >> 2), 1, 7]); if (n > 5 && w > 2 && !(w % 2)) L.push(['BLINDADO', 1 + (n >> 3) + (w >> 2), 3, 6]); if (n > 8 && w === total - 1 && regla !== 'PLAGA' && azar() < 0.6) L.push(['LADRON', 2, 4, 8]);
    if (w === total) L.push(regla === 'REINA' ? ['JEFE', 1, 1, 8, Math.floor(azar() * caminos)] : ['GIGANTE', regla === 'GIGANTES' ? 1 : 1 + (n > 12 ? 1 : 0), 7, 9]); sale.push(L);
  } return sale;
}
/** Cuántos terrenos distintos hay además del de siempre. */
export const TRAZADOS = 9;
const OTROS = new Map();
/** La dureza cuando viene una civilización, medida con pilotos (herramientas/calibrar.mjs). La de antes se queda para que las repeticiones viejas salgan igual. */
const CON_BANDO = [1.76, 1.06, 1.24, 0.69, 1.37, 2.04, 1.68, 0.85, 1.79, 0.77, 0.96, 1.2, 0.69, 0.77, 0.96, 0.7, 0.9, 0.9, 1.16, 0.54, 0.84, 0.83, 0.55, 1.03, 0.82, 0.8, 0.58, 0.78, 0.55, 0.58, 0.45, 0.79, 0.57, 0.5, 1.17, 0.66, 0.69, 0.58, 1.02, 0.81, 0.59, 0.5, 0.77, 0.39, 0.72, 0.59, 0.72, 0.52, 0.48, 1.1, 0.98, 0.66, 0.51, 1.06, 0.96, 0.53, 0.38, 0.76, 0.47, 0.52];
/** Cuánto cambia la dureza de Pesadilla al jugar en Infierno (encima va APRIETO). Medido nivel a nivel: ni regalado ni imposible. */
const INFIERNO = [0.85, 0.85, 0.98, 1.06, 0.92, 1.37, 1.02, 1.02, 0.9, 1.0, 0.9, 1.17, 0.96, 0.95, 1.0, 0.99, 1.12, 1.02, 1.12, 1.0, 1.06, 1.12, 1.08, 1.89, 1.0, 0.99, 0.85, 1.35, 0.98, 1.0, 0.9, 1.14, 0.93, 0.94, 1.0, 1.19, 1.11, 0.99, 1.63, 1.0, 0.95, 0.95, 1.58, 1.01, 1.0, 0.9, 1.11, 0.93, 0.94, 1.0, 1.2, 0.98, 1.08, 1.8, 1.0, 1.02, 0.95, 1.34, 0.97, 1.0];
export const crearNivel = (n, [nombre, regla, caminos, clima, semilla, dureza, dificil = 1.2, pesadilla = 1.42]) => {
  const cuantos = { torres: regla === 'HEROE' ? 2 : caminos > 1 ? 5 : 4, minas: regla === 'SECO' ? 0 : caminos > 2 ? 3 : 2, granjas: 1, barreras: caminos > 1 ? 2 : 3 }; let m = null; for (let k = 0; k < 60 && !m; k++) m = mapa(semilla * 1000 + k, caminos, cuantos); if (!m) throw new Error('sin mapa para el nivel ' + n); OTROS.set(n, { semilla, caminos, cuantos });
  const olas = oleadas(n, regla, caminos, crearSorteo(semilla * 31)), pico = PICOS.includes(n); return Object.freeze({ id: 100 + n, viaje: n, pico, nombre, regla, lema: REGLAS[regla].texto, clima, grande: regla === 'ENJAMBRE' ? 0.82 : 1.05, cartas: true, fuerza: olas.map((_, i) => 1 + i * 0.34 + i * i * 0.05), dureza: { NORMAL: dureza, DIFICIL: dureza * dificil, PESADILLA: dureza * pesadilla, INFIERNO: dureza * pesadilla * (INFIERNO[n - 1] || 1) }, civ: CON_BANDO[n - 1] ? { NORMAL: CON_BANDO[n - 1], DIFICIL: CON_BANDO[n - 1] * dificil, PESADILLA: CON_BANDO[n - 1] * pesadilla, INFIERNO: CON_BANDO[n - 1] * pesadilla * INFIERNO[n - 1] } : null, topeTrabajadores: 6, oro: regla === 'SECO' ? 640 : 230, comida: 40, tesoros: 3, primera: 20, espera: REGLAS[regla].espera ?? 11, zoom: 16.5, ancho: 1.15, ...m, oleadas: olas });
};
export const VIAJE = Object.freeze(LISTA.map((q, i) => crearNivel(i + 1, q)));
/** Otro terreno para el mismo nivel (1 a TRAZADOS): mismos caminos y mismos sitios para construir, puestos de otra manera. Si no saliera ninguno que pase las comprobaciones, null y se juega el de siempre. */
export function otroMapa(n, cual) { const q = OTROS.get(n); if (!q || !cual) return null; if (!q[cual]) { let m = null; for (let k = 0; k < 40 && !m; k++) m = mapa(q.semilla * 1000 + cual * 100000 + k, q.caminos, q.cuantos); q[cual] = m || 'NO'; } return q[cual] === 'NO' ? null : q[cual]; }
/** Todos los niveles, en un orden que no cambia: los tres clásicos y luego el viaje. Las partidas guardadas usan este número. */
export const TODOS = Object.freeze([...NIVELES, ...VIAJE]), PRIMERO = NIVELES.length;
/** «Nivel 2» o «Viaje 7». */
export const rotulo = (def) => (def.viaje ? `Viaje ${def.viaje}` : `Nivel ${def.id}`);
/** Lo que se compra con cristales. Son opciones nuevas, no números más altos: el viaje se puede ganar sin comprar nada. */
export const TALLER = Object.freeze({
  METEORO: { tipo: 'q', nombre: 'Meteoro', texto: 'Tecla Q: cae donde más enemigos hay', precio: 0 },
  TORRETA: { tipo: 'q', nombre: 'Torreta de bolsillo', texto: 'Tecla Q: planta una torreta donde estés, 14 segundos', precio: 60 }, CONGELA: { tipo: 'q', nombre: 'Ventisca', texto: 'Tecla Q: congela a todos los que tengas cerca', precio: 110 },
  VENENO: { tipo: 'rama', nombre: 'Torres de veneno', texto: 'Nueva especialidad: envenena y atraviesa los escudos', precio: 80 }, MORTERO: { tipo: 'rama', nombre: 'Morteros', texto: 'Nueva especialidad: llega lejísimos y pega fuerte, pero lento', precio: 130 },
  BOLSA: { tipo: 'talisman', nombre: 'Bolsa llena', texto: 'Talismán: empiezas con 90 de oro más', precio: 50 }, ALAS: { tipo: 'talisman', nombre: 'Botas aladas', texto: 'Talismán: Chispa corre un 15 % más', precio: 70 }, BARAJA: { tipo: 'talisman', nombre: 'Baraja trucada', texto: 'Talismán: eliges entre 4 cartas en vez de 3', precio: 100 },
});
export const CRISTALES = Object.freeze({ gana: 20, pico: 20, estrella: 8, repite: 5, oleada: 2, tope: 40 });
/** Cristales de una partida acabada. `antes`: las estrellas que ya tenía ahí; `ganado`: si ya había superado el nivel. */
export const premio = ({ nivel, gana, estrellas, olas, reintento = false, antes = 0, ganado = false }) => (gana ? (ganado ? 0 : CRISTALES.gana + (TODOS[nivel].pico ? CRISTALES.pico : 0)) + Math.max(0, estrellas - antes) * CRISTALES.estrella || CRISTALES.repite : reintento ? CRISTALES.oleada : Math.min(CRISTALES.tope, olas * CRISTALES.oleada));
