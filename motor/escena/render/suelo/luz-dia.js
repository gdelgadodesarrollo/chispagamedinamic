// La luz de la colonia: una tarde larga, con el Sol bajo a un lado. Aquí están los colores y el GLSL que comparten el suelo, la hierba,
// el mar, los edificios y las personas: así todo recibe la misma sombra, el mismo cielo y la misma bruma.
export const SOL = Object.freeze([-0.5145, 0.7203, 0.4648]);            // hacia la luz: baja, a la izquierda y algo de frente al llegar
export const COLOR_SOL = Object.freeze([2.95, 2.62, 2.20]);
export const REBOTE = Object.freeze([0.150, 0.165, 0.120]);           // lo que devuelven la hierba y la arena
export const LUCES_MAX = 10;
export const UNIDAD = Object.freeze({ SOMBRA: 1, MAPA: 2, FILAS: 3, PANELES: 4, CIELO: 5, TRAMAS: 6, AZAR: 7, CAPAS: 8, CLARO: 9, CRUDA: 10 });
const v3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;

export const GLSL_DIA = `
uniform vec3 uTonoCielo, uTonoSol, uTonoMar; uniform vec4 uVerde; // el clima de cada mundo (climas.js); en casa no cambian nada
#define C_SOL (${v3(COLOR_SOL)} * uTonoSol)
const vec3 SOL = ${v3(SOL)}, REBOTE = ${v3(REBOTE)};
uniform vec3 uOjo; uniform float uT, uViva, uDano; // uViva: 0 sin movimiento que moleste
uniform highp samplerCube uCielo; uniform highp sampler2DShadow uSombra; uniform mat4 uVPSombra; uniform float uConSombra, uPixSombra;
uniform vec4 uLuces[${LUCES_MAX}]; uniform vec3 uColorLuz[${LUCES_MAX}]; uniform highp int uNLuces;
// Donde el Sol roza la superficie, el mapa de sombras no distingue: se mide algo más afuera y se apaga con suavidad, o saldrían rayas.
float alSol(vec3 p, vec3 n){
  if (uConSombra < 0.5) return 1.0;
  float roza = 1.0 - min(abs(dot(n, SOL)) * 2.2, 1.0); vec3 q = (uVPSombra * vec4(p + n * (0.026 + 0.034 * roza), 1.0)).xyz * 0.5 + 0.5; if (any(greaterThan(abs(q - 0.5), vec3(0.498)))) return 1.0;
#ifdef BASICO
  return textureLod(uSombra, vec3(q.xy, q.z - 0.0016), 0.0) * smoothstep(0.0, 0.20, abs(dot(n, SOL))); // una lectura: la tarjeta ya mezcla los cuatro puntos vecinos
#elif defined(LIGERO)
  vec2 d = vec2(0.62, 0.38) * uPixSombra * 1.5; float z = q.z - 0.0012; // cuatro lecturas en vez de nueve, giradas para que el borde no salga a escalones
  return 0.25 * (textureLod(uSombra, vec3(q.xy + d, z), 0.0) + textureLod(uSombra, vec3(q.xy - d, z), 0.0) + textureLod(uSombra, vec3(q.xy + vec2(-d.y, d.x), z), 0.0) + textureLod(uSombra, vec3(q.xy + vec2(d.y, -d.x), z), 0.0)) * smoothstep(0.0, 0.20, abs(dot(n, SOL)));
#else
  float s = 0.0; for (int i = 0; i < 9; i++) s += textureLod(uSombra, vec3(q.xy + (vec2(float(i % 3), float(i / 3)) - 1.0) * uPixSombra * 1.35, q.z - 0.0008), 0.0);
  return s / 9.0 * smoothstep(0.0, 0.20, abs(dot(n, SOL)));
#endif
}
vec3 delCielo(vec3 n, float nivel){ return textureLod(uCielo, n, nivel).rgb * uTonoCielo; }
vec3 verdeDe(vec3 c){ return mix(c, uVerde.rgb * dot(c, vec3(0.30, 0.59, 0.11)), uVerde.a); }
vec3 cieloDe(vec3 n, float rug){ return delCielo(n, rug * 7.0); }
/** Bruma: lejos, todo se va al color del horizonte en ese rumbo. El mar la lleva más fina: así llega azul hasta la raya. */
vec3 conBrumaDe(vec3 c, vec3 d, float lejos, float fina){
  float k = 1.0 - exp(-max(lejos - 20.0, 0.0) * mix(fina, 0.013, uDano)); return mix(c, delCielo(normalize(vec3(d.x, 0.045, d.z)), 4.0) * mix(vec3(0.95), vec3(0.80, 0.72, 0.68), uDano), k);
}
vec3 conBruma(vec3 c, vec3 d, float lejos){ return conBrumaDe(c, d, lejos, 0.0058); }
// La luz que llega a un punto y la que devuelve hacia v. sol: cuánto le da (0, a la sombra). ao: cuánto cielo ve.
vec3 iluminar(vec3 p, vec3 n, vec3 v, vec3 color, float metal, float rug, float ao, float sol){
  float nv = max(dot(n, v), 0.001), nl = max(dot(n, SOL), 0.0) * sol * mix(1.0, 0.72, uDano); vec3 f0 = mix(vec3(0.04), color, metal), mate = color * (1.0 - metal);
  vec3 c = (mate + 0.16 * color * metal) * (delCielo(n, 8.0) * ao + REBOTE * C_SOL * ao * (0.55 - 0.45 * n.y)) + mate * C_SOL * nl * mix(0.72, 1.0, ao);
  vec3 h = normalize(SOL + v); float nh = max(dot(n, h), 0.0), a2 = rug * rug * rug * rug, d = nh * nh * (a2 - 1.0) + 1.0, k = (rug + 1.0) * (rug + 1.0) / 8.0;
  if (nl > 0.0) c += C_SOL * nl * (f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0)) * min(a2 / (d * d * 4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)), 9.0);
  for (int i = 0; i < ${LUCES_MAX}; i++) {
    if (i >= uNLuces) break;
    vec3 l = uLuces[i].xyz - p; float d2 = dot(l, l);
#ifdef LIGERO
    if (d2 > 30.0) continue; // tan lejos ya casi no alumbra
#endif
    l /= sqrt(d2); float nd = max(dot(n, l) * 0.8 + 0.2, 0.0) * mix(0.5, 1.0, ao), bn = pow(max(dot(n, normalize(l + v)), 0.0), mix(90.0, 6.0, rug));
    c += (mate * nd + f0 * bn * nd * (1.0 - rug) * 3.0) * uColorLuz[i] * uLuces[i].w / (0.12 + d2 * 1.6);
  }
#ifdef LIGERO
  if (rug > 0.66) return c + delCielo(n, 6.0) * f0 * ao * ao; // lo mate no refleja nada que se distinga
#endif
  vec3 r = reflect(-v, n); return c + cieloDe(r, rug) * (f0 + (max(vec3(1.0 - rug), f0) - f0) * pow(1.0 - nv, 5.0)) * ao * ao;
}
// Bajo el agua: se apaga primero el rojo, y las olas dibujan mallas de luz.
vec3 bajoAgua(vec3 c, vec3 p, float nivel, float malla){ float h = max(nivel - p.y, 0.0); return c * exp(-h * vec3(2.6, 0.62, 0.46)) * (1.0 + malla * 1.5 * smoothstep(0.0, 0.12, h) * exp(-h * 1.1)); }
`;

/** Lo justo para un vértice: la posición de la cámara y si le da el Sol, con una sola lectura. La sombra se lee sin comparar (unidad CRUDA):
 *  Direct3D no admite la comparación en los vértices, y el fallo no sale al enlazar sino al dibujar, con el proceso de la tarjeta caído. */
export const GLSL_DIA_VERTICE = `
uniform vec3 uOjo; uniform float uT, uViva; uniform highp sampler2D uCruda; uniform mat4 uVPSombra;
float solEn(vec3 p){ vec3 q = (uVPSombra * vec4(p, 1.0)).xyz * 0.5 + 0.5; return step(q.z - 0.0014, textureLod(uCruda, clamp(q.xy, 0.0, 1.0), 0.0).r); }
`;

const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unidad = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
/** La colonia entera cabe en un solo mapa de sombra, siempre el mismo: los bordes no tiemblan al andar. */
export function matrizSombra(medio = 22, cerca = 0, lejos = 68) {
  const z = SOL, x = unidad(cruz([0, 1, 0], z)), y = cruz(z, x), a = 1 / medio, b = -2 / (lejos - cerca), atras = 34; // mira al centro desde 22 unidades
  return new Float32Array([x[0] * a, y[0] * a, z[0] * b, 0, x[1] * a, y[1] * a, z[1] * b, 0, x[2] * a, y[2] * a, z[2] * b, 0, 0, 0, (2 * atras - lejos - cerca) / (lejos - cerca), 1]);
}
