// EV08.1 · Cómo se lee un combate: quién va a atacar y a qué, por dónde viene si no se ve, y qué pieza recibió cada
// impacto con su consecuencia. Puro: hechos de combate.js → texto y geometría. El color nunca es la única pista.

export const PIEZA = Object.freeze({ TRAJE: 'traje', ESCUDO: 'escudo', SECTOR: 'sector', PUERTO: 'puerto', CASCO: 'casco', MOTOR: 'motor', CANON: 'canon', ARMADURA: 'armadura', TROPA: 'tropa', NAVE: 'nave' });
export const LETRA_SECTOR = (id) => String.fromCharCode(65 + id);
const SEGUNDOS_IMPACTO = 2.2; // cuánto sigue escrito el último impacto

/** Hecho de impacto → { texto, propio }. `propio`: lo recibió la persona o lo que defiende. */
export function textoImpacto(i) {
  if (!i) return null;
  const de = `${i.queda} de ${i.total}`;
  switch (i.pieza) {
    case PIEZA.TRAJE: return { propio: true, texto: i.queda ? `Golpe en tu traje: ${de}` : 'Tu traje no aguanta más' };
    case PIEZA.SECTOR: return { propio: true, texto: i.queda ? `Sector ${i.nombre} dañado: ${de}` : `Sector ${i.nombre} destruido` };
    case PIEZA.PUERTO: return { propio: true, texto: i.queda ? `Golpe en el puerto: ${de}` : 'El puerto perdió su protección' };
    case PIEZA.TROPA: return { propio: true, texto: i.parado ? `Tropa ${i.nombre}: su protección para el golpe` : i.queda ? `Tropa ${i.nombre} dañada: ${de}` : `Tropa ${i.nombre} fuera de combate` };
    case PIEZA.ESCUDO: return { propio: false, texto: 'Escudo: disparo devuelto' };
    case PIEZA.ARMADURA: return { propio: false, texto: 'El casco lo desvía: apunta a los cañones' };
    case PIEZA.NAVE: return { propio: false, texto: i.queda ? `${i.nombre}: ${de}` : i.caido };
    default: {
      if (!i.queda) return { propio: false, texto: `${i.nombre} derribado` };
      const donde = i.pieza === PIEZA.MOTOR ? 'motor' : i.pieza === PIEZA.CANON ? 'cañón' : 'casco';
      return { propio: false, texto: `${i.nombre}: impacto en el ${donde}${i.interrumpe ? ', ataque interrumpido' : `: ${de}`}` };
    }
  }
}
/** Mientras el último impacto sigue vigente. */
export const impactoVigente = (i, ahora) => (i && ahora - i.t <= SEGUNDOS_IMPACTO ? textoImpacto(i) : null);

/** Quién apunta y a qué: «Artillería apunta al sector B». `avisa`: lo que va a hacer quien no apunta: saltar, embestir… */
export const textoCarga = (e) => e.avisa || `${e.rol} apunta ${e.tropa ? `a la tropa ${e.tropa}` : e.sector === null || e.sector === undefined ? 'a Chispa' : `al sector ${LETRA_SECTOR(e.sector)}`}`;

/**
 * Dónde avisar de algo que no está a la vista. `p`: proyección en píxeles o null (detrás de la cámara); `lateral` y
 * `vertical`: hacia qué lado queda visto desde Chispa. → null si se ve; si no, { x, y, angulo, lado } pegado al borde.
 */
export function fueraDeVista(p, { lateral, vertical }, { ancho, alto, margen = 54 }) {
  if (p && p[0] >= 0 && p[0] <= ancho && p[1] >= 0 && p[1] <= alto) return null;
  const cx = ancho / 2, cy = alto / 2;
  let dx = p ? p[0] - cx : lateral, dy = p ? p[1] - cy : -vertical;
  if (!dx && !dy) dy = 1; // justo detrás: abajo
  const k = Math.min((cx - margen) / Math.max(Math.abs(dx), 1e-6), (cy - margen) / Math.max(Math.abs(dy), 1e-6));
  dx *= k; dy *= k;
  const lado = Math.abs(dx) >= cx - margen - 1 ? (dx < 0 ? 'izquierda' : 'derecha') : dy < 0 ? 'arriba' : 'abajo';
  return { x: cx + dx, y: cy + dy, angulo: Math.atan2(dy, dx), lado };
}
export const TEXTO_LADO = Object.freeze({ izquierda: 'a la izquierda', derecha: 'a la derecha', arriba: 'por arriba', abajo: 'detrás de ti' });
