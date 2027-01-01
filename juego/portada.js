import { PRIMERO, TODOS, ZONAS } from './viaje.js';
import { DIFICULTAD } from './niveles.js';
import { NOMBRES_HOGAR, recorrido } from './hogar.js';
import { revisar } from './repeticion.js';

const porId = id => document.getElementById(id);
const POR_ZONA = 5;
export const PORTADA = 'portada';

// El historial compartido puede incluir otras personas. La señal pertenece al perfil activo.
export function pendienteDeRescate(memoria) {
  const ultima = memoria.historial().at(-1);
  if (!ultima || ultima.gana || ultima.sinFin || ultima.rescate) return null;
  const r = memoria.almacen.leer(memoria.quien(), 'REPETICION', ultima.id);
  return r?.fase === 'PERDIDO' && r.crea?.heroes?.length === 1 &&
    r.crea.escenario?.modo !== 'VERSUS' && TODOS[r.indice] && !revisar(r) ? r : null;
}

export function presentar(memoria, nueva, rescatar) {
  const h = recorrido(memoria), i = memoria.siguiente(), pendiente = memoria.pendiente();
  const g = pendiente?.guardado, nivel = TODOS[g?.indice ?? i];
  const zona = nivel.viaje ? ZONAS[Math.floor((nivel.viaje - 1) / POR_ZONA)] : null;
  porId('destino').textContent = zona ? zona[0] + ' · Viaje ' + nivel.viaje : 'Clásicos';
  porId('mision').textContent = nivel.nombre;
  porId('rumbo').textContent = DIFICULTAD[g?.dificultad ?? memoria.dificultad()].nombre +
    (g ? ' · Oleada ' + (g.est.oleada + 1) : ' · ' + nivel.oleadas.length + ' oleadas');
  const ir = porId('salir-viaje');
  ir.textContent = (g ? pendiente.perdida ? 'Reintentar' : 'Continuar' : h.ganados ? 'Seguir viaje' : 'Jugar') + '   ›';
  ir.onclick = g ? () => porId('b-continuar').click() : () => nueva(i);
  const r = pendienteDeRescate(memoria), ayuda = porId('senal-iria');
  ayuda.hidden = !r;
  ayuda.onclick = r ? () => rescatar(r) : null;
  if (r) ayuda.textContent = '✦  Iria · Rescatar en ' + TODOS[r.indice].nombre;
  porId('mi-casa').textContent = 'Hogar · ' + NOMBRES_HOGAR[h.nivel - 1] + (h.pisos ? ' · Faro ' + h.pisos : '');
  const luces = porId('luces');
  luces.replaceChildren();
  ZONAS.forEach(([nombre, color], n) => {
    const estrella = document.createElement('i');
    const hecha = memoria.ganado(PRIMERO + (n + 1) * POR_ZONA - 1);
    estrella.textContent = hecha ? '✦' : '·';
    estrella.title = nombre + (hecha ? ' · completada' : '');
    estrella.style.color = hecha ? color : '#b6aed6';
    luces.append(estrella);
  });
}

// Las cuatro zonas del tramo se pueden abrir sin cargar otros mundos.
export function constelacion(caja, elegido, ampliar, cambiar) {
  const zona = Math.floor((elegido - PRIMERO) / POR_ZONA);
  const [nombre, color] = ZONAS[zona];
  const boton = porId('ver-zona');
  boton.textContent = ampliar ? 'Ver mapa completo' : 'Explorar ' + nombre;
  boton.setAttribute('aria-expanded', String(ampliar));
  boton.onclick = () => cambiar(!ampliar);
  caja.classList.toggle('ampliado', ampliar);
  if (!ampliar) return;
  caja.style.setProperty('--planeta', color);
  const alturas = [53, 33, 53, 72, 41];
  const puntos = [];
  for (const nodo of caja.querySelectorAll('.nodo')) {
    const n = Number(nodo.dataset.nivel) - 1 - zona * POR_ZONA;
    if (n < 0 || n >= POR_ZONA) { nodo.remove(); continue; }
    const x = 10 + n * 20;
    nodo.style.left = x + '%';
    nodo.style.top = alturas[n] + '%';
    puntos.push(x + ',' + alturas[n]);
  }
  caja.querySelector('svg').innerHTML = '<polyline class="ruta" fill="none" points="' + puntos.join(' ') + '"/>';
  const mundo = document.createElement('div');
  mundo.className = 'planeta';
  mundo.setAttribute('aria-hidden','true');
  caja.prepend(mundo);
}
