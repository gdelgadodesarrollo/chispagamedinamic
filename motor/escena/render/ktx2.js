// EV10.2 · Texturas KTX2 con BC1. Si la tarjeta no admite ese formato, se descomprimen aquí y se suben normales.
const MARCA = [0xab, 0x4b, 0x54, 0x58, 0x20, 0x32, 0x30, 0xbb, 0x0d, 0x0a, 0x1a, 0x0a], BC1 = 131;

/** { ancho, alto, niveles: [Uint8Array] } del tamaño mayor al menor. Lanza si no es una KTX2 de las nuestras. */
export function leerKtx2(datos) {
  const v = new DataView(datos), b = new Uint8Array(datos);
  if (datos.byteLength < 104 || MARCA.some((x, i) => b[i] !== x)) throw new Error('KTX2: no lo es');
  const [formato, , ancho, alto, , , caras, cuantos, comprimida] = Array.from({ length: 9 }, (_, i) => v.getUint32(12 + i * 4, true));
  if (formato !== BC1 || caras !== 1 || comprimida || !cuantos || cuantos > 14) throw new Error('KTX2: formato no admitido');
  const niveles = [];
  for (let i = 0; i < cuantos; i++) {
    const desde = Number(v.getBigUint64(80 + i * 24, true)), largo = Number(v.getBigUint64(88 + i * 24, true)), w = Math.max(1, ancho >> i), h = Math.max(1, alto >> i);
    if (largo !== Math.ceil(w / 4) * Math.ceil(h / 4) * 8 || desde + largo > datos.byteLength) throw new Error('KTX2: tamaño equivocado');
    niveles.push(new Uint8Array(datos, desde, largo));
  }
  return { ancho, alto, niveles };
}
/** Un tamaño BC1 a RGBA de 8 bits. */
export function descomprimir(bloques, ancho, alto) {
  const sale = new Uint8Array(ancho * alto * 4), v = new DataView(bloques.buffer, bloques.byteOffset, bloques.byteLength), a8 = (q) => [((q >> 11) * 255) / 31, (((q >> 5) & 63) * 255) / 63, ((q & 31) * 255) / 31];
  const porFila = Math.ceil(ancho / 4);
  for (let i = 0; i < bloques.byteLength / 8; i++) {
    const q0 = v.getUint16(i * 8, true), q1 = v.getUint16(i * 8 + 2, true), bits = v.getUint32(i * 8 + 4, true), a = a8(q0), b = a8(q1);
    const paleta = q0 > q1 ? [a, b, a.map((x, k) => (2 * x + b[k]) / 3), a.map((x, k) => (x + 2 * b[k]) / 3)] : [a, b, a.map((x, k) => (x + b[k]) / 2), [0, 0, 0]];
    for (let k = 0; k < 16; k++) {
      const x = (i % porFila) * 4 + (k & 3), y = Math.floor(i / porFila) * 4 + (k >> 2);
      if (x >= ancho || y >= alto) continue;
      const c = paleta[(bits >>> (k * 2)) & 3], p = (y * ancho + x) * 4;
      sale[p] = Math.round(c[0]); sale[p + 1] = Math.round(c[1]); sale[p + 2] = Math.round(c[2]); sale[p + 3] = 255;
    }
  }
  return sale;
}
/** Sube la textura a la tarjeta con todos sus tamaños. `ktx` nulo: un punto blanco, para que el material quede liso. */
export function subirTextura(gl, ktx) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  const s3tc = ktx && gl.getExtension('WEBGL_compressed_texture_s3tc');
  if (!ktx) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  else ktx.niveles.forEach((n, i) => {
    const w = Math.max(1, ktx.ancho >> i), h = Math.max(1, ktx.alto >> i);
    if (s3tc) gl.compressedTexImage2D(gl.TEXTURE_2D, i, s3tc.COMPRESSED_RGB_S3TC_DXT1_EXT, w, h, 0, n);
    else gl.texImage2D(gl.TEXTURE_2D, i, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, descomprimir(n, w, h));
  });
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, ktx ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MAX_LEVEL, ktx ? ktx.niveles.length - 1 : 0]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return t;
}
