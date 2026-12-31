// Lo que se levanta del suelo en la colonia: edificios, plantas, rocas, personas y piezas sueltas, con su sombra. Mismo aire y misma luz
// que el campo. Lo que tapa a Chispa o roza la cámara se vuelve transparente poco a poco, sin rejilla: lo reparten las muestras del marco. Lo esbelto se
// desvanece entero (estorbos.js).
import { programa, uniformes } from '../../../comun/gl.js';
import { crearMallasVivas } from '../mallas.js';
import { crearMallas, DATOS_POR_PIEZA } from '../piezas.js';
import { GLSL_CALADO } from '../espacio/glsl.js';
import { TRAMA, tramaDe } from '../espacio/tramas.js';
import { GLSL_DIA, matrizSombra, UNIDAD } from './luz-dia.js';
import { CAPA, GLSL_CAPAS } from './texturas.js';
import { NIVEL_MAR } from './terreno.js';
import { GLSL_VIENTO } from './campo.js';
import { DE_PERSONA, GLSL_PERSONA, MATERIAL_DE_PERSONA } from './persona.js';

const SOMBRA = Object.freeze({ alta: 4096, media: 3072, ligera: 1536, movil: 1536, basica: 1024, baja: 1024 }), FILAS = 320, DESDE_CAPAS = 8, HOJA = 20, TELA = 21, CHORRO = 22;
// Qué superficie lleva cada material de la colonia. Lo que no está aquí usa la de la órbita (planchas, roca, lámina…).
const DE_MATERIAL = Object.freeze({
  madera: DESDE_CAPAS + CAPA.MADERA, madera_clara: DESDE_CAPAS + CAPA.MADERA, pintura: DESDE_CAPAS + CAPA.MADERA, teja: DESDE_CAPAS + CAPA.TEJA, teja_cobre: DESDE_CAPAS + CAPA.TEJA, revoque: DESDE_CAPAS + CAPA.REVOQUE, ocre: DESDE_CAPAS + CAPA.REVOQUE, coral: DESDE_CAPAS + CAPA.REVOQUE, muro: DESDE_CAPAS + CAPA.REVOQUE, hormigon: DESDE_CAPAS + CAPA.REVOQUE,
  piedra: DESDE_CAPAS + CAPA.LOSA, tierra: DESDE_CAPAS + CAPA.TIERRA, corteza: DESDE_CAPAS + CAPA.CORTEZA, hoja: HOJA, hoja_clara: HOJA, petalo: HOJA, petalo_claro: HOJA, petalo_sol: HOJA, agua: DESDE_CAPAS + CAPA.AGUA, chorro: CHORRO, dorado: 0, cuerda: DESDE_CAPAS + CAPA.TIERRA, tela: TELA, tela_clara: TELA, ...MATERIAL_DE_PERSONA,
});
export const tramaDeSuelo = (material) => DE_MATERIAL[material] ?? tramaDe(material);
const MUEVE = `uniform float uAire;
${GLSL_VIENTO}
vec3 mover(vec3 p, vec2 uv, float trama){
  if (trama > ${HOJA - 0.5} && trama < ${HOJA + 0.5}) return (viento(p.xz, uAire) * 0.62 + vec3(0.0, sin(uAire * 2.3 + p.x * 3.1 + p.z * 2.7) * 0.030, 0.0)) * uv.y; // uv.y: lo que cede, 0 junto a la rama
  if (trama > ${TELA - 0.5} && trama < ${TELA + 0.5} && uv.y > 1.0) return vec3(sin(uAire * 2.6 + p.z * 4.0 + p.y * 2.0) * 0.045, 0.0, cos(uAire * 2.1 + p.y * 3.0) * 0.030) * (uv.y - 1.0);
  return vec3(0.0);
}`;

const FS_CUERPO = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vP, vN, vObjeto, vNObjeto, vEx, vEy; in vec2 vUv; flat in vec4 vColor; flat in vec4 vMat; flat in float vRoto, vVer, vCual; out vec4 o;
uniform float uHorneado, uEscalaTrama; uniform sampler2DArray uTramas, uCapas;
${GLSL_DIA}
${GLSL_CALADO}
${GLSL_CAPAS}
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// En la taza de la fuente, las ondas y la espuma de los seis chorros: solo se calcula el más cercano.
const float SEXTO = ${(Math.PI / 3).toFixed(6)};
float ruido(vec2 p){ vec2 b = floor(p), f = p - b; f *= f * (3.0 - 2.0 * f); return mix(mix(azar(b), azar(b + vec2(1.0, 0.0)), f.x), mix(azar(b + vec2(0.0, 1.0)), azar(b + 1.0), f.x), f.y); }
vec3 dondeCae(vec2 p){
  float g = atan(p.x, p.y), k = (floor(g / SEXTO) + 0.5) * SEXTO; vec2 d = p - 0.48 * vec2(sin(k), cos(k)); float l = length(d), t = uT * uViva;
  float onda = cos(l * 92.0 - t * 11.0) * exp(-l * 13.0) * smoothstep(0.0, 0.02, l); return vec3(smoothstep(0.075, 0.020, l + 0.034 * (ruido(p * 46.0 + vec2(t * 1.7, -t * 1.3)) - 0.35)), d / max(l, 1e-3) * onda * 0.42);
}
${GLSL_PERSONA}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos; float ve = cuantoSeVe(lejos, vVer); if (ve < 0.02) discard;
#ifdef LIGERO
  if (ve < calado(gl_FragCoord.xy)) discard; // sin muestras que repartan la transparencia, se reparte entre píxeles
#endif
  vec3 hebra = vec3(0.0); float seda = 0.0, carne = 0.0, pelusa = 0.0;
  vec3 n = normalize(vN), color = vColor.rgb; if (dot(n, v) < 0.0 && !gl_FrontFacing) n = -n;
  float ao = uHorneado > 0.5 ? vUv.x : mix(0.55, 1.0, smoothstep(0.0, 0.40, vP.y)), suyo = uHorneado > 0.5 ? fract(vUv.y) : 0.5, metal = vMat.x, rug = max(vMat.y, 0.06), luz = vColor.a, pasa = 0.0, espuma = 0.0; int trama = int(vMat.w + 0.5); vec3 emite = color * luz;
  if (trama == ${TRAMA.VENTANA}) { // cristales con luz dentro, de uno en uno
    ao = 1.0; color = vec3(0.030, 0.036, 0.044); metal = 0.1; emite = vec3(0.0);
    if (vUv.x > -5.0) { vec2 c = floor(vUv), f = vUv - c, w = max(fwidth(vUv), vec2(1e-4)); float a = azar(c + 3.0); vec2 k = clamp((f - vec2(0.09, 0.10)) / w + 0.5, 0.0, 1.0) * clamp((vec2(0.91, 0.90) - f) / w + 0.5, 0.0, 1.0); float cruz = 1.0 - max(smoothstep(0.035, 0.02, abs(f.x - 0.5)), smoothstep(0.035, 0.02, abs(f.y - 0.56))) * step(max(w.x, w.y), 0.12);
      vec2 d = f - 0.5; float hondo = exp(-dot(d - vec2(0.06, 0.14), d - vec2(0.06, 0.14)) * 5.5); emite = vColor.rgb * luz * k.x * k.y * cruz * (a > 0.16 ? 0.34 + 0.52 * fract(a * 17.0) : 0.07) * (0.40 + 0.85 * hondo) * mix(vec3(1.0, 0.78, 0.55), vec3(1.0), hondo); rug = mix(0.5, 0.05, k.x * k.y); metal = 0.25 * k.x * k.y; color = mix(color, vec3(0.16), k.x * k.y * cruz); }
  } else if (trama == ${HOJA}) { // hojas finas: la luz las atraviesa
    float k = clamp(vUv.y, 0.0, 1.0); color = verdeDe(color); color *= mix(0.62, 1.12, k) * (0.85 + 0.30 * azar(floor(vObjeto.xz * 9.0))); pasa = 1.0; rug = 0.62; emite = color * luz;
  } else if (trama >= ${DESDE_CAPAS} && trama < ${DESDE_CAPAS + 9}) {
    float capa = float(trama - ${DESDE_CAPAS}); const float ESCALA[9] = float[9](1.0, 0.8, 0.62, 0.9, 0.85, 0.72, 0.55, 1.6, 0.9); vec3 q = vObjeto * uEscalaTrama, a = abs(vNObjeto), T, B, ez = cross(vEx, vEy); vec2 uv; mat3 ejes = mat3(vEx, vEy, ez); int cara = a.x > a.y && a.x > a.z ? 0 : a.y > a.z ? 1 : 2;
    if (capa == MADERA || capa == CORTEZA) { // la veta sigue el largo de la tabla: el largo viene en el número de la pieza (0 x, 1 y, 2 z)
      int largo = uHorneado > 0.5 ? int(min(suyo * 3.0, 2.0)) : (cara == 1 ? 2 : 1), corto = 3 - largo - cara; if (cara == largo) { largo = (cara + 1) % 3; corto = (cara + 2) % 3; } float g = fract(suyo * 3.0) * 17.0; uv = vec2(q[corto] * 1.25 + g, q[largo] * 0.42 + g * 0.37); T = ejes[corto]; B = ejes[largo];
    } else if (capa == TEJA) { vec2 baja = normalize(vNObjeto.xz + vec2(1e-4, 0.0)); vec3 lado = vec3(-baja.y, 0.0, baja.x); uv = vec2(dot(q, lado), (dot(q.xz, baja) - q.y) * 0.72); T = ejes * lado; B = normalize(ejes * vec3(baja.x, -length(vNObjeto.xz) / max(vNObjeto.y, 0.05), baja.y)); }
    else { uv = cara == 0 ? q.zy : cara == 1 ? q.xz : q.xy; T = cara == 0 ? ez : vEx; B = cara == 1 ? ez : vEy; uv += suyo * 5.3; }
    uv *= ESCALA[int(capa)]; if (capa == AGUA) uv += uT * uViva * vec2(0.031, 0.022); vec4 t = texture(uCapas, vec3(uv, capa)); if (capa == AGUA) { t = vec4(0.5, t.gb, 1.0); if (cara == 1) { vec3 w = dondeCae(q.xz); t.gb += w.yz; espuma = w.x; } } color *= t.r * 2.0 * (0.90 + 0.20 * suyo); rug = clamp(rug + (0.5 - t.a) * 0.22, 0.10, 1.0); ao *= 0.72 + 0.28 * smoothstep(0.10, 0.55, t.a); n = normalize(n + (T * (t.g * 2.0 - 1.0) + B * (t.b * 2.0 - 1.0)) * 0.85); color = mix(color, vec3(0.62, 0.72, 0.74), espuma); rug = mix(rug, 0.7, espuma); emite = color * luz;
  } else if (trama == ${CHORRO}) { // agua que cae: transparente por el centro, con hebras claras que bajan y se van rompiendo
    vec3 q = vObjeto * uEscalaTrama; float baja = uT * uViva, g = floor(atan(q.x, q.z) / SEXTO) * 7.0, giro = atan(vNObjeto.x, vNObjeto.z), cae = smoothstep(1.30, 0.36, q.y), filo = 1.0 - abs(dot(n, v));
    float h = 0.62 * ruido(vec2(giro * 1.7 + g, q.y * 3.4 + baja * 3.0)) + 0.38 * ruido(vec2(giro * 3.9 - g, q.y * 9.0 + baja * 5.2)), hebra = smoothstep(mix(0.34, 0.46, cae), mix(0.52, 0.66, cae), h);
    ve *= clamp(mix(0.26, 0.92, hebra) + 0.45 * filo * filo, 0.0, 1.0); color *= mix(0.62, 1.10, hebra); rug = 0.10; ao = 1.0; pasa = 0.35; emite = vec3(0.0);
  } else if (trama == ${TELA}) { float h = sin(vObjeto.x * 260.0) * sin(vObjeto.y * 260.0 + vObjeto.z * 180.0); color *= 1.0 + 0.05 * h * smoothstep(6.0, 1.5, lejos); rug = 0.92; pasa = uHorneado > 0.5 ? 0.45 : 0.0; emite = color * luz; }
  else if (trama >= ${DE_PERSONA.PELO}) { // personas
    vec3 nq = normalize(vNObjeto), ez = cross(vEx, vEy); mat3 ejes = mat3(vEx, vEy, ez); emite = vec3(0.0); vestir(trama, vObjeto, nq, suyo, vCual, max(dot(n, v), 0.0), color, metal, rug, ao, hebra, seda, carne, pelusa, emite); n = normalize(ejes * nq); hebra = ejes * hebra; emite += color * luz;
  } else if (trama > 0) {
    const float ESCALA[7] = float[7](1.0, 1.0, 1.7, 0.8, 2.4, 3.2, 1.1); vec3 q = vObjeto * uEscalaTrama * ESCALA[trama] * 0.62 + suyo * 7.31, a = abs(vNObjeto), T, B, ez = cross(vEx, vEy); vec2 uv;
    if (a.x > a.y && a.x > a.z) { uv = q.yz; T = vEy; B = ez; } else if (a.y > a.z) { uv = q.xz; T = vEx; B = ez; } else { uv = q.xy; T = vEx; B = vEy; }
    vec4 t = texture(uTramas, vec3(uv, float(trama - 1))); color *= (t.r * 2.0) * (trama == 1 ? 0.88 + 0.24 * suyo : 1.0); rug = clamp(rug + (t.a - 0.5) * 0.5, 0.08, 1.0); n = normalize(n + (T * (t.g * 2.0 - 1.0) + B * (t.b * 2.0 - 1.0)) * (trama == 5 ? 0.9 : 0.62)); emite = color * luz;
    if (trama == ${TRAMA.ROCA}) { float seca = smoothstep(${(NIVEL_MAR + 0.02).toFixed(2)}, ${(NIVEL_MAR + 0.30).toFixed(2)}, vP.y), musgo = smoothstep(0.42, 0.78, n.y + (t.r - 0.5) * 0.7) * smoothstep(0.10, 0.45, vP.y); color = mix(color * mix(0.42, 1.0, seca), verdeDe(mix(vec3(0.075, 0.125, 0.026), vec3(0.165, 0.190, 0.045), t.r)), musgo); rug = mix(0.25, 0.94, seca); }
  }
  if (vRoto > 0.01) { // hollín a manchas, cada cara con su plano (proyectado en diagonal salían vetas), brasas finas en el borde y la luz propia casi apagada
    vec3 cara = abs(vNObjeto); vec2 en = cara.x > cara.y && cara.x > cara.z ? vObjeto.zy : cara.y > cara.z ? vObjeto.xz : vObjeto.xy;
    float fino = textureLod(uTramas, vec3(en * 1.9 + 0.37, 2.0), 0.0).r, m = textureLod(uTramas, vec3(en * 0.31, 2.0), 1.0).r * 0.72 + fino * 0.38, limite = 1.0 - vRoto * 0.95, q = smoothstep(limite - 0.16, limite + 0.10, m);
    color *= mix(1.0, 0.86, vRoto) * mix(1.0, 0.16, q); metal *= 1.0 - q; rug = mix(rug, 0.95, q);
    emite *= mix(1.0, 0.10 + 0.3 * step(0.86, fract(uT * 1.7 + vObjeto.x)) * uViva, vRoto);
    emite += vec3(1.5, 0.27, 0.03) * smoothstep(limite + 0.02, limite + 0.05, m) * (1.0 - smoothstep(limite + 0.05, limite + 0.09, m)) * smoothstep(0.52, 0.80, fino) * (0.7 + 0.3 * sin(uT * 3.0 + vObjeto.z * 5.0 + vObjeto.y * 3.0) * uViva);
  }
  float sol = alSol(vP, normalize(vN)); vec3 c = iluminar(vP, n, v, color, metal, rug, ao, sol);
#ifdef LIGERO
  float detras = sol;
#else
  float detras = trama >= ${DE_PERSONA.PELO} ? alSol(vP + n * 0.05, SOL) : 0.0;
#endif
  if (trama >= ${DE_PERSONA.PELO}) c += luzDePersona(n, v, hebra, color, ao, sol, detras, seda, carne, pelusa);
  if (pasa > 0.0) c += color * C_SOL * sol * pasa * (0.42 * max(-dot(n, SOL), 0.0) + 0.75 * pow(max(dot(-v, SOL), 0.0), 3.0)) * vec3(1.05, 1.0, 0.55);
  if (vP.y < NIVEL_AGUA) c = bajoAgua(c, vP, NIVEL_AGUA, 0.0);
  o = vec4(conBruma(c + emite, -v, lejos), ve);
}`.replace('void main(){', `const float NIVEL_AGUA = ${NIVEL_MAR.toFixed(2)};\nvoid main(){`);
const FS_HUECO = `#version 300 es
precision mediump float;
in vec3 vP;
void main(){ if (vP.y < -0.6) discard; }`;

const VS_PIEZA = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iPos; layout(location=3) in vec3 iTam; layout(location=4) in vec2 iGiro; layout(location=5) in vec3 iColor; layout(location=6) in vec2 iLuz;
uniform mat4 uVP; out vec3 vP, vN; flat out vec3 vColor; flat out vec2 vLuz;
vec3 girar(vec3 v){ float c = cos(iGiro.y), s = sin(iGiro.y); v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); c = cos(iGiro.x); s = sin(iGiro.x); return vec3(c * v.x + s * v.z, v.y, c * v.z - s * v.x); }
void main(){ vP = girar(aPos * iTam) + iPos; vN = girar(aNormal / iTam); vColor = iColor; vLuz = iLuz; gl_Position = uVP * vec4(vP, 1.0); }`;
const FS_PIEZA = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN; flat in vec3 vColor; flat in vec2 vLuz; out vec4 o;
${GLSL_DIA}
${GLSL_CALADO}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos; float ve = cuantoSeVe(lejos, 0.0); if (ve < 0.02) discard;
#ifdef LIGERO
  if (ve < calado(gl_FragCoord.xy)) discard;
#endif
  vec3 n = normalize(vN), c = iluminar(vP, n, v, vColor * 1.18, 0.0, mix(0.92, 0.24, vLuz.y), mix(0.55, 1.0, smoothstep(0.0, 0.40, vP.y)), alSol(vP, n)) + vColor * vLuz.x * 2.6; o = vec4(conBruma(c, -v, lejos), ve);
}`;
const MODELOS = Object.freeze({ fragmento: FS_CUERPO, fsSombra: FS_HUECO, mueve: MUEVE });
export const fuentesCuerpos = () => [...crearMallasVivas.fuentes(MODELOS), [VS_PIEZA, FS_PIEZA], [VS_PIEZA, FS_HUECO]];

export function crearCuerpos(gl, calidad = 'alta') {
  const mallas = crearMallasVivas(gl, { ...MODELOS, filas: FILAS, tramaDe: tramaDeSuelo }), pPieza = programa(gl, VS_PIEZA, FS_PIEZA, 'suelo-pieza'), pHueco = programa(gl, VS_PIEZA, FS_HUECO, 'suelo-pieza-sombra');
  const lado = SOMBRA[calidad] || SOMBRA.media, mapa = gl.createTexture(), marco = gl.createFramebuffer(), vpSombra = matrizSombra(); gl.bindTexture(gl.TEXTURE_2D, mapa); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, mapa, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
  const formas = crearMallas().map(({ v, indices }) => { const a = gl.createBuffer(), b = gl.createBuffer(); gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, a); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW); return { a, b, n: indices.length }; });
  const crearTanda = (uso) => formas.map((m) => {
    const vao = gl.createVertexArray(), datos = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.a); for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.bindBuffer(gl.ARRAY_BUFFER, datos); [[2, 3, 0], [3, 3, 3], [4, 2, 6], [5, 3, 8], [6, 2, 11]].forEach(([sitio, n, desde]) => { gl.enableVertexAttribArray(sitio); gl.vertexAttribPointer(sitio, n, gl.FLOAT, false, DATOS_POR_PIEZA * 4, desde * 4); gl.vertexAttribDivisor(sitio, 1); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.b); gl.bindVertexArray(null); return { vao, datos, uso, indices: m.n, piezas: 0 };
  });
  const tandas = { fijas: crearTanda(gl.STATIC_DRAW), vivas: crearTanda(gl.DYNAMIC_DRAW), bulto: crearTanda(gl.DYNAMIC_DRAW) };
  const subir = (tanda, listas) => tanda.forEach((t, i) => { t.piezas = listas[i].length / DATOS_POR_PIEZA; if (t.piezas) { gl.bindBuffer(gl.ARRAY_BUFFER, t.datos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(listas[i]), t.uso); } });
  const pintar = (...cuales) => { for (const t of cuales.flat()) if (t.piezas) { gl.bindVertexArray(t.vao); gl.drawElementsInstanced(gl.TRIANGLES, t.indices, gl.UNSIGNED_SHORT, 0, t.piezas); } gl.bindVertexArray(null); };
  return {
    mallas, vpSombra, sombra: mapa, lado,
    /** Las piezas sencillas: `fijas` cuando cambia la colonia, `vivas` y `bulto` (solo hace sombra) en cada cuadro. */
    poner(cual, lista) { subir(tandas[cual], lista.listas); },
    /** Antes de abrir el marco de luz: prepara las copias y su sombra. */
    preparar(copias, aire, conSombra = true) {
      mallas.preparar(copias); if (!conSombra) return; gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.viewport(0, 0, lado, lado); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2.5); mallas.pintar({ uVP: vpSombra, uAire: aire }, true); gl.useProgram(pHueco.p); uniformes(gl, pHueco, { uVP: vpSombra }); pintar(tandas.fijas, tandas.vivas, tandas.bulto); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    /** Con el marco puesto. */
    dibujar(comunes, { texturas, tramas, foco, aire }) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.activeTexture(gl.TEXTURE0 + UNIDAD.CAPAS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texturas); gl.activeTexture(gl.TEXTURE0 + UNIDAD.TRAMAS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tramas);
      mallas.pintar({ ...comunes, uFoco: foco, uAire: aire, uCapas: UNIDAD.CAPAS, uTramas: UNIDAD.TRAMAS }); gl.useProgram(pPieza.p); uniformes(gl, pPieza, { ...comunes, uFoco: foco }); pintar(tandas.fijas, tandas.vivas); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    },
    medida: () => ({ ...mallas.medida(), sombra: lado }),
    liberar() { mallas.liberar(); gl.deleteTexture(mapa); gl.deleteFramebuffer(marco); for (const p of [pPieza, pHueco]) gl.deleteProgram(p.p); for (const t of Object.values(tandas).flat()) { gl.deleteVertexArray(t.vao); gl.deleteBuffer(t.datos); } for (const f of formas) { gl.deleteBuffer(f.a); gl.deleteBuffer(f.b); } },
  };
}
