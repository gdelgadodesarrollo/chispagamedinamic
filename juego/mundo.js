// El escenario entero: junta cielo, asteroide, modelos, piezas sencillas, Chispa y destellos en un marco de luz y lo revela.
// Es el render de la colonia a pie de Chispagame (suelo/index.js) sin su pueblo: aquí manda la lista de cosas que le pasa el juego.
import { aligerar, precalentar } from '../motor/comun/gl.js';
import { m4 } from '../motor/comun/mat.js';
import { crearAzar, ponerAzar } from '../motor/escena/render/espacio/glsl.js';
import { crearTramas, fuentesTramas } from '../motor/escena/render/espacio/tramas.js';
import { crearLuz, fuentesLuz } from '../motor/escena/render/espacio/luz.js';
import { crearFuegos, fuentesFuegos } from '../motor/escena/render/espacio/fuegos.js';
import { LUCES_MAX, UNIDAD, SOL } from '../motor/escena/render/suelo/luz-dia.js';
import { tonosDe } from '../motor/escena/render/suelo/climas.js';
import { crearTexturas, fuentesTexturas } from '../motor/escena/render/suelo/texturas.js';
import { crearCielo, fuentesCielo } from '../motor/escena/render/suelo/cielo-espacio.js';
import { crearCampo, fuentesCampo, PISADAS_MAX } from '../motor/escena/render/suelo/campo.js';
import { crearCuerpos, fuentesCuerpos } from '../motor/escena/render/suelo/cuerpos.js';

const LUCES_BASICA = 4, PELDANO_MS = 12, ADELANTE = 0.9, LIBRE = 0.9; // Chispa es una imagen plana: se pinta algo por delante para que el suelo no le corte los pies

export async function crearMundo(gl, modelos, nombres, { calidad = 'alta', otras = [], alAvanzar = () => {} } = {}) {
  const basica = calidad === 'basica'; aligerar(basica ? 2 : calidad === 'ligera' ? 1 : 0); const fuentes = [...fuentesCielo(), ...fuentesTexturas(), ...fuentesCampo(), ...fuentesCuerpos(), ...fuentesTramas(), ...fuentesFuegos(), ...fuentesLuz(), ...otras];
  await precalentar(gl, fuentes, { alAvanzar: (k) => alAvanzar(k * 0.4) });
  const azar = crearAzar(gl), cielo = crearCielo(gl), texturas = crearTexturas(gl, calidad), campo = crearCampo(gl, calidad), cuerpos = crearCuerpos(gl, calidad), fuegos = crearFuegos(gl, 'baja'), luz = crearLuz(gl), tramas = crearTramas(gl, calidad);
  const poner = () => ponerAzar(gl, azar), posLuces = new Float32Array(LUCES_MAX * 4), colLuces = new Float32Array(LUCES_MAX * 3), pisadas = new Float32Array(PISADAS_MAX * 4), ajustes = { muestras: calidad === 'alta' ? 4 : calidad === 'ligera' || basica ? 0 : 2, densidad: 1, sombra: true, brillo: true, chispa: true, campo: true, cuerpos: true, cielo: true };
  const cruda = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(cruda, k, v);
  modelos.pedir(nombres);
  const quedan = () => nombres.filter((n) => !cuerpos.mallas.tiene(n) && !modelos.estado().fallos.includes(n)).length;
  for (;;) { // todo lo que se cuece una vez: superficies, cielo y modelos
    const hasta = performance.now() + PELDANO_MS; let algo = true;
    while (algo && performance.now() < hasta) { if (!tramas.listo()) tramas.cocer(); else if (!texturas.listo()) texturas.cocer(); else if (!cielo.listo()) cielo.cocer(poner); else algo = cuerpos.mallas.alDia(modelos, nombres); }
    const q = quedan(); alAvanzar(0.4 + 0.6 * (1 - q / nombres.length)); if (!q && tramas.listo() && texturas.listo() && cielo.listo()) break; await new Promise((r) => setTimeout(r, 0));
  }
  const enlazar = () => { gl.activeTexture(gl.TEXTURE0 + UNIDAD.CIELO); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cielo.cubo()); gl.activeTexture(gl.TEXTURE0 + UNIDAD.SOMBRA); gl.bindTexture(gl.TEXTURE_2D, cuerpos.sombra); gl.activeTexture(gl.TEXTURE0 + UNIDAD.CRUDA); gl.bindTexture(gl.TEXTURE_2D, cuerpos.sombra); gl.bindSampler(UNIDAD.CRUDA, cruda); gl.activeTexture(gl.TEXTURE0); };

  return {
    ajustes,
    /** Caminos y claros del nivel. La hierba brota entera antes de volver. */
    async poner(mapa) { campo.preparar(mapa); while (!campo.listo()) { campo.crecer(PELDANO_MS); await new Promise((r) => setTimeout(r, 0)); } },
    /** `copias`: modelos posados. `vivas` y `bulto`: piezas sencillas (la segunda solo hace sombra). `chispa`: { x, z, pos }. `pisan`: quién aplasta la hierba. */
    dibujar({ camara, t, copias, vivas, bulto, chispa, dibujarChispa, focos = [], pisan = [], pincel, burbujas = [], sentir = null, clima = null }) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; poner();
      if (basica) for (const c of copias) c.nivel = c.modelo.niveles.length - 1; // la versión sencilla de cada modelo, que ya viene hecha
      cuerpos.poner('vivas', vivas); cuerpos.poner('bulto', bulto); cuerpos.preparar(copias, t, ajustes.sombra);
      pisadas.fill(0); pisan.slice(0, PISADAS_MAX).forEach((p, i) => pisadas.set([p.x, p.z, p.r, 1], i * 4));
      const n = Math.min(focos.length, basica ? LUCES_BASICA : LUCES_MAX); for (let i = 0; i < n; i++) { posLuces.set([...focos[i].pos, focos[i].fuerza], i * 4); colLuces.set(focos[i].color, i * 3); }
      let foco = [0, 0, 1, 0], hondo = 0.5; if (chispa) {
        const enP = (p) => { const q = m4.aplicar(camara.vp, [...p, 1]); return [(q[0] / q[3] * 0.5 + 0.5) * w, (q[1] / q[3] * 0.5 + 0.5) * h, q[2] / q[3] * 0.5 + 0.5]; }, a = enP(chispa.pos), b = enP([chispa.pos[0], chispa.pos[1] + 1, chispa.pos[2]]), d = chispa.pos.map((v, i) => camara.ojo[i] - v), l = Math.hypot(...d) || 1;
        foco = [a[0], a[1], Math.max(1, Math.abs(b[1] - a[1]) * 0.9), l - LIBRE]; hondo = Math.min(1, Math.max(0, enP(chispa.pos.map((v, i) => v + d[i] / l * ADELANTE))[2]));
      }
      const tonos = tonosDe(clima), comunes = { ...tonos, uVP: camara.vp, uOjo: camara.ojo, uT: t, uViva: 1, uDano: 0, uCielo: UNIDAD.CIELO, uSombra: UNIDAD.SOMBRA, uCruda: UNIDAD.CRUDA, uVPSombra: cuerpos.vpSombra, uConSombra: 1, uPixSombra: 1 / cuerpos.lado, uLuces: posLuces, uColorLuz: colLuces, uNLuces: n };
      luz.empezar(w, h, ajustes.muestras); enlazar();
      if (ajustes.cuerpos) cuerpos.dibujar(comunes, { texturas: texturas.textura, tramas: tramas.textura, foco, aire: t }); if (ajustes.campo) campo.dibujar(comunes, { densidad: ajustes.densidad, camara, texturas: texturas.textura, tramas: tramas.textura, pisadas });
      if (ajustes.cielo) cielo.dibujar({ camara, t, viva: 1, tonos }); enlazar();
      if (chispa && ajustes.chispa) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.depthRange(hondo, hondo); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); dibujarChispa(); gl.depthRange(0, 1); gl.depthMask(true); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); }
      fuegos.dibujar(pincel, { camara, t, calma: 0, burbujas, polvo: [0.55, 0.70, 1.0], alto: h });
      luz.revelar({ brillo: ajustes.brillo, exposicion: 1.08, fuerza: 0.06, t, sentir });
      for (const [u, k] of [[UNIDAD.CIELO, gl.TEXTURE_CUBE_MAP], [UNIDAD.CAPAS, gl.TEXTURE_2D_ARRAY], [UNIDAD.TRAMAS, gl.TEXTURE_2D_ARRAY], [UNIDAD.SOMBRA, gl.TEXTURE_2D], [UNIDAD.MAPA, gl.TEXTURE_2D], [UNIDAD.CRUDA, gl.TEXTURE_2D]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(k, null); } gl.bindSampler(UNIDAD.CRUDA, null); gl.activeTexture(gl.TEXTURE0);
    },
    solEnVista: ({ vista: v }) => [0, 1, 2].map((e) => v[e] * SOL[0] + v[4 + e] * SOL[1] + v[8 + e] * SOL[2]),
    medida: () => ({ ...cuerpos.medida(), ...campo.medida() }),
  };
}
