// Cómo se dibuja cada cosa del universo desconocido: su modelo, sus piezas móviles, sus luces y sus motores. Una entrada por modelo y ninguna
// compartida: aquí es donde cada presa, visitante, jefe y paraje se mueve a su manera. Sin WebGL: lo usa salida.js.
import { giroDe, porGiro } from '../glb.js';
import { MODELO } from '../modelos.js';
import { sumar } from '../../solidos.js';
import { QUIEN } from '../../exploracion/quienes.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], NADA = 0.001, TAU = Math.PI * 2;
const gira = (l, eje, a) => { l.r = porGiro(l.r, giroDe(eje, a)); }, crece = (l, k) => { l.s = l.s.map((v) => v * Math.max(NADA, k)); }, esconde = (l) => crece(l, 0);
const cual = (n, prefijo) => (n.startsWith(prefijo) ? Number(n[prefijo.length]) : -1), late = (t, v, f = 0) => Math.sin(t * v + f);
/** Lo que da vueltas a un ritmo que cambia: se acumula, para que no salte al acelerar. */
const vueltas = new Map();
function llevar(id, rapidez, t) { const v = vueltas.get(id) || { a: 0, t }; v.a += rapidez * Math.min(0.1, Math.max(0, t - v.t)); v.t = t; vueltas.set(id, v); if (vueltas.size > 160) vueltas.delete(vueltas.keys().next().value); return v.a; }

/** Las piezas móviles de cada modelo: (nudo, l, cuerpo, t). `t` no corre con la calma puesta. */
const MUEVE = Object.freeze({
  depredador(n, l, c, t) { if (n.startsWith('rejilla')) gira(l, X, -0.5 * (c.brasa || 0) + 0.03 * late(t, 2)); },
  escurridizo(n, l, c, t) { const i = cual(n, 'bobina_'); if (i >= 0) { gira(l, Z, llevar(`${c.id}-${i}`, (c.gira ?? 1) * (i % 2 ? -1 : 1), t)); crece(l, 1 + 0.12 * (c.brasa || 0)); } },
  verdugo(n, l, c) { const k = cual(n, 'petalo_'), abre = c.abre || 0; if (k >= 0) { const a = TAU * (k + 0.5) / 4; l.r = porGiro(giroDe([-Math.cos(a), Math.sin(a), 0], 1.05 * abre), l.r); } else if (n.startsWith('canon')) l.t = sumar(l.t, Z, 0.16 * abre); },
  coleccionista(n, l, c, t) { if (n.startsWith('modulo_')) { const puesto = c.modulos?.some((m) => n.startsWith(m)); if (!puesto) esconde(l); else if (n.startsWith('modulo_propulsores')) gira(l, Z, t * 2.2); } },
  cazarrecompensas(n, l, c, t) { if (n.startsWith('brazo_')) gira(l, Y, (n[6] === 'i' ? -1 : 1) * (0.12 + 0.10 * late(t, 1.7))); },
  boya_puesto(n, l, c, t) { if (n.startsWith('aro_puesto')) gira(l, Z, t * 1.6); },
  ballenata(n, l, c, t) { const v = c.apagada ? 0.5 : 1.5, k = cual(n, 'tramo_'); if (k >= 0) gira(l, X, 0.17 * (1 + k * 0.3) * late(t, v, -0.8 * (k + 1))); else if (n.startsWith('cabeza')) { gira(l, X, 0.07 * late(t, v)); gira(l, Y, 0.08 * late(t, v * 0.43)); } else if (n.startsWith('aleta_')) gira(l, Z, (n[6] === 'i' ? 1 : -1) * 0.36 * late(t, v, 0.6)); },
  visitante_verde(n, l, c, t) { const i = cual(n, 'anillo_'); if (c.soloAnillo) { if (i !== 0) esconde(l); return; } if (i === 0) gira(l, X, t * 0.9); else if (i === 1) gira(l, Z, -t * 1.4); },
  visitante_azul(n, l, c, t) { gira(l, Z, t * 0.8); },
  visitante_dorado(n, l, c, t) { if (n.startsWith('destellos')) gira(l, Y, -t * 1.3); else gira(l, Y, t * 0.25); },
  visitante_rojo(n, l, c, t) { const k = cual(n, 'aleta_'); if (k >= 0) { const a = TAU * k / 6; l.r = porGiro(giroDe([Math.cos(a), -Math.sin(a), 0], 0.10 + 0.20 * late(t, 2.6, k * 0.9)), l.r); } },
  devorador(n, l, c, t) { if (n.startsWith('mandibula_')) gira(l, Y, (l.t[0] < 0 ? -1 : 1) * (0.62 * (c.muerde || 0) - 0.06)); else if (n.startsWith('nucleo')) crece(l, 0.85 + 0.15 * (c.brasa || 0) * (1 + 0.4 * late(t, 9))); },
  cosechadora(n, l, c, t) { const i = cual(n, 'brazo_'); if (i >= 0) { if (c.cortados?.[i]) esconde(l); else { gira(l, Y, 0.20 * late(t, 0.9, i * 1.6)); gira(l, X, 0.16 * late(t, 0.7, i * 2.1)); } } else if (n.startsWith('horno')) l.t = sumar(l.t, Y, -0.22 * (c.brasa || 0)); },
  eclipse(n, l, c, t) { const i = cual(n, 'emisor_'); if (i >= 0) crece(l, c.rotos?.[i] ? 0.8 : 1 + 0.06 * late(t, 3, i)); },
  arquitecto(n, l, c, t) { const i = cual(n, 'marco_'); if (i >= 0) { const a = c.marcos?.[i] ?? t * (0.2 + i * 0.1); gira(l, i === 1 ? X : i === 2 ? Z : Y, a); } else if (n.startsWith('nodo')) crece(l, 0.8 + 0.3 * (c.brasa || 0)); },
  muro_arquitecto(n, l, c) { if (c.alza !== undefined) crece(l, c.alza); },
  // El anillo del modelo está tumbado: de pie, con el eje en la mirada, es lo que barre el sitio. Todo va bajado para que el ojo quede en el centro.
  guardian(n, l, c) { if (n.startsWith('anillo')) { l.t = sumar(l.t, Y, OJO_GUARDIAN); l.r = porGiro(giroDe(Z, -(c.giro || 0)), porGiro(giroDe(X, Math.PI / 2), l.r)); } else if (n.startsWith('ojo')) l.s = [l.s[0], l.s[1] * (0.25 + 0.95 * (c.brasa || 0)), l.s[2]]; },
  estela_signo(n, l, c) { if (n.startsWith('signo_') && !n.startsWith(`signo_${c.signo}`)) esconde(l); },
  reina(n, l, c, t) { if (n.startsWith('velo_')) { const s = n[5] === 'i' ? -1 : 1; gira(l, Z, s * (0.62 * (c.velos || 0) + 0.05 * late(t, 1.4))); gira(l, Y, s * -0.35 * (c.velos || 0)); } },
  destructor(n, l, c, t) { const k = cual(n, 'generador_'); if (k >= 0) { if (c.apagados?.[k]) crece(l, 0.72); else gira(l, Y, t * 1.1); } },
  capullo_estelar(n, l, c, t) { const i = cual(n, 'cascara_'); if (i >= 0) gira(l, i % 2 ? X : Y, t * (0.03 + 0.02 * i) * (i === 1 ? -1 : 1)); else crece(l, 1 + 0.02 * late(t, 1.3)); },
  hangar_movil(n, l, c) { if (n.startsWith('grua')) l.t = sumar(l.t, Z, 0.55 * (c.carro || 0)); },
  soldador(n, l, c, t) { if (n.startsWith('brazo')) gira(l, X, c.suelda ? 0.10 * late(t, 5) : 0.9); },
  arrastrero(n, l, c, t) { if (n.startsWith('red')) { gira(l, X, 0.10 * late(t, 0.9)); l.s = [l.s[0], l.s[1], l.s[2] * (1.35 + 0.12 * late(t, 1.6))]; } },
  monumento_ruta(n, l, c, t) { if (n.startsWith('lampara')) crece(l, 1 + 0.05 * late(t, 2.1)); },
  monumento_frontera(n, l, c, t) { if (n.startsWith('lampara')) l.s = [l.s[0], l.s[1], l.s[2] * (1.4 + 0.5 * late(t, 0.8))]; },
  mineral_polen(n, l, c, t) { if (n.startsWith('esporas')) gira(l, Y, t * 0.5); },
  mineral_hierro(n, l, c, t) { if (n.startsWith('limadura')) crece(l, 1 + 0.10 * late(t, 2.3)); },
  faro_solar(n, l, c, t) { if (n.startsWith('lampara') && c.brasa) crece(l, 1 + 0.05 * late(t, 11)); },
});
const OJO_GUARDIAN = 0.52;
/** Qué pieza se ve quemada, por su nudo. */
const QUEMA = Object.freeze({ eclipse: (c) => (n) => (c.rotos?.[cual(n, 'emisor_')] ? 1 : 0), destructor: (c) => (n) => (c.apagados?.[cual(n, 'generador_')] ? 1 : 0), cosechadora: (c) => (n) => (n.startsWith('brazo_') ? 0 : 0.10 * (c.cortados || []).filter(Boolean).length) });
/** Los motores: derecha, arriba, popa y anchura en las medidas del modelo, y de qué color empujan. Quien no está aquí vuela sin fuego. */
const MOTORES = Object.freeze({
  contrabandista: [[[0.30, -0.12, 0.88, 0.125], [-0.02, -0.10, 0.88, 0.085], [-0.31, -0.10, 0.88, 0.150]], 'calor'], verdugo: [[[-0.115, -0.08, 0.80, 0.08], [0.115, -0.08, 0.80, 0.08]], 'enemigo'], coleccionista: [[[0, 0, 0.66, 0.10]], 'cable'],
  gabarra: [[[-0.17, 0, 1.06, 0.10], [0.17, 0, 1.06, 0.10]], 'carga'], buitre: [[[0, 0.02, 0.64, 0.14]], 'calor'], cazarrecompensas: [[[-0.13, 0.02, 0.80, 0.095], [0.13, 0.02, 0.80, 0.095]], 'enemigo'], velero: [[[0, 0, 0.96, 0.08]], 'motor'],
  yunque: [[[-0.20, -0.02, 0.96, 0.13], [0.20, -0.02, 0.96, 0.13]], 'fuego'], furtivo: [[[0, 0, 0.54, 0.15]], 'calor'], cosechadora: [[[-0.5, 0, 0.44, 0.16], [0.5, 0, 0.44, 0.16]], 'fuego'], gemelo_a: [[[-0.60, 0, 0.82, 0.10], [0.60, 0, 0.82, 0.10]], 'impulso'], gemelo_b: [[[0, 0, 0.50, 0.15]], 'carga'],
  destructor: [[[-0.28, 0, 0.96, 0.08], [-0.10, 0.03, 0.96, 0.08], [0.10, 0.03, 0.96, 0.08], [0.28, 0, 0.96, 0.08], [0, -0.09, 0.96, 0.08]], 'enemigo'], barcaza_vida: [[[-0.18, 0, 0.94, 0.09], [0.18, 0, 0.94, 0.09]], 'carga'], esquife: [[[0, 0, 0.68, 0.11]], 'velo'], boya_puesto: [[[0, 0, 0.52, 0.10]], 'calor'], zangano: [[[0, 0, 0.5, 0.08]], 'velo'],
  tren_carga: [[[-0.30, -0.02, -0.63, 0.075], [0.30, -0.02, -0.63, 0.075]], 'carga'], lanzadera: [[[-0.21, -0.10, 0.99, 0.085], [0.21, -0.10, 0.99, 0.085]], 'motor'], hangar_movil: [[[-0.46, -0.42, 1.27, 0.12], [0.46, -0.42, 1.27, 0.12]], 'motor'], patrullera: [[[-0.17, 0.02, 1.08, 0.085], [0.17, 0.02, 1.08, 0.085]], 'enemigo'],
  caravana: [[[-0.30, -0.08, 0.53, 0.10], [0.32, 0.02, 0.79, 0.08]], 'calor'], correo: [[[0, 0, 0.81, 0.12]], 'impulso'], arrastrero: [[[-0.16, 0, 1.01, 0.08], [0.16, 0, 1.01, 0.08]], 'carga'],
});
const LUCES = /^(luz_|energia_|nucleo_|biolum|brasa|ventanas|sol$|gas|gema_)/;
const escalaDe = (c) => c.escala ?? QUIEN[c.modelo]?.escala ?? c.radio;
/** De qué color y con cuánta luz va cada material: caliente, helado, apagado, un reflejo sin peso o a plena luz. */
export function tinteDe(c) {
  const viva = c.apagada || c.caido ? 0.03 : 1 - 0.85 * (c.frio || 0), calor = c.brasa, tono = c.tono, copia = c.reflejo; if (viva === 1 && calor === undefined && !tono && !copia) return null;
  return (m) => {
    let [r, g, b] = m.color, luz = m.emite * viva; if (tono) { r *= tono[0]; g *= tono[1]; b *= tono[2]; }
    if (calor !== undefined && LUCES.test(m.nombre)) luz *= 0.22 + 1.35 * calor; if (c.frio) { const k = 0.35 * c.frio; r *= 1 - k; g *= 1 - k * 0.8; b *= 1 - k * 0.5; }
    if (copia) { r = r * 0.35 + 0.10; g = g * 0.35 + 0.26; b = b * 0.35 + 0.42; luz = luz * 0.5 + 0.05; } return [r, g, b, luz];
  };
}
const del = (modelo) => ({ modelo, escala: escalaDe, hasta: (c) => escalaDe(c) * (modelo === MODELO.GUARDIAN ? 1.6 : 1.15), altura: modelo === MODELO.GUARDIAN ? OJO_GUARDIAN : 0, retoque: MUEVE[modelo] || null, quema: QUEMA[modelo] || null, tinte: tinteDe, vacio: true, ...(modelo.startsWith('mineral_') ? { cual: 1 } : {}) });
/** La piedra es lo único que se repite entre zonas: cada una le pone su color y su forma. */
const PIEDRA = { modelo: MODELO.ROCA, escala: (c) => c.radio / 1.08, hasta: (c) => c.radio * 1.2, retoque: (n, l, c) => { if (c.estira) l.s = l.s.map((v, i) => v * c.estira[i]); }, tinte: tinteDe, quema: (c) => () => 0.62 * (c.grieta || 0), vacio: true };
export const formasDelVacio = (nombres) => Object.freeze({ ...Object.fromEntries(nombres.map((n) => [n, del(n)])), piedra: PIEDRA });

/** Lo que brilla fuera de los modelos: sus motores. */
export function motoresDelVacio(pincel, c, colores, t, quieto) {
  const m = MOTORES[c.modelo]; if (!m || c.apagada || c.caido || c.oculto === 'FRIO') return; const [bocas, color] = m, e = escalaDe(c), marcha = c.vel ? Math.min(1, Math.hypot(...c.vel) / 5) : 0, k = Math.min(1, c.empuje ?? marcha), { derecha, arriba, frente } = c.ejes;
  for (const [x, y, z, r] of bocas) {
    const p = sumar(sumar(sumar(c.pos, derecha, x * e), arriba, y * e), frente, -z * e); pincel.halo(p, colores[color], 0.22 + 0.4 * k, r * e * 2.4);
    if (!quieto && k > 0.04) pincel.chorro(p, sumar(p, frente, -(0.25 + 1.1 * k) * Math.sqrt(e) * (0.94 + 0.06 * Math.sin(t * 31 + x * 9))), colores[color], 0.30 + 0.6 * k, r * e * 1.5, 0.2);
  }
}
