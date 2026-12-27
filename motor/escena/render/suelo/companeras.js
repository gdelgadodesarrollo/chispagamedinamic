// Las criaturas en el puerto: cada una duerme en su refugio, a un lado de la nave, y levanta la cabeza cuando Chispa se acerca. La que hoy viene a bordo espera al pie de la rampa.
import { m4 } from '../../../comun/mat.js';
import { REFUGIOS } from '../../superficie.js';
import { CRIATURA } from '../espacio/criaturas.js';
import { colocar, posar } from '../glb.js';
import { MODELO } from '../modelos.js';

const f = Object.freeze, propio = (m) => [...m.color, m.emite], CERCA = 2.6, TALLA = 0.62, ESPERA = f({ x: 1.75, z: 8.35, rumbo: Math.PI + 0.5 });
/** Dónde descansa dentro de su refugio, en las medidas del refugio, y si lo hace cabeza abajo. */
const LECHO = f({ FARO: f({ en: [0.30, 0.36, 0.02], talla: 0.62, colgada: true }), REMACHE: f({ en: [0.10, 0.76, 0.02], talla: 0.85 }), NIMBO: f({ en: [0, 0.36, 0.06], talla: 0.72 }), COMETA: f({ en: [0.46, 1.16, 0.0], talla: 0.72, colgada: true }), TIZON: f({ en: [0, 0.42, 0], talla: 0.85 }), MIGA: f({ en: [0, 0.26, 0.02], talla: 0.62 }), VELO: f({ en: [0, 0.26, 0], talla: 0.85 }) });
const PIE = f({ FARO: 0.24, REMACHE: 0.19, NIMBO: 0.37, COMETA: 0.09, TIZON: 0.12, MIGA: 0.18, VELO: 0.17 }), BOCA_ABAJO = f([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1]);
export const modelosDeCompania = (l = []) => [...new Set(l.flatMap((c) => [MODELO[`C_${c.quien}`], ...(c.casa ? [MODELO[`R_${c.quien}`]] : [])]))];
/** Guarda lo despierta que está cada una, para que no se levanten de golpe. */
export function crearCompaneras() {
  const despierta = new Map();
  return {
    copias({ dame, compania = [], chispa = null, t = 0 }) {
      const lista = []; for (const { quien, casa, abordo } of compania) {
        const r = REFUGIOS[quien], refugio = casa && dame(MODELO[`R_${quien}`]), criatura = dame(MODELO[`C_${quien}`]), L = LECHO[quien], base = colocar(r.x, 0, r.z, r.rumbo, TALLA); if (refugio) lista.push({ id: `refugio-${quien}`, modelo: refugio, nivel: 0, color: propio, x: r.x, y: 0, z: r.z, tam: TALLA, ...posar(refugio, [], base) });
        if (!criatura || !(abordo || casa)) continue; const donde = abordo ? ESPERA : r, cerca = !!chispa && Math.hypot(chispa.x - donde.x, chispa.z - donde.z) < CERCA; let k = despierta.get(quien) ?? (abordo ? 1 : 0); k += ((cerca || abordo ? 1 : 0) - k) * 0.06; despierta.set(quien, k);
        const m = abordo ? colocar(ESPERA.x, PIE[quien] * 0.55, ESPERA.z, ESPERA.rumbo, 0.55) : m4.mul(m4.mul(base, colocar(L.en[0], L.en[1], L.en[2], 0, L.talla)), L.colgada ? BOCA_ABAJO : m4.identidad());
        const suelo = Math.atan2((chispa?.x ?? donde.x) - donde.x, (chispa?.z ?? donde.z + 1) - donde.z) - donde.rumbo, mira = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(suelo), Math.cos(suelo)))) * (cerca ? k : 0), c = { quien, posada: true, duerme: 1 - k, gesto: cerca ? 0.75 * k : abordo ? 0.15 : 0, esconde: 0, ladeo: 0, giroCabeza: mira, alzaCabeza: cerca ? 0.25 * k : 0 };
        lista.push({ id: `criatura-${quien}`, modelo: criatura, nivel: 0, color: propio, x: donde.x, y: 0, z: donde.z, tam: 0.5, ...posar(criatura, [], m, (n, l) => CRIATURA[quien].retoque(n, l, c, t + r.x)) });
      } return lista;
    },
    olvidar() { despierta.clear(); },
  };
}
