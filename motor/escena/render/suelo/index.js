// La colonia a pie entera: junta el cielo, el campo, lo que se levanta del suelo, Chispa y lo que brilla en un marco de luz, y lo revela.
// Se prepara a trozos mientras se está en órbita, para que bajar no espere. Si el equipo no puede con ella, sigue la sencilla (superficie.js).
import { crearTurno, precalentar } from '../../../comun/gl.js';
import { m4 } from '../../../comun/mat.js';
import { crearAzar, ponerAzar } from '../espacio/glsl.js';
import { crearTramas, fuentesTramas } from '../espacio/tramas.js';
import { crearLuz, fuentesLuz } from '../espacio/luz.js';
import { crearFuegos, crearPincel, fuentesFuegos } from '../espacio/fuegos.js';
import { MODELO } from '../modelos.js';
import { crearEstorbos } from '../estorbos.js';
import { crearReparto } from '../reparto.js';
import { crearLista, piezasFijas, piezasPersona, piezasPolvo } from '../piezas.js';
import { LUCES_MAX, SOL, UNIDAD } from './luz-dia.js';
import { tonosDe } from './climas.js';
import { crearTexturas, fuentesTexturas } from './texturas.js';
import { crearCieloDia, fuentesCieloDia } from './cielo-dia.js';
import { crearCampo, fuentesCampo, PISADAS_MAX } from './campo.js';
import { crearCuerpos, fuentesCuerpos } from './cuerpos.js';
import { crearColocacion, focosDia, llenarDestellos, modelosDe } from './colocacion.js';
import { crearCompaneras } from './companeras.js';

const HIERBA_MS = 2.5; // cuánto se reparte de hierba por cuadro
const ESFERA = 2, CERCA_DE_CHISPA = 0.55, LIBRE_DELANTE = 0.75, PECHO = 0.65; // Chispa es una imagen plana: se pinta algo por delante de su sitio para que el suelo no le corte los pies
export const NIVEL_COLONIA = Object.freeze({
  alta: Object.freeze({ muestras: 4, brillo: true, rayos: 14, alcance: 1.3 }), media: Object.freeze({ muestras: 4, brillo: true, rayos: 10, alcance: 0.85 }), baja: Object.freeze({ muestras: 2, brillo: true, alcance: 0.4 }),
});
export const fuentesColonia = (conTramas = true) => [...fuentesCieloDia(), ...fuentesTexturas(), ...fuentesCampo(), ...fuentesCuerpos(), ...(conTramas ? fuentesTramas() : []), ...fuentesFuegos(), ...fuentesLuz()];
const POCOS = 2, RESPIRO_MS = 12; // cuántos programas a la vez y cuánto se espera entre parte y parte, si es con el juego en marcha

/** Compila sin parar la ventana y crea el render. `compartido`: { azar, tramas } de la órbita, si los hay. `despacio`: con el juego en marcha. */
export async function abrirColonia(gl, modelos, { calidad = 'alta', compartido = null, alCompilar = null, despacio = false } = {}) {
  const borrar = await precalentar(gl, fuentesColonia(!compartido?.tramas), { alAvanzar: alCompilar, ...(despacio ? { aLaVez: POCOS } : {}) }), partes = {};
  try {
    for (const [nombre, crear] of Object.entries(PARTES)) { if (gl.isContextLost()) throw new Error('contexto perdido'); partes[nombre] = crear(gl, calidad, compartido); if (despacio) await new Promise((r) => setTimeout(r, RESPIRO_MS)); }
    return crearRenderColonia(gl, modelos, calidad, compartido, partes);
  } finally { if (borrar) borrar(); }
}
const PARTES = Object.freeze({
  cielo: crearCieloDia, texturas: crearTexturas, campo: crearCampo, cuerpos: crearCuerpos, fuegos: (gl) => crearFuegos(gl, 'baja'), luz: (gl) => crearLuz(gl), tramas: (gl, calidad, compartido) => (compartido?.tramas ? null : crearTramas(gl, calidad)), colocacion: () => crearColocacion(),
});
const todas = (gl, calidad, compartido) => Object.fromEntries(Object.entries(PARTES).map(([n, crear]) => [n, crear(gl, calidad, compartido)]));

export function crearRenderColonia(gl, modelos, calidad = 'alta', compartido = null, partes = todas(gl, calidad, compartido)) {
  const { cielo, texturas, campo, cuerpos, fuegos, luz, tramas, colocacion } = partes, azar = compartido?.azar || crearAzar(gl), texTramas = () => compartido?.tramas || tramas.textura, turno = crearTurno(gl);
  const pincel = crearPincel(), reparto = crearReparto(), estorbos = crearEstorbos(), dame = (n) => (cuerpos.mallas.tiene(n) ? modelos.dame(n) : null); let juego = modelosDe(); modelos.pedir([...juego, MODELO.ESCOMBROS]); // los escombros se leen ya: si hacen falta, es de golpe
  const posLuces = new Float32Array(LUCES_MAX * 4), colLuces = new Float32Array(LUCES_MAX * 3), pisadas = new Float32Array(PISADAS_MAX * 4), previstos = cielo.trozos + texturas.trozos + (tramas ? tramas.trozos : 0) + juego.length + 1;
  let firma = '', hechos = 0, copias = 0, verSol = 1, tAntes = null; campo.preparar(false);
  const poner = () => ponerAzar(gl, azar);
  const cruda = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(cruda, k, v);

  /** Un trozo de lo que falte. Devuelve si hizo algo. */
  function preparar() {
    let algo = true; if (tramas && !tramas.listo()) tramas.cocer(); else if (!texturas.listo()) texturas.cocer(); else if (!cielo.listo()) cielo.cocer(poner); else if (cuerpos.mallas.alDia(modelos, juego)) algo = true; else if (!campo.listo()) campo.crecer(HIERBA_MS); else algo = cielo.cocer(poner);
    if (algo) hechos++; return algo;
  }
  /** Lo mismo con el juego en marcha: no se manda otro hasta que la tarjeta acaba el anterior. Devuelve si queda algo por hacer. */
  const prepararConCalma = () => { if (!turno.libre()) return true; const algo = preparar(); if (algo) turno.marcar(); return algo; };
  const listo = () => cielo.listo() && campo.listo() && texturas.listo() && (!tramas || tramas.listo()) && juego.every((n) => cuerpos.mallas.tiene(n) || modelos.estado().fallos.includes(n));

  /** Las piezas sencillas de lo que no se mueve: solo lo que no esté ya como modelo. */
  const companeras = crearCompaneras();
  function alDiaFijas(aspecto) {
    const con = Object.fromEntries(juego.map((n) => [n, !!dame(n)])), nueva = JSON.stringify([aspecto, con]); if (nueva === firma) return; firma = nueva;
    juego = modelosDe(aspecto); modelos.pedir(juego); cuerpos.poner('fijas', piezasFijas(aspecto, { ...con, campo: true })); campo.preparar(!!aspecto.danada); cielo.conDano(aspecto.danada ? 1 : 0);
  }
  function solALaVista(camara) {
    const vp = camara.vp, s = camara.ojo.map((v, i) => v + SOL[i] * 1000), w = vp[3] * s[0] + vp[7] * s[1] + vp[11] * s[2] + vp[15]; if (w <= 0) return [0, 0, 0];
    const x = (vp[0] * s[0] + vp[4] * s[1] + vp[8] * s[2] + vp[12]) / w * 0.5 + 0.5, y = (vp[1] * s[0] + vp[5] * s[1] + vp[9] * s[2] + vp[13]) / w * 0.5 + 0.5, borde = (v) => Math.min(1, Math.max(0, (Math.min(v, 1 - v) + 0.12) / 0.14)); return [x, y, borde(x) * borde(y)];
  }
  return {
    preparar, prepararConCalma, listo, avance: () => (listo() ? 1 : Math.min(0.98, hechos / previstos)),
    /** `personas`: crearGente().lista(). `chispa`: { x, z, pos }. `dibujarChispa()`: la pinta en el marco que esté puesto. */
    dibujar({ camara, t, aspecto = {}, personas = [], chispa, dibujarChispa = null, nivel = NIVEL_COLONIA.alta, sinDestellos = false, exposicion = 1, desdePisar = null, embarca = null, nave = null, tranvia = undefined }) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, viva = sinDestellos ? 0 : 1, aire = t * viva, dt = tAntes === null ? 0 : Math.min(0.1, Math.max(0, t - tAntes)); tAntes = t; poner(); prepararConCalma(); poner(); alDiaFijas(aspecto);
      // Qué hay y dónde
      const vivas = crearLista(), bulto = crearLista(), gente = reparto.copias({ dame, ojo: camara.ojo, alcance: nivel.alcance, aspecto, personas, chispa, t, quieto: sinDestellos, desdePisar, embarca, nave }), lista = [...gente, ...colocacion.copias({ dame, ojo: camara.ojo, alcance: nivel.alcance, aspecto, t: aire, tranvia }), ...companeras.copias({ dame, compania: aspecto.compania, chispa, t: aire })]; copias = lista.length; estorbos.apuntar(lista, camara.ojo, chispa ? [chispa.pos[0], chispa.pos[1] + PECHO, chispa.pos[2]] : null, dt || 1);
      if (dame(MODELO.NAVE)) piezasPolvo(vivas, sinDestellos ? null : desdePisar); if (!dame(MODELO.HABITANTE)) personas.forEach((p, i) => piezasPersona(vivas, p, i, t, sinDestellos));
      if (chispa) for (const [y, a, b, c] of [[0.30, 0.44, 0.50, 0.38], [0.72, 0.66, 0.60, 0.60], [1.02, 0.50, 0.30, 0.12]]) bulto.pon(ESFERA, [chispa.x, y, chispa.z], [a, b, c], [0, 0, 0]); // su sombra: no tiene malla
      cuerpos.poner('vivas', vivas); cuerpos.poner('bulto', bulto); cuerpos.preparar(lista, aire);
      pisadas.fill(0); [chispa, ...personas].filter(Boolean).slice(0, PISADAS_MAX).forEach((p, i) => pisadas.set([p.x, p.z, i ? 0.32 : 0.42, 1], i * 4));
      const focos = focosDia({ aspecto, t: aire }), n = Math.min(focos.length, LUCES_MAX); for (let i = 0; i < n; i++) { posLuces.set([...focos[i].pos, focos[i].fuerza], i * 4); colLuces.set(focos[i].color, i * 3); }
      let foco = [0, 0, 1, 0], hondo = 0.5; if (chispa) {
        const enP = (p) => { const q = m4.aplicar(camara.vp, [...p, 1]); return [(q[0] / q[3] * 0.5 + 0.5) * w, (q[1] / q[3] * 0.5 + 0.5) * h, q[2] / q[3] * 0.5 + 0.5]; }, a = enP(chispa.pos), b = enP([chispa.pos[0], chispa.pos[1] + 1, chispa.pos[2]]), d = chispa.pos.map((v, i) => camara.ojo[i] - v), l = Math.hypot(...d) || 1;
        foco = [a[0], a[1], Math.max(1, Math.abs(b[1] - a[1]) * 0.62), l - LIBRE_DELANTE]; hondo = Math.min(1, Math.max(0, enP(chispa.pos.map((v, i) => v + d[i] / l * Math.min(CERCA_DE_CHISPA, l * 0.4)))[2]));
      }
      const tonos = tonosDe(aspecto.clima), comunes = { ...tonos, uVP: camara.vp, uOjo: camara.ojo, uT: t, uViva: viva, uDano: aspecto.danada ? 1 : 0, uCielo: UNIDAD.CIELO, uSombra: UNIDAD.SOMBRA, uCruda: UNIDAD.CRUDA, uVPSombra: cuerpos.vpSombra, uConSombra: 1, uPixSombra: 1 / cuerpos.lado, uLuces: posLuces, uColorLuz: colLuces, uNLuces: n };
      // Del marco de luz a la pantalla
      luz.empezar(w, h, nivel.muestras); const enlazar = () => { gl.activeTexture(gl.TEXTURE0 + UNIDAD.CIELO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cielo.cubo()); gl.activeTexture(gl.TEXTURE0 + UNIDAD.SOMBRA); gl.bindTexture(gl.TEXTURE_2D, cuerpos.sombra); gl.activeTexture(gl.TEXTURE0 + UNIDAD.CRUDA); gl.bindTexture(gl.TEXTURE_2D, cuerpos.sombra); gl.bindSampler(UNIDAD.CRUDA, cruda); gl.activeTexture(gl.TEXTURE0); };
      enlazar(); cuerpos.dibujar(comunes, { texturas: texturas.textura, tramas: texTramas(), foco, aire }); campo.dibujar(comunes, { camara, texturas: texturas.textura, tramas: texTramas(), pisadas });
      cielo.dibujar({ camara, t: aire, viva, aurora: aspecto.aurora ? 1 : 0, tonos }); enlazar(); campo.dibujarMar(comunes);
      if (dibujarChispa && chispa) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.depthRange(hondo, hondo); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); dibujarChispa(); gl.depthRange(0, 1); gl.depthMask(true); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); }
      llenarDestellos(pincel, { aspecto, t: aire, ojo: camara.ojo, quieto: sinDestellos }); fuegos.dibujar(pincel, { camara, t: aire, calma: 1 - viva, polvo: [1.35, 1.02, 0.62], alto: h });
      const sol = solALaVista(camara); verSol += (sol[2] - verSol) * (1 - Math.exp(-9 * dt)); if (!dt) verSol = sol[2];
      luz.revelar({ brillo: nivel.brillo, exposicion, fuerza: 0.055, sol: [sol[0], sol[1], verSol * 0.55], rayos: nivel.rayos || 0, calma: 1 - viva, t });
      for (const [u, k] of [[UNIDAD.CIELO, gl.TEXTURE_CUBE_MAP], [UNIDAD.CAPAS, gl.TEXTURE_2D_ARRAY], [UNIDAD.TRAMAS, gl.TEXTURE_2D_ARRAY], [UNIDAD.SOMBRA, gl.TEXTURE_2D], [UNIDAD.MAPA, gl.TEXTURE_2D], [UNIDAD.CRUDA, gl.TEXTURE_2D]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k, null); } gl.bindSampler(UNIDAD.CRUDA, null); gl.activeTexture(gl.TEXTURE0);
    },
    /** Hacia dónde queda el Sol en la vista: Chispa lo lleva en el borde y en el casco. */
    solEnVista: (camara) => { const v = camara.vista; return [0, 1, 2].map((e) => v[e] * SOL[0] + v[4 + e] * SOL[1] + v[8 + e] * SOL[2]); },
    medida: () => ({ faltan: juego.filter((n) => !dame(n)), ...cuerpos.medida(), ...campo.medida(), copias, marco: luz.medida(), destellos: pincel.cuantas() }),
    /** En órbita no hace falta el marco grande: se suelta su memoria y se conserva lo cocido para la próxima bajada. */
    soltar() { luz.soltar(); reparto.olvidar(); colocacion.olvidar(); companeras.olvidar(); estorbos.olvidar(); tAntes = null; },
    liberar() { for (const x of [cielo, texturas, campo, cuerpos, fuegos, luz, tramas]) x?.liberar(); gl.deleteSampler(cruda); if (!compartido?.azar) gl.deleteTexture(azar); },
  };
}
