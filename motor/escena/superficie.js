// EV09.1 · Aurora Marina a pie: qué hay en el suelo, por dónde se pasa y dónde está cada persona.
// Módulo puro (sin ventana ni WebGL). El suelo es y = 0 y una unidad mide más o menos lo que Chispa.

import { plazaDe, solidosDePlaza, zonaEnPlaza } from './plaza-obras.js';
import { ZANCADA } from './render/glb.js';

export const SUELO = Object.freeze({
  orilla: 13.2,  // donde empieza el mar
  paseo: 12,     // hasta donde se puede andar
  cuerpo: 0.38,  // radio de Chispa al andar
  persona: 0.3,  // radio de un habitante
});
export const LUGAR = Object.freeze({ NAVE: 'nave', PUERTO: 'puerto', TALLER: 'taller', REFUGIO: 'refugio', VIVERO: 'vivero' });
// Zonas en las que «usar» hace algo. `entrada`: dónde ponerse; `rotulo`: dónde se escribe su nombre.
export const LUGARES = Object.freeze([
  { id: LUGAR.PUERTO, nombre: 'Puerto', hacia: 'al puerto', usar: 'Entrar en el puerto', x: -4.3, z: 2.4, r: 1.3, rotulo: [-6.4, 2.7, 2.4] },
  { id: LUGAR.TALLER, nombre: 'Taller', hacia: 'al taller', usar: 'Entrar en el taller', x: 4.3, z: 1.6, r: 1.3, rotulo: [6.4, 2.6, 1.6] },
  { id: LUGAR.REFUGIO, nombre: 'Refugio', hacia: 'al refugio', usar: 'Entrar en el refugio', x: 0, z: -4.7, r: 1.4, rotulo: [0, 2.9, -7.2] },
  { id: LUGAR.VIVERO, nombre: 'Vivero', hacia: 'al vivero', usar: 'Cuidar los cultivos', x: 5.4, z: -5.75, r: 1.5, rotulo: [6.6, 2.3, -7] },
  { id: LUGAR.NAVE, nombre: 'Tu nave', hacia: 'a la nave', usar: 'Despegar', x: 0, z: 7.7, r: 1.5, rotulo: [0, 2.7, 10] },
].map(Object.freeze));
// Lo que dejan las decisiones, con su nombre encima: que se sepa qué es y de dónde salió. De las torres de escudo, solo la que se ve al llegar.
export const ROTULO_OBRA = Object.freeze({
  ESCUDO: Object.freeze({ texto: 'Torres de escudo', pos: Object.freeze([9, 3.4, -9]) }), BARRIO: Object.freeze({ texto: 'Barrio nuevo', pos: Object.freeze([14.6, 2.6, -0.9]) }),
  COLONIA_LUNAR: Object.freeze({ texto: 'Enlace con la colonia lunar', pos: Object.freeze([-3.4, 2.9, -12.15]) }), MERCADO: Object.freeze({ texto: 'Mercado', pos: Object.freeze([-13.5, 2.8, 0.55]) }),
  FARO: Object.freeze({ texto: 'Faro de paz', pos: Object.freeze([7.2, 3.6, 13.6]) }), DESPENSA: Object.freeze({ texto: 'Despensa de emergencia', pos: Object.freeze([3.2, 2.4, -12.2]) }),
});
export const LLEGADA = Object.freeze({ x: -1.9, z: 6.4, rumbo: -0.29 }); // a un lado de la nave, mirando a la plaza: detrás de Chispa no queda nada que tape

const circulo = (id, x, z, r, alto, mas) => Object.freeze({ id, forma: 'circulo', x, z, r, alto, ...mas });
const caja = (id, x, z, mx, mz, alto, mas) => Object.freeze({ id, forma: 'caja', x, z, mx, mz, alto, ...mas });
const FINO = { fino: true }; // no tapa a Chispa aunque se cruce con la cámara
const FIJOS = Object.freeze([
  circulo('nave', 0, 10, 1.25, 2.3),
  caja('puerto', -7.4, 2.4, 2, 1.6, 2),
  caja('taller', 7.4, 1.6, 2, 1.8, 2),
  circulo('refugio', 0, -8, 2.4, 2.3),
  circulo('plaza', 0, 0, 0.75, 2, FINO),
  caja('bancal-1', -5.8, -4.2, 1.5, 0.42, 0.45),
  caja('bancal-2', -5.8, -5.7, 1.5, 0.42, 0.45),
  caja('cajas', -5, 5.9, 0.6, 0.5, 1),
  circulo('bidones', 8.2, 5.1, 0.6, 0.95),
  caja('muro', 3.7, -4.5, 1.6, 0.18, 0.75),
  ...[[-2.3, 4.6], [2.3, 4.6], [-2.5, -2.7], [2.5, -2.7]].map(([x, z], i) => circulo(`farola-${i + 1}`, x, z, 0.12, 2.3, FINO)),
]);
// Las cubas del vivero, en dos hileras con pasillo en medio. Se llenan por orden: tantas como parcelas tenga el mundo.
export const PARCELAS = Object.freeze([[4.4, -7.0], [5.6, -7.0], [6.8, -7.0], [8.0, -7.0], [4.4, -8.9], [5.6, -8.9], [6.8, -8.9], [7.7, -5.0], [8.9, -5.0], [9.2, -6.6]].map(([x, z]) => Object.freeze({ x, z })));
const CUBA = Object.freeze(PARCELAS.map((p, i) => caja(`parcela-${i + 1}`, p.x, p.z, 0.5, 0.4, 0.5)));
// Los escombros cortan el paso directo de la plaza al taller; se rodean por delante o por detrás.
const ESCOMBROS = Object.freeze([caja('escombros', 2.7, 1.4, 0.5, 1.4, 0.8)]);

// Donde duermen las criaturas que se han quedado a vivir: en arco, a un lado de la nave y mirando a la plaza.
export const REFUGIOS = Object.freeze(Object.fromEntries(['FARO', 'REMACHE', 'NIMBO', 'COMETA', 'TIZON', 'MIGA', 'VELO'].map((quien, i) => { const a = 0.33 + i * 0.128, x = Math.sin(a) * 11.5, z = Math.cos(a) * 11.5; return [quien, Object.freeze({ x, z, rumbo: a + Math.PI })]; })));
const SUYOS = Object.freeze(Object.fromEntries(Object.entries(REFUGIOS).map(([q, r]) => [q, circulo(`refugio-${q}`, r.x, r.z, 0.42, 0.8, FINO)])));

/** Lo que no se puede atravesar. `danada`: la ciudad tiene daños sin reparar. */
export function solidosDe({ danada = false, parcelas = [], compania = [], plaza = [] } = {}) { const casas = compania.filter((c) => c.casa).map((c) => SUYOS[c.quien]); return danada || parcelas.length || casas.length || plaza.length ? [...FIJOS, ...casas, ...solidosDePlaza(plaza), ...CUBA.slice(0, parcelas.length), ...(danada ? ESCOMBROS : [])] : FIJOS; }

export const zonaDe = (x, z, plaza = []) => LUGARES.find((l) => Math.hypot(x - l.x, z - l.z) <= l.r) || zonaEnPlaza(plaza, x, z);

// ------------------------------------------------------------------ colisiones
const ROCE = 0.02; // quien camina pegado a una pared sigue teniendo paso a lo largo de ella

// Por dónde y cuánto hay que salir de un sólido; null si no se toca.
function salida(s, x, z, r) {
  if (s.forma === 'circulo') {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz), falta = s.r + r - d;
    return falta <= 0 ? null : { nx: d ? dx / d : 0, nz: d ? dz / d : 1, falta };
  }
  const dx = x - s.x, dz = z - s.z;
  const cx = Math.max(-s.mx, Math.min(s.mx, dx)), cz = Math.max(-s.mz, Math.min(s.mz, dz));
  const fx = dx - cx, fz = dz - cz, d = Math.hypot(fx, fz);
  if (d >= r) return null;
  if (d > 0) return { nx: fx / d, nz: fz / d, falta: r - d };
  const porX = s.mx + r - Math.abs(dx), porZ = s.mz + r - Math.abs(dz);
  return porX < porZ ? { nx: Math.sign(dx) || 1, nz: 0, falta: porX } : { nx: 0, nz: Math.sign(dz) || 1, falta: porZ };
}

/** Saca a `p` de lo que pise y le quita a `v` la parte que empuja contra ello. Devuelve si tocó algo. */
export function chocar(solidos, p, v, r = SUELO.cuerpo) {
  let toco = false;
  const corregir = (nx, nz, falta) => {
    toco = true;
    p.x += nx * falta; p.z += nz * falta;
    const entra = Math.min(0, v.x * nx + v.z * nz);
    v.x -= entra * nx; v.z -= entra * nz;
  };
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    let quieto = true;
    for (const s of solidos) {
      const o = salida(s, p.x, p.z, r);
      if (o) { quieto = false; corregir(o.nx, o.nz, o.falta); }
    }
    if (quieto) break;
  }
  const lejos = Math.hypot(p.x, p.z);
  if (lejos > SUELO.paseo) corregir(-p.x / lejos, -p.z / lejos, lejos - SUELO.paseo);
  return toco;
}

// Tramo [t0, t1] del segmento que cae dentro del sólido engordado en `r`; null si no lo cruza.
function cruce(s, x, z, dx, dz, r) {
  if (s.forma === 'circulo') {
    const ox = x - s.x, oz = z - s.z, a = dx * dx + dz * dz, b = ox * dx + oz * dz, c = ox * ox + oz * oz - (s.r + r) ** 2;
    if (!a) return c < 0 ? [0, 1] : null;
    const h = b * b - a * c;
    if (h <= 0) return null;
    const raiz = Math.sqrt(h), t0 = (-b - raiz) / a, t1 = (-b + raiz) / a;
    return t1 <= 0 || t0 >= 1 ? null : [Math.max(0, t0), Math.min(1, t1)];
  }
  let t0 = 0, t1 = 1;
  for (const [o, d, m] of [[x - s.x, dx, s.mx + r], [z - s.z, dz, s.mz + r]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o) >= m) return null; continue; }
    const a = (-m - o) / d, b = (m - o) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
    if (t0 >= t1) return null;
  }
  return [t0, t1];
}
const despejado = (solidos, a, b, r) => !solidos.some((s) => cruce(s, a.x, a.z, b.x - a.x, b.z - a.z, r - ROCE));

// ------------------------------------------------------------------ rutas
const CELDA = 0.4, LADO = 2 * Math.ceil(SUELO.paseo / CELDA) + 1, ACERCAR_CELDAS = 5;
const DIAGONAL = Math.SQRT2;
const VECINOS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, DIAGONAL], [1, -1, DIAGONAL], [-1, 1, DIAGONAL], [-1, -1, DIAGONAL]];
const aCelda = (v) => Math.max(0, Math.min(LADO - 1, Math.round(v / CELDA) + (LADO - 1) / 2));
const deCelda = (i) => (i - (LADO - 1) / 2) * CELDA;

/** Cuadrícula de lo que se puede pisar. Se rehace solo cuando cambian los sólidos. */
export function crearMapa(solidos, r = SUELO.cuerpo) {
  const libre = new Uint8Array(LADO * LADO);
  for (let j = 0; j < LADO; j++) for (let i = 0; i < LADO; i++) {
    const x = deCelda(i), z = deCelda(j);
    libre[j * LADO + i] = Math.hypot(x, z) <= SUELO.paseo && !solidos.some((s) => salida(s, x, z, r - ROCE)) ? 1 : 0;
  }
  return { solidos, libre, r };
}
// La celda libre más cercana a un punto, o -1 si alrededor no hay ninguna.
function celdaLibre(mapa, x, z) {
  const ci = aCelda(x), cj = aCelda(z);
  let mejor = -1, cerca = Infinity;
  for (let j = Math.max(0, cj - ACERCAR_CELDAS); j <= Math.min(LADO - 1, cj + ACERCAR_CELDAS); j++) {
    for (let i = Math.max(0, ci - ACERCAR_CELDAS); i <= Math.min(LADO - 1, ci + ACERCAR_CELDAS); i++) {
      const n = j * LADO + i, d = Math.hypot(deCelda(i) - x, deCelda(j) - z);
      if (mapa.libre[n] && d < cerca) { cerca = d; mejor = n; }
    }
  }
  return mejor;
}
const punto = (n) => ({ x: deCelda(n % LADO), z: deCelda(Math.floor(n / LADO)) });

// Montículo mínimo de [coste, celda].
function meter(monton, e) {
  let i = monton.push(e) - 1;
  while (i > 0) { const p = (i - 1) >> 1; if (monton[p][0] <= e[0]) break; monton[i] = monton[p]; i = p; }
  monton[i] = e;
}
function sacar(monton) {
  const primero = monton[0], ultimo = monton.pop();
  if (monton.length) {
    let i = 0;
    for (;;) {
      let h = 2 * i + 1;
      if (h >= monton.length) break;
      if (h + 1 < monton.length && monton[h + 1][0] < monton[h][0]) h++;
      if (monton[h][0] >= ultimo[0]) break;
      monton[i] = monton[h]; i = h;
    }
    monton[i] = ultimo;
  }
  return primero;
}

/** Puntos por los que pasar hasta el destino, rodeando lo que estorbe. null: no hay paso. */
export function ruta(mapa, desde, hasta) {
  const llega = !mapa.solidos.some((s) => salida(s, hasta.x, hasta.z, mapa.r - ROCE)) && Math.hypot(hasta.x, hasta.z) <= SUELO.paseo;
  if (llega && despejado(mapa.solidos, desde, hasta, mapa.r)) return [{ x: hasta.x, z: hasta.z }];
  const a = celdaLibre(mapa, desde.x, desde.z), b = celdaLibre(mapa, hasta.x, hasta.z);
  if (a < 0 || b < 0) return null;
  const fin = punto(b), coste = new Float64Array(LADO * LADO).fill(Infinity), viene = new Int32Array(LADO * LADO).fill(-1), cerrada = new Uint8Array(LADO * LADO);
  const falta = (n) => { const p = punto(n); return Math.hypot(p.x - fin.x, p.z - fin.z) / CELDA; };
  const abiertas = [];
  coste[a] = 0; meter(abiertas, [falta(a), a]);
  while (abiertas.length) {
    const n = sacar(abiertas)[1];
    if (n === b) break;
    if (cerrada[n]) continue;
    cerrada[n] = 1;
    const i = n % LADO, j = Math.floor(n / LADO);
    for (const [di, dj, paso] of VECINOS) {
      const x = i + di, z = j + dj;
      if (x < 0 || z < 0 || x >= LADO || z >= LADO) continue;
      const m = z * LADO + x;
      if (!mapa.libre[m] || cerrada[m]) continue;
      if (di && dj && !(mapa.libre[j * LADO + x] && mapa.libre[z * LADO + i])) continue; // sin cortar esquinas
      const c = coste[n] + paso;
      if (c < coste[m]) { coste[m] = c; viene[m] = n; meter(abiertas, [c + falta(m), m]); }
    }
  }
  if (coste[b] === Infinity) return null;
  const celdas = [];
  for (let n = b; n >= 0; n = viene[n]) celdas.push(punto(n));
  celdas.reverse();
  if (llega) celdas.push({ x: hasta.x, z: hasta.z });
  // Se quitan los puntos intermedios que se pueden saltar en línea recta.
  const camino = [];
  let aqui = desde, k = 0;
  while (k < celdas.length) {
    let salto = k;
    for (let q = celdas.length - 1; q > k; q--) if (despejado(mapa.solidos, aqui, celdas[q], mapa.r)) { salto = q; break; }
    aqui = celdas[salto];
    camino.push(aqui);
    k = salto + 1;
  }
  return camino;
}

// ------------------------------------------------------------------ cámara
const CAMARA = Object.freeze({ margen: 0.28, tapa: 1.2, minimo: 0.3 });
/** Qué parte de la distancia puede alejarse la cámara de `foco` a `ojo` sin que un edificio se ponga en medio (0,3 a 1). */
export function despejarCamara(solidos, foco, ojo) {
  let k = 1;
  const dx = ojo[0] - foco[0], dy = ojo[1] - foco[1], dz = ojo[2] - foco[2];
  for (const s of solidos) {
    if (s.fino || s.alto < CAMARA.tapa) continue;
    const tramo = cruce(s, foco[0], foco[2], dx, dz, CAMARA.margen);
    if (!tramo || tramo[0] <= 0) continue;
    if (foco[1] + dy * tramo[0] < s.alto + CAMARA.margen) k = Math.min(k, tramo[0]);
  }
  return Math.max(CAMARA.minimo, k);
}

// ------------------------------------------------------------------ habitantes
// Dónde trabaja cada oficio, y qué se dice de su sitio.
const PUESTO = Object.freeze({
  AGRICULTORA: { x: -3.7, z: -4.95, mira: [-5.8, -4.95], donde: 'en el huerto' },
  MECANICO: { x: 4.9, z: 3.75, mira: [6.4, 2.4], donde: 'junto al taller' },
  MEDICA: { x: -2.5, z: -5.9, mira: [0, -4.4], donde: 'a la puerta del refugio' },
  CARTOGRAFO: { x: -4.85, z: 4.5, mira: [-9, 4.5], donde: 'mirando el mar desde el puerto' },
  COCINERO: { x: 1.35, z: 1.5, mira: [0, 0], donde: 'en la plaza' },
  GUARDIA: { x: 2.15, z: 8.1, mira: [0, 2], donde: 'vigilando la nave' },
});
const enCirculo = (n, r, giro) => Object.freeze(Array.from({ length: n }, (_, i) => { const a = giro + (i / n) * Math.PI * 2; return Object.freeze({ x: Math.sin(a) * r, z: Math.cos(a) * r, mira: [0, 0] }); }));
const PLAZA = enCirculo(6, 1.85, 0.5);
const REFUGIO = Object.freeze([[2.4, -5.7], [3, -6.6], [-3.1, -6.8], [3.3, -7.7], [-3.4, -7.9], [2.9, -9.2]].map(([x, z]) => Object.freeze({ x, z, mira: [0, -3] })));
export const ACTIVIDAD = Object.freeze({ TRABAJAR: 'trabaja', COMER: 'come', DESCANSAR: 'descansa', SOCIALIZAR: 'charla' });
const OFICIO = Object.freeze({ AGRICULTORA: 'agricultora', MECANICO: 'mecánico', MEDICA: 'médica', CARTOGRAFO: 'cartógrafo', COCINERO: 'cocinero', GUARDIA: 'guardia' });
export const oficioDe = (oficio) => OFICIO[oficio] || String(oficio).toLowerCase();

/** Dónde está una persona según lo que la partida dice que hace. `i`: su lugar en el censo, para que no se pisen. */
export function puestoDe(persona, i) {
  if (persona.actividad === 'DESCANSAR') return { ...REFUGIO[i % REFUGIO.length], donde: 'en el refugio' };
  if (persona.actividad === 'COMER' || persona.actividad === 'SOCIALIZAR' || !PUESTO[persona.oficio]) return { ...PLAZA[i % PLAZA.length], donde: 'en la plaza' };
  return PUESTO[persona.oficio];
}

const GENTE = Object.freeze({ paso: 1.15, llega: 0.08, saluda: 2.1, saludoS: 5, habla: 1.25, giro: 7 });
const girar = (antes, meta, vel, dt) => antes + Math.atan2(Math.sin(meta - antes), Math.cos(meta - antes)) * (1 - Math.exp(-vel * dt));

/** Las personas a la vista. Su sitio sale de su actividad; caminar hasta él es solo de la escena y no se guarda. */
export function crearGente() {
  let personas = [];
  return {
    lista: () => personas,
    /** `censo`: estado.habitantes.censo. La primera vez aparecen ya en su sitio. */
    poner(censo, mapa, planetaId = null) {
      // Quien trabaja en otro mundo no está aquí. `i` es su lugar en el censo entero, para que nadie cambie de sitio.
      personas = (censo || []).map((h, i) => {
        if (planetaId && h.tarea?.planetaId && h.tarea.planetaId !== planetaId) return null;
        const sitio = puestoDe(h, i), antes = personas.find((p) => p.id === h.id);
        const p = antes || { id: h.id, x: sitio.x, z: sitio.z, rumbo: Math.atan2(sitio.mira[0] - sitio.x, sitio.mira[1] - sitio.z), paso: 0, anda: 0, saludo: 0, camino: [] };
        if (antes && (antes.sitio.x !== sitio.x || antes.sitio.z !== sitio.z)) p.camino = ruta(mapa, p, sitio) || [];
        return Object.assign(p, { nombre: h.nombre, oficio: h.oficio, actividad: h.actividad, animo: h.animo, tarea: h.tarea || null, sitio });
      }).filter(Boolean);
      return personas;
    },
    avanzar(dt, chispa) {
      for (const p of personas) {
        const cerca = Math.hypot(chispa.x - p.x, chispa.z - p.z), meta = p.camino[0];
        // Se paran a mirarte si te acercas. Al irte, o al cabo de un rato, siguen su camino.
        p.saludo = cerca < GENTE.saluda ? Math.min(GENTE.saludoS, p.saludo + dt) : 0;
        const andando = !!meta && (cerca >= GENTE.saluda || p.saludo >= GENTE.saludoS);
        let recorrido = 0;
        if (andando) {
          const dx = meta.x - p.x, dz = meta.z - p.z, d = Math.hypot(dx, dz);
          if (d <= GENTE.llega) p.camino.shift();
          else { recorrido = Math.min(d, GENTE.paso * dt); const k = recorrido / d; p.x += dx * k; p.z += dz * k; p.rumbo = girar(p.rumbo, Math.atan2(dx, dz), GENTE.giro, dt); }
          p.paso += (recorrido / ZANCADA) * Math.PI * 2; // el paso sale de lo andado: el pie apoyado no resbala
        } else {
          const [mx, mz] = cerca < GENTE.saluda ? [chispa.x, chispa.z] : p.sitio.mira;
          p.rumbo = girar(p.rumbo, Math.atan2(mx - p.x, mz - p.z), GENTE.giro, dt);
        }
        p.anda += ((andando ? 1 : 0) - p.anda) * (1 - Math.exp(-9 * dt));
      }
    },
    /** La persona con la que se puede hablar desde ahí, o null. */
    cerca(x, z) {
      let mejor = null, d = GENTE.habla;
      for (const p of personas) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; mejor = p; } }
      return mejor;
    },
    solidos: () => personas.map((p) => ({ id: p.id, forma: 'circulo', x: p.x, z: p.z, r: SUELO.persona, alto: 1 })),
  };
}

/** Lo que hace alguien, dicho sin inventar nada: sale de la partida. */
export function fraseDe(persona) {
  const sitio = persona.sitio?.donde || 'en la plaza';
  if (persona.tarea) return `${persona.nombre} ${persona.tarea.texto}, ${sitio}.`;
  switch (persona.actividad) {
    case 'COMER': return `${persona.nombre} está comiendo ${sitio}.`;
    case 'DESCANSAR': return `${persona.nombre} descansa ${sitio}.`;
    case 'SOCIALIZAR': return `${persona.nombre} charla con los demás ${sitio}.`;
    default: return `${persona.nombre} trabaja ${sitio}.`;
  }
}

/** Cómo está la colonia a la vista: sale de lo que la partida ya dice del planeta, de sus edificios y de lo pendiente. */
const TRAMOS_CULTIVO = 12; // en cuántos pasos se ve crecer
export function aspectoDe({ huellas = [], colonia = null, mision = null, planetaId = null, obras = [], progreso = null, clima = null, companeros = null, servicios = null, plano = null } = {}) {
  const propio = (colonia?.planetas || []).find((p) => p.id === planetaId);
  return {
    ...(companeros?.abordo || companeros?.amigas.some((a) => a.estado === 'EN_CASA') ? { compania: companeros.amigas.filter((a) => a.estado === 'EN_CASA').map((a) => ({ quien: a.clave, abordo: companeros.abordo?.quien === a.clave, casa: !colonia || colonia.planetas?.[0]?.id === planetaId })).filter((c) => c.casa || c.abordo) } : {}), // los refugios están en el primer puerto; la que viene a bordo, donde esté la nave
    ...(plazaDe(servicios, planetaId).length ? { plaza: plazaDe(servicios, planetaId) } : {}), // las obras de los vecinos, en el primer puerto (plaza-obras.js)
    ...(plano ? { plano } : {}), // la nave prestada que se ha dejado en el muelle (planos.js)
    ...(clima ? { clima } : {}), // el aire de un mundo lejano (render/suelo/climas.js)
    danada: mision === 'REPARAR_CIUDAD' || !!propio?.edificios.some((e) => e.danado),
    aurora: huellas.includes('AURORA'), embajada: huellas.includes('EMBAJADA'), refugio: huellas.includes('REFUGIO'),
    obras: obras.find((o) => o.planetaId === planetaId)?.obras || [],
    edificios: (propio?.edificios || []).map((e) => ({ tipo: e.tipo, danado: e.danado })),
    parcelas: (progreso?.mundos.find((m) => m.planetaId === planetaId)?.parcelas || []).slice(0, PARCELAS.length).map((q) => ({ que: q.que, crece: q.que ? (q.faltan ? Math.min(TRAMOS_CULTIVO - 1, Math.floor(q.maduro * TRAMOS_CULTIVO / 100)) : TRAMOS_CULTIVO) / TRAMOS_CULTIVO : 0 })),
  };
}
