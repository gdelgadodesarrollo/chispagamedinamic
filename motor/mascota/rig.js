// Rig de Chispa: expresiones, gestos y física secundaria (orejas, cola, estirado).
import { clamp, lerp, suave } from '../comun/mat.js';

// ------------------------------------------------------------------ matrices 3x3 (columnas)
export const m3 = {
  mul(a, b) {
    const o = new Float32Array(9);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    return o;
  },
  x(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, c, s, 0, -s, c]); },
  y(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 1, 0, s, 0, c]); },
  z(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, -s, c, 0, 0, 0, 1]); },
  t(m) { return new Float32Array([m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]); },
  ap(m, v) { return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; },
};

// ------------------------------------------------------------------ paleta emocional (emblema del pecho)
const COL = {
  cian: [0.20, 0.90, 1.0], verde: [0.35, 1.0, 0.65], rojo: [1.0, 0.25, 0.22], ambar: [1.0, 0.70, 0.18],
  azul: [0.35, 0.55, 1.0], rosa: [1.0, 0.45, 0.80], blanco: [0.95, 0.97, 1.0], violeta: [0.62, 0.45, 1.0], gris: [0.55, 0.55, 0.75],
};

// ------------------------------------------------------------------ expresiones
// cejas: [ángulo I, ángulo D, altura I, altura D]   (ángulo > 0 = ceño, < 0 = preocupación)
// ojos: [párpado sup I, D, párpado inf I, D]          boca: [apertura, sonrisa, asimetría, modo]
// orejas: [erguidas(+)/atrás(-), abiertas(+)]          modoOjo: 0 normal, 1 espiral, 2 corazones, 3 estrellas
export const EXPRESIONES = {
  neutral:     { cejas: [0, 0, 0, 0], ojos: [0.08, 0.08, 0, 0], pupila: 1.0, modoOjo: 0, boca: [0, 0.45, 0, 0], orejas: [0.05, 0], rubor: 0.18, pecho: COL.cian, cuerno: 0.35, tono: 0 },
  feliz:       { cejas: [-0.15, -0.15, 0.55, 0.55], ojos: [0, 0, 0.6, 0.6], pupila: 1.1, modoOjo: 0, boca: [0.38, 1, 0, 0], orejas: [0.3, -0.1], rubor: 0.6, pecho: COL.verde, cuerno: 0.6, tono: 0 },
  bravo:       { cejas: [0.62, 0.62, -0.65, -0.65], ojos: [0.36, 0.36, 0.14, 0.14], pupila: 0.72, modoOjo: 0, boca: [0.34, -0.7, 0, 1], orejas: [-0.75, 0.45], rubor: 0.05, pecho: COL.rojo, cuerno: 0.95, tono: 0.0 },
  grunon:      { cejas: [0.32, 0.12, -0.5, -0.15], ojos: [0.52, 0.42, 0.06, 0.06], pupila: 0.95, modoOjo: 0, boca: [0, -0.55, 0.35, 0], orejas: [-0.3, 0.3], rubor: 0, pecho: COL.ambar, cuerno: 0.25, tono: 0.12 },
  triste:      { cejas: [-0.55, -0.55, 0.25, 0.25], ojos: [0.26, 0.26, 0, 0], pupila: 1.32, modoOjo: 0, boca: [0.04, -0.9, 0, 0], orejas: [-0.45, 0.95], rubor: 0.1, pecho: COL.azul, cuerno: 0.15, tono: 0.55 },
  sorpresa:    { cejas: [-0.12, -0.12, 1.0, 1.0], ojos: [0, 0, 0, 0], pupila: 0.58, modoOjo: 0, boca: [0.65, 0, 0, 3], orejas: [0.6, -0.25], rubor: 0.12, pecho: COL.blanco, cuerno: 0.7, tono: 0 },
  amor:        { cejas: [-0.25, -0.25, 0.45, 0.45], ojos: [0.04, 0.04, 0.35, 0.35], pupila: 1.0, modoOjo: 2, boca: [0.15, 0.95, 0, 0], orejas: [0.15, 0.25], rubor: 1.0, pecho: COL.rosa, cuerno: 0.7, tono: 0.85 },
  picaro:      { cejas: [0.35, -0.3, -0.35, 0.75], ojos: [0.48, 0.04, 0.12, 0], pupila: 1.0, modoOjo: 0, boca: [0.06, 0.75, 0.6, 2], orejas: [0.25, 0.05], rubor: 0.4, pecho: COL.rosa, cuerno: 0.55, tono: 0.7 },
  sueno:       { cejas: [-0.1, -0.1, -0.25, -0.25], ojos: [0.72, 0.72, 0, 0], pupila: 1.0, modoOjo: 0, boca: [0.06, 0.2, 0, 0], orejas: [-0.35, 0.65], rubor: 0.22, pecho: COL.violeta, cuerno: 0.15, tono: 0.6 },
  dormido:     { cejas: [-0.05, -0.05, -0.3, -0.3], ojos: [1, 1, 0.1, 0.1], pupila: 1.0, modoOjo: 0, boca: [0.1, 0.3, 0, 0], orejas: [-0.45, 0.85], rubor: 0.3, pecho: COL.violeta, cuerno: 0.08, tono: 0.6 },
  miedo:       { cejas: [-0.5, -0.5, 0.85, 0.85], ojos: [0, 0, 0, 0], pupila: 0.45, modoOjo: 0, boca: [0.28, -0.55, 0, 0], orejas: [-0.85, 0.3], rubor: 0, pecho: COL.blanco, cuerno: 0.5, tono: 0.5 },
  aburrido:    { cejas: [0.12, 0.12, -0.35, -0.35], ojos: [0.56, 0.56, 0, 0], pupila: 1.0, modoOjo: 0, boca: [0, -0.15, 0.25, 0], orejas: [-0.25, 0.55], rubor: 0, pecho: COL.gris, cuerno: 0.15, tono: 0.6 },
  mareado:     { cejas: [-0.3, 0.3, 0.3, -0.2], ojos: [0.1, 0.1, 0, 0], pupila: 1.0, modoOjo: 1, boca: [0.32, 0.15, 0.55, 0], orejas: [-0.35, 0.75], rubor: 0.2, pecho: COL.violeta, cuerno: 0.4, tono: 0.3 },
  concentrado: { cejas: [0.28, 0.28, -0.25, -0.25], ojos: [0.18, 0.18, 0.1, 0.1], pupila: 1.3, modoOjo: 0, boca: [0, 0.1, 0, 0], orejas: [0.75, -0.25], rubor: 0.1, pecho: COL.cian, cuerno: 0.5, tono: 0.5 },
  euforico:    { cejas: [-0.2, -0.2, 0.8, 0.8], ojos: [0, 0, 0.2, 0.2], pupila: 1.0, modoOjo: 3, boca: [0.75, 1, 0, 0], orejas: [0.7, -0.15], rubor: 0.7, pecho: COL.verde, cuerno: 1.0, tono: 0 },
};

// ------------------------------------------------------------------ estado del rig
export function crearRig() {
  return {
    // orientación del cuerpo (con resortes)
    yaw: 0, pitch: 0, roll: 0, vYaw: 0, vPitch: 0, vRoll: 0,
    giroExtra: { yaw: 0, pitch: 0, roll: 0 },                // acrobacias
    cabeza: { yaw: 0, pitch: 0, roll: 0 },
    estira: [1, 1, 1], vEstira: [0, 0, 0],
    orejas: { I: { e: 0, a: 0, ve: 0, va: 0 }, D: { e: 0, a: 0, ve: 0, va: 0 } },
    ojos: [0.08, 0.08, 0, 0], cejas: [0, 0, 0, 0], mirada: [0, 0], pupila: 1, modoOjo: 0,
    boca: [0, 0.45, 0, 0], rubor: 0.2, pecho: COL.cian.slice(), cuerno: [0.35, 0, 0], propulsor: [0.15, 0.15],
    manoI: [-0.36, -0.34, 0.1], manoD: [0.36, -0.34, 0.1], pieI: [-0.15, -0.67, 0.06], pieD: [0.15, -0.67, 0.06],
    cola: COLA_REPOSO.map((p) => p.slice()), vCola: COLA_REPOSO.map(() => [0, 0, 0]),
    expr: 'neutral', exprMezcla: 1,
    // gestos temporales
    parpadeo: 0, proxParpadeo: 2, guino: null, risa: 0, bostezo: 0, lengua: 0, tic: { I: 0, D: 0 },
  };
}

// Cola grande y esponjosa que se curva hacia un lado (se ve de frente)
const COLA_REPOSO = [
  [0.0, -0.52, -0.22, 0.07],
  [0.06, -0.64, -0.38, 0.115],
  [0.20, -0.68, -0.52, 0.16],
  [0.38, -0.60, -0.58, 0.175],
  [0.52, -0.42, -0.52, 0.15],
  [0.58, -0.22, -0.42, 0.095],
];

function resorte(x, v, objetivo, k, amort, dt) {
  const a = (objetivo - x) * k - v * amort;
  v += a * dt;
  x += v * dt;
  return [x, v];
}

// Aplica la expresión objetivo (con mezcla suave) y los gestos activos.
export function animarCara(rig, objetivo, dt, t, extra = {}) {
  const e = typeof objetivo === 'object' && objetivo ? objetivo : EXPRESIONES[objetivo] || EXPRESIONES.neutral;
  const vel = extra.rapido ? 16 : 9;
  for (let i = 0; i < 4; i++) {
    rig.cejas[i] = suave(rig.cejas[i], e.cejas[i], vel, dt);
    rig.ojos[i] = suave(rig.ojos[i], e.ojos[i], vel, dt);
  }
  rig.pupila = suave(rig.pupila, e.pupila, 8, dt);
  rig.modoOjo = e.modoOjo;
  for (let i = 0; i < 3; i++) rig.boca[i] = suave(rig.boca[i], e.boca[i], vel, dt);
  rig.boca[3] = e.boca[3];
  rig.rubor = suave(rig.rubor, e.rubor, 4, dt);
  for (let i = 0; i < 3; i++) rig.pecho[i] = suave(rig.pecho[i], e.pecho[i], 4, dt);
  rig.cuerno[0] = suave(rig.cuerno[0], e.cuerno * (extra.cuernoMult || 1), 5, dt);
  rig.cuerno[1] = suave(rig.cuerno[1], e.tono, 2, dt);
  rig.cuerno[2] = Math.max(0, rig.cuerno[2] - dt * 2.5);

  // parpadeo espontáneo (doble a veces)
  rig.proxParpadeo -= dt;
  if (rig.proxParpadeo <= 0 && objetivo !== 'dormido') {
    rig.parpadeo = 0.13;
    rig.proxParpadeo = Math.random() < 0.2 ? 0.22 : 2.2 + Math.random() * 4;
  }
  if (rig.parpadeo > 0) {
    rig.parpadeo -= dt;
    const k = Math.sin(clamp(1 - rig.parpadeo / 0.13, 0, 1) * Math.PI);
    rig.ojos[0] = Math.max(rig.ojos[0], k); rig.ojos[1] = Math.max(rig.ojos[1], k);
  }
  // guiño: un ojo se cierra, la otra ceja sube, sonrisa ladeada
  if (rig.guino) {
    rig.guino.t -= dt;
    const k = Math.sin(clamp(1 - rig.guino.t / rig.guino.dur, 0, 1) * Math.PI);
    const i = rig.guino.lado === 'I' ? 0 : 1, j = 1 - i;
    rig.ojos[i] = Math.max(rig.ojos[i], k);
    rig.ojos[2 + i] = Math.max(rig.ojos[2 + i], k * 0.5);
    rig.cejas[2 + j] = Math.max(rig.cejas[2 + j], e.cejas[2 + j] + k * 0.6);
    rig.cejas[i] = Math.min(rig.cejas[i], e.cejas[i] - k * 0.2);
    rig.boca[1] = lerp(rig.boca[1], 1, k);
    rig.boca[2] = lerp(rig.boca[2], i === 0 ? -0.6 : 0.6, k);
    rig.rubor = Math.max(rig.rubor, k * 0.6);
    if (rig.guino.t <= 0) rig.guino = null;
  }
  // risa: ojos felices y boca que rebota
  if (rig.risa > 0) {
    rig.risa -= dt;
    rig.ojos[2] = rig.ojos[3] = Math.max(rig.ojos[2], 0.65);
    rig.boca[0] = 0.35 + Math.abs(Math.sin(t * 18)) * 0.35;
    rig.boca[1] = 1;
    rig.boca[3] = 0;
  }
  // bostezo
  if (rig.bostezo > 0) {
    rig.bostezo -= dt;
    const k = Math.sin(clamp(1 - rig.bostezo / 1.8, 0, 1) * Math.PI);
    rig.boca[0] = Math.max(rig.boca[0], k * 0.95); rig.boca[1] = lerp(rig.boca[1], 0, k); rig.boca[3] = k > 0.2 ? 3 : rig.boca[3];
    rig.ojos[0] = rig.ojos[1] = Math.max(rig.ojos[0], k * 0.9);
    rig.cejas[2] = rig.cejas[3] = lerp(rig.cejas[2], 0.5, k);
  }
  if (rig.lengua > 0) { rig.lengua -= dt; rig.boca[3] = 2; rig.boca[1] = Math.max(rig.boca[1], 0.6); }
  // habla: la boca sigue la amplitud de la voz
  if (extra.habla > 0.01) {
    rig.boca[0] = Math.max(rig.boca[0], clamp(extra.habla, 0, 1) * 0.75);
    if (rig.boca[3] === 3 || rig.boca[3] === 2) rig.boca[3] = 0;
  }
}

// Orejas: resortes con inercia (se quedan atrás al acelerar) y tics espontáneos
export function animarOrejas(rig, objetivo, dt, acel, extra = {}) {
  const e = typeof objetivo === 'object' && objetivo ? objetivo : EXPRESIONES[objetivo] || EXPRESIONES.neutral;
  for (const lado of ['I', 'D']) {
    const o = rig.orejas[lado];
    const s = lado === 'I' ? -1 : 1;
    rig.tic[lado] = Math.max(0, rig.tic[lado] - dt);
    if (Math.random() < dt * 0.12) rig.tic[lado] = 0.18;
    const tic = rig.tic[lado] > 0 ? Math.sin((0.18 - rig.tic[lado]) / 0.18 * Math.PI) * 0.5 : 0;
    const asim = extra.asimetria ? extra.asimetria * s : 0;
    let objE = e.orejas[0] + tic + (extra.golpe || 0) * 0.35 + asim;
    let objA = e.orejas[1] - acel[0] * 0.00028 * s + Math.abs(acel[1]) * 0.00008 + (extra.radar ? Math.sin(extra.t * 3 + s) * 0.4 : 0);
    objE += acel[1] * 0.0002;
    [o.e, o.ve] = resorte(o.e, o.ve, objE, 140, 9, dt);
    [o.a, o.va] = resorte(o.a, o.va, objA, 120, 8, dt);
  }
}

// Matrices de las orejas (oreja local -> cabeza), traspuestas para el shader
export function matricesOrejas(rig) {
  const r = {};
  for (const lado of ['I', 'D']) {
    const s = lado === 'I' ? 1 : -1;
    const o = rig.orejas[lado];
    const R = m3.mul(m3.z(s * (0.40 + o.a * 0.5)), m3.mul(m3.x(-0.12 + o.e * 0.55), m3.y(s * -0.28)));
    r[lado] = m3.t(R);
  }
  return r;
}

// Cola: cadena de resortes en el marco del cuerpo, con meneo según la emoción
export function animarCola(rig, dt, t, acelCuerpo, meneo = 1, esponja = 1, caida = 0) {
  for (let i = 1; i < 6; i++) {
    const rp = COLA_REPOSO[i], p = rig.cola[i], v = rig.vCola[i];
    const f = i / 5;
    const ola = Math.sin(t * (2.2 + meneo * 3.5) - i * 0.7) * 0.06 * f * meneo;
    const obj = [rp[0] + ola - acelCuerpo[0] * 0.00010 * f, rp[1] - caida * 0.25 * f + Math.sin(t * 1.3 - i * 0.5) * 0.02 * f - acelCuerpo[1] * 0.00010 * f, rp[2] + Math.cos(t * 2.0 - i * 0.6) * 0.03 * f * meneo];
    for (let k = 0; k < 3; k++) {
      const a = (obj[k] - p[k]) * (70 - f * 30) - v[k] * 7;
      v[k] += a * dt;
      p[k] += v[k] * dt;
    }
    p[3] = rp[3] * esponja;
  }
  rig.cola[0] = COLA_REPOSO[0].slice();
}

// Estirar/aplastar con resorte alrededor de 1
export function animarEstira(rig, dt, respiracion) {
  for (let k = 0; k < 3; k++) {
    const obj = k === 1 ? 1 + respiracion : 1 - respiracion * 0.5;
    [rig.estira[k], rig.vEstira[k]] = resorte(rig.estira[k], rig.vEstira[k], obj, 260, 11, dt);
    rig.estira[k] = clamp(rig.estira[k], 0.6, 1.5);
  }
}
export function golpeEstira(rig, x, y, z) { rig.vEstira[0] += x; rig.vEstira[1] += y; rig.vEstira[2] += z; }

// Poses de manos y pies
const POSES = {
  flotar:     (t) => ({ I: [-0.37, -0.33 + Math.sin(t * 1.7) * 0.02, 0.10], D: [0.37, -0.33 + Math.sin(t * 1.7 + 1) * 0.02, 0.10] }),
  saludar:    (t) => ({ I: [-0.36, -0.34, 0.1], D: [0.44 + Math.sin(t * 13) * 0.07, 0.16, 0.12] }),
  arriba:     (t) => ({ I: [-0.42, 0.12 + Math.sin(t * 9) * 0.03, 0.06], D: [0.42, 0.12 + Math.sin(t * 9 + 2) * 0.03, 0.06] }),
  jarras:     () => ({ I: [-0.34, -0.42, 0.02], D: [0.34, -0.42, 0.02] }),
  puno:       (t) => ({ I: [-0.34, -0.42, 0.02], D: [0.36, 0.05 + Math.sin(t * 16) * 0.05, 0.16] }),
  cruzados:   () => ({ I: [0.13, -0.24, 0.24], D: [-0.13, -0.27, 0.25] }),
  caidos:     () => ({ I: [-0.30, -0.52, 0.06], D: [0.30, -0.52, 0.06] }),
  agitar:     (t) => ({ I: [-0.45, 0.05 + Math.sin(t * 20) * 0.12, 0.05], D: [0.45, 0.05 + Math.cos(t * 20) * 0.12, 0.05] }),
  bailar:     (t, b) => ({ I: [-0.40, -0.1 + Math.sin(b * Math.PI) * 0.22, 0.1], D: [0.40, -0.1 + Math.cos(b * Math.PI) * 0.22, 0.1] }),
  // Baile exagerado: los brazos se turnan arriba y abajo en cada golpe (b avanza 1 por golpe) y se abren hacia fuera.
  bailarLoco: (t, b) => {
    const s = Math.sin(b * Math.PI), c = Math.cos(b * Math.PI);
    return { I: [-0.42 - Math.abs(s) * 0.12, 0.02 + s * 0.42, 0.08 + Math.max(0, c) * 0.12], D: [0.42 + Math.abs(c) * 0.12, 0.02 - s * 0.42, 0.08 + Math.max(0, -c) * 0.12] };
  },
  mejilla:    () => ({ I: [-0.10, -0.06, 0.33], D: [0.10, -0.08, 0.33] }),
  tambalear:  (t) => ({ I: [-0.46, -0.15 + Math.sin(t * 5) * 0.1, 0.05], D: [0.46, -0.15 - Math.sin(t * 5) * 0.1, 0.05] }),
  acechar:    () => ({ I: [-0.24, -0.22, 0.32], D: [0.24, -0.22, 0.32] }),
  teclear:    (t) => ({ I: [-0.17, -0.22 + Math.max(0, Math.sin(t * 22)) * 0.03, 0.34], D: [0.17, -0.22 + Math.max(0, Math.sin(t * 22 + 1.6)) * 0.03, 0.34] }),
  susto:      () => ({ I: [-0.28, 0.06, 0.26], D: [0.28, 0.06, 0.26] }),
  // Se protege el casco de una explosión (ED05.2): una pata a cada lado, por delante.
  casco:      (t) => ({ I: [-0.30, 0.24 + Math.sin(t * 19) * 0.008, 0.40], D: [0.30, 0.24 + Math.cos(t * 21) * 0.008, 0.40] }),
  pecho:      () => ({ I: [-0.07, -0.17, 0.31], D: [0.07, -0.19, 0.31] }),
  boca:       () => ({ I: [-0.36, -0.34, 0.1], D: [0.09, 0.04, 0.40] }),
  encoger:    () => ({ I: [-0.44, -0.12, 0.14], D: [0.44, -0.12, 0.14] }),
  estirar:    () => ({ I: [-0.30, 0.42, 0.0], D: [0.30, 0.42, 0.0] }),
  // U03: al dormir abraza su cola (las manos van hacia el lado donde se curva).
  abrazarCola: (t) => ({ I: [0.08, -0.42 + Math.sin(t * 0.8) * 0.01, 0.26], D: [0.32, -0.46 + Math.sin(t * 0.8 + 1) * 0.01, 0.16] }),
  taparPlaneta: (t) => ({ I: [-0.16, -0.12 + Math.sin(t * 6) * 0.01, 0.36], D: [0.16, -0.12 + Math.cos(t * 6) * 0.01, 0.36] }),
  // Escribe en la libreta (libreta-chispa.js): una mano la sujeta y la otra lleva el lápiz.
  escribir: (t) => ({ I: [-0.21, -0.27, 0.36], D: [0.12 + Math.sin(t * 5.3) * 0.045, -0.19 + Math.sin(t * 11) * 0.012, 0.44] }),
  // Sujeta el telescopio (shaders.js, uTele): una mano bajo el tubo y otra junto al ojo.
  telescopio: (t) => ({ I: [0.06, 0.29 + Math.sin(t * 1.1) * 0.006, 0.98], D: [0.22, 0.27 + Math.sin(t * 1.1) * 0.006, 0.62] }),
  // Alarga una pata hacia el dedo que se le tiende (ED14); la otra, al pecho.
  tocar: (t) => ({ I: [-0.10, -0.22, 0.38], D: [0.50, 0.10 + Math.sin(t * 1.6) * 0.008, 0.30] }),
  // Volando en el juego (escena/gestos-chispa.js): a toda velocidad con un puño por delante, haciendo visera, con las patas en la nuca y sacando músculo.
  heroe: (t) => ({ I: [-0.32, -0.46, -0.02], D: [0.20, 0.44 + Math.sin(t * 21) * 0.008, 0.24] }),
  visera: () => ({ I: [-0.35, -0.42, 0.03], D: [0.17, 0.42, 0.44] }),
  nuca: () => ({ I: [-0.40, 0.24, -0.12], D: [0.40, 0.24, -0.12] }),
  fuerza: (t) => ({ I: [-0.47, 0.13 + Math.sin(t * 6) * 0.03, 0.10], D: [0.47, 0.13 + Math.sin(t * 6) * 0.03, 0.10] }),
  apoyarCristal: () => ({ I: [-0.36, -0.34, 0.1], D: [0.22, 0.02, 0.46] }),
};
const PIES = {
  flotar:   (t) => ({ I: [-0.15, -0.67 + Math.sin(t * 2.1) * 0.025, 0.06], D: [0.15, -0.67 + Math.sin(t * 2.1 + 2.2) * 0.025, 0.06] }),
  sentado:  (t) => ({ I: [-0.15, -0.70 + Math.sin(t * 3.0) * 0.02, 0.20 + Math.sin(t * 3.0) * 0.06], D: [0.15, -0.70 + Math.sin(t * 3.0 + 3) * 0.02, 0.20 + Math.sin(t * 3.0 + 3) * 0.06] }),
  patalear: (t) => ({ I: [-0.17, -0.64 + Math.sin(t * 18) * 0.07, 0.08], D: [0.17, -0.64 + Math.cos(t * 18) * 0.07, 0.08] }),
  estirados: (t) => ({ I: [-0.10, -0.73 + Math.sin(t * 15) * 0.008, -0.10], D: [0.10, -0.73 + Math.cos(t * 15) * 0.008, -0.10] }),
  encogido: () => ({ I: [-0.13, -0.58, 0.18], D: [0.13, -0.58, 0.18] }),
  bailar:   (t, b) => ({ I: [-0.16, -0.66 + Math.max(0, Math.sin(b * Math.PI)) * 0.06, 0.06], D: [0.16, -0.66 + Math.max(0, -Math.sin(b * Math.PI)) * 0.06, 0.06] }),
  // Patadas alternas hacia fuera y hacia arriba, una pierna por golpe.
  bailarLoco: (t, b) => {
    const i = Math.max(0, Math.sin(b * Math.PI)), d = Math.max(0, -Math.sin(b * Math.PI));
    return { I: [-0.16 - i * 0.14, -0.66 + i * 0.18, 0.06 + i * 0.1], D: [0.16 + d * 0.14, -0.66 + d * 0.18, 0.06 + d * 0.1] };
  },
};
export function animarExtremidades(rig, poseManos, posePies, dt, t, fase = 0) {
  const m = (POSES[poseManos] || POSES.flotar)(t, fase);
  const p = (PIES[posePies] || PIES.flotar)(t, fase);
  for (let k = 0; k < 3; k++) {
    rig.manoI[k] = suave(rig.manoI[k], m.I[k], 14, dt);
    rig.manoD[k] = suave(rig.manoD[k], m.D[k], 14, dt);
    rig.pieI[k] = suave(rig.pieI[k], p.I[k], 12, dt);
    rig.pieD[k] = suave(rig.pieD[k], p.D[k], 12, dt);
  }
}

// Orientación del cuerpo con resortes (inclinación hacia el movimiento)
export function animarCuerpo(rig, objetivo, dt) {
  [rig.yaw, rig.vYaw] = resorte(rig.yaw, rig.vYaw, objetivo.yaw, 40, 9, dt);
  [rig.pitch, rig.vPitch] = resorte(rig.pitch, rig.vPitch, objetivo.pitch, 50, 9, dt);
  [rig.roll, rig.vRoll] = resorte(rig.roll, rig.vRoll, objetivo.roll, 50, 8, dt);
  for (const k of ['yaw', 'pitch', 'roll']) rig.cabeza[k] = suave(rig.cabeza[k], objetivo.cabeza[k], 7, dt);
}

export function matrizCuerpo(rig) {
  const g = rig.giroExtra;
  return m3.mul(m3.z(rig.roll + g.roll), m3.mul(m3.x(rig.pitch + g.pitch), m3.y(rig.yaw + g.yaw)));
}
export function matrizCabeza(rig) {
  const c = rig.cabeza;
  return m3.mul(m3.y(c.yaw), m3.mul(m3.x(c.pitch), m3.z(c.roll)));
}

// Proyección de un punto del cuerpo a píxeles de pantalla (para partículas y bocadillo)
export function aPantalla(rig, Rc, punto, centro, escala) {
  const p = [punto[0] * rig.estira[0], punto[1] * rig.estira[1], punto[2] * rig.estira[2]];
  const v = m3.ap(Rc, p);
  const D = 9.0, f = D / (D - v[2]);
  return [centro[0] + v[0] * f * escala, centro[1] - v[1] * f * escala, v[2]];
}

export function uniformesRig(rig, centroPx, alturaLienzo, escala, tam, t, contorno = 1) {
  const Rc = matrizCuerpo(rig), Rh = matrizCabeza(rig), Ro = matricesOrejas(rig);
  const cola = new Float32Array(24);
  let cx = 0, cy = 0, cz = 0;
  rig.cola.forEach((p, i) => { cola.set(p, i * 4); cx += p[0]; cy += p[1]; cz += p[2]; });
  cx /= 6; cy /= 6; cz /= 6;
  let rad = 0;
  rig.cola.forEach((p) => { rad = Math.max(rad, Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz) + p[3]); });
  // el viewport va en píxeles enteros; el centro del shader, con decimales (movimiento subpíxel)
  const fx = centroPx[0] - tam / 2, fy = alturaLienzo - centroPx[1] - tam / 2;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  return {
    vista: [x0, y0, tam + 1, tam + 1],
    u: {
      uVista: [fx, fy, tam, tam], uEscala: escala, uT: t,
      uCuerpoT: m3.t(Rc), uCabezaT: m3.t(Rh), uEstira: rig.estira,
      uOrejaIT: Ro.I, uOrejaDT: Ro.D,
      uOjos: rig.ojos, uCejas: rig.cejas, uMirada: [rig.mirada[0], rig.mirada[1], rig.pupila, rig.modoOjo], uBoca: rig.boca,
      uManoI: rig.manoI, uManoD: rig.manoD, uPieI: rig.pieI, uPieD: rig.pieD,
      uCola: cola, uColaCaja: [cx, cy, cz, rad + 0.05],
      uCuerno: [rig.cuerno[0], rig.cuerno[1], rig.cuerno[2], 0], uPecho: rig.pecho, uPropulsor: rig.propulsor,
      uRubor: rig.rubor, uContorno: contorno,
    },
    Rc,
  };
}

// ================================================================== U03 · intención, límites, apoyos y mezcla
// Límites articulares: evitan que el casco atraviese las orejas y que el cuello gire más de lo creíble.
export const LIMITES = Object.freeze({
  cabeza: { yaw: [-0.75, 0.75], pitch: [-0.45, 0.5], roll: [-0.35, 0.35] },
  oreja: { e: [-0.95, 1.0], a: [-0.9, 1.0] },
  // con la cabeza muy levantada, las orejas no pueden plegarse hacia atrás contra el casco
  orejaConCabezaArriba: { pitchDesde: -0.25, eMin: -0.35 },
  pie: { yMin: -0.74, yMax: -0.45 },
});

export function limitarArticulaciones(rig) {
  for (const k of ['yaw', 'pitch', 'roll']) rig.cabeza[k] = clamp(rig.cabeza[k], LIMITES.cabeza[k][0], LIMITES.cabeza[k][1]);
  for (const lado of ['I', 'D']) {
    const o = rig.orejas[lado];
    o.e = clamp(o.e, LIMITES.oreja.e[0], LIMITES.oreja.e[1]);
    o.a = clamp(o.a, LIMITES.oreja.a[0], LIMITES.oreja.a[1]);
    if (rig.cabeza.pitch < LIMITES.orejaConCabezaArriba.pitchDesde) o.e = Math.max(o.e, LIMITES.orejaConCabezaArriba.eMin);
  }
  for (const p of [rig.pieI, rig.pieD]) p[1] = clamp(p[1], LIMITES.pie.yMin, LIMITES.pie.yMax);
}

// Mirada con intención: un objetivo dirige primero los ojos, después el hocico (cabeza), las orejas y por
// último el torso. obj: { hy, hp } giro de cabeza deseado y { mx, my } pupilas (-1..1).
// -> { torsoYaw }: el giro extra que el cuerpo debe sumar (contrapeso lento).
const VEL_CASCADA = Object.freeze({ ojos: 22, cabeza: 6, orejas: 4, torso: 1.6 });
export function cascadaMirada(rig, obj, dt) {
  rig.mirada[0] = suave(rig.mirada[0], obj.mx, VEL_CASCADA.ojos, dt);
  rig.mirada[1] = suave(rig.mirada[1], obj.my, VEL_CASCADA.ojos, dt);
  // la cabeza sigue cuando los ojos ya van por más de la mitad del camino
  const ojosListos = Math.min(1, Math.hypot(rig.mirada[0], rig.mirada[1]) / Math.max(0.2, Math.hypot(obj.mx, obj.my)));
  const k = 0.35 + 0.65 * ojosListos;
  rig.cabeza.yaw = suave(rig.cabeza.yaw, obj.hy * k, VEL_CASCADA.cabeza, dt);
  rig.cabeza.pitch = suave(rig.cabeza.pitch, obj.hp * k, VEL_CASCADA.cabeza, dt);
  // las orejas se orientan hacia el objetivo (radar), la del lado del objetivo un poco más
  rig.intencionOrejas = suave(rig.intencionOrejas || 0, clamp(obj.hy, -0.7, 0.7) * 0.4, VEL_CASCADA.orejas, dt);
  rig.intencionTorso = suave(rig.intencionTorso || 0, clamp(obj.hy, -0.7, 0.7) * 0.25, VEL_CASCADA.torso, dt);
  return { torsoYaw: rig.intencionTorso, asimetriaOrejas: rig.intencionOrejas };
}

// Apoyo de patas: los pies no atraviesan el suelo local (y en el marco del cuerpo). Cinemática inversa
// sencilla: si el cuerpo baja, las rodillas absorben (los pies se separan y avanzan un poco).
export function apoyarPatas(rig, sueloY) {
  if (sueloY === null || sueloY === undefined) return;
  for (const [p, s] of [[rig.pieI, -1], [rig.pieD, 1]]) {
    if (p[1] < sueloY) {
      const hundido = sueloY - p[1];
      p[1] = sueloY;
      p[0] += s * hundido * 0.4;
      p[2] += hundido * 0.3;
    }
  }
}

// Aterrizaje: comprime el cuerpo según el impulso y deja que el resorte de estira amortigüe el rebote.
export function aterrizar(rig, impulso) {
  const k = clamp(impulso, 0, 3);
  golpeEstira(rig, k * 0.6, -k * 1.4, k * 0.6);
}

// Mezcla de emociones: pesos { feliz: 0.6, miedo: 0.4 } -> expresión intermedia con la misma forma.
// Los modos discretos (ojo, boca) se toman de la emoción de mayor peso para conservar cara y silueta.
export function mezclarExpresiones(pesos) {
  const lista = Object.entries(pesos).filter(([n, w]) => EXPRESIONES[n] && w > 0);
  if (!lista.length) return EXPRESIONES.neutral;
  const total = lista.reduce((a, [, w]) => a + w, 0);
  const dominante = lista.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const r = { cejas: [0, 0, 0, 0], ojos: [0, 0, 0, 0], pupila: 0, modoOjo: EXPRESIONES[dominante].modoOjo, boca: [0, 0, 0, EXPRESIONES[dominante].boca[3]], orejas: [0, 0], rubor: 0, pecho: [0, 0, 0], cuerno: 0, tono: 0 };
  for (const [n, w0] of lista) {
    const e = EXPRESIONES[n], w = w0 / total;
    for (let i = 0; i < 4; i++) { r.cejas[i] += e.cejas[i] * w; r.ojos[i] += e.ojos[i] * w; }
    for (let i = 0; i < 3; i++) { r.boca[i] += e.boca[i] * w; r.pecho[i] += e.pecho[i] * w; }
    r.orejas[0] += e.orejas[0] * w; r.orejas[1] += e.orejas[1] * w;
    r.pupila += e.pupila * w; r.rubor += e.rubor * w; r.cuerno += e.cuerno * w; r.tono += e.tono * w;
  }
  return r;
}
