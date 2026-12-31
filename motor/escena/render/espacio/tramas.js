// Las superficies de cerca: planchas de casco, escamas, roca, celdas solares, lámina dorada y membrana. Se calculan una vez en una
// pila de texturas que se repiten sin costura. En cada punto: tinte (0,5 es neutro), relieve en dos ejes y aspereza de más o de menos.
import { programa, uniformes, dibujarPantalla, VS_PANTALLA } from '../../../comun/gl.js';

export const TRAMA = Object.freeze({ LISA: 0, CASCO: 1, ESCAMA: 2, ROCA: 3, SOLAR: 4, LAMINA: 5, MEMBRANA: 6, VENTANA: 7, GEMA: 8, TELA: 9, GRANO: 10, PANTALLA: 11, PINTURA: 12 });
// Las que no son textura se calculan en el sombreador (VENTANA, GEMA y PANTALLA). `capaDe` en GLSL: en qué lugar de la pila está cada una.
export const GLSL_CAPA = 'float capaDe(int trama){ return float(trama > 11 ? 8 : trama > 8 ? trama - 3 : trama - 1); }';
const CAPAS = 9, LADO = Object.freeze({ alta: 1024, media: 512, ligera: 512, basica: 256, baja: 256 });
// Qué trama lleva cada material de los modelos, por su nombre. Lo que no está aquí es liso.
const DE_MATERIAL = Object.freeze({
  nacar: TRAMA.CASCO, gris: TRAMA.CASCO, oscuro: TRAMA.CASCO, casco: TRAMA.CASCO, casco_oscuro: TRAMA.CASCO, cobre: TRAMA.CASCO, rejilla: TRAMA.CASCO, ambar: TRAMA.CASCO, aviso: TRAMA.CASCO, tierra: TRAMA.ROCA,
  escama: TRAMA.ESCAMA, vientre: TRAMA.ESCAMA, roca: TRAMA.ROCA, solar: TRAMA.SOLAR, dorado: TRAMA.LAMINA, membrana: TRAMA.MEMBRANA, filo: TRAMA.MEMBRANA, ventanas: TRAMA.VENTANA,
  canon_i: TRAMA.CASCO, canon_d: TRAMA.CASCO, canon_l: TRAMA.CASCO, gema_energia: TRAMA.GEMA, gema_polvo: TRAMA.GEMA, gema_mineral: TRAMA.GEMA,
  lila: TRAMA.TELA, traje: TRAMA.TELA, forro: TRAMA.GRANO, guante: TRAMA.TELA, panel: TRAMA.PINTURA, acero: TRAMA.PINTURA, grafito: TRAMA.CASCO, pantalla: TRAMA.PANTALLA,
  escama_v: TRAMA.ESCAMA, panza_v: TRAMA.ESCAMA, placa_v: TRAMA.CASCO, membrana_v: TRAMA.MEMBRANA, hueso: TRAMA.GRANO, boca: TRAMA.MEMBRANA,
  // El universo desconocido
  vacio: TRAMA.CASCO, oxido: TRAMA.CASCO, acero_v: TRAMA.CASCO, plomo: TRAMA.CASCO, muro_f: TRAMA.CASCO, pintura_f: TRAMA.PINTURA, lona: TRAMA.TELA, marfil: TRAMA.PINTURA, lomo: TRAMA.GRANO, panza: TRAMA.GRANO, quitina: TRAMA.ESCAMA, corteza: TRAMA.ROCA, ocre: TRAMA.ROCA, piedra_vieja: TRAMA.ROCA, pizarra: TRAMA.ROCA,
  // Lo que vive en las zonas (herramientas/arte/rutas.py)
  gema_ambar: TRAMA.GEMA, gema_flor: TRAMA.GEMA, gema_prisma: TRAMA.GEMA, escoria: TRAMA.ROCA, tablilla: TRAMA.ROCA, patina: TRAMA.ROCA, piedra_m: TRAMA.GRANO, lana_r: TRAMA.TELA, mimbre: TRAMA.TELA, traje_h: TRAMA.TELA, mostaza: TRAMA.PINTURA, verde_c: TRAMA.PINTURA, teja_c: TRAMA.PINTURA, azul_c: TRAMA.PINTURA, crema: TRAMA.PINTURA, tiza: TRAMA.PINTURA, gris_g: TRAMA.CASCO,
});
export const tramaDe = (material) => DE_MATERIAL[material] ?? TRAMA.LISA;

/** Azar, ruido y celdas que se repiten cada P: para cocer texturas sin costura. */
export const GLSL_PLANO = `
float az(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float en(vec2 i, float P){ return az(mod(i, P) + 7.0); }
float vr(vec2 p, float P){ vec2 i = floor(p), f = p - i, u = f * f * (3.0 - 2.0 * f); return mix(mix(en(i, P), en(i + vec2(1, 0), P), u.x), mix(en(i + vec2(0, 1), P), en(i + vec2(1, 1), P), u.x), u.y); }
float fb(vec2 p, float P, int n){ float s = 0.0, a = 0.5; for (int i = 0; i < n; i++) { s += a * vr(p, P); p *= 2.0; P *= 2.0; a *= 0.5; } return s; }
// Distancia a la celda más cercana y a la segunda, y el azar de la primera.
vec3 celdas(vec2 p, float P){
  vec2 i = floor(p), f = p - i; vec3 r = vec3(9.0, 9.0, 0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, P) + 3.0; float d = length(g + vec2(az(c), az(c + 41.0)) * 0.86 + 0.07 - f); if (d < r.x) r = vec3(d, r.x, az(c + 87.0)); else if (d < r.y) r.y = d; }
  return r;
}`;

const FS_TRAMAS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform int uCapa, uVueltas, uCero; uniform float uPaso;
${GLSL_PLANO}
// Cada una devuelve alto, tinte y aspereza.
vec3 casco(vec2 uv){
  const float F = 5.0; float y = uv.y * F, r = floor(y), C = 2.0 + floor(az(vec2(r, 3.0)) * 3.0), x = fract(uv.x + az(vec2(r, 9.0))) * C, c = floor(x);
  vec2 f = vec2(x - c, y - r), tam = vec2(1.0 / C, 1.0 / F), q = f * tam, d = min(q, tam - q); float b = min(d.x, d.y), id = az(vec2(c + r * 13.0, 5.0)), otro = az(vec2(id * 57.0, 8.0));
  float h = smoothstep(0.0, 0.0055, b) * 0.6, t = 0.5 + (id - 0.5) * 0.20, g = 0.5 + (az(vec2(id * 91.0, 2.0)) - 0.5) * 0.34;
  if (otro > 0.34) { // una plancha dentro de otra: tapa, hueco o rejilla
    vec2 m = vec2(0.016) + 0.030 * vec2(az(vec2(id * 31.0, 1.0)), az(vec2(id * 17.0, 4.0))), e = min(q - m, tam - m * vec2(1.0, 1.4) - q); float k = min(e.x, e.y), dentro = smoothstep(0.0, 0.004, k);
    h += 0.34 * dentro * (otro > 0.72 ? -1.0 : 1.0); t *= mix(1.0, otro > 0.84 ? 0.52 : otro > 0.60 ? 0.80 : 1.08, dentro);
    if (otro > 0.84) h += 0.30 * dentro * smoothstep(0.30, 0.12, abs(fract(q.y * 62.0) - 0.5)); else if (otro > 0.50 && otro < 0.60) h += 0.22 * dentro * smoothstep(0.0035, 0.0015, abs(q.x - tam.x * 0.5));
  }
  vec2 rj = (fract(q * 30.0) - 0.5) / 30.0; h += 0.22 * step(0.009, b) * step(b, 0.026) * smoothstep(0.0042, 0.0026, length(rj)) * step(0.4, id); // remaches
  float s = fb(uv * 8.0, 8.0, 5); t *= 0.90 + 0.20 * s; g += (s - 0.5) * 0.36; t *= mix(0.42, 1.0, smoothstep(0.0, 0.0050, b));
  return vec3(h, t, g);
}
vec3 escama(vec2 uv){
  vec2 p = uv * vec2(10.0, 14.0); vec3 r = vec3(0.0, 0.24, 0.62);
  for (int k = 0; k < 3; k++) {
    float fila = floor(p.y) + 1.0 - float(k), corre = mod(fila, 2.0) * 0.5; vec2 c = vec2(floor(p.x - corre + 0.5) + corre, fila), q = p - c; float d = length(q * vec2(1.62, 0.90));
    if (d > 1.0 || q.y > 0.35) continue;
    float a = az(vec2(mod(c.x, 10.0), mod(fila, 14.0)) + 3.0), lomo = smoothstep(0.16, 0.0, abs(q.x)); float alza = clamp(0.35 - q.y, 0.0, 1.4) / 1.4;
    r = vec3(0.22 + 0.62 * alza * smoothstep(1.0, 0.80, d) + 0.16 * lomo * alza, (0.40 + 0.20 * a) * mix(0.52, 1.10, smoothstep(1.0, 0.72, d)) + 0.05 * lomo, 0.40 + 0.22 * a - 0.18 * alza); break;
  }
  r.y *= 0.88 + 0.24 * fb(uv * 9.0, 9.0, 4); return r;
}
vec3 roca(vec2 uv){
  float s = fb(uv * 5.0, 5.0, uVueltas), m = fb(uv * 13.0 + 0.5, 13.0, 4); vec3 c = celdas(uv * 6.0, 6.0); float hoyo = c.z > 0.55 ? smoothstep(0.42, 0.10, c.x) : 0.0, borde = c.z > 0.55 ? exp(-pow((c.x - 0.44) * 14.0, 2.0)) : 0.0;
  return vec3(s * 1.5 + m * 0.35 - hoyo * 0.42 + borde * 0.16, 0.5 * (0.62 + 0.76 * m) * (1.0 - 0.22 * hoyo + 0.20 * borde), 0.5 + (s - 0.5) * 0.2);
}
vec3 solar(vec2 uv){
  vec2 p = uv * 8.0, i = floor(p), f = p - i; float b = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)), a = az(i + 2.0), dentro = smoothstep(0.02, 0.05, b), hilo = max(smoothstep(0.020, 0.010, abs(f.x - 0.34)), smoothstep(0.020, 0.010, abs(f.x - 0.66)));
  return vec3(dentro * 0.4, mix(0.95, 0.38 + 0.26 * a, dentro) + 0.45 * hilo * dentro, mix(0.85, 0.42 + 0.18 * a, dentro) + 0.2 * hilo);
}
vec3 lamina(vec2 uv){ vec3 a = celdas(uv * 9.0, 9.0), b = celdas(uv * 21.0, 21.0); return vec3(a.x * 0.85 + b.x * 0.22, 0.42 + 0.16 * a.z, 0.42 + 0.2 * b.z); }
vec3 membrana(vec2 uv){
  vec2 q = uv + 0.05 * vec2(fb(uv * 4.0, 4.0, 3), fb(uv * 4.0 + 9.0, 4.0, 3)); vec3 a = celdas(q * vec2(5.0), 5.0), b = celdas(q * 14.0, 14.0); float v = smoothstep(0.13, 0.0, a.y - a.x), w = smoothstep(0.12, 0.0, b.y - b.x);
  return vec3(0.5 * v + 0.18 * w, 0.52 + 0.16 * (fb(uv * 7.0, 7.0, 4) - 0.5) - 0.20 * v - 0.07 * w, 0.5 + 0.12 * a.z - 0.1 * v);
}
// Sarga: hilos en diagonal, con alguno más oscuro y las arrugas que deja llevarla puesta.
vec3 tela(vec2 uv){
  vec2 p = uv * 64.0, i = floor(p), f = p - i; float pasa = mod(i.x + i.y, 4.0) < 2.0 ? 1.0 : 0.0, x = pasa > 0.5 ? f.y : f.x, lomo = 1.0 - pow(abs(x * 2.0 - 1.0), 2.0), hilo = en(pasa > 0.5 ? vec2(3.0, i.y) : vec2(i.x, 9.0), 64.0), a = fb(uv * 4.0, 4.0, 4);
  return vec3(lomo * 0.55 + a * 2.2, 0.5 * (0.74 + 0.26 * lomo) * (0.90 + 0.20 * hilo) * (0.86 + 0.28 * a), 0.56 + 0.10 * hilo);
}
// Piel o plástico con grano: bultos pequeños e irregulares, y las zonas pulidas por el roce.
vec3 grano(vec2 uv){ vec3 a = celdas(uv * 44.0, 44.0), b = celdas(uv * 19.0, 19.0); float s = fb(uv * 5.0, 5.0, 4); return vec3(smoothstep(0.0, 0.42, a.y - a.x) * 0.8 + smoothstep(0.0, 0.25, b.y - b.x) * 0.5, 0.5 * (0.84 + 0.16 * smoothstep(0.0, 0.3, a.y - a.x)) * (0.88 + 0.24 * s), 0.40 + 0.28 * s); }
// Pintura al horno sobre metal: piel de naranja muy fina, roces en todas direcciones y zonas gastadas por las manos.
vec3 pintura(vec2 uv){
  float f = vr(uv * 220.0, 220.0), s = fb(uv * 3.0, 3.0, 5), roce = 0.0; for (int k = 1; k < 4; k++) { float n = float(k) * 2.0; vec2 q = vec2(uv.x * n + uv.y * (3.0 - n), uv.y * n - uv.x * (n - 1.0)); roce = max(roce, smoothstep(0.985, 1.0, vr(vec2(q.x * 4.0, q.y * 120.0), 120.0)) * smoothstep(0.55, 0.75, vr(q * 4.0 + 9.0, 60.0))); }
  return vec3(f * 0.5 - roce * 0.8, 0.5 * (0.86 + 0.28 * s) * (0.96 + 0.08 * f) * (1.0 + 0.35 * roce), 0.36 + 0.30 * s - 0.12 * roce);
}
vec3 punto(vec2 uv){ uv = fract(uv); if (uCapa == 0) return casco(uv); if (uCapa == 1) return escama(uv); if (uCapa == 2) return roca(uv); if (uCapa == 3) return solar(uv); if (uCapa == 4) return lamina(uv); if (uCapa == 6) return tela(uv); if (uCapa == 7) return grano(uv); if (uCapa == 8) return pintura(uv); return membrana(uv); }
void main(){
  float K[9] = float[9](0.0046, 0.030, 0.050, 0.0035, 0.050, 0.030, 0.0042, 0.0030, 0.0008); vec3 p = vec3(0.0); vec2 g = vec2(0.0);
  for (int i = uCero; i < 5; i++) { // un solo sitio desde el que se calcula el punto: compila cinco veces antes
    vec2 e = i == 1 ? vec2(1.0, 0.0) : i == 2 ? vec2(-1.0, 0.0) : i == 3 ? vec2(0.0, 1.0) : i == 4 ? vec2(0.0, -1.0) : vec2(0.0); vec3 q = punto(vUv + e * uPaso); if (i == 0) p = q; else g += e * q.x / (2.0 * uPaso);
  }
  o = vec4(clamp(p.y, 0.0, 1.0), clamp(-g * K[uCapa], -1.0, 1.0) * 0.5 + 0.5, clamp(p.z, 0.0, 1.0));
}`;
export const fuentesTramas = () => [[VS_PANTALLA, FS_TRAMAS]];

export function crearTramas(gl, calidad = 'alta') {
  const lado = LADO[calidad] || LADO.media, p = programa(gl, VS_PANTALLA, FS_TRAMAS, 'tramas'), t = gl.createTexture(), marco = gl.createFramebuffer(), vacio = gl.createVertexArray(); let capa = 0;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(lado)) + 1, gl.RGBA8, lado, lado, CAPAS);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && calidad !== 'ligera' && calidad !== 'basica') gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
  return {
    textura: t, listo: () => capa >= CAPAS, bytes: Math.round(lado * lado * 4 * CAPAS * 4 / 3), trozos: CAPAS,
    /** Una capa por llamada. Devuelve si queda algo. */
    cocer() {
      if (capa >= CAPAS) return false;
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, capa); gl.viewport(0, 0, lado, lado); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(p.p); gl.bindVertexArray(vacio); uniformes(gl, p, { uCapa: capa, uVueltas: 6, uPaso: 1 / lado }); dibujarPantalla(gl); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (++capa === CAPAS) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); }
      return capa < CAPAS;
    },
    liberar() { gl.deleteTexture(t); gl.deleteFramebuffer(marco); gl.deleteVertexArray(vacio); gl.deleteProgram(p.p); },
  };
}
