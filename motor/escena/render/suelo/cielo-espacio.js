// El cielo del asteroide: nebulosa, estrellas y un planeta con anillo. La nebulosa se guarda en un cubo que también ilumina el suelo.
// Misma interfaz que cielo-dia.js de Chispagame. La cámara mira hacia abajo, así que hay cielo también por debajo del horizonte.
import { programa, uniformes, dibujarPantalla, VS_PANTALLA } from '../../../comun/gl.js';
import { GLSL_CUBO, GLSL_OCTAVAS } from '../espacio/glsl.js';
import { COLOR_SOL, SOL, UNIDAD } from './luz-dia.js';

const LADO = 512, v3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;
const unidad = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const planeta = (c, tam) => { const C = unidad(c), U = unidad(cruz([0, 1, 0], C)); return { C, U, V: cruz(C, U), tam }; };
const GRANDE = planeta([0.42, -0.44, -0.80], 0.20), LUNA = planeta([-0.66, -0.36, -0.66], 0.055);
const FS_COCER = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform int uCara;
const vec3 SOL = ${v3(SOL)}, C_SOL = ${v3(COLOR_SOL)};
${GLSL_CUBO}
${GLSL_OCTAVAS}
float nubes(vec3 p){ return ruido(p) * 0.5 + ruido(p * 2.1 + 3.7) * 0.27 + ruido(p * 4.3 - 1.9) * 0.14 + ruido(p * 8.7 + 5.0) * 0.09; }
void main(){
  vec3 d = normalize(rumboCubo(uCara, vUv)); vec3 q = d * 2.1; q += 0.55 * vec3(nubes(q + 1.7), nubes(q + 9.2), nubes(q - 4.4));
  float a = nubes(q * 1.1), b = nubes(q * 1.7 + 11.0), cielo = smoothstep(-0.35, 0.95, d.y);
  // Arriba hay más claridad: es lo que rellena las sombras del suelo. Abajo, el espacio hondo.
  vec3 c = mix(vec3(0.030, 0.032, 0.105), vec3(0.50, 0.56, 0.86), cielo);
  c += vec3(0.52, 0.14, 0.62) * pow(smoothstep(0.02, 0.62, a), 1.7) * 0.62 + vec3(0.06, 0.46, 0.66) * pow(smoothstep(0.05, 0.66, b), 1.8) * 0.58 + vec3(0.95, 0.42, 0.30) * pow(smoothstep(0.20, 0.72, a * 0.6 + b * 0.5), 3.0) * 0.45;
  float mu = max(dot(d, SOL), 0.0); c += C_SOL * (0.05 * pow(mu, 6.0) + 0.5 * pow(mu, 180.0)); o = vec4(max(c, 0.0), 1.0);
}`;
const FS_CIELO = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform mat4 uVistaInv, uProyInv; uniform samplerCube uCielo; uniform float uT, uViva; uniform vec3 uTonoCielo;
const vec3 SOL = ${v3(SOL)};
${GLSL_OCTAVAS}
float az(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 estrellas(vec3 d, float escala, float umbral){
  vec3 q = d * escala, i = floor(q), f = fract(q) - 0.5; float h = az(i); if (h < umbral) return vec3(0.0); vec3 s = (vec3(az(i + 7.1), az(i + 13.3), az(i + 23.9)) - 0.5) * 0.6; float l = length(f - s), brillo = (h - umbral) / (1.0 - umbral);
  return mix(vec3(0.65, 0.80, 1.0), vec3(1.0, 0.86, 0.66), az(i + 3.0)) * exp(-l * l * 160.0) * (0.4 + 2.2 * brillo * brillo) * (0.75 + 0.25 * sin(uT * (1.0 + 3.0 * h) + h * 90.0) * uViva);
}
vec4 mundo(vec3 d, vec3 C, vec3 U, vec3 V, float tam, vec3 ca, vec3 cb, float conAro){
  if (dot(d, C) < 0.5) return vec4(0.0);
  vec2 q = vec2(dot(d, U), dot(d, V)) / tam, g = mat2(0.920, 0.392, -0.392, 0.920) * q, e = vec2(g.x, g.y * 3.6); float r = length(q), a = length(e), w = clamp(fwidth(r) * 1.2, 0.002, 0.06), disco = smoothstep(1.0 + w, 1.0 - w, r);
  vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))), N = U * n.x + V * n.y - C * n.z; float dia = smoothstep(-0.15, 0.9, dot(N, normalize(SOL + vec3(-0.2, 0.0, 0.2)))), lat = g.y + 0.06 * ruido(vec3(g * 3.0, 2.0)), franja = 0.5 + 0.5 * sin(lat * 12.0 + 1.8 * ruido(vec3(g.x * 1.2, lat * 5.0, 3.0)));
  vec3 c = mix(ca, cb, franja) * (0.05 + 0.95 * dia) + vec3(0.35, 0.55, 1.0) * pow(1.0 - n.z, 3.0) * (0.2 + dia) * 0.6; float halo = exp(-max(r - 1.0, 0.0) * 9.0) * (1.0 - disco) * 0.20;
  float aro = conAro * smoothstep(1.40, 1.44, a) * smoothstep(2.25, 2.2, a) * (0.40 + 0.60 * smoothstep(-0.5, 0.6, sin(a * 27.0) + 0.6 * sin(a * 61.0))); if (g.y > 0.0) aro *= 1.0 - disco;
  return vec4(mix(c * disco + vec3(0.30, 0.50, 1.0) * halo, vec3(0.86, 0.70, 0.62) * 0.7, aro * 0.8), max(disco, aro * 0.8));
}
void main(){
  vec4 v = uProyInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize((uVistaInv * vec4(v.xyz / v.w, 0.0)).xyz), c = textureLod(uCielo, d, 0.0).rgb * uTonoCielo * 0.62;
  c += estrellas(d, 60.0, 0.93) + estrellas(d, 130.0, 0.95) * 0.7;
  vec4 l = mundo(d, ${v3(LUNA.C)}, ${v3(LUNA.U)}, ${v3(LUNA.V)}, ${LUNA.tam.toFixed(3)}, vec3(0.30, 0.62, 0.66), vec3(0.42, 0.78, 0.74), 0.0); c = c * (1.0 - l.a) + l.rgb;
  vec4 p = mundo(d, ${v3(GRANDE.C)}, ${v3(GRANDE.U)}, ${v3(GRANDE.V)}, ${GRANDE.tam.toFixed(3)}, vec3(0.80, 0.40, 0.36), vec3(1.0, 0.74, 0.50), 1.0); c = c * (1.0 - p.a) + p.rgb;
  o = vec4(c, 1.0);
}`;
export const fuentesCielo = () => [[VS_PANTALLA, FS_COCER], [VS_PANTALLA, FS_CIELO]];
export function crearCielo(gl) {
  const P = { cocer: programa(gl, VS_PANTALLA, FS_COCER, 'espacio-cocer'), cielo: programa(gl, VS_PANTALLA, FS_CIELO, 'espacio-cielo') }, vacio = gl.createVertexArray(), marco = gl.createFramebuffer(), cubo = gl.createTexture(); let cara = 0;
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubo); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.log2(LADO) + 1, gl.R11F_G11F_B10F, LADO, LADO); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
  return {
    listo: () => cara >= 6, cubo: () => cubo,
    cocer(ponerAzar) {
      if (cara >= 6) return false; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vacio); gl.bindFramebuffer(gl.FRAMEBUFFER, marco); ponerAzar(); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + cara, cubo, 0); gl.viewport(0, 0, LADO, LADO);
      gl.useProgram(P.cocer.p); uniformes(gl, P.cocer, { uCara: cara, uAzar: UNIDAD.AZAR }); dibujarPantalla(gl); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
      if (++cara === 6) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubo); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); } return true;
    },
    dibujar({ camara, t, viva, tonos }) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.depthRange(1, 1); gl.disable(gl.BLEND); gl.useProgram(P.cielo.p); gl.bindVertexArray(vacio); gl.activeTexture(gl.TEXTURE0 + UNIDAD.CIELO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubo);
      uniformes(gl, P.cielo, { uVistaInv: camara.vistaInv, uProyInv: camara.proyInv, uCielo: UNIDAD.CIELO, uAzar: UNIDAD.AZAR, uT: t, uViva: viva, ...tonos }); dibujarPantalla(gl); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE0); gl.depthRange(0, 1); gl.depthMask(true); gl.bindVertexArray(null);
    },
    liberar() { gl.deleteTexture(cubo); gl.deleteFramebuffer(marco); gl.deleteVertexArray(vacio); for (const p of Object.values(P)) gl.deleteProgram(p.p); },
  };
}
