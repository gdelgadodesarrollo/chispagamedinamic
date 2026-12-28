// Lo propio del móvil: una palanca que nace donde se apoya el dedo, botones que responden aunque otro dedo esté moviendo, y la pantalla completa en horizontal.
export const TACTIL = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && !matchMedia('(any-pointer:fine)').matches) || location.search.includes('tactil');
const RADIO = 58, MUERTA = 0.16, LLENA = 0.7; // px de la palanca; por debajo de MUERTA no se mueve y desde LLENA va a tope
/** Sin letras de teclado en los textos. */
export const sinTeclas = (s) => (TACTIL ? s.replace(/ ?\((Q|E)\)/g, '').replace(/Tecla Q: (.)/, (_, c) => 'Botón de habilidad: ' + c) : s);
export function crearPalanca(lienzo, caja) {
  let dedo = null, x0 = 0, y0 = 0, x = 0, z = 0; const punto = caja.firstElementChild;
  const soltar = () => { dedo = null; x = z = 0; caja.classList.remove('activa'); caja.style.cssText = ''; punto.style.transform = ''; };
  lienzo.addEventListener('pointerdown', (ev) => { if (ev.pointerType !== 'touch' || dedo != null) return; dedo = ev.pointerId; x0 = ev.clientX; y0 = ev.clientY; caja.style.cssText = `left:${x0}px;top:${y0}px;bottom:auto`; caja.classList.add('activa', 'usada'); });
  addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== dedo) return; let dx = ev.clientX - x0, dy = ev.clientY - y0; const l = Math.hypot(dx, dy) || 1, k = l / RADIO;
    if (k > 1.35) { x0 += dx * (1 - 1.35 / k); y0 += dy * (1 - 1.35 / k); caja.style.left = x0 + 'px'; caja.style.top = y0 + 'px'; } // si el dedo se va lejos, la palanca lo sigue: girar es inmediato
    const v = k < MUERTA ? 0 : Math.min(1, k / LLENA); x = dx / l * v; z = dy / l * v; const m = Math.min(1, 1 / k); punto.style.transform = `translate(${dx * m}px,${dy * m}px)`;
  });
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, (ev) => { if (ev.pointerId === dedo) soltar(); });
  return { soltar, activa: () => dedo != null, x: () => x, z: () => z };
}
/** Clic de ratón o toque. El toque va por touchstart: con otro dedo en la palanca el navegador no hace clic. */
export function alTocar(el, f) { el.addEventListener('touchstart', (ev) => { ev.preventDefault(); f(ev); }, { passive: false }); el.onclick = (ev) => { f(ev); el.blur(); }; }
/** Pantalla completa y en horizontal, donde el navegador deje. Solo funciona dentro de un toque. */
export async function aPantallaCompleta() { if (!TACTIL) return; try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* iPhone no deja: se gira a mano */ } }
