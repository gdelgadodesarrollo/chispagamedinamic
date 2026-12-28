// Config & LevelDefinitions: todo lo que se ajusta del juego está aquí. Unidades: metros y segundos. El norte es z negativa.
import * as MT from '../motor/comun/mates.js';
import { DEFENSAS, UNIDADES } from './civilizaciones.js';
export const TIPO = Object.freeze({ GRANJA: 'GRANJA', MINA: 'MINA', BARRERA: 'BARRERA', TORRE: 'TORRE', CHOZA: 'CHOZA', CASTILLO: 'CASTILLO' });
export const MONEDA = Object.freeze({ ORO: 'oro', COMIDA: 'comida' });

export const EDIFICIOS = Object.freeze({
  // produce: cuánto lleva cada bulto; cada: segundos por bulto en cada nivel; tope: bultos que caben fuera
  GRANJA: { nombre: 'Granja', moneda: 'oro', costos: [30, 60, 110, 180, 280], da: 'comida', produce: 2, cada: [2.4, 1.5, 1.0, 0.75, 0.55], tope: 10, radio: 1.0 },
  MINA: { nombre: 'Mina', moneda: 'oro', costos: [40, 80, 150, 260, 420], da: 'oro', produce: 5, cada: [2.4, 1.5, 0.95, 0.7, 0.5], tope: 10, radio: 1.0 },
  // espinas: daño que devuelve la barrera a quien la golpea
  BARRERA: { nombre: 'Barrera', moneda: 'oro', costos: [25, 50, 90, 150, 240], hp: [130, 260, 460, 780, 1250], espinas: [2, 4, 7, 12, 18], rehacer: 1 / 3, radio: 0 },
  TORRE: { nombre: 'Torre', moneda: 'oro', costos: [50, 90, 170, 340, 620], dano: [8, 13, 20, 30, 44], cada: [0.95, 0.72, 0.72, 0.62, 0.56], alcance: [5.4, 5.9, 6.4, 6.8, 7.2], radio: 0.7 },
  CHOZA: { nombre: 'Reclutar', moneda: 'comida', costoBase: 10, costoMas: 5, radio: 1.0 },
  CASTILLO: { nombre: 'Refugio', moneda: 'oro', costos: [80, 180, 360, 650], radio: 1.9 },
});
export const CASTILLO = Object.freeze({ hp: [650, 850, 1100, 1450, 1900], danoJugador: [7, 11, 16, 24, 34], reposa: 0.5 });
/** Por encima del último nivel (solo en el modo sin fin) todo sigue creciendo así, y cada mejora cuesta bastante más que la anterior. */
export const SIN_TOPE = Object.freeze({ dano: 1.18, hp: 1.22, espinas: 1.2, danoJugador: 1.18, costos: 1.32, vida: 1.09, aprieta: 1.002, respiro: 0.8, espera: 8, jefeCada: 5, jefeMas: 1.05, jefePesa: 1.7 });
/** Valor del nivel `n` (desde 1) de una lista, también más allá de su final. */
export const val = (L, n, crece = 1) => (n <= L.length ? L[n - 1] : L[L.length - 1] * MT.pot(crece, n - L.length));
/** Especialidades: se eligen al pasar del nivel `en` al siguiente y ya no se cambian. `contra`: cuánto daño le hace a cada enemigo. */
export const RAMAS = Object.freeze({
  TORRE: { en: 2, CANON: { nombre: 'Cañón', texto: 'Golpea a todo el grupo', bueno: 'varanos', malo: 'voladores', dano: 1.25, cada: 1.45, area: 1.7, resto: 0.6, contra: { SOLDADO: 1.25, VOLADOR: 0.35, LADRON: 0.35, BLINDADO: 0.8, GIGANTE: 0.8, JEFE: 0.8 } },
    HIELO: { nombre: 'Hielo', texto: 'Los frena', bueno: 'cadejos y gigantes', malo: 'escudos', dano: 0.9, cada: 1, frio: 1.6, contra: { SOLDADO: 0.9, BRUTO: 1.3, GIGANTE: 1.45, JEFE: 1.45 } },
    RAYO: { nombre: 'Rayo', texto: 'Salta entre enemigos y rompe escudos', bueno: 'voladores y centinelas', malo: 'cadejos y gigantes', dano: 0.95, cada: 0.9, salta: 2, resto: 0.55, escudo: 1.3, contra: { VOLADOR: 1.6, LADRON: 1.6, BLINDADO: 1.2, BRUTO: 0.75, GIGANTE: 0.65, JEFE: 0.8 } },
    VENENO: { nombre: 'Veneno', texto: 'Envenena 4 segundos y atraviesa escudos', bueno: 'gigantes y escudos', malo: 'grupos grandes', dano: 0.45, cada: 1, veneno: 4, atraviesa: true, compra: true, contra: { SOLDADO: 0.8, GIGANTE: 1.3, JEFE: 1.2, BLINDADO: 1.3 } },
    MORTERO: { nombre: 'Mortero', texto: 'Llega lejísimos y golpea una zona grande', bueno: 'grupos lejanos', malo: 'voladores', dano: 2.4, cada: 2.7, alcance: 1.55, area: 2.5, resto: 0.75, compra: true, contra: { VOLADOR: 0.1, LADRON: 0.1, GIGANTE: 0.8, JEFE: 0.8 } }, ...DEFENSAS },
  BARRERA: { en: 1, MURO: { nombre: 'Muro', texto: 'Mucha más vida', hp: 1.6 }, FUEGO: { nombre: 'Fuego', texto: 'Quema a los que se paran', quema: [5, 9, 16, 28, 46] }, PEGA: { nombre: 'Pegamento', texto: 'Los frena y reciben mucho más daño', debil: 0.6, frio: 1.2 } },
});
/** Quien está parado golpeando una barrera recibe más daño de todo. */
export const DEBIL = 0.3;
/** Las cartas del modo sin fin: una de tres tras cada oleada. Se suman; `max` es cuántas veces se puede coger. */
export const CARTAS = Object.freeze({
  FILO: { nombre: 'Munición pesada', texto: 'Las torres hacen un 15 % más de daño', suma: 0.15 }, CADENCIA: { nombre: 'Engrase', texto: 'Las torres disparan un 12 % más rápido', suma: 0.12, max: 6 }, ALCANCE: { nombre: 'Miras largas', texto: 'Las torres alcanzan un 10 % más', suma: 0.10, max: 3 },
  METRALLA: { nombre: 'Metralla', texto: 'La explosión del cañón es un 25 % más grande', suma: 0.25, max: 3, rama: 'CANON' }, ESCARCHA: { nombre: 'Escarcha', texto: 'Los congelados reciben un 15 % más de daño', suma: 0.15, max: 4, rama: 'HIELO' }, CADENA: { nombre: 'Cadena', texto: 'El rayo salta a un enemigo más', suma: 1, max: 3, rama: 'RAYO' },
  RECARGA: { nombre: 'Corazón rápido', texto: 'El pulso y el meteoro recargan un 15 % antes', suma: 0.15, max: 4 }, PULSO: { nombre: 'Pulso enorme', texto: 'El pulso pega un 50 % más y llega más lejos', suma: 0.5, max: 4 }, METEORO: { nombre: 'Lluvia de meteoros', texto: 'El meteoro pega un 40 % más', suma: 0.4, max: 4 }, CHISPA: { nombre: 'Chispa furiosa', texto: 'Chispa hace un 25 % más de daño', suma: 0.25 },
  ORO: { nombre: 'Veta rica', texto: 'Las minas dan un 20 % más de oro', suma: 0.2, max: 4 }, MURO: { nombre: 'Hormigón', texto: 'Las barreras aguantan un 35 % más', suma: 0.35, max: 5 }, REFUGIO: { nombre: 'Blindaje', texto: 'El refugio gana un 20 % de vida y se repara entero', suma: 0.2 }, CUADRILLA: { nombre: 'Café fuerte', texto: 'Los trabajadores van un 25 % más rápido', suma: 0.25, max: 3 },
});
export const JUGADOR = Object.freeze({ vel: 5.4, alcance: 4.9, cada: 0.40, iman: 2.3, critico: 0.12, repara: 7 });
/** La habilidad de Chispa: golpea, empuja y aturde a todo lo que tiene cerca. `veces`: cuántas veces su daño normal. */
/** El pulso de Iria: en vez de aturdir a muchos, cubre una zona unos segundos, repara las barreras y levanta a quien haya caído. */
export const AMPARO = Object.freeze({ radio: 5.2, dura: 4.5, para: 0.65, repara: 0.3, vida: 40, dano: 0.45, aturde: 0.35 });
export const PULSO = Object.freeze({ radio: 4.6, espera: 14, menos: 1, veces: 3, base: 10, aturde: 1.6, empuja: 1.8 });
/** La segunda habilidad: cae donde más juntos están. Se consigue con la primera mejora del refugio. */
export const METEORO = Object.freeze({ busca: 13, radio: 2.6, tarda: 0.8, espera: 30, veces: 7, base: 30, aturde: 1 });
/** Con AFINADO, dónde espera quien no tiene nada que recoger: junto a una mina o granja o, si no hay, cerca del refugio pero fuera del camino. */
export const PUESTO = Object.freeze({ delante: 1.75, ancho: 1.1, corro: 3.5, sitios: 16, camino: 1.5, aviso: 6 });
export const TRABAJADOR = Object.freeze({ vel: 3.1, carga: 3, ayuda: 0.35, cerca: 2.6, repara: 6, tarda: 0.45 });
/** Con la cuadrilla completa, la comida la entrena: cada mejora la hace un poco más rápida. */
export const CUADRILLA = Object.freeze({ costos: [40, 70, 110, 160, 220], cada: 0.12, carga: 1 }); // carga: cuántos bultos más lleva cada uno por mejora
/** Con la cuadrilla al máximo, la comida paga festines: un rato en el que todos trabajan y las torres disparan más rápido. */
export const FESTIN = Object.freeze({ costo: 90, crece: 25, dura: 30, brio: 0.4, torres: 0.2 });
/** Tesoros: aparecen por el mapa al empezar y tras cada oleada; hay que ir a por ellos. Cada oleada valen un poco más. */
export const TESORO = Object.freeze({ oro: 14, comida: 8, crece: 0.14, max: 9, iman: 1.6 });
export const PODER = Object.freeze({ RAYO: { nombre: 'Doble daño', dura: 18 }, BOTAS: { nombre: 'Pies ligeros', dura: 18 }, CURA: { nombre: 'Refugio reparado', cura: 0.15 } });
/** `espera`: segundos quieto en el círculo antes de que cobre. Si no alcanza no cobra, y si te vas a medias devuelve lo puesto. */
/** Ritmo del juego: se cambia con V. La espera del círculo se mide siempre en segundos de reloj. */
export const RITMOS = Object.freeze([1.2, 1.5, 1]);
/** Vender o mover una torre, solo entre oleadas: qué parte de lo pagado vuelve, qué parte cuesta cambiarla de sitio y a qué distancia hay que estar. */
export const MUDANZA = Object.freeze({ vuelve: 0.6, cuesta: 0.15, cerca: 2.6, alejate: -1000 });
/** Los ajustes de ritmo con los que nacen las partidas nuevas. Se guarda en cada una: las grabadas antes, que no lo llevan, se siguen repitiendo con los suyos. */
export const AFINADO = 2;
/** Desde AFINADO 2. `base`: cuánta vida de más lleva la tropa, para compensar que se construye antes. `racha`: cuánto crece cada vez que una oleada acaba sin tocar el refugio; si lo tocan, afloja a la mitad. */
export const APRIETO = Object.freeze({ NORMAL: { base: 1.07, racha: 0, tope: 1 }, DIFICIL: { base: 1.13, racha: 0.05, tope: 1.3 }, PESADILLA: { base: 1.22, racha: 0.1, tope: 1.7 }, INFIERNO: { base: 1.5, racha: 0.12, tope: 2.2 } });
export const PAGO = Object.freeze({ espera: 1.5, /** Con AFINADO. */ agil: 0.6, minimo: 45, segundos: 0.8 });
/** Golpear mucho rato lo mismo enfurece: así ninguna reparación aguanta para siempre. */
export const FURIA = Object.freeze({ tras: 10, crece: 0.15 });
/** `aprieta` y `doble`, para el modo sin fin: cuánto más sube cada oleada y cuándo llegan las mutaciones de dos en dos. */
export const DIFICULTAD = Object.freeze({ NORMAL: { nombre: 'Normal', aprieta: 1, doble: 20 }, DIFICIL: { nombre: 'Difícil', aprieta: 1.025, doble: 14 }, PESADILLA: { nombre: 'Pesadilla', aprieta: 1.05, doble: 8 }, INFIERNO: { nombre: 'Infierno', aprieta: 1.08, doble: 4, nota: 'Casi nadie sale vivo. El enemigo estudia tu defensa y responde a ella: sin un plan no se gana.' } });
/** De la más suave a la más dura. */
export const ORDEN_DIFICULTAD = Object.freeze(Object.keys(DIFICULTAD));
/** La dureza de un nivel. Infierno parte de la de Pesadilla: lo que la separa está en APRIETO y en lo que hace la IA. */
export const durezaDe = (D, dificultad) => D[dificultad] ?? D.PESADILLA;

export const ENEMIGOS = Object.freeze({
  SOLDADO: { nombre: 'Varano', plural: 'varanos', hp: 24, vel: 1.75, dano: 5, cada: 1.0, oro: 4, tam: 1, radio: 0.34, alcance: 0.55 },
  BRUTO: { nombre: 'Cadejo', plural: 'cadejos', hp: 125, vel: 1.15, dano: 18, cada: 1.5, oro: 16, tam: 1.55, radio: 0.55, alcance: 0.8, empuja: true },
  VOLADOR: { nombre: 'Alicanto', plural: 'alicantos', pista: 'vuelan por encima de las barreras', hp: 34, vel: 1.9, dano: 7, cada: 1.2, oro: 7, tam: 1.25, radio: 0.4, alcance: 0.6, alto: 1.25, vuela: true },
  LADRON: { nombre: 'Urraca', plural: 'urracas', pista: 'roban oro de las minas y huyen', hp: 46, vel: 2.5, dano: 0, cada: 1.0, oro: 14, tam: 1.1, radio: 0.4, alcance: 0.6, alto: 1.0, vuela: true, roba: { base: 6, crece: 2, golpes: 6 } },
  BLINDADO: { nombre: 'Centinela', plural: 'centinelas', pista: 'solo Chispa rompe bien su escudo', hp: 90, escudo: 70, vel: 1.05, dano: 16, cada: 1.5, oro: 22, tam: 1.2, radio: 0.5, alcance: 0.7, empuja: true },
  JEFE: { nombre: 'La Llorona', plural: 'lloronas', pista: 'llama a sus hijos y su llanto apaga las torres cercanas', hp: 1500, vel: 0.66, dano: 70, cada: 2.6, oro: 260, tam: 3.3, radio: 1.25, alcance: 1.5, empuja: true, area: 3.4, jefe: { cada: 7, llama: 4, ruge: 7, apaga: 2.6 } },
  GIGANTE: { nombre: 'Mapinguarí', plural: 'mapinguaríes', hp: 740, vel: 0.72, dano: 60, cada: 2.6, oro: 110, tam: 2.45, radio: 1.0, alcance: 1.3, empuja: true, area: 3.0 },
  COLECCIONISTA: { nombre: 'El Coco', plural: 'cocos', pista: 'roba torres: ponte al lado y vuelven', hp: 1350, vel: 0.66, dano: 60, cada: 2.6, oro: 260, tam: 3.0, radio: 1.1, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 13 } },
  ESPEJO: { nombre: 'Tezcatlipoca', plural: 'tezcatlipocas', pista: 'cuando brilla copia tus poderes', hp: 1450, vel: 0.68, dano: 60, cada: 2.6, oro: 260, tam: 3.0, radio: 1.1, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 15 } },
  DEVORAMUNDOS: { nombre: 'Cipactli', plural: 'cipactlis', pista: 'marca un edificio: ponte al lado para salvarlo', hp: 1550, vel: 0.62, dano: 75, cada: 2.8, oro: 260, tam: 3.2, radio: 1.25, alcance: 1.5, empuja: true, area: 3.4, jefe: { cada: 11 } },
  RELOJERO: { nombre: 'Itzamná', plural: 'itzamnás', pista: 'hace retroceder a los suyos', hp: 1350, vel: 0.7, dano: 60, cada: 2.4, oro: 260, tam: 2.8, radio: 1.1, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 12 } },
  MERCADER: { nombre: 'El Familiar', plural: 'familiares', pista: 'ofrece tratos que también lo fortalecen', hp: 1400, vel: 0.66, dano: 60, cada: 2.6, oro: 260, tam: 2.9, radio: 1.1, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 14 } },
  COLMENA: { nombre: 'Ah Muzen Cab', plural: 'ah muzen cab', pista: 'sus nidos la curan: sal a romperlos', hp: 1150, vel: 0.6, dano: 60, cada: 2.6, oro: 260, tam: 3.0, radio: 1.2, alcance: 1.4, empuja: true, area: 3, jefe: { cada: 9 } },
  ESTELAR: { nombre: 'Mictlantecuhtli', plural: 'mictlantecuhtlis', pista: 'junta dos poderes', hp: 1650, vel: 0.66, dano: 75, cada: 2.6, oro: 320, tam: 3.3, radio: 1.25, alcance: 1.5, empuja: true, area: 3.4, jefe: { cada: 10 } },
  NIDO: { nombre: 'Panal', plural: 'panales', hp: 130, vel: 0, dano: 0, cada: 9, oro: 0, tam: 1.3, radio: 0.6, alcance: 0 },
  ...UNIDADES,
});
/** Lo que las torres le quitan a un escudo por cada punto de daño; Chispa y su pulso le quitan `chispa`. */
export const ESCUDO = Object.freeze({ torre: 0.25, chispa: 1.5 });

/** Curva suave por unos puntos: [{ x, z, s }] cada ~0.5 m, con el largo recorrido. */
export function trazar(puntos, paso = 0.5) {
  const P = (i) => puntos[Math.min(puntos.length - 1, Math.max(0, i))], sale = []; let s = 0;
  for (let i = 0; i + 1 < puntos.length; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(2, Math.round(MT.hypot(c[0] - b[0], c[1] - b[1]) / paso));
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, q = [0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)); const u = sale[sale.length - 1]; if (u) s += MT.hypot(q[0] - u.x, q[1] - u.z); sale.push({ x: q[0], z: q[1], s }); }
  }
  return sale;
}

const T = TIPO;
// Cada grupo de una oleada: [tipo, cuántos, segundos entre uno y otro, cuándo empiezan, por qué camino (-1: repartidos)]
export const NIVELES = Object.freeze([
  {
    id: 1, nombre: 'Paso del Valle', lema: 'Un camino… y un flanco que se abre a mitad de partida', clima: null, grande: 1, fuerza: [1, 1.1, 1.25, 1.5, 1.85, 2.4, 3.2, 4.3], dureza: { NORMAL: 1.85, DIFICIL: 2.15, PESADILLA: 2.45 }, topeTrabajadores: 8, oro: 140, comida: 16, tesoros: 3, primera: 28, espera: 20, zoom: 15.5,
    castillo: [0, 11.2], inicio: [-1.6, 8.0], flanco: { ruta: 1, desde: 5, parte: [0.25, 0.5] },
    rutas: [[[11, -17.6], [4.5, -13], [-7, -10.6], [-9.2, -5], [-1, -2.2], [7.6, 0.2], [6.6, 4.4], [0.6, 5.4], [0, 9.0]], [[-19, 2.6], [-14.6, 5.2], [-10.4, 5.0], [-6.2, 5.7], [-2.4, 6.0], [-0.3, 7.4], [0, 9.0]]], ancho: 1.15,
    pads: [
      { tipo: T.GRANJA, x: -5.6, z: 8.3 }, { tipo: T.GRANJA, x: -8.8, z: 10.4 }, { tipo: T.MINA, x: 5.6, z: 8.2 }, { tipo: T.MINA, x: 8.8, z: 10.6 },
      { tipo: T.CHOZA, x: -4.4, z: 12.6 }, { tipo: T.CASTILLO, x: 3.4, z: 13.6 },
      { tipo: T.TORRE, x: 2.4, z: 1.8 }, { tipo: T.TORRE, x: -4.9, z: -7.0 }, { tipo: T.TORRE, x: -3.4, z: 2.2 }, { tipo: T.TORRE, x: -10.2, z: 1.2 },
      { tipo: T.BARRERA, ruta: 0, en: 0.70 }, { tipo: T.BARRERA, ruta: 0, en: 0.555 }, { tipo: T.BARRERA, ruta: 0, en: 0.93 }, { tipo: T.BARRERA, ruta: 0, en: 0.37 }, { tipo: T.BARRERA, ruta: 1, en: 0.47 },
    ],
    oleadas: [
      [['SOLDADO', 8, 1.1]], [['SOLDADO', 12, 0.9], ['BRUTO', 1, 1, 6]], [['SOLDADO', 14, 0.8], ['BRUTO', 2, 4, 4], ['LADRON', 1, 1, 6]], [['SOLDADO', 17, 0.8], ['BRUTO', 3, 3.4, 3], ['VOLADOR', 4, 1.2, 8]],
      [['SOLDADO', 20, 0.8], ['BRUTO', 3, 3.5, 3], ['GIGANTE', 1, 1, 10]], [['SOLDADO', 24, 0.65], ['BRUTO', 5, 2.6, 4], ['BLINDADO', 2, 5, 6], ['LADRON', 2, 4, 5]], [['SOLDADO', 26, 0.65], ['BRUTO', 7, 2.4, 3], ['VOLADOR', 8, 1.0, 9]], [['SOLDADO', 28, 0.65], ['BRUTO', 7, 2.6, 3], ['BLINDADO', 3, 4, 10], ['LADRON', 2, 5, 12], ['GIGANTE', 2, 11, 8]],
    ],
  },
  {
    id: 2, nombre: 'Doble Muralla', lema: 'Dos caminos a la vez, y cada partida cambian de lado', clima: 'VELA', grande: 1.1, fuerza: [1, 1.1, 1.3, 1.6, 2.0, 2.5, 3.1, 3.7, 4.2, 4.7], dureza: { NORMAL: 1.58, DIFICIL: 1.68, PESADILLA: 1.76 }, topeTrabajadores: 12, oro: 280, comida: 30, tesoros: 4, primera: 34, espera: 22, zoom: 17,
    castillo: [0, 11.8], inicio: [-1.6, 8.4], gira: true,
    rutas: [[[-12.4, -15], [-14.4, -10.4], [-7.6, -8.4], [-6.8, -4.6], [-13.2, -2.8], [-12.6, 2.2], [-6.5, 2.0], [-2, 4.8], [0, 9.6]], [[12.4, -15], [7, -11.8], [13.4, -8.8], [13.2, -4], [6.6, -2.4], [8, 1.7], [4.4, 4.1], [0.8, 5.6], [0, 9.6]]], ancho: 1.15,
    pads: [
      { tipo: T.GRANJA, x: -5.8, z: 8.2 }, { tipo: T.GRANJA, x: -9.0, z: 10.4 }, { tipo: T.MINA, x: 5.8, z: 8.2 }, { tipo: T.MINA, x: 9.0, z: 10.4 }, { tipo: T.MINA, x: 0.4, z: -4.6, rica: 2 },
      { tipo: T.CHOZA, x: -4.4, z: 13.2 }, { tipo: T.CASTILLO, x: 3.4, z: 14.2 },
      { tipo: T.TORRE, x: -2.9, z: 0.0 }, { tipo: T.TORRE, x: 4.4, z: -0.4 }, { tipo: T.TORRE, x: -9.4, z: -1.2 }, { tipo: T.TORRE, x: 9.8, z: -6.6 }, { tipo: T.TORRE, x: -10.8, z: 4.8 }, { tipo: T.TORRE, x: 10.8, z: 3.0 },
      { tipo: T.BARRERA, ruta: 0, en: 0.76 }, { tipo: T.BARRERA, ruta: 1, en: 0.76 }, { tipo: T.BARRERA, ruta: 0, en: 0.40 }, { tipo: T.BARRERA, ruta: 1, en: 0.44 }, { tipo: T.BARRERA, ruta: 0, en: 0.955 },
    ],
    oleadas: [
      [['SOLDADO', 7, 1.1, 0, 0], ['SOLDADO', 6, 1.1, 6, 1]], [['SOLDADO', 8, 1.0, 0, 0], ['SOLDADO', 8, 1.0, 5, 1], ['BRUTO', 1, 5, 9]], [['SOLDADO', 10, 0.85, 0, 0], ['SOLDADO', 10, 0.85, 3, 1], ['BRUTO', 3, 4, 6], ['LADRON', 1, 1, 8]], [['SOLDADO', 12, 0.75, 0, 0], ['SOLDADO', 12, 0.75, 2, 1], ['BRUTO', 4, 3, 5], ['VOLADOR', 6, 1.0, 8]],
      [['SOLDADO', 14, 0.75, 0, 0], ['SOLDADO', 14, 0.75, 2, 1], ['BRUTO', 4, 3, 5], ['GIGANTE', 1, 1, 12, 0]], [['SOLDADO', 17, 0.65, 0, 0], ['SOLDADO', 17, 0.65, 2, 1], ['BRUTO', 6, 2.4, 4], ['BLINDADO', 4, 3, 6], ['LADRON', 2, 4, 6]], [['SOLDADO', 18, 0.65, 0, 0], ['SOLDADO', 18, 0.65, 1, 1], ['BRUTO', 9, 2.0, 3], ['VOLADOR', 12, 0.8, 9]],
      [['SOLDADO', 20, 0.65, 0, 0], ['SOLDADO', 20, 0.65, 1, 1], ['BRUTO', 8, 2.2, 4], ['LADRON', 3, 4, 8], ['GIGANTE', 2, 8, 9]], [['SOLDADO', 22, 0.55, 0, 0], ['SOLDADO', 22, 0.55, 1, 1], ['BRUTO', 11, 1.7, 3], ['BLINDADO', 6, 2.4, 6], ['VOLADOR', 10, 1.0, 10]], [['SOLDADO', 24, 0.55, 0, 0], ['SOLDADO', 24, 0.55, 1, 1], ['BRUTO', 10, 2.0, 4], ['BLINDADO', 6, 2.6, 9], ['LADRON', 3, 5, 10], ['GIGANTE', 3, 9, 8]],
    ],
  },
  {
    // La regla propia: las vetas se agotan. Cada mejora abre filón nuevo, pero al final hay que mudarse a otra mina.
    id: 3, nombre: 'Cantera Helada', lema: 'El refugio en el centro, tres frentes y minas que se agotan', clima: 'NIVAL', grande: 1.1, reserva: [60, 80, 110, 150, 210], fuerza: [1, 1.1, 1.25, 1.5, 1.85, 2.25, 2.7, 3.2, 3.7, 4.2], dureza: { NORMAL: 0.93, DIFICIL: 1.04, PESADILLA: 1.16 }, topeTrabajadores: 12, oro: 320, comida: 30, tesoros: 4, primera: 42, espera: 22, zoom: 17,
    castillo: [0, 1.6], inicio: [-1.8, 4.6], gira: true,
    rutas: [[[3.5, -18.8], [7.4, -14.2], [1.0, -11.6], [-5.0, -9.8], [-3.4, -6.0], [0, -3.8], [0, -0.7]], [[-18.8, -4.6], [-14.0, -6.4], [-11.4, -1.6], [-14.0, 3.0], [-9.6, 5.0], [-5.6, 2.4], [-2.3, 1.6]], [[13.0, 14.6], [8.4, 12.8], [12.6, 8.4], [12.4, 3.8], [7.0, 4.8], [5.2, 1.8], [2.3, 1.6]]], ancho: 1.15,
    pads: [
      { tipo: T.GRANJA, x: -4.4, z: 7.2 }, { tipo: T.GRANJA, x: -7.6, z: 9.8 }, { tipo: T.MINA, x: 4.2, z: 7.6 }, { tipo: T.MINA, x: 1.0, z: 11.6 }, { tipo: T.MINA, x: 4.6, z: -5.2 }, { tipo: T.MINA, x: -9.6, z: -11.0, rica: 2 }, { tipo: T.MINA, x: 13.2, z: -4.8, rica: 2 },
      { tipo: T.CHOZA, x: -0.6, z: 6.6 }, { tipo: T.CASTILLO, x: -3.6, z: 10.8 },
      { tipo: T.TORRE, x: -3.6, z: -2.6 }, { tipo: T.TORRE, x: 8.6, z: 0.4 }, { tipo: T.TORRE, x: -9.0, z: 0.6 }, { tipo: T.TORRE, x: 2.0, z: -8.6 }, { tipo: T.TORRE, x: 9.0, z: 8.0 }, { tipo: T.TORRE, x: -11.4, z: 7.4 },
      { tipo: T.BARRERA, ruta: 0, en: 0.72 }, { tipo: T.BARRERA, ruta: 1, en: 0.87 }, { tipo: T.BARRERA, ruta: 2, en: 0.76 }, { tipo: T.BARRERA, ruta: 0, en: 0.40 }, { tipo: T.BARRERA, ruta: 1, en: 0.42 }, { tipo: T.BARRERA, ruta: 2, en: 0.44 },
    ],
    oleadas: [
      [['SOLDADO', 8, 1.2, 0, 0]], [['SOLDADO', 7, 1.1, 0, 0], ['SOLDADO', 6, 1.1, 5, 1]], [['SOLDADO', 9, 0.9, 0, 1], ['SOLDADO', 8, 0.9, 4, 2], ['BRUTO', 2, 4, 5], ['LADRON', 1, 1, 6]], [['SOLDADO', 8, 0.9, 0, 0], ['SOLDADO', 8, 0.9, 2, 1], ['SOLDADO', 8, 0.9, 4, 2], ['BRUTO', 4, 3, 5], ['VOLADOR', 6, 1, 8]],
      [['SOLDADO', 14, 0.75, 0, 0], ['SOLDADO', 14, 0.75, 3, 2], ['BRUTO', 4, 3, 5], ['GIGANTE', 1, 1, 12, 1]], [['SOLDADO', 11, 0.8, 0, 0], ['SOLDADO', 11, 0.8, 1, 1], ['SOLDADO', 11, 0.8, 2, 2], ['BRUTO', 6, 2.4, 4], ['BLINDADO', 4, 3, 6], ['LADRON', 2, 4, 6]], [['SOLDADO', 18, 0.65, 0, 1], ['SOLDADO', 18, 0.65, 1, 2], ['BRUTO', 9, 2.0, 3], ['VOLADOR', 12, 0.8, 9]],
      [['SOLDADO', 13, 0.8, 0, 0], ['SOLDADO', 13, 0.8, 1, 1], ['SOLDADO', 13, 0.8, 2, 2], ['BRUTO', 9, 2.2, 4], ['LADRON', 3, 4, 8], ['GIGANTE', 2, 8, 9, 0]], [['SOLDADO', 15, 0.7, 0, 0], ['SOLDADO', 15, 0.7, 1, 1], ['SOLDADO', 15, 0.7, 2, 2], ['BRUTO', 12, 1.7, 3], ['BLINDADO', 6, 2.4, 6], ['VOLADOR', 10, 1.0, 10]], [['SOLDADO', 16, 0.7, 0, 0], ['SOLDADO', 16, 0.7, 1, 1], ['SOLDADO', 16, 0.7, 2, 2], ['BRUTO', 12, 1.9, 4], ['BLINDADO', 6, 2.6, 9], ['LADRON', 3, 5, 10], ['GIGANTE', 1, 7, 8], ['JEFE', 1, 1, 14, 0]],
    ],
  },
]);
/** Oleadas del modo sin fin. Cada una trae mezcla distinta, y cada cinco manda la reina. */
export const oleadaSinFin = (n, caminos) => {
  const k = Math.max(1, n - 9), jefe = n % SIN_TOPE.jefeCada === 0, sale = []; for (let r = 0; r < caminos; r++) sale.push(['SOLDADO', Math.round((42 + 2 * k) / caminos), 0.6 * caminos / 2, r, r]); sale.push(['BRUTO', 9 + (k >> 1), 1.9, 3], ...(jefe ? [['JEFE', 1, 1, 9]] : [['GIGANTE', 1 + (n % 2), 7, 8]]));
  sale.push([['VOLADOR', 9 + k, 0.8, 9], ['BLINDADO', 5 + (k >> 1), 2.4, 6], ['LADRON', 3 + (k >> 2), 4, 7]][n % 3]); return sale;
};
const vidaDe = (L) => L.reduce((a, [tipo, c]) => a + c * (ENEMIGOS[tipo].hp * (ENEMIGOS[tipo].jefe ? SIN_TOPE.jefePesa : 1) + (ENEMIGOS[tipo].escudo || 0) * 0.5), 0);
/** La vida total de la oleada crece siempre lo mismo, traiga lo que traiga: así no hay saltos ni muros. */
export const fuerzaSinFin = (def, n) => { const u = def.oleadas.length, base = vidaDe(def.oleadas[u - 1]) * def.fuerza[u - 1]; return base * SIN_TOPE.respiro * MT.pot(SIN_TOPE.vida, n - u) * MT.pot(SIN_TOPE.aprieta, (n - u) * (n - u)) * (n % SIN_TOPE.jefeCada ? 1 : SIN_TOPE.jefeMas) / vidaDe(oleadaSinFin(n, def.rutas.length)); };

/** Modo sin fin: si una oleada no te hace ni cosquillas, la siguiente aprieta más; si te hace daño de verdad, afloja un poco. */
export const PRESION = Object.freeze({ sube: 1.07, leve: 1.02, baja: 0.92, max: 40 });
/** Mutaciones del modo sin fin: cada oleada trae una distinta, y dos a la vez más adelante. Obligan a jugar, no solo a mirar. */
export const MUTACION = Object.freeze({ VELOCES: { nombre: 'Veloces', texto: 'corren un 25 % más', vel: 1.25 }, BLINDADOS: { nombre: 'Blindados', texto: 'todos llevan escudo: rayo, pulso y meteoro', escudo: 0.18 }, FURIOSOS: { nombre: 'Furiosos', texto: 'destrozan las barreras', muro: 1.8 }, CURANDEROS: { nombre: 'Curanderos', texto: 'se curan si no los rematas rápido', cura: 0.012 } });
export const mutacionesDe = (def, n, dificultad = 'NORMAL') => { const k = n - def.oleadas.length, L = Object.keys(MUTACION); return k < 3 ? [] : k < DIFICULTAD[dificultad].doble ? [L[k % 4]] : [L[k % 4], L[(k + 1 + (k >> 2) % 3) % 4]]; };
export const ESTILO = Object.freeze({ ENJAMBRE: { nombre: 'Enjambre', SOLDADO: 1.4, BRUTO: 0.55 }, ACORAZADA: { nombre: 'Acorazada', SOLDADO: 0.65, BRUTO: 1.5 } });
/** Las oleadas de una partida: el mismo nivel con otra mezcla cada vez. Devuelve [{ estilo, grupos: [[tipo, n, cada, desde, ruta]] }]. */
export function sortearOleadas(def, azar) {
  const caminos = def.rutas.length, ultima = def.oleadas.length; return def.oleadas.map((lista, i) => {
    const n = i + 1, q = azar(), estilo = n < 3 || n === ultima ? null : q < 0.3 ? 'ENJAMBRE' : q < 0.6 ? 'ACORAZADA' : null, giro = def.gira && n > 1 ? Math.floor(azar() * caminos) : 0, parte = def.flanco && n >= def.flanco.desde ? def.flanco.parte[0] + (def.flanco.parte[1] - def.flanco.parte[0]) * azar() : 0, grupos = [];
    for (const [tipo, cuantos, cada, desde = 0, ruta = -1] of lista) {
      const c = Math.max(1, Math.round(cuantos * (ESTILO[estilo]?.[tipo] ?? 1))), ritmo = cada * cuantos / c;
      if (def.flanco) { const f = tipo === 'GIGANTE' || tipo === 'JEFE' ? 0 : Math.round(c * parte); if (c - f) grupos.push([tipo, c - f, ritmo * c / (c - f), desde, 0]); if (f) grupos.push([tipo, f, ritmo * c / f, desde + 7, def.flanco.ruta]); }
      else grupos.push([tipo, c, ritmo, desde, ruta < 0 ? -1 : (ruta + giro) % caminos]);
    } return { estilo, grupos };
  });
}
