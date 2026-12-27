// Sonido original de la escena (U03.2), generado con osciladores y ruido: sin muestras de terceros.
// Efectos espaciales (panner por posición de escena), ambientes en bucle y música por temas con capas.
// Todo pasa por los buses del mezclador; nada se conecta directo a la salida.

import { duracionDe } from './partitura.js';
import { REPERTORIO, cuantoSuena, pideCapa } from './repertorio.js';
import { tocarCapa } from './interprete.js';
import { recetasVacio } from './vacio.js';

const MUSICA = Object.freeze({ sale: 0.5, sube: 0.18, baja: 0.9, memoria: 130e6 }); // segundos: al cambiar de tema, y al entrar o irse una capa. Bytes: lo que se guarda ya tocado

function ruido(ctx, segundos) {
  const n = Math.max(1, Math.floor(ctx.sampleRate * segundos));
  const b = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = b.getChannelData(0);
  let x = 0x9e3779b9; // semilla fija: el mismo efecto suena igual en cada toma
  for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 4294967296) * 2 - 1; }
  return b;
}

function envolvente(g, t, ataque, caida, pico = 1) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
}

const OIDO = Object.freeze({ fuera: 20000, dentro: 750, apaga: 0.6, cruza: 0.35, voces: 22, flojo: 0.5, dura: 1.2 }); // con muchas voces a la vez, lo flojo no suena
const MOTOR = Object.freeze({ grave: 46, sube: 34, soplo: 260, soploSube: 900, fuera: 0.5, dentro: 0.75, tau: 0.09 });

export function crearSintesis(ctx, buses) {
  const blanco = ruido(ctx, 2);
  // Lo que suena fuera pasa por aquí: desde dentro de la cabina llega apagado por el casco.
  let fuera = null, casco = null, estaba = false;
  function deFuera() { if (!fuera) { fuera = ctx.createBiquadFilter(); fuera.type = 'lowpass'; fuera.Q.value = 0; fuera.frequency.value = estaba ? OIDO.dentro : OIDO.fuera; casco = ctx.createGain(); casco.gain.value = estaba ? OIDO.apaga : 1; const cruza = ctx.createGain(); cruza.channelCount = 1; cruza.channelCountMode = 'explicit'; cruza.gain.value = OIDO.cruza; fuera.connect(casco).connect(buses.efectos); casco.connect(cruza).connect(buses.efectos); } return fuera; } // un poco llega también al otro oído, como con unos altavoces
  const voces = []; // cuándo acaba cada efecto que suena

  // Posición de escena -> panner. «equalpower» suma bien a mono (sin filtrado HRTF que se cancele).
  function espacial(pos) {
    if (!pos) return buses.efectos;
    const p = ctx.createPanner();
    p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 0.6;
    p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2];
    p.connect(deFuera());
    return p;
  }
  function tono(destino, t, frec, dur, tipo = 'sine', pico = 0.5, hasta = null) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(frec, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    envolvente(g, t, Math.min(0.02, dur * 0.2), dur, pico);
    o.connect(g).connect(destino); o.start(t); o.stop(t + dur + 0.05);
  }
  function soplo(destino, t, dur, filtro, frec, pico = 0.4, q = 1) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = blanco; s.loop = true; f.type = filtro; f.frequency.value = frec; f.Q.value = q;
    envolvente(g, t, Math.min(0.05, dur * 0.3), dur, pico);
    s.connect(f).connect(g).connect(destino); s.start(t); s.stop(t + dur + 0.05);
  }

  // Catálogo de efectos: cada uno es una receta corta y reconocible.
  const EFECTOS = {
    GOLPE: (d, t, k) => { tono(d, t, 110, 0.25, 'sine', 0.9 * k, 40); soplo(d, t, 0.08, 'lowpass', 900, 0.6 * k); },
    GRIETA: (d, t, k) => { for (let i = 0; i < 5; i++) soplo(d, t + i * 0.035, 0.05, 'highpass', 2500 + i * 400, 0.35 * k, 4); },
    CARGA: (d, t, k) => tono(d, t, 180, 1.2, 'sawtooth', 0.12 * k, 900),
    DISPARO: (d, t, k) => tono(d, t, 1400, 0.22, 'square', 0.15 * k, 180),
    ACORDE_ASCENDENTE: (d, t, k) => { [261.63, 329.63, 392, 523.25].forEach((f, i) => tono(d, t + i * 0.18, f, 2.2 - i * 0.18, 'triangle', 0.16 * k)); },
    PULSO_GRAVE: (d, t, k) => { tono(d, t, 70, 1.4, 'sine', 0.95 * k, 32); soplo(d, t, 1.2, 'lowpass', 220, 0.3 * k); },
    ENCAJE: (d, t, k) => { tono(d, t, 880, 0.08, 'triangle', 0.3 * k); tono(d, t + 0.06, 1320, 0.12, 'triangle', 0.25 * k); },
    EXHALACION: (d, t, k) => soplo(d, t, 0.7, 'bandpass', 700, 0.18 * k, 0.8),
    RESPIRACION: (d, t, k) => { soplo(d, t, 0.6, 'bandpass', 500, 0.12 * k, 0.7); soplo(d, t + 0.8, 0.8, 'bandpass', 650, 0.1 * k, 0.7); },
    SISEO: (d, t, k) => soplo(d, t, 0.5, 'highpass', 4000, 0.2 * k, 2),
    CAMPANA: (d, t, k) => { tono(d, t, 1046.5, 1.8, 'sine', 0.2 * k); tono(d, t, 2093, 1.1, 'sine', 0.07 * k); },
    ESCUDO: (d, t, k) => { tono(d, t, 520, 0.6, 'triangle', 0.18 * k, 780); soplo(d, t, 0.6, 'bandpass', 1500, 0.1 * k, 6); },
    SUPERNOVA: (d, t, k) => { tono(d, t, 55, 2.6, 'sine', 1.0 * k, 28); soplo(d, t, 2.4, 'lowpass', 600, 0.5 * k); tono(d, t + 0.1, 220, 2.2, 'triangle', 0.12 * k, 880); },
    // U10.2: Infernal (crepitar y meteoros), Glacial (campanas y crujido), Plasma (descarga y eco corto)
    CREPITAR: (d, t, k) => { for (let i = 0; i < 8; i++) soplo(d, t + i * 0.06 + (i % 3) * 0.013, 0.03, 'bandpass', 1800 + (i * 371) % 1400, 0.3 * k, 3); soplo(d, t, 0.6, 'lowpass', 300, 0.25 * k); },
    METEORO: (d, t, k) => { soplo(d, t, 0.45, 'bandpass', 900, 0.2 * k, 1.5); tono(d, t + 0.4, 90, 0.4, 'sine', 0.7 * k, 35); },
    CAMPANAS_HIELO: (d, t, k) => { [1568, 2093, 2637].forEach((f, i) => tono(d, t + i * 0.09, f, 1.4 - i * 0.2, 'sine', 0.1 * k)); },
    CRUJIDO_HIELO: (d, t, k) => { for (let i = 0; i < 6; i++) soplo(d, t + i * 0.05, 0.04, 'highpass', 3200 + i * 250, 0.28 * k, 6); tono(d, t, 240, 0.3, 'triangle', 0.1 * k, 120); },
    DESCARGA: (d, t, k) => { tono(d, t, 2400, 0.12, 'sawtooth', 0.2 * k, 300); soplo(d, t, 0.18, 'highpass', 5000, 0.35 * k, 1); tono(d, t + 0.05, 60, 0.3, 'square', 0.25 * k, 40); },
    ECO_CORTO: (d, t, k) => { [0, 0.11, 0.22].forEach((r, i) => tono(d, t + r, 1320, 0.08, 'triangle', 0.18 * k / (i + 1))); },
    // U10.3: Oscura (amortiguar), Celestial (coro), Guardiana (cierre metálico y timbre protector)
    AMORTIGUAR: (d, t, k) => { soplo(d, t, 1.1, 'lowpass', 180, 0.4 * k, 0.5); tono(d, t, 48, 1.2, 'sine', 0.6 * k, 30); },
    CORO: (d, t, k) => { [220, 277.18, 329.63, 440].forEach((f, i) => { tono(d, t, f, 2.6, 'sine', 0.08 * k); tono(d, t, f * 1.005, 2.6, 'sine', 0.05 * k); }); },
    CIERRE_METALICO: (d, t, k) => { tono(d, t, 620, 0.25, 'square', 0.12 * k, 400); soplo(d, t, 0.06, 'bandpass', 2600, 0.4 * k, 8); tono(d, t + 0.08, 930, 0.5, 'triangle', 0.12 * k); },
    // C22: el combate de la nave. Cada uno se distingue sin ver: el tiro ajeno es más grave, el aviso va a dos golpes y el casco suena a chapa.
    DISPARO_ENEMIGO: (d, t, k) => { tono(d, t, 620, 0.2, 'sawtooth', 0.2 * k, 110); soplo(d, t, 0.06, 'bandpass', 1400, 0.25 * k, 2); },
    AVISO_TIRO: (d, t, k) => { for (const r of [0, 0.13]) tono(d, t + r, 1180, 0.09, 'square', 0.2 * k); },
    GOLPE_CASCO: (d, t, k) => { tono(d, t, 150, 0.22, 'triangle', 0.8 * k, 60); soplo(d, t, 0.12, 'bandpass', 2100, 0.5 * k, 5); tono(d, t + 0.02, 410, 0.35, 'triangle', 0.14 * k, 330); },
    // Un crítico: metal que se parte, seco y breve, para no confundirlo con una explosión.
    CRITICO: (d, t, k) => { soplo(d, t, 0.03, 'highpass', 4200, 0.8 * k); tono(d, t, 2090, 0.20, 'triangle', 0.32 * k, 1930); tono(d, t, 3310, 0.13, 'sine', 0.22 * k, 3120); tono(d, t + 0.005, 190, 0.09, 'triangle', 0.5 * k, 80); },
    CHOQUE: (d, t, k) => { tono(d, t, 70, 0.6, 'sine', 1.0 * k, 34); soplo(d, t, 0.35, 'lowpass', 700, 0.7 * k); for (let i = 0; i < 4; i++) soplo(d, t + 0.06 + i * 0.07, 0.05, 'bandpass', 1500 + i * 500, 0.3 * k, 7); },
    ALARMA: (d, t, k) => { for (let i = 0; i < 3; i++) tono(d, t + i * 0.24, i % 2 ? 660 : 880, 0.16, 'triangle', 0.3 * k); },
    // Lo que no entra canta agudo y se va; lo que rompe una pieza rechina hacia abajo; el escudo que se acaba, dos notas huecas que caen.
    REBOTE: (d, t, k) => { soplo(d, t, 0.02, 'highpass', 5200, 0.45 * k); tono(d, t, 2750, 0.34, 'sine', 0.2 * k, 3900); tono(d, t + 0.01, 1840, 0.2, 'triangle', 0.1 * k, 2500); },
    AVERIA: (d, t, k) => { tono(d, t, 520, 0.5, 'sawtooth', 0.16 * k, 95); for (let i = 0; i < 4; i++) soplo(d, t + 0.05 + i * 0.09, 0.05, 'bandpass', 1500 - i * 260, 0.4 * k, 6); tono(d, t, 120, 0.3, 'triangle', 0.5 * k, 55); },
    ALARMA_ESCUDO: (d, t, k) => { tono(d, t, 587.33, 0.22, 'sine', 0.3 * k, 560); tono(d, t + 0.26, 391.99, 0.42, 'sine', 0.3 * k, 330); soplo(d, t, 0.6, 'bandpass', 1500, 0.06 * k, 8); },
    TIMBRE_PROTECTOR: (d, t, k) => { tono(d, t, 392, 1.6, 'triangle', 0.14 * k); tono(d, t + 0.12, 587.33, 1.4, 'triangle', 0.12 * k); tono(d, t + 0.24, 784, 1.2, 'sine', 0.1 * k); },
  };
  Object.assign(EFECTOS, {
    // Cada arma se reconoce sin mirar: el pulso es seco, el plasma gordo y húmedo, el riel un latigazo y el misil un cohete que se va.
    DISPARO_PULSOS: (d, t, k) => { tono(d, t, 1150, 0.11, 'sawtooth', 0.3 * k, 170); tono(d, t, 240, 0.1, 'sine', 0.6 * k, 70); soplo(d, t, 0.045, 'highpass', 3200, 0.35 * k); },
    DISPARO_PLASMA: (d, t, k) => { tono(d, t, 430, 0.32, 'sawtooth', 0.32 * k, 62); tono(d, t + 0.015, 455, 0.3, 'square', 0.13 * k, 58); tono(d, t, 105, 0.3, 'sine', 0.85 * k, 38); soplo(d, t, 0.26, 'bandpass', 620, 0.4 * k, 1.4); },
    DISPARO_RIEL: (d, t, k) => { soplo(d, t, 0.035, 'highpass', 2000, 1.0 * k); tono(d, t, 3400, 0.16, 'sawtooth', 0.28 * k, 85); tono(d, t + 0.01, 78, 0.55, 'sine', 1.0 * k, 26); soplo(d, t + 0.05, 0.75, 'bandpass', 1700, 0.2 * k, 7); tono(d, t + 0.09, 2350, 0.7, 'sine', 0.06 * k, 1900); },
    DISPARO_MISIL: (d, t, k) => { tono(d, t, 120, 0.12, 'sine', 0.7 * k, 60); soplo(d, t + 0.05, 1.0, 'bandpass', 780, 0.6 * k, 0.7); soplo(d, t + 0.05, 0.7, 'highpass', 2800, 0.16 * k); tono(d, t + 0.05, 170, 0.8, 'sawtooth', 0.1 * k, 420); },
    MISIL_ENEMIGO: (d, t, k) => { soplo(d, t, 0.9, 'bandpass', 480, 0.6 * k, 0.8); for (const r of [0, 0.11, 0.22]) tono(d, t + r, 1560, 0.07, 'square', 0.17 * k); },
    // Primero el chasquido, luego el cuerpo grave y al final los trozos.
    EXPLOSION: (d, t, k) => { soplo(d, t, 0.05, 'highpass', 1500, 0.8 * k); tono(d, t, 92, 1.1, 'sine', 1.0 * k, 24); soplo(d, t + 0.01, 0.45, 'lowpass', 1400, 0.9 * k, 0.6); soplo(d, t + 0.08, 1.7, 'lowpass', 340, 0.6 * k, 0.5); for (let i = 0; i < 5; i++) soplo(d, t + 0.18 + i * 0.1 + (i % 2) * 0.04, 0.05, 'bandpass', 1300 + (i * 577) % 1900, 0.2 * k, 5); },
  });
  Object.assign(EFECTOS, { // los de este juego
    MONEDA: (d, t, k) => { tono(d, t, 988, 0.06, 'square', 0.10 * k); tono(d, t + 0.05, 1319, 0.16, 'square', 0.10 * k); },
    COMIDA: (d, t, k) => { tono(d, t, 420, 0.07, 'sine', 0.40 * k, 660); tono(d, t + 0.05, 560, 0.09, 'sine', 0.30 * k, 840); },
    PAGO: (d, t, k) => tono(d, t, 520 + 700 * k, 0.07, 'triangle', 0.22),
    MARTILLO: (d, t, k) => { soplo(d, t, 0.03, 'bandpass', 2400, 0.7 * k, 3); tono(d, t, 330, 0.09, 'triangle', 0.4 * k, 190); },
    OBRA: (d, t, k) => { for (const r of [0, 0.09]) { soplo(d, t + r, 0.03, 'bandpass', 2300, 0.6 * k, 3); tono(d, t + r, 340, 0.08, 'triangle', 0.4 * k, 200); } [523, 659, 784, 1047].forEach((f, i) => tono(d, t + 0.16 + i * 0.06, f, 0.28, 'triangle', 0.22 * k)); },
    FLECHA: (d, t, k) => { soplo(d, t, 0.09, 'bandpass', 2600, 0.35 * k, 2); tono(d, t, 760, 0.08, 'triangle', 0.2 * k, 300); },
    CHISPAZO: (d, t, k) => { tono(d, t, 1250, 0.08, 'triangle', 0.24 * k, 420); soplo(d, t, 0.03, 'highpass', 4200, 0.16 * k); },
    TOQUE: (d, t, k) => { tono(d, t, 240, 0.07, 'sine', 0.5 * k, 110); soplo(d, t, 0.03, 'bandpass', 1500, 0.3 * k, 2); },
    MURO: (d, t, k) => { tono(d, t, 140, 0.18, 'triangle', 0.7 * k, 62); soplo(d, t, 0.09, 'bandpass', 900, 0.5 * k, 2); },
    PASO: (d, t, k) => { tono(d, t, 62, 0.3, 'sine', 0.9 * k, 34); soplo(d, t, 0.12, 'lowpass', 300, 0.4 * k); },
    PLOP: (d, t, k) => { tono(d, t, 300, 0.12, 'sine', 0.5 * k, 90); soplo(d, t, 0.1, 'lowpass', 1200, 0.3 * k); },
    CUERNO: (d, t, k) => { for (const [r, f, l] of [[0, 196, 0.5], [0.42, 262, 0.9]]) { tono(d, t + r, f, l, 'sawtooth', 0.16 * k, f * 1.01); tono(d, t + r, f / 2, l, 'triangle', 0.3 * k); } },
  });
  // Lo que se cuela en la órbita: un rugido hondo que se rompe al final. Y los cuatro drones, cada uno con su nota.
  EFECTOS.RUGIDO = (d, t, k) => { tono(d, t, 128, 1.5, 'sawtooth', 0.34 * k, 46); tono(d, t + 0.03, 133, 1.4, 'sawtooth', 0.28 * k, 43); tono(d, t, 62, 1.8, 'sine', 0.9 * k, 30); soplo(d, t, 1.3, 'bandpass', 420, 0.5 * k, 1.1); for (let i = 0; i < 9; i++) soplo(d, t + 0.45 + i * 0.085, 0.05, 'bandpass', 520 - i * 26, 0.34 * k, 3); };
  [329.63, 440, 554.37, 659.25].forEach((f, i) => { EFECTOS[`NOTA_${i}`] = (d, t, k) => { tono(d, t, f, 0.5, 'triangle', 0.36 * k); tono(d, t, f * 2, 0.3, 'sine', 0.10 * k); }; });
  Object.assign(EFECTOS, recetasVacio({ tono, soplo })); // el universo desconocido trae los suyos
  // versión suave (sin destellos / movimiento reducido): misma receta a menor intensidad
  function efecto(nombre, pos, intensidad = 1, suave = false) {
    const r = EFECTOS[nombre];
    if (!r) return false;
    const ahora = ctx.currentTime; while (voces.length && voces[0] <= ahora) voces.shift(); if (voces.length >= OIDO.voces && intensidad < OIDO.flojo) return false; voces.push(ahora + OIDO.dura);
    const k = Math.max(0.05, Math.min(1, intensidad)) * (suave ? 0.45 : 1);
    r(espacial(pos), ctx.currentTime + 0.01, k);
    return true;
  }

  /** Desde dónde se oye: la cámara. `dentro`: en la cabina, lo de fuera llega apagado. */
  function oyente(ojo, frente, arriba, dentro) {
    const l = ctx.listener, poner = (nombre, v) => { if (l[nombre]) l[nombre].value = v; };
    if (l.positionX) { poner('positionX', ojo[0]); poner('positionY', ojo[1]); poner('positionZ', ojo[2]); poner('forwardX', frente[0]); poner('forwardY', frente[1]); poner('forwardZ', frente[2]); poner('upX', arriba[0]); poner('upY', arriba[1]); poner('upZ', arriba[2]); }
    if (dentro !== estaba) { estaba = dentro; fuera?.frequency.setTargetAtTime(dentro ? OIDO.dentro : OIDO.fuera, ctx.currentTime, 0.12); casco?.gain.setTargetAtTime(dentro ? OIDO.apaga : 1, ctx.currentTime, 0.12); }
  }
  /** El motor de la nave mientras se pilota: un zumbido y un soplo que suben con el empuje. `empuje` null: se apaga. */
  let motor = null;
  function fijarMotor(empuje, impulso = false, dentro = false) {
    const t = ctx.currentTime;
    if (empuje === null) { if (motor) { const m = motor; motor = null; m.g.gain.setTargetAtTime(0.0001, t, 0.15); m.o.stop(t + 1.2); m.o2.stop(t + 1.2); m.s.stop(t + 1.2); } return; }
    if (!motor) {
      const g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), og = ctx.createGain(), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), sg = ctx.createGain();
      g.gain.value = 0.0001; g.connect(buses.efectos); o.type = 'triangle'; o2.type = 'sine'; og.gain.value = 0.35; o.connect(og); o2.connect(og); og.connect(g); s.buffer = blanco; s.loop = true; f.type = 'lowpass'; sg.gain.value = 0.2; s.connect(f).connect(sg).connect(g); o.start(); o2.start(); s.start(); motor = { g, o, o2, s, f, sg };
    }
    const k = Math.max(0, Math.min(1, empuje)) * (impulso ? 1.35 : 1), tau = MOTOR.tau * 2;
    motor.o.frequency.setTargetAtTime(MOTOR.grave + MOTOR.sube * k, t, tau); motor.o2.frequency.setTargetAtTime((MOTOR.grave + MOTOR.sube * k) * 1.51, t, tau); motor.f.frequency.setTargetAtTime((MOTOR.soplo + MOTOR.soploSube * k) * (dentro ? 0.5 : 1), t, tau);
    motor.sg.gain.setTargetAtTime(0.06 + 0.3 * k, t, tau); motor.g.gain.setTargetAtTime((0.08 + 0.32 * k) * (dentro ? MOTOR.dentro : MOTOR.fuera), t, tau);
  }

  // Ambientes: bucle de ruido filtrado + zumbido lento, con fundido.
  let ambiente = null;
  function fijarAmbiente(nombre) {
    const t = ctx.currentTime;
    if (ambiente) { const a = ambiente; a.g.gain.setTargetAtTime(0.0001, t, 0.4); setTimeout(() => a.nodos.forEach((n) => { try { n.stop(); } catch {} }), 2500); ambiente = null; }
    if (nombre === 'NINGUNO') return;
    const cfg = { ESPACIO: ['lowpass', 380, 55], ESCRITORIO: ['bandpass', 1200, 0], TORMENTA: ['lowpass', 900, 41] }[nombre];
    if (!cfg) return;
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(buses.ambiente);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = blanco; s.loop = true; f.type = cfg[0]; f.frequency.value = cfg[1];
    const n = ctx.createGain(); n.gain.value = 0.25;
    s.connect(f).connect(n).connect(g); s.start();
    const nodos = [s];
    if (cfg[2]) { const o = ctx.createOscillator(); o.frequency.value = cfg[2]; const og = ctx.createGain(); og.gain.value = 0.08; o.connect(og).connect(g); o.start(); nodos.push(o); }
    g.gain.setTargetAtTime(1, t, 0.8);
    ambiente = { g, nodos };
  }

  // Música original (repertorio.js): cada capa se calcula una vez, cuando hace falta, y todas suenan a la vez en bucle. La energía, la banda del
  // puerto y quien esté delante deciden cuánto se oye cada una; una capa que llega tarde entra en el compás en el que van las demás.
  let musica = null, pedida = null, uso = 0;
  const listas = new Map(); // «tema/capa» -> { espera, uso, bytes }
  const clave = (tema, c) => `${tema}/${c.id}`;
  /** Una capa lista para sonar. Se calculan de una en una para no parar la imagen. */
  let cola = Promise.resolve();
  function traer(tema, c) {
    const k = clave(tema, c), T = REPERTORIO[tema]; let x = listas.get(k); if (x) { x.uso = ++uso; return x.espera; }
    x = { uso: ++uso, bytes: duracionDe({ ppm: T.ppm, compases: c.compases || T.compases }) * T.muestras * 8, espera: null };
    x.espera = cola = cola.catch(() => {}).then(() => new Promise((ya) => setTimeout(ya, 30))).then(() => (listas.get(k) === x ? tocarCapa(T, c) : null)).catch((e) => { listas.delete(k); console.warn('Música sin preparar:', e.message); return null; });
    listas.set(k, x); aligerar(tema); return x.espera;
  }
  /** Lo que hace más que no suena deja sitio. Nunca se quita nada del tema que suena, ni del que se prepara. */
  function aligerar(tema) {
    let total = [...listas.values()].reduce((s, x) => s + x.bytes, 0); if (total <= MUSICA.memoria) return;
    for (const [k, x] of [...listas].sort((a, b) => a[1].uso - b[1].uso)) { if (total <= MUSICA.memoria) return; const suyo = k.split('/')[0]; if (suyo === tema || suyo === musica?.tema || suyo === pedida?.tema) continue; listas.delete(k); total -= x.bytes; }
  }
  const quiere = (tema, estado) => REPERTORIO[tema].capas.filter((c) => pideCapa(c, estado));
  /** Las capas de siempre de un tema, por adelantado. */
  const preparar = (tema) => Promise.all(REPERTORIO[tema].capas.filter((c) => !c.pide && !c.jefe).map((c) => traer(tema, c)));
  function apagarMusica(tau) { if (!musica) return; const m = musica, t = ctx.currentTime; musica = null; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, tau); for (const c of m.capas) c.s.stop(t + tau * 7); m.capas[0].s.onended = () => m.g.disconnect(); }
  /** Pone una capa a sonar por donde va el bucle. `de`: cuánto suena al empezar. */
  function poner(buffer, c, t, de) { const s = ctx.createBufferSource(), v = ctx.createGain(); s.buffer = buffer; s.loop = true; v.gain.value = de; s.connect(v).connect(musica.g); s.start(t, Math.max(0, t - musica.inicio) % buffer.duration); const x = { s, v, capa: c }; musica.capas.push(x); return x; }
  function subir(x, estado) { const t = ctx.currentTime, a = cuantoSuena(x.capa, estado); if (a === x.va) return; x.v.gain.cancelScheduledValues(t); x.v.gain.setTargetAtTime(a, t, a > (x.va ?? 0) ? MUSICA.sube : MUSICA.baja); x.va = a; }
  /** Trae lo que falte (el instrumento de un barrio, la música de un jefe) y lo suma sin volver a empezar. */
  async function completar(estado) {
    for (const c of quiere(estado.tema, estado)) {
      if (musica?.tema === estado.tema && musica.capas.some((x) => x.capa === c)) continue;
      const buffer = await traer(estado.tema, c); if (pedida?.tema !== estado.tema || !musica || musica.tema !== estado.tema) return;
      if (buffer && !musica.capas.some((x) => x.capa === c)) subir(poner(buffer, c, ctx.currentTime + 0.05, 0), pedida);
    }
  }
  /** `mas`: { banda, jefe, partes }. */
  async function fijarMusica(tema, energia = 0.5, mas = {}) {
    if (tema === 'SILENCIO' || !REPERTORIO[tema]) { pedida = null; apagarMusica(0.15); return; }
    const estado = { tema, energia, banda: mas.banda || pedida?.banda || [], jefe: mas.jefe || null, partes: mas.partes ?? 3 };
    if (pedida?.tema === tema) { pedida = estado; if (musica?.tema === tema) { for (const x of musica.capas) subir(x, estado); await completar(estado); } return; } // el mismo tema no vuelve a empezar
    pedida = estado; const base = REPERTORIO[tema].capas.filter((c) => !c.pide && !c.jefe), buffers = await Promise.all(base.map((c) => traer(tema, c))); if (pedida?.tema !== tema || musica?.tema === tema || buffers.some((b) => !b)) return;
    apagarMusica(MUSICA.sale); const T = REPERTORIO[tema], t = ctx.currentTime + 0.04, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, T.entra / 3); g.connect(buses.musica);
    musica = { tema, g, inicio: t, capas: [] }; base.forEach((c, k) => { const de = cuantoSuena(c, pedida); poner(buffers[k], c, t, de).va = de; }); await completar(pedida);
  }
  const energiaMusica = (e) => { if (pedida) fijarMusica(pedida.tema, e, pedida); };
  function detener() { fijarMotor(null); fijarAmbiente('NINGUNO'); fijarMusica('SILENCIO'); }
  return { efecto, oyente, fijarMotor, fijarAmbiente, fijarMusica, energiaMusica, preparar, detener, recetas: Object.keys(EFECTOS) };
}
