// Cuánto dibujar según la gráfica: qué modo toca al arrancar y, dentro de cada modo, por dónde se recorta cuando no se llega.
export const GRAFICOS = Object.freeze({ AUTO: 'AUTO', ALTOS: 'ALTOS', LIGEROS: 'LIGEROS' });
const e = (escala, muestras, densidad, brillo, cada) => Object.freeze({ escala, muestras, densidad, brillo, cada });
// De más bonito a más ligero. Se baja un escalón en cuanto no se llega a 60 cuadros y se vuelve a subir si sobra tiempo.
const DE_PC = Object.freeze([e(1, 4, 1, true, 1), e(1, 2, 1, true, 1), e(0.86, 2, 0.9, true, 1), e(0.75, 2, 0.7, true, 1), e(0.62, 2, 0.5, true, 2), e(0.5, 2, 0.3, false, 3)]);
// En un móvil se recortan antes la hierba y las sombras que la nitidez: suele faltar procesador, y ahí bajar píxeles solo afea.
const DE_MOVIL = Object.freeze([e(1, 2, 1, true, 1), e(1, 2, 0.8, true, 2), e(0.95, 2, 0.6, true, 2), e(0.88, 2, 0.4, true, 3), e(0.8, 2, 0.25, false, 3), e(0.72, 2, 0.15, false, 4)]);
// Gráfica integrada: comparte memoria con el procesador y lo que le cuesta son los píxeles. Sin muestras: los bordes se suavizan al final.
const DE_LIGERA = Object.freeze([e(1, 0, 1, true, 1), e(0.9, 0, 0.8, true, 2), e(0.8, 0, 0.6, true, 2), e(0.7, 0, 0.45, false, 3), e(0.6, 0, 0.25, false, 3), e(0.5, 0, 0.1, false, 4)]);
// Teléfono humilde: modelos sencillos, sombra de una lectura y poca hierba desde el principio; la nitidez es lo último que se toca.
const DE_BASICA = Object.freeze([e(1, 0, 1, true, 2), e(1, 0, 0.7, false, 2), e(0.9, 0, 0.5, false, 3), e(0.8, 0, 0.3, false, 4), e(0.7, 0, 0.15, false, 5), e(0.6, 0, 0, false, 6)]);
/** `pixeles`: tope de lo que se dibuja (los letreros van aparte, siempre nítidos). `mitad`: desde qué escalón más vale ir a 30 fijos que a 45 a tirones. */
const MODOS = Object.freeze({
  pc: { escalones: DE_PC, pixeles: 3.8e6, empieza: 0, mitad: Infinity }, movil: { escalones: DE_MOVIL, pixeles: 3.8e6, empieza: 2, mitad: 3 }, ligera: { escalones: DE_LIGERA, pixeles: 1.3e6, empieza: 1, mitad: 4 },
  basica: { escalones: DE_BASICA, pixeles: 0.75e6, empieza: 1, mitad: 3 },
});
export const modoDe = (calidad, tactil) => (calidad === 'basica' ? MODOS.basica : calidad === 'ligera' ? MODOS.ligera : tactil ? MODOS.movil : MODOS.pc);
/** Las integradas de portátil y las que dibujan con el procesador. Iris Xe, Arc y las Radeon nuevas empiezan en altos y, si no llegan, se apunta. */
export const esFloja = (nombre) => /swiftshader|basic render|llvmpipe|softpipe|gma |intel.*\b(u?hd|iris)\b(?!.*\bxe\b)|radeon(\(tm\))? (hd [2-8]\d{3}[dg]|r[2-7] graphics)|geforce (8|9)\d{3}m|geforce (gt )?[2-7][1-3]0m/i.test(nombre);
/** Gráficas de teléfonos de entrada o ya viejos. Las que Firefox disfraza («or similar») no dicen nada: decide la memoria. */
const MOVIL_FLOJA = /adreno[^\d]*([2-4]\d\d|50\d|51\d|60\d|61\d|70\d)\b|mali-(4\d\d|t[678]\d\d|g31|g51|g52)\b|powervr.*(sgx|ge8\d{3}|g6\d{3})|videocore|vivante|tegra [234]\b/i;
/** ¿Es un teléfono de pocos recursos? `memoria` en GB y `nucleos`, como los cuenta el navegador; 0 si no los dice (el iPhone no da la memoria y sus núcleos no significan lo mismo). */
export const esHumilde = ({ grafica = '', memoria = 0, nucleos = 0 }) => (memoria > 0 && memoria <= 2) || (MOVIL_FLOJA.test(grafica) && !/or similar/i.test(grafica)) || esFloja(grafica) || (nucleos > 0 && nucleos <= 4 && !/apple/i.test(grafica));
/** La calidad con la que se arranca. `floja`: el nombre de la gráfica que ya se vio que no llegaba en este aparato. */
export function calidadDe({ pide = '', elige = GRAFICOS.AUTO, tactil = false, grafica = '', floja = '', memoria = 0, nucleos = 0 }) {
  const forzada = ['alta', 'media', 'ligera', 'basica', 'baja'].find((c) => pide.includes(c)); if (forzada) return forzada; // ?alta, ?media, ?ligera, ?basica o ?baja en la dirección
  if (elige === GRAFICOS.LIGEROS) return tactil ? 'basica' : 'ligera';
  if (tactil) return elige !== GRAFICOS.ALTOS && (esHumilde({ grafica, memoria, nucleos }) || (grafica && grafica === floja)) ? 'basica' : 'movil';
  if (elige === GRAFICOS.ALTOS) return 'alta';
  return esFloja(grafica) || (grafica && grafica === floja) ? 'ligera' : 'alta';
}
