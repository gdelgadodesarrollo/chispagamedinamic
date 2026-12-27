// EV10.2 · Dibuja los modelos: cada uno, con sus huesos, en una sola llamada; los iguales van juntos (instancias).
// Las matrices y los colores de cada copia viajan en una textura de números, una fila por copia.
import { programa, uniformes, enlazarTex, GLSL_RUIDO } from '../../comun/gl.js';
import { BYTES_VERTICE, MAX_HUESOS, MAX_MATERIALES } from './glb.js';
import { subirTextura } from './ktx2.js';
import { superficieDe } from './modelos.js';
import { DE_PERSONA, GLSL_CARA_SENCILLA, laLleva, porDuenos } from './suelo/persona.js';

const DANOS = MAX_HUESOS * 3 + MAX_MATERIALES, ANCHO = DANOS + MAX_HUESOS, FILAS_SUELO = 32, UNIDAD_FILAS = 3, UNIDAD_PANELES = 4;

// `mueve`: GLSL propio que desplaza lo que el viento agita; sin él, nada se mueve.
const vertice = (mueve) => `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec2 aUv;
layout(location=3) in uvec4 aHueso; layout(location=4) in vec4 aPeso; layout(location=5) in uint aMaterial;
uniform mat4 uVP; uniform highp sampler2D uFilas; uniform int uFila; uniform vec4 uMaterial[${MAX_MATERIALES}];
out vec3 vP, vN; out vec2 vUv; out vec3 vObjeto, vNObjeto, vEx, vEy; flat out vec4 vColor; flat out vec4 vMat; flat out float vRoto; flat out float vVer; flat out float vCual;
${mueve}
void main(){
  int fila = uFila + gl_InstanceID; vec4 a = vec4(0.0), b = vec4(0.0), c = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    if (aPeso[i] <= 0.0) continue;
    int h = int(aHueso[i]) * 3;
    a += aPeso[i] * texelFetch(uFilas, ivec2(h, fila), 0); b += aPeso[i] * texelFetch(uFilas, ivec2(h + 1, fila), 0); c += aPeso[i] * texelFetch(uFilas, ivec2(h + 2, fila), 0);
  }
  vec4 p = vec4(aPos, 1.0);
  vP = vec3(dot(a, p), dot(b, p), dot(c, p)); vN = vec3(dot(a.xyz, aNormal), dot(b.xyz, aNormal), dot(c.xyz, aNormal)); vUv = aUv;
  vColor = texelFetch(uFilas, ivec2(${MAX_HUESOS * 3} + int(aMaterial), fila), 0); vMat = uMaterial[aMaterial];
  vNObjeto = aNormal; vEx = normalize(vec3(a.x, b.x, c.x)); vEy = normalize(vec3(a.y, b.y, c.y)); // los ejes de la pieza, para el relieve de cerca
  vec4 suya = texelFetch(uFilas, ivec2(${DANOS}, fila), 0); vObjeto = aPos; vRoto = texelFetch(uFilas, ivec2(${DANOS} + int(aHueso.x), fila), 0).r; vVer = suya.g; vCual = suya.b;
${mueve ? '  vP += mover(vP, aUv, vMat.w);\n' : ''}  gl_Position = uVP * vec4(vP, 1.0);
}`;
const fragmento = (comun, trama) => `#version 300 es
precision highp float;
in vec3 vP, vN; in vec2 vUv; in vec3 vObjeto; flat in vec4 vColor; flat in vec4 vMat; flat in float vRoto; out vec4 o;
uniform vec4 uFoco; uniform sampler2D uPaneles; uniform float uViva; // 0: sin parpadeos
${GLSL_RUIDO}
${GLSL_CARA_SENCILLA}
${comun}
${trama}
void main(){
  vec3 v = uOjo - vP; float lejos = length(v); v /= lejos;
  if (lejos < uFoco.w && smoothstep(0.7, 1.25, distance(gl_FragCoord.xy, uFoco.xy) / uFoco.z) < trama(gl_FragCoord.xy)) discard;
  if (tapada(vP)) discard;
  vec3 n = normalize(vN), color = vColor.rgb * (vMat.z > 0.5 ? texture(uPaneles, vUv).r * 1.12 : 1.0); if (int(vMat.w + 0.5) == ${DE_PERSONA.PIEL}) color = caraSencilla(vObjeto, color);
  float metal = vMat.x, rug = max(vMat.y, 0.06), nv = max(dot(n, v), 0.001), nl = max(dot(n, SOL), 0.0);
  if (nl > 0.0) nl *= alSol(vP, n);
  // Pieza averiada: quemada a manchas, con brasas en los bordes y la luz propia casi apagada.
  float brasa = 0.0, luz = vColor.a;
  if (vRoto > 0.01) {
    float m = snoise(vObjeto * 5.0) * 0.5 + 0.5, limite = 1.0 - vRoto * 0.85, quemado = smoothstep(limite - 0.12, limite + 0.06, m);
    color *= mix(1.0, 0.10, quemado); metal *= 1.0 - quemado; rug = mix(rug, 0.95, quemado);
    brasa = quemado * (1.0 - smoothstep(limite + 0.06, limite + 0.22, m)) * (0.75 + 0.25 * sin(uT * 7.0 + vObjeto.z * 9.0) * uViva);
    luz *= mix(1.0, 0.12 + 0.3 * step(0.86, fract(uT * 1.7 + vObjeto.x)) * uViva, vRoto);
  }
  vec3 f0 = mix(vec3(0.04), color, metal), mate = color * (1.0 - metal), cubre = mix(mate, color, 0.35);
  vec3 c = cubre * mix(C_REBOTE, C_CENIT, n.y * 0.5 + 0.5) + (mate + 0.25 * f0 * metal) * C_SOL * nl * mix(1.0, 0.72, uDano);
  for (int i = 0; i < 8; i++) {
    vec3 l = uLuces[i].xyz - vP; float d2 = dot(l, l);
    c += cubre * uColorLuz[i] * uLuces[i].w * max(0.0, dot(n, l) / sqrt(d2) * 0.75 + 0.25) / (1.0 + d2 * 1.5);
  }
  // Brillo del sol según lo pulido que esté, y reflejo del cielo
  if (nl > 0.0) {
    vec3 h = normalize(SOL + v); float nh = max(dot(n, h), 0.0), a2 = rug * rug * rug * rug, q = nh * nh * (a2 - 1.0) + 1.0, k = (rug + 1.0) * (rug + 1.0) / 8.0;
    vec3 f = f0 + (1.0 - f0) * pow(1.0 - max(dot(h, v), 0.0), 5.0);
    c += C_SOL * nl * f * min(a2 / (q * q * 4.0 * (nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)), 6.0);
  }
  vec3 r = reflect(-v, n), entorno = mix(C_REBOTE, cieloBase(normalize(vec3(r.x, max(r.y, 0.02), r.z))), smoothstep(-0.25, 0.25, r.y));
  entorno = mix(entorno, mix(C_REBOTE, C_CENIT, n.y * 0.5 + 0.5), rug);
  c += entorno * (f0 + (max(vec3(1.0 - rug), f0) - f0) * pow(1.0 - nv, 5.0)) + C_CENIT * 0.10 * pow(1.0 - nv, 3.5);
  c += vColor.rgb * luz + vec3(1.5, 0.34, 0.05) * brasa;
  o = vec4(tono(conNiebla(c, -v, lejos)), alfaDe(max(luz, brasa)));
}`;
const FS_SOMBRA = `#version 300 es
precision mediump float;
in vec3 vP;
void main(){ if (vP.y < -0.5) discard; }`;

/** `comun`: la luz del sitio (SOL, C_SOL, cieloBase, alSol, conNiebla, tono, tapada y alfaDe). `trama`: el calado de lo que tapa a Chispa.
 *  Con `fragmento` se pone un sombreado entero propio (el de la órbita): entonces no hay textura de paneles, y `tramaDe(material)` dice
 *  qué superficie lleva cada uno. `filas`: cuántas copias caben por cuadro. */
export function crearMallasVivas(gl, { comun, trama = 'float trama(vec2 p){ return 0.0; }', fragmento: propio = null, fsSombra = FS_SOMBRA, filas: FILAS = FILAS_SUELO, tramaDe = () => 0, mueve = '' }) {
  const VS = vertice(mueve);
  const pMalla = programa(gl, VS, propio || fragmento(comun, trama), 'suelo-mallas'), pSombra = programa(gl, VS, fsSombra, 'suelo-mallas-sombra');
  const filas = gl.createTexture(), numeros = new Float32Array(ANCHO * 4 * FILAS), subidos = new Map();
  gl.bindTexture(gl.TEXTURE_2D, filas); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, ANCHO, FILAS);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindTexture(gl.TEXTURE_2D, null);
  let paneles = null, grupos = [], bytes = 0;

  function subirModelo(modelo) {
    const material = new Float32Array(MAX_MATERIALES * 4);
    modelo.materiales.forEach((m, i) => material.set([m.metal, m.rugosidad, m.textura ? 1 : 0, tramaDe(m.nombre)], i * 4));
    const superficie = superficieDe(modelo.nombre), niveles = modelo.niveles.map((nivel) => {
      const { vertices } = nivel, { indices, tramos } = superficie.deVarios ? porDuenos(nivel, BYTES_VERTICE / 4) : { indices: nivel.indices, tramos: null };
      const vao = gl.createVertexArray(), v = gl.createBuffer(), i = gl.createBuffer();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      [[3, 0], [3, 12], [2, 24]].forEach(([n, desde], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, BYTES_VERTICE, desde); });
      gl.enableVertexAttribArray(3); gl.vertexAttribIPointer(3, 4, gl.UNSIGNED_BYTE, BYTES_VERTICE, 32);
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, BYTES_VERTICE, 36);
      gl.enableVertexAttribArray(5); gl.vertexAttribIPointer(5, 1, gl.UNSIGNED_BYTE, BYTES_VERTICE, 40);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      bytes += vertices.byteLength + indices.byteLength;
      return { vao, v, i, n: indices.length, tramos };
    });
    subidos.set(modelo.nombre, { niveles, material, ...superficie });
  }

  return {
    tiene: (nombre) => subidos.has(nombre),
    /** Sube como mucho una cosa por cuadro, para no dar tirones. Devuelve si subió algo. */
    alDia(modelos, nombres) {
      if (!propio) {
        if (!paneles && modelos.texturaResuelta()) { paneles = subirTextura(gl, modelos.textura()); return true; }
        if (!paneles) return false;
      }
      const n = nombres.find((x) => !subidos.has(x) && modelos.dame(x));
      if (n) subirModelo(modelos.dame(n));
      return !!n;
    },
    /** `copias`: [{ modelo, nivel, huesos, color(material) → [r, g, b, luz], roto?(hueso) → 0 a 1, ver?: cuánto se ve la copia entera, viste? y cual?: persona.js }]. Se queda preparado para pintar() las veces que haga falta. */
    preparar(copias) {
      const orden = copias.slice(0, FILAS).sort((a, b) => (a.modelo.nombre < b.modelo.nombre ? -1 : a.modelo.nombre > b.modelo.nombre ? 1 : a.nivel - b.nivel || (a.viste ?? 0) - (b.viste ?? 0)));
      grupos = [];
      orden.forEach((c, fila) => {
        const p = fila * ANCHO * 4, h = c.huesos;
        for (let k = 0; k < h.length / 16; k++) for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) numeros[p + (k * 3 + r) * 4 + q] = h[k * 16 + q * 4 + r];
        c.modelo.materiales.forEach((m, k) => numeros.set(c.color(m), p + (MAX_HUESOS * 3 + k) * 4));
        c.modelo.huesos.forEach((h, k) => { numeros[p + (DANOS + k) * 4] = c.roto ? c.roto(h.nombre) : 0; });
        numeros[p + DANOS * 4 + 1] = c.ver ?? 0; numeros[p + DANOS * 4 + 2] = c.cual ?? 0;
        const g = grupos.at(-1);
        if (g && g.nombre === c.modelo.nombre && g.nivel === c.nivel && g.viste === (c.viste ?? 0)) g.cuantas++; else grupos.push({ nombre: c.modelo.nombre, nivel: c.nivel, viste: c.viste ?? 0, fila, cuantas: 1 });
      });
      if (!orden.length) return;
      gl.bindTexture(gl.TEXTURE_2D, filas); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ANCHO, orden.length, gl.RGBA, gl.FLOAT, numeros, 0); gl.bindTexture(gl.TEXTURE_2D, null);
    },
    /** `sombra`: solo su silueta, para el mapa de sombras. */
    pintar(valores, sombra = false) {
      if (!grupos.length) return;
      const p = sombra ? pSombra : pMalla;
      gl.useProgram(p.p);
      if (p.u.uSombra) gl.uniform1i(p.u.uSombra.loc, 1);
      enlazarTex(gl, UNIDAD_FILAS, filas); if (!sombra) enlazarTex(gl, UNIDAD_PANELES, paneles);
      uniformes(gl, p, { ...valores, uFilas: UNIDAD_FILAS, uPaneles: UNIDAD_PANELES });
      for (const g of grupos) {
        const m = subidos.get(g.nombre), l = m.niveles[g.nivel];
        uniformes(gl, p, { uFila: g.fila, uMaterial: m.material, uHorneado: m.horneado ? 1 : 0, uEscalaTrama: m.escala });
        gl.bindVertexArray(l.vao);
        for (const { desde, n } of l.tramos ? l.tramos.filter((t) => laLleva(g.viste, t.de)) : [{ desde: 0, n: l.n }]) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, desde * 2, g.cuantas);
      }
      gl.bindVertexArray(null); enlazarTex(gl, UNIDAD_FILAS, null); enlazarTex(gl, UNIDAD_PANELES, null);
    },
    medida: () => ({ bytes, modelos: subidos.size, llamadas: grupos.length }),
    /** Suelta la memoria de la tarjeta y deja los programas: volver a bajar es rápido. */
    soltar() {
      for (const m of subidos.values()) for (const l of m.niveles) { gl.deleteVertexArray(l.vao); gl.deleteBuffer(l.v); gl.deleteBuffer(l.i); }
      subidos.clear(); grupos = []; bytes = 0; gl.deleteTexture(paneles); paneles = null;
    },
    liberar() { this.soltar(); gl.deleteTexture(filas); gl.deleteProgram(pMalla.p); gl.deleteProgram(pSombra.p); },
  };
}
/** Las fuentes de sus programas, para compilarlas antes de que hagan falta. */
crearMallasVivas.fuentes = ({ fragmento: propio, fsSombra = FS_SOMBRA, mueve = '' }) => [[vertice(mueve), propio], [vertice(mueve), fsSombra]];
