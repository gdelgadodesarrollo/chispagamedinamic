// El campo de la colonia: el terreno con sus caminos, la hierba y las flores que mueve el viento, y el mar que llega a la playa.
import { programa, uniformes, dibujarPantalla, textura, marco, VS_PANTALLA } from '../../../comun/gl.js';
import { GLSL_PLANO } from '../espacio/tramas.js';
import { GLSL_DIA, GLSL_DIA_VERTICE, UNIDAD } from './luz-dia.js';
import { GLSL_CAPAS } from './texturas.js';
import { brotarHierba, GLSL_CAMINOS, GLSL_TERRENO, mallaTerreno, MEDIO_MAPA, uniformesMapa } from './terreno.js';

const HIERBA = Object.freeze({ alta: 130000, media: 60000, movil: 42000, ligera: 34000, basica: 16000, baja: 0 }), VERTICES_BRIZNA = 7, POR_BRIZNA = 8, MAPA_LADO = 1024, VER_BRIZNAS = 46;
export const PISADAS_MAX = 12;
const f = (v) => (Number.isInteger(v) ? v.toFixed(1) : String(v));

// Lo que no cambia del suelo, visto desde arriba: distancia al camino, cuánto cielo tapan los edificios, dónde acaba la hierba y manchas.
const FS_MAPA = `#version 300 es
precision highp float;
precision highp int;
in vec2 vUv; out vec4 o; 
${GLSL_TERRENO}
${GLSL_CAMINOS}
${GLSL_PLANO}
float cruce(ivec2 i){ uint h = uint(i.x) * 374761393u + uint(i.y) * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return float(h ^ (h >> 16)) / 4294967296.0; }
float manchas(vec2 p){ vec2 b = floor(p), u = smoothstep(0.0, 1.0, p - b); ivec2 i = ivec2(b); return mix(mix(cruce(i), cruce(i + ivec2(1, 0)), u.x), mix(cruce(i + ivec2(0, 1)), cruce(i + ivec2(1, 1)), u.x), u.y); }
void main(){
  vec2 p = (vUv * 2.0 - 1.0) * MEDIO_MAPA; float d = aCamino(p), falta = costa(p) - length(p) - (manchas(vec2(p.x * 0.9 + 40.0, p.y * 0.9)) - 0.5) * 1.3, m = fb(p * 0.55 + 31.0, 512.0, 5);
  o = vec4(d, 1.0, smoothstep(0.7, 1.9, falta), m);
}`;

const VS_TERRENO = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; uniform mat4 uVP; out vec3 vP, vN;
void main(){ vP = aPos; vN = aNormal; gl_Position = uVP * vec4(aPos, 1.0); }`;
const FS_TERRENO = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vP, vN; out vec4 o; uniform sampler2DArray uCapas, uTramas; uniform sampler2D uMapa; uniform vec4 uPisadas[${PISADAS_MAX}];
${GLSL_DIA}
${GLSL_TERRENO}
${GLSL_CAPAS}
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 gX, gY; float gLado;
// Dos lecturas giradas y mezcladas a manchas: la repetición de la textura no se nota.
vec4 suelta(float n, float e, float m){
#ifdef LIGERO
  return textureLod(uCapas, vec3(vP.xz * e, n), max(0.0, log2(gLado * e))); // una lectura; el nivel se calcula una sola vez por píxel
#endif
  vec2 uv = vP.xz * e; const mat2 G = mat2(0.80, 0.60, -0.60, 0.80); vec4 a = textureGrad(uCapas, vec3(uv, n), gX * e, gY * e), b = textureGrad(uCapas, vec3(G * uv * 0.79 + 0.37, n), G * gX * e * 0.79, G * gY * e * 0.79);
  b.yz = (transpose(G) * (b.yz * 2.0 - 1.0)) * 0.5 + 0.5; return mix(a, b, smoothstep(0.36, 0.64, m));
}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos; vec2 p = vP.xz; gX = dFdx(p); gY = dFdy(p); gLado = max(1e-4, sqrt(length(gX) * length(gY)) * 512.0 * 0.9);
  if (vP.y < -0.02) { // la roca del asteroide: la textura rodea el borde y baja por él
    float a = atan(p.x, p.y); vec2 uv = vec2(a * 9.0, vP.y * 0.62), dx = vec2(length(gX) * 0.45, dFdx(vP.y) * 0.62), dy = vec2(length(gY) * 0.45, dFdy(vP.y) * 0.62); vec4 t = textureGrad(uCapas, vec3(uv, TIERRA), dx, dy), g = textureGrad(uCapas, vec3(uv * 0.31 + 0.4, LOSA), dx * 0.31, dy * 0.31);
    float hondo = smoothstep(0.0, -7.0, vP.y); vec3 c = mix(vec3(0.205, 0.200, 0.290), vec3(0.115, 0.095, 0.205), hondo) * (0.35 + 1.1 * t.r) * (0.55 + 0.9 * g.r), n = normalize(normalize(vN) + vec3(cos(a), 0.0, -sin(a)) * (t.y - 0.5) * 0.9 + vec3(0.0, t.z - 0.5, 0.0) * 0.9);
    c = mix(vec3(0.46, 0.37, 0.25) * (0.5 + t.r), c, smoothstep(-0.10, -0.42, vP.y + (t.r - 0.5) * 0.25)); float veta = smoothstep(0.045, 0.0, abs(g.a - 0.52)) * smoothstep(-0.7, -2.2, vP.y);
    o = vec4(iluminar(vP, n, v, c, 0.0, 0.88, 0.35 + 0.65 * t.a, alSol(vP, normalize(vN))) + vec3(0.10, 0.75, 0.95) * veta * 0.35, 1.0); return;
  }
  vec4 m = textureLod(uMapa, p / (2.0 * MEDIO_MAPA) + 0.5, 0.0); float camino = m.r, verde = m.b, mancha = m.a, r = distance(p, uPlaza.xy); vec3 color, emite = vec3(0.0); vec2 rel; float alto, rug = 0.93;
  vec4 th = suelta(HIERBA, 0.62, mancha), ta = suelta(ARENA, 0.44, mancha), tt = suelta(TIERRA, 0.52, mancha), tl = r < uPlaza.z + 0.03 ? suelta(LOSA, 0.33, 0.0) : vec4(0.5);
  vec3 cHierba = mix(vec3(0.070, 0.165, 0.040), vec3(0.150, 0.255, 0.060), smoothstep(0.25, 0.75, mancha)) * (0.45 + 1.25 * th.r), cArena = mix(vec3(0.60, 0.430, 0.255), vec3(0.74, 0.570, 0.360), mancha) * (ta.r * 1.9), cTierra = vec3(0.275, 0.175, 0.100) * (0.35 + 1.45 * tt.r);
  cHierba = verdeDe(cHierba); float ka = smoothstep(0.62, 0.38, verde + (ta.a - 0.42) * 0.55); color = mix(cHierba, cTierra * 1.15, ka); rel = mix(th.yz * 2.0 - 1.0, tt.yz * 2.0 - 1.0, ka); alto = mix(th.a, 0.4 + 0.6 * tt.a, ka);
  float kt = smoothstep(0.24, 0.06, camino + (tt.a - 0.35) * 0.26 + (mancha - 0.5) * 0.12); color = mix(color, cTierra, kt); rel = mix(rel, tt.yz * 2.0 - 1.0, kt); alto = mix(alto, tt.a, kt);
  // El camino es arena pisada; delante del castillo, una plaza de adoquines con su aro de luz
  float kp = smoothstep(0.05, -0.12, camino + (ta.a - 0.5) * 0.12); vec3 cPiso = cArena * (0.93 + 0.14 * smoothstep(-0.2, -1.0, camino)); vec2 rp = (ta.yz * 2.0 - 1.0) * 0.8; float ap = 0.6 + 0.4 * ta.a, rugp = 0.92;
  if (r < uPlaza.z + 0.03) {
    const float A = 0.30; float k = r / A, anillo = floor(k), n = max(6.0, floor(6.2832 * (anillo + 0.5) * A / 0.42 + 0.5)), g = (atan(p.x - uPlaza.x, p.y - uPlaza.y) / 6.2832 + 0.5) * n + 0.5 * mod(anillo, 2.0), gi = floor(g); vec2 d = vec2((g - gi) * 6.2832 * r / n, (k - anillo) * A), tam = vec2(6.2832 * r / n, A), e = min(d, tam - d); float b = min(e.x, e.y), id = azar(vec2(gi, anillo + 3.0));
    vec2 fuera = (p - uPlaza.xy) / max(r, 0.001), lado = vec2(fuera.y, -fuera.x); float canto = smoothstep(0.005, 0.028, b); bool filo = r > uPlaza.z - A * 1.05; cPiso = (filo ? vec3(0.250, 0.300, 0.420) : mix(vec3(0.360, 0.345, 0.370), vec3(0.500, 0.460, 0.440), id)) * (0.72 + 0.56 * tl.r) * mix(0.40, 1.0, canto);
    rp = (tl.yz * 2.0 - 1.0) * 0.35 + lado * (smoothstep(0.03, 0.0, tam.x - d.x) - smoothstep(0.03, 0.0, d.x)) * 0.75 + fuera * (smoothstep(0.03, 0.0, tam.y - d.y) - smoothstep(0.03, 0.0, d.y)) * 0.75; ap = canto; rugp = filo ? 0.42 : 0.72; kp = 1.0;
    emite += vec3(0.05, 0.75, 0.95) * smoothstep(0.030, 0.012, abs(r - uPlaza.z + A * 1.35)) * 2.2;
  }
  color = mix(color, cPiso, kp); rel = mix(rel, rp, kp); alto = mix(alto, ap, kp); rug = mix(rug, rugp, kp); emite *= kp;
  float pie = verde * (1.0 - kt) * (1.0 - kp) * smoothstep(0.02, 0.30, camino), ao = (0.60 + 0.40 * smoothstep(0.05, 0.62, alto)) * mix(1.0, 0.74, pie);
  for (int i = 0; i < ${PISADAS_MAX}; i++) { vec4 s = uPisadas[i]; if (s.z > 0.0) { vec2 d = p - s.xy; ao *= 1.0 - 0.55 * exp(-dot(d, d) / (s.z * s.z) * 2.1); } }
  vec3 n = normalize(vec3(0.0, 1.0, 0.0) + vec3(rel.x, 0.0, rel.y) * 0.8), c = iluminar(vP, n, v, color, 0.0, rug, ao, alSol(vP, vec3(0.0, 1.0, 0.0)) * mix(1.0, 0.86, pie));
  o = vec4(conBruma(c + emite, -v, lejos), 1.0);
}`;

export const GLSL_VIENTO = `
vec3 viento(vec2 p, float t){ float r = 0.5 + 0.5 * sin(p.x * 0.23 + p.y * 0.17 - t * 0.62), s = sin(p.x * 0.95 + p.y * 0.70 - t * 2.0) * 0.6 + sin(p.x * 2.3 - p.y * 1.9 - t * 3.3) * 0.4; return vec3(0.80, 0.0, 0.60) * (0.07 + 0.20 * r + 0.20 * r * s); }`;
const GLSL_TALLO = `
layout(location=0) in vec4 iA; layout(location=1) in vec4 iB; uniform mat4 uVP; uniform vec4 uPisadas[${PISADAS_MAX}]; uniform sampler2D uMapa;
${GLSL_VIENTO}
// Hacia dónde se dobla: su forma, el viento y quien la pisa.
vec3 empuje(vec2 p, float doblez){
  vec3 e = vec3(sin(iA.w), 0.0, cos(iA.w)) * doblez * 0.75 + viento(p, uT * uViva) * 1.5;
  for (int i = 0; i < ${PISADAS_MAX}; i++) { vec4 s = uPisadas[i]; if (s.z > 0.0) { vec2 d = p - s.xy; float l = length(d), k = smoothstep(s.z * 1.35, s.z * 0.30, l); e += vec3(d.x, 0.0, d.y) / max(l, 0.01) * k * 2.2; } }
  return e;
}
// Donde el suelo ya es arena no crece nada: el reparto va por sorteo y el borde lo pone el mapa.
float brota(vec2 p){ return smoothstep(0.36, 0.72, textureLod(uMapa, p / ${f(2 * MEDIO_MAPA)} + 0.5, 0.0).b); }
vec3 enTallo(vec3 base, vec3 e, float alto, float k){ float l = min(length(e), 2.4); vec3 q = base + e * alto * k * k * 0.62; q.y += alto * k * (1.0 - 0.30 * l * k * 0.62); return q; }`;
const VS_BRIZNA = `#version 300 es
precision highp float; precision highp sampler2DShadow; precision highp sampler2D;
${GLSL_DIA_VERTICE}
${GLSL_TALLO}
uniform float uCrece; out vec3 vP, vN; out float vK; flat out vec2 vTono; out float vSol; out float vCielo;
void main(){
  int i = gl_VertexID; float k = i == 6 ? 1.0 : float(i >> 1) / 3.0 * 0.92, lado = i == 6 ? 0.0 : float(i & 1) * 2.0 - 1.0; vec3 base = vec3(iA.x, 0.0, iA.y); float lejos = distance(uOjo, base), hay = brota(iA.xy), alto = iA.z * hay * uCrece * smoothstep(${f(VER_BRIZNAS)}, ${f(VER_BRIZNAS - 8)}, lejos);
  vec3 e = empuje(iA.xy, iB.z), c = enTallo(base, e, alto, k), a = vec3(cos(iA.w), 0.0, -sin(iA.w)), u = uOjo - base; vec3 cruza = normalize(vec3(u.z, 0.0, -u.x)); a = normalize(mix(a, dot(a, cruza) < 0.0 ? -cruza : cruza, 0.55)); // un poco de cara a quien mira: nunca de canto
  float ancho = iB.y * min(hay * 1.6, 1.0) * (1.0 - k * 0.80) * (1.0 + lejos * 0.085); vP = c + a * lado * ancho; vec3 sube = normalize(e * k * 1.1 + vec3(0.0, 1.0, 0.0)); vN = normalize(mix(normalize(cross(a, sube)) * sign(dot(cross(a, sube), u)), vec3(0.0, 1.0, 0.0), 0.55) + a * lado * 0.35);
  vK = k; vTono = vec2(iB.x, iB.w); vSol = solEn(base + vec3(0.0, alto * 0.6 + 0.03, 0.0)); vCielo = textureLod(uMapa, iA.xy / ${f(2 * MEDIO_MAPA)} + 0.5, 0.0).g; gl_Position = uVP * vec4(vP, 1.0);
}`;
const FS_BRIZNA = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; in float vK, vSol, vCielo; flat in vec2 vTono; out vec4 o;
${GLSL_DIA}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos; vec3 n = normalize(vN); float t = vTono.x;
  vec3 color = mix(mix(vec3(0.060, 0.150, 0.034), vec3(0.090, 0.180, 0.036), t), mix(vec3(0.165, 0.400, 0.080), vec3(0.330, 0.480, 0.100), t * t), vK); color = mix(color, color * vec3(0.62, 1.02, 1.30), smoothstep(0.86, 0.98, t));
  color = verdeDe(color); float ao = (0.26 + 0.74 * vK) * vCielo, nl = max(dot(n, SOL) * 0.7 + 0.3, 0.0) * vSol * mix(1.0, 0.72, uDano), pasa = pow(max(dot(-v, SOL), 0.0), 3.0) * vK * vSol; // a contraluz, la hoja se enciende
  vec3 c = color * (delCielo(n, 8.0) * ao + C_SOL * nl * mix(0.35, 1.0, vK)) + verdeDe(vec3(0.42, 0.56, 0.07)) * C_SOL * pasa * 0.34 + delCielo(reflect(-v, n), 5.0) * 0.035 * vK * ao;
  for (int i = 0; i < 6; i++) { if (i >= uNLuces) break; vec3 l = uLuces[i].xyz - vP; float d2 = dot(l, l); c += color * uColorLuz[i] * uLuces[i].w * ao * 0.7 / (0.12 + d2 * 1.6); }
  o = vec4(conBruma(c, -v, lejos), 1.0);
}`;
const VS_FLOR = `#version 300 es
precision highp float; precision highp sampler2DShadow; precision highp sampler2D;
${GLSL_DIA_VERTICE}
${GLSL_TALLO}
uniform float uCrece; out vec3 vP, vN; out vec2 vQ; flat out float vClase; flat out float vSol;
void main(){
  int i = gl_VertexID, k = i / 6, j = i % 6; vec2 q = j == 0 ? vec2(0.0) : j == 1 || j == 3 ? vec2(-0.42, 0.62) : j == 2 || j == 5 ? vec2(0.42, 0.62) : vec2(0.0, 1.0); float g = (float(k) + iB.x) * 1.2566, hay = brota(iA.xy), tam = (0.030 + 0.016 * iB.x) * hay * uCrece;
  vec3 base = vec3(iA.x, 0.0, iA.y), e = empuje(iA.xy, iB.z), c = enTallo(base, e, iA.z * hay * uCrece, 1.0), y = normalize(e * 0.7 + vec3(0.0, 1.0, 0.0) + normalize(uOjo - base) * 0.45), x = normalize(cross(y, vec3(0.31, 0.1, 0.94))), z = cross(x, y);
  vec3 rumbo = x * sin(g) + z * cos(g), lado = cross(y, rumbo); vP = c + (rumbo * q.y + lado * q.x + y * q.y * 0.35) * tam; vN = normalize(y - rumbo * 0.45); vQ = q; vClase = iB.w; vSol = solEn(c + vec3(0.0, 0.03, 0.0)); gl_Position = uVP * vec4(vP, 1.0);
}`;
const FS_FLOR = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; in vec2 vQ; flat in float vClase, vSol; out vec4 o;
${GLSL_DIA}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos; vec3 n = normalize(vN), petalo = vClase < 1.5 ? vec3(0.92, 0.90, 0.86) : vClase < 2.5 ? vec3(0.95, 0.30, 0.22) : vec3(0.16, 0.72, 0.80), color = mix(vec3(0.95, 0.62, 0.10), petalo * mix(0.72, 1.0, vQ.y), smoothstep(0.16, 0.30, vQ.y));
  float pasa = pow(max(dot(-v, SOL), 0.0), 2.0) * vSol; vec3 c = color * (delCielo(n, 8.0) + C_SOL * vSol * (max(dot(n, SOL), 0.0) * 0.85 + pasa * 0.6)) + (vClase > 2.5 ? vec3(0.02, 0.50, 0.52) * (1.0 - vQ.y) * 1.4 : vec3(0.0)); o = vec4(conBruma(c, -v, lejos), 1.0);
}`;

export const fuentesCampo = () => [[VS_PANTALLA, FS_MAPA], [VS_TERRENO, FS_TERRENO], [VS_BRIZNA, FS_BRIZNA], [VS_FLOR, FS_FLOR]];

export function crearCampo(gl, calidad = 'alta') {
  const P = { mapa: programa(gl, VS_PANTALLA, FS_MAPA, 'campo-mapa'), terreno: programa(gl, VS_TERRENO, FS_TERRENO, 'campo-terreno'), brizna: programa(gl, VS_BRIZNA, FS_BRIZNA, 'campo-brizna'), flor: programa(gl, VS_FLOR, FS_FLOR, 'campo-flor') };
  const vacio = gl.createVertexArray(), memorias = [], vaos = [vacio];
  const memoria = (cual, datos) => { const b = gl.createBuffer(); memorias.push(b); gl.bindBuffer(cual, b); gl.bufferData(cual, datos, gl.STATIC_DRAW); return b; };
  function malla({ v, indices }, trozos, paso) {
    const vao = gl.createVertexArray(); vaos.push(vao); gl.bindVertexArray(vao); memoria(gl.ARRAY_BUFFER, v); trozos.forEach(([n, desde], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, paso, desde); });
    memoria(gl.ELEMENT_ARRAY_BUFFER, indices); gl.bindVertexArray(null); return { vao, n: indices.length };
  }
  const terreno = malla(mallaTerreno(), [[3, 0], [3, 12]], 24);
  const mapa = textura(gl, MAPA_LADO, MAPA_LADO, { interno: gl.RGBA16F, tipo: gl.HALF_FLOAT }), marcoMapa = marco(gl, [mapa]);
  let hierba = null, flores = null, pintadas = 0, brota = null, delMapa = null;
  /** Cada nivel trae sus caminos: se rehacen el mapa del suelo y la hierba. La hierba, a trozos, con crecer(). */
  function preparar(plano) {
    delMapa = uniformesMapa(plano);
    gl.bindFramebuffer(gl.FRAMEBUFFER, marcoMapa); gl.viewport(0, 0, MAPA_LADO, MAPA_LADO); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.useProgram(P.mapa.p); gl.bindVertexArray(vacio); uniformes(gl, P.mapa, delMapa); dibujarPantalla(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
    const cuantas = HIERBA[calidad] ?? 0; brota = cuantas ? brotarHierba(cuantas, 11, plano) : null;
  }
  /** Sigue repartiendo la hierba durante `ms`. La de antes se ve hasta que la nueva está entera. Devuelve si hizo algo. */
  function crecer(ms) {
    if (!brota) return false; const hasta = performance.now() + ms; let paso; do paso = brota.next(); while (!paso.done && performance.now() < hasta); if (!paso.done) return true;
    brota = null; const r = paso.value, cabezas = []; for (let i = 0; i < r.datos.length; i += POR_BRIZNA) if (r.datos[i + 7] > 0) for (let k = 0; k < POR_BRIZNA; k++) cabezas.push(r.datos[i + k]);
    for (const x of [hierba, flores]) if (x) { gl.deleteBuffer(x.b); gl.deleteVertexArray(x.vao); }
    const tanda = (d) => { const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); return { vao, b, n: d.length / POR_BRIZNA }; };
    hierba = { ...tanda(r.datos), celdas: r.celdas }; flores = tanda(new Float32Array(cabezas)); return true;
  }
  const enVista = (vp, c) => { for (let e = 0; e < 5; e++) { const f = e >> 1, s = e & 1 ? -1 : 1, a = vp[3] + s * vp[f], b = vp[7] + s * vp[4 + f], d = vp[11] + s * vp[8 + f], w = vp[15] + s * vp[12 + f]; if (a * c.x + b * 0.1 + d * c.z + w < -(c.r + 0.3) * Math.hypot(a, b, d)) return false; } return true; };
  return {
    preparar, crecer, listo: () => !brota, mapa: () => mapa,
    /** El terreno y lo que crece. `comunes`: los uniformes de la luz; `pisadas`: quién aplasta la hierba. */
    dibujar(comunes, { camara, texturas, tramas, pisadas, densidad = 1 }) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.activeTexture(gl.TEXTURE0 + UNIDAD.CAPAS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texturas); gl.activeTexture(gl.TEXTURE0 + UNIDAD.TRAMAS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tramas); gl.activeTexture(gl.TEXTURE0 + UNIDAD.MAPA); gl.bindTexture(gl.TEXTURE_2D, mapa);
      const u = { ...comunes, uPlaza: delMapa.uPlaza, uPisadas: pisadas, uCapas: UNIDAD.CAPAS, uTramas: UNIDAD.TRAMAS, uMapa: UNIDAD.MAPA, uCrece: 1 }; pintadas = 0;
      if (hierba && densidad > 0) {
        gl.useProgram(P.brizna.p); uniformes(gl, P.brizna, u); gl.bindVertexArray(hierba.vao); gl.bindBuffer(gl.ARRAY_BUFFER, hierba.b);
        for (const c of hierba.celdas) {
          const lejos = Math.hypot(c.x - camara.ojo[0], c.z - camara.ojo[2]) - c.r; if (lejos > VER_BRIZNAS || !enVista(camara.vp, c)) continue;
          const n = Math.ceil(c.cuantas * densidad * (lejos < 18 ? 1 : lejos < 26 ? 0.7 : 0.45)); for (const i of [0, 1]) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, c.desde * 32 + i * 16); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, VERTICES_BRIZNA, n); pintadas += n;
        }
        if (flores.n) { gl.useProgram(P.flor.p); uniformes(gl, P.flor, u); gl.bindVertexArray(flores.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, flores.n); }
      }
      gl.useProgram(P.terreno.p); uniformes(gl, P.terreno, u); gl.bindVertexArray(terreno.vao); gl.drawElements(gl.TRIANGLES, terreno.n, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    },
    medida: () => ({ briznas: pintadas }),
    liberar() { for (const p of Object.values(P)) gl.deleteProgram(p.p); for (const m of memorias) gl.deleteBuffer(m); for (const v of vaos) gl.deleteVertexArray(v); for (const x of [hierba, flores]) if (x) { gl.deleteBuffer(x.b); gl.deleteVertexArray(x.vao); } gl.deleteTexture(mapa); gl.deleteFramebuffer(marcoMapa); },
  };
}
