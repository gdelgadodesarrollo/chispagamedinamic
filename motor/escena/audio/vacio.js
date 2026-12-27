// Cómo suena el universo desconocido. Una receta por cosa y por quién: el zumbido de la mira del Verdugo no es el de los motores del Destructor, y las piedras
// del Guardián no cantan como el cristal del Arquitecto. Aquí se dice qué se oye y cómo se fabrica, con los dos ladrillos de sintesis.js: tono y soplo.
const TAU = Math.PI * 2, ESCALA = Object.freeze([0, 2, 4, 7, 9, 12, 14, 16, 19, 21]); // pentatónica: caiga la nota que caiga, no choca
const nota = (base, i) => base * 2 ** (ESCALA[Math.max(0, Math.min(9, i))] / 12);
/** Con qué toca cada uno sus notas. */
const INSTRUMENTO = Object.freeze({
  PIEDRA: ({ tono, soplo }, d, t, k, i) => { const f = nota(98, i); tono(d, t, f, 1.7, 'sine', 0.55 * k); tono(d, t, f * 2.76, 0.7, 'sine', 0.12 * k); soplo(d, t, 0.05, 'lowpass', 500, 0.7 * k); },
  CRISTAL: ({ tono }, d, t, k, i) => { const f = nota(523.25, i); tono(d, t, f, 1.3, 'sine', 0.22 * k); tono(d, t, f * 2.41, 0.8, 'sine', 0.08 * k); tono(d, t + 0.01, f * 5.1, 0.25, 'sine', 0.05 * k); },
  HELICE: ({ tono }, d, t, k, i) => { const f = nota(330, i); tono(d, t, f * 0.98, 0.9, 'triangle', 0.22 * k, f * 1.01); tono(d, t + 0.09, f * 1.5, 0.7, 'sine', 0.10 * k); },
  ORO: ({ tono }, d, t, k, i) => { const f = nota(392, i); for (const [m, a] of [[1, 0.24], [2, 0.14], [3.01, 0.10], [4.2, 0.05]]) tono(d, t, f * m, 1.6 / m, 'sine', a * k); },
  AIRE: ({ tono, soplo }, d, t, k, i) => { const f = nota(196, i); soplo(d, t, 0.8, 'bandpass', f * 4, 0.5 * k, 18); tono(d, t, f, 0.8, 'sine', 0.25 * k); },
});
const TOCA = Object.freeze({ GUARDIAN: 'PIEDRA', ARQUITECTO: 'CRISTAL', AZUL: 'HELICE', VIOLETA: 'HELICE', DORADO: 'ORO', GUSANO: 'AIRE', TORMENTA: 'AIRE', CRIATURA: 'AIRE' }), DE_SERIE = 'CRISTAL';

/** `nombre`: [fuerza, lo que importa oírlo, si sale de su sitio, receta]. */
const VOCES = Object.freeze({
  'llamarada': [0.8, 4, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 1.1, 'lowpass', 520, 0.9 * k, 0.7); soplo(d, t + 0.05, 0.6, 'bandpass', 1700, 0.35 * k, 1.2); tono(d, t, 58, 0.9, 'sawtooth', 0.35 * k, 96); }],
  'descarga': [0.75, 4, true, ({ tono, soplo }, d, t, k) => { for (let i = 0; i < 6; i++) soplo(d, t + i * 0.045 + (i % 2) * 0.02, 0.03, 'highpass', 2600 + (i * 911) % 2400, 0.6 * k, 2); tono(d, t, 1900, 0.35, 'sawtooth', 0.16 * k, 90); }],
  'descarga:DEPREDADOR': [0.8, 5, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 44, 0.8, 'sine', 1.0 * k, 88); soplo(d, t, 0.5, 'bandpass', 300, 0.8 * k, 2.5); for (let i = 0; i < 4; i++) tono(d, t + i * 0.07, 210 - i * 28, 0.12, 'sawtooth', 0.22 * k, 80); }],
  'salto': [0.8, 5, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 220, 0.42, 'sine', 0.5 * k, 3300); soplo(d, t + 0.36, 0.05, 'highpass', 1800, 1.0 * k); tono(d, t + 0.40, 60, 0.7, 'sine', 0.9 * k, 28); }],
  'bobina': [0.65, 4, true, ({ tono }, d, t, k) => { tono(d, t, 140, 1.25, 'sawtooth', 0.16 * k, 1240); tono(d, t, 142.5, 1.25, 'sawtooth', 0.14 * k, 1275); tono(d, t + 0.9, 2480, 0.4, 'sine', 0.12 * k, 2900); }],
  'bobina:GEMELOS': [0.7, 4, true, ({ tono }, d, t, k) => { for (const f of [185, 277]) { tono(d, t, f, 1.0, 'triangle', 0.28 * k, f * 2); tono(d, t + 0.5, f * 2, 0.6, 'sine', 0.16 * k); } }],
  'bobina:GUARDIAN': [0.75, 4, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 52, 1.6, 'triangle', 0.8 * k, 78); soplo(d, t, 1.4, 'lowpass', 260, 0.8 * k, 1.5); for (let i = 0; i < 5; i++) soplo(d, t + i * 0.24, 0.07, 'bandpass', 700, 0.4 * k, 6); }],
  'zumbido': [0.6, 3, true, ({ tono }, d, t, k) => { tono(d, t, 120, 0.7, 'sawtooth', 0.2 * k, 150); tono(d, t, 121.7, 0.7, 'sawtooth', 0.2 * k, 152); }],
  'zumbido:VERDUGO': [0.7, 5, true, ({ tono }, d, t, k) => { tono(d, t, 640, 0.34, 'square', 0.12 * k, 760); tono(d, t, 80, 0.34, 'sine', 0.7 * k); }],
  'zumbido:DESTRUCTOR': [0.95, 5, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 34, 1.1, 'sine', 1.0 * k, 41); tono(d, t, 68.6, 1.1, 'sawtooth', 0.3 * k, 83); soplo(d, t, 1.0, 'lowpass', 140, 0.8 * k); }],
  'zumbido:ARQUITECTO': [0.6, 3, true, ({ tono }, d, t, k) => { for (const f of [233, 349.6, 524]) tono(d, t, f, 0.9, 'sine', 0.14 * k, f * 1.02); }],
  'zumbido:TORMENTA': [0.8, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.9, 'highpass', 3000, 0.25 * k, 3); tono(d, t, 300, 0.9, 'sawtooth', 0.10 * k, 2100); }],
  'embestida': [0.85, 6, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 90, 0.7, 'sawtooth', 0.5 * k, 240); soplo(d, t, 0.8, 'bandpass', 520, 0.8 * k, 1); }],
  'canon-abierto': [0.7, 6, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.09, 'bandpass', 2100, 0.9 * k, 7); tono(d, t + 0.02, 330, 0.5, 'triangle', 0.32 * k, 247); soplo(d, t + 0.12, 1.2, 'highpass', 3600, 0.32 * k, 1); }],
  'acople': [0.65, 4, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.05, 'bandpass', 900, 0.9 * k, 5); tono(d, t, 165, 0.3, 'triangle', 0.5 * k, 110); tono(d, t + 0.16, 494, 0.5, 'sine', 0.18 * k); }],
  'modulo-escudo': [0.6, 5, true, ({ tono }, d, t, k) => { tono(d, t, 262, 0.7, 'triangle', 0.3 * k, 392); tono(d, t + 0.05, 393, 0.7, 'triangle', 0.2 * k, 588); }],
  'modulo-arma': [0.65, 5, true, ({ tono, soplo }, d, t, k) => { for (const r of [0, 0.12, 0.24]) { soplo(d, t + r, 0.04, 'bandpass', 1500 + r * 3000, 0.8 * k, 8); tono(d, t + r, 220 + r * 500, 0.1, 'square', 0.12 * k); } }],
  'modulo-propulsores': [0.6, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.9, 'bandpass', 1250, 0.6 * k, 1.6); tono(d, t, 170, 0.8, 'sawtooth', 0.14 * k, 520); }],
  'motor-fuera': [0.85, 6, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 330, 2.1, 'sawtooth', 0.3 * k, 32); tono(d, t, 165, 2.1, 'triangle', 0.4 * k, 24); soplo(d, t + 0.2, 1.5, 'lowpass', 420, 0.5 * k); }],
  'pieza': [0.7, 4, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.35, 'bandpass', 2800, 0.35 * k, 9); soplo(d, t + 0.36, 0.05, 'bandpass', 1100, 1.0 * k, 5); tono(d, t + 0.38, 587, 0.8, 'triangle', 0.24 * k); }],
  'foto': [0.45, 2, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.025, 'highpass', 5200, 0.9 * k); soplo(d, t + 0.07, 0.03, 'highpass', 3400, 0.7 * k); tono(d, t + 0.10, 1760, 0.18, 'sine', 0.10 * k); }],
  'pulso': [0.6, 5, true, ({ tono }, d, t, k) => { tono(d, t, 294, 0.30, 'sine', 0.5 * k); tono(d, t, 588, 0.18, 'sine', 0.16 * k); }],
  'pulso-propio': [0.45, 3, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 740, 0.14, 'triangle', 0.3 * k); soplo(d, t, 0.03, 'highpass', 4400, 0.4 * k); }],
  'pulso-verde': [0.55, 4, true, ({ tono }, d, t, k) => { for (const r of [0, 0.03]) tono(d, t + r, 415 + r * 900, 0.42, 'sine', 0.4 * k); tono(d, t, 208, 0.5, 'triangle', 0.18 * k); }],
  'pulso-azul': [0.5, 4, true, ({ tono }, d, t, k) => { tono(d, t, 494, 0.24, 'sine', 0.36 * k, 740); tono(d, t + 0.05, 740, 0.24, 'sine', 0.2 * k, 494); }],
  'pulso-violeta': [0.5, 4, true, ({ tono }, d, t, k) => { tono(d, t, 156, 1.2, 'triangle', 0.45 * k, 233); tono(d, t + 0.2, 466, 0.9, 'sine', 0.08 * k); }],
  'pulso-dorado': [0.45, 4, true, ({ tono }, d, t, k) => { tono(d, t, 1175, 0.5, 'sine', 0.24 * k); tono(d, t, 2960, 0.22, 'sine', 0.12 * k); }],
  'pulso-rojo': [0.65, 6, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 233, 0.16, 'sawtooth', 0.34 * k, 311); soplo(d, t, 0.12, 'bandpass', 2400, 0.5 * k, 4); }],
  'pulso-negro': [0.7, 4, true, ({ tono }, d, t, k) => { tono(d, t, 41, 1.9, 'sine', 1.0 * k, 36); tono(d, t + 0.9, 39, 1.2, 'sine', 0.7 * k, 30); }],
  'hecho': [0.5, 3, false, ({ tono }, d, t, k) => { tono(d, t, 659, 0.22, 'triangle', 0.26 * k); tono(d, t + 0.11, 988, 0.5, 'sine', 0.22 * k); }],
  'rompe': [0.8, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.12, 'lowpass', 1100, 1.0 * k); for (let i = 0; i < 7; i++) soplo(d, t + 0.05 + i * 0.05, 0.05, 'bandpass', 500 + (i * 613) % 1500, 0.45 * k, 4); tono(d, t, 84, 0.4, 'sine', 0.8 * k, 38); }],
  'roca-rota': [0.75, 4, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.06, 'lowpass', 1700, 1.0 * k); tono(d, t, 61, 0.55, 'sine', 0.9 * k, 33); for (let i = 0; i < 9; i++) soplo(d, t + 0.07 + i * i * 0.011, 0.035, 'bandpass', 900 + (i * 787) % 2100, 0.32 * k * (1 - i / 11), 7); }],
  'traga': [0.85, 5, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 150, 0.9, 'sine', 0.9 * k, 38); soplo(d, t, 0.8, 'lowpass', 340, 0.9 * k, 3); for (let i = 0; i < 5; i++) soplo(d, t + 0.5 + i * 0.09, 0.06, 'bandpass', 800 - i * 90, 0.5 * k, 3); }],
  'fase': [0.8, 6, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 110, 1.6, 'triangle', 0.5 * k); tono(d, t + 0.12, 165, 1.5, 'triangle', 0.35 * k); soplo(d, t, 1.0, 'lowpass', 300, 0.5 * k); }],
  'fase:DEVORADOR': [0.9, 6, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 73, 1.9, 'sawtooth', 0.5 * k, 31); soplo(d, t, 1.6, 'bandpass', 260, 1.0 * k, 1.4); soplo(d, t + 0.8, 0.12, 'lowpass', 900, 1.0 * k); }],
  'fase:COSECHADORA': [0.85, 6, false, ({ tono, soplo }, d, t, k) => { for (let i = 0; i < 6; i++) { soplo(d, t + i * 0.16, 0.06, 'bandpass', 640, 0.9 * k, 6); tono(d, t + i * 0.16, 98 + i * 6, 0.14, 'square', 0.16 * k); } tono(d, t + 0.95, 65, 0.9, 'sawtooth', 0.4 * k, 49); }],
  'fase:ECLIPSE': [0.8, 6, false, ({ tono }, d, t, k) => { tono(d, t, 440, 2.4, 'sine', 0.22 * k, 110); tono(d, t, 446, 2.4, 'sine', 0.22 * k, 107); tono(d, t + 0.6, 55, 2.0, 'sine', 0.8 * k); }],
  'fase:ARQUITECTO': [0.75, 6, false, ({ tono }, d, t, k) => { [523, 622, 784, 1047, 1245].forEach((f, i) => tono(d, t + i * 0.08, f, 1.2, 'sine', 0.15 * k)); tono(d, t, 131, 1.6, 'triangle', 0.3 * k); }],
  'fase:GEMELOS': [0.8, 6, false, ({ tono }, d, t, k) => { [[196, 0], [294, 0.18], [196, 0.42], [311, 0.60]].forEach(([f, r]) => { tono(d, t + r, f, 0.6, 'sawtooth', 0.15 * k); tono(d, t + r, f / 2, 0.6, 'sine', 0.35 * k); }); }],
  'fase:GUARDIAN': [0.9, 6, false, ({ tono, soplo }, d, t, k) => { for (const [f, a] of [[65, 0.9], [98, 0.45], [146, 0.25], [262, 0.12]]) tono(d, t, f, 2.6, 'sine', a * k); soplo(d, t, 0.3, 'lowpass', 420, 0.9 * k); }],
  'fase:REINA': [0.8, 6, false, ({ tono }, d, t, k) => { for (let i = 0; i < 9; i++) tono(d, t + i * 0.07, 523 + 90 * Math.sin(i * TAU / 4), 0.09, 'sawtooth', 0.15 * k); tono(d, t + 0.65, 262, 1.1, 'triangle', 0.32 * k, 196); }],
  'fase:DESTRUCTOR': [1, 6, false, ({ tono, soplo }, d, t, k) => { for (const r of [0, 0.55]) { tono(d, t + r, 49, 1.4, 'sawtooth', 0.5 * k); tono(d, t + r, 73.5, 1.4, 'sawtooth', 0.3 * k); } soplo(d, t, 2.0, 'lowpass', 200, 0.8 * k); }],
  'encender': [0.6, 4, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.18, 'bandpass', 1900, 0.4 * k, 2); tono(d, t + 0.1, 196, 1.3, 'sine', 0.4 * k, 392); tono(d, t + 0.25, 784, 1.2, 'sine', 0.12 * k); }],
  'corta': [0.75, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.04, 'highpass', 3000, 1.0 * k); tono(d, t, 1480, 0.5, 'triangle', 0.3 * k, 185); soplo(d, t + 0.05, 0.25, 'bandpass', 900, 0.4 * k, 3); }],
  'canto': [0.65, 3, true, ({ tono }, d, t, k) => { tono(d, t, 147, 1.3, 'sine', 0.55 * k, 220); tono(d, t + 1.0, 220, 1.5, 'sine', 0.5 * k, 123); tono(d, t + 0.1, 441, 1.8, 'sine', 0.08 * k, 330); }],
  'canto:REINA': [0.7, 4, true, ({ tono }, d, t, k) => { for (let i = 0; i < 12; i++) tono(d, t + i * 0.045, 880 + (i % 3) * 140, 0.05, 'square', 0.09 * k); tono(d, t, 330, 0.7, 'sawtooth', 0.12 * k, 415); }],
  // Lo que ayuda a pilotar: el cable que cruje, la tobera que tose por su lado, los tres avisos de un misil y lo que hace cada accesorio.
  'cable-cruje': [0.55, 4, false, ({ tono, soplo }, d, t, k) => { for (let i = 0; i < 4; i++) soplo(d, t + i * i * 0.022, 0.03, 'bandpass', 620 + (i * 347) % 500, 0.7 * k * (1 - i / 6), 9); tono(d, t, 71, 0.26, 'sawtooth', 0.24 * k, 88); }],
  'tobera-tose': [0.5, 3, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.07, 'lowpass', 460, 0.9 * k); soplo(d, t + 0.11, 0.04, 'lowpass', 700, 0.6 * k); tono(d, t, 96, 0.12, 'sawtooth', 0.22 * k, 51); }],
  'misil-busca': [0.45, 5, true, ({ tono }, d, t, k) => { tono(d, t, 520, 0.07, 'sine', 0.35 * k); }],
  'misil-fija': [0.65, 6, true, ({ tono }, d, t, k) => { for (const r of [0, 0.09]) tono(d, t + r, 880, 0.05, 'square', 0.13 * k); }],
  'misil-cerca': [0.85, 6, true, ({ tono }, d, t, k) => { tono(d, t, 1320, 0.09, 'square', 0.16 * k, 1500); tono(d, t, 660, 0.09, 'sawtooth', 0.12 * k); }],
  'arpon': [0.7, 4, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.05, 'highpass', 1500, 1.0 * k); tono(d, t, 310, 0.22, 'triangle', 0.4 * k, 120); soplo(d, t + 0.05, 0.3, 'bandpass', 3200, 0.3 * k, 7); }],
  'clava': [0.75, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.05, 'bandpass', 760, 1.0 * k, 4); tono(d, t, 208, 0.55, 'triangle', 0.4 * k, 196); tono(d, t, 541, 0.3, 'sine', 0.14 * k); }],
  'suelta-cable': [0.55, 4, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 620, 0.28, 'triangle', 0.28 * k, 1240); soplo(d, t, 0.22, 'highpass', 2600, 0.35 * k, 2); }],
  'red': [0.5, 3, false, ({ soplo }, d, t, k) => { for (let i = 0; i < 6; i++) soplo(d, t + i * 0.05, 0.06, 'bandpass', 900 + i * 260, 0.4 * k, 3); }],
  'gel': [0.55, 4, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.5, 'lowpass', 900, 0.5 * k, 4); for (let i = 0; i < 5; i++) tono(d, t + i * 0.08, 180 + (i * 73) % 120, 0.09, 'sine', 0.35 * k, 90); }],
  'sonda': [0.5, 3, false, ({ tono }, d, t, k) => { [784, 988, 1175].forEach((f, i) => tono(d, t + i * 0.07, f, 0.9 - i * 0.15, 'sine', 0.2 * k)); tono(d, t, 196, 0.8, 'triangle', 0.2 * k, 392); }],
  'prisma-abre': [0.55, 5, false, ({ tono }, d, t, k) => { for (const f of [1047, 1319, 1568]) tono(d, t, f, 0.5, 'triangle', 0.11 * k, f * 1.01); }],
  'devuelve': [0.85, 6, true, ({ tono, soplo }, d, t, k) => { tono(d, t, 1760, 0.4, 'triangle', 0.3 * k, 880); tono(d, t, 2637, 0.25, 'sine', 0.16 * k); soplo(d, t, 0.04, 'highpass', 4200, 0.9 * k); tono(d, t + 0.05, 110, 0.3, 'sine', 0.5 * k, 220); }],
  'riel-carga': [0.65, 5, false, ({ tono }, d, t, k) => { tono(d, t, 82, 1.15, 'sawtooth', 0.22 * k, 740); tono(d, t, 123, 1.15, 'triangle', 0.24 * k, 1110); tono(d, t + 1.1, 1480, 0.2, 'sine', 0.2 * k); }],
  // Lo que se contrata en el puerto y lo de las pistas.
  'estrella': [0.5, 4, false, ({ tono }, d, t, k) => { [1568, 2349, 3136].forEach((f, i) => tono(d, t + i * 0.13, f, 1.1, 'sine', 0.13 * k)); tono(d, t, 392, 1.4, 'sine', 0.2 * k); }],
  'negado': [0.45, 3, false, ({ tono }, d, t, k) => { tono(d, t, 277, 0.16, 'triangle', 0.3 * k); tono(d, t + 0.15, 208, 0.3, 'triangle', 0.3 * k, 196); }],
  'grua-lanza': [0.7, 5, true, ({ tono, soplo }, d, t, k) => { for (let i = 0; i < 6; i++) soplo(d, t + i * 0.028, 0.02, 'bandpass', 1300 + i * 240, 0.7 * k, 8); tono(d, t + 0.16, 138, 0.7, 'sawtooth', 0.24 * k, 554); soplo(d, t + 0.16, 0.6, 'bandpass', 1000, 0.4 * k, 2); }],
  'niebla': [0.6, 4, true, ({ soplo, tono }, d, t, k) => { soplo(d, t, 1.9, 'highpass', 4600, 0.36 * k, 0.7); soplo(d, t + 0.1, 1.4, 'bandpass', 720, 0.32 * k, 1); tono(d, t, 987, 0.9, 'sine', 0.05 * k, 494); }],
  'olla': [0.55, 4, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 523, 0.9, 'triangle', 0.26 * k); tono(d, t, 1411, 0.5, 'sine', 0.12 * k); for (let i = 0; i < 6; i++) tono(d, t + 0.35 + i * 0.11, 240 + (i * 97) % 160, 0.08, 'sine', 0.2 * k, 330); soplo(d, t + 0.3, 1.0, 'lowpass', 700, 0.14 * k); }],
  'carril': [0.8, 5, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 55, 1.3, 'sawtooth', 0.36 * k, 220); tono(d, t, 110, 1.3, 'square', 0.07 * k, 440); soplo(d, t + 0.05, 1.1, 'bandpass', 520, 0.55 * k, 1.3); }],
  'foco': [0.4, 3, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.02, 'bandpass', 2600, 0.8 * k, 6); tono(d, t + 0.02, 698, 0.35, 'sine', 0.24 * k, 1047); }],
  'puerta-pasa': [0.5, 3, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.18, 'bandpass', 1700, 0.45 * k, 2.4); tono(d, t, 440 * (1 + k), 0.24, 'triangle', 0.24 * k); }],
  // Las criaturas de a bordo, una sola vez cuando se encuentra algo.
  'amiga:FARO': [0.45, 3, false, ({ tono }, d, t, k) => { tono(d, t, 587, 0.5, 'sine', 0.26 * k, 880); tono(d, t + 0.3, 1175, 0.6, 'sine', 0.12 * k); }],
  'amiga:REMACHE': [0.45, 3, false, ({ soplo, tono }, d, t, k) => { for (let i = 0; i < 7; i++) soplo(d, t + i * 0.035, 0.018, 'bandpass', 2300, 0.6 * k, 9); tono(d, t, 147, 0.28, 'sawtooth', 0.12 * k); }],
  'amiga:NIMBO': [0.45, 3, false, ({ tono }, d, t, k) => { tono(d, t, 523, 0.09, 'triangle', 0.3 * k, 784); tono(d, t + 0.13, 659, 0.16, 'triangle', 0.3 * k, 440); }],
  'amiga:COMETA': [0.45, 3, false, ({ tono, soplo }, d, t, k) => { tono(d, t, 1319, 0.32, 'sine', 0.24 * k, 1976); tono(d, t + 0.24, 1760, 0.3, 'sine', 0.2 * k, 1175); soplo(d, t, 0.3, 'bandpass', 1500, 0.14 * k, 3); }],
  'amiga:TIZON': [0.5, 3, false, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.35, 'lowpass', 640, 0.5 * k); tono(d, t + 0.05, 131, 0.34, 'triangle', 0.4 * k, 98); }],
  'amiga:MIGA': [0.4, 3, false, ({ tono }, d, t, k) => { for (let i = 0; i < 5; i++) tono(d, t + i * 0.05, 2093 + (i % 2) * 260, 0.05, 'sine', 0.16 * k); }],
  'amiga:VELO': [0.5, 3, false, ({ tono }, d, t, k) => { tono(d, t, 174, 0.7, 'sine', 0.45 * k, 220); tono(d, t + 0.1, 349, 0.5, 'sine', 0.12 * k, 330); }],
  'rayo': [0.8, 5, true, ({ tono, soplo }, d, t, k) => { soplo(d, t, 0.05, 'highpass', 1400, 1.0 * k); for (let i = 0; i < 5; i++) soplo(d, t + 0.05 + i * 0.07, 0.06, 'bandpass', 2600 - i * 380, 0.6 * k, 2); tono(d, t + 0.04, 70, 1.3, 'sine', 0.8 * k, 32); }],
});
const enNombre = (clave) => `VACIO_${clave.toUpperCase().replace(/[-:]/g, '_')}`, instrumentos = Object.keys(INSTRUMENTO);
/** Todos los nombres que pueden sonar: los mismos que admite el contrato del audio (contratos.js). */
export const NOMBRES_VACIO = Object.freeze([...Object.keys(VOCES).map(enNombre), ...instrumentos.flatMap((n) => ESCALA.map((_, i) => `VACIO_NOTA_${n}_${i}`))]);
/** Las recetas, hechas con `tono` y `soplo` de la síntesis. */
export function recetasVacio(ladrillos) {
  const r = Object.fromEntries(Object.entries(VOCES).map(([k, v]) => [enNombre(k), (d, t, f) => v[3](ladrillos, d, t, f)])); for (const n of instrumentos) ESCALA.forEach((_, i) => { r[`VACIO_NOTA_${n}_${i}`] = (d, t, f) => INSTRUMENTO[n](ladrillos, d, t, f, i); }); return r;
}
/** Cómo se llama lo que suena según quién lo hace. `fuerza` en una nota dice cuál es: de 0,6 en adelante, una más por cada 0,1. */
export const vozDe = (tipo, familia, fuerza = 1) => (tipo === 'nota' ? `nota:${TOCA[familia] || DE_SERIE}:${Math.max(0, Math.min(9, Math.round((fuerza - 0.6) * 10)))}` : VOCES[`${tipo}:${familia}`] ? `${tipo}:${familia}` : tipo);
/** Lo que necesita sonido-juego.js de un hecho del vacío, o null si no es de aquí. */
export function hechoDelVacio(voz) {
  const n = /^nota:([A-Z]+):(\d)$/.exec(voz); if (n && INSTRUMENTO[n[1]]) return { nombre: `VACIO_NOTA_${n[1]}_${n[2]}`, fuerza: 0.6, importa: 4, enSitio: true }; const v = VOCES[voz]; return v ? { nombre: enNombre(voz), fuerza: v[0], importa: v[1], enSitio: v[2] } : null;
}
export const VOCES_DEL_VACIO = Object.freeze(Object.keys(VOCES));
