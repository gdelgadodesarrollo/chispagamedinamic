// Chispa: la original de Chispagame (campos de distancia, su esqueleto y su arma), dibujada a pie.
import { programa, uniformes, VS_PANTALLA } from '../motor/comun/gl.js';
import { m4 } from '../motor/comun/mat.js';
import { CHISPA_FS } from '../motor/mascota/shaders.js';
import * as R from '../motor/mascota/rig.js';
import { chispaDeJuego, crearPelo, ponerPelo, UNIDAD_PELO } from '../motor/escena/render/espacio/chispa-luz.js';
import { crearArmaChispa, uniformesArma } from '../motor/escena/arma-chispa.js';
import { posarPaso } from '../motor/escena/paseo.js';

export const FUENTES_CHISPA = [VS_PANTALLA, chispaDeJuego(CHISPA_FS)];
export const TALLA = 0.80, ALTO = 0.60; // cuánto mide en el mundo una unidad de su cuerpo, y a qué altura queda su centro
const NADA = new Float32Array(16);
export function crearChispa(gl) {
  const prog = programa(gl, ...FUENTES_CHISPA, 'chispa'), pelo = crearPelo(gl), vacio = gl.createVertexArray(), rig = R.crearRig(), arma = crearArmaChispa();
  let ultima = null, golpe = 0, traje = null;
  return {
    rig, /** Los colores del traje: { tela, borde, luz } o nada para el suyo. */ vestir(q) { traje = q?.tela ? q : null; }, reir() { rig.risa = 0.9; }, disparar() { golpe = 1; }, saltar(k = 1) { R.golpeEstira(rig, -k, k * 2, -k); },
    /** `s`: { x, z, y, rumbo, paso, anda, apunta: [x, y, z] | null, cara, alza }. Se llama una vez por cuadro, antes de dibujar. */
    animar(s, dt, t) {
      R.animarCara(rig, s.cara || 'feliz', dt, t, {}); R.animarOrejas(rig, s.cara || 'feliz', dt, [0, s.anda ? Math.sin(s.paso * 2) * 900 * s.anda : 0], {});
      R.animarExtremidades(rig, s.alza ? 'arriba' : 'flotar', 'flotar', dt, t, 0); if (!s.alza) posarPaso(rig, { paso: s.paso, fuerza: s.anda });
      R.animarCola(rig, dt, t, [0, 0], 0.6 + s.anda, 1, 0); R.animarEstira(rig, dt, Math.sin(t * 1.8) * 0.012 + Math.abs(Math.sin(s.paso)) * 0.05 * s.anda); rig.propulsor.fill(0.1);
      const actitud = { yaw: s.rumbo, pitch: 0.10 * s.anda, roll: Math.sin(s.paso) * 0.07 * s.anda, cabeza: { yaw: 0, pitch: -0.12, roll: -Math.sin(s.paso) * 0.05 * s.anda } };
      const a = arma.avanzar(dt, { activa: !!s.apunta, fuego: golpe > 0.5, retroceso: golpe, direccion: s.apunta, actitud }); golpe = Math.max(0, golpe - dt * 7);
      Object.assign(rig.cabeza, a.actitud.cabeza); rig.mirada[0] = rig.mirada[1] = 0; R.limitarArticulaciones(rig); ultima = { s, a, t };
      const k = TALLA / 0.49; return { boca: [s.x + a.boca[0] * k, ALTO + a.boca[1] * k, s.z + a.boca[2] * k] };
    },
    pos: (s) => [s.x, ALTO + (s.y || 0) + Math.abs(Math.sin(s.paso)) * 0.09 * s.anda, s.z],
    dibujar(cam, pos, sol) {
      const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, en = (p) => { const c = m4.aplicar(cam.vp, [...p, 1]); return c[3] > 0 ? [(c[0] / c[3] * 0.5 + 0.5) * W, (1 - (c[1] / c[3] * 0.5 + 0.5)) * H, c[3]] : null; }, p = en(pos); if (!p || !ultima) return;
      const escala = TALLA * cam.proy[5] * H * 0.5 / p[2], tam = Math.ceil(3.7 * escala), { a, t } = ultima, u = R.uniformesRig(rig, [p[0], p[1]], H, escala, tam, t, 1), { yaw, pitch, roll } = a.actitud;
      u.u.uCuerpoT = R.m3.t(R.m3.mul(m4.mat3(cam.vista), R.m3.mul(R.m3.y(yaw), R.m3.mul(R.m3.x(pitch), R.m3.z(roll)))));
      Object.assign(u.u, uniformesArma(a)); u.u.uManoD = rig.manoD.map((v, i) => v + (a.manoD[i] - v) * a.mano); u.u.uManoI = rig.manoI.map((v, i) => v + (a.manoI[i] - v) * a.apoya);
      Object.assign(u.u, { uFrio: 0, uMarco: 1, uDia: 1, uSolV: [...sol, 0.9], uPelo: UNIDAD_PELO, uTraje: traje ? [...traje.tela, 0.92] : [0, 0, 0, 0], uDetalle: traje ? [...traje.borde, 0.9] : [0, 0, 0, 0], uLuzTraje: traje ? [...traje.luz, 0.9] : [0, 0, 0, 0], uReflA: NADA, uReflB: NADA });
      gl.viewport(...u.vista); gl.useProgram(prog.p); ponerPelo(gl, pelo); uniformes(gl, prog, u.u); gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    },
  };
}
