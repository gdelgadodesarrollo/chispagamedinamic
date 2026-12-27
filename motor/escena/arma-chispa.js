// El arma que Chispa lleva en la mano: la desenfunda al disparar o al haber batalla, apunta con ella, retrocede con cada disparo y la
// vuelve a colgar de la mochila. Puro: dice dónde van las manos, el arma y la boca, en unidades del cuerpo de Chispa; la dibuja chispa-luz.js.
import { m3 } from '../mascota/rig.js';
import { clamp, suave } from '../comun/mat.js';

export const TAMANO_ARMA = 1.45;
export const CUERPO = 0.49; // cuánto mide en la escena una unidad del cuerpo de Chispa, en el juego
const PORTE = Object.freeze({ saca: 7.5, prisa: 12, guarda: 2.8, giro: 0.46, cerca: 1.4 }); // `giro`: el hombro del arma se echa atrás, como al apuntar de verdad
const SITIO = Object.freeze({ colgada: [0.375, 0.04, -0.40], alzada: [0.505, -0.085, 0.10], cae: [0.10, -1, -0.10], arriba: [0, 0.12, -1], arco: 0.20 });
const APOYO = Object.freeze([0, -0.07, 0.27]); // la mano que sujeta el cañón por debajo
export const BOCA = Object.freeze([0, 0.05, 0.72]), PLEGADA = 0.6; // colgada, el cañón va recogido; al sacarla se estira
const estirada = (k) => PLEGADA + (1 - PLEGADA) * k;
// Un muelle amortiguado: cada disparo lo empuja y él vuelve. Leve: se nota en la mano y en el hombro, no en la puntería.
const CULATA = Object.freeze({ empuje: 15, muelle: 420, frena: 27, tope: 1.25, atras: 0.095, sube: 0.13, cuerpo: 0.055, gira: 0.07 });
const CALOR = Object.freeze({ sube: 0.17, baja: 0.55 });

const unidad = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mezcla = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const curva = (k) => { const x = clamp(k, 0, 1); return x * x * (3 - 2 * x); };
/** Del cuerpo de Chispa a la escena, con la misma cuenta que la dibuja. */
export const girarCuerpo = ({ yaw, pitch, roll }) => m3.mul(m3.y(yaw), m3.mul(m3.x(pitch), m3.z(roll)));

/** Dónde queda un punto del arma, dados su sitio y sus ejes. */
const enArma = ({ sitio, lado, alto, frente }, [x, y, z]) => [0, 1, 2].map((i) => sitio[i] + (lado[i] * x + alto[i] * y + frente[i] * z) * TAMANO_ARMA);
function colocar(k, hacia, golpe) {
  const frente0 = unidad(mezcla(SITIO.cae, hacia, k)), techo = mezcla(SITIO.arriba, [0, 1, 0], k), lado = unidad(cruz(techo, frente0)), alto0 = cruz(frente0, lado);
  const s = Math.sin(golpe * CULATA.sube), c = Math.cos(golpe * CULATA.sube), frente = frente0.map((v, i) => v * c + alto0[i] * s), alto = alto0.map((v, i) => v * c - frente0[i] * s);
  const sitio = mezcla(SITIO.colgada, SITIO.alzada, k); sitio[0] += Math.sin(Math.PI * k) * SITIO.arco;
  return { sitio: sitio.map((v, i) => v - frente[i] * golpe * CULATA.atras), lado, alto, frente };
}

const CRECE = 0.05; // cuánto se alarga el cañón con cada nivel del arma: se ve que es mejor
export function crearArmaChispa() {
  let talla = 1;
  let saca = 0, golpe = 0, vel = 0, antes = 0, calor = 0, giro = 0, disparos = 0;
  /**
   * Un paso. `activa`: hay a qué apuntar. `fuego`: se está disparando. `retroceso`: el del tiro, que se pone a 1 en cada disparo. `direccion`: hacia dónde
   * se apunta, en la escena. `actitud`: cómo está el cuerpo. -> cómo se dibuja, y `actitud` con la postura de tiro ya puesta.
   */
  function avanzar(dt, { activa = false, fuego = false, retroceso = 0, direccion, actitud, quieta = false }) {
    if (retroceso > 0.55 && retroceso > antes + 0.2) { vel += CULATA.empuje; calor = Math.min(1, calor + CALOR.sube); disparos++; saca = Math.max(saca, 0.55); }
    antes = retroceso;
    const pasos = Math.max(1, Math.ceil(dt / 0.008)), h = dt / pasos;
    for (let i = 0; i < pasos; i++) { vel += (-CULATA.muelle * golpe - CULATA.frena * vel) * h; golpe = clamp(golpe + vel * h, -0.3, CULATA.tope); }
    calor *= Math.exp(-CALOR.baja * dt);
    saca = clamp(saca + (activa || fuego ? (fuego ? PORTE.prisa : PORTE.saca) : -PORTE.guarda) * dt, 0, 1);
    const k = curva((saca - 0.3) / 0.7), mano = curva(saca / 0.35), g = quieta ? golpe * 0.4 : golpe;
    giro = suave(giro, k, 14, dt);
    const postura = { yaw: actitud.yaw + giro * PORTE.giro + g * CULATA.gira, pitch: actitud.pitch - g * CULATA.cuerpo, roll: actitud.roll, cabeza: { ...actitud.cabeza, yaw: clamp(actitud.cabeza.yaw * (1 - giro) - giro * PORTE.giro, -0.72, 0.72) } };
    const cuerpo = girarCuerpo(postura), alReves = m3.t(cuerpo), hacia = direccion ? unidad(m3.ap(alReves, direccion)) : [0, 0, 1];
    const p = colocar(k, hacia, g), llena = colocar(1, hacia, 0);
    return {
      actitud: postura, saca, mano, golpe: g, calor, disparos, brillo: retroceso, // brillo: el fogonazo que ilumina el arma
      sitio: p.sitio, ejes: [p.lado, p.alto, p.frente], hacia: m3.ap(cuerpo, p.frente), largo: estirada(k) * talla, manoD: p.sitio, manoI: enArma(p, APOYO), apoya: k,
      boca: m3.ap(cuerpo, enArma(p, [BOCA[0], BOCA[1], BOCA[2] * estirada(k) * talla])).map((v) => v * CUERPO),       // respecto a Chispa, en la escena: donde está ahora mismo
      salida: m3.ap(cuerpo, enArma(llena, [BOCA[0], BOCA[1], BOCA[2] * talla])).map((v) => v * CUERPO), // y donde estará ya apuntando: de ahí sale el disparo
    };
  }
  return { avanzar, equipar(nivel) { talla = 1 + CRECE * (nivel - 1); }, guardar() { saca = golpe = vel = antes = calor = giro = 0; } };
}
/** Lo que necesita el sombreador. Sin arma en la mano ni a la espalda, `uArmaP.w` es 0 y no se mide. */
export function uniformesArma(a) {
  if (!a) return { uArmaP: [0, 0, 0, 0], uArmaT: [1, 0, 0, 0, 1, 0, 0, 0, 1], uArmaC: [0, 0, 1] };
  const [l, u, f] = a.ejes;
  return { uArmaP: [...a.sitio, 1], uArmaT: [l[0], u[0], f[0], l[1], u[1], f[1], l[2], u[2], f[2]], uArmaC: [a.brillo, a.calor, a.largo] };
}
/** Desde dónde y hacia dónde sale el disparo: de la boca al punto que hay bajo la mira. Muy de cerca, de donde estaba, para no pasarse el blanco. */
export function desdeLaBoca(pos, mira, salida) {
  if (!salida || !mira?.punto) return null;
  const boca = pos.map((v, i) => v + salida[i]), d = mira.punto.map((v, i) => v - boca[i]);
  return Math.hypot(...d) < PORTE.cerca ? null : { boca, direccion: unidad(d) };
}
