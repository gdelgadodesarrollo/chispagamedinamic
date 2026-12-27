// Lo sólido de la órbita: estación, naves, baliza, cápsulas y rocas. Luz del Sol con sombra propia, el azul que devuelve el planeta,
// el cielo reflejado según lo pulida que esté cada pieza, y las tramas de cerca. Todo en luz sin recortar: lo revela luz.js.
import { crearMallasVivas } from '../mallas.js';
import { GLSL_CALADO } from './glsl.js';
import { GLSL_CAPA, tramaDe } from './tramas.js';
import { GLSL_PANTALLA } from './pantallas.js';

const SOMBRA = Object.freeze({ alta: 2048, media: 1024, baja: 0 }), MITAD = 7.2, HONDO = 24; // cuánto espacio cubre la sombra, en unidades
const UNIDAD = Object.freeze({ SOMBRA: 1, CIELO: 5, TRAMAS: 6 });
const FILAS = 256; // copias por cuadro: rocas con sus vetas, cristales sueltos, escoltas, tropas y lo fijo
export const LUCES_MAX = 8, MARCAS_MAX = 14;

const FS_SOLIDO = `#version 300 es
precision highp float; precision highp sampler2DArray; precision highp sampler2DShadow;
in vec3 vP, vN, vObjeto, vNObjeto, vEx, vEy; in vec2 vUv; flat in vec4 vColor; flat in vec4 vMat; flat in float vRoto, vVer, vCual; out vec4 o;
uniform vec3 uOjo, uSol, uColorSol, uColorPlaneta, uRelleno; uniform vec4 uPlaneta; uniform float uT, uViva, uHorneado, uEscalaTrama, uConSombra, uPixSombra;
uniform vec4 uLuces[${LUCES_MAX}]; uniform vec3 uColorLuz[${LUCES_MAX}]; uniform int uNLuces;
uniform vec4 uMarcas[${MARCAS_MAX}]; uniform vec2 uQuema[${MARCAS_MAX}]; uniform int uNMarcas; // golpes: dónde y hasta dónde llega cada uno; cuánto quema y lo caliente que sigue
uniform samplerCube uCielo; uniform sampler2DArray uTramas; uniform sampler2DShadow uSombra; uniform mat4 uVPSombra;
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${GLSL_CALADO}
${GLSL_CAPA}
${GLSL_PANTALLA}
float alSol(vec3 n){
  if (uConSombra < 0.5) return 1.0;
  vec3 q = (uVPSombra * vec4(vP + n * 0.022, 1.0)).xyz * 0.5 + 0.5; if (any(greaterThan(abs(q - 0.5), vec3(0.498)))) return 1.0;
  float s = 0.0; for (int i = 0; i < 9; i++) s += texture(uSombra, vec3(q.xy + (vec2(float(i % 3), float(i / 3)) - 1.0) * uPixSombra, q.z - 0.0007)); return s / 9.0;
}
// Lo que se ve al mirar hacia r: el cielo o el planeta con su cara de día. Cuanto más áspera la pieza, más borroso.
vec3 entorno(vec3 r, float rug){
  vec3 c = textureLod(uCielo, r, rug * 6.5).rgb * 1.6, d = uPlaneta.xyz - vP; float L = length(d); d /= L;
  float b = dot(r, d), s = uPlaneta.w / L, cs = sqrt(max(1.0 - s * s, 0.0)), e = 0.012 + rug * 0.60, m = smoothstep(cs - e, cs + e, b);
  vec3 h = normalize(r * (L * b - sqrt(max(uPlaneta.w * uPlaneta.w - L * L * (1.0 - b * b), 0.0))) - d * L);
  float dia = smoothstep(-0.18, 0.40, dot(h, uSol)), borde = smoothstep(cs + 0.10, cs, b);
  return mix(c, uColorPlaneta * dia * (1.0 + 0.7 * borde * vec3(0.5, 0.9, 1.5)) + vec3(0.003, 0.007, 0.016), m);
}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos;
  float ve = cuantoSeVe(lejos, vVer); if (ve < 0.02) discard;
  vec3 n = normalize(vN), color = vColor.rgb; if (dot(n, v) < 0.0 && !gl_FrontFacing) n = -n;
  float ao = uHorneado > 0.5 ? vUv.x : 1.0, suyo = uHorneado > 0.5 ? vUv.y : 0.5, metal = vMat.x, rug = max(vMat.y, 0.06), luz = vColor.a; int trama = int(vMat.w + 0.5);
  vec3 emite = color * luz;
  if (trama == 7) { // ventanas: unas encendidas y otras no; de lejos, su media
    ao = 1.0; color = vec3(0.020, 0.024, 0.030); metal = 0.1; emite = vec3(0.0);
    if (vUv.x > -5.0) {
      vec2 c = floor(vUv), f = vUv - c, w = max(fwidth(vUv), vec2(1e-4)); float a = azar(c + 3.0), tono = azar(c + 71.0);
      vec2 k = clamp((f - vec2(0.16, 0.20)) / w + 0.5, 0.0, 1.0) * clamp((vec2(0.84, 0.80) - f) / w + 0.5, 0.0, 1.0); float lejana = smoothstep(0.35, 1.1, max(w.x, w.y)), hay = mix(k.x * k.y * (a > 0.26 ? 0.55 + 0.75 * fract(a * 17.0) : 0.03), 0.36, lejana);
      emite = mix(vColor.rgb, tono > 0.80 ? vec3(0.55, 0.85, 1.0) : tono > 0.62 ? vec3(1.0, 0.86, 0.66) : vColor.rgb, 1.0 - lejana) * luz * hay; rug = mix(0.35, 0.08, k.x * k.y);
    }
  } else if (trama == 8) { // cristal: la luz lo cruza, se ven grietas dentro y el canto brilla. El de una veta se cae cuando ya se ha sacado su parte
    if (suyo > vCual) discard;
    vec3 dentro = refract(-v, n, 0.64); float grieta = textureLod(uTramas, vec3(vObjeto.xy * 1.7 + vObjeto.z * 1.3 + dentro.xy * 0.30, 2.0), 1.5).r, cruza = max(dot(dentro, uSol), 0.0), canto = 1.0 - abs(dot(n, v)), faceta = 0.5 + 0.5 * dot(n, normalize(uSol + vec3(0.0, 0.5, 0.0))); faceta *= faceta;
    emite = color * luz * (0.05 + 0.50 * faceta + 0.45 * cruza * cruza + 0.42 * smoothstep(0.36, 0.62, grieta) * (0.25 + faceta) + 0.60 * canto * canto * canto) * mix(0.30, 1.0, ao); color *= 0.60;
  } else if (trama == 11) { // una pantalla encendida, bajo su cristal
    ao = 1.0; metal = 0.0; rug = 0.10; color = vec3(0.004, 0.007, 0.010); emite = enPantalla(vUv, uT * uViva) * luz;
  } else if (trama > 0) {
    const float ESCALA[13] = float[13](1.0, 1.0, 1.7, 0.8, 2.4, 3.2, 1.1, 1.0, 1.0, 4.2, 5.2, 1.0, 1.6);
    vec3 q = vObjeto * uEscalaTrama * ESCALA[trama] + suyo * 7.31, gx = dFdx(q), gy = dFdy(q), a = abs(vNObjeto), T, B, ez = cross(vEx, vEy); vec2 uv, dx, dy;
    if (a.x > a.y && a.x > a.z) { uv = q.yz; dx = gx.yz; dy = gy.yz; T = vEy; B = ez; } else if (a.y > a.z) { uv = q.xz; dx = gx.xz; dy = gy.xz; T = vEx; B = ez; } else { uv = q.xy; dx = gx.xy; dy = gy.xy; T = vEx; B = vEy; }
    vec4 t = textureGrad(uTramas, vec3(uv, capaDe(trama)), dx, dy);
    color *= (t.r * 2.0) * (trama == 1 ? 0.86 + 0.28 * suyo : 1.0); rug = clamp(rug + (t.a - 0.5) * 0.55, 0.07, 1.0); n = normalize(n + (T * (t.g * 2.0 - 1.0) + B * (t.b * 2.0 - 1.0)) * (trama == 5 ? 0.9 : 0.75)); emite = color * luz;
  }
  // Pieza averiada: quemada a manchas, con brasas en los bordes y la luz propia casi apagada
  if (vRoto > 0.01) {
    float m = textureLod(uTramas, vec3(vObjeto.xy * 1.3 + vObjeto.z * 0.9, 2.0), 1.0).r, limite = 1.0 - vRoto * 0.85, quemado = smoothstep(limite - 0.12, limite + 0.06, m * 1.1);
    color *= mix(1.0, 0.10, quemado); metal *= 1.0 - quemado; rug = mix(rug, 0.95, quemado); emite *= mix(1.0, 0.10 + 0.3 * step(0.86, fract(uT * 1.7 + vObjeto.x)) * uViva, vRoto);
    emite += vec3(5.0, 1.05, 0.12) * quemado * (1.0 - smoothstep(limite + 0.06, limite + 0.24, m * 1.1)) * (0.75 + 0.25 * sin(uT * 7.0 + vObjeto.z * 9.0) * uViva);
  }
  // Golpes de disparo: el tizne con el borde roto, y al rojo mientras no se enfría
  if (uNMarcas > 0) {
    float q = 0.0, brasa = 0.0;
    for (int i = 0; i < ${MARCAS_MAX}; i++) { if (i >= uNMarcas) break; vec3 e = vP - uMarcas[i].xyz; float k = 1.0 - dot(e, e) / (uMarcas[i].w * uMarcas[i].w); if (k > 0.0) { k *= 0.4 + 0.6 * uQuema[i].x; q = max(q, k); brasa = max(brasa, k * uQuema[i].y); } }
    if (q > 0.0) {
      float m = textureLod(uTramas, vec3(vObjeto.xy * 2.1 + vObjeto.z * 1.7, 2.0), 1.0).r, tizne = smoothstep(0.16, 0.52, q + (m - 0.5) * 0.55);
      color *= mix(1.0, 0.07, tizne); metal *= 1.0 - 0.6 * tizne; rug = mix(rug, 0.92, tizne); emite *= 1.0 - 0.85 * tizne; emite += vec3(6.5, 1.5, 0.20) * brasa * brasa * smoothstep(0.35, 0.95, q + (m - 0.5) * 0.9);
    }
  }
  float nv = max(dot(n, v), 0.001), nl = max(dot(n, uSol), 0.0), libre = nl > 0.0 ? alSol(normalize(vN)) : 0.0; nl *= libre;
  vec3 f0 = mix(vec3(0.04), color, metal), mate = color * (1.0 - metal), L = uPlaneta.xyz - vP; float cerca = uPlaneta.w / length(L); L = normalize(L);
  // Difusa: Sol, planeta, un relleno frío desde la cámara para que lo de delante se lea, y las luces cercanas
  vec3 rebote = uColorPlaneta * cerca * cerca * (0.62 * smoothstep(-0.35, 1.0, dot(n, L))), c = (mate + 0.12 * color * metal) * (rebote * ao + uRelleno * ao * (0.45 + 0.55 * max(dot(n, normalize(v + vec3(0.0, 0.55, 0.0))), 0.0)));
  c += mate * uColorSol * nl * mix(0.62, 1.0, ao);
  vec3 h = normalize(uSol + v); float nh = max(dot(n, h), 0.0), a2 = rug * rug * rug * rug, d = nh * nh * (a2 - 1.0) + 1.0, k = (rug + 1.0) * (rug + 1.0) / 8.0;
  if (nl > 0.0) c += uColorSol * nl * (f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0)) * min(a2 / (d * d * 4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)), 14.0);
  for (int i = 0; i < ${LUCES_MAX}; i++) {
    if (i >= uNLuces) break;
    vec3 l = uLuces[i].xyz - vP; float d2 = dot(l, l), nd; l /= sqrt(d2); nd = max(dot(n, l) * 0.8 + 0.2, 0.0) * ao; vec3 q = normalize(l + v); float bn = pow(max(dot(n, q), 0.0), mix(90.0, 6.0, rug));
    c += (mate * nd + f0 * bn * nd * (1.0 - rug) * 4.0) * uColorLuz[i] * uLuces[i].w / (0.02 + d2 * 3.0);
  }
  vec3 r = reflect(-v, n); c += entorno(r, rug) * (f0 + (max(vec3(1.0 - rug), f0) - f0) * pow(1.0 - nv, 5.0)) * mix(ao * ao, 1.0, 0.15);
  o = vec4(c + emite, ve);
}`;
const FS_SOMBRA = `#version 300 es
precision mediump float;
void main(){}`;

const escala = (a, b, k) => a.map((v, i) => v + b[i] * k), cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unidad = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

/** La matriz con la que el Sol ve la zona de juego. Va a saltos de un punto de la sombra: si no, los bordes tiemblan al moverse. */
export function matrizSombra(sol, centro, lado) {
  const x = unidad(cruz(Math.abs(sol[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], sol)), y = cruz(sol, x), paso = 2 * MITAD / lado, cx = Math.round(punto(centro, x) / paso) * paso, cy = Math.round(punto(centro, y) / paso) * paso, cz = punto(centro, sol);
  const a = 1 / MITAD, b = -2 / HONDO;
  return new Float32Array([x[0] * a, y[0] * a, sol[0] * b, 0, x[1] * a, y[1] * a, sol[1] * b, 0, x[2] * a, y[2] * a, sol[2] * b, 0, -cx * a, -cy * a, -cz * b, 1]);
}

export function crearSolidos(gl, calidad = 'alta') {
  const mallas = crearMallasVivas(gl, { fragmento: FS_SOLIDO, fsSombra: FS_SOMBRA, filas: FILAS, tramaDe });
  const lado = SOMBRA[calidad] ?? SOMBRA.media; let sombra = null, vpSombra = null;
  if (lado) {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, lado, lado);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null); sombra = { t, f };
  }
  const luces = new Float32Array(LUCES_MAX * 4), colores = new Float32Array(LUCES_MAX * 3), sitios = new Float32Array(MARCAS_MAX * 4), quema = new Float32Array(MARCAS_MAX * 2);
  return {
    mallas,
    /** Antes de abrir el marco de luz: prepara las copias y su sombra. `centro`: por dónde se juega. */
    preparar(copias, { sol, centro }) {
      mallas.preparar(copias); vpSombra = null;
      if (!sombra || !copias.length) return;
      vpSombra = matrizSombra(sol, centro, lado); gl.bindFramebuffer(gl.FRAMEBUFFER, sombra.f); gl.viewport(0, 0, lado, lado); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); mallas.pintar({ uVP: vpSombra }, true); gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    /** Con el marco puesto. `planeta`: { pos, radio, color }. `focos`: [{ pos, color, fuerza }], las más importantes primero. */
    dibujar({ camara, sol, colorSol, planeta, relleno, focos = [], marcas = [], foco = [0, 0, 1, 0], cielo, tramas, t, calma }) {
      const n = Math.min(focos.length, LUCES_MAX); for (let i = 0; i < n; i++) { luces.set([...focos[i].pos, focos[i].fuerza], i * 4); colores.set(focos[i].color, i * 3); }
      const golpes = Math.min(marcas.length, MARCAS_MAX); for (let i = 0; i < golpes; i++) { sitios.set([...marcas[i].pos, marcas[i].radio], i * 4); quema.set([marcas[i].fuerza, marcas[i].calor], i * 2); }
      gl.activeTexture(gl.TEXTURE0 + UNIDAD.CIELO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cielo); gl.activeTexture(gl.TEXTURE0 + UNIDAD.TRAMAS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tramas); gl.activeTexture(gl.TEXTURE0 + UNIDAD.SOMBRA); gl.bindTexture(gl.TEXTURE_2D, sombra?.t || null); gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      mallas.pintar({
        uVP: camara.vp, uOjo: camara.ojo, uSol: sol, uColorSol: colorSol, uPlaneta: [...planeta.pos, planeta.radio], uColorPlaneta: planeta.color, uRelleno: relleno, uFoco: foco, uT: t, uViva: calma ? 0 : 1,
        uLuces: luces, uColorLuz: colores, uNLuces: n, uMarcas: sitios, uQuema: quema, uNMarcas: golpes, uCielo: UNIDAD.CIELO, uTramas: UNIDAD.TRAMAS, uSombra: UNIDAD.SOMBRA, uConSombra: vpSombra ? 1 : 0, uPixSombra: lado ? 1 / lado : 0, ...(vpSombra ? { uVPSombra: vpSombra } : {}),
      });
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.DEPTH_TEST);
      for (const [u, k] of [[UNIDAD.CIELO, gl.TEXTURE_CUBE_MAP], [UNIDAD.TRAMAS, gl.TEXTURE_2D_ARRAY], [UNIDAD.SOMBRA, gl.TEXTURE_2D]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k, null); } gl.activeTexture(gl.TEXTURE0);
    },
    medida: () => ({ ...mallas.medida(), sombra: lado }),
    liberar() { mallas.liberar(); if (sombra) { gl.deleteTexture(sombra.t); gl.deleteFramebuffer(sombra.f); } },
  };
}
export const fuentesSolidos = () => crearMallasVivas.fuentes({ fragmento: FS_SOLIDO, fsSombra: FS_SOMBRA });
export { escala, cruz, unidad, punto };
