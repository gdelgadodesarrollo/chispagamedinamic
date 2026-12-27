// El repertorio completo: a los cuatro temas de siempre se suman los de cada zona, el taller, el sigilo, la persecución y la retirada,
// un instrumento por barrio recuperado y una música para cada jefe. Todo original y escrito como datos, igual que partitura.js. Puro.
import { TEMAS, acorde, capa, leer, nivelDeCapa, nota, pasos, terceraAbajo, EN_CASA, SILBIDO } from './partitura.js';

const SIEMPRE = [[0, 1]], CUATRO = 4, ocho = [...Array(8).keys()];
/** Una capa que solo suena si se cumple algo: `pide`, un barrio; `jefe`, quién está delante; `parte`, cuántas piezas le quedan. `compases`: su propia vuelta. */
const extra = (id, nivel, toca, mas = {}) => Object.freeze({ ...capa(id, nivel, mas.curva || SIEMPRE, toca), compases: 8, ...mas });
const frase = (i, v, texto, mas = {}) => leer(i, v, texto, mas);
const compases = (f) => () => ocho.flatMap(f);
/** Reparte las notas de un acorde por los pasos de un compás: `orden`, qué nota va en cada paso. */
const arpa = (i, c, notas, orden, cada, d, v, mas = {}) => { const l = notas.split(' ').map(nota); return orden.flatMap((k, p) => (k < 0 ? [] : [{ i, t: c * CUATRO + p * cada, n: l[k % l.length] * (k >= l.length ? 2 : 1), d, v: p % 4 ? v * 0.75 : v, lado: p % 2 ? 0.35 : -0.35, ...mas }])); };
const conTercera = (texto, v, mas) => texto.split(',').map((x) => x.trim()).flatMap((x) => leer('solista', v, x, mas).map((e) => ({ ...e, dos: nota(terceraAbajo(x.split(' ')[1])) })));

// ——— La banda del puerto. Todos tocan sobre los acordes de la plaza.
const RAIZ = EN_CASA.map((a) => a.split(' ')[0]);
const PLAZA = [
  extra('bajo', -27, compases((c) => { const r = nota(RAIZ[c]), q = nota(EN_CASA[c].split(' ')[1]) / 2; return [[0, r, 1.4], [1.5, r, 0.4], [2, q > 60 ? q : q * 2, 0.9], [3.5, r, 0.4]].map(([t, n, d]) => ({ i: 'bajo', t: c * CUATRO + t, n, d, v: 0.55 })); }), { pide: 'MERCADO', dia: true }),
  extra('piano', -28, () => [...ocho.flatMap((c) => [1, 2.5].flatMap((t) => EN_CASA[c].split(' ').slice(2).map((n) => ({ i: 'piano', t: c * CUATRO + t, n: nota(n) * 2, d: 0.9, v: 0.3, lado: 0.2, sala: 0.35 })))), ...frase('piano', 0.5, '3:2 G5 .5, 3:2.5 A5 .5, 3:3 B5 1, 7:1 D6 .5, 7:1.5 B5 .5, 7:2 A5 .5, 7:2.5 G5 1.5', { sala: 0.4, lado: 0.2 })], { pide: 'ANILLO' }),
  extra('hierros', -31, compases((c) => [...pasos('yunque', c, c % 2 ? '......x.....x...' : '......x.........', 0.5), ...pasos('lata', c, 'x.xxx.x.x.xxx.x.', 0.35), ...(c === 7 ? pasos('cadena', c, '........X.......', 0.6) : [])]), { pide: 'CHATARRERO', dia: true }),
  extra('palmas', -31, compases((c) => pasos('palma', c, c === 7 ? '....X.....X.X.X.' : '....X.......X..x', 0.7)), { pide: 'FAMILIAS', dia: true }),
  extra('marimba', -28, compases((c) => arpa('marimba', c, EN_CASA[c].split(' ').slice(1).join(' '), [0, 2, 1, 3, 2, 4, 3, 1], 0.5, 0.5, 0.5, { sala: 0.2 })), { pide: 'JARDIN' }),
  extra('fuelle', -30, () => frase('fuelle', 0.5, '0:0 B4 3, 0:3 C5 1, 1:0 A4 3.5, 2:0 G4 2, 2:2 B4 2, 3:0 C5 3.5, 4:0 D5 3, 4:3 C5 1, 5:0 A4 2, 5:2 F#4 2, 6:0 E4 2, 6:2 G4 2, 7:0 A4 3.5', { lado: -0.3, sala: 0.3 }), { pide: 'PISTA' }),
  extra('cajita', -32, () => frase('cristal', 0.5, '0:2 D6 .5, 0:2.5 B5 .5, 0:3 G5 1, 2:2 E6 .5, 2:2.5 B5 .5, 2:3 G5 1, 4:2 G6 .5, 4:2.5 D6 .5, 4:3 B5 1, 6:2 E6 .5, 6:2.5 C6 .5, 6:3 G5 1', { lado: 0.45, sala: 0.6 }), { pide: 'REFUGIO' }),
  extra('electrica', -28, () => conTercera('1:2 A4 1, 1:3 B4 1, 2:0 B4 2.5, 2:3 D5 1, 3:0 E5 3, 5:2 D5 .5, 5:2.5 E5 .5, 5:3 F#5 1, 6:0 G5 2, 6:2 E5 1, 6:3 D5 1, 7:0 D5 3', 0.4, { sala: 0.5 }), { pide: 'AMPLIFICADOR', dia: true }),
];
// En combate, la guitarra recuperada del andén contesta al riff, y en la victoria lleva la voz cantante.
const EN_COMBATE = extra('anden', -23, () => conTercera('1:2 D5 .5, 1:2.5 F5 .5, 1:3 G5 1, 3:0 A5 1.5, 3:1.5 G5 .5, 3:2 F5 1, 3:3 D5 1, 5:2 F5 .5, 5:2.5 G5 .5, 5:3 A5 1, 7:0 C6 1, 7:1 A5 1, 7:2 G5 .5, 7:2.5 F5 .5, 7:3 E5 1', 0.45, { sala: 0.35 }), { pide: 'AMPLIFICADOR', curva: [[0.7, 0], [0.8, 1]] });
const EN_VICTORIA = extra('anden', -24, () => conTercera('0:1 F5 1, 0:2 A5 2, 1:0 G5 2, 1:2 B5 2, 2:0 A5 3, 3:0 A5 1, 3:1 G5 1, 3:2 F5 2, 4:0 D5 2, 4:2 F5 2, 5:0 G5 3, 6:0 E5 2, 6:2 A5 2, 7:0 D5 4', 0.4, { sala: 0.4 }), { pide: 'AMPLIFICADOR' });

// ——— Los jefes, para reconocerlos con los ojos cerrados. `calla`: las capas de la batalla que se apartan para dejarle sitio.
const golpesDeSiete = compases((c) => [...Array(16).keys()].flatMap((p) => { const k = (c * 16 + p) % 7, fuerte = k === 0 || k === 2 || k === 4; return [{ i: 'electrica', t: c * CUATRO + p / 4, n: nota(k === 6 ? 'Eb2' : k === 4 ? 'F2' : 'D2'), d: 0.2, tapada: !fuerte, v: fuerte ? 0.95 : 0.5, lado: (c * 16 + p) % 14 < 7 ? -0.85 : 0.85, toma: (c * 16 + p) % 14 < 7 ? 1 : 2 }]; }));
const RESPUESTA = '0:0 D4 .5, 0:.5 F4 .5, 0:1 A4 1, 0:2 G4 .5, 0:2.5 F4 .5, 0:3 D4 1, 2:0 D4 .5, 2:.5 F4 .5, 2:1 C5 1, 2:2 Bb4 .5, 2:2.5 A4 .5, 2:3 F4 1, 4:0 G4 .5, 4:.5 Bb4 .5, 4:1 D5 1.5, 4:2.5 C5 .5, 4:3 A4 1, 6:0 A4 .5, 6:.5 G4 .5, 6:1 F4 1, 6:2 E4 1, 6:3 C#4 1';
const SUJETO = [[0, 'D4', 1], [1, 'A4', 1], [2, 'F4', 0.5], [2.5, 'G4', 0.5], [3, 'E4', 1], [4, 'F4', 0.5], [4.5, 'D4', 0.5], [5, 'E4', 0.5], [5.5, 'C#4', 0.5], [6, 'D4', 2]];
const entrada = (t0, veces, lado, i) => SUJETO.map(([t, n, d]) => ({ i, t: (t0 + t) % 32, n: nota(n) * veces, d, v: 0.55, lado, sala: 0.35 }));
const HIMNO = '0:0 A4 2, 0:2 C5 1, 0:3 D5 1, 1:0 C5 3, 2:0 A4 1, 2:1 G4 1, 2:2 F4 2, 3:0 D4 1, 3:1 G4 3, 4:0 A4 2, 4:2 C5 1, 4:3 F5 1, 5:0 E5 2, 5:2 D5 1, 5:3 C5 1, 6:0 D5 2, 6:2 C5 1, 6:3 A4 1, 7:0 G4 2, 7:2 E4 1.5'; // la melodía de la plaza, en menor
const deJefe = (id, nivel, toca, mas = {}) => extra(`${id.toLowerCase()}${mas.parte || ''}`, nivel, toca, { jefe: id, ...mas });
export const CALLA = Object.freeze({ GRANITO: ['jefe'], SSAR: ['jefe'], TEJEDORA: ['jefe', 'guitarras', 'anden'], VIGIA: ['jefe', 'guitarras', 'base', 'anden'], NODRIZA: ['jefe'], DEVORADOR: ['jefe', 'guitarras'], COSECHADORA: ['jefe', 'guitarras'], ECLIPSE: ['jefe', 'guitarras', 'base', 'anden'], ARQUITECTO: ['jefe', 'guitarras'], GEMELOS: ['jefe', 'guitarras', 'anden'], GUARDIAN: ['jefe', 'guitarras', 'base'], REINA: ['jefe', 'guitarras'], DESTRUCTOR: ['jefe'] });
const DE_JEFE = [
  // Granito: un desguace que trabaja. La cadena marca la recogida de su torno.
  deJefe('GRANITO', -20, compases((c) => [...pasos('yunque', c, c % 2 ? 'X..x..X...x.X...' : 'X..x..X...X.....', 0.9), ...pasos('lata', c, '..x...x...x...x.', 0.6), ...(c % 4 === 2 ? pasos('cadena', c, 'X...............', 1) : []), ...(c % 2 ? [] : [{ i: 'bocina', t: c * CUATRO, n: nota(c % 4 ? 'Ab2' : 'D2'), d: 1.8, v: 0.7, sala: 0.3 }])])),
  // Ssar: un desfile. Caja de duelo y metales cortos que suben medio tono.
  deJefe('SSAR', -20.5, compases((c) => [...pasos('caja', c, c % 4 === 3 ? 'X.xxX.xxXxXxXXXX' : 'X.xxX...X.xxX.x.', 0.5), ...(c % 2 ? [] : ['D4', 'Eb4', 'A3'].map((n) => ({ i: 'metal', t: c * CUATRO, n: nota(n), d: 0.45, v: 0.7, sala: 0.35 }))), ...(c % 4 === 1 ? ['Eb4', 'G4', 'Bb3'].flatMap((n) => [0, 0.75, 1.5].map((t) => ({ i: 'metal', t: c * CUATRO + t, n: nota(n), d: 0.3, v: 0.7, sala: 0.35 }))) : [])])),
  // La Tejedora: siete pasos que van de un lado al otro, como la lanzadera.
  deJefe('TEJEDORA', -19, () => [...golpesDeSiete(), ...ocho.filter((c) => c % 2).flatMap((c) => frase('cristal', 0.45, `${c}:0 D5 .5, ${c}:.75 A5 .5, ${c}:1.5 F5 .5, ${c}:2.25 Eb6 .5, ${c}:3 D6 1`, { lado: c % 4 === 1 ? -0.6 : 0.6, sala: 0.5 }))]),
  // El Vigía: tres golpes graves y mucho silencio, para oír cómo carga.
  deJefe('VIGIA', -21, () => [...[0, 2, 5].flatMap((c) => [{ i: 'campana', t: c * CUATRO, n: nota('D2') * (c === 5 ? 1.0595 : 1), d: 6, v: 0.9, sala: 0.6 }, ...pasos('timbal', c, 'X...............', 1)]), { i: 'zumbido', t: 26, n: nota('D2') / 2, d: 5.8, v: 0.7 }, ...frase('coro', 0.35, '3:0 A4 4, 6:2 Bb4 5.5', { sala: 0.7 })]),
  // La nodriza: metales con la melodía de la plaza vuelta del revés, y una percusión por cada cañón que le queda.
  deJefe('NODRIZA', -21, () => [...frase('metal', 0.6, HIMNO, { sala: 0.45 }), ...ocho.flatMap((c) => acorde('coro', c, ['D4 F4 A4', 'C4 E4 G4', 'Bb3 D4 F4', 'G3 Bb3 D4', 'D4 F4 A4', 'A3 C4 E4', 'Bb3 D4 F4', 'A3 C#4 E4'][c], 4, 0.3, { sala: 0.5 }))]),
  deJefe('NODRIZA', -23, compases((c) => pasos('timbal', c, 'X..x..X.........', 0.9)), { parte: 1 }), deJefe('NODRIZA', -24, compases((c) => pasos('caja', c, '....x.xx....X.xx', 0.6)), { parte: 2 }), deJefe('NODRIZA', -25, compases((c) => pasos('bombo', c, 'x.xxx.xxx.xxxxxx', 0.6)), { parte: 3 }),
  // El Devorador: tresillos que mastican.
  deJefe('DEVORADOR', -20, compases((c) => [...Array(12).keys()].flatMap((k) => [{ i: 'electrica', t: c * CUATRO + k / 3, n: nota(k % 3 ? 'D2' : c % 4 === 3 ? 'Ab2' : 'F2'), d: 0.26, tapada: k % 3 !== 0, v: k % 3 ? 0.55 : 1, lado: k % 2 ? 0.8 : -0.8, toma: k % 2 ? 2 : 1 }, ...(k % 3 ? [] : [{ i: 'timbal', t: c * CUATRO + k / 3, d: 0.3, v: k ? 0.5 : 0.9 }])]))),
  // La Cosechadora: una cadena de montaje. Cada dos compases se suma una máquina.
  deJefe('COSECHADORA', -21, compases((c) => [...pasos('reloj', c, 'xxxxxxxxxxxxxxxx', 0.6), ...(c > 1 ? pasos('lata', c, 'X..X..X..X..X..X', 0.5) : []), ...(c > 3 ? pasos('yunque', c, '....X.......X...', 0.6) : []), ...arpa('neon', c, 'D3 F3 Ab3 D4', [0, 1, 2, 0, 1, 2, 3, 2, 0, 1, 2, 0, 1, 2, 3, 1], 0.25, 0.2, c > 5 ? 0.55 : 0.4, { brillo: 0.2 + c / 10 })])),
  // El Eclipse: la luz se va nota a nota y queda un compás a oscuras.
  deJefe('ECLIPSE', -21.5, () => [...frase('cristal', 0.6, '0:0 A6 2, 0:2 F6 2, 1:0 D6 2, 1:2 Bb5 2, 2:0 A5 2, 2:2 F5 2, 3:0 D5 3, 4:2 Eb6 1, 4:3 D6 1, 5:0 A5 2, 5:2 Ab5 2, 6:0 F5 3', { sala: 0.8 }), ...frase('sub', 0.7, '0:0 D2 7, 2:0 Bb2 7, 4:0 Ab2 7, 6:0 D2 3'), ...frase('coro', 0.4, '1:0 F4 6, 4:0 Ab4 6', { sala: 0.8 }), ...pasos('timbal', 6, '........X.X.X.XX', 0.8)]),
  // El Arquitecto: un canon. Cada voz entra antes que la anterior, como las paredes.
  deJefe('ARQUITECTO', -21, () => [...entrada(0, 1, -0.6, 'piano'), ...entrada(8, 2, 0.6, 'cristal'), ...entrada(14, 1, -0.2, 'fuelle'), ...entrada(18, 2, 0.3, 'piano'), ...entrada(21, 1, 0.7, 'marimba'), ...entrada(23, 2, -0.7, 'cristal'), ...ocho.flatMap((c) => pasos('bombo', c, 'X.......X.......', 0.7))]),
  // Los Gemelos: una guitarra habla a la izquierda y la otra la repite a la derecha, un compás después.
  deJefe('GEMELOS', -20, () => { const una = frase('electrica', 0.8, RESPUESTA, { tapada: false }); return [...una.map((x) => ({ ...x, d: x.d * 0.95, lado: -0.85, toma: 1 })), ...una.map((x) => ({ ...x, d: x.d * 0.95, t: x.t + CUATRO, n: x.n * 1.0006, v: x.v * 0.8, lado: 0.85, toma: 2 }))]; }),
  // El Guardián: madera y campanas de algo más viejo que las estrellas, en cinco notas.
  deJefe('GUARDIAN', -21, () => [...ocho.flatMap((c) => arpa('marimba', c, 'D3 F3 G3 A3 C4', c % 2 ? [0, -1, 3, 1, -1, 2, 4, -1] : [0, -1, 2, -1, 3, -1, 1, 4], 0.5, 0.6, 0.8)), ...[0, 4].flatMap((c) => [{ i: 'campana', t: c * CUATRO, n: nota('D3'), d: 6, v: 0.7, sala: 0.6 }, { i: 'campana', t: c * CUATRO + 10, n: nota('A3'), d: 4, v: 0.5, sala: 0.6 }]), ...ocho.flatMap((c) => pasos('timbal', c, 'X.....x...X.....', 0.7)), ...frase('coro', 0.35, '2:0 D4 7, 6:0 C4 7', { sala: 0.6 })]),
  // La Reina: un zumbido de alas que se acerca y se aleja.
  deJefe('REINA', -21, () => [...ocho.flatMap((c) => [...Array(32).keys()].map((p) => ({ i: 'neon', t: c * CUATRO + p / 8, n: nota(p % 2 ? 'Eb4' : 'D4') * (c % 4 === 3 ? 1.5 : 1), d: 0.12, v: 0.2 + 0.35 * Math.abs(Math.sin((c * 32 + p) / 40)), brillo: 0.3 + 0.6 * Math.abs(Math.sin((c * 32 + p) / 40)), lado: Math.sin((c * 32 + p) / 25) * 0.8 }))), ...ocho.flatMap((c) => pasos('palma', c, 'x.x..x.xx.x..x.x', 0.5)), ...frase('sub', 0.6, '0:0 D2 4, 2:0 D2 4, 4:0 Bb2 4, 6:0 A2 4')]),
  // El Destructor: una sirena que baja y el suelo entero detrás.
  deJefe('DESTRUCTOR', -19, () => [...ocho.flatMap((c) => pasos('bombo', c, 'xxxxxxxxxxxxxxxx', 0.6)), ...['D3', 'C#3', 'C3', 'B2', 'Bb2', 'A2', 'Ab2', 'A2'].flatMap((n, c) => [{ i: 'bocina', t: c * CUATRO, n: nota(n), d: 3.2, v: 0.9, sala: 0.5 }]), ...[0, 4].flatMap((c) => pasos('estallido', c, 'X...............', 0.7)), ...frase('coro', 0.45, '0:0 D5 7, 2:0 C5 7, 4:0 Bb4 7, 6:0 A4 7', { sala: 0.6 })]),
];

// ——— Lo que no es pelea ni paseo.
const LENTO = ['D3 A3 D4 F4', 'Bb2 F3 Bb3 D4', 'G2 D3 G3 Bb3', 'A2 E3 A3 C#4', 'D3 A3 D4 F4', 'F2 C3 F3 A3', 'G2 D3 G3 Bb3', 'A2 E3 A3 C#4'];
const RUTA = ['E2 B2 E3 G3', 'E2 B2 E3 G3', 'G2 D3 G3 B3', 'A2 E3 A3 C4', 'E2 B2 E3 G3', 'C3 G3 C4 E4', 'D3 A3 D4 F#4', 'B2 F#3 B3 D4'];
const tema = (ppm, entra, capas, compasesTema = 8) => Object.freeze({ ppm, compases: compasesTema, muestras: 24000, entra, capas: Object.freeze(capas) });
const SITUACIONES = {
  // El taller: bajo suave y herramientas que llevan el compás.
  TALLER: tema(84, 1.2, [extra('bajo', -24, compases((c) => arpa('bajo', c, ['E2 B2', 'G2 D3', 'A2 E3', 'B2 F#3'][c % 4], [0, -1, -1, 0, 1, -1, 0, -1], 0.5, 0.6, 0.6, { lado: 0 }))), extra('herramientas', -29, compases((c) => [...pasos('lata', c, 'x...x.x.x...x.xx', 0.5), ...pasos('yunque', c, c % 4 === 3 ? '....X.....x.X...' : '....X.......X...', 0.5), ...pasos('reloj', c, 'x.x.x.x.x.x.x.x.', 0.3)])), extra('guitarra', -27, () => frase('cuerda', 0.6, '0:2 G4 .5, 0:2.5 B4 .5, 0:3 E5 1, 2:1 D5 1, 2:2 C5 .5, 2:2.5 A4 1.5, 4:2 B4 .5, 4:2.5 D5 .5, 4:3 G5 1, 6:0 E5 1.5, 6:1.5 D5 .5, 6:2 B4 1, 7:0 A4 1, 7:1 F#4 2', { sala: 0.4 }))]),
  // Sigilo, rescate y avería: un pulso que se contiene. Con más peligro, el corazón se acelera.
  SIGILO: tema(72, 1.2, [extra('pulso', -24, compases((c) => [{ i: 'sub', t: c * CUATRO, n: nota(LENTO[c].split(' ')[0]) / (c === 0 || c === 4 || c === 1 ? 2 : 1), d: 1.4, v: 0.7 }, ...pasos('bombo', c, 'x..x............', 0.35)])), extra('suspendida', -27, compases((c) => arpa('cuerda', c, LENTO[c], c % 2 ? [-1, 3, -1, -1, 2, -1, -1, -1] : [-1, 1, -1, 3, -1, -1, 2, -1], 0.5, 2.4, 0.5, { sala: 0.7 }))), extra('apremio', -25, compases((c) => [...arpa('neon', c, LENTO[c], [0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 3, 2, 1], 0.25, 0.18, 0.35, { brillo: 0.15 }), ...pasos('bombo', c, 'x..x....x..x....', 0.5), ...pasos('reloj', c, 'x...x...x...x...', 0.5)]), { curva: [[0.5, 0], [0.75, 1]] })]),
  // Persecución: carretera, bajo que no para y la batería empujando.
  PERSECUCION: tema(148, 0.3, [
    extra('bateria', -19, compases((c) => [...pasos('bombo', c, c % 2 ? 'X..x..X...X..x..' : 'X..x..X...X.....', 1), ...pasos('caja', c, c === 7 ? '....X...X.x.XxXX' : '....X.......X...', 0.85), ...pasos('platillo', c, 'X.x.X.x.X.x.X.x.', 0.3), ...(c % 4 ? [] : pasos('estallido', c, 'X...............', 0.45))])),
    extra('bajo', -21, compases((c) => arpa('bajo', c, RUTA[c].split(' ').slice(0, 2).join(' '), [0, 0, 0, 1, 0, 0, 2, 1], 0.5, 0.42, 0.7, { lado: 0 }))),
    extra('ritmica', -21, compases((c) => { const [r, q] = RUTA[c].split(' ').map(nota); return [[0, r, 0.7, false], [1.5, r, 0.2, true], [2, q, 0.45, false], [2.5, r, 0.2, true], [3, r, 0.2, true], [3.5, q, 0.4, false]].flatMap(([t, n, d, tapada]) => [1, 2].map((toma) => ({ i: 'electrica', t: c * CUATRO + t, n, d, tapada, v: tapada ? 0.6 : 0.85, lado: toma === 1 ? -0.8 : 0.8, toma }))); }), { curva: [[0.3, 0.3], [0.6, 1]] }),
    extra('punteo', -24, () => frase('cuerda', 0.9, '0:0 E5 .5, 0:.5 G5 .5, 0:1 B5 .5, 0:1.5 A5 .5, 0:2 G5 1, 0:3 E5 1, 2:0 D5 .5, 2:.5 G5 .5, 2:1 B5 1, 2:2 D6 1, 2:3 B5 1, 4:0 E5 .5, 4:.5 G5 .5, 4:1 B5 .5, 4:1.5 E6 1.5, 4:3 D6 1, 6:0 A5 .5, 6:.5 F#5 .5, 6:1 D5 1, 7:0 D5 .5, 7:.5 F#5 .5, 7:1 B5 2', { sala: 0.35 }), { curva: [[0.6, 0], [0.8, 1]] })]),
  // La retirada: una frase sobria y sitio para oír el motor.
  RETIRADA: tema(60, 1.5, [extra('frase', -26, () => frase('cuerda', 0.7, '0:0 D4 1, 0:1 F4 1, 0:2 A4 2, 1:0 G4 3, 2:0 F4 1, 2:1 D4 1, 2:2 Bb3 2, 3:0 A3 3, 4:0 D4 1, 4:1 F4 1, 4:2 C5 2, 5:0 A4 3, 6:0 G4 1, 6:1 F4 1, 6:2 E4 2, 7:0 D4 3.5', { sala: 0.6 })), extra('fondo', -29, compases((c) => acorde('colchon', c, LENTO[c], 4.5, 0.4)))]),
};

// ——— Una música por zona. Ninguna comparte acordes, pulso ni instrumentos con otra.
const alReves = (texto, total) => texto.split(',').map((x) => { const [donde, n, d] = x.trim().split(' '), [c, p] = donde.split(':').map(Number); return { t: total - ((c - 8) * CUATRO + p + Number(d)), n: nota(n), d: Number(d) }; }).sort((a, b) => a.t - b.t);
const zona = (ppm, fondo, canto) => tema(ppm, 2.4, [extra('fondo', -25, fondo), extra('canto', -25, canto, { curva: [[0, 0.8], [0.4, 1]] })]);
const EN_ZONA = {
  // Cinturón: blues seco de minero, con un hierro que suena lejos.
  CINTURON: zona(76, compases((c) => [...arpa('cuerda', c, ['A2 E3 A3 C4', 'A2 E3 A3 C4', 'D3 A3 D4 F4', 'A2 E3 G3 C4'][c % 4], [0, -1, 1, 2, -1, 1, 3, -1], 0.5, 1.4, 0.5, { sala: 0.35 }), ...(c % 2 ? pasos('yunque', c, '............x...', 0.25) : [])]), () => frase('cuerda', 0.8, '0:2 E5 .5, 0:2.5 D5 .5, 0:3 C5 1, 1:0 A4 2.5, 2:1 D5 .5, 2:1.5 F5 .5, 2:2 E5 2, 3:1 C5 1, 3:2 A4 1.5, 4:2 G5 .5, 4:2.5 E5 .5, 4:3 D5 1, 5:0 C5 2.5, 6:1 A4 .5, 6:1.5 C5 .5, 6:2 D5 1.5, 7:0 A4 3', { sala: 0.5 })),
  // Ruta de los mercaderes: carretera al atardecer, con palmas y fuelle.
  RUTA: zona(104, compases((c) => { const a = ['C3 G3 C4 E4', 'Bb2 F3 Bb3 D4', 'F2 C3 F3 A3', 'C3 G3 C4 E4'][c % 4]; return [...arpa('cuerda', c, a, [0, 2, 1, 3, 0, 2, 1, 3], 0.5, 0.7, 0.45), ...pasos('palma', c, '....x.......x...', 0.35), { i: 'bajo', t: c * CUATRO, n: nota(a.split(' ')[0]), d: 1.4, v: 0.5 }, { i: 'bajo', t: c * CUATRO + 2.5, n: nota(a.split(' ')[1]) / (c % 4 === 2 ? 1 : 2), d: 1, v: 0.45 }]; }), () => frase('fuelle', 0.6, '0:0 G4 1.5, 0:1.5 E4 .5, 0:2 C5 2, 1:0 Bb4 1, 1:1 A4 1, 1:2 F4 2, 2:0 A4 1.5, 2:1.5 C5 .5, 2:2 F5 2, 3:0 E5 1, 3:1 D5 1, 3:2 C5 1.5, 5:0 D5 1, 5:1 C5 1, 5:2 Bb4 2, 6:0 A4 1, 6:1 G4 1, 6:2 F4 1, 6:3 A4 1, 7:0 G4 3.5', { lado: 0.2, sala: 0.35 })),
  // Anillos de Nival: hielo. Notas altas que se tocan y se quedan vibrando.
  ANILLOS: zona(66, compases((c) => arpa('cristal', c, ['E4 B4 F#5 G#5', 'A4 E5 B5 C#6', 'E4 G#4 B4 F#5', 'C#4 G#4 B4 E5'][c % 4], [0, 1, 2, 3, 2, 1, 3, 2], 0.5, 1.2, 0.4, { sala: 0.7 })), () => [...frase('silbido', 0.35, '1:0 G#5 3, 3:0 F#5 2, 3:2 E5 2, 5:0 B5 3, 6:0 A#5 2, 6:2 G#5 2, 7:0 E5 3.5', { sala: 0.8 }), ...frase('sub', 0.4, '0:0 E2 7, 2:0 E2 7, 4:0 E2 7, 6:0 C#2 7')]),
  // La Cuna: una nebulosa que respira, casi sin compás.
  NEBULOSA: zona(60, compases((c) => acorde('colchon', c, ['D3 A3 E4 F#4', 'G2 D3 A3 B3 F#4', 'B2 F#3 A3 D4', 'E3 B3 D4 G#4'][Math.floor(c / 2)], 4.6, 0.5)), () => [...frase('coro', 0.4, '0:0 F#4 6, 2:0 B4 6, 4:0 A4 6, 6:0 G#4 7', { sala: 0.8 }), ...frase('cristal', 0.35, '1:2.5 A5 1, 3:1.5 F#6 1, 5:3 E6 1, 7:2 D6 1', { sala: 0.9, lado: 0.5 })]),
  // La órbita oscura: se oye más de lo que se ve.
  OSCURA: zona(54, () => [...frase('sub', 0.6, '0:0 C2 7, 2:0 C#2 7, 4:0 C2 7, 6:0 Bb2 6'), ...[0, 3, 6].map((c) => ({ i: 'campana', t: c * CUATRO + 1, n: nota('C3'), d: 6, v: 0.4, lado: c === 3 ? 0.7 : -0.7, sala: 0.9 }))], () => frase('cristal', 0.4, '0:3 G5 .5, 1:2 G5 .5, 2:1 G5 .5, 3:0 G5 .5, 3:1 Ab5 .5, 5:3 C6 .5, 6:2 C6 .5, 7:1 Bb5 .5, 7:2 Ab5 1', { sala: 0.9 })),
  // Frontera de Escama: una marcha a media voz, tras las patrullas de otros.
  FRONTERA: zona(92, compases((c) => [...pasos('timbal', c, c % 2 ? 'x...x...x.x.x...' : 'x.......x.......', 0.4), ...pasos('caja', c, c % 4 === 3 ? '........x.xxx.xx' : '............x.x.', 0.16), ...acorde('colchon', c, ['E3 B3 E4 G4', 'E3 C4 E4 A4', 'D#3 B3 F#4 A4', 'E3 B3 E4 G4'][c % 4], 4.3, 0.35)]), () => frase('metal', 0.35, '0:0 E4 1.5, 0:1.5 F#4 .5, 0:2 G4 2, 1:0 A4 1, 1:1 G4 1, 1:2 C5 2, 2:0 B4 2, 2:2 A4 1, 2:3 F#4 1, 3:0 G4 3, 5:0 C5 1.5, 5:1.5 B4 .5, 5:2 A4 2, 6:0 B4 1, 6:1 D#5 1, 6:2 F#4 2, 7:0 E4 3.5', { sala: 0.7 })),
  // El sector que no está: la canción de la plaza, tocada de atrás hacia delante.
  SECRETO: zona(70, compases((c) => { const l = EN_CASA[7 - c].split(' ').slice(1).map(nota); return l.map((n, k) => ({ i: 'gota', t: c * CUATRO + 3 - k, n: n * 2, d: 1.8, v: 0.45, lado: k % 2 ? 0.6 : -0.6, sala: 0.7 })); }), () => alReves(SILBIDO, 32).map((x) => ({ ...x, i: 'silbido', v: 0.45, sala: 0.8 }))),
  // La estación callada: un mecanismo en cinco que nadie paró.
  ESTACION: zona(63, () => [...Array(64).keys()].filter((k) => k % 5 !== 3).map((k) => ({ i: 'marimba', t: k / 2, n: nota(['F3', 'C4', 'G3', 'F3', 'Bb3'][k % 5]) * (k % 15 > 9 ? 2 : 1), d: 0.6, v: k % 5 ? 0.35 : 0.65, lado: k % 2 ? 0.4 : -0.4, sala: 0.5 })), () => [...frase('fuelle', 0.4, '0:0 F4 5, 1:3 G4 5, 3:2 Bb4 5, 5:1 C5 5, 7:0 Bb4 4', { sala: 0.7 }), ...frase('campana', 0.4, '2:2 F3 4, 6:1 C4 4', { sala: 0.7 })]),
  // Alrededores de Aurora: la guitarra de casa, oída desde fuera.
  AURORA: zona(84, compases((c) => arpa('cuerda', c, ['G2 D3 B3 D4', 'C3 G3 E4 G4', 'E2 B2 G3 D4', 'D3 A3 D4 F#4'][c % 4], [0, 3, 2, 1, 3, 2, 1, 3], 0.5, 1.4, 0.5, { sala: 0.5 })), () => [...frase('piano', 0.45, '0:0 D5 1.5, 0:1.5 B4 .5, 0:2 G4 2, 1:0 E5 1.5, 1:1.5 D5 .5, 1:2 C5 2, 2:0 B4 1, 2:1 D5 1, 2:2 G5 2, 3:0 F#5 3, 5:0 G5 1, 5:1 E5 1, 5:2 C5 2, 6:0 D5 1, 6:1 B4 1, 6:2 G4 2, 7:0 A4 3', { sala: 0.6 }), ...frase('silbido', 0.25, '4:0 B5 3, 4:3 A5 1', { sala: 0.8 })]),
};

/** Todos los temas, con sus capas de siempre y las que dependen de la partida. */
export const REPERTORIO = Object.freeze({
  ...TEMAS, ...SITUACIONES, ...Object.fromEntries(Object.entries(EN_ZONA).map(([k, v]) => [`ZONA_${k}`, v])),
  ASCENSO: Object.freeze({ ...TEMAS.ASCENSO, capas: Object.freeze([...TEMAS.ASCENSO.capas, ...PLAZA]) }),
  TENSION: Object.freeze({ ...TEMAS.TENSION, capas: Object.freeze([...TEMAS.TENSION.capas, EN_COMBATE, ...DE_JEFE]) }),
  VICTORIA: Object.freeze({ ...TEMAS.VICTORIA, capas: Object.freeze([...TEMAS.VICTORIA.capas, EN_VICTORIA]) }),
});
const NADA = Object.freeze({});
/** Si esta capa hace falta ahora mismo: quién ha vuelto a la banda, quién está delante y cuántas piezas conserva. */
export const pideCapa = (c, { banda = null, jefe = null, partes = 3 } = NADA) => (!c.pide || !!banda?.includes(c.pide)) && (!c.jefe || c.jefe === jefe) && (!c.parte || partes >= c.parte) && !(jefe && CALLA[jefe]?.includes(c.id));
/** Cuánto suena una capa, de 0 a 1, contando la noche: entonces la plaza toca más bajo y sin percusión. */
export const cuantoSuena = (c, estado) => (pideCapa(c, estado) && !(c.dia && estado.energia < 0.2) ? nivelDeCapa(c, estado.energia) : 0);
