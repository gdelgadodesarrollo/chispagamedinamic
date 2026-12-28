// El marco donde se dibuja la órbita: luz sin recortar, varias muestras por punto y profundidad. Al final se revela: brillo de lo
// que pasa de blanco, destello del Sol en la lente, curva de película, viñeta y un grano mínimo que evita las bandas en lo oscuro.
import { programa, uniformes, dibujarPantalla, enlazarTex, marco as crearMarco, textura, VS_PANTALLA } from '../../../comun/gl.js';
import { GLSL_PELICULA } from './glsl.js';

const NIVELES = 6, QUIETO = Object.freeze({ prisa: 0, golpe: 0, sacudida: 0 });
// Lo muy brillante se deja pasar poco a poco (rodilla) y se limita: un punto de luz no debe dejar un parpadeo.
const FS_FILTRO = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uUmbral;
vec3 limpio(vec2 uv){ vec3 c = min(texture(uTex, uv).rgb, vec3(26.0)); float l = max(c.r, max(c.g, c.b)), k = max(l - uUmbral, 0.0); return c * k / max(l, 1e-4) / (1.0 + l * 0.045); }
void main(){ o = vec4((limpio(vUv + uTexel * vec2(-0.5)) + limpio(vUv + uTexel * vec2(0.5)) + limpio(vUv + uTexel * vec2(-0.5, 0.5)) + limpio(vUv + uTexel * vec2(0.5, -0.5))) * 0.25, 1.0); }`;
const FS_BAJAR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel;
void main(){
  vec3 c = texture(uTex, vUv).rgb * 4.0; for (int i = 0; i < 4; i++) c += texture(uTex, vUv + uTexel * (vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0)).rgb;
  o = vec4(c / 8.0, 1.0);
}`;
const FS_SUBIR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex, uBase; uniform vec2 uTexel; uniform float uPeso;
void main(){
  vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 q = vec2(float(i & 1), float(i >> 1)) * 2.0 - 1.0; c += texture(uTex, vUv + uTexel * q * 0.5).rgb * 2.0; }
  c += texture(uTex, vUv + uTexel * vec2(-1, 0)).rgb + texture(uTex, vUv + uTexel * vec2(1, 0)).rgb + texture(uTex, vUv + uTexel * vec2(0, -1)).rgb + texture(uTex, vUv + uTexel * vec2(0, 1)).rgb;
  o = vec4(texture(uBase, vUv).rgb + c / 12.0 * uPeso, 1.0);
}`;
// Rayos del Sol: su resplandor se arrastra hacia fuera; lo que se le pone delante (un mundo, una roca, la nave) deja su hueco de sombra.
const FS_RAYOS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uSol; uniform float uAspecto, uLargo; uniform int uPasos;
void main(){ // en dos vueltas, la primera corta y la segunda larga: salen seguidos, sin grano
  vec2 va = (uSol - vUv) * uLargo / float(uPasos), p = vUv; vec3 c = vec3(0.0); float peso = 1.0, suma = 0.0;
  for (int i = 0; i < uPasos; i++) { vec2 d = (p - uSol) * vec2(uAspecto, 1.0); c += min(texture(uTex, p).rgb, vec3(4.0)) * (uLargo < 0.5 ? exp(-dot(d, d) * 90.0) : 1.0) * peso; suma += peso; peso *= 0.93; p += va; }
  o = vec4(c / suma, 1.0);
}`;
const FS_REVELAR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uTex, uBrillo, uRayos; uniform vec4 uSentir; // x prisa, y golpe recibido, z sacudida, w fuerza de los rayos
uniform float uExposicion, uFuerza, uAspecto, uApaga, uT, uNegro; uniform vec4 uSolP; // xy en la pantalla, z cuánto se ve, w sin destellos
${GLSL_PELICULA}
float azar(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pesa(vec2 uv){ float l = dot(texture(uTex, uv).rgb, vec3(0.30, 0.59, 0.11)); return l / (1.0 + l); }
vec3 mancha(vec2 c, float r, vec3 tinte){ vec2 d = (vUv - c) * vec2(uAspecto, 1.0); float l = length(d) / r; return tinte * exp(-l * l * 2.2); }
void main(){
  vec2 fuera = vUv - 0.5; float lejos = dot(fuera, fuera); vec3 c = texture(uTex, vUv).rgb;
#ifdef LIGERO
  { // bordes suaves sin muestras: donde cambia mucho la luz, se mezcla a lo largo del borde
    vec2 px = 1.0 / vec2(textureSize(uTex, 0)); const vec3 L = vec3(0.30, 0.59, 0.11); float a = pesa(vUv + px * vec2(-1.0, -1.0)), b = pesa(vUv + px * vec2(1.0, -1.0)), e = pesa(vUv + px * vec2(-1.0, 1.0)), g = pesa(vUv + px), m = dot(c, L); m /= 1.0 + m;
    float alto = max(m, max(max(a, b), max(e, g))), bajo = min(m, min(min(a, b), min(e, g)));
    if (alto - bajo > max(0.045, alto * 0.13)) { vec2 d = vec2(-((a + b) - (e + g)), (a + e) - (b + g)); d = clamp(d / (min(abs(d.x), abs(d.y)) + max((a + b + e + g) * 0.03125, 0.008)), -6.0, 6.0) * px;
      vec3 x = 0.5 * (min(texture(uTex, vUv - d * 0.1667).rgb, 8.0) + min(texture(uTex, vUv + d * 0.1667).rgb, 8.0)), y = x * 0.5 + 0.25 * (min(texture(uTex, vUv - d * 0.5).rgb, 8.0) + min(texture(uTex, vUv + d * 0.5).rgb, 8.0)); float w = dot(y, L); w /= 1.0 + w; c = w < bajo || w > alto ? x : y; }
  }
#endif
  if (uSentir.x > 0.01) { // con el impulso, los bordes se estiran hacia fuera y el centro sigue nítido
    vec2 paso = fuera * lejos * uSentir.x * 0.030; vec3 s = c; for (int i = 1; i < 7; i++) s += texture(uTex, vUv - paso * (float(i) + azar(gl_FragCoord.xy) - 0.5)).rgb * mix(vec3(0.75, 1.0, 1.25), vec3(1.25, 1.0, 0.75), float(i - 1) / 5.0); c = mix(c, s / 7.0, smoothstep(0.03, 0.16, lejos));
  }
  float abre = (uSentir.z * 0.9 + uSentir.y * 0.5) * 0.007; // la lente separa los colores: poco, y solo hacia los bordes
  if (abre > 0.0002) { vec2 q = fuera * abre * (0.25 + lejos * 3.0), aqui = texture(uTex, vUv).rb; c.r = max(0.0, c.r + texture(uTex, vUv - q).r - aqui.x); c.b = max(0.0, c.b + texture(uTex, vUv + q).b - aqui.y); }
  c += texture(uBrillo, vUv).rgb * uFuerza + texture(uRayos, vUv).rgb * uSentir.w;
  if (uSolP.z > 0.003) { // reflejos de la lente: pocos, tenues y solo con el Sol a la vista
    vec2 e = vec2(0.5) - uSolP.xy, d = (vUv - uSolP.xy) * vec2(uAspecto, 1.0); float v = uSolP.z * (1.0 - 0.8 * uSolP.w);
    c += v * vec3(0.30, 0.46, 1.0) * exp(-abs(d.y) * 210.0) * exp(-abs(d.x) * 2.6) * 0.34;
    c += v * 0.5 * (mancha(uSolP.xy + e * 1.32, 0.075, vec3(0.030, 0.055, 0.075)) + mancha(uSolP.xy + e * 1.75, 0.036, vec3(0.060, 0.045, 0.030)) + mancha(uSolP.xy + e * 0.62, 0.026, vec3(0.040, 0.060, 0.050)));
  }
  c *= uExposicion * uApaga; vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.42;
  c = revelar(c); float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = clamp(mix(vec3(l), c, 1.07), 0.0, 1.0);
  c = pow(c, vec3(1.0 / 2.2)) + (azar(gl_FragCoord.xy + fract(uT) * 61.0) + azar(gl_FragCoord.xy * 1.7 + 13.0) - 1.0) / 255.0;
  c = mix(c, vec3(0.62, 0.05, 0.03) * (0.35 + 0.65 * l), smoothstep(0.10, 0.55, lejos) * uSentir.y * 0.8); // el golpe se ve por los bordes
  o = vec4(c * uNegro, 1.0);
}`;
export const fuentesLuz = () => [FS_FILTRO, FS_BAJAR, FS_SUBIR, FS_RAYOS, FS_REVELAR].map((f) => [VS_PANTALLA, f]);

export function crearLuz(gl) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('sin marcos de luz sin recortar');
  const P = { filtro: programa(gl, VS_PANTALLA, FS_FILTRO, 'luz-filtro'), bajar: programa(gl, VS_PANTALLA, FS_BAJAR, 'luz-bajar'), subir: programa(gl, VS_PANTALLA, FS_SUBIR, 'luz-subir'), rayos: programa(gl, VS_PANTALLA, FS_RAYOS, 'luz-rayos'), revelar: programa(gl, VS_PANTALLA, FS_REVELAR, 'luz-revelar') };
  const vacio = gl.createVertexArray(); let M = null, nada = null, formatos = null;
  const lienzo = (w, h) => { const t = textura(gl, w, h, { interno: gl.R11F_G11F_B10F, formato: gl.RGB, tipo: gl.HALF_FLOAT }); return { t, f: crearMarco(gl, [t]), w, h }; };
  function soltar() {
    if (!M) return;
    if (M.copia) { gl.deleteFramebuffer(M.copia.f); gl.deleteTexture(M.copia.t); }
    for (const l of [M.plano, M.rayos, ...M.a, ...M.b]) { gl.deleteFramebuffer(l.f); gl.deleteTexture(l.t); }
    if (M.muestras) { gl.deleteFramebuffer(M.escena); gl.deleteRenderbuffer(M.color); } gl.deleteRenderbuffer(M.fondo); M = null;
  }
  function preparar(w, h, pedidas) {
    if (M && M.w === w && M.h === h && M.pedidas === pedidas) return;
    // Preguntar a la tarjeta espera a que acabe todo lo pendiente: una vez y se guarda, nunca en cada cuadro.
    formatos ||= [...gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)];
    const muestras = formatos.filter((n) => n <= pedidas).sort((a, b) => b - a)[0] || 0;
    soltar();
    const plano = (() => { const t = textura(gl, w, h, { interno: gl.R11F_G11F_B10F, formato: gl.RGB, tipo: gl.HALF_FLOAT }); return { t, f: crearMarco(gl, [t]), w, h }; })(), fondo = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, fondo); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.DEPTH_COMPONENT24, w, h);
    let escena = plano.f, color = null;
    if (muestras) {
      color = gl.createRenderbuffer(); escena = gl.createFramebuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, muestras, gl.R11F_G11F_B10F, w, h); // la mitad que RGBA16F: a 1440p con x4 son 118 MB menos
      gl.bindFramebuffer(gl.FRAMEBUFFER, escena); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
    } else gl.bindFramebuffer(gl.FRAMEBUFFER, escena);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, fondo);
    const bien = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
    const tam = Array.from({ length: NIVELES }, (_, i) => [Math.max(1, w >> (i + 1)), Math.max(1, h >> (i + 1))]);
    M = { w, h, pedidas, muestras, plano, fondo, escena, color, rayos: lienzo(...tam[1]), a: tam.map((x) => lienzo(...x)), b: tam.slice(0, -1).map((x) => lienzo(...x)) };
    if (!bien) { soltar(); throw new Error('Marco de luz incompleto'); }
  }
  function pase(l, p, u) { gl.bindFramebuffer(gl.FRAMEBUFFER, l ? l.f : null); gl.viewport(0, 0, l ? l.w : M.w, l ? l.h : M.h); gl.useProgram(p.p); uniformes(gl, p, u); dibujarPantalla(gl); }
  const negra = () => { nada ||= textura(gl, 1, 1, { interno: gl.RGBA8, tipo: gl.UNSIGNED_BYTE, datos: new Uint8Array([0, 0, 0, 255]) }); return nada; };
  return {
    empezar(w, h, muestras) { preparar(w, h, muestras); gl.bindFramebuffer(gl.FRAMEBUFFER, M.escena); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); },
    /** Una copia de lo pintado hasta ahora, para doblarla. El marco se queda puesto. */
    copiar() {
      const { w, h, plano } = M; let a = plano; if (!M.muestras) { if (!M.copia) { const t = textura(gl, w, h, { interno: gl.RGBA16F, tipo: gl.HALF_FLOAT }); M.copia = { t, f: crearMarco(gl, [t]) }; } a = M.copia; }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, M.escena); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, M.escena); gl.viewport(0, 0, w, h); return a.t;
    },
    volver() { gl.bindFramebuffer(gl.FRAMEBUFFER, M.escena); gl.viewport(0, 0, M.w, M.h); },
    /** Del marco a la pantalla. `sol`: [x, y, cuánto se ve]. `apaga`: 1 normal. `negro`: 0 en negro, 1 a la vista. `sentir`: { prisa, golpe, sacudida }, de 0 a 1.
     * `rayos`: pasos de los rayos del Sol; 0, sin ellos. */
    revelar({ brillo = true, exposicion = 1, fuerza = 0.09, sol = [0, 0, 0], calma = 0, apaga = 1, negro = 1, t = 0, sentir = null, rayos = 0 }) {
      const { w, h, plano, a, b } = M; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(vacio);
      if (M.muestras) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, M.escena); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plano.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
      if (brillo) {
        enlazarTex(gl, 0, plano.t); pase(a[0], P.filtro, { uTex: 0, uTexel: [1 / w, 1 / h], uUmbral: 1.0 });
        for (let i = 1; i < a.length; i++) { enlazarTex(gl, 0, a[i - 1].t); pase(a[i], P.bajar, { uTex: 0, uTexel: [1 / a[i - 1].w, 1 / a[i - 1].h] }); }
        for (let i = b.length - 1; i >= 0; i--) { const abajo = i === b.length - 1 ? a[i + 1] : b[i + 1]; enlazarTex(gl, 0, abajo.t); enlazarTex(gl, 1, a[i].t); pase(b[i], P.subir, { uTex: 0, uBase: 1, uTexel: [1 / abajo.w, 1 / abajo.h], uPeso: 0.9 }); }
      }
      const conRayos = brillo && rayos > 0 && sol[2] > 0.01, s = calma || !sentir ? QUIETO : sentir;
      if (conRayos) { enlazarTex(gl, 0, a[1].t); const u = { uTex: 0, uSol: [sol[0], sol[1]], uAspecto: w / h, uPasos: rayos }; pase(b[1], P.rayos, { ...u, uLargo: 0.96 / rayos }); enlazarTex(gl, 0, b[1].t); pase(M.rayos, P.rayos, { ...u, uLargo: 0.96 }); }
      enlazarTex(gl, 0, plano.t); enlazarTex(gl, 1, brillo ? b[0].t : negra()); enlazarTex(gl, 2, conRayos ? M.rayos.t : negra());
      pase(null, P.revelar, { uTex: 0, uBrillo: 1, uRayos: 2, uSentir: [s.prisa, s.golpe, s.sacudida, conRayos ? sol[2] * (calma ? 0.1 : 0.2) : 0], uExposicion: exposicion, uFuerza: brillo ? fuerza * (calma ? 0.5 : 1) : 0, uAspecto: w / h, uApaga: apaga, uNegro: negro, uSolP: [sol[0], sol[1], sol[2], calma], uT: t });
      enlazarTex(gl, 2, null); enlazarTex(gl, 1, null); enlazarTex(gl, 0, null); gl.bindVertexArray(null);
    },
    medida: () => (M ? { ancho: M.w, alto: M.h, muestras: M.muestras } : null), soltar,
    liberar() { soltar(); if (nada) gl.deleteTexture(nada); gl.deleteVertexArray(vacio); for (const p of Object.values(P)) gl.deleteProgram(p.p); },
  };
}
