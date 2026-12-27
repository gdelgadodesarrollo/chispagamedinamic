// Piezas de GLSL que comparten los sombreadores de la órbita: ruido por octavas, caras de un cubo y curva de película.
const LADO_AZAR = 64;

// Ruido de gradiente. Los rumbos salen de una textura: el sombreador queda corto y compila en milésimas (con el ruido calculado a
// mano, uno solo de estos tardaba más de un minuto en Direct3D). `n` llega de un uniforme para que los bucles no se desenrollen.
export const GLSL_OCTAVAS = `
precision highp sampler3D;
uniform sampler3D uAzar;
float g3(ivec3 i, vec3 f){ return dot(texelFetch(uAzar, i & ${LADO_AZAR - 1}, 0).xyz * 2.0 - 1.0, f); }
float ruido(vec3 p){
  vec3 b = floor(p), f = p - b, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); ivec3 i = ivec3(b); const ivec2 e = ivec2(0, 1);
  vec4 a = vec4(g3(i, f), g3(i + e.yxx, f - vec3(1, 0, 0)), g3(i + e.xyx, f - vec3(0, 1, 0)), g3(i + e.yyx, f - vec3(1, 1, 0)));
  vec4 c = vec4(g3(i + e.xxy, f - vec3(0, 0, 1)), g3(i + e.yxy, f - vec3(1, 0, 1)), g3(i + e.xyy, f - vec3(0, 1, 1)), g3(i + e.yyy, f - vec3(1, 1, 1)));
  vec4 m = mix(a, c, u.z); vec2 k = mix(m.xz, m.yw, u.x); return mix(k.x, k.y, u.y) * 1.75;
}
vec3 ruido3(vec3 p){ return vec3(ruido(p), ruido(p.yzx + 19.7), ruido(p.zxy - 41.3)); }
const mat3 GIRA = mat3(0.00, 0.80, 0.60, -0.80, 0.36, -0.48, -0.60, -0.48, 0.64);
float fbm(vec3 p, int n){ float s = 0.0, a = 0.5; for (int i = 0; i < n; i++) { s += a * ruido(p); p = GIRA * p * 2.03 + 1.7; a *= 0.5; } return s; }
// Crestas: cada octava solo pesa donde la anterior ya era cresta; salen cordilleras y filamentos, no manchas.
float crestas(vec3 p, int n){ float s = 0.0, a = 0.5, antes = 1.0; for (int i = 0; i < n; i++) { float v = 1.0 - abs(ruido(p)); v *= v; s += a * v * antes; antes = v; p = GIRA * p * 2.07 + 2.3; a *= 0.5; } return s; }
`;

/** La textura de rumbos al azar que usan los sombreadores de arriba. Siempre la misma. */
export function crearAzar(gl) {
  const n = LADO_AZAR ** 3, d = new Uint8Array(n * 4); let s = 0x2545F491;
  const azar = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let i = 0; i < n; i++) {
    const z = azar() * 2 - 1, a = azar() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    d[i * 4] = Math.round((r * Math.cos(a) * 0.5 + 0.5) * 255); d[i * 4 + 1] = Math.round((z * 0.5 + 0.5) * 255); d[i * 4 + 2] = Math.round((r * Math.sin(a) * 0.5 + 0.5) * 255); d[i * 4 + 3] = Math.round(azar() * 255);
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, LADO_AZAR, LADO_AZAR, LADO_AZAR, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  gl.bindTexture(gl.TEXTURE_3D, null); return t;
}
/** Unidad fija de la textura de azar: la pone quien dibuja, una vez por cuadro. */
export const UNIDAD_AZAR = 7;
export function ponerAzar(gl, t) { gl.activeTexture(gl.TEXTURE0 + UNIDAD_AZAR); gl.bindTexture(gl.TEXTURE_3D, t); gl.activeTexture(gl.TEXTURE0); }

export const GLSL_CUBO = `
vec3 rumboCubo(int cara, vec2 uv){
  vec2 p = uv * 2.0 - 1.0;
  if (cara == 0) return vec3(1.0, -p.y, -p.x);
  if (cara == 1) return vec3(-1.0, -p.y, p.x);
  if (cara == 2) return vec3(p.x, 1.0, p.y);
  if (cara == 3) return vec3(p.x, -1.0, -p.y);
  if (cara == 4) return vec3(p.x, -p.y, 1.0);
  return vec3(-p.x, -p.y, -1.0);
}`;

// Curva de película y su inversa. La inversa sirve para meter en un marco de luz sin recortar algo que ya viene con su color
// final (Chispa): al revelar la imagen sale exactamente del color que tenía.
export const GLSL_PELICULA = `
vec3 revelar(vec3 x){ x = max(x, vec3(0.0)); return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 aLuz(vec3 y){
  y = pow(clamp(y, 0.0, 1.0), vec3(2.2)) * 0.985;
  vec3 a = 2.51 - 2.43 * y, b = 0.03 - 0.59 * y, c = -0.14 * y;
  return (-b + sqrt(max(b * b - 4.0 * a * c, vec3(0.0)))) / (2.0 * a);
}`;

// Lo que tapa a Chispa o roza la cámara se vuelve transparente poco a poco. Sale en el alfa: lo reparten las muestras del marco
// (SAMPLE_ALPHA_TO_COVERAGE), y el calado solo disimula los escalones.
export const GLSL_CALADO = `
uniform vec4 uFoco; // Chispa en la pantalla: centro y radio en píxeles, y hasta qué distancia algo la tapa
float calado(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }
// «entera»: lo que se ve de una cosa que se desvanece de una pieza (estorbos.js); con 0, a lo que tapa a Chispa se le abre un hueco. En los
// cuartos exactos, que son las muestras del marco, no hace falta calado.
float cuantoSeVe(float lejos, float entera){
  if (entera > 1.5) return 1.0; // lo que está pegado a los ojos y tiene que verse: la cabina
  float k = smoothstep(0.45, 1.05, lejos); if (entera > 0.0) k = min(k, entera); else if (lejos < uFoco.w) k = min(k, 0.25 + 0.75 * smoothstep(0.80, 1.50, distance(gl_FragCoord.xy, uFoco.xy) / uFoco.z));
  return k > 0.995 ? 1.0 : clamp(k + 0.01 + (calado(gl_FragCoord.xy) - 0.5) * 0.24 * smoothstep(0.02, 0.12, abs(fract(k * 4.0 + 0.5) - 0.5)), 0.0, 1.0);
}`;
