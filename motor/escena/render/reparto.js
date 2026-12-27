// EV10.2 y EV10.3 · De lo que hay en la colonia y en el combate a copias de modelos: dónde va cada una, con qué pose, color,
// detalle y averías. Sin WebGL.
import { colocar, giroDe, porGiro, posar } from './glb.js';
import { MODELO, nivelDe } from './modelos.js';
import { colorPersona, CONTACTO_S } from './piezas.js';
import { averiasDe, ROTA } from '../averias.js';
import { naveEn } from '../embarque.js';
import { PRESTADAS } from '../prestadas.js';
import { pintar } from './espacio/salida.js';
import { aspectoDePersona } from './suelo/persona.js';
import { vestirNave } from './vestir-nave.js';

export const SITIO = Object.freeze({ nave: Object.freeze([0, 0, 10]), puerto: Object.freeze([-7.4, 0, 2.4]) });
const ACTIVIDAD = Object.freeze({ TRABAJAR: 'Trabajar', COMER: 'Comer', DESCANSAR: 'Descansar', SOCIALIZAR: 'Charlar' });
const POSADA = 99;               // el final de la animación de aterrizar
const ALTURA_BAJADA = 3.2, PATA = 0.8; // desde dónde baja la nave; alto del enganche del tren
const MIRADA = Object.freeze({ cerca: 4.2, tope: 1.05, vel: 6 }), SALUDO = Object.freeze({ desde: 0.15, hasta: 2.2, vel: 7 }), CAMBIO_S = 0.45;
const EJE_X = [1, 0, 0], EJE_Y = [0, 1, 0], EJE_Z = [0, 0, 1];
const propio = (m) => [...m.color, m.emite];
const acercar = (a, b, vel, dt) => a + (b - a) * (1 - Math.exp(-vel * dt));
const vuelta = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Pose de la nave a los `t` segundos de bajar (null: ya posada). El casco baja lo que se encoge el tren: las patas no se hunden. */
export function poseNave(nave, t, viste = null) {
  const cuando = t === null ? POSADA : t, capas = [{ anim: 'Aterrizar', t: cuando, bucle: false }], [x, , z] = SITIO.nave;
  const k = Math.min(1, cuando / CONTACTO_S), vuela = ALTURA_BAJADA * (1 - k) * (1 - k);
  const pata = posar(nave, capas, colocar(0, 0, 0)).en('tren_trasero'), larga = Math.hypot(pata[4], pata[5], pata[6]);
  return posar(nave, capas, colocar(x, k < 1 ? Math.max(vuela, PATA * (larga - 1)) : PATA * (larga - 1), z), viste);
}

/** La nave mientras Chispa embarca: sube la rampa, recoge el tren y se va por encima de la plaza. */
export function poseEmbarque(nave, s, viste = null) {
  const { t, alto, avance } = naveEn(s), capas = [{ anim: 'Aterrizar', t, bucle: false }], [x, , z] = SITIO.nave, pata = posar(nave, capas, colocar(0, 0, 0)).en('tren_trasero'), larga = Math.hypot(pata[4], pata[5], pata[6]);
  return posar(nave, capas, colocar(x, Math.max(alto, PATA * (larga - 1)), z - avance), viste);
}

/** Una nave de otro, posada en su cuna: no trae patas, así que baja, espera y despega entera. `vientre`: lo que mide de alto por debajo de su centro. */
export const EN_CUNA = Object.freeze({ escala: 2.05, apoyo: 0.80, vientre: Object.freeze({ MULA: 0.30, AGUJA: 0.20, BASTION: 0.31, TOPO: 0.34, ECO: 0.12 }) });
export function poseDeOtra(cual, bajando, embarca) {
  const [x, , z] = SITIO.nave, { escala, apoyo, vientre } = EN_CUNA; let alto = apoyo + vientre[cual] * escala, sale = 0;
  if (embarca !== null) { const n = naveEn(embarca); alto += n.alto; sale = n.avance; } else if (bajando !== null) { const k = Math.min(1, bajando / CONTACTO_S); alto += ALTURA_BAJADA * (1 - k) * (1 - k); }
  return colocar(x, alto, z - sale, 0, escala);
}

/** Recuerda entre cuadros el detalle de cada cosa y los movimientos a medias de cada persona. */
export function crearReparto() {
  const detalle = new Map(), vidas = new Map(); let antes = null;
  const nivel = (id, nombre, ojo, x, z, alcance) => { const n = nivelDe(nombre, Math.hypot(ojo[0] - x, ojo[1] - 1, ojo[2] - z), detalle.get(id) ?? null, alcance); detalle.set(id, n); return n; };

  function posePersona(modelo, p, i, chispa, t, dt, quieto) {
    const anim = ACTIVIDAD[p.actividad] || 'Quieto', reloj = quieto ? 0 : t + i * 1.7;
    let v = vidas.get(p.id);
    if (!v) vidas.set(p.id, v = { anim, vieja: anim, cambio: 1, gira: 0, alza: 0, saluda: 0 });
    if (v.anim !== anim) { v.vieja = v.anim; v.anim = anim; v.cambio = 0; }
    v.cambio = Math.min(1, v.cambio + dt / CAMBIO_S);
    // Mira a Chispa si está cerca y no le queda a la espalda; el cuello no gira más de lo que gira un cuello.
    const dx = (chispa?.x ?? 1e3) - p.x, dz = (chispa?.z ?? 1e3) - p.z, d = Math.hypot(dx, dz), lado = vuelta(Math.atan2(dx, dz) - p.rumbo);
    const mira = d < MIRADA.cerca && Math.abs(lado) < 2.2, sentada = anim === 'Descansar';
    v.gira = acercar(v.gira, mira ? Math.max(-MIRADA.tope, Math.min(MIRADA.tope, lado)) : 0, MIRADA.vel, dt);
    v.alza = acercar(v.alza, mira ? Math.max(-0.35, Math.min(0.45, (sentada ? -0.15 : 0.35) / Math.max(0.8, d))) : 0, MIRADA.vel, dt);
    v.saluda = acercar(v.saluda, p.saludo > SALUDO.desde && p.saludo < SALUDO.hasta && !sentada ? 1 : 0, SALUDO.vel, dt);
    const capas = [{ anim: v.vieja, t: reloj }, { anim, t: reloj, peso: v.cambio }, { anim: 'Andar', t: p.paso / (Math.PI * 2), peso: p.anda }, { anim: 'Saludar', t: reloj, peso: v.saluda * (1 - p.anda) }];
    return posar(modelo, capas, colocar(p.x, p.y || 0, p.z, p.rumbo, p.talla || 1), (nombre, l) => { if (nombre === 'cabeza' && (Math.abs(v.gira) > 0.01 || Math.abs(v.alza) > 0.01)) l.r = porGiro(porGiro(giroDe(EJE_Y, v.gira), giroDe(EJE_X, v.alza)), l.r); });
  }

  return {
    /** `dame(nombre)`: el modelo, si ya se puede dibujar. Lo que falte no sale en la lista. `desdePisar`: segundos desde que se bajó. `embarca`: segundos desde que se empezó a subir a la nave. `nave`: { pintura, dano, piezas, clase, plano }, los de la partida. */
    copias({ dame, ojo, alcance, aspecto, personas, chispa = null, t, quieto, desdePisar = null, embarca = null, nave: suya = null }) {
      const dt = antes === null ? 1 : Math.min(0.1, Math.max(0, t - antes)); antes = t;
      const lista = [], nave = dame(MODELO.NAVE), puerto = dame(MODELO.PUERTO), gente = dame(MODELO.HABITANTE);
      const otra = PRESTADAS[suya?.plano] || null, cuna = otra && dame(MODELO.CUNA_TIERRA), suplente = otra && dame(otra.modelo);
      if (suplente) { // la que se ha elegido en el muelle; mientras llega su modelo se ve la propia
        const bajando = quieto || desdePisar === null || desdePisar > 6 ? null : desdePisar, fuerza = bajando !== null && bajando < CONTACTO_S ? 1.8 : embarca !== null ? 1 + naveEn(embarca).motor * 1.4 : 1, dano = suya.dano || 0, [x, , z] = SITIO.nave;
        lista.push({ id: 'nave', modelo: suplente, nivel: nivel('nave', otra.modelo, ojo, x, z, alcance), color: (m) => [...m.color, m.emite * fuerza], ...(dano > 0.05 ? { roto: () => Math.min(0.42, dano * 0.5) } : {}), ...posar(suplente, [], poseDeOtra(suya.plano, bajando, embarca)) });
        if (cuna) lista.push({ id: 'cuna', modelo: cuna, nivel: nivel('cuna', MODELO.CUNA_TIERRA, ojo, x, z, alcance), color: propio, ...posar(cuna, [], colocar(x, 0, z)) });
      } else if (nave) {
        const bajando = quieto || desdePisar === null || desdePisar > 6 ? null : desdePisar, fuerza = bajando !== null && bajando < CONTACTO_S ? 1.8 : embarca !== null ? 1 + naveEn(embarca).motor * 1.4 : 1, tinta = pintar(suya?.pintura, 1), dano = suya?.dano || 0, viste = vestirNave(suya?.piezas, suya?.clase);
        lista.push({ id: 'nave', modelo: nave, nivel: nivel('nave', MODELO.NAVE, ojo, SITIO.nave[0], SITIO.nave[2], alcance), color: (m) => { const c = tinta ? tinta(m) : [...m.color, m.emite]; if (m.nombre === 'turquesa') c[3] *= fuerza; return c; }, ...(dano > 0.05 ? { roto: () => Math.min(0.42, dano * 0.5) } : {}), ...(embarca !== null ? poseEmbarque(nave, embarca, viste) : poseNave(nave, bajando, viste)) });
      }
      if (puerto) lista.push({ id: 'puerto', modelo: puerto, nivel: nivel('puerto', MODELO.PUERTO, ojo, SITIO.puerto[0], SITIO.puerto[2], alcance), color: propio, roto: () => (aspecto.danada ? 0.45 : 0), ...posar(puerto, [], colocar(...SITIO.puerto)) });
      if (gente) personas.forEach((p, i) => lista.push({ id: p.id, persona: p, i, ...aspectoDePersona(p), modelo: gente, nivel: nivel(p.id, MODELO.HABITANTE, ojo, p.x, p.z, alcance), color: (m) => [...(colorPersona(p, i, m.nombre) || m.color), m.emite], ...posePersona(gente, p, i, chispa, t, dt, quieto) }));
      return lista;
    },
    olvidar() { detalle.clear(); vidas.clear(); antes = null; },
  };
}

// ------------------------------------------------------------------ combate en órbita (EV10.3)
const TROPA_ESCALA = 0.31, ESCOLTA_ESCALA = 0.98;
const CAIDA = Object.freeze({ ala_i: [EJE_Z, 0.55], ala_d: [EJE_Z, -0.55], canon: [EJE_X, 0.5], motor: [EJE_X, -0.22] });
// La forma de cada rol: el enjambre es menudo y sin cañón; el flanco, ancho de alas; la artillería, casi todo cañón.
const FORMA = Object.freeze({ Enjambre: { canon: [0.001, 0.001, 0.001], ala_i: [0.75, 1, 0.9], ala_d: [0.75, 1, 0.9] }, Flanco: { canon: [0.6, 0.6, 0.6], ala_i: [1.15, 1.2, 1.1], ala_d: [1.15, 1.2, 1.1] }, 'Artillería': { canon: [1.9, 1.9, 1.35], ala_i: [0.7, 1, 0.8], ala_d: [0.7, 1, 0.8] } });

const normal = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Matriz de algo que va hacia `rumbo`, inclinado `alabeo`. */
export function mirando(pos, rumbo, escala, alabeo) {
  const f = normal(rumbo), s0 = normal(cruz(Math.abs(f[1]) > 0.97 ? [0, 0, 1] : [0, 1, 0], f)), u0 = cruz(f, s0), c = Math.cos(alabeo), s = Math.sin(alabeo);
  const x = s0.map((v, i) => v * c + u0[i] * s), y = u0.map((v, i) => v * c - s0[i] * s);
  return new Float32Array([...x.map((v) => v * escala), 0, ...y.map((v) => v * escala), 0, ...f.map((v) => v * escala), 0, ...pos, 1]);
}

/** La escuadra del combate como copias de modelos. Recuerda hacia dónde iba cada una para girar sin saltos. */
export function crearEscuadra() {
  const vidas = new Map(); let antes = null;
  return {
    /** `combate`: { enemigos, aliados }. Cada copia lleva su `distancia` a la cámara. */
    copias({ dame, ojo, alcance, combate, t, quieto }) {
      const dt = antes === null ? 0 : Math.min(0.1, Math.max(0, t - antes)); antes = t;
      const lista = [], vivos = combate.enemigos.filter((e) => e.visible && !e.modelo); // los que traen modelo propio son intrusos: los pone vivos.js
      for (const o of [...vivos, ...(combate.aliados || []).filter((a) => a.visible)]) {
        const hostil = o.clase === 'hostil', nombre = hostil ? MODELO.ESCOLTA : MODELO.TROPA, modelo = dame(nombre);
        if (!modelo) continue;
        const pos = Array.from(o.pos);
        let v = vidas.get(o.id);
        if (!v) vidas.set(o.id, v = { pos, rumbo: hostil ? Array.from(o.rumbo) : [0, 0, -1], alabeo: 0, nivel: null });
        const anda = pos.map((x, i) => x - v.pos[i]), rapidez = dt ? Math.hypot(...anda) / dt : 0; v.pos = pos;
        let meta = hostil ? Array.from(o.rumbo) : null;
        if (!meta) { // la tropa mira a la escolta más cercana y, si no hay, adonde va
          const cerca = vivos.reduce((m, e) => { const d = Math.hypot(...pos.map((x, i) => e.pos[i] - x)); return d < m.d ? { d, e } : m; }, { d: 5, e: null }).e;
          meta = cerca ? pos.map((x, i) => cerca.pos[i] - x) : rapidez > 0.15 ? anda : v.rumbo;
        }
        const k = 1 - Math.exp(-6 * dt), nuevo = normal(meta);
        v.rumbo = normal(v.rumbo.map((x, i) => x + (nuevo[i] - x) * k + 1e-5));
        const lado = normal(cruz([0, 1, 0], v.rumbo)), desliza = dt ? anda.reduce((s, x, i) => s + x * lado[i], 0) / dt : 0;
        v.alabeo = acercar(v.alabeo, Math.max(-0.6, Math.min(0.6, -desliza * 0.4)), 4, dt);
        const averias = averiasDe(o), forma = hostil ? FORMA[o.rol] || {} : {}, distancia = Math.hypot(...pos.map((x, i) => ojo[i] - x));
        const sacude = o.fase === 'Armadura rota' && !quieto ? Math.sin(t * 41) * 0.16 : 0;
        v.nivel = nivelDe(nombre, distancia, v.nivel, alcance);
        const escala = hostil ? o.radio * ESCOLTA_ESCALA : TROPA_ESCALA, carga = hostil ? o.carga || 0 : 0;
        lista.push({
          id: o.id, modelo, pos, nivel: v.nivel, distancia, roto: (h) => averias[h.replace(/_L\d$/, '')] || 0,
          color: (m) => [...m.color, m.emite * (m.nombre === 'energia_e' ? 0.8 + 1.6 * carga : 1)],
          ...posar(modelo, [], mirando(pos, v.rumbo, escala, v.alabeo + sacude), (n, l) => {
            if (forma[n]) l.s = forma[n];
            if (averias[n] >= ROTA) { const [eje, a] = CAIDA[n] || [EJE_X, 0]; l.r = porGiro(giroDe(eje, a), l.r); }
          }),
        });
      }
      return lista;
    },
    olvidar() { vidas.clear(); antes = null; },
  };
}
