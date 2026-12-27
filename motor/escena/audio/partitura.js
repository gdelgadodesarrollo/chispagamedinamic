// Música original del juego, escrita como datos: qué nota toca cada instrumento y cuándo. Sin muestras ni melodías de nadie.
// Cada tema es un bucle con varias capas que suenan a la vez; la energía decide cuánto se oye cada una, sin volver a empezar.
// `interprete.js` lo convierte en sonido. Aquí todo es puro: los tiempos van en pulsos desde el principio del bucle.

const SEMITONO = Object.freeze({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 });
/** «Bb2» -> hercios. */
export function nota(n) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) throw new Error(`Nota desconocida: ${n}`);
  return 440 * 2 ** ((SEMITONO[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12);
}
const COMPAS = 4;
/** «0:1 A4 2, 0:3 G4 1» -> notas: compás:pulso, nota y cuánto dura. */
export const leer = (i, v, texto, mas = {}) => texto.split(',').map((x) => { const [donde, n, d] = x.trim().split(' '), [c, p] = donde.split(':').map(Number); return { i, t: c * COMPAS + p, n: nota(n), d: Number(d), v, ...mas }; });
/** La segunda voz: la tercera de abajo dentro de re menor (y con do sostenido sobre el acorde de la). */
const LETRAS = 'CDEFGAB';
export function terceraAbajo(n, enLa = false) { const letra = n[0], k = LETRAS.indexOf(letra) - 2, otra = LETRAS[(k + 7) % 7], octava = Number(n.at(-1)) - (k < 0 ? 1 : 0); return `${otra}${otra === 'B' ? 'b' : otra === 'C' && enLa ? '#' : ''}${octava}`; }
/** Un compás de dieciséis pasos: «x..x» -> golpes. La «X» va más fuerte. */
export const pasos = (i, compas, dibujo, v) => [...dibujo].flatMap((c, p) => (c === '.' ? [] : [{ i, t: compas * COMPAS + p / 4, d: 0.25, v: c === 'X' ? v : v * 0.62 }]));
export const acorde = (i, compas, notas, d, v, mas = {}) => notas.split(' ').map((n) => ({ i, t: compas * COMPAS, n: nota(n), d, v, ...mas }));

// ——— Espacio en calma: acordes largos y una guitarra sola, a lo lejos.
const EN_CALMA = ['D3 A3 C4 E4 F4', 'Bb2 F3 A3 D4', 'F2 C3 A3 E4 G4', 'C3 G3 D4 E4 A4', 'G2 D3 Bb3 F4 A4', 'Bb2 F3 A3 D4', 'A2 D3 F3 A3', 'A2 E3 G3 D4'];
const SOLA = '0:1 A4 1, 0:2 G4 .5, 0:2.5 F4 1.5, 1:0 D4 2.5, 1:2.5 F4 .5, 1:3 D4 1, 2:0 C4 1, 2:1 A4 2, 2:3 C5 1, 3:0 D5 1.5, 3:1.5 C5 1, 3:2.5 A4 1.5, 4:1 Bb4 1, 4:2 A4 1, 4:3 F4 1, 5:0 D4 2, 5:2 F4 1, 5:3 A4 1, 6:0 F4 1, 6:1 E4 1, 6:2 D4 2, 7:0 E4 2, 7:2 D4 1, 7:3 C#4 1,'
  + '8:0 D4 3, 9:2 A4 .5, 9:2.5 C5 .5, 9:3 D5 1, 10:0 E5 2, 10:2 C5 2, 11:1 D5 1, 11:2 A4 2, 12:1.5 F4 .5, 12:2 G4 .5, 12:2.5 Bb4 1.5, 13:0 A4 3, 14:1 F4 .5, 14:1.5 E4 .5, 14:2 D4 2, 15:1 G4 1, 15:2 E4 2';
const calma = {
  colchon: () => [...Array(16).keys()].flatMap((c) => acorde('colchon', c, EN_CALMA[c % 8], 4.6, 0.5)),
  guitarra: () => [...leer('cuerda', 0.8, SOLA, { sala: 0.55 }), ...[...Array(16).keys()].flatMap((c) => EN_CALMA[c % 8].split(' ').slice(0, 4).map((n, k) => ({ i: 'cuerda', t: c * COMPAS + [0, 0.5, 1.5, 3.5][k], n: nota(n), d: 3, v: k ? 0.24 : 0.42, lado: k % 2 ? 0.35 : -0.35, sala: 0.4 })))],
  pulso: () => [...Array(16).keys()].flatMap((c) => { const [bajo, quinta, alta] = EN_CALMA[c % 8].split(' ').map(nota); return [...Array(8).keys()].flatMap((k) => [{ i: 'gota', t: c * COMPAS + k / 2, n: [alta, quinta * 2, alta * 2, quinta * 2][k % 4], d: 0.4, v: k % 4 ? 0.4 : 0.6, lado: k % 2 ? 0.4 : -0.4, sala: 0.4 }, ...(k % 4 ? [] : [{ i: 'sub', t: c * COMPAS + k / 2, n: bajo / (bajo > 90 ? 2 : 1), d: 1.8, v: 0.5 }])]); }),
};

// ——— La ciudad: guitarra punteada junto al fuego y, en la segunda vuelta, alguien silba.
export const EN_CASA = ['G2 D3 G3 B3 D4', 'F#2 D3 F#3 A3 D4', 'E2 B2 G3 B3 D4', 'C3 G3 C4 D4 E4', 'G2 D3 G3 B3 D4', 'D3 A3 D4 F#4 A4', 'C3 G3 C4 D4 E4', 'D3 A3 D4 G4 A4'];
export const SILBIDO = '8:0 B5 2, 8:2 D6 1, 8:3 E6 1, 9:0 D6 3, 10:0 B5 1, 10:1 A5 1, 10:2 G5 2, 11:0 E5 1, 11:1 A5 3, 12:0 B5 2, 12:2 D6 1, 12:3 G6 1, 13:0 F#6 2, 13:2 E6 1, 13:3 D6 1, 14:0 E6 2, 14:2 D6 1, 14:3 B5 1, 15:0 A5 3.5';
const casa = {
  guitarra: () => [...Array(16).keys()].flatMap((c) => { const [b, q, x, y, z] = EN_CASA[c % 8].split(' ').map(nota); return [b, y, q, z, b, x, q, y].map((n, k) => ({ i: 'cuerda', t: c * COMPAS + k / 2 + (k % 2 ? 0.03 : 0), n, d: k % 2 ? 1.6 : 1.2, v: k % 2 ? 0.42 : 0.62, lado: k % 2 ? 0.3 : -0.25, sala: 0.22 })); }),
  silbido: () => [...leer('silbido', 0.5, SILBIDO, { sala: 0.6 }), ...[...Array(16).keys()].flatMap((c) => acorde('colchon', c, EN_CASA[c % 8].split(' ').slice(1, 4).join(' '), 4.5, 0.2))],
};

// ——— Batalla: re menor, 128 pulsos. Ocho compases de riff cortado y ocho a medio tiempo con la guitarra cantando.
const RIFF = [[[12, 'F2', 2], [14, 'G2', 2]], [[12, 'Ab2', 2], [14, 'G2', 2]], [[12, 'F2', 2], [14, 'G2', 2]], [[8, 'Bb2', 4], [12, 'C3', 4]], [[12, 'F2', 2], [14, 'G2', 2]], [[12, 'Ab2', 2], [14, 'G2', 2]], [[12, 'F2', 2], [14, 'G2', 2]], [[8, 'Bb2', 4], [12, 'A2', 4]]];
const CORTADO = [0, 1, 2, 4, 5, 6, 8, 9, 10], LARGOS = ['Bb2', 'C3', 'D3', 'D3', 'Bb2', 'C3', 'F2', 'A2'];
/** El riff, paso a paso: lo que tocan las guitarras y dobla el bajo. `tapada`: con la mano apoyada, seca. */
export const riff = () => [
  ...RIFF.flatMap((abiertas, c) => [...CORTADO.filter((p) => p < abiertas[0][0]).map((p) => ({ t: c * COMPAS + p / 4, n: nota('D2'), d: 0.22, tapada: true, v: p % 4 ? 0.8 : 1 })), ...abiertas.map(([p, n, d]) => ({ t: c * COMPAS + p / 4, n: nota(n), d: d / 4 - 0.03, tapada: false, v: 1 }))]),
  ...LARGOS.flatMap((n, k) => [{ t: (8 + k) * COMPAS, n: nota(n), d: 2.9, tapada: false, v: 1 }, { t: (8 + k) * COMPAS + 3, n: nota(n), d: 0.45, tapada: false, v: 0.9 }, { t: (8 + k) * COMPAS + 3.5, n: nota(n), d: 0.45, tapada: false, v: 0.9 }]),
];
const CANTA = '8:0 F5 2, 8:2 D5 1, 8:3 F5 1, 9:0 G5 2, 9:2 E5 1, 9:3 G5 1, 10:0 A5 3, 10:3 G5 .5, 10:3.5 F5 .5, 11:0 E5 2, 11:2 D5 2, 12:0 F5 2, 12:2 G5 1, 12:3 A5 1, 13:0 G5 2, 13:2 E5 2, 14:0 A5 2, 14:2 C6 1, 14:3 A5 1, 15:0 C#6 2, 15:2 A5 1, 15:3 E5 1';
const ARPEGIO = ['D4 A4 D5 F5', 'Bb3 F4 Bb4 D5', 'C4 G4 C5 E5', 'F4 A4 C5 F5', 'A3 E4 A4 C#5'], ACORDE_LARGO = [1, 2, 0, 0, 1, 2, 3, 4];
const arpegio = (c) => ARPEGIO[c < 8 ? 0 : ACORDE_LARGO[c - 8]].split(' ').map(nota);
const batalla = {
  latido: () => [...Array(16).keys()].flatMap((c) => [...pasos('bombo', c, 'X.x.....X.x.....', 0.55), ...pasos('reloj', c, 'x...x...x...x.x.', 0.4), { i: 'zumbido', t: c * COMPAS, n: nota(c % 4 === 3 ? 'Eb2' : 'D2') / 2, d: 4.1, v: 0.5 }]),
  base: () => [
    ...[...Array(16).keys()].flatMap((c) => { const lleno = c < 8, redoble = c % 8 === 7; return [...pasos('bombo', c, lleno ? (c % 2 ? 'X.x..xX.X.x.....' : 'X.x..xX.X.xx..x.') : (c % 2 ? 'X..x..x...X..x..' : 'X..x..x...X.....'), 1), ...pasos('caja', c, lleno ? '....X.......X...' : (redoble ? '........X.x.xXXX' : '........X.......'), 0.9), ...pasos('platillo', c, lleno ? 'X.x.X.x.X.x.X.x.' : 'x...x...x...x...', 0.34), ...(redoble ? pasos('timbal', c, '..........x.X.x.', 0.7) : []), ...(c % 4 ? [] : pasos('estallido', c, 'X...............', c % 8 ? 0.4 : 0.6))]; }),
    ...riff().map((x) => ({ ...x, i: 'bajo', v: x.v * 0.8, d: Math.max(0.2, x.d) })),
    ...[...Array(16).keys()].flatMap((c) => [...Array(16).keys()].map((p) => ({ i: 'neon', t: c * COMPAS + p / 4, n: arpegio(c)[[0, 2, 1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 0, 3, 2, 1][p]], d: 0.22, v: p % 4 ? 0.22 : 0.32, brillo: 0.25 + 0.75 * ((c % 8) + p / 16) / 8, lado: p % 2 ? 0.5 : -0.5, sala: 0.15 }))),
  ],
  guitarras: () => [...riff().flatMap((x) => [{ ...x, i: 'electrica', lado: -0.85, toma: 1 }, { ...x, i: 'electrica', lado: 0.85, toma: 2 }]), ...leer('solista', 0.5, CANTA, { sala: 0.3 }).map((x, k) => { const [donde, n] = CANTA.split(', ')[k].split(' '); return { ...x, dos: nota(terceraAbajo(n, donde.startsWith('15:'))) }; })],
  jefe: () => [
    ...[...Array(16).keys()].flatMap((c) => [...pasos('bombo', c, c % 2 ? 'xxxxxxxxXXXX....' : 'xxxxxxxxxxxxxxxx', 0.5), ...pasos('timbal', c, c % 4 === 3 ? 'X...X...X.X.XXXX' : 'X.......X.......', 0.7)]),
    ...[...Array(16).keys()].flatMap((c) => arpegio(c).slice(0, 3).map((n) => ({ i: 'coro', t: c * COMPAS, n, d: 4.1, v: 0.5, sala: 0.6 }))),
    ...[0, 4, 8, 12].flatMap((c) => [{ i: 'bocina', t: c * COMPAS, n: arpegio(c)[0] / 4, d: 3.4, v: 0.9, sala: 0.5 }]),
  ],
};

// ——— Victoria: metales en re mayor.
const triunfo = { todo: () => [
  ...['D3 A3 D4 F#4', 'G2 D3 G3 B3', 'A2 E3 A3 C#4', 'D3 A3 D4 F#4', 'B2 F#3 B3 D4', 'G2 D3 G3 B3', 'A2 E3 A3 C#4', 'D3 A3 D4 F#4'].flatMap((a, c) => acorde('metal', c, a, 3.8, 0.4, { sala: 0.4 })),
  ...leer('metal', 0.75, '0:0 A4 .75, 0:.75 A4 .25, 0:1 D5 3, 1:0 B4 1, 1:1 D5 1, 1:2 G5 2, 2:0 E5 1.5, 2:1.5 F#5 .5, 2:2 A5 2, 3:0 F#5 4, 4:0 F#5 1, 4:1 E5 1, 4:2 D5 2, 5:0 G5 2, 5:2 B5 2, 6:0 A5 2, 6:2 E5 1, 6:3 C#5 1, 7:0 D5 4', { sala: 0.4 }),
  ...[0, 2, 4, 6].flatMap((c) => [...pasos('estallido', c, 'X...............', 0.5), ...pasos('timbal', c, 'X...x...X...x.xx', 0.7)]), ...[1, 3, 5, 7].flatMap((c) => pasos('timbal', c, 'X.......X.......', 0.7)),
] };

export const capa = (id, nivel, curva, toca) => Object.freeze({ id, nivel, curva, toca });
/** `nivel`: lo fuerte que queda la capa, en decibelios de media. `curva`: [energía, cuánto suena]. */
export const TEMAS = Object.freeze({
  CALMA: Object.freeze({ ppm: 80, compases: 16, muestras: 24000, entra: 1.6, capas: [capa('colchon', -24, [[0, 1], [1, 0.8]], calma.colchon), capa('guitarra', -23, [[0, 0.8], [0.25, 1], [1, 0.8]], calma.guitarra), capa('pulso', -25, [[0.28, 0], [0.5, 1]], calma.pulso)] }),
  ASCENSO: Object.freeze({ ppm: 96, compases: 16, muestras: 24000, entra: 1.4, capas: [capa('guitarra', -21, [[0, 1]], casa.guitarra), capa('silbido', -27, [[0, 1]], casa.silbido)] }),
  TENSION: Object.freeze({ ppm: 128, compases: 16, muestras: 32000, entra: 0.25, capas: [
    capa('latido', -22, [[0, 1], [0.55, 1], [0.8, 0.3], [1, 0.2]], batalla.latido), capa('base', -17, [[0.5, 0], [0.62, 0.9], [1, 1]], batalla.base),
    capa('guitarras', -18.5, [[0.68, 0], [0.8, 1], [1, 1]], batalla.guitarras), capa('jefe', -19, [[0.88, 0], [0.98, 1]], batalla.jefe)] }),
  VICTORIA: Object.freeze({ ppm: 120, compases: 8, muestras: 24000, entra: 0.05, capas: [capa('todo', -18, [[0, 0.8], [0.6, 1]], triunfo.todo)] }),
});
export const pulsosDe = (tema) => tema.compases * COMPAS;
export const duracionDe = (tema) => pulsosDe(tema) * 60 / tema.ppm;
/** Cuánto suena una capa con esta energía, de 0 a 1. */
export function nivelDeCapa({ curva }, energia) {
  const e = Math.max(0, Math.min(1, energia)); if (e <= curva[0][0]) return curva[0][1];
  for (let i = 1; i < curva.length; i++) if (e <= curva[i][0]) { const [a, x] = curva[i - 1], [b, y] = curva[i]; return x + (y - x) * (e - a) / (b - a); }
  return curva.at(-1)[1];
}
