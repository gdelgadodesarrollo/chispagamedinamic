// Lo que se cruza entre la cámara y Chispa. Las cosas esbeltas o sueltas (farolas, palmeras, personas, tropas) se desvanecen enteras:
// abrirles solo un hueco dejaba trozos flotando en el aire. Los edificios y la estación sí abren el hueco, que lo hace su sombreador.
import { MODELO } from './modelos.js';

/** Cuánto se ve lo desvanecido: el decorado, nada; las personas y las tropas, un cuarto justo, que es una de las cuatro muestras del marco y no hace rejilla. */
export const SE_VE = Object.freeze({ DECORADO: 0.004, VIVO: 0.25 });
const RAPIDEZ = 8, YA = 0.02, ANCHO_CHISPA = 0.36, POR_DELANTE = 0.30, CUERPO = 0.85; // CUERPO: de la cabeza de Chispa, que es a donde se mira, a sus piernas
// Lo que se levanta del suelo: tramos de poste o de copa, con su radio y de qué altura a qué altura. Va a escala con la copia.
const TRAMOS = Object.freeze({
  [MODELO.FAROLA]: [{ radio: 0.45, de: 0, a: 2.5 }], [MODELO.PALMA]: [{ radio: 0.40, de: 0, a: 2.4 }, { radio: 1.6, de: 1.9, a: 3.1 }], [MODELO.ARBOL]: [{ radio: 0.30, de: 0, a: 1.2 }, { radio: 1.05, de: 1.0, a: 2.9 }],
  [MODELO.PILON]: [{ radio: 0.50, de: 0, a: 3.2 }], [MODELO.ANTENA]: [{ radio: 0.60, de: 0, a: 2.3 }], [MODELO.HABITANTE]: [{ radio: 0.26, de: 0, a: 1.4 }], // miden de 1,25 a 1,40 con pelo y gorro
});
// Lo que flota en órbita: bolas del tamaño del objeto (si la copia no dice el suyo).
const BOLA = Object.freeze({ [MODELO.ESCOLTA]: 0.36, [MODELO.TROPA]: 0.30, [MODELO.CAPSULA]: 0.24, [MODELO.ROCA]: 0.4, [MODELO.BALIZA]: 0.45, [MODELO.NAVE]: 0.2, [MODELO.OBRERO]: 0.26, [MODELO.DRON]: 0.2, [MODELO.MEDUSA]: 0.2, [MODELO.CAZADOR]: 0.4 });

/** ¿Pasa la mirada, de `ojo` a `meta`, a menos de `radio` de `centro` y por delante de `meta`? Con `tramo`, el centro es el pie de un poste. */
export function estorba(ojo, meta, centro, radio, tramo = null) {
  const v = meta.map((m, i) => m - ojo[i]), c = centro.map((q, i) => q - ojo[i]); if (tramo) v[1] = c[1] = 0;
  const l2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2]; if (l2 < 1e-6) return false;
  const largo = Math.hypot(...meta.map((m, i) => m - ojo[i])), k = Math.min(1, Math.max(0, (v[0] * c[0] + v[1] * c[1] + v[2] * c[2]) / l2)); if ((1 - k) * largo < POR_DELANTE) return false;
  if (Math.hypot(...v.map((x, i) => x * k - c[i])) > radio + ANCHO_CHISPA) return false;
  if (!tramo) return true;
  const alto = ojo[1] + (meta[1] - ojo[1]) * k - centro[1]; return alto > tramo.de - ANCHO_CHISPA && alto - CUERPO * k < tramo.a; // tapa si pasa de la línea que va a las piernas
}

/** Lleva la cuenta de cada objeto para que vaya y vuelva poco a poco. */
export function crearEstorbos() {
  const visto = new Map();
  const mirar = (id, tapa, dt, hasta) => {
    const meta = tapa ? hasta : 1; let v = visto.get(id) ?? 1; v += (meta - v) * (1 - Math.exp(-RAPIDEZ * dt)); if (Math.abs(v - meta) < YA) v = meta;
    if (v === 1) visto.delete(id); else visto.set(id, v); return v;
  };
  return {
    mirar,
    /** Apunta en cada copia (`ver`) cuánto se ve. Las que no están en las tablas se quedan sin él: a esas se les abre el hueco. */
    apuntar(copias, ojo, chispa, dt) {
      if (!chispa) return copias;
      for (const c of copias) {
        const tramos = TRAMOS[c.modelo.nombre], bola = c.pos && BOLA[c.modelo.nombre];
        if (tramos) { const q = c.persona || c, e = c.tam || 1; c.ver = mirar(c.id, tramos.some((t) => estorba(ojo, chispa, [q.x, q.y || 0, q.z], t.radio * e, { de: t.de * e, a: t.a * e })), dt, c.persona ? SE_VE.VIVO : SE_VE.DECORADO); }
        else if (bola) c.ver = mirar(c.id, estorba(ojo, chispa, c.pos, c.radio ?? bola), dt, SE_VE.VIVO);
      }
      return copias;
    },
    olvidar() { visto.clear(); },
  };
}
