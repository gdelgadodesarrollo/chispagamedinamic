// Cuánto dibujar según la gráfica: qué modo toca al arrancar y, dentro de cada modo, por dónde se recorta cuando no se llega.
export const GRAFICOS = Object.freeze({ AUTO: 'AUTO', ALTOS: 'ALTOS', LIGEROS: 'LIGEROS' });
const e = (escala, muestras, densidad, brillo, cada) => Object.freeze({ escala, muestras, densidad, brillo, cada });
// De más bonito a más ligero. Se baja un escalón en cuanto no se llega a 60 cuadros y se vuelve a subir si sobra tiempo.
const DE_PC = Object.freeze([e(1, 4, 1, true, 1), e(1, 2, 1, true, 1), e(0.86, 2, 0.9, true, 1), e(0.75, 2, 0.7, true, 1), e(0.62, 2, 0.5, true, 2), e(0.5, 2, 0.3, false, 3)]);
// En un móvil se recortan antes la hierba y las sombras que la nitidez: suele faltar procesador, y ahí bajar píxeles solo afea.
const DE_MOVIL = Object.freeze([e(1, 2, 1, true, 1), e(1, 2, 0.8, true, 2), e(0.95, 2, 0.6, true, 2), e(0.88, 2, 0.4, true, 3), e(0.8, 2, 0.25, false, 3), e(0.72, 2, 0.15, false, 4)]);
// Gráfica integrada: comparte memoria con el procesador y lo que le cuesta son los píxeles. Sin muestras: los bordes se suavizan al final.
const DE_LIGERA = Object.freeze([e(1, 0, 1, true, 1), e(0.9, 0, 0.8, true, 2), e(0.8, 0, 0.6, true, 2), e(0.7, 0, 0.45, false, 3), e(0.6, 0, 0.25, false, 3), e(0.5, 0, 0.1, false, 4)]);
/** `pixeles`: tope de lo que se dibuja (los letreros van aparte, siempre nítidos). `mitad`: desde qué escalón más vale ir a 30 fijos que a 45 a tirones. */
const MODOS = Object.freeze({
  pc: { escalones: DE_PC, pixeles: 3.8e6, empieza: 0, mitad: Infinity }, movil: { escalones: DE_MOVIL, pixeles: 3.8e6, empieza: 2, mitad: 3 }, ligera: { escalones: DE_LIGERA, pixeles: 1.3e6, empieza: 1, mitad: 4 },
});
export const modoDe = (calidad, tactil) => (calidad === 'ligera' ? MODOS.ligera : tactil ? MODOS.movil : MODOS.pc);
/** Las integradas de portátil y las que dibujan con el procesador. Iris Xe, Arc y las Radeon nuevas empiezan en altos y, si no llegan, se apunta. */
export const esFloja = (nombre) => /swiftshader|basic render|llvmpipe|softpipe|gma |intel.*\b(u?hd|iris)\b(?!.*\bxe\b)|radeon(\(tm\))? (hd [2-8]\d{3}[dg]|r[2-7] graphics)|geforce (8|9)\d{3}m|geforce (gt )?[2-7][1-3]0m/i.test(nombre);
/** La calidad con la que se arranca. `floja`: el nombre de la gráfica que ya se vio que no llegaba en este aparato. */
export function calidadDe({ pide = '', elige = GRAFICOS.AUTO, tactil = false, grafica = '', floja = '' }) {
  const forzada = ['alta', 'media', 'ligera', 'baja'].find((c) => pide.includes(c)); if (forzada) return forzada; // ?alta, ?media, ?ligera o ?baja en la dirección
  if (elige === GRAFICOS.LIGEROS) return 'ligera'; if (tactil) return 'movil'; if (elige === GRAFICOS.ALTOS) return 'alta';
  return esFloja(grafica) || (grafica && grafica === floja) ? 'ligera' : 'alta';
}
