// Chispa sigue el plano con las órdenes de movimiento habituales. La simulación cobra cada obra.
import { EDIFICIOS } from './niveles.js';
import { PASOS_S } from './ordenes.js';
const CERCA = 0.62, RETIRADA = 1.5, TOPE = 9 * PASOS_S, GIRO = PASOS_S / 2;
// Si la recta cruza el refugio, sigue la tangente del lado más corto.
const RADIO = EDIFICIOS.CASTILLO.radio + 0.55;
function desviar(j, centro, dx, dz, d) {
  const x = centro.x-j.x, z = centro.z-j.z, distancia = Math.hypot(x,z);
  const proyeccion = (x*dx+z*dz)/d, lateral = (x*dz-z*dx)/d;
  if (proyeccion<=0 || proyeccion>=d || Math.abs(lateral)>=RADIO) return null;
  const tangente = Math.asin(Math.min(1,RADIO/distancia));
  const angulo = Math.atan2(z,x) + (lateral<0 ? -tangente : tangente);
  return {x:Math.cos(angulo),z:Math.sin(angulo)};
}
export function seguirPlano(p, ruta, aviso) {
  let paso = 0, destino, tiempo = 0, ultima, anterior, rodeo = 0, salida = 0, activo = true;
  const j = p.jugador;
  function terminar(mensaje, mando) {
    activo=false;
    aviso(mensaje);
    return mando;
  }
  return mando => {
    if (!activo) return mando;
    if (mando.x || mando.z || j.caido || p.est.oleada > 1) return terminar('Control manual',mando);
    while (paso < ruta.length) {
      const orden = ruta[paso];
      destino = p.pads.filter(q=>q.tipo===orden.tipo && !q.prestada && !q.veta)[orden.lugar];
      const nivel = orden.tipo==='CHOZA' ? p.trabajadores.length : destino?.nivel;
      if (!destino || nivel >= orden.nivel || !p.pide(destino)) {
        if (destino && tiempo) ultima=destino;
        paso++; tiempo=rodeo=0; anterior=null;
        continue;
      }
      if (p.faltaRama(destino) || ++tiempo>TOPE) return terminar('Continúa la obra a mano',mando);
      const compra = p.pide(destino);
      if (p.saldo(j,compra.moneda)+destino.pagado < compra.costo-1e-6) return terminar('Faltan recursos para el plano',mando);
      const dx=destino.x-j.x, dz=destino.z-j.z, d=Math.hypot(dx,dz);
      if (d<CERCA) return mando;
      const giro = desviar(j,p.castillo,dx,dz,d);
      if (giro) { anterior=null; return giro; }
      if (tiempo%GIRO===0) {
        if (anterior!==null && anterior-d<0.15) rodeo=GIRO/2;
        anterior=d;
      }
      if (rodeo>0) { rodeo--; return {x:-dz/d,z:dx/d}; }
      return {x:dx/d,z:dz/d};
    }
    if (ultima && salida++ < PASOS_S && Math.hypot(ultima.x-j.x,ultima.z-j.z)<RETIRADA) {
      const dx=p.castillo.x-j.x,dz=p.castillo.z-j.z,d=Math.hypot(dx,dz)||1;
      return {x:dx/d,z:dz/d};
    }
    return terminar('Plano terminado',mando);
  };
}