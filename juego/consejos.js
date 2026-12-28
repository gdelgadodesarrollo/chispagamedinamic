// Lo que el juego le cuenta al jugador: qué da cada mejora, qué conviene ahora y por qué se perdió. Sin gráficos: se puede probar solo.
import { nombreDe as nombreJefe } from './disfraz.js';
import { PUESTO, TIPO, EDIFICIOS, CASTILLO, CUADRILLA, FESTIN, ENEMIGOS, ESTILO, RAMAS, METEORO, MUTACION, val } from './niveles.js';
import { DE_PAD, FASE } from './nucleo.js';
import { RECETAS } from './fusiones.js';
import { CONSEJO_JEFE } from './jefes.js';
import { LLEGADAS, OFERTAS } from './escenarios.js';
const T = TIPO, min = (e, n, k = 1) => Math.round(e.produce * k * 60 / e.cada[n]), de = (p, t) => p.pads.filter((q) => q.tipo === t), suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);
export const nombreDe = (q, d) => (q.tipo === T.CHOZA ? d?.accion || 'Reclutar' : q.estado === DE_PAD.ROTO ? 'Reconstruir' : q.fusion ? RECETAS[q.fusion].nombre : q.veta ? 'Veta remota' : q.tipo === T.MINA && q.rica > 1 ? 'Mina doble' : RAMAS[q.tipo]?.[q.rama]?.nombre || EDIFICIOS[q.tipo].nombre);
/** Qué se gana si se paga ahora ese círculo. */
export function explica(q, p) {
  const e = EDIFICIOS[q.tipo], n = q.nivel, roto = q.estado === DE_PAD.ROTO, reserva = p.def.reserva;
  switch (q.tipo) {
    case T.GRANJA: return n ? `${min(e, n - 1)} → ${min(e, n)} comida por minuto` : `${min(e, 0)} comida por minuto, para contratar y entrenar`;
    case T.MINA: { const r = reserva ? ` · +${reserva[n] * e.produce * q.rica} de filón` : ''; return (n ? `${min(e, n - 1, q.rica)} → ${min(e, n, q.rica)} oro por minuto` : `${min(e, 0, q.rica)} oro por minuto`) + r; }
    case T.TORRE: { if (p.faltaRama(q)) return 'Elige su especialidad: ya no se podrá cambiar'; const d = (k) => { const f = p.torreDe(q, k + 1); return Math.round(f.dano / f.cada); }; return n ? `Daño ${d(n - 1)} → ${d(n)} por segundo` : `Daño ${d(0)} por segundo`; }
    case T.BARRERA: { if (!roto && p.faltaRama(q)) return 'Elige de qué tipo es: ya no se podrá cambiar'; const h = (k) => p.vidaBarrera({ nivel: k, rama: q.rama }); return roto ? `Vuelve con ${h(n)} de vida` : n ? `Aguanta ${h(n)} → ${h(n + 1)}. Los que la golpean reciben más daño` : `Los frena (${e.hp[0]} de vida) y los que la golpean reciben más daño`; }
    case T.CHOZA: return p.trabajadores.length < p.def.topeTrabajadores ? 'Recoge, ayuda a construir y repara' : p.est.cuadrilla < CUADRILLA.costos.length ? `Más rápidos y cargan un bulto más (${p.est.cuadrilla}/${CUADRILLA.costos.length})` : `${FESTIN.dura} s: trabajan y las torres disparan más rápido`;
    default: { const h = (k) => Math.round(val(CASTILLO.hp, k + 1, 1.22)), j = (k) => Math.round(val(CASTILLO.danoJugador, k + 1, 1.18)); return `${n ? '' : 'Consigue el METEORO (Q) · '}Vida ${h(n)} → ${h(n + 1)} · Chispa pega ${j(n)} → ${j(n + 1)}`; }
  }
}
/** Los primeros pasos del nivel 1. */
const PASOS = [[T.GRANJA, 1, 'Párate un momento en el círculo para construir una granja: da comida'], [T.CHOZA, 1, 'Recluta un trabajador con comida: recogerá los recursos por ti'], [T.TORRE, 1, 'Levanta una torre junto al camino'], [T.MINA, 1, 'Construye una mina: da oro sin parar y paga todo lo demás'], [T.MINA, 2, 'Haz también la segunda mina: con una sola no llega']];
const PASOS_VIAJE = [[T.CHOZA, 1, 'Párate un momento en el círculo para reclutar a un trabajador: recogerá los recursos por ti'], [T.TORRE, 1, 'Levanta una torre junto al camino'], [T.MINA, 1, 'Construye una mina: da oro sin parar y paga todo lo demás'], [T.MINA, 2, 'Haz también la segunda mina: con una sola no llega']];
export function guia(p) {
  const viaje = p.def.viaje === 1; if ((p.est.indice && !viaje) || p.est.oleada > 1 || p.est.fase === FASE.PERDIDO) return null;
  for (const [tipo, cuantos, texto] of viaje ? PASOS_VIAJE : PASOS) { if (tipo === T.MINA && p.est.cerradas > 0) continue; if (tipo === T.CHOZA && p.trabajadores.length) continue; const L = de(p, tipo); if (L.filter((q) => q.nivel).length < cuantos) return { id: 'guia', pad: L.find((q) => !q.nivel), texto }; } return null;
}
/** Lo que más falta hace ahora, de más a menos urgente: { id, texto, pad? }. */
export function* consejos(p) {
  const e = p.est, minas = de(p, T.MINA), hechas = minas.filter((q) => q.nivel), torres = de(p, T.TORRE), roban = p.enemigos.some((m) => m.estado === 'ROBA'), espera = e.fase === FASE.ESPERA, barata = (L) => L.filter((q) => p.pide(q)?.moneda === 'oro' && p.pide(q).costo <= e.oro).sort((a, b) => p.pide(a).costo - p.pide(b).costo)[0];
  if (roban) { const m = p.enemigos.find((q) => q.estado === 'ROBA'); yield { id: 'roban', texto: '¡Una urraca te roba oro! Si la derribas, lo suelta', pad: { x: m.x, z: m.z } }; }
  const E = e.estrella; if (E) {
    const robada = p.pads.find((q) => q.robada > 0); if (robada) yield { id: 'robada', texto: 'Ponte junto a la torre robada para recuperarla', pad: robada }; if (E.en === 'LADRON') yield { id: 'ladron', texto: '¡Se llevan la estrella! Derriba al ladrón', pad: p.estrella.sitio() }; if (E.en === 'CAIDA') yield { id: 'caida', texto: 'La estrella está en el suelo: recógela', pad: p.estrella.sitio() };
    const nido = p.enemigos.find((m) => m.tipo === 'NIDO' && m.estado !== 'MUERE'); if (nido) yield { id: 'nido', texto: 'Rompe los nidos: sacan tropa y curan a la Colmena', pad: nido };
    if (E.en === 'REFUGIO' && E.espera <= 0 && espera && e.oleada >= 1 && (hechas.length || torres.some((q) => q.nivel))) yield { id: 'estrella', texto: 'Coge la estrella del refugio y ponla en una mina (doble de oro) o en una torre (pega más)', pad: p.castillo };
    if (e.oleada >= 3) for (const q of p.pads) { const R = p.fusiones.deEste(q)[0]; if (R && e.oro >= R.costo * 1.3) { yield { id: 'fundir', texto: `Puedes fundir: ${RECETAS[R.receta].nombre}. ${RECETAS[R.receta].texto}`, pad: q }; break; } }
  }
  const paran = p.trabajadores.filter((w) => w.estado === 'LIBRE'), dan = p.pads.some((q) => EDIFICIOS[q.tipo].da && q.nivel && !q.seca); if (paran.length && paran.length === p.trabajadores.length && !dan && e.t > PUESTO.aviso && !e.cerradas) yield { id: 'ociosos', texto: hechas.length ? 'Tus trabajadores no tienen qué recoger: el filón se acabó. Mejora esa mina, abre otra o haz una granja' : 'Tus trabajadores no tienen qué recoger: construye una mina o una granja', pad: barata([...minas, ...de(p, T.GRANJA)]) };
  const llena = p.pads.find((q) => q.tipo === T.MINA && q.pila >= EDIFICIOS.MINA.tope); if (llena) yield { id: 'llena', texto: p.trabajadores.length < 3 ? 'Una mina está llena y parada: pasa a recoger o contrata a alguien más' : 'Una mina está llena y parada: pasa a recoger', pad: llena };
  if (p.def.reserva && !e.sinFin && hechas.some((q) => q.queda < 15)) yield { id: 'seca', texto: 'Un filón se acaba: mejora esa mina o abre otra', pad: hechas.find((q) => q.queda < 15) };
  if (espera && !e.oleada && p.def.viaje === 2) yield { id: 'frentes', texto: 'Aquí vienen por dos caminos: mira por dónde llegan más y reparte las torres' };
  const nuevos = espera ? p.proxima().nuevos.filter((t) => ENEMIGOS[t].pista) : []; if (nuevos.length) yield { id: 'nuevo' + nuevos[0], texto: `Vienen ${ENEMIGOS[nuevos[0]].plural}: ${ENEMIGOS[nuevos[0]].pista}${ENEMIGOS[nuevos[0]].contra ? `. Contra eso: ${ENEMIGOS[nuevos[0]].contra}` : ''}` };
  if (p.def.flanco && e.oleada >= p.def.flanco.desde - 2 && e.oleada < p.def.flanco.desde + 1) { const t = torres.filter((q) => !q.nivel || q.nivel < 2).sort((a, b) => a.ex - b.ex)[0]; if (t && t.ex < -2) yield { id: 'flanco', texto: `Desde la oleada ${p.def.flanco.desde} vienen también por la izquierda: protégela`, pad: t }; }
  if (e.oleada >= 2 && hechas.length < 2 && !e.cerradas) yield { id: 'segunda', texto: hechas.length ? 'Con una sola mina el oro no alcanza para las últimas oleadas' : 'Sin minas el oro no alcanza: haz una cuanto antes', pad: minas.find((q) => !q.nivel) };
  if (!p.def.reserva && e.oleada >= 3 && suma(hechas.map((q) => q.nivel)) < Math.min(6, e.oleada + 1)) { const q = barata(hechas); if (q) yield { id: 'minas', texto: 'Sube las minas: cada mejora se paga sola en un minuto o dos', pad: q }; }
  if (e.oleada >= 3 && !p.castillo.nivel && e.oro >= 80) yield { id: 'refugio', texto: 'Mejora el refugio: consigues el meteoro (Q) y Chispa pega más', pad: de(p, T.CASTILLO)[0] };
  if (e.oleada >= 2 && e.oro > 160 + e.oleada * 40) { const q = barata(torres); if (q) yield { id: 'parado', texto: 'Tienes oro parado: una torre mejor vale más que dos flojas', pad: q }; }
  if (e.oleada >= 2 && e.pulso <= 0 && p.enemigos.filter((m) => m.estado !== 'MUERE' && Math.hypot(m.x - p.jugador.x, m.z - p.jugador.z) < 4).length >= 4) yield { id: 'pulso', texto: 'Usa el pulso (E): golpea, empuja y aturde a los que tienes cerca' };
  if (p.castillo.nivel && e.meteoro <= 0 && p.enemigos.filter((m) => m.estado !== 'MUERE' && Math.hypot(m.x - p.jugador.x, m.z - p.jugador.z) < METEORO.busca).length >= 8) yield { id: 'meteoro', texto: 'Llama al meteoro (Q): cae donde más juntos están' };
}
export const consejo = (p, vale = () => true) => { for (const q of consejos(p)) if (vale(q.id)) return q; return null; };
const plural = (t, n) => `${n} ${(n === 1 ? ENEMIGOS[t].nombre : ENEMIGOS[t].plural).toLowerCase()}`;
/** De qué lado sale cada camino, en palabras. */
export const ladoDe = (L) => { const a = L[0]; return Math.abs(a.x) > Math.abs(a.z) * 1.15 ? (a.x < 0 ? 'izquierda' : 'derecha') : a.z > 0 ? 'abajo' : a.x < -8 ? 'arriba a la izquierda' : a.x > 8 ? 'arriba a la derecha' : 'arriba'; };
/** La próxima oleada: { que: [[tipo, texto, nuevo]], por, estilo }. */
export function anuncio(p) {
  const q = p.proxima(), orden = Object.keys(ENEMIGOS).filter((t) => q.tipos[t]), caminos = q.caminos.map((n, i) => [n, i]).filter(([n]) => n);
  return { n: q.n, mutaciones: q.mutaciones.map((k) => MUTACION[k]), estilo: ESTILO[q.estilo]?.nombre || (p.bando && LLEGADAS[q.estilo] ? LLEGADAS[q.estilo].nombre : ''), que: orden.map((t) => [t, plural(t, q.tipos[t]), q.nuevos.includes(t)]), por: p.rutas.length > 1 ? 'Por ' + caminos.map(([n, i]) => `${ladoDe(p.rutas[i])}${caminos.length > 1 ? ` (${n})` : ''}`).join(' y ') : '' };
}
const PARTES = [['TORRE', 'Torres', '#5b8cff'], ['MINA', 'Minas', '#ffc93c'], ['CASTILLO', 'Refugio', '#b48cff'], ['BARRERA', 'Barreras', '#ff8a4c'], ['REHACER', 'Rehacer', '#c2410f'], ['GRANJA', 'Granjas', '#58d68d']];
/** El parte de la partida: { ritmo, reparto: [[nombre, %, color]], motivos: [texto] }. */
export function parte(p) {
  const e = p.est, gasto = suma(e.fue), reparto = PARTES.map(([k, n, c]) => [n, gasto ? Math.round(100 * e.fue[k] / gasto) : 0, c]).filter((q) => q[1] > 0), ritmo = Math.round(suma(e.vino) * 60 / Math.max(30, e.t)), nv = (t) => de(p, t).map((q) => q.nivel), tope = Math.min(...nv(T.TORRE)) >= 4, motivos = [], pc = (...k) => (gasto ? 100 * k.reduce((a, q) => a + e.fue[q], 0) / gasto : 0);
  if (!gasto) return { ritmo, reparto, motivos: ['No llegaste a construir nada. Párate un momento en un círculo y empezará la obra.'] };
  const minas = nv(T.MINA).filter(Boolean); if (!nv(T.MINA).length) { /* nivel sin minas */ } else if (minas.length < 2) motivos.push(`Tenías ${minas.length ? 'una sola mina' : 'cero minas'}. Son las que pagan todo lo demás: haz las dos pronto.`); else if (!p.def.reserva && suma(minas) < Math.min(7, e.oleada + 1)) motivos.push(`Tus minas sumaban solo ${suma(minas)} niveles. Súbelas a la vez que las torres.`);
  const freno = pc('BARRERA', 'REHACER'); if (freno > 25 && !tope) motivos.push(`El ${Math.round(freno)} % del oro se fue en barreras. Frenan, pero sin torres fuertes detrás no bastan.`); if (pc('GRANJA') > 22) motivos.push(`El ${Math.round(pc('GRANJA'))} % del oro se fue en granjas. Con una basta al principio.`);
  if (e.estrella?.robos > 1) motivos.push(`Te quitaron la estrella ${e.estrella.robos} veces. Si van a por ella, ponla cerca de tus torres o déjala en el refugio.`); if (p.escenario?.jefe && e.oleada >= p.totalOleadas()) motivos.push(`Caíste ante ${nombreJefe(p.escenario.jefe, p.est.indice)}. ${CONSEJO_JEFE[p.escenario.jefe]}.`); if (p.escenario?.elegida && e.oleada <= 2) motivos.push(`Elegiste «${OFERTAS[p.escenario.elegida].nombre}»: ${OFERTAS[p.escenario.elegida].pide.toLowerCase()}. Prueba la otra oferta con «Repetir condiciones».`);
  if (e.sinFin) motivos.push(`Llegaste a la oleada ${e.oleada} con ${Math.round(p.fuerzaDe(e.oleada) / p.fuerzaDe(p.totalOleadas()) * 10) / 10} veces la fuerza de la última del nivel.`); if (e.oro > 1500) motivos.push(`Te quedaron ${Math.round(e.oro)} de oro sin gastar.${e.sinFin ? ' En el modo sin fin torres, barreras y refugio no tienen tope.' : ''}`);
  { const L = de(p, T.TORRE).map((q) => q.rama).filter(Boolean); if (L.length > 2 && new Set(L).size === 1) motivos.push(`Todas tus torres eran de ${RAMAS.TORRE[L[0]].nombre.toLowerCase()}. Mézclalas: cada una es floja contra algunos enemigos.`); }
  if (p.rutas.length > 1) { const tot = suma(e.golpes), i = e.golpes.indexOf(Math.max(...e.golpes)); if (tot && e.golpes[i] / tot > 0.65) motivos.push(`La mayor parte del daño entró por ${ladoDe(p.rutas[i])}. ${tope ? 'Pon ahí barreras: quien se para recibe más daño.' : 'Refuerza ese lado.'}`); }
  if (e.oleada >= 5 && Math.max(...nv(T.TORRE)) < 4) motivos.push('Ninguna torre pasó de nivel 3. Una torre de nivel 5 pega más que nueve de nivel 1.'); if (e.robado > 80) motivos.push(`Las urracas se llevaron ${Math.round(e.robado)} de oro. Si las derribas, lo sueltan.`);
  if (e.oleada >= 5 && !p.castillo.nivel) motivos.push('No mejoraste el refugio: da vida y también sube el daño de Chispa.'); if (e.pulsos < e.oleada) motivos.push('Casi no usaste el pulso. Se recarga en 14 segundos: úsalo cuando se te junten.');
  if (!motivos.length) motivos.push('Ibas bien. Prueba a volver un par de oleadas atrás y a guardar oro para reforzar el lado por donde entran.'); return { ritmo, reparto, motivos: motivos.slice(0, 3) };
}
