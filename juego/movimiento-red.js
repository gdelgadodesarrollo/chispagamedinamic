import { FINURA, PASO } from './ordenes.js';

// El servidor ejecuta 40 pasos por segundo de juego a velocidad ×1,2.
export const RITMO_RED = 1.2;
const MAX_ADELANTO = 0.25, CORRECCION = 14, ENVIO_MS = 32;
const control = ([x, z]) => ({ x: x / FINURA, z: z / FINURA });

export function movimientoRed(p, soy) {
  let enviada = '', envio = -Infinity, pos = p.registro.length, visual = null;
  let demora = 0, ultimoPaso = p.est.paso, ultimoCambio = performance.now();
  const pendientes = [];
  return {
    enviar(q, pedir, ahora) {
      const clave = q.join();
      if (clave === enviada || ((q[0] || q[1]) && ahora - envio < ENVIO_MS)) return;
      if (!pedir('MUEVE', q)) return;
      enviada = clave;
      envio = ahora;
      pendientes.push({ clave, hora: ahora, mando: control(q) });
    },
    // Reconstruye solo el desplazamiento desde el último paso confirmado.
    dibujar(dt, ahora) {
      const j = p.jugadores[soy];
      if (ultimoPaso !== p.est.paso) { ultimoPaso = p.est.paso; ultimoCambio = ahora; }
      while (pos < p.registro.length) {
        const [paso, , n, tipo, x, z] = p.registro[pos++];
        if (n !== soy || tipo !== 'MUEVE') continue;
        const i = pendientes.findIndex(o => o.clave === x + ',' + z);
        if (i < 0) continue;
        const orden = pendientes.splice(0, i + 1)[i];
        demora = Math.min(MAX_ADELANTO, Math.max(0, (ahora - orden.hora) / 1000 - (p.est.paso - paso) * PASO / RITMO_RED));
      }
      while (pendientes.length && ahora - pendientes[0].hora > 1000) pendientes.shift();
      if (j.caido || j.ausente || j.aturdido > 0 || ahora - ultimoCambio > MAX_ADELANTO * 1000) return visual = null;
      const meta = { ...j };
      let mando = p.mandos[soy];
      let tiempo = Math.min(MAX_ADELANTO, Math.max(demora, pendientes.length ? (ahora - pendientes[0].hora) / 1000 : 0));
      function hasta(segundos) {
        let falta = (tiempo - segundos) * RITMO_RED;
        while (falta > 0) { p.desplazar(meta, Math.min(falta, PASO), mando); falta -= PASO; }
        tiempo = segundos;
      }
      for (const o of pendientes) {
        hasta(Math.min(tiempo, (ahora - o.hora) / 1000));
        mando = o.mando;
      }
      hasta(0);
      // Responder en este cuadro y absorber con suavidad diferencias de llegada.
      visual ??= { ...j };
      p.desplazar(visual, dt * RITMO_RED, mando);
      const k = 1 - Math.exp(-CORRECCION * dt);
      for (const eje of ['x', 'z', 'vx', 'vz']) visual[eje] += (meta[eje] - visual[eje]) * k;
      return visual;
    },
    parar() { visual = null; },
  };
}
