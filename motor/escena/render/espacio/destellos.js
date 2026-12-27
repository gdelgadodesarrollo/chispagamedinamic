// Qué brilla en cada cuadro de la órbita: disparos, estallidos, el pulso de la nave, escudos, estelas, la señal de María y los aros que
// marcan por dónde ir, los cañones de la nodriza y los cristales. Sin WebGL: va llenando un pincel (fuegos.js). Con `quieto` no hay destellos ni ondas: queda lo que informa.
import { BALIZA, MUELLE_AURORA, PUERTO } from '../../sector.js';
import { faseDe } from './botin.js';

// Colores en luz: lo que pasa de 1 deslumbra y deja halo.
export const TINTE = Object.freeze({
  propio: [0.35, 2.4, 3.4], veneno: [0.75, 3.2, 0.28], espora: [3.2, 1.5, 0.30], plasma: [1.1, 3.6, 0.7], riel: [1.5, 2.1, 4.6], hostil: [4.2, 0.85, 0.16], escudo: [0.45, 2.6, 2.3], impacto: [3.4, 1.35, 0.35], ruptura: [3.6, 0.95, 0.20], critico: [3.4, 2.4, 0.8], motor: [3.0, 1.2, 0.3], resto: [0.10, 0.06, 0.12],
  tropa: [0.45, 2.5, 2.6], pulso: [4.6, 0.90, 0.14], estela: [0.22, 0.95, 1.7], estelaHostil: [2.0, 0.42, 0.08], senal: [0.35, 2.0, 1.9], calida: [2.6, 1.5, 0.55], meta: [0.35, 1.9, 2.0], aviso: [2.8, 1.35, 0.25], puerto: [0.24, 0.95, 1.05], herido: [2.0, 0.55, 0.12],
});
const VIDA_IMPACTO = 0.72, PASO_ESTELA = 0.035, LARGO_ESTELA = 16, SALTO = 2.5, ANGULO = 2.399963229728653;
const RADIO = Object.freeze({ puerto: 1.03, escudo: 0.60, bola: 0.30, boca: 0.62 });
const ESTALLIDO = Object.freeze({ dura: 1.5, radio: 1.05, trozos: 18, alcance: 2.4 }), TOCADO = 0.4; // lo que se ve reventar un cañón, y con cuánta vida empieza a echar humo
const LUZ_CRISTAL = 2.2, CHISPAS_VETA = 9, GUINO = 26;
const mezcla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], suma = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const largo = (v) => Math.hypot(v[0], v[1], v[2]), unidad = (v) => { const l = largo(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cada = (r, f) => { for (let i = 0; i < r.slots.length; i++) if (r.ocupados[i]) f(r.slots[i], i); };

/** Una dirección cualquiera, siempre la misma para el mismo número. */
const haciaDonde = (n) => { const z = 1 - 2 * ((n * 0.61803) % 1), a = n * ANGULO, r = Math.sqrt(1 - z * z); return [Math.cos(a) * r, z, Math.sin(a) * r]; };
/** Llamas pequeñas y humo que suben de algo roto. */
function arder(pincel, pos, t, semilla, fuerza, quieto) {
  pincel.halo(pos, TINTE.impacto, 0.20 * fuerza * (quieto ? 1 : 0.8 + 0.2 * Math.sin(t * 13 + semilla)), 0.42); if (quieto) return;
  for (let i = 0; i < 3; i++) { const k = (t * 0.75 + i / 3 + semilla) % 1, a = semilla * 9 + i * 2.1; pincel.fuego(suma(pos, [Math.cos(a) * 0.05, 0.02 + k * 0.42, Math.sin(a) * 0.05]), TINTE.impacto, 0.85 * fuerza * Math.sin(Math.PI * Math.min(1, k * 1.6)), 0.12 + 0.17 * k, 0.12 + 0.75 * k); }
}
/** Un cañón de la nodriza (nave-enemiga.js): se le ve cargar, acusa los golpes, revienta y se queda ardiendo. */
function pintarCanon(pincel, c, t, quieto) {
  const T = TINTE, semilla = LADO_AZAR[c.lado];
  if (c.cayo === null) {
    if (c.golpe > 0.02) pincel.halo(c.pos, T.critico, 0.65 * c.golpe, 0.60);
    if (c.carga > 0.02) { pincel.bola(c.punta, T.aviso, 0.35 + 0.65 * c.carga, 0.07 + 0.13 * c.carga); pincel.halo(c.punta, T.aviso, 0.28 * c.carga, 0.50); if (c.blanco) pincel.trazo(c.punta, c.blanco, T.hostil, 0.05 + 0.16 * c.carga, 0.012); }
    if (c.vida < TOCADO) arder(pincel, c.pos, t, semilla, 0.7 * (1 - c.vida / TOCADO), quieto); return;
  }
  const edad = t - c.cayo, k = edad / ESTALLIDO.dura; arder(pincel, c.pos, t, semilla, Math.min(1, Math.max(0, edad)), quieto); if (k < 0 || k >= 1) return;
  pincel.fuego(c.pos, T.ruptura, quieto ? 0.4 : 0.9, ESTALLIDO.radio, k); if (quieto) return;
  const luego = (edad - 0.16) / (ESTALLIDO.dura * 0.75); if (luego > 0 && luego < 1) pincel.fuego(suma(c.pos, haciaDonde(semilla * 10), 0.26), T.impacto, 0.8, ESTALLIDO.radio * 0.62, luego);
  pincel.halo(c.pos, T.critico, 0.65 * (1 - k) ** 9, 1.5); pincel.anillo(c.pos, T.ruptura, 0.20 * (1 - k) ** 2, 0.2 + 1.7 * Math.sqrt(k)); pincel.onda(c.pos, [0, 1, 0], T.impacto, 0.30 * (1 - k) ** 2, 0.2 + 1.9 * Math.sqrt(k));
  for (let i = 0; i < ESTALLIDO.trozos; i++) { const d = haciaDonde(i + semilla * 20), l = ESTALLIDO.alcance * (1 - Math.exp(-2.4 * edad)) * (0.4 + 0.6 * ((i * 0.37) % 1)); pincel.trazo(suma(c.pos, d, l), suma(c.pos, d, l * 0.84), i % 3 ? T.critico : T.ruptura, (1 - k) ** 1.4, 0.030, 0.9); }
}
const LADO_AZAR = Object.freeze({ i: 0.13, d: 0.47, l: 0.81 });
/** El brillo de los cristales (botin.js): el resplandor de las vetas y de los sueltos, un guiño de vez en cuando y las chispas al golpear. */
function pintarCristales(pincel, { vetas, sueltos }, t, camara, quieto) {
  const v = camara.vista, der = v ? [v[0], v[4], v[8]] : [1, 0, 0], arr = v ? [v[1], v[5], v[9]] : [0, 1, 0], tinta = (a) => a.luz.map((x) => x * LUZ_CRISTAL);
  for (const { id, roca, queda, golpe, late, aspecto } of vetas.values()) {
    const c = tinta(aspecto); pincel.halo(roca.pos, c, (0.13 + 0.10 * late) * (0.3 + 0.7 * queda) + 0.16 * golpe, roca.radio * 2.4);
    if (golpe < 0.03 || quieto) continue;
    const mira = unidad(resta(camara.ojo, roca.pos)), k = 1 - golpe;
    for (let i = 0; i < CHISPAS_VETA; i++) { const d = unidad(suma(haciaDonde(i + faseDe(id) * 40), mira, 0.9)), p = suma(roca.pos, d, roca.radio + 0.75 * k * (0.5 + (i * 0.37) % 1)); pincel.trazo(p, suma(p, d, -0.09), c, golpe, 0.020, 0.8); }
  }
  for (const { id, pos, sube, brillo, late, aspecto } of sueltos) {
    const c = tinta(aspecto), p = [pos[0], pos[1] + sube, pos[2]]; pincel.halo(p, c, brillo * (0.22 + 0.12 * late), 0.46);
    const g = quieto ? 0 : Math.max(0, Math.sin(t * 1.15 + faseDe(id) * 6.28)) ** GUINO * brillo; if (g < 0.05) continue;
    const q = suma(suma(p, arr, 0.075), der, -0.045); for (const [e, l] of [[der, 0.075], [arr, 0.11]]) pincel.trazo(suma(q, e, l * g), suma(q, e, -l * g), [2, 2, 2], 0.8 * g, 0.007);
  }
}

// Cada arma se reconoce por su disparo: la cola que deja, lo gruesa que es y si lleva una bola delante. `cola`: cuánto mide.
const DISPARO = Object.freeze({
  CHISPA: { color: 'propio', cola: 0.62, tam: 0.052, bola: 0.050 }, HOSTIL: { color: 'hostil', cola: 0.34, tam: 0.080 }, CARGADO: { color: 'propio', cola: 1.05, tam: 0.085, bola: 0.095 },
  ARMA_PULSOS: { color: 'propio', cola: 0.75, tam: 0.055 }, ARMA_PLASMA: { color: 'plasma', cola: 0.50, tam: 0.095, bola: 0.17 },
  ARMA_RIEL: { color: 'riel', cola: 5.2, tam: 0.050, anillos: 5 }, ARMA_MISILES: { color: 'propio', cola: 0.30, tam: 0.050, humo: 1.5 }, VENENO: { color: 'veneno', cola: 0.30, tam: 0.075, bola: 0.085 }, ESPORA: { color: 'espora', cola: 0.12, tam: 0.05, bola: 0.095 }, MISIL: { color: 'hostil', cola: 0.30, tam: 0.060, humo: 1.7 },
});
/** Un disparo en vuelo. La cola nunca pasa de donde salió: se ve nacer en la boca del arma. */
function pintarDisparo(pincel, p, pos, t, quieto) {
  const T = TINTE, d = DISPARO[p.clase] || (p.bando === 1 ? DISPARO.CHISPA : DISPARO.HOSTIL), l = largo(p.v) || 1, v = [p.v[0] / l, p.v[1] / l, p.v[2] / l], c = T[d.color], hecho = p.nace ? largo(resta(pos, p.nace)) : Infinity, atras = (m) => suma(pos, v, -Math.min(m, hecho));
  pincel.trazo(pos, atras(d.cola), c, 1, d.tam, 0.85);
  if (d.bola) { pincel.bola(pos, c, d.bola > 0.1 ? 0.9 : 0.5, d.bola); pincel.halo(pos, c, 0.22, d.bola * 3); }
  if (d.anillos && !quieto) for (let i = 1; i <= d.anillos; i++) if (hecho > i * 0.8) pincel.onda(atras(i * 0.8), v, c, 0.30 * (1 - i / (d.anillos + 1)), 0.05 + i * 0.045);
  if (d.humo) { pincel.halo(pos, T.impacto, 0.5, 0.22); pincel.chorro?.(atras(0.1), atras(0.55), T.impacto, 0.9, 0.075); if (!quieto) for (let i = 1; i < 6; i++) { const k = i / 6; if (hecho > d.humo * k) pincel.fuego(atras(0.2 + d.humo * k), T.impacto, 0.30 * (1 - k), 0.06 + 0.13 * k, 0.45 + 0.5 * k); } }
}
/** El arma de Chispa al disparar: la llamarada en la boca, las chispas que suelta y el calor que queda. */
function pintarBoca(pincel, pos, arma, t, quieto) {
  const T = TINTE, k = arma.brillo, boca = suma(pos, arma.boca), f = unidad(resta(arma.salida, [0, 0, 0])), hacia = arma.hacia || f;
  if (arma.saca > 0.6) pincel.halo(boca, T.propio, 0.10 + 0.22 * arma.calor, 0.12);
  if (k < 0.04) return;
  pincel.bola(boca, T.propio, 1.1 * k, 0.07 + 0.09 * k); pincel.halo(boca, T.propio, 0.42 * k, quieto ? 0.22 : 0.36); if (quieto) return;
  pincel.trazo(suma(boca, hacia, 0.10 + 0.30 * k), boca, T.propio, k, 0.050 * k + 0.012, 0.6);
  for (let i = 0; i < 5; i++) { const d = unidad(suma(haciaDonde(i + arma.disparos * 5), hacia, 0.8)), l = 0.06 + 0.34 * (1 - k) * (0.5 + (i * 0.37) % 1); pincel.trazo(suma(boca, d, l), suma(boca, d, l * 0.7), i % 2 ? T.critico : T.propio, k, 0.012, 0.8); }
}
/** Por dónde ha pasado cada cosa, para dejarle estela. */
export function crearEstelas() {
  const vidas = new Map();
  return {
    anotar(id, pos, t) {
      let v = vidas.get(id); if (!v) vidas.set(id, v = { puntos: [], t: -1, visto: t }); v.visto = t; const ultimo = v.puntos[0];
      if (ultimo && largo(resta(ultimo, pos)) > SALTO) v.puntos.length = 0; // apareció en otro sitio: no se une con una raya
      if (t - v.t >= PASO_ESTELA || t < v.t) { v.puntos.unshift([pos[0], pos[1], pos[2]]); v.t = t; if (v.puntos.length > LARGO_ESTELA) v.puntos.pop(); }
      return v.puntos;
    },
    /** Olvida lo que ya no está. */
    barrer(t) { for (const [id, v] of vidas) if (t - v.visto > 1 || t < v.visto) vidas.delete(id); },
    olvidar() { vidas.clear(); },
  };
}

export function crearDestellos() {
  const estelas = crearEstelas(); let golpePuerto = 0, golpeEscudo = 0, haciaPuerto = [0, 0, 1], haciaEscudo = [0, 0, 1], eventoVisto = null, abierto = 0, antes = null;
  function dejar(pincel, id, pos, t, color, alfa, tam) {
    const p = estelas.anotar(id, pos, t); let a = pos;
    for (let i = 1; i < p.length; i++) { const k = 1 - i / LARGO_ESTELA, b = p[i]; if (largo(resta(a, b)) > 0.004) pincel.trazo(a, b, color, alfa * k * k, tam * (0.35 + 0.65 * k)); a = b; }
  }
  return {
    /**
     * Llena `pincel` y devuelve las burbujas de energía. `chispa`: { pos, potencia, vel }. `meta`: la de maniobras o instrumentos. `nave`: la nodriza,
     * con `carga`; `naveLista`: si su modelo ya se ve; `enemiga`: cómo van su boca y sus cañones (nave-enemiga.js). `cristales`: los de botin.js. `eco`: { tipo, k } de lo que acaba de pasar, de 0 a 1. `senal`: si la baliza de María espera. `puerto`: 1 entero, 0 sin protección. `peligro`: hay una nave en el sector.
     */
    llenar(pincel, { t, quieto = false, chispa, combate = null, meta = null, nave = null, naveLista = true, enemiga = null, cristales = null, eco = null, carga = 0, senal = false, objetos = [], puerto = 1, peligro = false, casa = true, camara }) {
      const dt = antes === null ? 0 : Math.min(0.1, Math.max(0, t - antes)); antes = t; pincel.limpiar(); const burbujas = [], T = TINTE;
      golpePuerto = Math.max(0, golpePuerto - dt * 1.5); golpeEscudo = Math.max(0, golpeEscudo - dt * 2.2);
      // La estela de Chispa: más larga y encendida cuanto más corre
      if (chispa) {
        const { pos, potencia = 0, vel = [0, 0, 0] } = chispa, pies = suma(pos, [0, -0.24, 0]), v = largo(vel);
        if (potencia > 0.03 && !quieto) dejar(pincel, 'chispa', pies, t, T.estela, 0.16 + 0.34 * potencia, 0.050 + 0.030 * potencia); else estelas.anotar('chispa', pies, t);
        if (v > 0.25) { const atras = suma(pies, vel, -(0.10 + 0.16 * potencia) / v); pincel.trazo(pies, atras, T.propio, 0.30 * potencia, 0.050, 1); pincel.halo(pies, T.estela, 0.22 * potencia, 0.26); }
      }
      if (chispa?.arma) pintarBoca(pincel, chispa.pos, chispa.arma, t, quieto);
      // La señal de María: un haz fino y ondas que se abren
      if (senal) {
        const late = quieto ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); for (let i = 0; i < 7; i++) pincel.trazo(suma(BALIZA, [0, 0.46 + i * 0.34, 0]), suma(BALIZA, [0, 0.46 + i * 0.34 + 0.34, 0]), T.senal, (0.055 + 0.025 * late) * (1 - i / 7) ** 1.6, 0.020 + 0.006 * i); pincel.halo(BALIZA, T.senal, 0.16 + 0.10 * late, 0.50);
        for (let i = 0; i < 3; i++) { const k = quieto ? (i + 1) / 4 : (t * 0.36 + i / 3) % 1; pincel.onda(BALIZA, [0, 1, 0], T.senal, 0.30 * (1 - k) * (1 - k), 0.25 + 1.5 * k); }
      }
      // Lo que acaba de pasar, donde pasó: una onda y, si se devolvió un pulso, el rayo de vuelta a la nave
      if (eco && chispa && !quieto) {
        const { tipo, k } = eco, golpe = tipo === 'golpe', donde = golpe ? MUELLE_AURORA : chispa.pos, c = golpe ? T.impacto : T.meta;
        pincel.onda(donde, [0, 1, 0], c, 0.55 * (1 - k) ** 2, 0.25 + 1.7 * Math.sqrt(k)); pincel.anillo(donde, c, 0.30 * (1 - k) ** 2, 0.20 + 1.1 * Math.sqrt(k));
        if (tipo === 'escudo' && nave) { const p = Math.min(1, k * 3.2), punta = mezcla(chispa.pos, nave.pos, p); if (p < 1) { pincel.trazo(punta, mezcla(chispa.pos, nave.pos, Math.max(0, p - 0.25)), T.escudo, 1, 0.12, 0.9); pincel.bola(punta, T.escudo, 1, 0.16); } else pincel.fuego(nave.pos, T.escudo, 0.8, 0.9, Math.min(1, (k - 0.3125) * 1.6)); }
      }
      const tiro = meta?.tiro || null;
      if (nave && naveLista) {
        const f = unidad(nave.hacia || nave.rumbo || [0, 0, 1]), boca = enemiga ? enemiga.boca.pos : suma(nave.pos, f, RADIO.boca), motor = suma(nave.en || nave.pos, f, -2.95), lado = unidad([f[2], 0, -f[0]]);
        for (const s of [-1, 1]) { const m = suma(motor, lado, s * 0.5); pincel.halo(m, T.estelaHostil, 0.30, 0.42); pincel.trazo(m, suma(m, f, -0.55), T.estelaHostil, 0.22, 0.10, 1); }
        for (const c of enemiga?.canones || []) pintarCanon(pincel, c, t, quieto);
        if (enemiga?.boca.golpe > 0.05) pincel.halo(boca, T.critico, 0.5 * enemiga.boca.golpe, 1.1);
        if (meta?.cargando) { // se ve venir: la boca se enciende y traga chispas, y una línea dice adónde va
          pincel.bola(boca, T.pulso, 0.35 + 0.75 * carga, 0.14 + 0.26 * carga); pincel.halo(boca, T.pulso, 0.35 * carga, 0.9);
          if (!quieto) for (let i = 0; i < 16; i++) { const k = 1 - ((t * 1.15 + i * 0.137) % 1), a = i * ANGULO, alto = Math.sin(i * 1.7), r = [Math.cos(a) * 0.8, alto * 0.6, Math.sin(a) * 0.8], p = suma(boca, r, k * 0.85); pincel.trazo(p, suma(boca, r, k * 0.85 + 0.09), T.pulso, 0.5 * carga * (1 - k), 0.014); }
          for (let i = 0; i < 9; i++) { const k = quieto ? i / 9 : (i / 9 + t * 0.35) % 1; pincel.trazo(mezcla(boca, MUELLE_AURORA, k), mezcla(boca, MUELLE_AURORA, Math.max(0, k - 0.045)), T.hostil, 0.30 * Math.sin(Math.PI * k), 0.018, 1); }
        }
        if (tiro) { if (!quieto) dejar(pincel, 'pulso', tiro.pos, t, T.pulso, 0.5, 0.14); pincel.bola(tiro.pos, T.pulso, 1.15, RADIO.bola); pincel.halo(tiro.pos, T.pulso, 0.42, 1.05); }
      }
      if (combate) {
        cada(combate.proyectiles, (p) => pintarDisparo(pincel, p, combate.entre ? suma(p.pos, p.v, combate.entre) : p.pos, t, quieto));
        if (!quieto) cada(combate.particulas, (p) => pincel.trazo(p.pos, suma(p.pos, p.v, -0.06), T[p.tipo] || T.impacto, Math.min(1, p.vida * 4), 0.022, 0.8));
        cada(combate.impactos, (p) => {
          const k = Math.min(1, Math.max(0, 1 - p.vida / VIDA_IMPACTO)), c = T[p.tipo] || T.impacto, fuerza = quieto ? 0.4 : 1, grande = p.tipo === 'ruptura' || p.tipo === 'critico';
          if (p.tipo === 'fractura') { // un crítico: el casco se raja en estrella y queda al rojo un instante; no es una explosión
            for (let i = 0; i < 7; i++) { const d = haciaDonde(i * 3 + p.id), l = (0.16 + 0.26 * ((i * 0.37) % 1)) * Math.min(1, k * 5); pincel.trazo(suma(p.pos, d, l * 0.15), suma(p.pos, d, l), T.critico, (1 - k) ** 2 * fuerza, 0.020, 0.5); }
            pincel.bola(p.pos, T.critico, (1 - k) ** 3 * fuerza, 0.05); return;
          }
          if (p.tipo !== 'escudo') pincel.fuego(p.pos, c, fuerza, (grande ? 0.62 : 0.30) * (0.6 + 0.6 * p.fuerza), k);
          pincel.anillo(p.pos, c, (1 - k) * (1 - k) * 0.55 * fuerza, 0.10 + p.fuerza * (grande ? 0.95 : 0.50) * Math.sqrt(k)); if (!quieto) pincel.halo(p.pos, c, (1 - k) ** 3 * 0.8, grande ? 1.5 : 0.75);
        });
        cada(combate.fragmentos, (p) => { const a = p.vida * 9 + p.id; pincel.esquirla(p.pos, suma(p.pos, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0]), T.resto, Math.min(1, p.vida * 3), 0.05); if (!quieto) pincel.halo(p.pos, T.impacto, 0.14 * p.vida, 0.12); });
        for (const e of combate.enemigos) {
          if (!e.visible || e.modelo) continue; // los intrusos los pinta vivos.js
          const f = unidad(e.rumbo), cola = suma(e.pos, f, -e.radio * 1.15); if (!quieto) dejar(pincel, e.id, cola, t, T.estelaHostil, 0.26, 0.045); pincel.trazo(cola, suma(cola, f, -0.16), T.hostil, 0.32, 0.055, 1);
          if (e.carga > 0.02 && e.fase === 'Cargar') { const punta = suma(e.pos, f, e.radio * 1.05); pincel.bola(punta, T.aviso, 0.5 * e.carga, 0.05 + 0.12 * e.carga); const b = e.blanco; pincel.trazo(punta, b, T.hostil, 0.05 + 0.16 * e.carga, 0.012); }
        }
        for (const a of combate.aliados || []) { if (!a.visible) continue; if (!quieto) dejar(pincel, a.id, a.pos, t, T.tropa, 0.14, 0.035); if (a.tiro.queda) { pincel.trazo(a.tiro.hasta, a.pos, T.tropa, 0.7, 0.026); pincel.halo(a.tiro.hasta, T.tropa, 0.4, 0.2); } }
        // Golpes recientes: hacia dónde ondula cada escudo
        if (combate.evento !== eventoVisto) {
          eventoVisto = combate.evento; let ultimo = null; cada(combate.impactos, (p) => { if (!ultimo || p.vida > ultimo.vida) ultimo = p; });
          if (ultimo) { if (chispa && largo(resta(ultimo.pos, chispa.pos)) < 1) { golpeEscudo = 1; haciaEscudo = unidad(resta(ultimo.pos, chispa.pos)); } if (largo(resta(ultimo.pos, MUELLE_AURORA)) < 1.4) { golpePuerto = 1; haciaPuerto = unidad(resta(ultimo.pos, PUERTO)); } }
        }
        abierto += ((combate.escudo ? 1 : 0) - abierto) * (1 - Math.exp(-14 * dt));
        if (chispa && (abierto > 0.02 || golpeEscudo > 0)) burbujas.push({ pos: chispa.pos, radio: RADIO.escudo * (0.72 + 0.28 * abierto), color: combate.agotado ? T.herido : T.escudo, fuerza: 0.85 * Math.max(abierto, golpeEscudo * 0.6), golpe: [...haciaEscudo, quieto ? 0 : golpeEscudo] });
      } else { eventoVisto = null; abierto = 0; }
      for (const o of objetos) if (o.clase === 'capsula') { const f = unidad(o.rumbo || [0, 0, 1]), cola = suma(o.pos, f, -0.17); if (!quieto) dejar(pincel, o.id, cola, t, T.estela, 0.22, 0.030); pincel.halo(cola, T.estela, 0.35, 0.13); }
      if (cristales) {
        if (!quieto) for (const s of cristales.sueltos) dejar(pincel, s.id, [s.pos[0], s.pos[1] + s.sube, s.pos[2]], t, s.aspecto.luz.map((x) => x * LUZ_CRISTAL), 0.45 * s.brillo, 0.055); // al volar hacia Chispa dejan rastro
        pintarCristales(pincel, cristales, t, camara, quieto);
      }
      // Adónde ir: un aro en el sitio, de cara a quien vuela. Se llena de color al estar dentro.
      if (meta && !meta.muelle && !meta.intruso && !meta.encargo && meta.pos && !(senal && meta.pos === BALIZA)) {
        const color = meta.dentro ? T.meta : meta.tiro || meta.cargando ? T.aviso : T.calida, lejos = largo(resta(meta.pos, camara.ojo)), hacia = resta(camara.ojo, meta.pos); hacia[1] *= 0.35;
        pincel.aro(meta.pos, hacia, color, 0.55 * Math.min(1, Math.max(0.12, (lejos - 1.2) / 2.4)), meta.radio || 0.60, meta.hecho || 0); pincel.halo(meta.pos, color, meta.dentro ? 0.05 : 0.10, 0.4);
      }
      // El escudo del puerto: casi invisible en paz, encendido con peligro y rojizo cuando le falta protección
      const nervio = peligro ? 0.42 : 0.17; if (casa) burbujas.unshift({ pos: PUERTO, radio: RADIO.puerto, color: mezcla(T.herido, T.puerto, Math.max(0, Math.min(1, puerto))), fuerza: nervio * (0.45 + 0.55 * puerto) + golpePuerto * 0.8, golpe: [...haciaPuerto, quieto ? 0 : golpePuerto] });
      estelas.barrer(t); return burbujas;
    },
    olvidar() { estelas.olvidar(); golpePuerto = golpeEscudo = abierto = 0; eventoVisto = null; antes = null; },
  };
}
