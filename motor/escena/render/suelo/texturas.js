// Las superficies de la colonia, calculadas una vez y sin costura: hierba, arena, losas, tierra, madera, teja, revoque, corteza y agua.
// En cada punto: tinte (0,5 es neutro), relieve en dos ejes y alto. El alto decide quién asoma donde se juntan dos.
import { programa, uniformes, dibujarPantalla, VS_PANTALLA } from '../../../comun/gl.js';
import { GLSL_PLANO } from '../espacio/tramas.js';

export const CAPA = Object.freeze({ HIERBA: 0, ARENA: 1, LOSA: 2, TIERRA: 3, MADERA: 4, TEJA: 5, REVOQUE: 6, CORTEZA: 7, AGUA: 8 });
const CAPAS = 9, LADO = Object.freeze({ alta: 1024, media: 512, ligera: 512, basica: 512, baja: 256 });
export const GLSL_CAPAS = Object.entries(CAPA).map(([n, i]) => `const float ${n} = ${i}.0;`).join(' ');

const FS_CAPAS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform int uCapa, uCero; uniform float uPaso;
${GLSL_PLANO}
// Como vr y fb, con un periodo distinto en cada eje: para vetas y fibras.
float vd(vec2 p, vec2 P){ vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f); return mix(mix(az(mod(i, P) + 7.0), az(mod(i + vec2(1, 0), P) + 7.0), u.x), mix(az(mod(i + vec2(0, 1), P) + 7.0), az(mod(i + vec2(1, 1), P) + 7.0), u.x), u.y); }
float fd(vec2 p, vec2 P, int n){ float s = 0.0, a = 0.5; for (int i = 0; i < n; i++) { s += a * vd(p, P); p *= 2.0; P *= 2.0; a *= 0.5; } return s; }
// Cada una devuelve alto y tinte.
vec2 hierba(vec2 uv){ // tallos cortos echados en todas direcciones, unos sobre otros
  float h = 0.12 * fb(uv * 9.0, 9.0, 4), t = 0.30 + 0.16 * fb(uv * 5.0, 5.0, 4);
  for (int k = uCero; k < 3; k++) {
    float P = k == 0 ? 17.0 : k == 1 ? 23.0 : 29.0; vec2 p = uv * P, i = floor(p), f = p - i;
    for (int n = uCero; n < 9; n++) {
      vec2 g = vec2(float(n % 3) - 1.0, float(n / 3) - 1.0), c = mod(i + g, P) + float(k) * 31.0; float a = az(c) * 6.2832, b = az(c + 57.0); vec2 e = vec2(cos(a), sin(a)), q = f - g - vec2(az(c + 11.0), az(c + 23.0));
      float s = clamp(dot(q, e) / 0.62 + 0.5, 0.0, 1.0), d = length(q - e * (s - 0.5) * 0.62), ancho = 0.115 * (1.0 - s * 0.82), alza = (0.25 + 0.25 * float(k) + 0.34 * s * b) * smoothstep(ancho, ancho * 0.25, d);
      if (alza > h) { h = alza; t = 0.34 + 0.30 * b + 0.12 * s; }
    }
  }
  return vec2(h, t);
}
vec2 arena(vec2 uv){
  float g = fb(uv * 46.0, 46.0, 3), m = fb(uv * 5.0, 5.0, 5), onda = 0.5 + 0.5 * sin((uv.y * 11.0 + 0.85 * (vr(uv * 3.0, 3.0) + 0.5 * vr(uv * 7.0, 7.0))) * 6.2832); vec3 c = celdas(uv * 19.0, 19.0);
  float china = c.z > 0.90 ? smoothstep(0.22, 0.10, c.x) : 0.0; return vec2(0.30 * m + 0.15 * onda * smoothstep(0.35, 0.62, m) + 0.16 * g + 0.30 * china, 0.44 + 0.10 * g + 0.06 * m + (c.z > 0.95 ? 0.24 : -0.18) * china);
}
vec2 losa(vec2 uv){ // piedras irregulares con juntas anchas
  vec2 p = uv * 6.0 + 0.22 * vec2(fb(uv * 8.0, 8.0, 3), fb(uv * 8.0 + 3.0, 8.0, 3)); vec3 c = celdas(p, 6.0); float e = c.y - c.x, cuerpo = smoothstep(0.035, 0.17, e), s = fb(uv * 14.0, 14.0, 5), pica = smoothstep(0.62, 0.80, vr(uv * 38.0, 38.0));
  return vec2(cuerpo * (0.60 + 0.16 * c.z + 0.20 * s) - 0.05 * pica * cuerpo, mix(0.24, 0.37 + 0.25 * c.z + 0.14 * (s - 0.5) - 0.07 * pica, smoothstep(0.03, 0.10, e)));
}
vec2 tierra(vec2 uv){
  float m = fb(uv * 7.0, 7.0, 6); vec3 a = celdas(uv * 11.0, 11.0), b = celdas(uv * 27.0, 27.0); float pa = a.z > 0.62 ? smoothstep(0.36, 0.14, a.x) : 0.0, pb = b.z > 0.5 ? smoothstep(0.40, 0.16, b.x) : 0.0;
  return vec2(0.34 * m + 0.46 * pa + 0.20 * pb, 0.36 + 0.22 * m + pa * (0.05 + 0.24 * fract(a.z * 9.0)) + pb * 0.09);
}
vec2 madera(vec2 uv){ // la veta corre a lo largo de v
  float d = fd(uv * vec2(6.0, 2.0), vec2(6.0, 2.0), 4), v = fract((uv.x * 9.0 + d * 1.6)), l = smoothstep(0.0, 0.55, v) * smoothstep(1.0, 0.80, v), f = vd(uv * vec2(96.0, 5.0), vec2(96.0, 5.0)), g = fd(uv * vec2(34.0, 3.0), vec2(34.0, 3.0), 3);
  float raja = smoothstep(0.80, 0.90, vd(uv * vec2(42.0, 2.0) + 9.0, vec2(42.0, 2.0))); return vec2(0.42 + 0.20 * l + 0.16 * f - 0.36 * raja, 0.36 + 0.17 * l + 0.12 * g + 0.06 * f - 0.20 * raja);
}
vec2 teja(vec2 uv){ // hileras de tejas curvas; v baja por el tejado
  float F = 6.0, C = 7.0, y = uv.y * F, r = floor(y), x = uv.x * C + mod(r, 2.0) * 0.5, c = floor(x); vec2 f = vec2(x - c, y - r); float id = az(vec2(mod(c, C), r) + 5.0), lomo = sqrt(max(0.0, 1.0 - pow(f.x * 2.0 - 1.0, 2.0)));
  float filo = smoothstep(1.0, 0.94, f.y), junta = smoothstep(0.0, 0.07, min(f.x, 1.0 - f.x)); return vec2((0.18 + 0.52 * f.y + 0.26 * lomo) * filo * mix(0.55, 1.0, junta), (0.38 + 0.24 * id) * mix(0.55, 1.0, junta) * mix(0.62, 1.0, filo) * (0.90 + 0.20 * fb(uv * 12.0, 12.0, 4)) * mix(0.80, 1.05, smoothstep(0.0, 0.35, f.y)));
}
vec2 revoque(vec2 uv){
  float m = fb(uv * 6.0, 6.0, 6), l = vd(uv * vec2(15.0, 7.0) + 2.0, vec2(15.0, 7.0)), g = vr(uv * 70.0, 70.0), p = smoothstep(0.66, 0.84, fb(uv * 10.0 + 4.0, 10.0, 3) * 1.25); return vec2(0.42 * m + 0.10 * g + 0.05 * l - 0.14 * p, 0.455 + 0.10 * m + 0.02 * g - 0.05 * p);
}
vec2 corteza(vec2 uv){ // anillos de palmera, con fibras
  float y = uv.y * 8.0 + 0.35 * vd(uv * vec2(7.0, 3.0), vec2(7.0, 3.0)), f = fract(y), fib = vd(uv * vec2(48.0, 14.0), vec2(48.0, 14.0)); return vec2(0.25 + 0.50 * f * smoothstep(1.0, 0.86, f) + 0.18 * fib, 0.30 + 0.20 * f + 0.14 * fib - 0.12 * smoothstep(0.10, 0.0, f));
}
vec2 agua(vec2 uv){ // olas cortas que se repiten; el tinte es la red de la espuma
  float h = 0.0, s = 0.0; for (int i = uCero; i < 22; i++) {
    float a = az(vec2(float(i), 3.0)) * 6.2832, n = 1.0 + floor(float(i) * 0.62), k = 1.0 / (1.0 + n * 0.95); vec2 w = floor(vec2(cos(a), sin(a)) * n + 0.5); if (dot(w, w) < 0.5) w = vec2(1.0, 0.0);
    float o1 = 0.5 + 0.5 * sin(dot(w, uv) * 6.2832 + az(vec2(float(i), 8.0)) * 6.2832); h += k * (1.0 - pow(1.0 - o1, 1.6)); s += k;
  }
  vec2 q = uv + 0.045 * vec2(fb(uv * 5.0, 5.0, 3), fb(uv * 5.0 + 2.0, 5.0, 3)); vec3 c = celdas(q * 9.0, 9.0), b = celdas(q * 21.0, 21.0); return vec2(h / s, clamp(0.78 * smoothstep(0.24, 0.02, c.y - c.x) + 0.42 * smoothstep(0.24, 0.03, b.y - b.x), 0.0, 1.0));
}
vec2 punto(vec2 uv){
  uv = fract(uv); if (uCapa == 0) return hierba(uv); if (uCapa == 1) return arena(uv); if (uCapa == 2) return losa(uv); if (uCapa == 3) return tierra(uv); if (uCapa == 4) return madera(uv);
  if (uCapa == 5) return teja(uv); if (uCapa == 6) return revoque(uv); if (uCapa == 7) return corteza(uv); return agua(uv);
}
void main(){
  float K[9] = float[9](0.022, 0.020, 0.030, 0.028, 0.013, 0.036, 0.014, 0.030, 0.105); vec2 p = vec2(0.0), g = vec2(0.0);
  for (int i = uCero; i < 5; i++) { vec2 e = i == 1 ? vec2(1.0, 0.0) : i == 2 ? vec2(-1.0, 0.0) : i == 3 ? vec2(0.0, 1.0) : i == 4 ? vec2(0.0, -1.0) : vec2(0.0), q = punto(vUv + e * uPaso); if (i == 0) p = q; else g += e * q.x / (2.0 * uPaso); }
  o = vec4(clamp(p.y, 0.0, 1.0), clamp(-g * K[uCapa], -1.0, 1.0) * 0.5 + 0.5, clamp(p.x, 0.0, 1.0));
}`;
export const fuentesTexturas = () => [[VS_PANTALLA, FS_CAPAS]];

export function crearTexturas(gl, calidad = 'alta') {
  const lado = LADO[calidad] || LADO.media, p = programa(gl, VS_PANTALLA, FS_CAPAS, 'suelo-capas'), t = gl.createTexture(), marco = gl.createFramebuffer(), vacio = gl.createVertexArray(); let capa = 0;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(lado)) + 1, gl.RGBA8, lado, lado, CAPAS);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && calidad !== 'ligera' && calidad !== 'basica') gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(12, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
  return {
    textura: t, trozos: CAPAS, listo: () => capa >= CAPAS,
    /** Una capa por llamada. Devuelve si queda algo. */
    cocer() {
      if (capa >= CAPAS) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, capa); gl.viewport(0, 0, lado, lado); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(p.p); gl.bindVertexArray(vacio); uniformes(gl, p, { uCapa: capa, uPaso: 1 / lado }); dibujarPantalla(gl); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (++capa === CAPAS) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); }
      return capa < CAPAS;
    },
    liberar() { gl.deleteTexture(t); gl.deleteFramebuffer(marco); gl.deleteVertexArray(vacio); gl.deleteProgram(p.p); },
  };
}
