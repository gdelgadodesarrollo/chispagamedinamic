// Cómo se ve cada cosa: traduce el estado del núcleo a modelos posados y piezas sencillas. No decide nada del juego.
import { colocar, giroDe, posar } from '../motor/escena/render/glb.js';
import { MALLA } from '../motor/escena/render/piezas.js';
import { TIPO, MONEDA, EDIFICIOS, ENEMIGOS, PAGO } from './niveles.js';
import { DE_ENEMIGO, DE_PAD, DE_TRABAJADOR } from './nucleo.js';
import { decorar } from './mapa.js';

const { CUBO, CILINDRO, ESFERA, CONO } = MALLA, TAU = Math.PI * 2;
/** Si Chispa está al lado: solo sirve para dibujar, así que no entra en las capturas. */
export const JUNTO = Symbol('junto'), TRAJE = Symbol('traje'), FIESTA = Symbol('fiesta');
export const COLOR = Object.freeze({ oro: [0.86, 0.36, 0.015], comida: [0.88, 0.19, 0.03], hoja: [0.16, 0.55, 0.12], disco: [0.055, 0.065, 0.17], piedra: [0.27, 0.30, 0.38], libre: [0.40, 0.50, 0.74], hecho: [0.88, 0.42, 0.03], mejora: [0.25, 0.85, 0.55] });
/** Cada clase de edificio, de un color: el círculo dice qué es antes de leerlo. */
export const DE_TIPO = Object.freeze({ GRANJA: [0.20, 0.72, 0.16], MINA: [0.95, 0.55, 0.03], TORRE: [0.10, 0.34, 1.0], BARRERA: [0.95, 0.22, 0.05], CHOZA: [0.15, 0.75, 0.90], CASTILLO: [0.50, 0.20, 1.0] });
export const DE_PODER = Object.freeze({ RAYO: [1.0, 0.72, 0.08], BOTAS: [0.25, 0.80, 1.0], CURA: [0.25, 1.0, 0.45] });
/** Aparece con rebote: 0 al nacer, se pasa un poco y se queda en 1. */
export const rebote = (t) => (t >= 1.1 ? 1 : Math.max(0, 1 - Math.exp(-5.5 * t) * Math.cos(13 * t)));
const estirar = (M, x, y, z) => { const m = Array.from(M); for (let i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } return m; };
const mezcla = (a, b, k) => a + (b - a) * k;

// Los enemigos van de rojo; los nuestros, de azul y dorado.
const TINTE = {
  varano: { escama_v: [0.62, 0.035, 0.03], placa_v: [0.16, 0.02, 0.035], panza_v: [0.95, 0.36, 0.16], membrana_v: [0.75, 0.08, 0.05], hueso: [0.95, 0.82, 0.62], veneno: [1.0, 0.45, 0.05, 0.6], ojo_v: [1.0, 0.85, 0.15, 1.0], nucleo_v: [1.0, 0.3, 0.05, 0.8], guante: [0.12, 0.03, 0.04] },
  mastin: { mas_o: [0.66, 0.045, 0.03], mas_h: [0.24, 0.23, 0.28], mas_n: [0.06, 0.05, 0.07], gus_d: [1.0, 0.62, 0.12], mas_l: [1.0, 0.75, 0.15, 1.0] },
  devorador: { corteza: [0.46, 0.045, 0.05], membrana: [0.9, 0.12, 0.08], filo: [0.98, 0.86, 0.62], quitina: [0.85, 0.42, 0.10], gema_mineral: [1.0, 0.55, 0.1, 0.8], nucleo_e: [1.0, 0.3, 0.05, 1.0] },
  urraca: { urr_n: [0.055, 0.03, 0.10], urr_a: [0.62, 0.05, 0.10], urr_b: [1.0, 0.80, 0.30], cal_h: [0.95, 0.62, 0.15], urr_l: [1.0, 0.75, 0.15, 1.0] },
  cazador: { escama_v: [0.55, 0.03, 0.20], placa_v: [0.16, 0.02, 0.07], panza_v: [0.95, 0.42, 0.30], membrana_v: [0.98, 0.30, 0.06], hueso: [0.95, 0.82, 0.62], veneno: [1.0, 0.45, 0.05, 0.6], ojo_v: [1.0, 0.85, 0.15, 1.0] },
  tit_centinela: { tit_c: [0.62, 0.06, 0.05], tit_h: [0.30, 0.30, 0.38], tit_n: [0.06, 0.05, 0.08], tit_g: [0.90, 0.50, 0.10], tit_o: [1.0, 0.35, 0.10, 1.0], tit_r: [0.75, 0.20, 0.05] },
  obrero: { franja: [0.08, 0.32, 0.95], traje: [0.86, 0.90, 0.98] },
};
// [muro, remate, luz propia del remate]: madera, acero, púrpura y oro, cristal y oro macizo.
const DE_BARRERA = [null, [[0.36, 0.17, 0.06], [0.10, 0.32, 0.90], 0], [[0.22, 0.30, 0.48], [0.60, 0.68, 0.80], 0], [[0.26, 0.10, 0.52], [0.98, 0.58, 0.08], 0.05], [[0.04, 0.34, 0.42], [0.35, 1.0, 0.92], 0.5], [[0.70, 0.36, 0.03], [1.0, 0.92, 0.55], 0.45]];
const pintar = (tinte, { flash = 0, frio = 0 } = {}) => (m) => { const c = tinte?.[m.nombre], q = c ? [c[0], c[1], c[2], c[3] ?? m.emite ?? 0] : [m.color[0], m.color[1], m.color[2], m.emite ?? 0]; if (frio) { q[0] = mezcla(q[0], 0.35, 0.6 * frio); q[1] = mezcla(q[1], 0.75, 0.6 * frio); q[2] = mezcla(q[2], 1.0, 0.7 * frio); } if (flash) { for (let i = 0; i < 3; i++) q[i] = mezcla(q[i], 1, flash); q[3] = Math.max(q[3], flash * 0.9); } return q; };

const REINA = { corteza: [0.20, 0.04, 0.42], membrana: [0.95, 0.10, 0.55], filo: [1.0, 0.80, 0.25], quitina: [1.0, 0.58, 0.08], gema_mineral: [1.0, 0.25, 0.8, 1.0], nucleo_e: [1.0, 0.2, 0.7, 1.0] };
export function crearVista(modelos) {
  const M = (n) => modelos.dame(n); let fijas = [], def = null;
  const copia = (id, nombre, mundo, { retoque = null, color = null, nivel = 0, roto = null } = {}) => { const modelo = M(nombre), c = { id, modelo, nivel, color: color || pintar(TINTE[nombre]), ...posar(modelo, [], mundo, retoque) }; if (roto) c.roto = roto; return c; };
  const PIE = { roca: 0.45, arbol: 0.1, palma: 0.1, mata: 0, brote: 0, cuarzo: 0.05, arbol_cristal: 0.9, aguja_hielo: 0.72, farola: 0, cajas: 0, bidones: 0 };

  // ---------------------------------------------------------------- personajes
  function trabajador(w, t, vivas) {
    const e = 1.22 * rebote(w.nace), bote = Math.abs(Math.sin(w.paso)) * 0.07 * w.anda + (w[FIESTA] ? Math.abs(Math.sin(t * 7 + w.id)) * 0.35 * w[FIESTA] : 0), lleva = w.carga > 0, pega = w.estado === DE_TRABAJADOR.REPARA && w.anda < 0.3, sw = Math.sin(w.paso) * 0.85 * w.anda;
    const retoque = (n, l) => {
      if (n.startsWith('pierna_d')) l.r = giroDe([1, 0, 0], sw); else if (n.startsWith('pierna_i')) l.r = giroDe([1, 0, 0], -sw);
      else if (n.startsWith('brazo_d')) l.r = giroDe([1, 0, 0], pega ? -1.5 + Math.sin(t * 11) * 0.7 : lleva ? 0.7 : -sw * 0.9); else if (n.startsWith('brazo_i')) l.r = giroDe([1, 0, 0], lleva ? 0.7 : sw * 0.9);
      else if (n.startsWith('soplete') && !pega) l.s = [0.001, 0.001, 0.001]; else if (n.startsWith('cabeza')) l.r = giroDe([0, 0, 1], Math.sin(w.paso) * 0.07 * w.anda);
    };
    for (let i = 0; i < w.carga; i++) { const b = -0.36, l = w.carga > 3 ? (i % 2 - 0.5) * 0.34 : 0, x = w.x + Math.sin(w.rumbo) * b + Math.cos(w.rumbo) * l, z = w.z + Math.cos(w.rumbo) * b - Math.sin(w.rumbo) * l, y = 0.62 + (w.carga > 3 ? i >> 1 : i) * 0.2 + bote; if (w.que === MONEDA.ORO) vivas.pon(CILINDRO, [x, y, z], [0.40, 0.15, 0.40], COLOR.oro, { brillo: 0.6, emite: 0.03 }); else fruta(vivas, x, y, z, 0.30); }
    return copia('w' + w.id, 'obrero', colocar(w.x, 0.46 * e + bote, w.z, w.rumbo, e), { retoque, nivel: 1, color: pintar({ ...TINTE.obrero, traje: w[TRAJE] || TINTE.obrero.traje }) });
  }
  const fruta = (L, x, y, z, d) => { L.pon(ESFERA, [x, y, z], [d, d * 0.92, d], COLOR.comida, { brillo: 0.35, emite: 0.06 }); L.pon(CONO, [x, y + d * 0.55, z], [d * 0.34, d * 0.34, d * 0.34], COLOR.hoja); };
  /** Los alados y ladrones cambian con la civilización: [modelo, escala, tinte]. Sin civilización, los de siempre. */
  const ALADO = { DEVORADORES: ['cazador', 0.8, [1.0, 0.35, 0.12]], COLMENA: ['mg_polilla', 0.42, [1.0, 0.72, 0.2]], PIRATAS: ['urraca', 0.8, [0.15, 0.85, 0.35]], MECANICOS: ['saqueador', 0.3, null], ESPECTROS: ['cazador', 0.75, [0.25, 0.18, 0.5]], TITANES: ['urraca', 0.95, [0.9, 0.35, 0.3]], ASTRALES: ['mg_polilla', 0.4, [0.45, 0.95, 1.0]] }; let bando = null;
  function enemigo(m, t) {
    const muere = m.estado === DE_ENEMIGO.MUERE, k = muere ? m.muerto / 0.55 : 0, encoge = muere ? Math.max(0.01, 1 - k * k) : 1, golpe = m.embiste > 0 ? Math.sin(m.embiste * Math.PI) : 0, sw = Math.sin(m.paso), nivel = m.tipo === 'SOLDADO' ? 1 : 0;
    const avance = golpe * 0.30 * m.tam, x = m.x + Math.sin(m.rumbo) * avance, z = m.z + Math.cos(m.rumbo) * avance, sube = muere ? Math.sin(k * Math.PI) * 0.7 : 0, giro = m.rumbo + (muere ? k * 5 : 0), color = (n) => pintar(TINTE[n], { flash: muere ? 0.75 * (1 - k) : Math.min(1, m.destello * 1.2) * (m.tipo === 'GIGANTE' ? 0.35 : 0.85), frio: m.frio > 0 ? (m.tipo === 'GIGANTE' ? 0.4 : 1) : 0 });
    if (m.tipo === 'SOLDADO') {
      const e = 0.98 * m.tam * encoge, retoque = (n, l) => {
        if (n.startsWith('pierna_d')) l.r = giroDe([1, 0, 0], sw * 0.8 * m.anda); else if (n.startsWith('pierna_i')) l.r = giroDe([1, 0, 0], -sw * 0.8 * m.anda);
        else if (n.startsWith('brazo')) l.r = giroDe([1, 0, 0], -0.5 + (n[6] === 'd' ? -sw : sw) * 0.5 * m.anda - golpe * 1.5); else if (n.startsWith('mandibula')) l.r = giroDe([1, 0, 0], 0.12 + golpe * 0.5);
        else if (n.startsWith('cola')) l.r = giroDe([0, 1, 0], Math.sin(m.paso - Number(n[5]) * 0.7) * 0.22); else if (n.startsWith('lanzador')) l.s = [0.001, 0.001, 0.001];
      };
      return copia('e' + m.id, 'varano', colocar(x, 0.56 * e + sube + Math.abs(sw) * 0.07 * m.anda, z, giro, e), { retoque, color: color('varano'), nivel });
    }
    if (ENEMIGOS[m.tipo].vuela) { // baten alas y se mecen; al caer, se van al suelo dando vueltas
      const ladron = m.tipo === 'LADRON', A = ladron ? null : ALADO[bando], n = A ? A[0] : ladron ? 'urraca' : 'cazador', base = color(n), tinta = A?.[2], e = (A ? A[1] : ladron ? 0.62 : 0.98) * m.tam * encoge, bate = Math.sin(t * (ladron ? 15 : 11) + m.id), alto = ENEMIGOS[m.tipo].alto * (muere ? 1 - k : 1) + Math.sin(t * 2.6 + m.id) * 0.10 - golpe * 0.45;
      return copia('e' + m.id, n, colocar(x, Math.max(0.35, alto + 0.25), z, giro, e), { retoque: (q, l) => { if (q.startsWith('ala_d') || q.startsWith('ala_i')) l.r = giroDe([0, 0, 1], (q[4] === 'd' ? 1 : -1) * (0.12 + bate * 0.55)); else if (q.startsWith('cola')) l.r = giroDe([0, 1, 0], Math.sin(t * 5 - Number(q[5] || 0)) * 0.2); }, color: tinta ? (q) => { const c = base(q), l = 0.35 + 0.65 * Math.max(c[0], c[1], c[2]); return [tinta[0] * l, tinta[1] * l, tinta[2] * l, c[3]]; } : base, nivel: A && A[0] !== 'cazador' && A[0] !== 'urraca' ? 0 : nivel });
    }
    if (m.tipo === 'BLINDADO') { const e = 0.86 * m.tam * encoge, bote = Math.abs(sw) * 0.10 * m.anda; return copia('e' + m.id, 'tit_centinela', colocar(x, 0.38 * e + sube + bote, z, giro + sw * 0.05 * m.anda, e), { retoque: (n, l) => { if (n.startsWith('brazo')) l.r = giroDe([1, 0, 0], -golpe * 1.3 + (n[6] === 'd' ? sw : -sw) * 0.35 * m.anda); else if (n.startsWith('cabeza')) l.r = giroDe([0, 1, 0], Math.sin(t * 1.4 + m.id) * 0.25); }, color: color('tit_centinela') }); }
    if (m.tipo === 'BRUTO') { const e = 0.86 * m.tam * encoge, bote = Math.abs(sw) * 0.16 * m.anda; return copia('e' + m.id, 'mastin', estirar(colocar(x, 0.46 * e + sube + bote, z, giro, e), 1.12 + (0.16 - bote) * 0.3, 1 - (0.16 - bote) * 0.35, 1), { retoque: (n, l) => { if (n.startsWith('mandibula')) l.r = giroDe([1, 0, 0], 0.1 + golpe * 0.6 + Math.abs(sw) * 0.12); }, color: color('mastin') }); }
    const e = 0.50 * m.tam * encoge, bote = Math.abs(sw) * 0.18 * m.anda, abre = 0.25 + Math.sin(t * 2.2) * 0.12 + golpe * 0.6;
    return copia('e' + m.id, 'devorador', estirar(colocar(x, 0.95 * e + sube + bote + golpe * 0.5, z, giro + sw * 0.06, e), 1 + golpe * 0.06, 1 - golpe * 0.08, 1), { retoque: (n, l) => { if (n.startsWith('mandibula_i')) l.r = giroDe([0, 1, 0], -abre); else if (n.startsWith('mandibula_d')) l.r = giroDe([0, 1, 0], abre); }, color: m.tipo === 'JEFE' ? pintar(REINA, { flash: muere ? 0.75 * (1 - k) : Math.min(1, m.destello * 1.2) * 0.25, frio: m.frio > 0 ? 0.25 : 0 }) : color('devorador') });
  }

  // ---------------------------------------------------------------- edificios
  function edificio(p, t, copias, vivas) {
    const n = Math.min(5, p.nivel), k = rebote(p.nace), { ex: x, ez: z } = p, pon = (nombre, dx, y, dz, rumbo, e, mas) => copias.push(copia(`p${p.id}${nombre}${dx}`, nombre, colocar(x + dx * k, y * k, z + dz * k, rumbo, Math.max(0.01, e * k)), mas));
    if (p.tipo === TIPO.GRANJA) {
      if (n === 1) pon('huerto', 0, 0, 0, 0.05, 0.72); else { const e = n === 2 ? 1.6 : 1.85; pon('invernadero', 0, 0.51 * e, 0, 0.3, e); if (n > 2) pon('silo', -1.35, 0.1, -0.7, 0.4, 0.75); if (n > 3) pon('silo', 1.35, 0.1, -0.7, -0.4, 0.75); if (n > 4) pon('huerto', 0, 0, -1.5, 0, 0.62); }
    } else if (p.tipo === TIPO.MINA) {
      const e = [0, 0.50, 0.66, 0.82, 0.92, 1.02][n]; const seca = p.seca, gris = seca ? { color: (q) => [0.13, 0.13, 0.16, 0] } : undefined; pon('veta_energia', 0, 0.75 * e, -0.35, 0.6 + p.id, e, gris); if (p.rica > 1) for (const l of [-1, 1]) pon('veta_energia', l * 1.05, 0.42 * e, -0.55, l + p.id, e * 0.58, gris || { color: (q) => (q.emite ? [1.0, 0.62, 0.08, 0.9] : [q.color[0], q.color[1], q.color[2], 0]) }); pon('crisol', n > 1 ? 0.35 : 0.15, 0, 0.35, 0.2, [0, 1.1, 1.3, 1.55, 1.7, 1.85][n]);
    } else if (p.tipo === TIPO.TORRE) {
      const coz = p.sacude * 0.10, alto = [0, 0.55, 0.85, 0.70, 0.90, 1.10][n] * (p.rama === 'HIELO' ? 0.5 : 1), r = [0, 1.25, 1.5, 1.75, 1.95, 2.2][n], ax = -Math.sin(p.giro) * coz, az = -Math.cos(p.giro) * coz;
      vivas.pon(CILINDRO, [x, alto * k * 0.5, z], [r * k, alto * k, r * k], COLOR.piedra, { brillo: 0.15 }); vivas.pon(CILINDRO, [x, alto * k, z], [r * 1.1 * k, 0.12 * k, r * 1.1 * k], n > 1 ? COLOR.hecho : [0.16, 0.34, 0.80], { brillo: 0.4 });
      const e = 0.84 + 0.06 * (n - 2), y = alto + 0.66 + (n - 2) * 0.05; if (n === 1) pon('torre_prueba', ax, alto + 0.9, az, p.giro, 1.0, { color: pintar({ torre_a: [0.10, 0.32, 0.92], raya_a: [1.0, 0.70, 0.15] }) });
      else if (p.rama === 'CANON') pon('torreta_casco', ax * 2, y, az * 2, p.giro, e * 1.12, { color: pintar({ tor_g: [0.55, 0.13, 0.03], tor_v: [1.0, 0.66, 0.12], tor_l: [1.0, 0.5, 0.1, 1.0] }) });
      else if (p.rama === 'RAYO') { pon('pilon', 0, alto, 0, 0, 0.62 + 0.05 * n); const q = 0.24 + 0.02 * n + p.sacude * 0.12; vivas.pon(ESFERA, [x, alto + 1.95 * k, z], [q * 1.6, q * 1.6, q * 1.6], [0.70, 0.40, 1.0], { emite: 1 }); for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3; vivas.pon(CUBO, [x + Math.sin(a) * 0.62, alto + 1.5 + Math.sin(t * 5 + i) * 0.15, z + Math.cos(a) * 0.62], [0.10, 0.30, 0.10], [0.85, 0.65, 1.0], { giro: a, emite: 0.9 }); } }
      else if (p.rama === 'VENENO') { pon('crisol', 0, alto, 0, 0.2, 1.5 + 0.1 * n, { color: (q) => [q.color[0] * 0.35, q.color[1] * 0.7 + 0.06, q.color[2] * 0.35, q.emite ?? 0] }); for (let i = 0; i < 4; i++) { const f = (t * 0.7 + i / 4) % 1, a = i * 1.9; vivas.pon(ESFERA, [x + Math.sin(a) * 0.26, alto + 0.75 + f * 0.9, z + Math.cos(a) * 0.26], [0.3 * (1 - f), 0.3 * (1 - f), 0.3 * (1 - f)], [0.30, 1.0, 0.12], { emite: 0.8 }); } }
      else if (p.rama === 'MORTERO') { const s = Math.sin(p.giro), c = Math.cos(p.giro), l = (0.95 + 0.07 * n) * k, b = p.sacude * 0.25; vivas.pon(ESFERA, [x, alto + 0.2, z], [1.0 * k, 0.8 * k, 1.0 * k], [0.18, 0.20, 0.30], { brillo: 0.4 }); vivas.pon(CILINDRO, [x + s * (0.28 - b), alto + 0.68 - b * 0.5, z + c * (0.28 - b)], [0.62 * k, l, 0.62 * k], [0.24, 0.27, 0.40], { giro: p.giro, inclina: 0.55, brillo: 0.5 }); vivas.pon(CILINDRO, [x + s * (0.52 - b), alto + 1.08 - b * 0.5, z + c * (0.52 - b)], [0.76 * k, 0.16, 0.76 * k], [1.0, 0.60, 0.08], { giro: p.giro, inclina: 0.55, brillo: 0.5 }); }
      else if (p.rama === 'SISMO') { const b = p.sacude * 0.5, y0 = alto + 0.9 + 0.35 * (1 - p.sacude); vivas.pon(CILINDRO, [x, alto + 0.25, z], [1.25 * k, 0.5, 1.25 * k], [0.42, 0.26, 0.14], { brillo: 0.3 }); for (const s of [-1, 1]) vivas.pon(CUBO, [x + s * 0.55 * k, alto + 0.95, z], [0.16, 1.5, 0.16], [1.0, 0.66, 0.12], { brillo: 0.5 }); vivas.pon(CUBO, [x, y0 - b * 0.6, z], [0.85 * k, 0.6, 0.85 * k], [0.28, 0.30, 0.38], { brillo: 0.6 }); vivas.pon(CUBO, [x, y0 - b * 0.6 - 0.32, z], [0.95 * k, 0.1, 0.95 * k], [1.0, 0.45, 0.08], { emite: 0.8 }); }
      else if (p.rama === 'PERFORA') { const s = Math.sin(p.giro), c = Math.cos(p.giro), l = (1.7 + 0.1 * n) * k, b = p.sacude * 0.35; vivas.pon(ESFERA, [x, alto + 0.35, z], [0.9 * k, 0.8 * k, 0.9 * k], [0.75, 0.55, 0.15], { brillo: 0.8 }); vivas.pon(CILINDRO, [x + s * (0.6 - b), alto + 0.75, z + c * (0.6 - b)], [0.26 * k, l, 0.26 * k], [0.80, 0.84, 0.92], { giro: p.giro, inclina: 1.5708, brillo: 0.9 }); vivas.pon(CONO, [x + s * (0.6 - b + l * 0.6), alto + 0.75, z + c * (0.6 - b + l * 0.6)], [0.42 * k, 0.6, 0.42 * k], [1.0, 0.82, 0.25], { giro: p.giro, inclina: 1.5708, emite: 0.5 }); }
      else if (p.rama === 'FARO') { vivas.pon(CILINDRO, [x, alto + 0.75, z], [0.8 * k, 1.5, 0.8 * k], [0.94, 0.94, 0.98], { brillo: 0.3 }); vivas.pon(CILINDRO, [x, alto + 0.8, z], [0.84 * k, 0.35, 0.84 * k], [0.88, 0.18, 0.14], { brillo: 0.3 }); const q = 0.55 * k + p.sacude * 0.12; vivas.pon(ESFERA, [x, alto + 1.75, z], [q, q, q], [1.0, 0.92, 0.45], { emite: 1 }); vivas.pon(CONO, [x, alto + 2.2, z], [0.9 * k, 0.45, 0.9 * k], [0.88, 0.18, 0.14], { brillo: 0.3 }); for (const s of [0, Math.PI]) { const a = t * 1.4 + s; vivas.pon(CUBO, [x + Math.sin(a) * 1.1, alto + 1.75, z + Math.cos(a) * 1.1], [0.12, 0.1, 1.5], [1.0, 0.95, 0.6], { giro: a, emite: 1 }); } }
      else if (p.rama === 'ARPON') { const s = Math.sin(p.giro), c = Math.cos(p.giro), b = p.sacude * 0.4; vivas.pon(CUBO, [x, alto + 0.35, z], [0.9 * k, 0.55, 0.9 * k], [0.45, 0.27, 0.13], { giro: p.giro, brillo: 0.2 }); vivas.pon(CUBO, [x + s * 0.35, alto + 0.8, z + c * 0.35], [1.7 * k, 0.12, 0.16], [0.55, 0.34, 0.16], { giro: p.giro, brillo: 0.2 }); vivas.pon(CILINDRO, [x + s * (0.5 - b), alto + 0.9, z + c * (0.5 - b)], [0.12, 1.7 * k, 0.12], [0.75, 0.80, 0.88], { giro: p.giro, inclina: 1.5708, brillo: 0.8 }); vivas.pon(CONO, [x + s * (1.45 - b), alto + 0.9, z + c * (1.45 - b)], [0.36, 0.5, 0.36], [0.30, 0.85, 0.80], { giro: p.giro, inclina: 1.5708, emite: 0.4 }); vivas.pon(CILINDRO, [x - s * 0.45, alto + 0.8, z - c * 0.45], [0.5, 0.5, 0.5], [0.85, 0.72, 0.45], { giro: p.giro }); }
      else if (p.rama === 'HIELO') pon('torre_frio', 0, alto, 0, n > 3 ? t * 0.5 : 0, 0.90 + 0.05 * (n - 2) + p.sacude * 0.04); else pon('torreta_casco', ax, y, az, p.giro, e, { color: pintar({ tor_g: [0.10, 0.30, 0.85], tor_v: [1.0, 0.66, 0.12] }) });
      if (p.nivel > 4) { const c = p.rama === 'CANON' ? [1.0, 0.45, 0.08] : p.rama === 'RAYO' ? [0.75, 0.45, 1.0] : p.rama === 'VENENO' ? [0.35, 1.0, 0.2] : p.rama === 'MORTERO' ? [1.0, 0.7, 0.15] : p.rama === 'SISMO' ? [1.0, 0.45, 0.1] : p.rama === 'PERFORA' ? [1.0, 0.85, 0.3] : p.rama === 'FARO' ? [1.0, 0.95, 0.6] : p.rama === 'ARPON' ? [0.3, 0.9, 0.8] : [0.35, 0.85, 1.0], N = Math.min(8, p.nivel - 1); for (let i = 0; i < N; i++) { const a = t * 1.6 + i * TAU / N; vivas.pon(ESFERA, [x + Math.sin(a) * 1.25 * k, 2.2 + Math.sin(t * 3 + i) * 0.2, z + Math.cos(a) * 1.25 * k], [0.24, 0.24, 0.24], c, { emite: 0.9 }); } }
      if (p.apagada > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; vivas.pon(ESFERA, [x + Math.sin(a) * 0.6, 2.9, z + Math.cos(a) * 0.6], [0.2, 0.2, 0.2], [1.0, 0.25, 0.2], { emite: 1 }); }
    } else if (p.tipo === TIPO.CHOZA) pon('taller', 0, 0, 0, 0.12, 0.40);
    else if (p.tipo === TIPO.BARRERA && p.estado !== DE_PAD.ROTO) {
      // Muro bajo de almenas con pinchos hacia ellos: se ve por encima y se entiende de lejos. Con los golpes pierde almenas.
      const [muro, remate, luz] = DE_BARRERA[n], H = (0.46 + 0.10 * n) * k, falta = 1 - p.hp / p.maxHp, g = p.giro, s = Math.sin(g), c = Math.cos(g), tiembla = p.sacude * 0.10, flash = Math.max(0, p.sacude - 0.5) * 0.35, en = (u, y, f) => [x + c * u + s * (f - tiembla), y, z - s * u + c * (f - tiembla)], CAEN = [0.72, 0.30, 0.86, 0.48, 0.62];
      vivas.pon(CUBO, en(0, H * 0.27, 0), [2.55, H * 0.54, 0.42], muro, { giro: g, emite: flash }); vivas.pon(CUBO, en(0, H * 0.56, 0), [2.62, 0.09, 0.50], remate, { giro: g, brillo: 0.45, emite: luz * 0.5 + flash });
      for (let i = 0; i < 5; i++) { if (falta > CAEN[i]) continue; const u = (i - 2) * 0.52, h = H * (i % 2 ? 0.86 : 1); vivas.pon(CUBO, en(u, H * 0.55 + (h - H * 0.55) / 2, 0), [0.40, h - H * 0.55, 0.36], muro, { giro: g, emite: flash }); if (n > 1) vivas.pon(n > 3 ? CONO : CUBO, en(u, h + (n > 3 ? 0.10 : 0.03), 0), n > 3 ? [0.30, 0.24, 0.30] : [0.44, 0.07, 0.42], remate, { giro: g, brillo: 0.4, emite: luz }); }
      for (let i = 0, N = n + 2; i < N; i++) if (falta < 0.35 + 0.6 * ((i * 0.618) % 1)) vivas.pon(CONO, en((i - (N - 1) / 2) * 2.3 / N, H * 0.34, 0.36), [0.17, 0.50 + 0.04 * n, 0.17], [0.80, 0.82, 0.90], { giro: g, inclina: 1.25, brillo: 0.6 });
      if (n > 1 && p.rama === 'FUEGO') for (let i = 0; i < 5; i++) { const f = 0.75 + 0.35 * Math.sin(t * 11 + i * 2.1); vivas.pon(CONO, en((i - 2) * 0.5, H + 0.22 * f, 0.1), [0.26, 0.55 * f, 0.26], i % 2 ? [1.0, 0.55, 0.05] : [1.0, 0.22, 0.02], { emite: 1 }); }
      if (n > 1 && p.rama === 'PEGA') for (let i = 0; i < 6; i++) { const q = en((i - 2.5) * 0.42, 0.03, 0.75 + (i % 3) * 0.28), d = 0.55 + 0.12 * Math.sin(t * 2 + i); vivas.pon(ESFERA, q, [d, 0.10, d], [0.35, 0.95, 0.10], { brillo: 0.9, emite: 0.25 }); }
      for (const lado of [-1, 1]) { const h = (0.70 + 0.13 * n) * k, q = en(lado * 1.46, h / 2, 0); vivas.pon(CILINDRO, q, [0.40, h, 0.40], COLOR.piedra); vivas.pon(CONO, [q[0], h + 0.14, q[2]], [0.50, 0.32, 0.50], remate, { brillo: 0.3, emite: luz }); }
    } else if (p.estado === DE_PAD.ROTO) for (let i = 0; i < 9; i++) { const a = i * 2.4 + p.id, r = 0.35 + (i % 4) * 0.27; vivas.pon(CUBO, [x + Math.sin(a) * r, 0.07 + (i % 3) * 0.05, z + Math.cos(a) * r], [0.36, 0.13, 0.2], i % 3 ? [0.30, 0.12, 0.05] : [0.12, 0.12, 0.16], { giro: a * 2, inclina: 0.3 * (i % 2) }); }
    if (EDIFICIOS[p.tipo].da) for (let i = 0; i < p.pila; i++) { const c = i % 2, f = i >> 1, px = x - 0.62 + c * 0.42, pz = z + 1.02 + c * 0.1; if (p.tipo === TIPO.MINA) vivas.pon(CILINDRO, [px, 0.09 + f * 0.155, pz], [0.38, 0.14, 0.38], COLOR.oro, { brillo: 0.6, emite: 0.03, giro: i }); else fruta(vivas, px, 0.16 + f * 0.24, pz, 0.30); }
  }
  /** La torreta que planta Chispa con la Q: pequeña, y parpadea cuando le queda poco. */
  const torreta = (q, t) => copia('tb' + q.nace.toFixed(0) + q.x.toFixed(1), 'torreta_casco', colocar(q.x, 0.42, q.z, q.giro, Math.max(0.01, 0.55 * rebote(q.nace) * (q.t < 0.4 ? q.t / 0.4 : 1))), { color: pintar({ tor_g: [0.10, 0.55, 0.75], tor_v: [1.0, 0.72, 0.15] }, { flash: q.t < 3 && Math.sin(t * 14) > 0 ? 0.4 : 0 }) });
  /** El círculo del suelo: cuentas del color de lo que se construye. En blanco, la espera antes de cobrar; en dorado, lo pagado. */
  function pad(p, pide, vivas, t, alcanza, espera = PAGO.espera) {
    if (!pide || (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && !p.pagando && !p[JUNTO])) return;
    const paga = p.pagado > 0, hecho = paga ? p.pagado / pide.costo : Math.max(0, Math.min(1, p.encima / espera)), N = 22, late = alcanza ? 0.5 + 0.5 * Math.sin(t * 4 + p.id) : 0, suyo = DE_TIPO[p.tipo], base = alcanza ? suyo : suyo.map((q) => q * 0.35 + 0.05);
    vivas.pon(CILINDRO, [p.x, 0.012, p.z], [1.72, 0.035, 1.72], COLOR.disco, { brillo: 0.25 }); if (p.rica > 1 && !p.nivel) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, h = 0.5 + (i % 3) * 0.24; vivas.pon(CONO, [p.ex + Math.sin(a) * 0.5, h / 2, p.ez + Math.cos(a) * 0.4], [0.32, h, 0.32], COLOR.oro, { brillo: 0.7, emite: 0.18 }); }
    for (let i = 0; i < N; i++) { const a = Math.PI - (i / N) * TAU, on = i / N < hecho, r = 0.95 + (on && p.pagando ? 0.03 * Math.sin(t * 20 + i) : 0); vivas.pon(CUBO, [p.x + Math.sin(a) * r, on ? 0.09 : 0.045, p.z + Math.cos(a) * r], [0.20, on ? 0.15 : 0.07, 0.12], !on ? base : paga ? COLOR.hecho : [0.85, 0.92, 1.0], { giro: a, emite: on ? 0.85 : 0.12 + 0.40 * late }); }
  }
  /** Lo que ayuda un rato: un rayo, una flecha doble o una cruz, girando. */
  function poder(c, t, vivas) {
    const e = Math.min(1, c.t * 3), y = 0.62 + Math.sin(t * 2.6 + c.id) * 0.10, g = t * 1.8, col = DE_PODER[c.cual], pon = (malla, u, v, tam, mas = {}) => vivas.pon(malla, [c.x + Math.cos(g) * u * e, y + v * e, c.z - Math.sin(g) * u * e], tam.map((q) => q * e), col, { giro: g, emite: 0.75, ...mas });
    if (c.cual === 'CURA') { pon(CUBO, 0, 0, [0.22, 0.66, 0.20]); pon(CUBO, 0, 0, [0.66, 0.22, 0.20]); } else if (c.cual === 'RAYO') { pon(CONO, 0.10, 0.24, [0.30, 0.56, 0.22]); pon(CONO, -0.10, -0.20, [0.30, 0.56, 0.22], { inclina: Math.PI }); } else for (const v of [-0.20, 0.18]) pon(CONO, 0, v, [0.56, 0.36, 0.30]);
  }
  function castillo(c, t, copias) {
    const s = 1 + Math.sin(c.sacude * 9) * 0.02 * c.sacude, flash = c.sacude * 0.35; copias.push(copia('cast', 'cupula', estirar(colocar(c.x, 0, c.z, 0.0, 0.64), s, 2 - s, s), flash > 0.02 ? { color: pintar(null, { flash }) } : {}));
    if (c.nivel > 0) for (const l of [-1, 1]) copias.push(copia('pil' + l, 'pilon', colocar(c.x + l * 2.0, 0.12, c.z - 1.35, 0, 0.66))); if (c.nivel > 1) copias.push(copia('ant', 'antena', colocar(c.x, 0.1, c.z - 2.3, Math.sin(t * 0.4) * 0.8, 0.85))); if (c.nivel > 2) for (const l of [-1, 1]) copias.push(copia('silc' + l, 'silo', colocar(c.x + l * 2.35, 0.1, c.z + 0.1, 0, 0.8))); if (c.nivel > 3) for (const l of [-1, 1]) copias.push(copia('torc' + l, 'torreta_casco', colocar(c.x + l * 1.5, 1.9, c.z + 0.9, l * 0.4, 0.5), { color: pintar({ tor_g: [0.36, 0.10, 0.80], tor_v: [1.0, 0.74, 0.20] }) }));
  }
  return { deBando: (b) => { bando = b || null; },
    copia, torreta, trabajador, enemigo, edificio, pad, poder, castillo, fruta,
    /** Lo que no se mueve en todo el nivel se posa una vez. */
    preparar(nivel, mapa) { def = nivel; fijas = decorar(def, mapa).map((d, i) => copia('d' + i, d.modelo, colocar(d.x, (PIE[d.modelo] || 0) * d.escala, d.z, d.rumbo, d.escala), { nivel: 0 })); decorar(def, mapa).forEach((d, i) => { fijas[i].x = d.x; fijas[i].z = d.z; }); return fijas; },
    fijas: () => fijas,
  };
}
