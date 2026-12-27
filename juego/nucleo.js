// Las reglas del juego, sin gráficos ni sonido: se puede jugar entero desde una prueba. Lo que pasa se cuenta en `avisos`,
// y quien dibuja decide cómo se ve y cómo suena. Cada entidad lleva su estado con nombre.
import { TIPO, MONEDA, EDIFICIOS, CASTILLO, JUGADOR, TRABAJADOR, PAGO, ENEMIGOS, NIVELES, TESORO, trazar, oleadaSinFin, fuerzaSinFin } from './niveles.js';
import { mapaDe } from './mapa.js';
import { aCamino, costa, crearSorteo } from '../motor/escena/render/suelo/terreno.js';

export const FASE = Object.freeze({ ESPERA: 'ESPERA', OLEADA: 'OLEADA', GANADO: 'GANADO', PERDIDO: 'PERDIDO' });
export const DE_JUGADOR = Object.freeze({ QUIETO: 'QUIETO', CORRE: 'CORRE', GOLPEADO: 'GOLPEADO' });
export const DE_TRABAJADOR = Object.freeze({ LIBRE: 'LIBRE', A_RECOGER: 'A_RECOGER', A_ENTREGAR: 'A_ENTREGAR', AYUDA: 'AYUDA', REPARA: 'REPARA' });
export const DE_ENEMIGO = Object.freeze({ MARCHA: 'MARCHA', ATACA: 'ATACA', MUERE: 'MUERE' });
export const DE_PAD = Object.freeze({ VACIO: 'VACIO', EN_PIE: 'EN_PIE', ROTO: 'ROTO', COMPLETO: 'COMPLETO' });
const MUERE_S = 0.55, BORDE = 1.0, PAD_R = 1.05, DELANTE = 1.75, SUELTO_S = 0.35;

const lejos = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const girar = (de, a, k) => { let d = (a - de) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return de + d * k; };

export function crearPartida(indice = 0, { semilla = 7 } = {}) {
  const def = NIVELES[indice], azar = crearSorteo(semilla + indice * 101), rutas = def.rutas.map((p) => trazar(p));
  const enRuta = (r, s) => { const L = rutas[r]; let a = 0, b = L.length - 1; if (s <= 0) b = 1; else if (s >= L[b].s) a = b - 1; else while (b - a > 1) { const m = (a + b) >> 1; if (L[m].s <= s) a = m; else b = m; } const A = L[a], B = L[a + 1], d = B.s - A.s || 1, k = (s - A.s) / d, tx = (B.x - A.x) / d, tz = (B.z - A.z) / d; return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, tx, tz }; };
  const largo = rutas.map((L) => L[L.length - 1].s), avisos = [], avisar = (tipo, datos = {}) => { avisos.push({ tipo, ...datos }); };
  const castillo = { x: def.castillo[0], z: def.castillo[1], nivel: 0, hp: CASTILLO.hp[0], maxHp: CASTILLO.hp[0], sacude: 0 };
  const jugador = { estado: DE_JUGADOR.QUIETO, x: def.inicio[0], z: def.inicio[1], rumbo: 0.3, paso: 0, anda: 0, enfria: 0, apunta: null, aturdido: 0, vx: 0, vz: 0, quieto: 0 };
  const pads = def.pads.map((p, id) => {
    const q = { id, tipo: p.tipo, rica: p.rica || 1, estado: DE_PAD.VACIO, nivel: 0, pagado: 0, encima: 0, ayudan: 0, nace: 0, pila: 0, reloj: 0, enfria: 0, giro: 0, hp: 0, maxHp: 0, sacude: 0 };
    if (p.tipo === TIPO.BARRERA) { const s = largo[p.ruta] * p.en, e = enRuta(p.ruta, s); Object.assign(q, { x: e.x, z: e.z, ex: e.x, ez: e.z, giro: Math.atan2(e.tx, e.tz) + Math.PI, cruces: rutas.map((L, r) => { let mejor = null, d = 0.8; for (const u of L) { const k = Math.hypot(u.x - e.x, u.z - e.z); if (k < d) { d = k; mejor = u.s; } } return r === p.ruta ? s : mejor; }) }); }
    else Object.assign(q, { ex: p.x, ez: p.z, x: p.x, z: p.z + DELANTE });
    return q;
  });
  const est = { indice, def, fase: FASE.ESPERA, oleada: 0, reloj: def.primera, t: 0, oro: def.oro, comida: def.comida, sinFin: false, bajas: 0, construidos: 0, reclutados: 0 };
  const trabajadores = [], enemigos = [], tiros = [], sueltos = [], tesoros = [], mapa = mapaDe(def); let porSalir = [], ids = 0;

  const maxNivel = (p) => (p.tipo === TIPO.CHOZA ? Infinity : EDIFICIOS[p.tipo].costos.length);
  /** Qué pide ahora mismo ese pad: { moneda, costo, accion } o null si ya no se puede mejorar. */
  function pide(p) {
    const e = EDIFICIOS[p.tipo];
    if (p.tipo === TIPO.CHOZA) return trabajadores.length >= def.topeTrabajadores ? null : { moneda: e.moneda, costo: e.costoBase + e.costoMas * trabajadores.length, accion: 'Reclutar' };
    if (p.estado === DE_PAD.ROTO) return { moneda: e.moneda, costo: Math.round(e.costos[p.nivel - 1] / 2), accion: 'Reconstruir' };
    if (p.nivel >= e.costos.length) return null;
    return { moneda: e.moneda, costo: e.costos[p.nivel], accion: p.nivel || p.tipo === TIPO.CASTILLO ? 'Mejorar' : 'Construir' };
  }
  function terminar(p) {
    p.pagado = 0; p.encima = -0.55; p.nace = 0;
    if (p.tipo === TIPO.CHOZA) { p.nivel = 1; p.estado = DE_PAD.EN_PIE; est.reclutados++; trabajadores.push({ id: ++ids, estado: DE_TRABAJADOR.LIBRE, x: p.ex + 0.4, z: p.ez + 1.1, rumbo: 0, paso: azar() * 6, anda: 0, carga: 0, que: null, meta: null, reloj: 0, nace: 0, lado: azar() * Math.PI * 2 }); return avisar('RECLUTA', { x: p.ex, z: p.ez + 1 }); }
    const roto = p.estado === DE_PAD.ROTO; if (!roto) p.nivel++; est.construidos++;
    p.estado = p.nivel >= maxNivel(p) ? DE_PAD.COMPLETO : DE_PAD.EN_PIE;
    if (p.tipo === TIPO.BARRERA) { p.maxHp = EDIFICIOS.BARRERA.hp[p.nivel - 1]; p.hp = p.maxHp; }
    if (p.tipo === TIPO.CASTILLO) { castillo.nivel = p.nivel; const antes = castillo.maxHp; castillo.maxHp = CASTILLO.hp[p.nivel]; castillo.hp = Math.min(castillo.maxHp, castillo.hp + (castillo.maxHp - antes) + 80); }
    if (p.tipo === TIPO.GRANJA || p.tipo === TIPO.MINA) p.pila = Math.max(p.pila, 2);
    avisar('CONSTRUYE', { pad: p.id, x: p.ex, z: p.ez, nivel: p.nivel, de: p.tipo });
  }
  const topar = (q, r, conRodeo) => { // no atraviesa edificios ni se sale del asteroide
    const contra = (x, z, R) => { const d = Math.hypot(q.x - x, q.z - z), m = R + r; if (d < m) { const nx = d > 1e-3 ? (q.x - x) / d : 1, nz = d > 1e-3 ? (q.z - z) / d : 0; q.x = x + nx * m; q.z = z + nz * m; if (conRodeo) { q.x += -nz * 0.03; q.z += nx * 0.03; } } };
    contra(castillo.x, castillo.z, EDIFICIOS.CASTILLO.radio); for (const p of pads) if (p.nivel && EDIFICIOS[p.tipo].radio && p.tipo !== TIPO.CASTILLO) contra(p.ex, p.ez, EDIFICIOS[p.tipo].radio * 0.85);
    const c = Math.hypot(q.x, q.z), tope = costa(Math.atan2(q.x, q.z)) - BORDE; if (c > tope) { q.x *= tope / c; q.z *= tope / c; }
  };
  const ganar = (que, cuanto, x, z, quien) => { est[que] += cuanto; avisar('GANA', { que, cuanto, x, z, quien }); };

  // ------------------------------------------------------------------ jugador
  function moverJugador(dt, mando) {
    const j = jugador; let mx = mando.x || 0, mz = mando.z || 0; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    if (j.aturdido > 0) { j.aturdido -= dt; j.estado = DE_JUGADOR.GOLPEADO; mx *= 0.25; mz *= 0.25; } else j.estado = l > 0.08 ? DE_JUGADOR.CORRE : DE_JUGADOR.QUIETO;
    const k = 1 - Math.exp(-14 * dt); j.vx += (mx * JUGADOR.vel - j.vx) * k; j.vz += (mz * JUGADOR.vel - j.vz) * k; j.x += j.vx * dt; j.z += j.vz * dt; topar(j, 0.35);
    const v = Math.hypot(j.vx, j.vz) / JUGADOR.vel; j.anda += (Math.min(1, v) - j.anda) * Math.min(1, dt * 12); j.paso += v * dt * 11; j.quieto = v < 0.12 ? j.quieto + dt : 0;
    j.enfria -= dt; let cerca = null, d = JUGADOR.alcance; for (const e of enemigos) if (e.estado !== DE_ENEMIGO.MUERE) { const q = lejos(e, j) - e.radio * 0.5; if (q < d) { d = q; cerca = e; } }
    j.apunta = cerca ? cerca.id : null; const mira = cerca ? Math.atan2(cerca.x - j.x, cerca.z - j.z) : v > 0.12 ? Math.atan2(j.vx, j.vz) : j.rumbo; j.rumbo = girar(j.rumbo, mira, 1 - Math.exp(-13 * dt));
    if (cerca && j.enfria <= 0) { j.enfria = JUGADOR.cada; const critico = azar() < JUGADOR.critico, dano = CASTILLO.danoJugador[castillo.nivel] * (critico ? 2.2 : 1); tiros.push({ id: ++ids, de: 'JUGADOR', x: j.x + Math.sin(j.rumbo) * 0.5, y: 0.75, z: j.z + Math.cos(j.rumbo) * 0.5, meta: cerca.id, dano, critico, vel: 17, frio: 0, vida: 1.4 }); avisar('DISPARA', { de: 'JUGADOR', x: j.x, z: j.z }); }
    if (cerca && d < 0.55 && j.aturdido <= -0.8 + dt) { const a = Math.atan2(j.x - cerca.x, j.z - cerca.z); j.vx = Math.sin(a) * 9; j.vz = Math.cos(a) * 9; j.aturdido = 0.28; avisar('EMPUJON', { x: j.x, z: j.z }); } else if (j.aturdido <= 0) j.aturdido = Math.max(-0.8, j.aturdido - dt);
    for (const p of pads) if (p.pila > 0 && EDIFICIOS[p.tipo].da && Math.hypot(p.ex - j.x, p.ez + 0.9 - j.z) < JUGADOR.iman) { p.recoge = (p.recoge || 0) - dt; if (p.recoge <= 0) { p.recoge = 0.09; p.pila--; ganar(EDIFICIOS[p.tipo].da, EDIFICIOS[p.tipo].produce * p.rica, p.ex, p.ez + 0.9, 'JUGADOR'); } }
  }
  function cobrarPads(dt) {
    let mejor = null, d = PAD_R; if (est.fase === FASE.ESPERA || est.fase === FASE.OLEADA) for (const p of pads) { const q = lejos(p, jugador); if (q < d) { d = q; mejor = p; } }
    for (const p of pads) {
      p.nace += dt; p.sacude = Math.max(0, p.sacude - dt * 4); p.pagando = false; if (p !== mejor) { p.encima = 0; p.ayudan = 0; continue; }
      const q = pide(p); if (!q) continue; p.encima += dt; if (p.encima < PAGO.espera) continue;
      p.ayudan = trabajadores.filter((w) => lejos(w, p) < TRABAJADOR.cerca).length; const ritmo = Math.max(PAGO.minimo, q.costo / PAGO.segundos) * (1 + TRABAJADOR.ayuda * p.ayudan), pone = Math.min(ritmo * dt, q.costo - p.pagado, est[q.moneda]); if (pone <= 0) { if (est[q.moneda] <= 0.01 && !p.avisoFalta) { p.avisoFalta = true; avisar('FALTA', { pad: p.id, que: q.moneda }); } continue; }
      p.avisoFalta = false; est[q.moneda] -= pone; p.pagado += pone; p.pagando = true; p.goteo = (p.goteo || 0) + pone; const salto = Math.max(3, q.costo / 14); if (p.goteo >= salto) { p.goteo = 0; avisar('PAGA', { pad: p.id, que: q.moneda, hecho: p.pagado / q.costo }); }
      if (p.pagado >= q.costo - 1e-6) { est[q.moneda] = Math.round(est[q.moneda]); terminar(p); }
    }
  }

  // ------------------------------------------------------------------ edificios
  function trabajar(dt) {
    for (const p of pads) {
      if (!p.nivel || p.estado === DE_PAD.ROTO) continue; const e = EDIFICIOS[p.tipo], n = p.nivel - 1;
      if (e.da) { if (p.pila < e.tope) { p.reloj += dt; if (p.reloj >= e.cada[n]) { p.reloj = 0; p.pila++; avisar('PRODUCE', { pad: p.id }); } } }
      else if (p.tipo === TIPO.TORRE) {
        p.enfria -= dt; let meta = null, mejor = -1; // apunta a quien va más adelantado
        for (const m of enemigos) if (m.estado !== DE_ENEMIGO.MUERE && Math.hypot(m.x - p.ex, m.z - p.ez) - m.radio * 0.5 < e.alcance[n]) { const k = m.s / largo[m.ruta]; if (k > mejor) { mejor = k; meta = m; } }
        if (!meta) continue; p.giro = girar(p.giro, Math.atan2(meta.x - p.ex, meta.z - p.ez), 1 - Math.exp(-12 * dt));
        if (p.enfria <= 0) { p.enfria = e.cada[n]; p.sacude = 1; tiros.push({ id: ++ids, de: 'TORRE', nivel: p.nivel, x: p.ex + Math.sin(p.giro) * 0.4, y: 1.7, z: p.ez + Math.cos(p.giro) * 0.4, meta: meta.id, dano: e.dano[n], critico: false, vel: 14, frio: e.frio[n], vida: 1.6 }); avisar('DISPARA', { de: 'TORRE', nivel: p.nivel, pad: p.id, x: p.ex, z: p.ez }); }
      } else if (p.tipo === TIPO.BARRERA && p.hp < p.maxHp && lejos(p, jugador) < 1.6) p.hp = Math.min(p.maxHp, p.hp + JUGADOR.repara * dt);
    }
    castillo.sacude = Math.max(0, castillo.sacude - dt * 4); if (est.fase === FASE.ESPERA) castillo.hp = Math.min(castillo.maxHp, castillo.hp + CASTILLO.reposa * dt);
  }

  // ------------------------------------------------------------------ trabajadores
  function moverTrabajadores(dt) {
    const W = DE_TRABAJADOR, rotas = pads.filter((p) => p.tipo === TIPO.BARRERA && p.estado !== DE_PAD.ROTO && p.nivel && p.hp < p.maxHp * 0.92).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp), obra = pads.find((p) => p.pagando);
    const reparan = trabajadores.filter((w) => w.estado === W.REPARA).length, topeReparan = Math.max(1, Math.floor(trabajadores.length / 2));
    for (const w of trabajadores) {
      w.nace += dt; let ir = null, cerca = 0.35;
      if (w.carga >= TRABAJADOR.carga || (w.carga && w.estado === W.A_ENTREGAR)) w.estado = W.A_ENTREGAR;
      else if (w.estado === W.REPARA) { if (!rotas.length) w.estado = W.LIBRE; }
      else if (obra && lejos(w, obra) < 7 && w.estado !== W.A_RECOGER) { w.estado = W.AYUDA; w.meta = obra.id; }
      else if (w.estado === W.AYUDA) w.estado = W.LIBRE;
      if (w.estado === W.LIBRE) {
        if (rotas.length && reparan < topeReparan && !w.carga) w.estado = W.REPARA;
        else { // el montón que más compensa: lleno, cerca y con pocos ya de camino
          let mejor = null, nota = 0; const falta = est.comida < EDIFICIOS.CHOZA.costoBase + EDIFICIOS.CHOZA.costoMas * trabajadores.length && trabajadores.length < def.topeTrabajadores ? 1.3 : 0.5;
          for (const p of pads) if (p.pila > 0 && (!w.que || w.que === EDIFICIOS[p.tipo].da)) { const van = trabajadores.filter((o) => o !== w && o.estado === W.A_RECOGER && o.meta === p.id).length, n = (Math.min(p.pila - van * 3, 4) * (EDIFICIOS[p.tipo].da === MONEDA.COMIDA ? falta : p.rica)) / (4 + lejos(w, p)); if (n > nota) { nota = n; mejor = p; } }
          if (mejor) { w.estado = W.A_RECOGER; w.meta = mejor.id; } else if (w.carga) w.estado = W.A_ENTREGAR;
        }
      }
      if (w.estado === W.A_RECOGER) {
        const p = pads[w.meta]; ir = { x: p.ex + Math.sin(w.lado) * 0.5, z: p.ez + 1.15 }; if (!p.pila) { w.estado = w.carga ? W.A_ENTREGAR : W.LIBRE; } else if (lejos(w, ir) < 0.5) { w.reloj -= dt; if (w.reloj <= 0) { w.reloj = TRABAJADOR.tarda; p.pila--; w.carga++; w.rica = p.rica; w.que = EDIFICIOS[p.tipo].da; avisar('CARGA', { x: w.x, z: w.z }); } }
      } else if (w.estado === W.A_ENTREGAR) {
        ir = castillo; cerca = EDIFICIOS.CASTILLO.radio + 0.75; if (lejos(w, castillo) < cerca + 0.15) { const e = w.que === MONEDA.ORO ? EDIFICIOS.MINA : EDIFICIOS.GRANJA; ganar(w.que, e.produce * w.carga * (w.rica || 1), w.x, w.z, 'TRABAJADOR'); w.carga = 0; w.que = null; w.estado = W.LIBRE; }
      } else if (w.estado === W.AYUDA) { const p = pads[w.meta]; ir = { x: p.x + Math.sin(w.lado) * 1.5, z: p.z + Math.cos(w.lado) * 1.5 }; }
      else if (w.estado === W.REPARA && rotas.length) { const p = rotas[0], atras = { x: p.x - Math.sin(p.giro + Math.sin(w.lado) * 0.7) * 1.0, z: p.z - Math.cos(p.giro + Math.sin(w.lado) * 0.7) * 1.0 }; ir = atras; if (lejos(w, atras) < 0.6) { p.hp = Math.min(p.maxHp, p.hp + TRABAJADOR.repara * dt); w.reloj -= dt; w.mira = Math.atan2(p.x - w.x, p.z - w.z); if (w.reloj <= 0) { w.reloj = 0.55; avisar('REPARA', { x: p.x, z: p.z, pad: p.id }); } } }
      else ir = { x: castillo.x + Math.sin(w.lado) * 3.4, z: castillo.z - 0.6 + Math.cos(w.lado) * 3.2 };
      let v = 0; if (ir) { const d = lejos(w, ir); if (d > cerca) { v = Math.min(TRABAJADOR.vel, d * 5); const a = Math.atan2(ir.x - w.x, ir.z - w.z); w.x += Math.sin(a) * v * dt; w.z += Math.cos(a) * v * dt; w.rumbo = girar(w.rumbo, a, 1 - Math.exp(-10 * dt)); topar(w, 0.25, true); } else if (w.mira != null && w.estado === W.REPARA) w.rumbo = girar(w.rumbo, w.mira, 0.2); }
      w.anda += (v / TRABAJADOR.vel - w.anda) * Math.min(1, dt * 10); w.paso += v * dt * 3.6;
    }
    for (let i = 0; i < trabajadores.length; i++) for (let k = i + 1; k < trabajadores.length; k++) { const a = trabajadores[i], b = trabajadores[k], d = lejos(a, b); if (d < 0.5 && d > 1e-3) { const e = (0.5 - d) * 0.25, x = (a.x - b.x) / d * e, z = (a.z - b.z) / d * e; a.x += x; a.z += z; b.x -= x; b.z -= z; } }
  }

  // ------------------------------------------------------------------ enemigos
  function sale(tipo, ruta) {
    const e = ENEMIGOS[tipo], tam = def.escala[tipo], f = def.fuerza[est.oleada - 1] || fuerzaSinFin(est.oleada), lat = tipo === 'GIGANTE' ? 0 : (azar() * 2 - 1) * (tipo === 'BRUTO' ? 0.35 : 0.8);
    const p = enRuta(ruta, 0), m = { id: ++ids, tipo, ruta, estado: DE_ENEMIGO.MARCHA, s: 0, lat, hp: e.hp * f, maxHp: e.hp * f, vel: e.vel * (0.93 + azar() * 0.14), dano: e.dano * Math.sqrt(f), radio: e.radio * tam / (tipo === 'SOLDADO' ? 1 : tipo === 'BRUTO' ? 1.55 : 2.45), tam, x: p.x, z: p.z, rumbo: Math.atan2(p.tx, p.tz), paso: azar() * 6, anda: 1, golpe: 0, destello: 0, frio: 0, cola: tipo === 'SOLDADO' ? azar() * 1.1 : 0, muerto: 0, embiste: 0 };
    enemigos.push(m); if (tipo === 'GIGANTE') avisar('GIGANTE', { x: m.x, z: m.z }); return m;
  }
  function danarBarrera(p, dano, empuja) { p.hp -= dano; p.sacude = empuja ? 1.6 : 1; if (p.hp <= 0) { p.hp = 0; p.estado = DE_PAD.ROTO; p.pagado = 0; avisar('ROMPE', { x: p.x, z: p.z, pad: p.id }); } else avisar('GOLPE_MURO', { x: p.x, z: p.z, dano, pad: p.id, fuerte: !!empuja }); }
  function moverEnemigos(dt) {
    for (const m of enemigos) {
      const E = ENEMIGOS[m.tipo]; m.destello = Math.max(0, m.destello - dt * 7); m.embiste = Math.max(0, m.embiste - dt * 3.5); m.frio = Math.max(0, m.frio - dt);
      if (m.estado === DE_ENEMIGO.MUERE) { m.muerto += dt; continue; }
      let muro = null, hasta = largo[m.ruta] - Math.max(0, EDIFICIOS.CASTILLO.radio + E.alcance - faltaFin[m.ruta]); for (const p of pads) if (p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && p.cruces[m.ruta] != null) { const h = p.cruces[m.ruta] - 0.35 - E.alcance; if (p.cruces[m.ruta] > m.s && h < hasta) { hasta = h; muro = p; } }
      const parada = hasta - m.cola;
      if (m.s >= parada) {
        m.estado = DE_ENEMIGO.ATACA; m.golpe -= dt; m.anda += (0 - m.anda) * Math.min(1, dt * 9);
        if (m.golpe <= 0) {
          m.golpe = E.cada; m.embiste = 1;
          if (E.area) { avisar('PISOTON', { x: m.x, z: m.z, r: E.area }); for (const p of pads) if (p !== muro && p.tipo === TIPO.BARRERA && p.nivel && p.estado !== DE_PAD.ROTO && Math.hypot(p.x - m.x, p.z - m.z) < E.area) danarBarrera(p, m.dano * 0.5, true); if (lejos(m, jugador) < E.area && jugador.aturdido <= 0) { const a = Math.atan2(jugador.x - m.x, jugador.z - m.z); jugador.vx = Math.sin(a) * 13; jugador.vz = Math.cos(a) * 13; jugador.aturdido = 0.5; avisar('EMPUJON', { x: jugador.x, z: jugador.z }); } }
          if (muro) danarBarrera(muro, m.dano, E.empuja); else { castillo.hp -= m.dano; castillo.sacude = 1; avisar('GOLPE_CASTILLO', { x: m.x, z: m.z, dano: m.dano }); if (castillo.hp <= 0) { castillo.hp = 0; est.fase = FASE.PERDIDO; avisar('PIERDE'); } }
        }
      } else { m.estado = DE_ENEMIGO.MARCHA; const v = m.vel * (m.frio > 0 ? 0.55 : 1); m.s = Math.min(parada, m.s + v * dt); m.anda += (1 - m.anda) * Math.min(1, dt * 6); const antes = Math.floor(m.paso / Math.PI); m.paso += v * dt * (m.tipo === 'GIGANTE' ? 2.0 : m.tipo === 'BRUTO' ? 3.4 : 5.2); if (m.tipo === 'GIGANTE' && Math.floor(m.paso / Math.PI) !== antes) avisar('PASO_GIGANTE', { x: m.x, z: m.z }); m.golpe = Math.min(m.golpe, 0.35); }
      const p = enRuta(m.ruta, m.s); m.x = p.x - p.tz * m.lat; m.z = p.z + p.tx * m.lat; m.rumbo = girar(m.rumbo, Math.atan2(p.tx, p.tz), 1 - Math.exp(-7 * dt));
    }
    for (let i = 0; i < enemigos.length; i++) for (let k = i + 1; k < enemigos.length; k++) { // se apartan de lado sin salirse del camino
      const a = enemigos[i], b = enemigos[k]; if (a.ruta !== b.ruta || Math.abs(a.s - b.s) > 1.6 || a.estado === DE_ENEMIGO.MUERE || b.estado === DE_ENEMIGO.MUERE) continue; const d = lejos(a, b), m = (a.radio + b.radio) * 0.85; if (d >= m) continue;
      const e = (m - d) * Math.min(1, dt * 5), lado = a.lat === b.lat ? 1 : Math.sign(a.lat - b.lat), pa = a.radio > b.radio * 1.3 ? 0.05 : 0.5, pb = b.radio > a.radio * 1.3 ? 0.05 : 0.5, cabe = def.ancho - 0.25; a.lat = Math.max(-cabe, Math.min(cabe, a.lat + lado * e * pa)); b.lat = Math.max(-cabe, Math.min(cabe, b.lat - lado * e * pb));
    }
    for (let i = enemigos.length - 1; i >= 0; i--) if (enemigos[i].estado === DE_ENEMIGO.MUERE && enemigos[i].muerto > MUERE_S) enemigos.splice(i, 1);
  }
  const faltaFin = rutas.map((L) => lejos(L[L.length - 1], castillo)); // a qué distancia del castillo acaba cada camino
  function moverTiros(dt) {
    for (let i = tiros.length - 1; i >= 0; i--) {
      const f = tiros[i], m = enemigos.find((e) => e.id === f.meta && e.estado !== DE_ENEMIGO.MUERE); f.vida -= dt; if (!m || f.vida <= 0) { tiros.splice(i, 1); continue; }
      const y = 0.45 * m.tam, dx = m.x - f.x, dy = y - f.y, dz = m.z - f.z, d = Math.hypot(dx, dy, dz), v = f.vel * dt;
      if (d <= v + 0.15) {
        tiros.splice(i, 1); m.hp -= f.dano; m.destello = 1; if (f.frio) m.frio = 1.6; avisar('IMPACTO', { x: m.x, y: y + 0.4 * m.tam, z: m.z, dano: f.dano, critico: f.critico, de: f.de, frio: f.frio });
        if (m.hp <= 0) { m.estado = DE_ENEMIGO.MUERE; est.bajas++; const oro = ENEMIGOS[m.tipo].oro, n = Math.min(10, Math.max(1, Math.round(oro / 4))); for (let q = 0; q < n; q++) { const a = azar() * Math.PI * 2, r = n > 1 ? 0.3 + azar() * 0.7 : 0.15; sueltos.push({ id: ++ids, x: m.x + Math.sin(a) * r, z: m.z + Math.cos(a) * r, y: 0.6, vy: 3 + azar() * 2, cuanto: Math.floor(oro / n) + (q < oro % n ? 1 : 0), t: 0, va: false }); } avisar('MUERE', { x: m.x, z: m.z, que: m.tipo, tam: m.tam }); }
      } else { f.dx = dx / d; f.dy = dy / d; f.dz = dz / d; f.x += f.dx * v; f.y += f.dy * v; f.z += f.dz * v; }
    }
  }
  function moverSueltos(dt) { // las monedas que dejan caer; al acabar la oleada vuelan solas
    for (let i = sueltos.length - 1; i >= 0; i--) {
      const c = sueltos[i]; c.t += dt; if (!c.va) { c.vy -= 14 * dt; c.y += c.vy * dt; if (c.y < 0.16) { c.y = 0.16; c.vy = Math.abs(c.vy) > 1 ? -c.vy * 0.4 : 0; } }
      const d = lejos(c, jugador); if (!c.va && c.t > SUELTO_S && (d < JUGADOR.iman || est.fase !== FASE.OLEADA || c.t > 14)) c.va = true;
      if (c.va) { c.v = (c.v || 3) + 26 * dt; const k = Math.min(1, c.v * dt / Math.max(d, 0.01)); c.x += (jugador.x - c.x) * k; c.z += (jugador.z - c.z) * k; c.y += (0.7 - c.y) * Math.min(1, dt * 8); if (d < 0.45) { ganar(MONEDA.ORO, c.cuanto, c.x, c.z, 'SUELTO'); sueltos.splice(i, 1); } }
    }
  }

  function esconderTesoros(n) {
    const vale = 1 + TESORO.crece * est.oleada; for (let i = 0, vueltas = 0; i < n && tesoros.length < TESORO.max && vueltas < 300; vueltas++) {
      const a = azar() * Math.PI * 2, r = (costa(a) - 2.2) * Math.sqrt(azar()), x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.hypot(x - jugador.x, z - jugador.z) < 4 || aCamino(mapa, x, z) < 0.7 || tesoros.some((q) => Math.hypot(q.x - x, q.z - z) < 4)) continue;
      const que = i % 3 === 2 ? MONEDA.COMIDA : MONEDA.ORO; tesoros.push({ id: ++ids, x, z, que, cuanto: Math.round(TESORO[que] * vale), t: 0 }); i++;
    }
  }
  function recogerTesoros(dt) { for (let i = tesoros.length - 1; i >= 0; i--) { const q = tesoros[i]; q.t += dt; if (lejos(q, jugador) < TESORO.iman) { tesoros.splice(i, 1); ganar(q.que, q.cuanto, q.x, q.z, 'TESORO'); avisar('TESORO', q); } } }
  esconderTesoros(def.tesoros);

  // ------------------------------------------------------------------ oleadas
  const total = () => def.oleadas.length;
  function empezarOleada(adelantada) {
    if (est.fase !== FASE.ESPERA) return false; if (adelantada) { const premio = Math.ceil(est.reloj * 1.2); if (premio > 0) ganar(MONEDA.ORO, premio, jugador.x, jugador.z, 'ADELANTO'); }
    est.oleada++; est.fase = FASE.OLEADA; est.reloj = 0; porSalir = []; const lista = def.oleadas[est.oleada - 1] || oleadaSinFin(est.oleada);
    for (const [tipo, n, cada, desde = 0, ruta = -1] of lista) for (let i = 0; i < n; i++) porSalir.push({ t: desde + i * cada, tipo, ruta: ruta < 0 ? i % rutas.length : Math.min(ruta, rutas.length - 1) }); porSalir.sort((a, b) => a.t - b.t); est.deOleada = porSalir.length; avisar('OLEADA', { n: est.oleada, ultima: !est.sinFin && est.oleada === total() }); return true;
  }
  function llevarOleadas(dt) {
    if (est.fase === FASE.ESPERA) { est.reloj -= dt; if (est.reloj <= 0) empezarOleada(false); }
    else if (est.fase === FASE.OLEADA) {
      est.reloj += dt; while (porSalir.length && porSalir[0].t <= est.reloj) { const q = porSalir.shift(); sale(q.tipo, q.ruta); }
      if (!porSalir.length && !enemigos.length) { ganar(MONEDA.ORO, 30 + est.oleada * 16, jugador.x, jugador.z, 'PREMIO'); esconderTesoros(def.tesoros); if (!est.sinFin && est.oleada >= total()) { est.fase = FASE.GANADO; avisar('GANA_NIVEL'); } else { est.fase = FASE.ESPERA; est.reloj = def.espera; avisar('FIN_OLEADA', { n: est.oleada }); } }
    }
  }
  return {
    est, castillo, jugador, pads, trabajadores, enemigos, tiros, sueltos, tesoros, avisos, rutas, largo, pide, maxNivel,
    quedan: () => porSalir.length + enemigos.filter((e) => e.estado !== DE_ENEMIGO.MUERE).length, totalOleadas: total, adelantar: () => empezarOleada(true),
    seguirSinFin() { est.sinFin = true; est.fase = FASE.ESPERA; est.reloj = def.espera; },
    avanzar(dt, mando = {}) { est.t += dt; moverJugador(dt, mando); if (est.fase === FASE.PERDIDO) return; cobrarPads(dt); trabajar(dt); moverTrabajadores(dt); moverTiros(dt); moverEnemigos(dt); moverSueltos(dt); recogerTesoros(dt); llevarOleadas(dt); },
  };
}
