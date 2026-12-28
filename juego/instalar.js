// Guardar el juego en la pantalla de inicio. En Android y PC lo pregunta el navegador; en iPhone solo se puede hacer a mano, así que se explica.
let oferta = null; const suelta = () => { try { return self === top && location.protocol.startsWith('http'); } catch { return false; } };
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** Navegadores metidos dentro de otra aplicación: no dejan guardar nada en el inicio. */
const DENTRO = /FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|musical_ly|; wv\)|Claude/i.test(navigator.userAgent), instalada = () => matchMedia('(display-mode: fullscreen),(display-mode: standalone)').matches && !document.fullscreenElement || navigator.standalone === true;
export function prepararInstalacion(alCambiar) {
  if (!suelta()) return; const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l);
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); oferta = e; alCambiar(); }); addEventListener('appinstalled', () => { oferta = null; alCambiar(); });
  if (isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* sin él se juega igual, solo que con red */ });
}
export const sePuedeInstalar = () => suelta() && !instalada();
/** Devuelve los pasos que hay que explicar, o null si el navegador ya lo ha preguntado. */
export async function instalar() {
  if (oferta) { const o = oferta; oferta = null; o.prompt(); await o.userChoice.catch(() => {}); return null; }
  if (DENTRO) return ['Estás dentro de otra aplicación y desde aquí no se puede.', 'Abre el menú de esta ventana y elige «Abrir en el navegador».', 'Vuelve a tocar «Instalar» allí.'];
  if (IOS) return ['Toca el botón Compartir (un cuadrado con una flecha hacia arriba).', 'Baja en la lista y elige «Añadir a pantalla de inicio».', 'Toca «Añadir». Si no sale la opción, abre el juego en Safari.'];
  return ['Abre el menú del navegador (los tres puntos).', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».', 'Confirma. Si no sale la opción, abre el juego en Chrome.'];
}
