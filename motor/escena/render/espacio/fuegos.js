// Lo que brilla en la órbita: disparos, estallidos, plasma, estelas, aros de paso, burbujas de energía y polvo. Se suma a la luz del
// marco sin escribir profundidad. Qué se enciende lo decide destellos.js; aquí solo se pinta.
import { programa, uniformes } from '../../../comun/gl.js';

export const FORMA = Object.freeze({ TRAZO: 0, ANILLO: 1, ESQUIRLA: 2, BOLA: 3, FUEGO: 4, HALO: 5, CHORRO: 6, ARO: 10, ONDA: 11 });
const CABE = '0.36', DATOS = 13, MAXIMO = 900, POLVO = Object.freeze({ alta: 420, media: 260, baja: 120 });

const VS_FUEGO = `#version 300 es
layout(location=0) in vec3 iA; layout(location=1) in vec3 iB; layout(location=2) in vec4 iColor; layout(location=3) in vec3 iDatos;
uniform mat4 uVP; uniform vec3 uOjo; out vec2 vQ; flat out vec4 vColor; flat out vec2 vDatos; flat out float vLargo;
void main(){
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; float tam = iDatos.x; vColor = iColor; vDatos = iDatos.yz;
  if (iDatos.y > 9.5) { // tumbado: iB es hacia dónde mira el aro
    vec3 n = normalize(iB), s = normalize(cross(abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), u = cross(n, s);
    vQ = q; vLargo = 0.0; gl_Position = uVP * vec4(iA + (s * q.x + u * q.y) * tam, 1.0); return;
  }
  vec3 c = (iA + iB) * 0.5, v = normalize(uOjo - c), eje = iB - iA; float largo = length(eje);
  eje = largo > 0.0001 ? eje / largo : normalize(cross(v, vec3(0.0, 1.0, 0.0)));
  tam = min(tam, max(distance(uOjo, c) * ${CABE}, 0.02)); // de cerca, un estallido no llena la pantalla ni tapa a Chispa
  vec3 lado = normalize(cross(v, eje) + vec3(0.00001)); float visto = largo * length(cross(v, eje)); vLargo = largo * 0.5 / tam;
  vQ = vec2(q.x * (1.0 + vLargo), q.y); gl_Position = uVP * vec4(c + eje * q.x * (largo * 0.5 + tam) + lado * q.y * tam, 1.0);
}`;
const FS_FUEGO = `#version 300 es
precision highp float;
in vec2 vQ; flat in vec4 vColor; flat in vec2 vDatos; flat in float vLargo; uniform float uT, uCalma; out vec4 o;
float az(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vr(vec2 p){ vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f); return mix(mix(az(i), az(i + vec2(1, 0)), u.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), u.x), u.y); }
float nube(vec2 p){ return vr(p) * 0.55 + vr(p * 2.3 + 5.1) * 0.28 + vr(p * 5.1 - 3.7) * 0.17; }
void main(){
  float forma = vDatos.x, dato = vDatos.y, a = vColor.a, t = uT * (1.0 - uCalma); vec3 c = vColor.rgb;
  float d = length(vec2(max(abs(vQ.x) - vLargo, 0.0), vQ.y)); if (forma < 9.5 && d >= 1.0) discard; float fin = 1.0 - d;
  if (forma < 0.5) { // trazo: la cabeza va delante; dato, cuánto se apaga la cola
    float k = clamp((vQ.x + 1.0 + vLargo) / (2.0 + 2.0 * vLargo), 0.0, 1.0), cola = 1.0 - k * dato;
    float halo = exp(-d * d * 5.0) * fin, nucleo = smoothstep(0.40, 0.06, d); o = vec4((c * halo * 0.9 + mix(c, vec3(1.0), 0.72) * nucleo * 2.6) * a * cola * cola, 0.0);
  } else if (forma < 1.5) { o = vec4(c * exp(-pow((d - 0.80) * 13.0, 2.0)) * a * 1.8, 0.0);
  } else if (forma < 2.5) { if (abs(vQ.x) + abs(vQ.y) * 1.7 > 0.95) discard; o = vec4(c * (0.55 + 0.45 * vQ.y), 1.0) * a;
  } else if (forma < 3.5) { // plasma: núcleo blanco y filamentos que giran
    float g = atan(vQ.y, vQ.x), n = nube(vec2(g * 2.2 + dato, d * 3.0 - t * 2.4)) + nube(vQ * 3.0 + vec2(t * 0.9, -t * 0.7)) * 0.6; float r = d * (1.25 - 0.5 * n);
    o = vec4((mix(c, vec3(1.0), 0.85) * exp(-r * r * 26.0) * 9.0 + c * exp(-r * r * 6.5) * 2.4 + c * smoothstep(0.25, 0.9, n) * exp(-d * 3.6) * 1.6) * a * smoothstep(1.0, 0.75, d), 0.0);
  } else if (forma < 4.5) { // estallido: dato va de 0 a 1; empieza blanco, se vuelve fuego y acaba en humo fino
    float s = c.r * 7.0 + c.g * 3.0, n = nube(vQ * 2.6 + s) * 1.25 + nube(vQ * 6.0 - s - dato) * 0.35, abre = 0.30 + 0.70 * sqrt(dato), cuerpo = smoothstep(abre, abre - 0.42, d + (n - 0.8) * 0.62), calor = clamp(cuerpo * (1.45 - dato * 1.55) + (n - 0.8) * 0.5, 0.0, 1.4);
    vec3 fuego = c * calor * calor * 3.6 + vec3(1.0, 0.92, 0.72) * pow(max(calor - 0.42, 0.0), 2.0) * 9.0 * (1.0 - dato); float humo = cuerpo * smoothstep(0.18, 0.6, dato) * (1.0 - dato) * 0.75;
    o = vec4(fuego * a * (1.0 - dato * dato) * smoothstep(1.0, 0.8, d) + vec3(0.020, 0.018, 0.022) * humo * a, humo * a);
  } else if (forma < 5.5) { o = vec4(c * a * (exp(-d * d * 7.0) + 0.35 * exp(-d * 3.4)) * fin, 0.0);
  } else if (forma < 6.5) { // chorro de un motor: nace blanco en la tobera, se afila y se deshace. dato: cuánto se le marcan los nudos del impulso
    float s = (vQ.x + vLargo) / max(2.0 * vLargo, 0.001), k = clamp(s, 0.0, 1.0), y = abs(vQ.y), n = nube(vec2(k * 5.0 - t * 11.0, vQ.y * 2.2 + c.g * 7.0)), w = 0.50 * pow(1.0 - k, 0.55) * (0.82 + 0.36 * n) + 0.05, atras = s < 0.0 ? exp(-s * s * 90.0) : 1.0;
    float fuera = exp(-y * y / (w * w)), dentro = exp(-y * y / (w * w * 0.16)), nudos = pow(0.5 + 0.5 * cos(k * 25.0), 4.0) * (1.0 - k) * dato, queda = pow(1.0 - k, 1.5);
    o = vec4((c * fuera * queda * (0.55 + 0.75 * n) + mix(c, vec3(1.0), 0.78) * dentro * (queda * queda * 2.1 + nudos * 2.4)) * a * atras * fin / max(fin, 0.25), 0.0);
  } else if (forma < 10.5) { // aro de paso: una línea fina, muescas que giran y, si dato > 0, el arco ya hecho
    d = length(vQ); if (d >= 1.0) discard; float g = atan(vQ.y, vQ.x), w = max(fwidth(d), 0.0012), linea = smoothstep(w * 1.6 + 0.010, w * 0.4, abs(d - 0.90)), giro = fract(g / 6.2831853 * 3.0 + t * 0.10), arco = smoothstep(0.02, 0.05, giro) * smoothstep(0.62, 0.59, giro);
    float grueso = smoothstep(w * 1.6 + 0.026, w * 0.4 + 0.006, abs(d - 0.955)) * arco, hecho = dato > 0.0 ? smoothstep(w * 1.6 + 0.040, w * 0.4 + 0.012, abs(d - 0.90)) * step(fract(0.25 - g / 6.2831853), dato) : 0.0;
    float muesca = smoothstep(w * 1.6 + 0.045, w + 0.012, abs(d - 0.86)) * smoothstep(0.10, 0.07, abs(fract(g / 6.2831853 * 24.0) - 0.5)); o = vec4(c * a * (linea * 1.1 + grueso * 1.7 + hecho * 3.2 + muesca * 0.55 + 0.045 * smoothstep(0.90, 0.35, d)), 0.0);
  } else { d = length(vQ); if (d >= 1.0) discard; o = vec4(c * a * (smoothstep(0.90, 0.985, d) * smoothstep(1.0, 0.985, d) * 2.0 + 0.10 * smoothstep(0.2, 1.0, d)), 0.0); } // onda que se abre
}`;
// Burbuja de energía: malla de hexágonos que solo se nota de canto y donde la golpean. Dos caras: la de detrás se pinta primero.
const VS_BURBUJA = `#version 300 es
uniform mat4 uVP; uniform vec3 uOjo; uniform vec4 uEsfera; uniform float uCara; out vec3 vP;
void main(){
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vec3 w = uOjo - uEsfera.xyz; float l = length(w); w /= l; vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), w)), u = cross(w, s); float r = uEsfera.w, plano = r * uCara, ancho = r * 1.03 * (l - plano) / sqrt(max(l * l - r * r, 0.0001));
  vP = uEsfera.xyz + w * plano + (s * q.x + u * q.y) * ancho; gl_Position = uVP * vec4(vP, 1.0);
}`;
const FS_BURBUJA = `#version 300 es
precision highp float;
in vec3 vP; out vec4 o; uniform vec3 uOjo, uColor; uniform vec4 uEsfera, uGolpe, uArco; uniform float uCara, uT, uFuerza, uCalma;
float hexa(vec2 p){ p *= vec2(1.0, 1.1547); vec2 a = mod(p, vec2(1.0, 2.0)) - vec2(0.5, 1.0), b = mod(p - vec2(0.5, 1.0), vec2(1.0, 2.0)) - vec2(0.5, 1.0); a.y *= 0.8660; b.y *= 0.8660; vec2 h = abs(dot(a, a) < dot(b, b) ? a : b); return 0.5 - max(h.x, dot(h, vec2(0.5, 0.8660))); }
void main(){
  vec3 d = normalize(vP - uOjo), q = uOjo - uEsfera.xyz; float b = dot(q, d), h = b * b - dot(q, q) + uEsfera.w * uEsfera.w; if (h < 0.0) discard;
  vec3 n = (q + d * (-b - sqrt(h) * uCara)) / uEsfera.w; float canto = 1.0 - abs(dot(n, d)), borde = pow(canto, 3.2), t = uT * (1.0 - uCalma);
  vec3 a = abs(n); vec2 p = a.y > a.x && a.y > a.z ? n.xz : a.x > a.z ? n.zy : n.xy; float e = hexa(p * 5.5), w = fwidth(e), linea = smoothstep(0.055 + w, 0.012, e);
  float corre = 0.5 + 0.5 * sin(n.y * 7.0 - t * 1.6 + n.x * 3.0), malla = linea * (0.10 + 0.55 * borde) * (0.45 + 0.55 * corre), lejos = acos(clamp(dot(n, normalize(uGolpe.xyz + 1e-4)), -1.0, 1.0)), onda = 0.0;
  if (uGolpe.w > 0.0) { float k = 1.0 - uGolpe.w; onda = exp(-pow((lejos - k * 2.6) * 5.0, 2.0)) * uGolpe.w * (0.5 + 1.6 * linea) + exp(-lejos * lejos * 9.0) * uGolpe.w * uGolpe.w * 1.5; }
  if (uArco.w > -0.999) { // solo cubre hacia un lado: por ahí se ve la malla y donde acaba, una línea; el resto, apenas el canto. Por el centro se ve la nave
    float hacia = dot(n, uArco.xyz) - uArco.w, cubre = smoothstep(-0.10, 0.16, hacia); borde *= 0.25 + 0.55 * cubre; malla *= 0.10 + 0.95 * cubre; borde += 0.30 * exp(-hacia * hacia * 900.0);
  }
  o = vec4(uColor * uFuerza * (borde * 1.05 + malla + onda * 2.2 + 0.012) * (uCara > 0.0 ? 1.0 : 0.35), 0.0);
}`;
// Polvo: motas fijas en el espacio que se repiten alrededor de la cámara. Al volar se estiran: dan la velocidad.
const LADO_POLVO = 15;
const VS_POLVO = `#version 300 es
uniform mat4 uVP; uniform vec3 uOjo, uVel; uniform float uPix; out vec2 vQ; flat out float vLuz;
float az(float n){ return fract(sin(n * 127.1 + 11.7) * 43758.5453); }
void main(){
  float i = float(gl_InstanceID); const float L = ${LADO_POLVO.toFixed(1)}; vec3 b = vec3(az(i), az(i + 700.0), az(i + 1400.0)) * L, p = uOjo + mod(b - uOjo, L) - L * 0.5, v = uOjo - p; float lejos = length(v); v /= lejos;
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0; vec3 eje = uVel * 0.030; float l = length(eje); vec3 rumbo = l > 0.004 ? eje / l : normalize(cross(v, vec3(0.0, 1.0, 0.0))); vec3 lado = normalize(cross(v, rumbo) + 1e-5);
  float tam = max((0.0035 + 0.0055 * az(i + 2100.0)), uPix * lejos * 0.75); vLuz = smoothstep(0.7, 2.2, lejos) * smoothstep(L * 0.5, L * 0.28, lejos) * (0.25 + 0.75 * az(i + 2800.0)) * min(1.0, 0.0075 / tam + 0.25) / (1.0 + l * 9.0);
  vQ = q; gl_Position = uVP * vec4(p + rumbo * q.x * (tam + l * 0.5) + lado * q.y * tam, 1.0);
}`;
const FS_POLVO = `#version 300 es
precision mediump float;
in vec2 vQ; flat in float vLuz; out vec4 o; uniform vec3 uColor;
void main(){ float d = length(vQ); o = vec4(uColor * vLuz * smoothstep(1.0, 0.1, d), 0.0); }`;
export const fuentesFuegos = () => [[VS_FUEGO, FS_FUEGO], [VS_BURBUJA, FS_BURBUJA], [VS_POLVO, FS_POLVO]];

/** Lista de formas para un cuadro. Los colores van en luz: por encima de 1 deslumbran. */
export function crearPincel() {
  const datos = new Float32Array(MAXIMO * DATOS); let n = 0;
  const pon = (forma, a, b, c, alfa, tam, dato = 0) => { if (n >= MAXIMO || alfa <= 0 || tam <= 0) return; const p = n * DATOS; for (let i = 0; i < 3; i++) { datos[p + i] = a[i]; datos[p + 3 + i] = b[i]; datos[p + 6 + i] = c[i]; } datos[p + 9] = alfa; datos[p + 10] = tam; datos[p + 11] = forma; datos[p + 12] = dato; n++; };
  return {
    datos, cuantas: () => n, limpiar() { n = 0; },
    trazo: (a, b, color, alfa, tam, cola = 0) => pon(FORMA.TRAZO, a, b, color, alfa, tam, cola), anillo: (p, color, alfa, r) => pon(FORMA.ANILLO, p, p, color, alfa, r), esquirla: (a, b, color, alfa, tam) => pon(FORMA.ESQUIRLA, a, b, color, alfa, tam),
    bola: (p, color, alfa, r, semilla = 0) => pon(FORMA.BOLA, p, p, color, alfa, r, semilla), fuego: (p, color, alfa, r, vida) => pon(FORMA.FUEGO, p, p, color, alfa, r, vida), chorro: (a, b, color, alfa, tam, nudos = 0) => pon(FORMA.CHORRO, a, b, color, alfa, tam, nudos), halo: (p, color, alfa, r) => pon(FORMA.HALO, p, p, color, alfa, r),
    aro: (p, hacia, color, alfa, r, hecho = 0) => pon(FORMA.ARO, p, hacia, color, alfa, r, hecho), onda: (p, hacia, color, alfa, r) => pon(FORMA.ONDA, p, hacia, color, alfa, r),
  };
}

export function crearFuegos(gl, calidad = 'alta') {
  const P = { fuego: programa(gl, VS_FUEGO, FS_FUEGO, 'fuegos'), burbuja: programa(gl, VS_BURBUJA, FS_BURBUJA, 'burbuja'), polvo: programa(gl, VS_POLVO, FS_POLVO, 'polvo') };
  const vacio = gl.createVertexArray(), vao = gl.createVertexArray(), memoria = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, memoria); gl.bufferData(gl.ARRAY_BUFFER, MAXIMO * DATOS * 4, gl.DYNAMIC_DRAW);
  [[3, 0], [3, 3], [4, 6], [3, 10]].forEach(([k, desde], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, DATOS * 4, desde * 4); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
  return {
    /** Con el marco puesto y su profundidad ya escrita. `burbujas`: [{ pos, radio, color, fuerza, golpe: [x, y, z, vida] }]. `velocidad`: la de la cámara. */
    dibujar(pincel, { camara, t, calma, burbujas = [], velocidad = [0, 0, 0], polvo = [0.55, 0.62, 0.75], alto }) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE);
      const comunes = { uVP: camara.vp, uOjo: camara.ojo, uT: t, uCalma: calma };
      gl.useProgram(P.polvo.p); gl.bindVertexArray(vacio); uniformes(gl, P.polvo, { ...comunes, uVel: calma ? [0, 0, 0] : velocidad, uColor: polvo, uPix: 1 / (camara.proy[5] * alto) }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, POLVO[calidad] || POLVO.media);
      if (burbujas.length) { gl.useProgram(P.burbuja.p); for (const cara of [-1, 1]) for (const b of burbujas) { uniformes(gl, P.burbuja, { ...comunes, uEsfera: [...b.pos, b.radio], uColor: b.color, uFuerza: b.fuerza, uGolpe: b.golpe || [0, 0, 1, 0], uArco: b.arco || [0, 0, 1, -1], uCara: cara }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      const n = pincel.cuantas();
      if (n) { gl.useProgram(P.fuego.p); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, memoria); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pincel.datos, 0, n * DATOS); uniformes(gl, P.fuego, comunes); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
      gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    },
    liberar() { for (const p of Object.values(P)) gl.deleteProgram(p.p); gl.deleteBuffer(memoria); gl.deleteVertexArray(vao); gl.deleteVertexArray(vacio); },
  };
}
