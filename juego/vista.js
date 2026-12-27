// Cómo se ve cada cosa: traduce el estado del núcleo a modelos posados y piezas sencillas. No decide nada del juego.
import { colocar, giroDe, posar } from '../motor/escena/render/glb.js';
import { MALLA } from '../motor/escena/render/piezas.js';
import { TIPO, MONEDA, EDIFICIOS } from './niveles.js';
import { DE_ENEMIGO, DE_PAD, DE_TRABAJADOR } from './nucleo.js';
import { decorar } from './mapa.js';

const { CUBO, CILINDRO, ESFERA, CONO } = MALLA, TAU = Math.PI * 2;
export const COLOR = Object.freeze({ oro: [0.86, 0.36, 0.015], comida: [0.88, 0.19, 0.03], hoja: [0.16, 0.55, 0.12], disco: [0.055, 0.065, 0.17], piedra: [0.27, 0.30, 0.38], libre: [0.40, 0.50, 0.74], hecho: [0.88, 0.42, 0.03], mejora: [0.25, 0.85, 0.55] });
/** Aparece con rebote: 0 al nacer, se pasa un poco y se queda en 1. */
export const rebote = (t) => (t >= 1.1 ? 1 : Math.max(0, 1 - Math.exp(-5.5 * t) * Math.cos(13 * t)));
const estirar = (M, x, y, z) => { const m = Array.from(M); for (let i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } return m; };
const mezcla = (a, b, k) => a + (b - a) * k;

// Los enemigos van de rojo; los nuestros, de azul y dorado.
const TINTE = {
  varano: { escama_v: [0.62, 0.035, 0.03], placa_v: [0.16, 0.02, 0.035], panza_v: [0.95, 0.36, 0.16], membrana_v: [0.75, 0.08, 0.05], hueso: [0.95, 0.82, 0.62], veneno: [1.0, 0.45, 0.05, 0.6], ojo_v: [1.0, 0.85, 0.15, 1.0], nucleo_v: [1.0, 0.3, 0.05, 0.8], guante: [0.12, 0.03, 0.04] },
  mastin: { mas_o: [0.66, 0.045, 0.03], mas_h: [0.24, 0.23, 0.28], mas_n: [0.06, 0.05, 0.07], gus_d: [1.0, 0.62, 0.12], mas_l: [1.0, 0.75, 0.15, 1.0] },
  devorador: { corteza: [0.46, 0.045, 0.05], membrana: [0.9, 0.12, 0.08], filo: [0.98, 0.86, 0.62], quitina: [0.85, 0.42, 0.10], gema_mineral: [1.0, 0.55, 0.1, 0.8], nucleo_e: [1.0, 0.3, 0.05, 1.0] },
  obrero: { franja: [0.08, 0.32, 0.95], traje: [0.86, 0.90, 0.98] },
};
const DE_BARRERA = [null, null, { hierro_p: [0.16, 0.30, 0.62], oxido_p: [0.55, 0.62, 0.74], aviso_p: [0.65, 0.85, 1.0] }, { hierro_p: [0.20, 0.10, 0.42], oxido_p: [0.98, 0.62, 0.14], aviso_p: [1.0, 0.62, 0.12] }, { hierro_p: [0.05, 0.36, 0.40], oxido_p: [0.80, 0.90, 1.0], aviso_p: [0.4, 1.0, 0.9] }, { hierro_p: [0.62, 0.36, 0.05], oxido_p: [1.0, 0.86, 0.50], aviso_p: [1.0, 0.95, 0.7] }];
const pintar = (tinte, { flash = 0, frio = 0 } = {}) => (m) => { const c = tinte?.[m.nombre], q = c ? [c[0], c[1], c[2], c[3] ?? m.emite ?? 0] : [m.color[0], m.color[1], m.color[2], m.emite ?? 0]; if (frio) { q[0] = mezcla(q[0], 0.35, 0.6 * frio); q[1] = mezcla(q[1], 0.75, 0.6 * frio); q[2] = mezcla(q[2], 1.0, 0.7 * frio); } if (flash) { for (let i = 0; i < 3; i++) q[i] = mezcla(q[i], 1, flash); q[3] = Math.max(q[3], flash * 0.9); } return q; };

export function crearVista(modelos) {
  const M = (n) => modelos.dame(n); let fijas = [];
  const copia = (id, nombre, mundo, { retoque = null, color = null, nivel = 0, roto = null } = {}) => { const modelo = M(nombre), c = { id, modelo, nivel, color: color || pintar(TINTE[nombre]), ...posar(modelo, [], mundo, retoque) }; if (roto) c.roto = roto; return c; };
  const PIE = { roca: 0.45, arbol: 0.1, palma: 0.1, mata: 0, brote: 0, cuarzo: 0.05, arbol_cristal: 0.9, aguja_hielo: 0.72, farola: 0, cajas: 0, bidones: 0 };

  // ---------------------------------------------------------------- personajes
  function trabajador(w, t, vivas) {
    const e = 1.22 * rebote(w.nace), bote = Math.abs(Math.sin(w.paso)) * 0.07 * w.anda, lleva = w.carga > 0, pega = w.estado === DE_TRABAJADOR.REPARA && w.anda < 0.3, sw = Math.sin(w.paso) * 0.85 * w.anda;
    const retoque = (n, l) => {
      if (n.startsWith('pierna_d')) l.r = giroDe([1, 0, 0], sw); else if (n.startsWith('pierna_i')) l.r = giroDe([1, 0, 0], -sw);
      else if (n.startsWith('brazo_d')) l.r = giroDe([1, 0, 0], pega ? -1.5 + Math.sin(t * 11) * 0.7 : lleva ? 0.7 : -sw * 0.9); else if (n.startsWith('brazo_i')) l.r = giroDe([1, 0, 0], lleva ? 0.7 : sw * 0.9);
      else if (n.startsWith('soplete') && !pega) l.s = [0.001, 0.001, 0.001]; else if (n.startsWith('cabeza')) l.r = giroDe([0, 0, 1], Math.sin(w.paso) * 0.07 * w.anda);
    };
    for (let i = 0; i < w.carga; i++) { const b = -0.36, x = w.x + Math.sin(w.rumbo) * b, z = w.z + Math.cos(w.rumbo) * b, y = 0.62 + i * 0.2 + bote; if (w.que === MONEDA.ORO) vivas.pon(CILINDRO, [x, y, z], [0.40, 0.15, 0.40], COLOR.oro, { brillo: 0.6, emite: 0.03 }); else fruta(vivas, x, y, z, 0.30); }
    return copia('w' + w.id, 'obrero', colocar(w.x, 0.46 * e + bote, w.z, w.rumbo, e), { retoque, nivel: 1 });
  }
  const fruta = (L, x, y, z, d) => { L.pon(ESFERA, [x, y, z], [d, d * 0.92, d], COLOR.comida, { brillo: 0.35, emite: 0.06 }); L.pon(CONO, [x, y + d * 0.55, z], [d * 0.34, d * 0.34, d * 0.34], COLOR.hoja); };
  function enemigo(m, t) {
    const muere = m.estado === DE_ENEMIGO.MUERE, k = muere ? m.muerto / 0.55 : 0, encoge = muere ? Math.max(0.01, 1 - k * k) : 1, golpe = m.embiste > 0 ? Math.sin(m.embiste * Math.PI) : 0, sw = Math.sin(m.paso), nivel = m.tipo === 'SOLDADO' ? 1 : 0;
    const avance = golpe * 0.30 * m.tam, x = m.x + Math.sin(m.rumbo) * avance, z = m.z + Math.cos(m.rumbo) * avance, sube = muere ? Math.sin(k * Math.PI) * 0.7 : 0, giro = m.rumbo + (muere ? k * 5 : 0), color = (n) => pintar(TINTE[n], { flash: muere ? 0.75 * (1 - k) : Math.min(1, m.destello * 1.2) * 0.85, frio: m.frio > 0 ? 1 : 0 });
    if (m.tipo === 'SOLDADO') {
      const e = 0.98 * m.tam * encoge, retoque = (n, l) => {
        if (n.startsWith('pierna_d')) l.r = giroDe([1, 0, 0], sw * 0.8 * m.anda); else if (n.startsWith('pierna_i')) l.r = giroDe([1, 0, 0], -sw * 0.8 * m.anda);
        else if (n.startsWith('brazo')) l.r = giroDe([1, 0, 0], -0.5 + (n[6] === 'd' ? -sw : sw) * 0.5 * m.anda - golpe * 1.5); else if (n.startsWith('mandibula')) l.r = giroDe([1, 0, 0], 0.12 + golpe * 0.5);
        else if (n.startsWith('cola')) l.r = giroDe([0, 1, 0], Math.sin(m.paso - Number(n[5]) * 0.7) * 0.22); else if (n.startsWith('lanzador')) l.s = [0.001, 0.001, 0.001];
      };
      return copia('e' + m.id, 'varano', colocar(x, 0.56 * e + sube + Math.abs(sw) * 0.07 * m.anda, z, giro, e), { retoque, color: color('varano'), nivel });
    }
    if (m.tipo === 'BRUTO') { const e = 0.86 * m.tam * encoge, bote = Math.abs(sw) * 0.16 * m.anda; return copia('e' + m.id, 'mastin', estirar(colocar(x, 0.46 * e + sube + bote, z, giro, e), 1.12 + (0.16 - bote) * 0.3, 1 - (0.16 - bote) * 0.35, 1), { retoque: (n, l) => { if (n.startsWith('mandibula')) l.r = giroDe([1, 0, 0], 0.1 + golpe * 0.6 + Math.abs(sw) * 0.12); }, color: color('mastin') }); }
    const e = 0.50 * m.tam * encoge, bote = Math.abs(sw) * 0.18 * m.anda, abre = 0.25 + Math.sin(t * 2.2) * 0.12 + golpe * 0.6;
    return copia('e' + m.id, 'devorador', estirar(colocar(x, 0.95 * e + sube + bote + golpe * 0.5, z, giro + sw * 0.06, e), 1 + golpe * 0.06, 1 - golpe * 0.08, 1), { retoque: (n, l) => { if (n.startsWith('mandibula_i')) l.r = giroDe([0, 1, 0], -abre); else if (n.startsWith('mandibula_d')) l.r = giroDe([0, 1, 0], abre); }, color: color('devorador') });
  }

  // ---------------------------------------------------------------- edificios
  function edificio(p, t, copias, vivas) {
    const n = p.nivel, k = rebote(p.nace), { ex: x, ez: z } = p, pon = (nombre, dx, y, dz, rumbo, e, mas) => copias.push(copia(`p${p.id}${nombre}${dx}`, nombre, colocar(x + dx * k, y * k, z + dz * k, rumbo, Math.max(0.01, e * k)), mas));
    if (p.tipo === TIPO.GRANJA) {
      if (n === 1) pon('huerto', 0, 0, 0, 0.05, 0.72); else { const e = n === 2 ? 1.6 : 1.85; pon('invernadero', 0, 0.51 * e, 0, 0.3, e); if (n > 2) pon('silo', -1.35, 0.1, -0.7, 0.4, 0.75); if (n > 3) pon('silo', 1.35, 0.1, -0.7, -0.4, 0.75); if (n > 4) pon('huerto', 0, 0, -1.5, 0, 0.62); }
    } else if (p.tipo === TIPO.MINA) {
      const e = [0, 0.50, 0.66, 0.82, 0.92, 1.02][n]; pon('veta_energia', 0, 0.75 * e, -0.35, 0.6 + p.id, e); pon('crisol', n > 1 ? 0.35 : 0.15, 0, 0.35, 0.2, [0, 1.1, 1.3, 1.55, 1.7, 1.85][n]);
    } else if (p.tipo === TIPO.TORRE) {
      const coz = p.sacude * 0.10, alto = [0, 0.55, 1.05, 0.25, 1.45, 0.95][n], r = [0, 1.25, 1.5, 2.1, 1.75, 2.3][n], ax = -Math.sin(p.giro) * coz, az = -Math.cos(p.giro) * coz;
      vivas.pon(CILINDRO, [x, alto * k * 0.5, z], [r * k, alto * k, r * k], COLOR.piedra, { brillo: 0.15 }); vivas.pon(CILINDRO, [x, alto * k, z], [r * 1.1 * k, 0.12 * k, r * 1.1 * k], n > 1 ? COLOR.hecho : [0.16, 0.34, 0.80], { brillo: 0.4 });
      if (n === 1) pon('torre_prueba', ax, alto + 0.9, az, p.giro, 1.0, { color: pintar({ torre_a: [0.10, 0.32, 0.92], raya_a: [1.0, 0.70, 0.15] }) }); else if (n === 2 || n === 4) pon('torreta_casco', ax, alto + (n > 2 ? 0.84 : 0.66), az, p.giro, n > 2 ? 1.08 : 0.84, { color: pintar(n > 2 ? { tor_g: [0.36, 0.10, 0.80], tor_v: [1.0, 0.74, 0.20], tor_l: [0.5, 0.95, 1.0, 1.0] } : { tor_g: [0.10, 0.30, 0.85], tor_v: [1.0, 0.66, 0.12] }) }); else pon('torre_frio', 0, alto, 0, n > 3 ? t * 0.5 : 0, (n > 3 ? 1.12 : 0.95) + p.sacude * 0.04);
      if (n > 4) for (let i = 0; i < 4; i++) { const a = t * 1.6 + i * TAU / 4; vivas.pon(ESFERA, [x + Math.sin(a) * 1.25 * k, 2.2 + Math.sin(t * 3 + i) * 0.2, z + Math.cos(a) * 1.25 * k], [0.24, 0.24, 0.24], [0.35, 0.85, 1.0], { emite: 0.9 }); }
    } else if (p.tipo === TIPO.CHOZA) pon('taller', 0, 0, 0, 0.12, 0.40);
    else if (p.tipo === TIPO.BARRERA && p.estado !== DE_PAD.ROTO) {
      const alto = [0, 0.42, 0.50, 0.58, 0.66, 0.74][n], tiembla = p.sacude * 0.10, falta = 1 - p.hp / p.maxHp, m = estirar(colocar(x - Math.sin(p.giro) * tiembla, 1.47 * alto * k, z - Math.cos(p.giro) * tiembla, p.giro, 1), 0.92 * k, Math.max(0.01, alto * k), 0.95 * k);
      copias.push(copia('p' + p.id, 'compuerta', m, { color: pintar(DE_BARRERA[n], { flash: Math.max(0, p.sacude - 0.5) * 0.5 }), roto: () => falta * 0.75 }));
      for (const lado of [-1, 1]) { const px = x + Math.cos(p.giro) * lado * 1.42, pz = z - Math.sin(p.giro) * lado * 1.42, h = (0.95 + 0.25 * n) * k; vivas.pon(CILINDRO, [px, h / 2, pz], [0.42, h, 0.42], COLOR.piedra); vivas.pon(CONO, [px, h + 0.16, pz], [0.52, 0.34, 0.52], n > 2 ? COLOR.hecho : [0.10, 0.32, 0.90], { brillo: 0.3 }); }
    } else if (p.estado === DE_PAD.ROTO) for (let i = 0; i < 9; i++) { const a = i * 2.4 + p.id, r = 0.35 + (i % 4) * 0.27; vivas.pon(CUBO, [x + Math.sin(a) * r, 0.07 + (i % 3) * 0.05, z + Math.cos(a) * r], [0.36, 0.13, 0.2], i % 3 ? [0.30, 0.12, 0.05] : [0.12, 0.12, 0.16], { giro: a * 2, inclina: 0.3 * (i % 2) }); }
    if (EDIFICIOS[p.tipo].da) for (let i = 0; i < p.pila; i++) { const c = i % 2, f = i >> 1, px = x - 0.62 + c * 0.42, pz = z + 1.02 + c * 0.1; if (p.tipo === TIPO.MINA) vivas.pon(CILINDRO, [px, 0.09 + f * 0.155, pz], [0.38, 0.14, 0.38], COLOR.oro, { brillo: 0.6, emite: 0.03, giro: i }); else fruta(vivas, px, 0.16 + f * 0.24, pz, 0.30); }
  }
  /** El círculo del suelo: un disco oscuro con cuentas alrededor que se encienden según se paga. */
  function pad(p, pide, vivas, t, alcanza) {
    if (!pide || (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && !p.pagando && !p.cerca)) return;
    const hecho = p.pagado / pide.costo, N = 22, late = alcanza ? 0.5 + 0.5 * Math.sin(t * 4 + p.id) : 0, base = alcanza ? (p.nivel ? COLOR.mejora : [0.55, 0.80, 1.0]) : COLOR.libre;
    vivas.pon(CILINDRO, [p.x, 0.012, p.z], [1.72, 0.035, 1.72], COLOR.disco, { brillo: 0.25 });
    for (let i = 0; i < N; i++) { const a = Math.PI - (i / N) * TAU, on = i / N < hecho, r = 0.95 + (on && p.pagando ? 0.03 * Math.sin(t * 20 + i) : 0); vivas.pon(CUBO, [p.x + Math.sin(a) * r, on ? 0.09 : 0.045, p.z + Math.cos(a) * r], [0.20, on ? 0.15 : 0.07, 0.12], on ? COLOR.hecho : base, { giro: a, emite: on ? 0.85 : 0.12 + 0.35 * late }); }
  }
  function castillo(c, t, copias) {
    const s = 1 + Math.sin(c.sacude * 9) * 0.02 * c.sacude, flash = c.sacude * 0.35; copias.push(copia('cast', 'cupula', estirar(colocar(c.x, 0, c.z, 0.0, 0.64), s, 2 - s, s), flash > 0.02 ? { color: pintar(null, { flash }) } : {}));
    if (c.nivel > 0) for (const l of [-1, 1]) copias.push(copia('pil' + l, 'pilon', colocar(c.x + l * 2.0, 0.12, c.z - 1.35, 0, 0.66))); if (c.nivel > 1) copias.push(copia('ant', 'antena', colocar(c.x, 0.1, c.z - 2.3, Math.sin(t * 0.4) * 0.8, 0.85))); if (c.nivel > 2) for (const l of [-1, 1]) copias.push(copia('silc' + l, 'silo', colocar(c.x + l * 2.35, 0.1, c.z + 0.1, 0, 0.8))); if (c.nivel > 3) for (const l of [-1, 1]) copias.push(copia('torc' + l, 'torreta_casco', colocar(c.x + l * 1.5, 1.9, c.z + 0.9, l * 0.4, 0.5), { color: pintar({ tor_g: [0.36, 0.10, 0.80], tor_v: [1.0, 0.74, 0.20] }) }));
  }
  return {
    copia, trabajador, enemigo, edificio, pad, castillo, fruta,
    /** Lo que no se mueve en todo el nivel se posa una vez. */
    preparar(def, mapa) { fijas = decorar(def, mapa).map((d, i) => copia('d' + i, d.modelo, colocar(d.x, (PIE[d.modelo] || 0) * d.escala, d.z, d.rumbo, d.escala), { nivel: 0 })); decorar(def, mapa).forEach((d, i) => { fijas[i].x = d.x; fijas[i].z = d.z; }); return fijas; },
    fijas: () => fijas,
  };
}
