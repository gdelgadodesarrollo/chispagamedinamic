// Qué hay en la colonia y dónde: edificios, plantas y rocas como copias de modelos, las luces que alumbran alrededor y lo que brilla
// en el aire. Sin WebGL: lo dibujan cuerpos.js y fuegos.js.
import { m4 } from '../../../comun/mat.js';
import { PRESTADAS } from '../../prestadas.js';
import { enLinea, LINEA, modelosDePlaza, parteDe, piezasDePlaza } from '../../plaza-obras.js';
import { colocar, giroDe, porGiro, posar } from '../glb.js';
import { PARCELAS } from '../../superficie.js';
import { JUEGO_DE_MODELOS, MODELO, MODELO_DE_CULTIVO, MODELOS_DE_OBRA, nivelDe } from '../modelos.js';
import { lucesDe } from '../piezas.js';
import { modelosDeCompania } from './companeras.js';
import { altura, NIVEL_MAR, repartirFlora } from './terreno.js';

const propio = (m) => [...m.color, m.emite], TAU = Math.PI * 2, CUARTO = Math.PI / 2;
// Dónde está cada cosa del pueblo: mismo sitio y tamaño que lo que no se atraviesa (superficie.js). La fachada de los modelos mira a +Z.
const PUEBLO = Object.freeze([
  { que: MODELO.LONJA, x: -7.4, z: 2.4, rumbo: CUARTO, dana: 0.45 }, { que: MODELO.TALLER, x: 7.4, z: 1.6, rumbo: -CUARTO, dana: 0.30 }, { que: MODELO.CUPULA, x: 0, z: -8 }, { que: MODELO.FUENTE, x: 0, z: 0 },
  { que: MODELO.FAROLA, x: -2.3, z: 4.6, rumbo: 0.45 }, { que: MODELO.FAROLA, x: 2.3, z: 4.6, rumbo: Math.PI - 0.45 }, { que: MODELO.FAROLA, x: -2.5, z: -2.7, rumbo: -0.5 }, { que: MODELO.FAROLA, x: 2.5, z: -2.7, rumbo: Math.PI + 0.5 },
  { que: MODELO.HUERTO, x: -5.8, z: -4.2 }, { que: MODELO.HUERTO, x: -5.8, z: -5.7, rumbo: Math.PI }, { que: MODELO.CAJAS, x: -5, z: 5.9 }, { que: MODELO.BIDONES, x: 8.2, z: 5.1 }, { que: MODELO.JARDINERA, x: 3.7, z: -4.5 },
  { que: MODELO.MUELLE, x: 0, z: 0, centro: [-12.6, 2.9] }, { que: MODELO.BARCA, x: -13.2, y: NIVEL_MAR + 0.03, z: 4.72, rumbo: 0.10, flota: 1 }, { que: MODELO.GUIRNALDA, x: 0, z: 0 },
].map(Object.freeze));
const ALTO_CUBA = 0.27, BROTA = 0.22; // dónde se planta y con qué tamaño asoma
const enRueda = (que, r, giros) => giros.map((g) => { const x = Math.sin(g) * r, z = Math.cos(g) * r; return { que, x, y: altura(x, z), z, rumbo: g }; });
const OBRAS = Object.freeze({
  ESCUDO: enRueda(MODELO.PILON, 12.75, [1, 3, 5, 7].map((k) => k * Math.PI / 4)),
  BARRIO: [{ que: MODELO.PALAFITO, x: 14.6, z: -3.2, rumbo: 0 }, { que: MODELO.PALAFITO, x: 15.3, z: -0.9, rumbo: -CUARTO }, { que: MODELO.PALAFITO, x: 14.6, z: 1.5, rumbo: Math.PI }, { que: MODELO.PASARELA, x: 0, z: 0, centro: [13.8, -0.9] }],
  COLONIA_LUNAR: [{ que: MODELO.ANTENA, x: -3.4, y: altura(-3.4, -12.15), z: -12.15, rumbo: 0.4 }], MERCADO: [{ que: MODELO.MERCANTE, x: -13.5, y: NIVEL_MAR + 0.02, z: 0.55, rumbo: 0.06, flota: 0.8 }],
  FARO: [{ que: MODELO.BOYA, x: 7.2, y: NIVEL_MAR, z: 13.6, flota: 1.6 }], DESPENSA: [[2.6, -12.35], [3.75, -12.05]].map(([x, z]) => ({ que: MODELO.SILO, x, y: altura(x, z), z })),
});
/** Los modelos que hacen falta con ese aspecto de la colonia, por orden. */
export const modelosDe = (aspecto = {}) => [...JUEGO_DE_MODELOS.PUEBLO, ...(aspecto.parcelas?.length ? [MODELO.PARCELA, ...new Set(aspecto.parcelas.map((q) => MODELO_DE_CULTIVO[q.que]).filter(Boolean))] : []), ...(aspecto.danada ? [MODELO.ESCOMBROS] : []), ...(aspecto.embajada ? [MODELO.EMBAJADA] : []), ...modelosDeCompania(aspecto.compania), ...modelosDePlaza(aspecto.plaza), ...(PRESTADAS[aspecto.plano] ? [PRESTADAS[aspecto.plano].modelo, MODELO.CUNA_TIERRA] : []), ...(aspecto.obras || []).flatMap((o) => MODELOS_DE_OBRA[o] || [])];
// Lo que flota sube, baja y se mece con las mismas olas que se ven (GLSL_OLA en campo.js).
function mecer(m, f, t) {
  const alza = 0.022 * Math.sin(t * 0.72 + f.x * 0.35 + f.z * 0.22) + 0.010 * Math.sin(t * 1.27 - f.x * 0.8 + f.z * 0.6), cabeceo = 0.030 * f.flota * Math.sin(t * 0.9 + f.x), balanceo = 0.045 * f.flota * Math.sin(t * 1.15 + f.z), r = new Float32Array(m);
  for (let i = 0; i < 3; i++) { const x = m[i], y = m[4 + i], z = m[8 + i]; r[4 + i] = y + x * balanceo + z * cabeceo; r[i] = x - y * balanceo; r[8 + i] = z - y * cabeceo; } r[13] += alza; return r;
}
const NADA = Object.freeze([1e-4, 1e-4, 1e-4]), EJE_Y = [0, 1, 0]; // lo que aún no se ha levantado se encoge hasta no verse
/** Un modelo quieto se coloca una vez y se guarda: solo cambia su detalle. */
export function crearColocacion() {
  const flora = repartirFlora(), puestas = new Map(), porFase = new Map(), detalle = new Map();
  const quieta = (id, modelo, p) => {
    let c = puestas.get(id); if (!c || c.modelo !== modelo) {
      const m = colocar(p.x, p.y || 0, p.z, p.rumbo || 0, p.escala || 1), [x, z] = p.centro || [p.x, p.z]; if (p.alto) for (let i = 4; i < 7; i++) m[i] *= p.alto;
      puestas.set(id, c = { id, modelo, color: p.color || propio, ...posar(modelo, [], m), sitio: m, x, y: p.y || 0, z, tam: p.escala || 1 });
    } return c;
  };
  return {
    copias({ dame, ojo, alcance, aspecto = {}, t = 0, tranvia = LINEA.reposo }) {
      const lista = [], pon = (id, nombre, p, mas = null) => {
        const modelo = dame(nombre); if (!modelo) return; let c = quieta(id, modelo, p); if (p.flota) c = { ...c, ...posar(modelo, [], mecer(c.sitio, p, t)) };
        const d = Math.hypot(ojo[0] - c.x, ojo[1] - c.y, ojo[2] - c.z) / Math.max(1, c.tam), n = nivelDe(nombre, d, detalle.get(id) ?? null, alcance); detalle.set(id, n); lista.push({ ...c, ...mas, nivel: n });
      };
      PUEBLO.forEach((p, i) => { const apagada = aspecto.danada && p.que === MODELO.FAROLA && (i - 4) % 3 === 1; pon(`${p.que}-${i}`, p.que, p, apagada ? { color: (m) => [...m.color, m.nombre === 'luz_calida' ? 0.05 : m.emite] } : aspecto.danada && p.dana ? { roto: () => p.dana } : null); });
      if (aspecto.danada) pon('escombros', MODELO.ESCOMBROS, { x: 2.7, z: 1.4 }); if (aspecto.embajada) pon('embajada', MODELO.EMBAJADA, { x: -5.1, z: 0.55 });
      (aspecto.parcelas || []).forEach((q, i) => { const s = PARCELAS[i], planta = MODELO_DE_CULTIVO[q.que]; pon(`parcela-${i}`, MODELO.PARCELA, s);
        if (planta) pon(`cultivo-${i}-${q.crece}`, planta, { x: s.x, y: ALTO_CUBA, z: s.z, rumbo: i * 1.7 * (planta === MODELO.LINO || planta === MODELO.CUARZO), escala: BROTA + (1 - BROTA) * q.crece }, { color: (m) => [...m.color, m.emite * (q.crece === 1 ? 1.35 : 0.25 + 0.45 * q.crece)] }); });
      for (const o of aspecto.obras || []) (OBRAS[o] || []).forEach((p, i) => pon(`${o}-${i}`, p.que, p));
      for (const p of piezasDePlaza(aspecto.plaza)) { // de cada obra, solo los cuartos ya pagados; lo que gira, gira
        const modelo = dame(p.modelo); if (!modelo) continue; const gira = modelo.nodos.some((n) => parteDe(n.nombre)?.gira) && p.fase >= 4, ve = (nombre, l) => { const q = parteDe(nombre); if (!q) return; if (q.fase > p.fase) l.s = NADA; else if (q.gira) l.r = porGiro(giroDe(EJE_Y, t * 0.5), l.r); };
        pon(p.id, p.modelo, p); const c = lista.at(-1); if (c?.id !== p.id) continue; const clave = `${p.id}-${p.fase}`; let puesta = porFase.get(clave); if (!puesta || gira || puesta.modelo !== modelo) porFase.set(clave, puesta = { modelo, ...posar(modelo, [], c.sitio, ve) }); lista[lista.length - 1] = { ...c, ...puesta };
      }
      const tren = aspecto.plaza?.some((o) => o.que === 'TRANVIA' && o.fase >= 4) && dame('tranvia'); if (tren) { const p = enLinea(tranvia), y = p.y + LINEA.suelo; lista.push({ id: 'tranvia', modelo: tren, color: propio, nivel: nivelDe('tranvia', Math.hypot(ojo[0] - p.x, ojo[1] - y, ojo[2] - p.z), null, alcance), x: p.x, y, z: p.z, tam: 1, ...posar(tren, [], m4.mul(colocar(p.x, y, p.z, LINEA.rumbo), m4.rotX(-p.cuesta))) }); }
      flora.forEach((f, i) => pon(`${f.que}-${i}`, f.que === 'islote' ? MODELO.ROCA : f.que, f));
      return lista;
    },
    olvidar() { detalle.clear(); },
  };
}

/** Las luces del pueblo, para lo que tienen cerca. De día alumbran menos que el Sol, pero se notan a la sombra. */
export const focosDia = ({ aspecto = {}, t = 0 }) => lucesDe(aspecto).filter((l) => l.fuerza > 0).map((l, i) => ({ ...l, fuerza: l.fuerza * 0.55 * (1 + 0.04 * Math.sin(t * 2.1 + i * 1.7)) }));

const CALIDA = [1.0, 0.60, 0.24], TURQUESA = [0.10, 0.85, 0.80];
/** Halos de las farolas, el orbe de la plaza y las chispas que flotan sobre la hierba. */
export function llenarDestellos(p, { aspecto = {}, t = 0, quieto = false }) {
  p.limpiar();
  [[-2.3, 4.6], [2.3, 4.6], [-2.5, -2.7], [2.5, -2.7]].forEach(([x, z], i) => { if (!(aspecto.danada && i % 3 === 1)) p.halo([x, 2.2, z], CALIDA, 0.55, 0.62); });
  p.halo([0, 1.95, 0], TURQUESA, 0.55 + 0.08 * Math.sin(t * 1.7), 0.85);
  if (quieto) return;
  for (let i = 0; i < 34; i++) { // bichitos de luz: suben y bajan despacio sobre el campo
    const a = i * 2.39996, r = 3.2 + ((i * 37) % 80) / 11, u = t * (0.10 + (i % 5) * 0.022) + i, x = Math.sin(a) * r + Math.sin(u * 1.3) * 0.7, z = Math.cos(a) * r + Math.cos(u) * 0.7, y = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(u * 1.9)) + (i % 7) * 0.09, luz = Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.7), 3);
    p.halo([x, y, z], i % 4 ? [1.0, 0.80, 0.34] : [0.35, 1.0, 0.85], 1.3 * luz, 0.030);
  }
}
export { NIVEL_MAR, TAU };
