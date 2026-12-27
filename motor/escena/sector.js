// Marco orbital local. Conserva identificadores y consecuencias del universo.
// El movimiento global de la órbita no debe arrastrar la baliza bajo el jugador.
export const PUERTO = Object.freeze([-1.45, 0.16, -3.5]);
export const BALIZA = Object.freeze([1.15, 0.26, -0.9]); // a la derecha de Chispa, sobre el cielo vacío: se ve nada más empezar
export const INICIO = 'puerto-aurora', RADIO_PUERTO = 0.98;
const sumar = (a,b) => a.map((v,i)=>v+b[i]);
export const NAVE_AURORA = Object.freeze(sumar(PUERTO, [3.18, 1.02, 0.42]));
export const MUELLE_AURORA = Object.freeze(sumar(PUERTO, [0.62, 0.36, 1.55]));
export const LUNA_AURORA = Object.freeze(sumar(PUERTO, [3.7, -0.48, -0.35]));
export const REFUGIO_AURORA = Object.freeze(sumar(LUNA_AURORA, [0, 0.15, 1.1]));
const anticipo = {clase:'planeta',id:INICIO,pos:PUERTO,radio:RADIO_PUERTO,tipoVisual:5,semillaTerreno:4812,color:[0.13,0.62,0.84],huellas:['COLONIA']};
const muelle = { id: 'muelle-aurora', clase: 'muelle', pos: MUELLE_AURORA, rumbo: [0, 0, 1], visible: true };
const RADIO_NAVE = 0.62;
const RUMBO_NAVE = Object.freeze(MUELLE_AURORA.map((v, i) => v - NAVE_AURORA[i]));
// La nave por dentro de sus medidas: +Z hacia la boca y +Y hacia el lomo. Los mismos ejes con los que se dibuja (render/reparto.js, mirando()).
const unitario = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const FRENTE = unitario(RUMBO_NAVE), COSTADO = unitario(cruz([0, 1, 0], FRENTE)), LOMO = cruz(FRENTE, COSTADO);
/** Un punto de la nave, dado en sus medidas, en la escena. */
export const enNave = ([x, y, z]) => NAVE_AURORA.map((v, i) => v + COSTADO[i] * x + LOMO[i] * y + FRENTE[i] * z);
/** Dónde tiene la boca por la que carga el pulso y los tres cañones: ala izquierda, ala derecha y lomo. */
export const SITIOS_NAVE = Object.freeze({ boca: Object.freeze([0, -0.08, 0.40]), canones: Object.freeze([Object.freeze([-1.05, 0.66, -0.34]), Object.freeze([1.05, 0.66, -0.34]), Object.freeze([0, 0.66, -0.95])]) });
// El casco y las alas, en esferas [x, y, z, radio]: con ellas se choca y en ellas rebotan los disparos.
export const CASCO_NAVE = Object.freeze([
  [0, 0, 0.2, 0.3], [0, 0, -0.4, 0.46], [0, 0, -1.2, 0.42], [0, 0, -2, 0.48], [0, 0, -2.6, 0.54], [0, 0, -3.3, 0.28],
  [0.75, 0.16, -1.1, 0.26], [-0.75, 0.16, -1.1, 0.26], [1.2, 0.18, -1, 0.24], [-1.2, 0.18, -1, 0.24],
].map(([x, y, z, radio]) => Object.freeze({ clase: 'casco', pos: Object.freeze(enNave([x, y, z])), radio })));
/** El mundo del puerto, tan grande que solo se ve su curva por debajo. Se vuela sobre él, no por dentro. */
export const MUNDO_CERCANO = Object.freeze({ clase: 'planeta', id: 'mundo-cercano', lejana: true, pos: Object.freeze([-17, -22, -44]), radio: 26 });
/** Nave de un asedio: la escena no la trae en su proyección, solo existe mientras se defiende en persona. */
export const naveSitiadora = () => ({ clase: 'amenaza', id: 'nave-sitiadora', tipo: 'NAVE', pos: NAVE_AURORA, radio: RADIO_NAVE, rumbo: RUMBO_NAVE, carga: 0.15, visible: true, suspendida: false });

// ------------------------------------------------------------------ lo que rodea la zona de juego
/** El eje de la estación, visto desde el puerto, y el radio de su aro: los mismos números con los que se modela (herramientas/arte/orbita.py). */
export const ESTACION = Object.freeze({ centro: Object.freeze(sumar(PUERTO, [-1.5, 0.35, -5.2])), eje: Object.freeze([-0.2399, 0.8497, 0.4698]), aro: 2.9 });
// Mundos de fondo. Están tan lejos que no se llega: dan la escala. Con el tipo visual y la semilla de siempre.
export const LUNA_MAYOR = Object.freeze({ id: 'luna-mayor', clase: 'luna', lejana: true, pos: [16, 1.8, -36], radio: 2.6, color: [0.6, 0.6, 0.62], tipoVisual: 7, semillaTerreno: 26214 });
export const HORIZONTE = Object.freeze([
  { id: 'gigante-anillado', clase: 'planeta', lejana: true, pos: [-46, 32, -130], radio: 8.5, color: [0.64, 0.39, 0.78], tipoVisual: 3, semillaTerreno: 13209 },
  { id: 'mundo-azul', clase: 'planeta', lejana: true, pos: [75, 6, -120], radio: 3.6, color: [0.17, 0.56, 0.67], tipoVisual: 0, semillaTerreno: 45108 },
  LUNA_MAYOR,
]);
// Los demás mundos del universo se reparten por el cielo, cada uno siempre en su sitio: rumbo y altura en grados y tamaño aparente.
// Los primeros quedan fuera del primer encuadre, que ya tiene su gigante anillado.
const SITIOS = Object.freeze([[-66, 17, 0.030], [54, 23, 0.024], [92, -5, 0.036], [-106, 4, 0.031], [133, 15, 0.027], [-149, 21, 0.034], [171, -3, 0.026], [-84, 39, 0.020]]), LEJOS = 130;
function alHorizonte(o, sitio) {
  const [rumbo, altura, tamano] = sitio.map((v, i) => (i < 2 ? v * Math.PI / 180 : v)), c = Math.cos(altura);
  return { ...o, lejana: true, pos: [Math.sin(rumbo) * c * LEJOS, Math.sin(altura) * LEJOS, -Math.cos(rumbo) * c * LEJOS], radio: LEJOS * tamano * (0.8 + 0.4 * Math.min(1, o.radio || 0)) };
}
// Rocas sueltas a la derecha del puerto, siempre las mismas. Cuerpos fijos: con ellas y con la estación se choca.
const TRAMO_ROCAS = Object.freeze({ desde: [7.5, -2.6, -3], hasta: [15, 0.4, -27], ancho: [2.6, 1.5, 3.2], cuantas: 22 });
const azarDe = (i) => (k) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const roca = (id, pos, radio, azar) => Object.freeze({ clase: 'roca', id, pos: Object.freeze(pos), radio, eje: Object.freeze([azar(6) - 0.5, azar(7) - 0.3, azar(8) - 0.5]), giro: azar(9) * 6.28, vuelta: (azar(10) - 0.5) * 0.12, estira: Object.freeze([0.8 + azar(11) * 0.5, 0.75 + azar(12) * 0.4, 0.8 + azar(13) * 0.5]) });
const SUELTAS = Array.from({ length: TRAMO_ROCAS.cuantas }, (_, i) => {
  const azar = azarDe(i), { desde, hasta, ancho } = TRAMO_ROCAS, k = (i + azar(1)) / TRAMO_ROCAS.cuantas;
  return roca(`roca-${i}`, desde.map((v, e) => v + (hasta[e] - v) * k + (azar(2 + e) - 0.5) * 2 * ancho[e]), 0.12 + 0.95 * azar(5) ** 3.2, azar);
});
/**
 * Las rocas con cristal, cerca de donde se empieza y lejos de donde se combate: [x, y, z, radio]. La primera se ve nada más empezar. Lo que
 * da cada una y cuánto le queda lo dice la partida (vetas.js del universo), por su `id`.
 */
export const VETAS = Object.freeze([
  [3.9, 0.35, -1.2, 0.36], [5.3, -0.5, -0.1, 0.44], [6.0, 0.95, -1.5, 0.4], [7.0, 0.1, 0.7, 0.48],
  [-4.4, 0.5, 0.4, 0.42], [-5.5, -0.5, 1.4, 0.46], [-5.3, 1.25, -0.8, 0.38], [-6.8, 0.2, 0.1, 0.5],
].map(([x, y, z, radio], i) => roca(`veta-${i}`, [x, y, z], radio, azarDe(40 + i))));
export const ROCAS = Object.freeze([...VETAS, ...SUELTAS]);
const GAJOS_ARO = 14;
export const CUERPOS_FIJOS = Object.freeze([
  ...ROCAS,
  { clase: 'estructura', id: 'estacion', pos: ESTACION.centro, radio: 0.95 },
  ...Array.from({ length: GAJOS_ARO }, (_, i) => { // el aro, a gajos
    const [ex, ey, ez] = ESTACION.eje, l = Math.hypot(ey, ez), u = [0, ez / l, -ey / l], v = [ey * u[2] - ez * u[1], ez * u[0] - ex * u[2], ex * u[1] - ey * u[0]], a = i / GAJOS_ARO * Math.PI * 2;
    return { clase: 'estructura', id: `aro-${i}`, pos: ESTACION.centro.map((c, e) => c + ESTACION.aro * (Math.cos(a) * u[e] + Math.sin(a) * v[e])), radio: 0.34 };
  }),
]);

const ASPECTO_INICIAL = Object.freeze({ tipoVisual: anticipo.tipoVisual, semillaTerreno: anticipo.semillaTerreno, color: anticipo.color });
/** `inicial`: el mundo de María, que se ve igual antes y después de que la partida diga cuál es. */
export function sectorLocal(objetos, sujeto, fondo, { inicial = false } = {}) {
  const planeta = objetos.find(o=>o.clase==='planeta' && o.id===sujeto);
  const centro = planeta ? {...planeta, ...(inicial ? ASPECTO_INICIAL : {}), pos:PUERTO, radio:anticipo.radio} : anticipo;
  const sector = [centro, ...fondo, muelle];
  let vistos = 0;
  for (const obj of objetos) {
    const sitio = obj.clase === 'planeta' ? SITIOS[vistos++] : null; // cuenta también el de aquí: así los demás no cambian de sitio con el capítulo
    if (obj === planeta) continue;
    if (obj.clase === 'amenaza' && obj.tipo==='NAVE') {
      sector.push({...obj, pos:NAVE_AURORA, radio:RADIO_NAVE, rumbo:RUMBO_NAVE});
    } else if (obj.clase === 'luna') {
      if (planeta && Math.hypot(...obj.pos.map((x,i)=>x-planeta.pos[i]))<1) sector.push({...obj,pos:LUNA_AURORA,radio:0.36});
    } else if (obj.clase==='planeta') {
      if (sitio) sector.push(alHorizonte(obj, sitio));
    } else sector.push(obj);
  }
  return sector;
}
