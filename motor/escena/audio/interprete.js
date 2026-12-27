// Toca la partitura: calcula cada capa una sola vez, fuera de línea, y la deja lista para sonar en bucle.
// La cola de la última nota se suma al principio, así que la vuelta del bucle no se oye. Todo el sonido sale de cuentas: ninguna muestra ajena.
import { duracionDe } from './partitura.js';

const respiro = () => new Promise((ya) => setTimeout(ya, 0)), CADA = 24, TROZO = 131072; // cada cuántas notas y muestras se deja respirar a la imagen
const COLA_S = 3, PICO = 0.89, SALA_S = 2.4;
function azarDe(semilla) { let x = semilla >>> 0 || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) / 4294967296) * 2 - 1; }; }

/** Una cuerda pulsada: un golpe de ruido que da vueltas en un tubo tan largo como la nota y se va apagando. */
export function cuerda(muestras, hz, dura, { brillo = 0.5, apaga = 3, semilla = 7 } = {}) {
  const n = Math.ceil(dura * muestras), sale = new Float32Array(n), vuelta = muestras / hz - 0.5, L = Math.max(2, Math.floor(vuelta)), resto = vuelta - L, C = (1 - resto) / (1 + resto), g = 10 ** (-3 / (hz * apaga)), tubo = new Float32Array(L), azar = azarDe(semilla + Math.round(hz * 10));
  let bajo = 0, media = 0; for (let i = 0; i < L; i++) { bajo += (azar() - bajo) * brillo; tubo[i] = bajo; media += bajo / L; } for (let i = 0; i < L; i++) tubo[i] -= media;
  let i = 0, previa = 0, entra = 0, saleAntes = 0, pico = 1e-6;
  for (let k = 0; k < n; k++) { const y = tubo[i]; sale[k] = y; if (Math.abs(y) > pico) pico = Math.abs(y); const f = (y + previa) * 0.5 * g; previa = y; const a = C * f + entra - C * saleAntes; entra = f; saleAntes = a; tubo[i] = a; i = i + 1 === L ? 0 : i + 1; }
  const fin = Math.min(n, Math.round(muestras * 0.02)); for (let k = 0; k < n; k++) sale[k] *= (k > n - fin ? (n - k) / fin : 1) / pico; return sale;
}
const golpe = (muestras, dura, f) => { const n = Math.ceil(dura * muestras), d = new Float32Array(n), azar = azarDe(4021); let previa = 0; for (let k = 0; k < n; k++) { const r = azar(); d[k] = f(k / muestras, r, r - previa); previa = r; } return d; };
/** La percusión: `t` son segundos, `r` ruido y `a` ruido agudo. */
const PERCUSION = {
  bombo: (m) => { let fase = 0; return golpe(m, 0.34, (t, r) => { fase += (46 + 150 * Math.exp(-t * 38)) / m; return Math.tanh(2.2 * Math.sin(fase * 6.28318) * Math.exp(-t * 9)) * 0.9 + r * 0.35 * Math.exp(-t * 320); }); },
  caja: (m) => golpe(m, 0.3, (t, r, a) => Math.tanh(1.8 * ((Math.sin(6.28318 * 188 * t) * 0.7 + Math.sin(6.28318 * 331 * t) * 0.35) * Math.exp(-t * 24) + (r * 0.45 + a * 0.4) * Math.exp(-t * 15))) * 0.85),
  platillo: (m) => golpe(m, 0.09, (t, r, a) => a * 0.6 * Math.exp(-t * 62)),
  reloj: (m) => golpe(m, 0.06, (t, r, a) => (a * 0.25 + Math.sin(6.28318 * 2300 * t) * 0.5) * Math.exp(-t * 90)),
  estallido: (m) => golpe(m, 1.7, (t, r, a) => a * 0.55 * Math.exp(-t * 2.6) + r * 0.12 * Math.exp(-t * 7)),
  // Los hierros del desguace, la cadena del torno y las palmas de la plaza.
  yunque: (m) => golpe(m, 0.9, (t, r, a) => ([[1, 1, 7], [2.76, 0.7, 9], [5.4, 0.45, 14], [8.9, 0.25, 22]].reduce((s, [k, v, c]) => s + Math.sin(6.28318 * 612 * k * t) * v * Math.exp(-t * c), 0) * 0.36 + a * 0.4 * Math.exp(-t * 180))),
  lata: (m) => golpe(m, 0.12, (t, r, a) => (Math.sin(6.28318 * 1130 * t) * 0.35 + Math.sin(6.28318 * 1745 * t) * 0.25) * Math.exp(-t * 55) + a * 0.35 * Math.exp(-t * 75)),
  cadena: (m) => golpe(m, 1.1, (t, r, a) => { const e = (t * 17) % 1; return (a * 0.5 + Math.sin(6.28318 * 2150 * t) * 0.2 + Math.sin(6.28318 * 3270 * t) * 0.14) * Math.exp(-e * 9) * Math.min(1, t * 8) * Math.exp(-t * 1.6); }),
  palma: (m) => golpe(m, 0.16, (t, r, a) => (r * 0.45 + a * 0.55) * (Math.exp(-t * 260) + 0.8 * Math.exp(-Math.abs(t - 0.011) * 300) + (t > 0.021 ? Math.exp(-(t - 0.021) * 42) : 0)) * 0.7),
  timbal: (m) => { let fase = 0; return golpe(m, 0.6, (t, r) => { fase += (72 + 58 * Math.exp(-t * 16)) / m; return Math.tanh(1.7 * Math.sin(fase * 6.28318) * Math.exp(-t * 6.5)) * 0.85 + r * 0.16 * Math.exp(-t * 60); }); },
};

/** Una capa entera -> AudioBuffer listo para el bucle, con su nivel medio ya puesto. */
export async function tocarCapa(tema, capa, Contexto = OfflineAudioContext) {
  const m = tema.muestras, dura = duracionDe({ ppm: tema.ppm, compases: capa.compases || tema.compases }), largo = Math.round(dura * m), ctx = new Contexto(2, largo + COLA_S * m, m), pulso = 60 / tema.ppm;
  const mesa = ctx.createGain(); mesa.connect(ctx.destination);
  const nodo = (tipo, pone = {}) => { const n = ctx[`create${tipo}`](); for (const [k, v] of Object.entries(pone)) if (n[k] instanceof AudioParam) n[k].value = v; else n[k] = v; return n; };
  const lados = new Map(), enBuffer = new Map();
  const a = (lado) => { const k = Math.round(lado * 20) / 20; if (!lados.has(k)) { const p = nodo('StereoPanner', { pan: k }); p.connect(mesa); lados.set(k, p); } return lados.get(k); };
  let sala = null; const enSala = () => { if (!sala) { const n = Math.ceil(SALA_S * m), b = ctx.createBuffer(2, n, m); for (const c of [0, 1]) { const d = b.getChannelData(c), azar = azarDe(91 + c * 77); let suave = 0; for (let k = 0; k < n; k++) { const t = k / m; suave += (azar() - suave) * (0.75 * Math.exp(-t * 1.5) + 0.08); d[k] = suave * Math.exp(-t * 3) * Math.min(1, k / (0.012 * m)); } } sala = nodo('Convolver', { buffer: b }); sala.connect(mesa); } return sala; };
  const guardado = (clave, crea) => { if (!enBuffer.has(clave)) { const d = crea(), b = ctx.createBuffer(1, d.length, m); b.copyToChannel(d, 0); enBuffer.set(clave, b); } return enBuffer.get(clave); };
  const suena = (buffer, t, destino) => { const s = nodo('BufferSource', { buffer }); s.connect(destino); s.start(t); return s; };
  /** Salida de una nota: su volumen, su sitio y cuánto va a la sala. */
  const salida = (x, v) => { const g = nodo('Gain', { gain: v }); g.connect(a(x.lado || 0)); if (x.sala) { const s = nodo('Gain', { gain: x.sala }); g.connect(s).connect(enSala()); } return g; };
  const curva = (p, t, puntos) => { p.setValueAtTime(puntos[0][1], t + puntos[0][0]); for (const [dt, v] of puntos.slice(1)) p.linearRampToValueAtTime(v, t + dt); };
  function osciladores(t, d, hz, tipo, desafina, destino) { for (const c of desafina) { const o = nodo('Oscillator', { type: tipo, frequency: hz, detune: c }); o.connect(destino); o.start(t); o.stop(t + d); } }
  // Las guitarras comparten amplificador: una distorsión por lado y la caja que quita el zumbido.
  const amplis = new Map(); const ampli = (id, lado, empuje, corta) => { if (!amplis.has(id)) { const entra = nodo('Gain', { gain: empuje }), n = 2049, c = new Float32Array(n); for (let k = 0; k < n; k++) { const x = (k / (n - 1)) * 2 - 1; c[k] = Math.tanh(3.2 * x + 0.25 * x * x); } const lija = nodo('WaveShaper', { curve: c, oversample: '4x' }), grave = nodo('BiquadFilter', { type: 'highpass', frequency: 88 }), cuerpo = nodo('BiquadFilter', { type: 'peaking', frequency: 1500, Q: 0.8, gain: 4 }), caja1 = nodo('BiquadFilter', { type: 'lowpass', frequency: corta, Q: 0.6 }), caja2 = nodo('BiquadFilter', { type: 'lowpass', frequency: corta * 1.15, Q: 0.6 }), g = nodo('Gain', { gain: 0.5 }); entra.connect(lija).connect(grave).connect(cuerpo).connect(caja1).connect(caja2).connect(g).connect(a(lado)); amplis.set(id, { entra, g }); } return amplis.get(id); };

  /** Un golpe afinado: varias ondas que se apagan a distinto paso. [cuántas veces la nota, fuerza, segundos] */
  const parciales = (x, t, lista) => { for (const [k, v, s] of lista) { if (x.n * k > m * 0.45) continue; const g = salida(x, 0), o = nodo('Oscillator', { type: 'sine', frequency: x.n * k }); curva(g.gain, t, [[0, 0], [0.004, x.v * v], [s * 0.3, x.v * v * 0.32], [s, 0]]); o.connect(g); o.start(t); o.stop(t + s); } };
  const TOCA = {
    piano(x, t, d) { const b = guardado(`p${Math.round(x.n * 10)}:${x.d}`, () => { const S = Math.min(3.2, d + 1), una = cuerda(m, x.n * 0.9994, S, { brillo: 0.24, apaga: 2.6, semilla: 17 }), dos = cuerda(m, x.n * 1.0006, S, { brillo: 0.2, apaga: 3, semilla: 53 }); return una.map((v, k) => (v + dos[k]) * 0.5); }), g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.006, x.v], [d, x.v * 0.75], [d + 0.35, 0]]); suena(b, t, g); },
    marimba(x, t) { parciales(x, t, [[1, 0.7, 0.75], [3.93, 0.22, 0.16], [9.2, 0.07, 0.05]]); },
    cristal(x, t, d) { parciales(x, t, [[1, 0.42, d + 1.1], [2.003, 0.16, d * 0.8 + 0.6], [3.01, 0.08, 0.5], [5.4, 0.05, 0.18]]); },
    campana(x, t, d) { parciales(x, t, [[0.5, 0.3, d * 0.62 + 0.6], [1, 0.4, d * 0.5 + 0.6], [1.19, 0.26, d * 0.4 + 0.4], [1.5, 0.16, d * 0.3 + 0.4], [2, 0.22, d * 0.25 + 0.4], [2.74, 0.12, 0.9], [4.1, 0.06, 0.4]]); },
    fuelle(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 2100, Q: 0.7 }), g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.09, x.v * 0.22], [d * 0.6, x.v * 0.26], [Math.max(0.12, d - 0.05), x.v * 0.18], [d + 0.05, 0]]); f.connect(g); osciladores(t, d + 0.06, x.n, 'square', [-6, 7], f); osciladores(t, d + 0.06, x.n * 2, 'sawtooth', [3], f); },
    cuerda(x, t, d) { const b = guardado(`c${Math.round(x.n * 10)}:${x.d}`, () => cuerda(m, x.n, Math.min(3.4, d + 0.8), { brillo: 0.42, apaga: 3.4 })), g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.003, x.v], [d, x.v * 0.8], [d + 0.7, 0]]); suena(b, t, g); },
    electrica(x, t) {
      const d = x.d * pulso, b = guardado(`e${Math.round(x.n * 10)}:${x.tapada}:${x.toma}:${x.d}`, () => { const S = Math.max(d + 0.05, 0.16), suma = new Float32Array(Math.ceil(S * m) + 1); [1, 1.4983, 2].forEach((k, j) => cuerda(m, x.n * k * (x.toma === 1 ? 1.0009 : 0.9991), S, { brillo: x.tapada ? 0.3 : 0.7, apaga: x.tapada ? 0.32 : 4, semilla: x.toma * 31 + j }).forEach((v, k2) => { suma[k2] += v * [0.5, 0.42, 0.3][j]; })); return suma; });
      const g = nodo('Gain', { gain: 0 }), tt = t + (x.toma === 2 ? 0.009 : 0); curva(g.gain, tt, [[0, x.v], [Math.max(0.02, d - 0.012), x.v * 0.9], [d, 0]]); g.connect(ampli(`e${x.toma}`, x.lado, 3.2, 4300).entra); suena(b, tt, g);
    },
    solista(x, t, d) {
      const A = ampli('s', 0.1, 2.2, 5200); if (!A.eco) { A.eco = true; const e = nodo('Delay', { delayTime: pulso * 0.75 }), r = nodo('Gain', { gain: 0.32 }), lo = nodo('Gain', { gain: 0.35 }); A.g.connect(e); e.connect(r).connect(e); e.connect(lo).connect(a(-0.4)); const s = nodo('Gain', { gain: x.sala || 0 }); A.g.connect(s).connect(enSala()); }
      const g = nodo('Gain', { gain: 0 }); curva(g.gain, t, [[0, 0], [0.012, x.v], [Math.max(0.03, d - 0.03), x.v * 0.75], [d, 0]]); g.connect(A.entra);
      const v = nodo('Oscillator', { type: 'sine', frequency: 5.6 }), hondo = nodo('Gain', { gain: 0 }); curva(hondo.gain, t, [[0, 0], [Math.min(0.35, d * 0.6), 0], [Math.min(0.6, d), 16]]); v.connect(hondo); v.start(t); v.stop(t + d);
      for (const [hz, w] of [[x.n, 0.5], [x.dos, 0.28]]) { const o = nodo('Oscillator', { type: 'sawtooth' }), og = nodo('Gain', { gain: w }); curva(o.frequency, t, [[0, hz * 0.972], [0.05, hz]]); hondo.connect(o.detune); o.connect(og).connect(g); o.start(t); o.stop(t + d); }
    },
    bajo(x, t) { const d = x.d * pulso + 0.02, f = nodo('BiquadFilter', { type: 'lowpass', frequency: 900, Q: 3 }), g = salida(x, 0); curva(f.frequency, t, [[0, 1500], [0.09, 520], [d, 320]]); curva(g.gain, t, [[0, 0], [0.006, x.v * 0.5], [Math.max(0.03, d - 0.02), x.v * 0.4], [d, 0]]); f.connect(g); osciladores(t, d, x.n, 'sawtooth', [-6, 6], f); const s = nodo('Gain', { gain: 1.1 }); s.connect(g); osciladores(t, d, x.n / (x.n > 80 ? 2 : 1), 'sine', [0], s); },
    neon(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 1000, Q: 7 }), g = salida(x, 0), alto = 500 + 4200 * x.brillo; curva(f.frequency, t, [[0, alto], [d, 350 + alto * 0.15]]); curva(g.gain, t, [[0, 0], [0.004, x.v * 0.35], [d, 0]]); f.connect(g); osciladores(t, d, x.n, 'square', [-5], f); osciladores(t, d, x.n, 'sawtooth', [7], f); },
    colchon(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 500, Q: 0.4 }), g = salida({ ...x, sala: 0.5 }, 0); curva(f.frequency, t, [[0, 380], [d * 0.45, 1250], [d, 420]]); curva(g.gain, t, [[0, 0], [d * 0.28, x.v * 0.16], [d * 0.75, x.v * 0.15], [d + 0.9, 0]]); f.connect(g); osciladores(t, d + 0.95, x.n, 'sawtooth', [-9, 1, 8], f); },
    gota(x, t, d) { const g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.008, x.v * 0.5], [d, 0]]); osciladores(t, d, x.n, 'triangle', [0], g); },
    sub(x, t, d) { const g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.05, x.v], [d, 0]]); osciladores(t, d, x.n, 'sine', [0], g); },
    silbido(x, t, d) { const g = salida(x, 0), v = nodo('Oscillator', { type: 'sine', frequency: 5.2 }), hondo = nodo('Gain', { gain: 14 }), o = nodo('Oscillator', { type: 'sine' }), aire = nodo('BufferSource', { buffer: guardado('aire', () => golpe(m, 2, (_t, r) => r * 0.5)), loop: true }), f = nodo('BiquadFilter', { type: 'bandpass', frequency: x.n, Q: 9 }), ag = nodo('Gain', { gain: 0.22 }); curva(o.frequency, t, [[0, x.n * 0.955], [0.07, x.n]]); curva(g.gain, t, [[0, 0], [0.06, x.v], [Math.max(0.1, d - 0.12), x.v * 0.8], [d, 0]]); v.connect(hondo).connect(o.detune); o.connect(g); aire.connect(f).connect(ag).connect(g); for (const n of [v, o, aire]) { n.start(t); n.stop(t + d); } },
    zumbido(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 160, Q: 4 }), g = salida(x, 0); curva(f.frequency, t, [[0, 130], [d / 2, 420], [d, 130]]); curva(g.gain, t, [[0, 0], [0.4, x.v * 0.6], [d - 0.3, x.v * 0.6], [d, 0]]); f.connect(g); osciladores(t, d, x.n * 2, 'sawtooth', [-11, 10], f); osciladores(t, d, x.n, 'sine', [0], g); },
    coro(x, t, d) { const g = salida(x, 0); curva(g.gain, t, [[0, 0], [0.22, x.v * 0.3], [d - 0.2, x.v * 0.26], [d + 0.2, 0]]); const v = nodo('Oscillator', { type: 'sine', frequency: 4.7 + (x.n % 7) * 0.12 }), hondo = nodo('Gain', { gain: 12 }); v.connect(hondo); v.start(t); v.stop(t + d + 0.2); const formantes = [[680, 6, 1], [1080, 8, 0.7], [2600, 9, 0.28]].map(([hz, Q, k]) => { const f = nodo('BiquadFilter', { type: 'bandpass', frequency: hz, Q }), w = nodo('Gain', { gain: k * 2.4 }); f.connect(w).connect(g); return f; }); for (const c of [-14, -3, 9, 17]) { const o = nodo('Oscillator', { type: 'sawtooth', frequency: x.n, detune: c }); hondo.connect(o.detune); for (const f of formantes) o.connect(f); o.start(t); o.stop(t + d + 0.2); } },
    bocina(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 200, Q: 1.5 }), g = salida(x, 0); curva(f.frequency, t, [[0, 140], [0.18, 1500], [d, 160]]); curva(g.gain, t, [[0, 0], [0.05, x.v * 0.34], [d * 0.6, x.v * 0.26], [d, 0]]); f.connect(g); for (const k of [1, 2, 3]) osciladores(t, d, x.n * k, 'sawtooth', [-12, 4, 13], f); },
    metal(x, t, d) { const f = nodo('BiquadFilter', { type: 'lowpass', frequency: 600, Q: 0.8 }), g = salida(x, 0); curva(f.frequency, t, [[0, 500], [0.07, 3400], [Math.max(0.1, d), 1300]]); curva(g.gain, t, [[0, 0], [0.03, x.v * 0.3], [Math.max(0.06, d - 0.08), x.v * 0.24], [d, 0]]); f.connect(g); osciladores(t, d, x.n, 'sawtooth', [-7, 0, 8], f); },
  };
  let van = 0;
  for (const x of capa.toca()) { if (++van % CADA === 0) await respiro(); const t = x.t * pulso; if (PERCUSION[x.i]) suena(guardado(x.i, () => PERCUSION[x.i](m)), t, salida({ ...x, sala: x.i === 'caja' || x.i === 'timbal' ? 0.12 : 0 }, x.v)); else TOCA[x.i](x, t, x.d * pulso); }
  const todo = await ctx.startRendering(), listo = new AudioBuffer({ length: largo, numberOfChannels: 2, sampleRate: m }), canales = [new Float32Array(largo), new Float32Array(largo)];
  let pico = 0, suma = 0;
  for (const c of [0, 1]) {
    const d = canales[c]; todo.copyFromChannel(d, c); const cola = new Float32Array(todo.length - largo); todo.copyFromChannel(cola, c, largo); for (let k = 0; k < cola.length; k++) d[k] += cola[k];
    for (let de = 0; de < largo; de += TROZO) { await respiro(); const r = medir(d, de, Math.min(largo, de + TROZO)); suma += r.suma; pico = Math.max(pico, r.pico); }
  }
  const media = Math.sqrt(suma / (2 * largo)), g = Math.min(10 ** (capa.nivel / 20) / (media || 1), PICO / (pico || 1));
  for (const c of [0, 1]) { const d = canales[c]; for (let de = 0; de < largo; de += TROZO) { escalar(d, de, Math.min(largo, de + TROZO), g); await respiro(); } listo.copyToChannel(d, c); }
  return listo;
}
function medir(d, de, a) { let suma = 0, pico = 0; for (let k = de; k < a; k++) { const v = d[k]; suma += v * v; if (v > pico) pico = v; else if (-v > pico) pico = -v; } return { suma, pico }; }
function escalar(d, de, a, g) { for (let k = de; k < a; k++) d[k] *= g; }
