// La nave de Chispa en vuelo y lo que lleva o encuentra: el remolcador, la bobina, la cápsula y los cazas. Dice dónde va cada modelo y qué
// brilla. Sin WebGL: recibe la `vista` de quien simula y llena la lista de copias (escenario.js) y el pincel (fuegos.js).
//   { nave: { pos, ejes, toberas, escudo, golpe?, averias?, cabina? } | null, cuerpos: [{ id, modelo, pos, ejes, radio, roto? }], cable: { desde, hasta, tension } | null, aro, manchas? }
import { MODELO, MODELO_DE_FLOTA, MODELOS_DEL_VACIO } from '../modelos.js';
import { formasDelVacio, motoresDelVacio } from './vacio.js';
import { TINTE } from './destellos.js';
import { giroDe, porGiro } from '../glb.js';
import { atarAccesorio, colocarAccesorio, FORMAS_ACCESORIOS, modelosDeAccesorio } from './accesorios.js';
import { FORMAS_PUERTO } from './puerto.js';
import { colocarCompanera, FORMAS_CRIATURAS } from './criaturas.js';
import { MARCAS_MAX } from './solidos.js';
import { bocaDe, tintaDe, toberasDe, vestirNave } from '../vestir-nave.js';
import { largo, restar, sumar } from '../../solidos.js';
import { PRESTADAS } from '../../prestadas.js';

const ESCALA = 0.3, PIVOTE = 1.15; // la nave del hangar descansa en el suelo: en vuelo se coge por el centro del casco
const CHAMUSCA = 0.42;             // por muy tocado que esté, el casco no se pinta más quemado que esto: del todo negro no se ve sobre el espacio
const AMARILLO = 0.7;              // tensión desde la que el cable avisa
const COLORES = Object.freeze({ motor: [0.26, 1.5, 2.6], fusion: [1.5, 0.62, 3.4], carga: [2.4, 1.1, 0.26], impulso: [0.9, 2.2, 4.2], cable: [0.4, 2.1, 1.7], alerta: [3.2, 0.75, 0.15], enemigo: [2.0, 0.42, 0.08], fuego: [3.4, 1.35, 0.35], senal: [1.4, 0.5, 2.6], tormenta: [0.55, 0.75, 1.9], rayo: [2.6, 3.0, 4.6], polvo: [0.62, 0.50, 0.36], velo: [0.35, 1.55, 1.15], calor: [2.7, 0.86, 0.22], verde: [0.35, 2.4, 0.95], helice: [0.35, 1.15, 3.0], arco: [1.7, 0.45, 2.9], oro: [2.9, 1.95, 0.55], hueco: [0.10, 0.20, 0.24] });
/** El color de una luz, con el brillo en su sitio para alumbrar lo que tiene cerca. */
export const colorDe = (n) => { const c = COLORES[n] || COLORES.cable, m = Math.max(...c); return c.map((v) => v / m); };
/** Cómo va cada modelo: su tamaño y si mira hacia +Z (los de la órbita) o hacia −Z (la nave). */
const FORMA = Object.freeze({
  ...formasDelVacio(MODELOS_DEL_VACIO),
  remolcador: { modelo: MODELO.REMOLCADOR, escala: () => 1 }, bobina: { modelo: MODELO.BOBINA, escala: () => 1 }, capsula: { modelo: MODELO.CAPSULA, escala: () => 1.5 },
  interceptor: { modelo: MODELO.ESCOLTA, escala: (c) => c.radio * 1.1 },
  mercante: { modelo: MODELO.TRANSPORTE }, familia: { modelo: MODELO.TRANSPORTE }, delegado: { modelo: MODELO.ENVIADO }, registro: { modelo: MODELO.REGISTRO }, repetidor: { modelo: MODELO.REPETIDOR }, polizon: { modelo: MODELO.REPETIDOR, escala: () => 0.24, hasta: 0.3 }, generador: { modelo: MODELO.GENERADOR, hasta: 0.75 },
  cisterna: { modelo: MODELO.CISTERNA, hasta: 0.95 }, invernadero: { modelo: MODELO.INVERNADERO }, ciencia: { modelo: MODELO.CIENCIA, hasta: 1.2 }, pararrayos: { modelo: MODELO.PARARRAYOS, hasta: 1 }, astillero: { modelo: MODELO.ASTILLERO, hasta: 2.4 },
  baliza: { modelo: MODELO.BALIZA, escala: () => 1.35, hasta: 0.7 }, cristal: { modelo: MODELO.CRISTAL_MINERAL, escala: () => 1.5 }, roca: { modelo: MODELO.ROCA, escala: (c) => c.radio / 1.08, hasta: (c) => c.radio * 1.3 },
  filon: { modelo: MODELO.ROCA, escala: (c) => c.radio / 1.08, hasta: (c) => c.radio * 1.3, encima: MODELO.VETA_MINERAL },
  fugitivo: { modelo: MODELO.FUGITIVO, hasta: 1.2 }, chatarrero: { modelo: MODELO.CHATARRERO, escala: (c) => c.radio / 0.8, hasta: 1.3 }, comandante: { modelo: MODELO.COMANDANTE, escala: (c) => c.radio / 0.6, hasta: 1.2 },
  manta: { modelo: MODELO.MANTA, escala: () => 0.55, hasta: 0.8, retoque: (n, l, c) => { if (n.startsWith('ala')) l.r = porGiro(l.r, giroDe([0, 0, 1], (n[4] === 'd' ? 1 : -1) * (c.abre || 0))); } }, bote: { modelo: MODELO.BOTE, escala: () => 0.5, hasta: 0.8 }, farol: { modelo: MODELO.FAROL, escala: () => 0.5, hasta: 0.7 }, vagon: { modelo: MODELO.VAGON, escala: () => 0.6, hasta: 0.9 }, sirena: { modelo: MODELO.SIRENA, escala: () => 0.45, hasta: 0.7 },
  // Lo de las salidas M20 a M33: la compuerta abre sus hojas; la Tejedora mueve los brazos y el Vigía, los párpados.
  compuerta: { modelo: MODELO.COMPUERTA, hasta: 2.1, retoque: (n, l, c) => { if (n.startsWith('hoja')) l.t = [l.t[0] + (n[5] === 'd' ? 1 : -1) * 0.98 * (c.abre || 0), l.t[1], l.t[2]]; } }, anden: { modelo: MODELO.ANDEN, escala: () => 1.1, hasta: 1.8 }, barcaza: { modelo: MODELO.BARCAZA, hasta: 2 }, saqueador: { modelo: MODELO.SAQUEADOR, escala: () => 0.62, hasta: 0.9 },
  tejedora: { modelo: MODELO.TEJEDORA, escala: () => 0.95, hasta: 1.7, retoque: (n, l, c, t) => { const k = /^brazo_(\d)/.exec(n)?.[1]; if (k) { const a = Math.PI * 2 * (+k + 0.5) / 6, g = (0.12 + 0.22 * Math.abs(c.abre || 0)) * Math.sin(t * 2.4 + k * 1.9); l.r = porGiro(l.r, giroDe([-Math.sin(a), Math.cos(a), 0], g)); } } },
  vigia: { modelo: MODELO.VIGIA, hasta: 1.6, retoque: (n, l, c) => { if (n.startsWith('parpado')) l.r = porGiro(l.r, giroDe([1, 0, 0], (n[8] === 'a' ? -1 : 1) * 1.15 * (c.abre || 0))); } },
  amplificador: { modelo: MODELO.AMPLIFICADOR, escala: () => 0.5, hasta: 0.5 }, caja_fuerte: { modelo: MODELO.CAJA_FUERTE, escala: () => 0.5, hasta: 0.5 }, campana: { modelo: MODELO.CAMPANA, hasta: 0.9 }, prisma_ada: { modelo: MODELO.PRISMA_ADA, escala: () => 0.8, hasta: 0.8 }, mirilla: { modelo: MODELO.MIRILLA, escala: () => 0.8, hasta: 0.8 }, sombrajo: { modelo: MODELO.SOMBRAJO, escala: () => 1.35, hasta: 2.8 }, nave_perdida: { modelo: MODELO.NAVE_PERDIDA, escala: () => 1.2, hasta: 1.8 }, diapason: { modelo: MODELO.DIAPASON, escala: () => 0.9, hasta: 0.8 }, barca_refugio: { modelo: MODELO.BARCA_REFUGIO, escala: () => 0.62, hasta: 0.8 },
  ...Object.fromEntries(Object.values(PRESTADAS).map((p) => [p.modelo, { modelo: p.modelo, escala: () => p.talla, hasta: 0.8 }])),
  ...FORMAS_CRIATURAS, ...FORMAS_ACCESORIOS, ...FORMAS_PUERTO, ciudad: { modelo: MODELO.CIUDAD, hasta: 4.6 },
  escombros: { modelo: MODELO.PECIO, escala: (c) => c.radio * 1.1, hasta: (c) => c.radio * 1.3 },
  // Los cañones que ya no están y la boca, que se abre al cargar
  nodriza: { modelo: MODELO.NODRIZA, escala: (c) => c.escala || 1, hasta: (c) => (c.escala || 1) * 3.9, retoque: (n, l, c) => { const k = /^(?:canon|tubo)_([idl])_/.exec(n)?.[1]; if (k && c.piezas?.[`CANON_${'idl'.indexOf(k) + 1}`]) l.s = n.startsWith('tubo') ? [0.001, 0.001, 0.001] : [0.8, 0.55, 0.8]; if (n.startsWith('mandibula')) l.r = giroX(0.06 + 0.46 * (c.abre || 0)); else if (n === 'nucleo') l.s = l.s.map((v) => v * (0.5 + 0.85 * (c.abre || 0))); } },
  explorador: { modelo: MODELO.ESCOLTA, escala: (c) => c.radio * 1.1, retoque: (n, l) => { if (n.startsWith('canon')) l.s = [0.001, 0.001, 0.001]; if (n.startsWith('ala')) l.s = [1.3, 1, 0.7]; } },
});
/** Lo que mide cada nave de la flota pilotada y dónde tiene las toberas: derecha, arriba, popa y anchura, en su modelo (herramientas/arte/flota.py). */
const TALLA_FLOTA = Object.freeze({ EXPLORADORA: 0.56, INTERCEPTOR: 0.56, BOMBARDERO: 0.58, ESCOLTA: 0.60, ARCA: 0.62, CORBETA_KERA: 0.62, LANZA_SSAR: 0.56, COLOSO_SSAR: 0.64 });
const TOBERAS_FLOTA = Object.freeze({ EXPLORADORA: [[0, 0.02, 0.98, 0.105], [0.15, -0.045, 0.82, 0.05]], INTERCEPTOR: [[0.115, 0.03, 0.94, 0.092]], BOMBARDERO: [[0.40, 0.035, 0.90, 0.08], [0.68, 0.035, 0.87, 0.08]], ESCOLTA: [[0.14, 0.02, 0.92, 0.105]], ARCA: [[0, 0, 1.16, 0.13], [0.30, 0, 1.02, 0.085]], CORBETA_KERA: [[0.095, 0.05, 1.08, 0.076]], LANZA_SSAR: [[0.115, 0.03, 0.98, 0.078]], COLOSO_SSAR: [[0.19, -0.07, 1.14, 0.105], [0.19, 0.18, 1.14, 0.105]] });
/** Con qué modelo, talla y toberas se dibuja la nave que se pilota si no es la de Chispa: de la flota o prestada. null si es la suya. */
const otraNave = (nave) => (nave?.prestada ? PRESTADAS[nave.prestada] : nave?.flota ? { modelo: MODELO_DE_FLOTA[nave.flota], talla: TALLA_FLOTA[nave.flota], toberas: TOBERAS_FLOTA[nave.flota] } : null);
const toberasDeOtra = ({ talla: e, toberas }) => toberas.flatMap(([x, y, z, r]) => (x ? [-x, x] : [0]).map((l) => [l * e, y * e, z * e, r * e]));
const giroX = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
/** Las toberas de lo que vuela solo: derecha, arriba y popa, y de qué color empuja. */
const COLAS = Object.freeze({ cisterna: [[0.27, 0, 0.83], 'motor'], mercante: [[0.33, 0.03, 0.62], 'fuego'], familia: [[0.33, 0.03, 0.62], 'fuego'], delegado: [[0.13, -0.04, 0.69], 'fuego'], fugitivo: [[0.45, 0.05, 1.12], 'enemigo'], comandante: [[0.25, 0.04, 0.88], 'fuego'] }), CAZAS = Object.freeze(['interceptor', 'explorador', 'comandante']);
/** Las del Chatarrero no van a pares: una grande a un lado y dos chicas al otro. */
const DESPAREJAS = Object.freeze([[-0.50, 0, 1.00, 0.30], [0.46, 0.17, 0.90, 0.17], [0.46, -0.16, 0.90, 0.17]]);
const HUMO = Object.freeze({ fugitivo: ['MOTOR_1', 'MOTOR_2'] });
/** Los modelos que pide lo que hay ahora en la salida. */
export const modelosDeSalida = ({ nave = null, cuerpos = [] }) => [...new Set([...(nave ? [MODELO.CABINA, ...(otraNave(nave) ? [otraNave(nave).modelo] : []), ...(nave.companera ? [MODELO[`C_${nave.companera.quien}`]] : []), ...modelosDeAccesorio(nave.accesorio)] : []), ...cuerpos.flatMap((c) => { const f = FORMA[c.comoTu ? 'nadie' : c.modelo]; return f ? [f.modelo, ...(f.encima ? [f.encima] : [])] : []; })])].sort();

/** Lo que echa humo cuando se avería cada pieza de la nave, en sus ejes: derecha, arriba y popa. */
const SITIO = Object.freeze({ MOTOR: [0.08, 0, 0.42], PROPULSORES: [0.45, -0.03, 0.33], REACTOR: [0, 0.02, 0.11], ESCUDO: [0.12, 0.04, -0.20], BLINDAJE: [-0.14, 0.03, -0.30], ARMA_I: [-0.279, -0.05, -0.08], ARMA_D: [0.279, -0.05, -0.08], SENSORES: [0, -0.03, -0.50], BODEGA: [-0.18, -0.10, 0.13] });
const GRAVE = 45;
// El casco, como elipsoide: de dónde a dónde llega en cada eje. Un golpe se pinta donde esa superficie, no en el aire de alrededor.
const CASCO = Object.freeze([0.42, 0.10, 0.62]), CASCO_CAZA = Object.freeze([0.75, 0.22, 0.85]), MARCA = 0.15, LEJOS_MARCA = 14;
const enCasco = (l, ejes, k) => { const d = Math.hypot(l[0] / (ejes[0] * k), l[1] / (ejes[1] * k), l[2] / (ejes[2] * k)) || 1; return l.map((v) => v / d); };
/** Las quemaduras que se ven ahora: [{ pos, radio, calor, fuerza }], las de la nave de Chispa primero y luego las más cercanas al ojo. */
export function marcasDeSalida({ nave, cuerpos = [] }, ojo) {
  const lista = [], poner = (c, l, radio, calor, fuerza) => lista.push({ pos: sumar(sumar(sumar(c.pos, c.ejes.derecha, l[0]), c.ejes.arriba, l[1]), c.ejes.frente, -l[2]), radio, calor, fuerza });
  if (nave && !nave.cabina) {
    for (const m of nave.marcas || []) poner(nave, enCasco(m.local, CASCO, 1), MARCA * (0.7 + 0.5 * m.fuerza), m.calor, m.fuerza);
    for (const [pieza, n] of Object.entries(nave.averias || {})) if (n < GRAVE) poner(nave, enCasco(SITIO[pieza], CASCO, 1), MARCA * 1.25, 0.35, 1 - n / GRAVE * 0.5); // lo que ya venía roto se ve desde que sale del puerto
  }
  const cerca = cuerpos.filter((c) => c.marcas?.length && Math.hypot(...restar(c.pos, ojo)) < LEJOS_MARCA).sort((a, b) => Math.hypot(...restar(a.pos, ojo)) - Math.hypot(...restar(b.pos, ojo)));
  for (const c of cerca) for (const m of c.marcas) poner(c, enCasco(m.local, CASCO_CAZA, c.radio), c.radio * 0.5 * (0.6 + 0.5 * m.fuerza), m.calor, m.fuerza);
  return lista.slice(0, MARCAS_MAX);
}

function matriz({ pos, ejes: { derecha, arriba, frente } }, escala, altura, alReves) {
  const s = alReves ? -1 : 1; // hacia −Z: derecha y popa; hacia +Z, media vuelta
  return new Float32Array([...derecha.map((v) => -v * s * escala), 0, ...arriba.map((v) => v * escala), 0, ...frente.map((v) => v * s * escala), 0, ...sumar(pos, arriba, -altura * escala), 1]);
}

// La pintura de la nave: el casco y sus remates. El resto de materiales queda como lo trae el modelo; la cerámica es la suya.
const PINTURAS = Object.freeze({ RESCATE: [[0.62, 0.17, 0.03], [0.75, 0.72, 0.66]], TURQUESA: [[0.03, 0.34, 0.36], [0.72, 0.55, 0.22]], NOCHE: [[0.035, 0.05, 0.12], [0.30, 0.42, 0.72]], CORAL: [[0.66, 0.16, 0.15], [0.80, 0.62, 0.45]] });
export function pintar(pintura, brillo) {
  const c = PINTURAS[pintura]; if (!c) return null;
  return (m) => [...(m.nombre === 'casco' ? c[0] : m.nombre === 'cobre' ? c[1] : m.color), m.emite * brillo];
}
// La cabina, desde el asiento (herramientas/arte/cabina.py): el modelo va donde están los ojos y mira con la nave.
const CUADRO = Object.freeze({ inclina: 0.62, y: -0.262, z: 0.62, radar: 0.056, sale: 0.017 }), POCO = Object.freeze({ casco: 0.45, energia: 0.2, calor: 0.8 });
const sinSigno = (v) => Math.max(0.001, Math.min(1, v)), EN_X = [1, 0, 0], EN_Z = [0, 0, 1];
function colocarCabina(pon, { ejes, toberas, escudo, cabina: c }) {
  const alarma = c.golpe > 0.05 || c.casco < POCO.casco || c.calor > POCO.calor, atras = toberas.principal - toberas.freno;
  const mover = (l, adelante, lado) => { l.r = porGiro(porGiro(l.r, giroDe(EN_X, adelante * 0.20)), giroDe(EN_Z, lado * 0.22)); };
  pon('cabina', MODELO.CABINA, c.ojo, {
    ver: 2, mundo: matriz({ pos: c.ojo, ejes }, 1, 0, false),
    retoque(n, l) {
      if (n.startsWith('palanca_i')) mover(l, atras, toberas.lateral); else if (n.startsWith('palanca_d')) mover(l, Math.max(-1, Math.min(1, -c.giro[0] * 0.5)), Math.max(-1, Math.min(1, -c.giro[1] * 0.5)));
      else { const b = /^barra_([a-z]+)/.exec(n)?.[1]; if (b) l.s = [sinSigno(c[b]), 1, 1]; }
    },
    tinte: (m) => (m.nombre === 'luz_roja' ? [...m.color, alarma ? 1.6 : 0.12] : m.nombre === 'cobre' && escudo > 0.02 ? [0.35, 0.95, 1.0, 0.9 * escudo] : [...m.color, m.emite * (c.energia < POCO.energia && m.nombre.startsWith('luz') ? 0.35 : 1)]),
  });
}
/** Un punto del radar del cuadro, en la escena. `x` a la derecha e `y` hacia delante, de −1 a 1. */
function enRadar({ ejes: { derecha, arriba, frente }, cabina: { ojo } }, x, y) {
  const s = Math.sin(CUADRO.inclina), k = Math.cos(CUADRO.inclina), v = y * CUADRO.radar + 0.004;
  return sumar(sumar(sumar(ojo, derecha, x * CUADRO.radar), arriba, CUADRO.y + v * k + CUADRO.sale * s), frente, CUADRO.z + v * s - CUADRO.sale * k);
}
function contactos(pincel, nave, t, quieto) {
  for (const { pos, avisa } of nave.cabina.contactos) {
    const v = restar(pos, nave.pos), d = largo(v) || 1, { derecha, frente } = nave.ejes, x = v[0] * derecha[0] + v[1] * derecha[1] + v[2] * derecha[2], y = v[0] * frente[0] + v[1] * frente[1] + v[2] * frente[2], k = Math.min(1, d / nave.cabina.alcance) / (Math.hypot(x, y) || 1);
    pincel.halo(enRadar(nave, x * k, y * k), COLORES.enemigo, avisa && !quieto ? 0.6 + 0.4 * Math.sin(t * 18) : 0.8, avisa ? 0.016 : 0.011);
  }
}
export function colocarSalida(pon, { nave, cuerpos = [], pintura = null, clase = 1, propias = null }, t = 0) {
  if (nave?.cabina) colocarCabina(pon, nave);
  const otra = otraNave(nave); if (otra && !nave.cabina) { const k = 0.5 + 1.2 * nave.toberas.principal; pon('nave-propia', otra.modelo, nave.pos, { mundo: matriz(nave, otra.talla, 0, false), radio: 0.7, tinte: (m) => [...m.color, m.emite * (m.nombre === 'luz_fria' || m.nombre === 'energia_e' ? k : 1)] }); }
  else if (nave && !nave.cabina) {
    pon('nave-propia', MODELO.NAVE, nave.pos, { mundo: matriz(nave, ESCALA, PIVOTE, true), capas: [{ anim: 'Aterrizar', t: 0, bucle: false }], retoque: vestirNave(nave.piezas, clase, nave.culata), brillo: () => 1 + nave.toberas.principal * 3, tinte: pintar(pintura, 1 + nave.toberas.principal * 3) });
  }
  colocarCompanera(pon, nave, t); colocarAccesorio(pon, nave, t);
  for (const c of cuerpos) {
    if (c.comoTu) { const v = c.viste, tinta = v ? v.pintura : pintura; if (!c.oculto) pon(c.id, MODELO.NAVE, c.pos, { mundo: matriz(c, ESCALA, PIVOTE, true), capas: [{ anim: 'Aterrizar', t: 0, bucle: false }], retoque: vestirNave(v ? v.piezas : propias || nave?.piezas, v?.clase || clase, null), brillo: () => 1 + 2 * (c.empuje || 0), tinte: pintar(tinta, 1 + 2 * (c.empuje || 0)) }); continue; }
    const f = FORMA[c.modelo]; if (!f || (c.modelo === 'visitante_negro' && c.oculto)) continue;
    const mundo = matriz(c, f.escala ? f.escala(c) : 1, f.altura || 0, false), radio = typeof f.hasta === 'function' ? f.hasta(c) : f.hasta || c.radio; if (f.encima) pon(`${c.id}-veta`, f.encima, c.pos, { mundo, radio, cual: 1, brillo: () => 1.1 });
    pon(c.id, f.modelo, c.pos, { mundo, radio, retoque: f.retoque ? (n, l) => f.retoque(n, l, c, t) : null, ...(f.tinte ? { tinte: f.tinte(c) } : {}), ...(f.cual ? { cual: f.cual } : {}), roto: f.quema ? f.quema(c) : c.dano ?? c.roto ? () => Math.min(CHAMUSCA, (c.dano ?? c.roto) * 0.5) : null });
  }
}

/** Humo y chispas de una pieza rota. */
function arder(pincel, pos, t, semilla, fuerza, quieto) {
  pincel.halo(pos, COLORES.fuego, 0.16 * fuerza, 0.3); if (quieto) return;
  for (let i = 0; i < 2; i++) { const k = (t * 0.9 + i / 2 + semilla) % 1; pincel.fuego(sumar(pos, [Math.sin(semilla * 9 + i) * 0.05, k * 0.25, Math.cos(semilla * 7 + i) * 0.05]), COLORES.fuego, 0.35 * fuerza * (1 - k), 0.10 + 0.14 * k, k); }
}

/** La estela de fuego de un caza muy tocado: se le sigue con la vista aunque se aleje. */
function humear(pincel, c, t, fuerza) {
  for (let i = 0; i < 6; i++) { const k = (t * 1.3 + i / 6) % 1, p = sumar(c.pos, c.ejes.frente, -c.radio * 0.7 - k * 1.5 * fuerza); pincel.fuego([p[0] + Math.sin(i * 5 + t * 3) * 0.07 * k, p[1] + Math.cos(i * 3 + t * 2) * 0.07 * k, p[2]], COLORES.fuego, 0.5 * fuerza * (1 - k), 0.09 + 0.2 * k, k); }
}

/** Un rayo: quebrado, y distinto cada vez que salta. */
function rayo(pincel, [a, b], color, fuerza, t, quieto) {
  const n = 7, salto = quieto ? 0 : Math.floor(t * 18), de = (i, k) => (Math.sin(i * 12.9898 + salto * 78.233 + k * 37.719) * 43758.5453) % 1, largo = Math.hypot(...b.map((v, i) => v - a[i])); let antes = a;
  for (let i = 1; i <= n; i++) { const k = i / n, va = Math.sin(k * Math.PI) * largo * 0.13, p = i === n ? b : a.map((v, e) => v + (b[e] - v) * k + de(i, e) * va); pincel.trazo(antes, p, color, fuerza, 0.05 + 0.02 * Math.min(4, largo) * 0.5); antes = p; }
}
function luces(pincel, lista, t, quieto) {
  for (const l of lista) {
    const color = COLORES[l.color] || COLORES.cable; if (l.trazo) { if (l.rayo) rayo(pincel, l.trazo, color, l.fuerza, t, quieto); else pincel.trazo(l.trazo[0], l.trazo[1], color, Math.min(1, l.fuerza), l.ancho || 0.03); continue; }
    pincel.halo(l.pos, color, l.fuerza, l.radio); if (l.radio < 1.2) pincel.halo(l.pos, color, l.fuerza * 0.7, l.radio * 0.35);
  }
}

/** Un motor tocado no empuja parejo: el lado herido se apaga a trompicones y suelta una estela torcida. `lado`: 1 derecha, -1 izquierda. */
const petardea = (c, lado, t) => (!c.cojea || lado !== c.tuerto ? 1 : Math.sin(t * 23 + c.pos[0]) + Math.sin(t * 37) > 2.2 * c.cojea - 0.6 ? 0.55 : 0.04);
function estelaTocada(pincel, c, cola, tinta, t, quieto) {
  for (const lado of [-1, 1]) {
    const boca = sumar(cola, c.ejes.derecha, lado * c.radio * 0.32), k = quieto ? (lado === c.tuerto ? 0.1 : 1) : petardea(c, lado, t), malo = lado === c.tuerto, largo = (0.12 + 0.35 * (c.empuje || 0)) * k;
    pincel.halo(boca, malo ? COLORES.fuego : tinta, 0.12 + 0.3 * k, 0.2); if (!quieto) pincel.trazo(boca, sumar(sumar(boca, c.ejes.frente, -largo), c.ejes.derecha, malo ? lado * 0.14 * Math.sin(t * 19) : 0), malo ? COLORES.fuego : tinta, 0.8 * k, 0.045, 1);
    if (malo) for (let i = 1; i < 4; i++) pincel.halo(sumar(sumar(boca, c.ejes.frente, -0.22 * i), c.ejes.arriba, quieto ? 0 : 0.06 * Math.sin(t * 5 + i * 2)), COLORES.fuego, 0.16 / i, 0.12 + 0.06 * i); // el hilo de humo que deja
  }
}
/** El arpón: mientras lo tensa, un aro que se cierra sobre tu nave (cuando se cierra, sale); enganchado, el cable. */
function arponDe(pincel, c) {
  const de = sumar(c.pos, c.ejes.frente, c.radio * 0.9), { a, tira, falta } = c.arpon;
  if (tira) { pincel.trazo(de, a, COLORES.alerta, 0.95, 0.03); pincel.anillo(a, COLORES.alerta, 0.9, 0.7); return; }
  pincel.halo(de, COLORES.alerta, 0.5 + 0.5 * (1 - falta), 0.4); pincel.anillo(a, falta < 0.35 ? COLORES.senal : COLORES.alerta, 0.9, 0.6 + 2.2 * falta); pincel.anillo(a, COLORES.cable, 0.45, 0.6);
}

export function efectosSalida(pincel, { nave, cuerpos = [], cable, aro, manchas = [], luces: brillan = [] }, quieto, t = 0) {
  luces(pincel, brillan, t, quieto);
  if (aro) pincel.aro(aro.pos, aro.hacia, aro.alerta ? COLORES.alerta : COLORES.cable, 0.82, aro.radio);
  for (const m of manchas) { // refrigerante que perdió el remolcador: una mancha que late, y la que toca, más viva
    const late = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.2 + m.pos[0]), k = m.toca ? 1 : 0.35;
    pincel.halo(m.pos, COLORES.senal, (0.22 + 0.16 * late) * k, m.radio); for (let i = 0; i < 5; i++) { const a = i * 2.4 + m.pos[2]; pincel.halo(sumar(m.pos, [Math.cos(a) * m.radio * 0.4, Math.sin(a * 1.7) * m.radio * 0.3, Math.sin(a) * m.radio * 0.4]), COLORES.senal, 0.28 * k, 0.16); }
  }
  if (cable?.desde && cable.hasta) {
    const color = cable.tension >= AMARILLO ? COLORES.alerta : COLORES.cable;
    pincel.trazo(cable.desde, cable.hasta, color, 0.95, 0.018); pincel.anillo(cable.hasta, color, 0.8, 0.1);
  }
  for (const c of cuerpos) {
    if (c.modelo === 'chatarrero' && !c.caido) for (const [x, y, z, r] of DESPAREJAS) { const p = sumar(sumar(sumar(c.pos, c.ejes.derecha, x), c.ejes.arriba, y), c.ejes.frente, -z), e = (0.25 + 0.75 * Math.min(1, c.empuje || 0)) * (quieto ? 1 : petardea(c, Math.sign(x), t)); pincel.halo(p, COLORES.fuego, 0.3 + 0.3 * e, r * 1.5); if (!quieto) pincel.chorro(p, sumar(p, c.ejes.frente, -0.25 - 0.55 * e), COLORES.fuego, 0.8 * e, r, 0.2); }
    if (!c.caido && CAZAS.includes(c.modelo)) { const cola = sumar(c.pos, c.ejes.frente, -c.radio * 1.1); const suya = COLORES[c.aliado ? 'velo' : 'enemigo']; if (c.cojea && c.modelo !== 'chatarrero') estelaTocada(pincel, c, cola, suya, t, quieto); else pincel.halo(cola, suya, 0.35, 0.3); if (!quieto && !(c.cojea && c.modelo !== 'chatarrero')) pincel.trazo(cola, sumar(cola, c.ejes.frente, -0.12 - 0.35 * (c.empuje || 0)), suya, 0.8, 0.05, 1); }
    if (c.arpon && !c.caido) arponDe(pincel, c);
    // La pieza al aire mientras carga o arranca: late y lleva un aro, para verla sin depender del color.
    if (c.alAire && !c.caido) { const p = sumar(c.pos, c.ejes.frente, c.radio * (c.alAire === 'ARMA' ? 0.95 : -0.95)), v = quieto ? 0.8 : 0.65 + 0.35 * Math.sin(t * 22), color = c.critica ? COLORES.senal : COLORES.alerta; pincel.halo(p, color, 0.75 * v, c.critica ? 0.75 : 0.5); pincel.anillo(p, color, 0.8, c.radio * (c.critica ? 0.62 : 0.42)); }
    if (c.marcado && !c.caido) pincel.anillo(c.pos, COLORES.cable, 0.7, c.radio * 1.5);
    if (c.comoTu && !c.oculto) { // otra nave como la tuya, llevada por alguien: sus toberas y su escudo
      const tinta = COLORES[tintaDe(c.viste?.piezas)] || COLORES.motor, e = Math.min(1, 0.25 + (c.empuje || 0)); for (const [x, y, z, r] of toberasDe(c.viste?.piezas)) { const b = sumar(sumar(sumar(c.pos, c.ejes.derecha, x), c.ejes.arriba, y), c.ejes.frente, -z); pincel.halo(b, tinta, 0.3 + 0.4 * e, r * 2.2); if (!quieto) pincel.chorro(b, sumar(b, c.ejes.frente, -(0.12 + 0.5 * e)), tinta, 0.35 + 0.6 * e, r * 1.6, 0.35); }
      if (c.cupula) { pincel.anillo(c.pos, TINTE.escudo, 0.6, 0.74); pincel.halo(c.pos, TINTE.escudo, 0.16, 1.1); }
    }
    if (c.resto && !quieto) pincel.halo(c.pos, COLORES.cable, 0.16 + 0.08 * Math.sin(t * 4), 0.45);
    if (FORMA[c.modelo]?.vacio) motoresDelVacio(pincel, c, COLORES, t, quieto);
    const cola = COLAS[c.modelo]; if (cola) for (const lado of [-1, 1]) {
      const [[x, y, z], tinta] = cola, p = sumar(sumar(sumar(c.pos, c.ejes.derecha, lado * x), c.ejes.arriba, y), c.ejes.frente, -z), pieza = HUMO[c.modelo]?.[(lado + 1) / 2];
      if (pieza && c.piezas?.[pieza]) { arder(pincel, p, t, lado + 2, 1.6, quieto); continue; }
      const empuje = Math.min(1, c.empuje || 0); pincel.halo(p, COLORES[tinta], 0.25 + 0.45 * empuje, 0.2); if (!quieto && empuje > 0.05) pincel.trazo(p, sumar(p, c.ejes.frente, -0.12 - 0.4 * empuje), COLORES[tinta], 0.85, 0.06, 1);
    }
    const dano = c.dano ?? c.roto ?? 0; if (c.modelo === 'nodriza' || c.modelo === 'fugitivo' || c.jefe) continue; if (dano > 0.3) arder(pincel, sumar(c.pos, c.ejes.frente, -c.radio * 0.5), t, c.radio, dano, quieto);
    if (dano > 0.5 && c.ejes && !quieto) humear(pincel, c, t, c.caido ? 1.6 : (dano - 0.3) * 1.3);
  }
  atarAccesorio(pincel, nave, COLORES, AMARILLO);
  if (nave?.cabina) contactos(pincel, nave, t, quieto);
  if (!nave || nave.cabina) return;
  const { pos, ejes: { derecha, frente, arriba }, toberas } = nave, tinta = nave.impulso && !nave.piezas?.MOTOR?.endsWith('FUSION') ? COLORES.impulso : COLORES[tintaDe(nave.piezas)], largo = nave.impulso ? 0.95 : 0.55;
  const chorro = (origen, eje, empuje, l = 0.55) => {
    const potencia = Math.abs(empuje); if (potencia < 0.02) return;
    pincel.halo(origen, tinta, potencia * 0.6, 0.12); pincel.chorro(origen, sumar(origen, eje, empuje * l), tinta, 0.9, 0.05, 0);
  };
  // El fogonazo en la boca de cada cañón, mientras se echa atrás.
  nave.culata?.forEach((k, i) => { if (k < 0.25) return; const tipo = nave.piezas?.[i ? 'ARMA_D' : 'ARMA_I'], [x, y, z] = bocaDe(tipo, i), p = sumar(sumar(sumar(pos, derecha, x), arriba, y), frente, -z), c = tipo === 'ARMA_RIEL' ? TINTE.riel : tipo === 'ARMA_PLASMA' ? TINTE.plasma : tipo === 'ARMA_MISILES' ? COLORES.fuego : TINTE.propio; pincel.bola(p, c, 0.8 * k, 0.03 + 0.06 * k); pincel.halo(p, c, 0.30 * k, 0.26); if (!quieto) pincel.trazo(sumar(p, frente, 0.10 + 0.24 * k), p, c, k, 0.045, 0.6); });
  // Las toberas de popa, donde las tiene el motor que lleva. Un motor roto tose.
  const motor = nave.averias?.MOTOR ?? 100, tose = motor < GRAVE && !quieto ? 0.45 + 0.55 * Math.abs(Math.sin(t * 23) * Math.sin(t * 7.3)) : 1, empuja = Math.max(toberas.principal, nave.impulso ? 0.9 : toberas.freno > 0.05 ? 0 : 0.32 * (nave.marcha || 0)) * tose; // a velocidad de crucero no empuja, pero sigue encendido
  if (empuja > 0.02) for (const [x, y, z, r] of otraNave(nave) ? toberasDeOtra(otraNave(nave)) : toberasDe(nave.piezas)) {
    const ancho = r * 1.1;
    const boca = sumar(sumar(sumar(pos, derecha, x), arriba, y), frente, -z), l = (0.16 + largo * empuja) * (0.7 + r * 8);
    pincel.halo(boca, tinta, 0.35 + 0.5 * empuja, ancho * 2.1); pincel.chorro(boca, sumar(boca, frente, -l), tinta, 0.35 + 0.65 * empuja, ancho * (nave.impulso ? 1.9 : 1.6), nave.impulso ? 1 : 0.35);
  }
  for (const lado of [-1, 1]) {
    const proa = sumar(sumar(sumar(pos, derecha, lado * 0.132), arriba, -0.055), frente, 0.41), ala = sumar(sumar(sumar(pos, derecha, lado * 0.45), arriba, -0.03), frente, -0.33); // donde los lleva: en la mejilla y en la punta del ala
    chorro(sumar(proa, frente, 0.05), frente, toberas.freno); chorro(proa, arriba, -toberas.vertical, 0.4); chorro(ala, arriba, -toberas.vertical, 0.4);
  }
  for (const [x, z] of [[0.15, 0.41], [0.47, -0.33]]) chorro(sumar(sumar(pos, derecha, -Math.sign(toberas.lateral) * x), frente, z), derecha, -toberas.lateral, 0.4);
  for (const [pieza, integridad] of Object.entries(nave.averias || {})) if (integridad < GRAVE) { const s = SITIO[pieza]; arder(pincel, sumar(sumar(sumar(pos, derecha, s[0]), arriba, s[1]), frente, -s[2]), t, s[0] + s[2] + 1, 1 - integridad / GRAVE * 0.7, quieto); }
}
/** El escudo de la nave, como burbuja: se enciende al levantarlo y al recibir. */
export const burbujaDeSalida = ({ nave, libre }) => (libre ? (libre.escudo > 0.02 || libre.golpe > 0.02 ? { pos: libre.pos, radio: 0.56, color: libre.agotado ? TINTE.herido : TINTE.escudo, fuerza: 0.38 * libre.escudo + 0.55 * libre.golpe, arco: [...libre.ejes.frente, -1], golpe: [...(libre.haciaGolpe || libre.ejes.frente), libre.golpe] } : null) : nave && !nave.cabina && (nave.escudo > 0.02 || nave.golpe > 0.02) ? { pos: nave.pos, radio: 0.74, color: nave.agotado ? TINTE.herido : TINTE.escudo, fuerza: 0.38 * nave.escudo + 0.55 * (nave.golpe || 0), arco: [...nave.ejes.frente, Math.cos(nave.arco || Math.PI)], golpe: [...(nave.haciaGolpe || nave.ejes.frente), nave.golpe || 0] } : null);
