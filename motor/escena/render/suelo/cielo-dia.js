// El cielo de la colonia: tarde clara con nubes de verdad (se recorren por dentro y se guardan en un cubo), el Sol bajo, el planeta con
// anillo que también se ve en órbita y la aurora cuando la partida la ha ganado. El mismo cubo ilumina el suelo y se refleja en el mar.
import { programa, uniformes, dibujarPantalla, VS_PANTALLA } from '../../../comun/gl.js';
import { GLSL_CUBO, GLSL_OCTAVAS } from '../espacio/glsl.js';
import { COLOR_SOL, SOL, UNIDAD } from './luz-dia.js';

const LADO = Object.freeze({ alta: 1536, media: 1024, baja: 512 }), PASOS = Object.freeze({ alta: 64, media: 48, baja: 30 }), RAYOS = Object.freeze({ alta: 3, media: 2, baja: 1 }), NUBE = 96, TROZOS = 8; // cada cara, en 32 trozos: un trozo por cuadro no se nota
// El planeta con anillo sale del mar por el nordeste: medio disco se ve ya con la cámara de andar.
const VECINO = (() => { const g = 22 * Math.PI / 180, h = 7.6 * Math.PI / 180, c = [Math.sin(g) * Math.cos(h), Math.sin(h), -Math.cos(g) * Math.cos(h)], u = [Math.cos(g), 0, Math.sin(g)]; return { c, u, v: [u[1] * c[2] - u[2] * c[1], u[2] * c[0] - u[0] * c[2], u[0] * c[1] - u[1] * c[0]].map((x) => -x), tam: 0.150 }; })();
const v3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(', ')})`;

// Forma de las nubes en una textura con volumen que se repite. r: cuerpo hinchado; g: borde deshilachado; b: manchas grandes.
const FS_NUBE = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 vUv; out vec4 o; uniform sampler3D uAzar; uniform float uCapa; uniform int uCero;
vec4 az(ivec3 i, int P){ return texelFetch(uAzar, ((i % P) + P) % P, 0); }
float perlin(vec3 p, int P){
  vec3 b = floor(p), f = p - b, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); ivec3 i = ivec3(b); float s = 0.0;
  for (int k = uCero; k < 8; k++) { ivec3 e = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 w = mix(1.0 - u, u, vec3(e)); s += w.x * w.y * w.z * dot(az(i + e, P).xyz * 2.0 - 1.0, f - vec3(e)); } return s;
}
float celdas(vec3 p, int P){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float d = 1.0; for (int k = uCero; k < 27; k++) { ivec3 g = ivec3(k % 3, (k / 3) % 3, k / 9) - 1; vec3 q = vec3(g) + 0.5 + (az(i + g + 11, P).xyz - 0.5) * 0.86 - f; d = min(d, dot(q, q)); } return 1.0 - sqrt(d); }
void main(){
  vec3 p = vec3(vUv, uCapa); float s = perlin(p * 4.0, 4) + 0.5 * perlin(p * 8.0 + 3.0, 8) + 0.25 * perlin(p * 16.0 + 7.0, 16) + 0.125 * perlin(p * 32.0, 32);
  float w = celdas(p * 4.0, 4) * 0.62 + celdas(p * 9.0, 9) * 0.27 + celdas(p * 18.0, 18) * 0.11, base = clamp(s * 0.95 + 0.5, 0.0, 1.0), fino = celdas(p * 8.0 + 2.0, 8) * 0.55 + celdas(p * 16.0, 16) * 0.30 + celdas(p * 31.0, 31) * 0.15;
  o = vec4(clamp((base - (1.0 - w) * 0.80) / (1.0 - (1.0 - w) * 0.80), 0.0, 1.0), fino, clamp(0.5 + perlin(p * 3.0 + 1.0, 3) + 0.4 * perlin(p * 6.0, 6), 0.0, 1.0), 1.0);
}`;

export const GLSL_CIELO = `
// El aire sin nubes: azul arriba, dorado hacia el Sol y malva enfrente.
vec3 aire(vec3 d){
  float h = max(d.y, 0.0), mu = max(dot(d, SOL), 0.0), lado = dot(normalize(d.xz + 1e-5), normalize(SOL.xz)) * 0.5 + 0.5, l2 = lado * lado;
  vec3 borde = mix(vec3(0.62, 0.50, 0.64), vec3(1.16, 0.66, 0.36), l2 * lado), medio = mix(vec3(0.165, 0.375, 0.700), vec3(0.42, 0.45, 0.60), l2), c = mix(borde, medio, 1.0 - exp(-h * 7.5));
  c = mix(c, vec3(0.036, 0.125, 0.390), 1.0 - exp(-h * 2.3)); return c + C_SOL * (0.040 * pow(mu, 5.0) + 0.085 * pow(mu, 32.0) + 0.24 * pow(mu, 260.0));
}`;
const FS_COCER = `#version 300 es
precision highp float; precision highp sampler3D;
in vec2 vUv; layout(location=0) out vec4 oLuz; layout(location=1) out vec4 oClaro; uniform int uCara, uPasos, uRayos; uniform float uPixel; uniform sampler3D uNube; uniform float uDano;
const vec3 SOL = ${v3(SOL)}, C_SOL = ${v3(COLOR_SOL)}; const float BAJO = 1.30, ALTO = 2.75; // en kilómetros
${GLSL_CUBO}
${GLSL_CIELO}
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float densa(vec3 p, bool fino){
  float h = (p.y - BAJO) / (ALTO - BAJO); if (h < 0.0 || h > 1.0) return 0.0;
  float zona = textureLod(uNube, vec3(p.x * 0.030, 0.37, p.z * 0.030) + 0.13, 0.0).b, cubre = clamp(0.10 + 1.45 * (zona - 0.38) + uDano * 0.22, 0.0, 0.80), alza = mix(0.45, 1.0, smoothstep(0.35, 0.72, zona));
  float perfil = smoothstep(0.0, 0.10, h) * smoothstep(alza, alza * 0.25, h), d = clamp((textureLod(uNube, p * vec3(0.172, 0.24, 0.172), 0.0).r * perfil - (1.0 - cubre)) / max(cubre, 0.02), 0.0, 1.0);
  if (fino && d > 0.0) { float w = textureLod(uNube, p * 1.10 + 0.31, 0.0).g * 0.65 + textureLod(uNube, p * 2.70, 0.0).g * 0.35; d = clamp((d - w * 0.46 * (1.0 - d)) / (1.0 - w * 0.46 * (1.0 - d)), 0.0, 1.0); }
  return d;
}
float fase(float mu, float g){ return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5) * 0.25; }
void mira(vec3 d, float grano, out vec3 c, out float T){
  c = aire(d); T = 1.0;
  if (d.y > 0.008) {
    // Velo alto: hilachas de hielo que cruzan el cielo
    vec2 q = d.xz / (d.y + 0.16); float hilos = textureLod(uNube, vec3(q.x * 0.16 + q.y * 0.05, 0.62, q.y * 0.75 - q.x * 0.10), 0.0).g * 0.6 + textureLod(uNube, vec3(q * vec2(0.42, 1.9), 0.2), 0.0).g * 0.4, zona = textureLod(uNube, vec3(q * 0.075, 0.8), 0.0).b;
    float velo = smoothstep(0.46, 0.78, hilos) * smoothstep(0.40, 0.72, zona) * smoothstep(0.03, 0.30, d.y) * 0.55, mu = dot(d, SOL); c = mix(c, vec3(0.80, 0.72, 0.74) + C_SOL * 0.34 * pow(max(mu, 0.0), 6.0), velo); T *= 1.0 - velo * 0.8;
    // Cúmulos: se avanza por la capa y en cada paso se mira cuánta nube queda hacia el Sol
    float t0 = BAJO / d.y, t1 = min(ALTO / d.y, t0 + 14.0), n = float(uPasos), dt = (t1 - t0) / n, luz = fase(mu, 0.62) * 0.62 + fase(mu, -0.18) * 0.46 + 0.10, Tn = 1.0; vec3 suma = vec3(0.0); float lejos = 0.0, peso = 0.0;
    for (int i = 0; i < uPasos; i++) {
      float t = t0 + dt * (float(i) + azar(gl_FragCoord.xy + float(i) * 7.3 + grano * 31.7)); vec3 p = d * t; float de = densa(p, true); if (de < 0.004) continue;
      float sol = 0.0; for (int k = 0; k < 5; k++) { float s = 0.075 * exp2(float(k) * 0.95); sol += densa(p + SOL * s, k < 2) * s; }
      float h = clamp((p.y - BAJO) / (ALTO - BAJO), 0.0, 1.0), pasa = exp(-sol * 5.2) * 0.80 + exp(-sol * 1.25) * 0.20, polvo = 1.0 - exp(-de * 7.0);
      vec3 L = C_SOL * vec3(1.0, 0.94, 0.88) * 2.35 * pasa * luz * mix(0.62, 1.0, polvo) + mix(vec3(0.235, 0.215, 0.360), vec3(0.36, 0.46, 0.74), h) * 0.90; float a = 1.0 - exp(-de * dt * 9.5); suma += Tn * a * L; peso += Tn * a; lejos += Tn * a * t; Tn *= 1.0 - a; if (Tn < 0.01) break;
    }
    float a = 1.0 - Tn, k = 1.0 - exp(-max(lejos / max(peso, 1e-4) - 3.0, 0.0) * 0.048), entra = smoothstep(0.008, 0.075, d.y); vec3 nube = mix(suma, aire(normalize(vec3(d.x, max(d.y, 0.05), d.z))) * a, k); // las de lejos se van con la bruma
    c = mix(c, c * Tn + nube, entra); T *= mix(1.0, Tn, entra);
  } else if (d.y < 0.0) { // por debajo del horizonte, lo que devolvería el mar: sirve para la luz de abajo y los reflejos
    c = mix(aire(vec3(d.x, 0.0, d.z)), vec3(0.030, 0.105, 0.120), smoothstep(0.0, 0.32, -d.y)); T = 0.0;
  }
}
void main(){
  vec3 c = vec3(0.0); float T = 0.0; // varios rayos por punto: sin ellos, el borde de las nubes sale con grano
  for (int i = 0; i < uRayos; i++) { vec2 e = uRayos > 1 ? (vec2(azar(gl_FragCoord.xy + float(i) * 17.1), azar(gl_FragCoord.yx + 9.0 + float(i) * 13.7)) - 0.5) * uPixel : vec2(0.0); vec3 ci; float Ti; mira(normalize(rumboCubo(uCara, vUv + e)), float(i), ci, Ti); c += ci; T += Ti; }
  c /= float(uRayos); T /= float(uRayos);
  c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.02, 0.80, 0.68) * 0.86, uDano * 0.55); // con la ciudad dañada, el aire se ensucia
  oLuz = vec4(max(c, vec3(0.0)), 1.0); oClaro = vec4(T);
}`;

const FS_CIELO = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform mat4 uVistaInv, uProyInv; uniform samplerCube uCielo, uClaro; uniform float uT, uViva, uAurora; uniform vec3 uTonoCielo, uTonoSol;
const vec3 SOL = ${v3(SOL)}, C_SOL = ${v3(COLOR_SOL)};
${GLSL_OCTAVAS}
// El planeta con anillo, muy lejos: el aire se lo come por abajo.
vec4 vecino(vec3 d){
  const vec3 C = ${v3(VECINO.c)}, U = ${v3(VECINO.u)}, V = ${v3(VECINO.v)};
  vec2 q = vec2(dot(d, U), dot(d, V)) / ${VECINO.tam.toFixed(3)}, g = mat2(0.940, 0.342, -0.342, 0.940) * q, e = vec2(g.x, g.y * 4.4); float r = length(q), a = length(e), w = clamp(fwidth(r) * 1.2, 0.002, 0.06), wa = clamp(fwidth(a) * 1.2, 0.002, 0.09); // con topes: donde se corta la cuenta, la derivada no vale (o vale cero) y dejaría una raya
  if (dot(d, C) < 0.80) return vec4(0.0);
  float disco = smoothstep(1.0 + w, 1.0 - w, r); vec3 n = vec3(q, sqrt(max(0.0, 1.0 - r * r))), L = normalize(vec3(-0.86, 0.22, 0.38));
  float lat = g.y + 0.05 * ruido(vec3(g * 3.0, 2.0)), franja = 0.5 + 0.5 * sin(lat * 13.0 + 1.6 * ruido(vec3(lat * 5.0, 1.0, 3.0))), dia = smoothstep(-0.12, 0.85, dot(n, L));
  vec3 c = mix(vec3(0.62, 0.40, 0.46), vec3(0.95, 0.74, 0.62), franja) * dia * 0.86 + vec3(0.30, 0.42, 0.62) * pow(1.0 - n.z, 3.0) * dia * 0.5;
  float aro = smoothstep(1.36 - wa, 1.36 + wa, a) * smoothstep(2.26 + wa, 2.26 - wa, a) * (0.42 + 0.58 * smoothstep(-0.5, 0.6, sin(a * 27.0) + 0.6 * sin(a * 61.0))) * (1.0 - 0.85 * smoothstep(0.035, 0.0, abs(a - 1.93)));
  if (g.y > 0.0) aro *= 1.0 - disco; return mix(vec4(c, disco), vec4(0.69, 0.58, 0.54, 1.0), aro * 0.72);
}
vec3 aurora(vec3 d){
  if (d.y < 0.04) return vec3(0.0); vec2 q = d.xz / (d.y + 0.34); float t = uT * 0.045 * uViva, pliegue = ruido(vec3(q * 0.55, t)), cinta = abs(sin(q.x * 1.05 + pliegue * 2.6 + q.y * 0.35)), velo = exp2(-cinta * 6.0) * smoothstep(0.05, 0.30, d.y) * (1.0 - smoothstep(0.70, 1.0, d.y));
  float rayos = 0.55 + 0.45 * ruido(vec3(q.x * 7.0 + pliegue, q.y * 1.4, t * 2.2)); return rayos * (vec3(0.05, 0.92, 0.55) * velo + vec3(0.55, 0.16, 0.95) * velo * velo * 0.9);
}
void main(){
  vec4 v = uProyInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0); vec3 d = normalize((uVistaInv * vec4(v.xyz / v.w, 0.0)).xyz), c = textureLod(uCielo, d, 0.0).rgb * uTonoCielo; float T = textureLod(uClaro, d, 0.0).r, alza = smoothstep(-0.02, 0.13, d.y);
  vec4 p = vecino(d); c = mix(c, c * 0.30 + p.rgb * 0.92, p.a * T * alza * 0.82);
  c += aurora(d) * uAurora * T;
  vec2 e = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * 46.0, i = floor(e); vec4 az = texelFetch(uAzar, ivec3(ivec2(i) & 63, 9), 0); vec2 q = fract(e) - 0.25 - 0.5 * az.xy; // las pocas estrellas que se ven de día
  c += vec3(0.8, 0.9, 1.0) * step(0.93, az.w) * exp2(-dot(q, q) * 420.0) * smoothstep(0.55, 0.92, d.y) * T * 0.7;
  float r = acos(clamp(dot(d, SOL), -1.0, 1.0)), disco = smoothstep(0.0265, 0.0235, r); c += C_SOL * uTonoSol * T * (disco * vec3(11.0, 9.6, 7.0) + 0.9 * exp(-r * 26.0) + 0.16 * exp(-r * 6.0));
  o = vec4(c, 1.0);
}`;
export const fuentesCieloDia = () => [[VS_PANTALLA, FS_NUBE], [VS_PANTALLA, FS_COCER], [VS_PANTALLA, FS_CIELO]];

export function crearCieloDia(gl, calidad = 'alta') {
  const P = { nube: programa(gl, VS_PANTALLA, FS_NUBE, 'dia-nube'), cocer: programa(gl, VS_PANTALLA, FS_COCER, 'dia-cocer'), cielo: programa(gl, VS_PANTALLA, FS_CIELO, 'dia-cielo') };
  const lado = LADO[calidad] || LADO.media, vacio = gl.createVertexArray(), marco = gl.createFramebuffer(); let nube = null, cubos = null, capa = 0, trozo = 0, dano = 0, hecho = null;
  function crearNube() {
    nube = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, nube); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, NUBE, NUBE, NUBE);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_WRAP_R, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_3D, k, v); gl.bindTexture(gl.TEXTURE_3D, null);
  }
  function crearCubo(formato) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, Math.floor(Math.log2(lado)) + 1, formato, lado, lado);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); return t;
  }
  const total = 6 * TROZOS * TROZOS / 2; // las cuatro caras de lado y la de arriba, y la de abajo que es barata
  return {
    trozos: NUBE / 12 + total, listo: () => !!hecho, cubo: () => hecho?.luz || null, claro: () => hecho?.claro || null,
    /** Con la ciudad dañada el cielo es otro: se vuelve a cocer sin quitar el que se ve. Devuelve si hay que rehacerlo. */
    conDano(d) { if (d === dano && (hecho || cubos)) return false; dano = d; trozo = 0; return true; },
    /** Un trozo por llamada. Devuelve si queda algo. `ponerAzar()`: deja la textura de azar en su unidad. */
    cocer(ponerAzar) {
      if (hecho && hecho.dano === dano) return false;
      gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(vacio); gl.bindFramebuffer(gl.FRAMEBUFFER, marco); ponerAzar();
      if (!nube) crearNube();
      if (capa < NUBE) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); gl.viewport(0, 0, NUBE, NUBE); gl.useProgram(P.nube.p); uniformes(gl, P.nube, { uAzar: UNIDAD.AZAR });
        for (let i = 0; i < 12 && capa < NUBE; i++, capa++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, nube, 0, capa); uniformes(gl, P.nube, { uCapa: (capa + 0.5) / NUBE }); dibujarPantalla(gl); }
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return true;
      }
      cubos ||= { luz: crearCubo(gl.R11F_G11F_B10F), claro: crearCubo(gl.R8) };
      const cara = Math.floor(trozo / (TROZOS * TROZOS / 2)), k = trozo % (TROZOS * TROZOS / 2), w = lado / TROZOS, h = lado / (TROZOS / 2);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + cara, cubos.luz, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_CUBE_MAP_POSITIVE_X + cara, cubos.claro, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, lado, lado); gl.enable(gl.SCISSOR_TEST); gl.scissor((k % TROZOS) * w, Math.floor(k / TROZOS) * h, w, h); gl.useProgram(P.cocer.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_3D, nube);
      uniformes(gl, P.cocer, { uNube: 0, uCara: cara, uPasos: PASOS[calidad] || PASOS.media, uRayos: RAYOS[calidad] || 1, uPixel: 1 / lado, uDano: dano }); dibujarPantalla(gl); gl.disable(gl.SCISSOR_TEST); gl.bindTexture(gl.TEXTURE_3D, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (++trozo < total) return true;
      for (const t of [cubos.luz, cubos.claro]) { gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); } gl.bindTexture(gl.TEXTURE_CUBE_MAP, null);
      const viejo = hecho; hecho = { ...cubos, dano }; cubos = viejo && { luz: viejo.luz, claro: viejo.claro }; return false;
    },
    /** Con el marco puesto y lo sólido ya dibujado: solo se pinta donde no hay nada. */
    dibujar({ camara, t, viva, aurora, tonos }) {
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.depthRange(1, 1); gl.disable(gl.BLEND); gl.useProgram(P.cielo.p); gl.bindVertexArray(vacio);
      gl.activeTexture(gl.TEXTURE0 + UNIDAD.CIELO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, hecho.luz); gl.activeTexture(gl.TEXTURE0 + UNIDAD.CLARO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, hecho.claro);
      uniformes(gl, P.cielo, { uVistaInv: camara.vistaInv, uProyInv: camara.proyInv, uCielo: UNIDAD.CIELO, uClaro: UNIDAD.CLARO, uAzar: UNIDAD.AZAR, uT: t, uViva: viva, uAurora: aurora, ...tonos }); dibujarPantalla(gl);
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.activeTexture(gl.TEXTURE0); gl.depthRange(0, 1); gl.depthMask(true); gl.bindVertexArray(null);
    },
    liberar() { for (const c of [hecho, cubos]) if (c) { gl.deleteTexture(c.luz); gl.deleteTexture(c.claro); } gl.deleteTexture(nube); gl.deleteFramebuffer(marco); gl.deleteVertexArray(vacio); for (const p of Object.values(P)) gl.deleteProgram(p.p); },
  };
}
