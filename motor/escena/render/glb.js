// EV10.1 · Lector de los modelos propios (GLB de Blender). Sin ventana ni WebGL: solo números, para poder probarlo.
// Un modelo queda en «huesos» (articulaciones o piezas sueltas que se mueven), niveles de detalle ya juntos y animaciones.
import { m4 } from '../../comun/mat.js';

const MAGIA = 0x46546c67, JSON_ = 0x4e4f534a, BIN = 0x004e4942;
const TIPOS = Object.freeze({ 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array });
const PARTES = Object.freeze({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 });
/** Bytes por vértice: posición 12, normal 12, textura 8, huesos 4, pesos 4 y material 4. */
export const BYTES_VERTICE = 44;
/** Lo que avanza un ciclo entero de «Andar» (ZANCADA en herramientas/arte/muestra.py). */
export const ZANCADA = 0.8;
export const MAX_HUESOS = 44, MAX_MATERIALES = 16;

/** Separa un GLB en su índice y sus datos. Lanza si está cortado, es de otra versión o pide algo de fuera. */
export function abrirGlb(datos) {
  const v = new DataView(datos);
  if (datos.byteLength < 28 || v.getUint32(0, true) !== MAGIA || v.getUint32(4, true) !== 2) throw new Error('GLB: no es un modelo de la versión 2');
  if (v.getUint32(8, true) !== datos.byteLength) throw new Error('GLB: archivo cortado');
  let json = null, bin = null;
  for (let p = 12; p + 8 <= datos.byteLength;) {
    const largo = v.getUint32(p, true), tipo = v.getUint32(p + 4, true);
    if (p + 8 + largo > datos.byteLength) throw new Error('GLB: trozo cortado');
    if (tipo === JSON_) json = JSON.parse(new TextDecoder().decode(new Uint8Array(datos, p + 8, largo)));
    else if (tipo === BIN) bin = { desde: p + 8, largo };
    p += 8 + largo;
  }
  if (!json || !bin) throw new Error('GLB: le falta una parte');
  if (json.extensionsRequired?.some((e) => e !== 'KHR_mesh_quantization')) throw new Error(`GLB: extensión no admitida ${json.extensionsRequired}`);
  for (const b of [...(json.buffers || []), ...(json.images || [])]) if (b.uri) throw new Error('GLB: pide un archivo de fuera');
  return { json, datos, bin };
}

// Los números de un acceso, seguidos. Los enteros normalizados salen entre 0 y 1, o entre −1 y 1 si llevan signo.
function leer({ json, datos, bin }, i) {
  const a = json.accessors[i], vista = json.bufferViews[a.bufferView], T = TIPOS[a.componentType], n = PARTES[a.type];
  if (!T || !n || a.sparse || !vista) throw new Error('GLB: datos no admitidos');
  const paso = vista.byteStride || T.BYTES_PER_ELEMENT * n, desde = bin.desde + (vista.byteOffset || 0) + (a.byteOffset || 0);
  if (desde + paso * (a.count - 1) + T.BYTES_PER_ELEMENT * n > bin.desde + bin.largo) throw new Error('GLB: datos fuera del archivo');
  const divisor = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1, sale = divisor === 1 ? new T(a.count * n) : new Float32Array(a.count * n);
  if (divisor === 1 && paso === T.BYTES_PER_ELEMENT * n) { sale.set(new T(datos.slice(desde, desde + paso * a.count))); return sale; } // lo normal: todo seguido
  for (let k = 0; k < a.count; k++) {
    const fila = new T(datos.slice(desde + k * paso, desde + k * paso + n * T.BYTES_PER_ELEMENT));
    for (let c = 0; c < n; c++) sale[k * n + c] = fila[c] / divisor;
  }
  return sale;
}

const local = ([tx, ty, tz], [x, y, z, w], [a, b, c]) => new Float32Array([
  (1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
  2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
  2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, tx, ty, tz, 1]);

/** Un GLB entero listo para usar: { nombre, huesos, niveles: [{ vertices, indices, triangulos }], materiales, animaciones, medidas }. */
export function leerModelo(datos, nombre = '') {
  const g = abrirGlb(datos), { json } = g;
  const nodos = json.nodes.map((n) => ({ nombre: n.name || '', padre: -1, t: n.translation || [0, 0, 0], r: n.rotation || [0, 0, 0, 1], s: n.scale || [1, 1, 1], malla: n.mesh, piel: n.skin }));
  json.nodes.forEach((n, i) => (n.children || []).forEach((h) => { nodos[h].padre = i; }));
  // De padres a hijos, para calcular cada pose de una pasada.
  const orden = []; const meter = (i) => { orden.push(i); (json.nodes[i].children || []).forEach(meter); };
  nodos.forEach((n, i) => { if (n.padre < 0) meter(i); });

  const huesos = [], huesoDe = new Map();
  const hueso = (nodo, inversa) => { const k = `${nodo}`; if (!huesoDe.has(k)) { huesoDe.set(k, huesos.length); huesos.push({ nodo, nombre: nodos[nodo].nombre, inversa }); } return huesoDe.get(k); };
  const pieles = (json.skins || []).map((p) => { const inv = leer(g, p.inverseBindMatrices); return p.joints.map((n, k) => hueso(n, inv.slice(k * 16, k * 16 + 16))); });
  const materiales = (json.materials || []).map((m) => {
    const p = m.pbrMetallicRoughness || {}, e = m.emissiveFactor || [0, 0, 0], fuerza = m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1;
    return { nombre: m.name, color: (p.baseColorFactor || [1, 1, 1]).slice(0, 3), metal: p.metallicFactor ?? 1, rugosidad: p.roughnessFactor ?? 1, emite: Math.max(...e) * fuerza, textura: !!p.baseColorTexture };
  });

  const trozos = [[], []];
  nodos.forEach((n, i) => {
    if (n.malla === undefined) return;
    const sueltos = n.piel === undefined ? hueso(i, m4.identidad()) : -1, nivel = /_L(\d)$/.exec(n.nombre)?.[1];
    for (const p of json.meshes[n.malla].primitives) {
      if ((p.mode ?? 4) !== 4) throw new Error('GLB: solo se admiten triángulos');
      const trozo = { pos: leer(g, p.attributes.POSITION), nor: leer(g, p.attributes.NORMAL), uv: p.attributes.TEXCOORD_0 === undefined ? null : leer(g, p.attributes.TEXCOORD_0), material: p.material ?? 0, indices: leer(g, p.indices), hueso: sueltos };
      if (sueltos < 0) { trozo.hs = leer(g, p.attributes.JOINTS_0); trozo.ps = leer(g, p.attributes.WEIGHTS_0); trozo.piel = pieles[n.piel]; }
      if (nivel === undefined) trozos.forEach((t) => t.push(trozo)); else trozos[+nivel].push(trozo); // lo que se mueve va en los dos
    }
  });
  if (huesos.length > MAX_HUESOS || materiales.length > MAX_MATERIALES) throw new Error('GLB: demasiados huesos o materiales');
  const niveles = trozos.filter((t) => t.length).map(juntar);

  const animaciones = {};
  for (const a of json.animations || []) {
    const canales = a.channels.map((c) => { const s = a.samplers[c.sampler]; return { nodo: c.target.node, que: c.target.path, tiempos: leer(g, s.input), valores: leer(g, s.output), salto: s.interpolation === 'STEP' }; });
    animaciones[a.name] = { dura: Math.max(...canales.map((c) => c.tiempos.at(-1))), canales };
  }
  const imagen = json.images?.[0], vista = imagen && json.bufferViews[imagen.bufferView];
  return { nombre, autoria: json.asset.copyright || '', nodos, orden, huesos, niveles, materiales, animaciones, imagen: vista ? { tipo: imagen.mimeType, bytes: vista.byteLength } : null, bytes: datos.byteLength };
}

// Todos los trozos de un nivel en un solo bloque: así cada modelo se dibuja de una vez.
function juntar(trozos) {
  const nV = trozos.reduce((n, t) => n + t.pos.length / 3, 0), nI = trozos.reduce((n, t) => n + t.indices.length, 0);
  if (nV > 65535) throw new Error('GLB: demasiados vértices');
  const vertices = new ArrayBuffer(nV * BYTES_VERTICE), f = new Float32Array(vertices), b = new Uint8Array(vertices), indices = new Uint16Array(nI);
  let v = 0, q = 0;
  for (const t of trozos) {
    const n = t.pos.length / 3;
    t.indices.forEach((x, k) => { indices[q + k] = x + v; }); q += t.indices.length;
    for (let k = 0; k < n; k++, v++) {
      const F = v * BYTES_VERTICE / 4, B = v * BYTES_VERTICE;
      for (let c = 0; c < 3; c++) { f[F + c] = t.pos[k * 3 + c]; f[F + 3 + c] = t.nor[k * 3 + c]; }
      if (t.uv) { f[F + 6] = t.uv[k * 2]; f[F + 7] = t.uv[k * 2 + 1]; }
      if (t.hueso >= 0) { b[B + 32] = t.hueso; b[B + 36] = 255; }
      else {
        let falta = 255, mayor = 0;
        for (let c = 0; c < 4; c++) { b[B + 32 + c] = t.piel[t.hs[k * 4 + c]]; const p = Math.round(t.ps[k * 4 + c] * 255); b[B + 36 + c] = p; falta -= p; if (t.ps[k * 4 + c] > t.ps[k * 4 + mayor]) mayor = c; }
        b[B + 36 + mayor] += falta; // los pesos suman siempre 1
      }
      b[B + 40] = t.material;
    }
  }
  return { vertices, indices, triangulos: nI / 3 };
}

// ------------------------------------------------------------------ poses
const LARGO = Object.freeze({ translation: 3, rotation: 4, scale: 3 });
const CAMPO = Object.freeze({ translation: 't', rotation: 'r', scale: 's' });
function muestra(canal, t) {
  const { tiempos, valores } = canal, n = LARGO[canal.que];
  let a = 0, b = tiempos.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (tiempos[m] <= t) a = m; else b = m; }
  const hueco = tiempos[b] - tiempos[a], k = hueco > 0 ? Math.min(1, Math.max(0, (t - tiempos[a]) / hueco)) : 0;
  return mezclar(valores.subarray(a * n, a * n + n), valores.subarray(b * n, b * n + n), canal.salto ? 0 : k);
}
function mezclar(a, b, k) {
  let lado = 1;
  if (a.length === 4 && a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) lado = -1; // por el camino corto
  const s = Array.from(a, (x, i) => x + (b[i] * lado - x) * k);
  if (s.length === 4) { const l = Math.hypot(...s) || 1; return s.map((x) => x / l); }
  return s;
}
/**
 * Matrices de cada hueso para dibujar (16 números por hueso) y `en`: dónde queda cada nodo.
 * `capas`: [{ anim, t, peso }] de menos a más; cada una se mezcla sobre lo anterior. `mundo`: dónde está el modelo.
 * `retoque(nombreNodo, local)`: puede cambiar { t, r, s } de un nodo (mirar, encoger el tren…).
 */
export function posar(modelo, capas, mundo, retoque = null) {
  const locales = modelo.nodos.map((n) => ({ t: n.t, r: n.r, s: n.s }));
  for (const { anim, t, peso = 1, bucle = true } of capas) {
    const a = modelo.animaciones[anim];
    if (!a || peso <= 0) continue;
    const cuando = bucle ? ((t % a.dura) + a.dura) % a.dura : Math.min(a.dura, Math.max(0, t));
    for (const c of a.canales) { const l = locales[c.nodo], campo = CAMPO[c.que]; if (campo) l[campo] = peso >= 1 ? muestra(c, cuando) : mezclar(l[campo], muestra(c, cuando), peso); }
  }
  const en = new Array(modelo.nodos.length);
  for (const i of modelo.orden) {
    const n = modelo.nodos[i], l = locales[i];
    if (retoque) retoque(n.nombre, l);
    en[i] = m4.mul(n.padre < 0 ? mundo : en[n.padre], local(l.t, l.r, l.s));
  }
  const huesos = new Float32Array(modelo.huesos.length * 16);
  modelo.huesos.forEach((h, k) => huesos.set(m4.mul(en[h.nodo], h.inversa), k * 16));
  return { huesos, en: (nombre) => en[modelo.nodos.findIndex((n) => n.nombre === nombre)] };
}
export const colocar = (x, y, z, rumbo = 0, escala = 1) => local([x, y, z], [0, Math.sin(rumbo / 2), 0, Math.cos(rumbo / 2)], [escala, escala, escala]);
/** Giro alrededor de un eje, para los retoques. */
export const giroDe = ([x, y, z], a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
export const porGiro = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
