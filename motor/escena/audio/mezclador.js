// Mezcla de programa (U03.2): diálogo, ambiente, música y efectos en buses separados hacia el destino
// exclusivo de la ventana de programa. Al hablar baja el fondo (ducking). Efectos espaciales con panner,
// comprobables en mono. El reloj de audio (AudioContext.currentTime) sincroniza labios, ojos y subtítulos.
import { crearSintesis } from './sintesis.js';

export const BUSES = Object.freeze(['dialogo', 'ambiente', 'musica', 'efectos']);
const GANANCIA = Object.freeze({ dialogo: 1.0, ambiente: 0.35, musica: 0.45, efectos: 0.8 });
const DUCKING = Object.freeze({ fondo: 0.35, ataque: 0.08, liberacion: 0.6 });

export function crearMezclador({ contexto = null } = {}) {
  const ctx = contexto || new AudioContext({ latencyHint: 'interactive' });
  const maestro = ctx.createGain();
  const limitador = ctx.createDynamicsCompressor();
  limitador.threshold.value = -3; limitador.ratio.value = 12; limitador.attack.value = 0.003; limitador.release.value = 0.15;
  maestro.connect(limitador).connect(ctx.destination);
  const buses = {};
  for (const b of BUSES) { const g = ctx.createGain(); g.gain.value = GANANCIA[b]; g.connect(maestro); buses[b] = g; }
  const analizadorVoz = ctx.createAnalyser(); analizadorVoz.fftSize = 512;
  const analizadorMusica = ctx.createAnalyser(); analizadorMusica.fftSize = 1024;
  buses.dialogo.connect(analizadorVoz);
  buses.musica.connect(analizadorMusica);
  const sintesis = crearSintesis(ctx, buses);
  let hablando = 0, cortado = false, volumenMaestro = 1;
  const nivel = Object.fromEntries(BUSES.map((b) => [b, 1])), retiradas = new Set();

  // Un solo sitio decide cuánto suena cada pista: su ganancia, lo que pidió la persona, si está retirada y si alguien habla.
  function ajustar(b, tau) {
    const baja = hablando && (b === 'ambiente' || b === 'musica') ? DUCKING.fondo : 1, g = buses[b].gain, t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(retiradas.has(b) ? 0 : GANANCIA[b] * nivel[b] * baja, t, tau);
  }
  // Ducking: baja ambiente y música mientras haya diálogo.
  function voz(activa) {
    hablando = Math.max(0, hablando + (activa ? 1 : -1));
    for (const b of ['ambiente', 'musica']) ajustar(b, hablando ? DUCKING.ataque : DUCKING.liberacion);
  }
  function fijarNivel(b, v) { if (b in nivel) { nivel[b] = Math.max(0, Math.min(1, v)); ajustar(b, 0.05); } }
  function retirar(b, si) { if (!(b in nivel)) return; if (si) retiradas.add(b); else retiradas.delete(b); ajustar(b, si ? 0.05 : 0.2); }

  // Copia de cada pista para grabarla por separado. Sale después de su volumen, y el corte también la calla.
  let salidas = null;
  function pistas() {
    if (!salidas) {
      salidas = {};
      // Un hilo de silencio seguido: sin él, una pista callada no graba nada y lo que suene después queda adelantado.
      const hilo = ctx.createConstantSource(); hilo.offset.value = 0; hilo.start();
      for (const b of BUSES) { const llave = ctx.createGain(), destino = ctx.createMediaStreamDestination(); llave.gain.value = cortado ? 0 : 1; buses[b].connect(llave); llave.connect(destino); hilo.connect(destino); salidas[b] = { llave, destino }; }
    }
    return Object.fromEntries(BUSES.map((b) => [b, salidas[b].destino.stream]));
  }

  // Mono: suma a un canal para comprobar que nada importante depende de la espacialidad.
  function mono(activar) {
    maestro.channelCount = activar ? 1 : 2;
    maestro.channelCountMode = activar ? 'explicit' : 'max';
    maestro.channelInterpretation = 'speakers';
  }
  // Cortar es cero desde ya, no un fundido que se acerca a cero.
  function silenciar(v) {
    cortado = !!v;
    const t = ctx.currentTime;
    for (const g of [maestro.gain, ...Object.values(salidas || {}).map((x) => x.llave.gain)]) {
      g.cancelScheduledValues(t);
      if (cortado) g.setValueAtTime(0, t); else g.setTargetAtTime(g === maestro.gain ? volumenMaestro : 1, t, 0.02);
    }
  }
  function volumen(v) { volumenMaestro = Math.max(0, Math.min(1, v)); if (!cortado) maestro.gain.setTargetAtTime(volumenMaestro, ctx.currentTime, 0.05); }

  /** La voz de base pasada por la radio de un personaje (personajes.js, TIMBRE). -> por dónde entra. */
  function radioDe({ robot, rasga, banda }) {
    const entra = ctx.createBiquadFilter(), agudos = ctx.createBiquadFilter(), rompe = ctx.createWaveShaper(), sale = ctx.createGain(), osciladores = [];
    entra.type = 'highpass'; entra.frequency.value = banda[0]; agudos.type = 'lowpass'; agudos.frequency.value = banda[1];
    const k = 1 + rasga * 7, curva = new Float32Array(513); for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curva[i] = Math.tanh(x * k) / Math.tanh(k); }
    rompe.curve = curva; sale.gain.value = 0.55 - rasga * 0.3; entra.connect(rompe).connect(agudos).connect(sale);
    if (robot) { // el temblor de quien habla por una máscara: la señal multiplicada por un tono grave, mezclada con la limpia
      const anillo = ctx.createGain(), tono = ctx.createOscillator(), limpia = ctx.createGain(); anillo.gain.value = 0; limpia.gain.value = 0.55; tono.frequency.value = robot;
      tono.connect(anillo.gain); agudos.disconnect(); agudos.connect(anillo).connect(sale); agudos.connect(limpia).connect(sale); tono.start(); osciladores.push(tono);
    }
    sale.connect(buses.dialogo);
    return { entra, soltar() { for (const o of osciladores) o.stop(); sale.disconnect(); } };
  }
  /** El chasquido de abrir y cerrar el micrófono. */
  function chasquido(cuando) {
    const n = Math.round(ctx.sampleRate * 0.06), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), f = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createBiquadFilter();
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    f.buffer = b; g.gain.value = 0.16; p.type = 'bandpass'; p.frequency.value = 1900; f.connect(p).connect(g).connect(buses.dialogo); f.start(cuando);
  }

  // Reproduce un WAV de voz; con `timbre`, por la radio de un personaje. -> Promise<{ fuente, inicio, duracion }>
  async function reproducirVoz(bytes, timbre = null) {
    const buf = await ctx.decodeAudioData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const f = ctx.createBufferSource();
    f.buffer = buf;
    const radio = timbre ? radioDe(timbre) : null, inicio = ctx.currentTime + (timbre ? 0.12 : 0.05), duracion = buf.duration / (timbre?.tono || 1);
    if (radio) { f.playbackRate.value = timbre.tono; f.connect(radio.entra); chasquido(inicio - 0.08); chasquido(inicio + duracion); } else f.connect(buses.dialogo);
    voz(true);
    f.onended = () => { voz(false); if (radio) setTimeout(radio.soltar, 200); };
    f.start(inicio);
    return { fuente: f, inicio, duracion };
  }

  // Amplitud del diálogo (0..1) para abrir la boca por envolvente cuando no hay marcas de fonema.
  const datosVoz = new Float32Array(analizadorVoz.fftSize);
  function amplitudVoz() {
    analizadorVoz.getFloatTimeDomainData(datosVoz);
    let s = 0; for (let i = 0; i < datosVoz.length; i++) s += datosVoz[i] * datosVoz[i];
    return Math.min(1, Math.sqrt(s / datosVoz.length) * 6);
  }
  return { ctx, buses, voz, mono, silenciar, volumen, fijarNivel, retirar, pistas, cortado: () => cortado, reproducirVoz, amplitudVoz, analizadorMusica, sintesis, reanudar: () => ctx.resume() };
}
