// EV09.1 · Andar por la colonia. Recibe lo que se pulsa (pilotaje.leerEntrada) y devuelve lo mismo que un paso de vuelo:
// cámara, Chispa y rapidez. Módulo puro: no lee el teclado ni dibuja.
import { clamp, suave } from '../comun/mat.js';
import { chocar, crearMapa, despejarCamara, ruta, SUELO } from './superficie.js';

const ANDAR = Object.freeze({ paso: 2.7, carrera: 4.6, respuesta: 11, llega: 0.14, atasco: 1.1, avanceMinimo: 0.25, rodeaCada: 0.6, junto: 1.1, giro: 10, zancada: 5.2 });
const CAMARA = Object.freeze({ distancia: 4.6, cerca: 3, lejos: 7.5, inclinacion: 0.3, bajo: 0.04, alto: 1.05, mira: 0.5, minima: 0.32, fov: 1.04, acercar: 14, alejar: 3 });
export const ALTURA = 0.4; // del centro de Chispa con los pies en el suelo
export const VISTA_SUELO = Object.freeze({ inclinacion: CAMARA.inclinacion, zoom: CAMARA.distancia });
const PI2 = Math.PI * 2;
const girar = (antes, meta, vel, dt) => antes + Math.atan2(Math.sin(meta - antes), Math.cos(meta - antes)) * (1 - Math.exp(-vel * dt));

/** Chispa andando, para dibujarla: dónde pisa, hacia dónde va, por qué paso y con cuánta fuerza. */
export function figura(chispa, { x, y = 0, z, rumbo, paso, fuerza }) {
  const anda = fuerza > 0.12;
  return {
    ...chispa, pos: [x, ALTURA + y + Math.abs(Math.sin(paso)) * 0.035 * fuerza, z], expresion: 'feliz', manos: 'flotar', pies: 'flotar', aTamano: true,
    gestos: { vx: 0, actitud: { yaw: rumbo, pitch: clamp(fuerza * 0.09, 0, 0.13), roll: 0, cabeza: { yaw: 0, pitch: 0, roll: 0 } }, mirada: [0, 0], potencia: 0, paso, fuerza: anda ? fuerza : 0 },
  };
}

export function crearPaseo() {
  const p = { x: 0, z: 0 }, v = { x: 0, z: 0 };
  let rumbo = Math.PI, paso = 0, camino = [], atascado = 0, rodeo = 0, acercada = 1, alcance = CAMARA.distancia, elevacion = CAMARA.inclinacion;
  function empezar({ x, z, rumbo: camara }) {
    p.x = x; p.z = z; v.x = v.z = 0;
    rumbo = camara + Math.PI; paso = 0; camino = []; atascado = 0; rodeo = 0; acercada = 1;
    alcance = CAMARA.distancia; elevacion = CAMARA.inclinacion;
  }
  /** Va andando hasta un punto, rodeando lo que haya. Devuelve false si no hay paso. */
  function irA(mapa, destino) {
    const r = ruta(mapa, p, destino);
    camino = r || [];
    atascado = 0;
    return !!r;
  }
  const parar = () => { camino = []; };
  /** Hay alguien en medio: se busca otro camino contándolo como un estorbo más. Si está justo en el sitio, basta con llegar a su lado. */
  function rodear(solidos, gente) {
    const destino = camino.at(-1), otro = ruta(crearMapa([...solidos, ...gente.filter((g) => Math.hypot(g.x - p.x, g.z - p.z) < 3)]), p, destino); rodeo = ANDAR.rodeaCada;
    if (otro) camino = otro; else if (Math.hypot(destino.x - p.x, destino.z - p.z) < ANDAR.junto) parar();
  }

  /** `entrada`: leerEntrada(). `solidos`: edificios. `gente`: habitantes, que también ocupan sitio. */
  function avanzar(dt, entrada, chispa, solidos, gente = []) {
    const { giro } = entrada, seno = Math.sin(giro), coseno = Math.cos(giro);
    let mx = entrada.lateral * coseno - entrada.avance * seno, mz = -entrada.avance * coseno - entrada.lateral * seno;
    const pide = Math.hypot(mx, mz);
    if (pide > 0.01 || entrada.freno) parar();
    if (pide > 1) { mx /= pide; mz /= pide; }
    const guiado = camino.length > 0;
    let rapidez = entrada.impulso ? ANDAR.carrera : ANDAR.paso;
    if (guiado) {
      while (camino.length && Math.hypot(camino[0].x - p.x, camino[0].z - p.z) < ANDAR.llega) camino.shift();
      const meta = camino[0];
      if (meta) {
        const dx = meta.x - p.x, dz = meta.z - p.z, d = Math.hypot(dx, dz);
        mx = dx / d; mz = dz / d;
        if (camino.length === 1) rapidez = Math.min(rapidez, Math.max(0.6, d * 5)); // llega sin pasarse
      } else mx = mz = 0;
    }
    if (entrada.freno) mx = mz = 0;
    const k = 1 - Math.exp(-ANDAR.respuesta * dt), antesX = p.x, antesZ = p.z;
    v.x += (mx * rapidez - v.x) * k; v.z += (mz * rapidez - v.z) * k;
    p.x += v.x * dt; p.z += v.z * dt;
    const toca = chocar(solidos, p, v);
    rodeo = Math.max(0, rodeo - dt); if (chocar(gente, p, v) && camino.length && !rodeo) rodear(solidos, gente);
    const hecho = Math.hypot(p.x - antesX, p.z - antesZ) / Math.max(dt, 1e-6);
    // Alguien se ha puesto en medio y no se avanza: se deja la guía en vez de empujar para siempre.
    atascado = guiado && hecho < ANDAR.avanceMinimo ? atascado + dt : 0;
    const bloqueado = atascado > ANDAR.atasco;
    if (bloqueado) parar();
    if (hecho > 0.15) rumbo = girar(rumbo, Math.atan2(p.x - antesX, p.z - antesZ), ANDAR.giro, dt);
    const fuerza = clamp(hecho / ANDAR.paso, 0, 1.4);
    paso = (paso + hecho * ANDAR.zancada * dt) % PI2;

    elevacion = suave(elevacion, clamp(entrada.inclinacion, CAMARA.bajo, CAMARA.alto), 9, dt);
    alcance = suave(alcance, clamp(entrada.zoom, CAMARA.cerca, CAMARA.lejos), 8, dt);
    const foco = [p.x, ALTURA + CAMARA.mira, p.z], llano = Math.cos(elevacion) * alcance;
    const ojo = [p.x + seno * llano, foco[1] + Math.sin(elevacion) * alcance, p.z + coseno * llano];
    const cabe = despejarCamara(solidos, foco, ojo);
    acercada = suave(acercada, cabe, cabe < acercada ? CAMARA.acercar : CAMARA.alejar, dt);
    const c = Math.min(acercada, cabe + 0.04);
    for (let i = 0; i < 3; i++) ojo[i] = foco[i] + (ojo[i] - foco[i]) * c;
    ojo[1] = Math.max(CAMARA.minima, ojo[1]);

    return {
      camara: { ojo, objetivo: foco, fov: CAMARA.fov },
      chispa: figura(chispa, { x: p.x, z: p.z, rumbo, paso, fuerza }),
      rapidez: hecho, giro, guiado: camino.length > 0, bloqueado, toca, freno: entrada.freno, girado: entrada.girado, mando: entrada.mando,
      escudo: false, fuego: false, fase: 'suelo', tactica: false, invulnerable: false,
    };
  }
  return { empezar, irA, parar, avanzar, sitio: () => ({ x: p.x, z: p.z }), destino: () => camino.at(-1) || null };
}

const PIE = Object.freeze({ x: 0.15, y: -0.67, z: 0.06 }), MANO = Object.freeze({ x: 0.35, y: -0.36, z: 0.08 });
/** Pies y manos al andar, sobre el esqueleto de Chispa. Los pies se alternan y el apoyado no se levanta del suelo. */
export function posarPaso(rig, { paso, fuerza }) {
  const k = clamp(fuerza, 0, 1.3), s = Math.sin(paso), c = Math.cos(paso);
  const pie = (m, lado, sube, avanza) => { m[0] = lado * PIE.x; m[1] = PIE.y + Math.max(0, sube) * 0.15 * k; m[2] = PIE.z + avanza * 0.2 * k; };
  pie(rig.pieI, -1, s, -c); pie(rig.pieD, 1, -s, c);
  const mano = (m, lado, avanza) => { m[0] = lado * MANO.x; m[1] = MANO.y + Math.abs(avanza) * 0.03 * k; m[2] = MANO.z + avanza * 0.16 * k; };
  if (k > 0) { mano(rig.manoI, -1, c); mano(rig.manoD, 1, -c); }
}
