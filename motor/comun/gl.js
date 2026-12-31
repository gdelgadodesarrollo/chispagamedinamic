// Utilidades mínimas de WebGL2 compartidas por el fondo y la mascota.

export function crearContexto(canvas, opciones = {}) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: true, preserveDrawingBuffer: false,
    powerPreference: 'high-performance', desynchronized: false,
    ...opciones,
  });
  if (!gl) throw new Error('WebGL2 no disponible');
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  return gl;
}

function compilar(gl, tipo, fuente, nombre) {
  const s = gl.createShader(tipo);
  gl.shaderSource(s, fuente);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s) || '';
    const lineas = fuente.split('\n');
    const detalle = log.split('\n').map((l) => {
      const m = /ERROR: \d+:(\d+)/.exec(l);
      return m ? `${l}\n    > ${lineas[Number(m[1]) - 1]}` : l;
    }).join('\n');
    throw new Error(`Shader ${nombre}: ${detalle}`);
  }
  return s;
}

// Los programas que precalentar() ya dejó enlazados, por contexto y fuentes. Cada uno se entrega una vez, a quien primero lo pida.
const tibios = new WeakMap();
const claveDe = (vs, fs) => `${vs}\u0000${fs}`;
function sacarTibio(gl, vs, fs) {
  const p = tibios.get(gl)?.get(claveDe(vs, fs))?.pop();
  if (!p || gl.getProgramParameter(p, gl.LINK_STATUS)) return p || null;
  gl.deleteProgram(p); return null; // no enlazó: se hace como siempre, que sabe decir por qué
}

let LIGERO = 0;
/** Con gráficas flojas, los programas se compilan con LIGERO definido: menos lecturas por píxel. Con 2, también BASICO, para teléfonos humildes. Hay que decirlo antes de compilar ninguno. */
export const aligerar = (si) => { LIGERO = Number(si); };
const conAjustes = (fuente) => (LIGERO ? fuente.replace('#version 300 es', '#version 300 es\n#define LIGERO' + (LIGERO > 1 ? '\n#define BASICO' : '')) : fuente);

export function programa(gl, vs, fs, nombre = 'programa') {
  vs = conAjustes(vs); fs = conAjustes(fs);
  let p = sacarTibio(gl, vs, fs);
  if (!p) {
    p = gl.createProgram();
    gl.attachShader(p, compilar(gl, gl.VERTEX_SHADER, vs, nombre + '.vs'));
    gl.attachShader(p, compilar(gl, gl.FRAGMENT_SHADER, fs, nombre + '.fs'));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Enlace ${nombre}: ${gl.getProgramInfoLog(p)}`);
  }
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    const base = info.name.replace(/\[0\]$/, '');
    u[base] = { loc: gl.getUniformLocation(p, info.name), tipo: info.type, tam: info.size };
  }
  return { p, u, nombre };
}

// Compila sin esperar una lista de [vs, fs] y avisa cuando la tarjeta ha terminado. Los programas quedan listos para el primero que los
// pida con programa(), que ya no detiene la ventana. Devuelve cómo tirar los que nadie haya pedido. Sin la extensión no hace nada.
// `aLaVez`: cuántos se mandan juntos; con el juego en marcha, pocos: solo encargarlos todos de golpe ya se nota.
export async function precalentar(gl, fuentes, { cadaMs = 30, topeMs = 30000, alAvanzar = null, aLaVez = Infinity } = {}) {
  const ext = gl.getExtension('KHR_parallel_shader_compile');
  if (!ext) return false;
  if (!tibios.has(gl)) tibios.set(gl, new Map());
  const sitio = tibios.get(gl), cola = [...fuentes], enCurso = new Map(), hechos = [], fin = Date.now() + topeMs;
  const guardar = (p, clave) => { enCurso.delete(p); hechos.push([p, clave]); if (!sitio.has(clave)) sitio.set(clave, []); sitio.get(clave).push(p); };
  while (!gl.isContextLost()) {
    while (cola.length && enCurso.size < aLaVez) {
      const par = cola.shift().map(conAjustes), p = gl.createProgram();
      par.forEach((fuente, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, fuente); gl.compileShader(s); gl.attachShader(p, s); gl.deleteShader(s); });
      gl.linkProgram(p); enCurso.set(p, claveDe(...par));
    }
    for (const [p, clave] of enCurso) if (gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)) guardar(p, clave);
    alAvanzar?.(hechos.length / fuentes.length);
    if ((!cola.length && !enCurso.size) || Date.now() > fin) break;
    await new Promise((r) => setTimeout(r, cadaMs));
  }
  if (gl.isContextLost()) { tibios.delete(gl); return () => {}; } // eran del contexto que se perdió
  for (const [p, clave] of enCurso) guardar(p, clave); // se acabó el tiempo: quien los pida esperará lo que les falte
  return () => { for (const [p, clave] of hechos) { const l = sitio.get(clave), i = l ? l.indexOf(p) : -1; if (i >= 0) { l.splice(i, 1); gl.deleteProgram(p); } } };
}

/** Para repartir trabajo entre cuadros sin que se amontone: `libre()` dice si la tarjeta ya acabó lo último que se marcó. */
export function crearTurno(gl) {
  let valla = null;
  return {
    libre() {
      if (!valla) return true;
      if (gl.clientWaitSync(valla, 0, 0) === gl.TIMEOUT_EXPIRED) return false;
      gl.deleteSync(valla); valla = null; return true;
    },
    marcar() { if (valla) gl.deleteSync(valla); valla = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); },
  };
}

// Asigna uniformes por nombre deduciendo el tipo. Los arrays se pasan planos.
export function uniformes(gl, prog, valores) {
  for (const k in valores) {
    const d = prog.u[k];
    if (!d) continue;
    const v = valores[k];
    switch (d.tipo) {
      case gl.FLOAT: d.tam > 1 ? gl.uniform1fv(d.loc, v) : gl.uniform1f(d.loc, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(d.loc, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(d.loc, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(d.loc, v); break;
      case gl.INT: case gl.SAMPLER_2D: case gl.SAMPLER_CUBE: case gl.SAMPLER_3D: case gl.SAMPLER_2D_ARRAY: case gl.SAMPLER_2D_SHADOW: case gl.BOOL: d.tam > 1 ? gl.uniform1iv(d.loc, v) : gl.uniform1i(d.loc, v); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(d.loc, false, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(d.loc, false, v); break;
      default: break;
    }
  }
}

export function textura(gl, w, h, { interno = gl.RGBA16F, formato = gl.RGBA, tipo = gl.HALF_FLOAT, filtro = gl.LINEAR, datos = null, envolver = gl.CLAMP_TO_EDGE } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, datos);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, envolver);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, envolver);
  t.w = w; t.h = h;
  return t;
}

export function marco(gl, texturas) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  const bufs = [];
  texturas.forEach((t, i) => {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
    bufs.push(gl.COLOR_ATTACHMENT0 + i);
  });
  gl.drawBuffers(bufs);
  const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Framebuffer incompleto: ' + st);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  f.w = texturas[0].w; f.h = texturas[0].h; f.tex = texturas;
  return f;
}

// Vértice de triángulo a pantalla completa (sin buffers).
export const VS_PANTALLA = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export function dibujarPantalla(gl) { gl.drawArrays(gl.TRIANGLES, 0, 3); }

export function enlazarTex(gl, unidad, tex) {
  gl.activeTexture(gl.TEXTURE0 + unidad);
  gl.bindTexture(gl.TEXTURE_2D, tex);
}

// Ruido simplex 3D con gradiente analítico (Ashima/Gustavson, licencia MIT).
export const GLSL_RUIDO = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
vec4 snoiseD(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-0.5;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  vec4 j=p-49.0*floor(p*(1.0/49.0));
  vec4 x_=floor(j*(1.0/7.0));
  vec4 y_=floor(j-7.0*x_);
  vec4 x=(x_*2.0+0.5)/7.0-1.0;
  vec4 y=(y_*2.0+0.5)/7.0-1.0;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 g0=vec3(a0.xy,h.x);
  vec3 g1=vec3(a0.zw,h.y);
  vec3 g2=vec3(a1.xy,h.z);
  vec3 g3=vec3(a1.zw,h.w);
  vec4 nr=taylorInvSqrt(vec4(dot(g0,g0),dot(g1,g1),dot(g2,g2),dot(g3,g3)));
  g0*=nr.x; g1*=nr.y; g2*=nr.z; g3*=nr.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  vec4 m2=m*m; vec4 m3=m2*m; vec4 m4=m2*m2;
  vec3 grad=-6.0*m3.x*x0*dot(x0,g0)+m4.x*g0
            -6.0*m3.y*x1*dot(x1,g1)+m4.y*g1
            -6.0*m3.z*x2*dot(x2,g2)+m4.z*g2
            -6.0*m3.w*x3*dot(x3,g3)+m4.w*g3;
  vec4 px=vec4(dot(x0,g0),dot(x1,g1),dot(x2,g2),dot(x3,g3));
  return 42.0*vec4(grad,dot(m4,px));
}
float snoise(vec3 v){ return snoiseD(v).w; }
// Campo sin divergencia (Bridson): producto vectorial de dos gradientes.
vec3 rizo(vec3 p){
  vec3 a=snoiseD(p).xyz;
  vec3 b=snoiseD(p+vec3(31.416,-47.853,12.793)).xyz;
  return cross(a,b);
}
float hash12(vec2 p){ vec3 p3=fract(vec3(p.xyx)*0.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
vec2 hash22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }
float hash11(float p){ p=fract(p*0.1031); p*=p+33.33; p*=p+p; return fract(p); }
`;
