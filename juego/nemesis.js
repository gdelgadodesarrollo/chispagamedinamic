// Némesis: la cabeza del enemigo. Mira cómo te defiendes, prueba tácticas, apunta cuáles te hacen daño y las repite… hasta que aprendes a pararlas.
// Juega limpio: no cambia cuánta vida trae la oleada, solo quién viene y por dónde; decide con lo que ya has hecho, nunca con lo que harás; y siempre avisa.
import * as MT from '../motor/comun/mates.js';
import { ENEMIGOS, TIPO } from './niveles.js';
import { CIVILIZACIONES } from './civilizaciones.js';
export const NEMESIS = Object.freeze({ parte: { NORMAL: 0.3, DIFICIL: 0.4, PESADILLA: 0.5, INFIERNO: 0.7 }, final: 0.6, situacion: 0.9, memoria: 1.1, curiosa: 0.35, azar: 0.15, repite: 0.6, recuerda: 6, estudia: 40, sabeMax: 14, tandaS: 9 });
/** `mira`: de 0 a 1, cuánto pide la situación esa táctica. `manda`: la unidad que trae, o cómo recoloca a la tropa. */
export const TACTICAS = Object.freeze({
  FLANCO: { nombre: 'Flanqueo', icono: '↪️', rutas: 2, haz: 'Refuerza el camino más flojo', dice: 'Por ahí no me esperabas', mira: (o) => 1 - o.floja, manda: 'FLANCO' },
  SENUELO: { nombre: 'Señuelo', icono: '🎭', rutas: 2, haz: 'No corras detrás de los primeros: el golpe viene por el otro lado', dice: 'Corre, corre detrás de ellos', mira: (o) => 0.75 - o.encasa * 0.7, manda: 'SENUELO' },
  TUNEL: { nombre: 'Túneles', icono: '🕳️', desde: 6, haz: 'Defiende también cerca del refugio', dice: 'Bonito muro. Paso por debajo', mira: (o) => o.muros * 2, manda: 'LOMBRIZ' },
  ALAS: { nombre: 'Por el aire', icono: '🦅', desde: 4, haz: 'Rayo, arpón o Chispa', dice: 'Tus muros no llegan al cielo', mira: (o) => o.muros * 1.3 + o.canon * 0.7, manda: 'VOLADOR' },
  SOMBRAS: { nombre: 'Emboscada', icono: '🌑', desde: 6, haz: 'Sal con Chispa a descubrirlas', dice: 'Quédate en casita, que ya voy yo', mira: (o) => o.encasa * 1.3, manda: 'SOMBRA' },
  SAQUEO: { nombre: 'Saqueo', icono: '💰', desde: 3, minas: 1, haz: 'Gasta el oro y vigila las minas', dice: 'Tanto oro ahí quieto… qué tentación', mira: (o) => Math.min(1, o.oro / 320), manda: 'LADRON' },
  TELARANA: { nombre: 'Telarañas', icono: '🕸️', desde: 3, haz: 'Pasa junto a la torre para limpiarla', dice: 'Todo lo confías a una torre', mira: (o) => o.estrella, manda: 'TEJEDOR' },
  BATERIA: { nombre: 'Artillería', icono: '💥', desde: 5, haz: 'Sal a por los cañoneros', dice: 'No necesito acercarme', mira: (o) => o.torres * 1.1, manda: 'ARTILLERO' },
  MAREA: { nombre: 'Marea', icono: '🌊', desde: 2, haz: 'Daño en grupo: cañón, meteoro o pulso', dice: 'A ver a cuántos puedes contar', mira: (o) => o.sueltas, manda: 'CRIA' },
  CORAZA: { nombre: 'Corazas', icono: '🛡️', desde: 4, haz: 'El pulso las abre; rayo o perforante', dice: 'Tus balas me hacen cosquillas', mira: (o) => 1 - o.rompe * 1.4, manda: 'LAPA' },
  PETARDOS: { nombre: 'Triquitraques', icono: '🧨', desde: 4, haz: 'Derríbalos lejos de la barrera', dice: '¡Que empiece la fiesta!', mira: (o) => o.muros * 1.5, manda: 'BOMBA' },
});
const T = TIPO, pesa = (t) => ENEMIGOS[t].peso || ENEMIGOS[t].hp + (ENEMIGOS[t].escudo || 0) * 0.5, tope1 = (x) => Math.max(0, Math.min(1, x));
export function crearMente(W, { escenario, plan, semilla, indice, total }) {
  const { est, pads, rutas, avisar, castillo } = W, sabe = escenario.mente.sabe || {}, posibles = Object.keys(TACTICAS).filter((k) => { const Q = TACTICAS[k]; return W.def.rutas.length >= (Q.rutas || 1) && (W.def.viaje || 99) >= (Q.desde || 0) && (!Q.minas || pads.some((p) => p.tipo === T.MINA)) && Q.manda !== CIVILIZACIONES[escenario.bando].raso; });
  est.mente ??= { pruebas: {}, ultima: null, orden: null, viva: null, hechos: [], antes: { robado: 0 }, rotas: 0 };
  /** Lo que se ve desde fuera, en números de 0 a 1. */
  function mirar() {
    const L = pads.filter((p) => p.nivel && !p.prestada), Q = L.filter((p) => p.tipo === T.TORRE), n = Q.length || 1, gasto = Math.max(1, est.fue.TORRE + est.fue.BARRERA + est.fue.MINA + est.fue.GRANJA + est.fue.CASTILLO), de = (...r) => Q.filter((p) => r.includes(p.rama)).length / n, defensa = W.def.rutas.map((_, r) => { let v = 1; for (const p of Q) { const f = W.torreDe(p), pasos = rutas[r].filter((u) => MT.hypot(u.x - p.ex, u.z - p.ez) < f.alcance).length; v += f.dano / f.cada * pasos; } for (const p of L) if (p.tipo === T.BARRERA && p.cruces[r] != null) v += p.maxHp * 0.6; return v; }), niveles = Q.map((p) => p.nivel), media = niveles.reduce((a, b) => a + b, 0) / n;
    return { defensa, floja: Math.min(...defensa) / Math.max(...defensa), muros: tope1(est.fue.BARRERA / gasto * 2), torres: tope1(est.fue.TORRE / gasto), encasa: est.t ? tope1(est.casa / est.t) : 0, oro: est.oro, estrella: Q.length ? tope1((Math.max(...niveles) - media) / 1.6 + (Q.length < 3 ? 0.4 : 0)) : 0, canon: de('CANON', 'MORTERO', 'SISMO'), sueltas: tope1(1 - de('CANON', 'MORTERO', 'RAYO', 'SISMO') * 1.5), rompe: de('RAYO', 'VENENO', 'PERFORA') };
  }
  /** Lo que recuerda de una táctica: [veces, nota media], sumando otras partidas y esta. */
  function recuerdo(k) { const [a, x] = sabe[k] || [0, 0], [b, y] = est.mente.pruebas[k] || [0, 0], A = Math.min(NEMESIS.recuerda, a), n = A + b * 2; return [n, n ? (A * x + b * 2 * y) / n : 0.25]; }
  function pensar(n) {
    const M = est.mente, base = plan[n - 1]; M.orden = null; if (!base || n > total() || est.sinFin) return; const o = mirar(), azar = MT.crearAzar(MT.semillaDe(semilla, indice, 'mente' + n)); let mejor = null, nota = -9;
    for (const k of posibles) { const [veces, bien] = recuerdo(k), v = tope1(TACTICAS[k].mira(o)) * NEMESIS.situacion + bien * NEMESIS.memoria + NEMESIS.curiosa * Math.sqrt(1 / (1 + veces)) + azar() * NEMESIS.azar - (M.ultima === k ? NEMESIS.repite : 0); if (v > nota) { nota = v; mejor = k; } } if (!mejor) return;
    const parte = NEMESIS.parte[est.dificultad] * (n === total() ? NEMESIS.final : 1), floja = o.defensa.indexOf(Math.min(...o.defensa)), fuerte = o.defensa.indexOf(Math.max(...o.defensa)); M.orden = { n, k: mejor, ruta: floja, plan: { ...base, grupos: mover(base.grupos, TACTICAS[mejor].manda, parte, floja, fuerte) } }; avisar('NEMESIS', { k: mejor, n });
  }
  const fijo = (g) => ENEMIGOS[g[0]].jefe || g[0] === 'LADRON' || g[0] === 'GIGANTE';
  /** La misma vida, repartida de otra forma. */
  function mover(grupos, manda, parte, floja, fuerte) {
    const L = grupos.map((g) => [...g]); if (manda === 'FLANCO' || manda === 'SENUELO') return L.flatMap((g) => { if (fijo(g)) return [g]; const [tipo, c, cada, desde = 0] = g, raso = ENEMIGOS[tipo].como === 'SOLDADO' || tipo === 'SOLDADO'; if (manda === 'SENUELO') return raso ? [[tipo, c, cada, desde, fuerte]] : [[tipo, c, cada, desde + NEMESIS.tandaS, floja]]; const va = Math.ceil(c * (0.35 + parte)); return [[tipo, va, cada * c / va, desde, floja], ...(c > va ? [[tipo, c - va, cada * c / (c - va), desde, g[4] ?? -1]] : [])]; });
    let quita = 0, max = 0; const sale = L.map((g) => { if (fijo(g) || g[0] === manda) return g; const c = Math.max(1, Math.round(g[1] * (1 - parte))); quita += (g[1] - c) * pesa(g[0]); max = Math.max(max, g[3] || 0); return [g[0], c, g[2] * g[1] / c, g[3] || 0, g[4] ?? -1]; }), n = Math.max(1, Math.round(quita / pesa(manda))); if (quita > 0) sale.push([manda, n, Math.max(0.3, Math.min(3, 12 / n)), Math.min(5, max + 1), manda === 'CRIA' || manda === 'BOMBA' ? floja : -1]); return sale;
  }
  return {
    alEmpezar(n) { const M = est.mente; M.viva = M.orden?.n === n ? { n, k: M.orden.k } : null; M.antes = { robado: est.robado, rotas: M.rotas }; },
    /** Puntúa lo que acaba de probar y piensa lo siguiente. */
    alAcabar(n, fin = false) { const M = est.mente; if (M.viva) { const nota = +tope1(est.herida / castillo.maxHp * 2.5 + (M.rotas - M.antes.rotas) * 0.12 + Math.max(0, est.robado - M.antes.robado) / 450).toFixed(2), k = M.viva.k, [a, x] = M.pruebas[k] || [0, 0]; M.pruebas[k] = [a + 1, +((x * a + nota) / (a + 1)).toFixed(2)]; M.hechos.push([M.viva.n, k, nota]); M.ultima = k; M.viva = null; } if (!fin) pensar(n + 1); else M.orden = null; },
    alCaer() { const M = est.mente; if (!M.viva) return; const k = M.viva.k, [a, x] = M.pruebas[k] || [0, 0]; M.pruebas[k] = [a + 1, +((x * a + 1) / (a + 1)).toFixed(2)]; M.hechos.push([M.viva.n, k, 1]); M.viva = null; }, rota() { est.mente.rotas++; }, mirar, orden: () => est.mente.orden,
  };
}
/** Las cicatrices: un jefe que ya cayó vuelve distinto. */
export const CICATRICES = Object.freeze({ 1: { nombre: 'con cicatrices', texto: 'corre un poco más', vel: 1.08 }, 2: { nombre: 'con coraza nueva', texto: 'trae un escudo', escudo: 0.12 }, 3: { nombre: 'sediento de revancha', texto: 'corre más y trae escudo', vel: 1.08, escudo: 0.12 } });
const HABITOS = [
  ['HIELO', (r) => ramas(r, 'HIELO'), 0.5, 'Siempre hielo, siempre hielo… Traje cobija.'], ['CANON', (r) => ramas(r, 'CANON'), 0.5, 'Otra vez cañones. Te oigo desde lejos.'], ['RAYO', (r) => ramas(r, 'RAYO'), 0.5, 'Mucho rayo y poca lluvia.'],
  ['encasa', (r) => r.estilo?.encasa || 0, 0.6, 'Nunca sales de casa. Yo toco a la puerta.'], ['sobra', (r) => Math.min(1, (r.estilo?.sobra || 0) / 400), 0.75, 'Guardas el oro como si te lo fueras a llevar.'], ['abreMinas', (r) => r.estilo?.abreMinas || 0, 0.8, 'Primero las minas, ¿verdad? Siempre primero las minas.'], ['muros', (r) => (r.fue ? Math.min(1, r.fue.BARRERA / Math.max(1, r.fue.BARRERA + r.fue.TORRE) * 2) : 0), 0.6, 'Tú pones muros y yo pongo la escalera.'],
];
const ramas = (r, k) => { const L = (r.torres || []).filter((t) => /[A-Z]/.test(t)); return L.length ? L.filter((t) => t.endsWith(k)).length / L.length : 0; };
export const RANGOS = Object.freeze([[0, 'Te observa'], [3, 'Te está estudiando'], [8, 'Te conoce'], [20, 'Te sueña']]), rangoDe = (n) => RANGOS.filter(([k]) => n >= k).at(-1)[1];
/** Lo aprendido de las partidas de este perfil: sale siempre del historial, así que viaja con él y se olvida con él. */
export function estudiar(partidas) {
  const L = partidas.filter((r) => r.estilo && !r.rescate).slice(-NEMESIS.estudia), sabe = {}; for (const r of L) for (const [, k, nota] of r.nemesis || []) if (TACTICAS[k]) { const [a, x] = sabe[k] || [0, 0]; sabe[k] = [a + 1, +(x + (nota - x) * Math.max(1 / (a + 1), 0.25)).toFixed(2)]; } // lo reciente pesa más: si aprendes a pararla, lo nota
  const U = L.slice(-6), habito = U.length < 3 ? null : HABITOS.map(([k, f, min]) => [k, U.reduce((a, r) => a + f(r), 0) / U.length, min]).filter((q) => q[1] >= q[2]).sort((a, b) => b[1] - b[2] - a[1] + a[2])[0]?.[0] || null, jefes = {}; for (const r of L) if (r.jefe) { const q = (jefes[r.jefe] ||= [0, 0]); q[r.gana ? 0 : 1]++; }
  return { v: 1, n: L.length, sabe, habito, jefes };
}
export const fraseDe = (habito) => HABITOS.find((q) => q[0] === habito)?.[3] || null;
/** Mete en el escenario lo que sabe Némesis: qué le funcionó, tu costumbre y si el jefe ya se cruzó contigo. */
export function conMemoria(escenario, partidas) { if (!escenario?.mente) return escenario; const E = estudiar(partidas), [caidas = 0, ganadas = 0] = E.jefes[escenario.jefe] || []; return { ...escenario, mente: { v: 1, n: E.n, sabe: E.sabe, habito: E.habito, ...(escenario.jefe && caidas + ganadas ? { general: { caidas: Math.min(9, caidas), ganadas: Math.min(9, ganadas) } } : {}) } }; }
export const cicatriz = (escenario) => CICATRICES[Math.min(3, escenario?.mente?.general?.caidas || 0)] || null;
/** Lo que te suelta al empezar. */
export function saludo(escenario, nombre) { const M = escenario.mente, G = M?.general; if (!M) return null; if (G?.caidas) return `«Me tumbaste${G.caidas > 1 ? ` ${G.caidas} veces` : ''}, ${nombre}. Vuelvo ${cicatriz(escenario).nombre}.»`; if (G?.ganadas) return `«¿Otra vez tú, ${nombre}? La última te gané yo.»`; const f = fraseDe(M.habito); return f ? `«${f}»` : M.n ? `«Ya vamos ${M.n} partidas, ${nombre}. Voy tomando nota.»` : null; }
/** Lo que se enseña en el expediente. */
export function expediente(partidas) { const E = estudiar(partidas), L = Object.entries(E.sabe).map(([k, [n, nota]]) => ({ k, n, nota, ...TACTICAS[k] })); return { n: E.n, rango: rangoDe(E.n), frase: fraseDe(E.habito), funcionan: L.filter((q) => q.nota >= 0.3).sort((a, b) => b.nota - a.nota).slice(0, 3), dominadas: L.filter((q) => q.nota < 0.12 && q.n > 1).sort((a, b) => b.n - a.n).slice(0, 3) }; }
/** ¿Está bien formado? Lo que llega de fuera pasa por aquí. */
export const menteValida = (m) => m == null || (typeof m === 'object' && m.v === 1 && Number.isInteger(m.n) && m.n >= 0 && m.n <= 400 && typeof m.sabe === 'object' && m.sabe !== null && Object.entries(m.sabe).length <= NEMESIS.sabeMax && Object.entries(m.sabe).every(([k, q]) => Object.hasOwn(TACTICAS, k) && Array.isArray(q) && q.length === 2 && q[0] >= 0 && q[0] <= 400 && q[1] >= 0 && q[1] <= 1) && (m.habito == null || HABITOS.some((q) => q[0] === m.habito)) && (m.general == null || [m.general.caidas, m.general.ganadas].every((x) => Number.isInteger(x) && x >= 0 && x <= 9)));
