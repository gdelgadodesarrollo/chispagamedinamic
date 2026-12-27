// La colonia a pie en el juego: se prepara por detrás mientras se vuela, dice cuánto le falta y se dibuja. Si el equipo no puede con ella
// se retira, y quien la usa sigue con la sencilla (superficie.js). Aquí no hay reglas del juego.
import { abrirColonia, NIVEL_COLONIA } from './suelo/index.js';

const ESTADO = Object.freeze({ CERRADA: 'cerrada', COMPILANDO: 'compilando', COCIENDO: 'cociendo', LISTA: 'lista', RETIRADA: 'retirada' });
const CON_PRISA_MS = 10;      // cuánto se prepara por cuadro cuando alguien espera con el velo puesto; volando, un trozo y ya
const PARTE_COMPILAR = 0.45;  // de lo que se dice que falta, lo que se lleva compilar

export function crearPueblo({ modelos, avisar = () => {}, abrir: abrirRender = abrirColonia, reloj = () => performance.now() }) {
  let estado = ESTADO.CERRADA, colonia = null, turno = 0, compilado = 0, visto = 0;
  function retirar(error) { estado = ESTADO.RETIRADA; try { colonia?.liberar(); } catch { /* sin contexto no hay nada que soltar */ } colonia = null; avisar(`la colonia a pie sigue con el dibujo sencillo: ${error?.message || error}`); }
  return {
    cerrada: () => estado === ESTADO.CERRADA, lista: () => estado === ESTADO.LISTA,
    /** Si bajar ahora obligaría a esperar. Cerrada o retirada no se espera nada: la sencilla no se prepara. */
    falta: () => estado === ESTADO.COMPILANDO || estado === ESTADO.COCIENDO,
    /** De 0 a 1, y nunca hacia atrás. */
    avance() { return visto = Math.max(visto, estado === ESTADO.LISTA ? 1 : compilado * PARTE_COMPILAR + (colonia ? colonia.avance() * (1 - PARTE_COMPILAR) : 0)); },
    /** Con cada contexto gráfico se empieza de nuevo. `compartido`: lo que la órbita ya tiene cocido. `prisa`: alguien ya espera. */
    async abrir(gl, calidad, compartido = null, prisa = false) {
      const mio = ++turno; estado = ESTADO.COMPILANDO; colonia = null; compilado = visto = 0;
      try {
        const nueva = await abrirRender(gl, modelos, { calidad, compartido, despacio: !prisa, alCompilar: (k) => { if (mio === turno) compilado = k; } });
        if (mio === turno) { colonia = nueva; estado = ESTADO.COCIENDO; }
      } catch (error) { if (mio === turno) retirar(error); }
    },
    cerrar() { turno++; estado = ESTADO.CERRADA; colonia = null; },
    /** Un trozo de lo que falte. `prisa`: los que quepan en un rato. */
    preparar(prisa = false) {
      if (estado !== ESTADO.COCIENDO) return;
      try {
        const hasta = reloj() + CON_PRISA_MS;
        if (!prisa) colonia.prepararConCalma(); else while (!colonia.listo() && colonia.preparar() && reloj() < hasta);
        if (colonia.listo()) estado = ESTADO.LISTA;
      } catch (error) { retirar(error); }
    },
    /** Lo mismo que colonia.dibujar, con la calidad por su nombre. Devuelve si la ha dibujado. */
    dibujar(gl, { calidad, ...cuadro }) {
      if (estado !== ESTADO.LISTA) return false;
      try { colonia.dibujar({ ...cuadro, nivel: NIVEL_COLONIA[calidad] || NIVEL_COLONIA.baja }); return true; } catch (error) {
        if (gl.isContextLost()) return true; // lo resuelve la recuperación del contexto
        for (const que of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(que);
        gl.depthRange(0, 1); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); retirar(error); return false;
      }
    },
    solEnVista: (camara) => colonia.solEnVista(camara),
    /** En órbita no hace falta su memoria grande. */
    soltar() { if (colonia?.medida().marco) colonia.soltar(); },
    medida: () => colonia?.medida() || null,
  };
}
