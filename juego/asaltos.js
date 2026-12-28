// Las formas de atacar que no son «oleada, pausa, oleada»: invasión continua, cacería y conquista. Reglas puras; si el escenario no trae asalto, nada de esto existe.
import { ENEMIGOS } from './niveles.js';
export const ASALTOS = Object.freeze({
  INVASION: { nombre: 'Invasión continua', icono: '🌊', texto: 'No hay pausas: la tropa no deja de llegar. Si limpias rápido, la siguiente se adelanta', haz: 'Construye mientras peleas', cada: 26, fuerza: 0.88 },
  CACERIA: { nombre: 'Cacería', icono: '🏹', texto: 'El jefe viene desde la segunda oleada, huye herido y vuelve hasta que caiga', haz: 'Guarda el meteoro para él', desde: 2, fuerza: 1.1 },
  CONQUISTA: { nombre: 'Conquista', icono: '🚩', texto: 'Tres estandartes acortan su camino. Tus torres no los tocan: sal con Chispa y derríbalos para ganar', haz: 'Ve a por el que brilla', sitios: [0.5, 0.3, 0.1], abre: [1, 2, 4], aguante: [1.6, 2.2, 3], fuerza: 0.82 },
});
/** Qué trae cada nivel la primera vez. */
export const ASALTO_DE = Object.freeze({ 4: 'INVASION', 6: 'CACERIA', 8: 'CONQUISTA', 11: 'INVASION', 12: 'CACERIA', 13: 'CONQUISTA', 16: 'CACERIA', 17: 'INVASION', 19: 'CONQUISTA' });
export const asaltoDe = (n) => (n <= 20 ? ASALTO_DE[n] : n % 5 ? ['INVASION', null, 'CACERIA', 'CONQUISTA'][(n % 5 - 1 + Math.floor(n / 5)) % 4] : null) || null;
/** A quién se puede perseguir: los que son uno solo y no se desmontan. */
const PRESAS = ['JEFE', 'COLECCIONISTA', 'ESPEJO', 'DEVORAMUNDOS', 'RELOJERO', 'MERCADER', 'VERDUGO', 'ARANA'];
export const asaltoPara = (k, jefe) => (k === 'CACERIA' && !PRESAS.includes(jefe) ? 'INVASION' : k || null);
export function crearAsalto(W, { k, total }) {
  const A = ASALTOS[k], { est, enemigos, rutas, largo, avisar } = W, ultima = () => total(), vivo = (m) => m.estado !== 'MUERE';
  est.asalto = { k, prox: A.cada || 0, vida: 1, caidos: 0, hay: 0 };
  const banderas = () => enemigos.filter((m) => m.bandera && vivo(m));
  return {
    k, fuerza: A.fuerza, banderas,
    /** Cambia quién sale: en la cacería, el jefe está en todas desde la segunda. */
    filas(n, L) { if (k !== 'CACERIA' || n > ultima()) return L; const jefe = W.jefe; let R = L.filter((q) => !ENEMIGOS[q.tipo].jefe); if (n >= A.desde) { R = [...R, { t: 4, tipo: jefe, ruta: n % W.def.rutas.length, caza: true }].sort((a, b) => a.t - b.t); } return R; },
    /** Al salir uno: el perseguido trae las heridas de antes; con estandartes en pie, la tropa sale desde el más adelantado. */
    sale(m, q) { if (q.caza) { m.caza = true; m.hp = m.maxHp * est.asalto.vida; } if (k === 'CONQUISTA' && !m.bandera) { const b = banderas().filter((o) => o.ruta === m.ruta).sort((x, y) => y.s - x.s)[0]; if (b) { m.s = b.s; const p = W.enRuta(m.ruta, m.s); m.x = p.x; m.z = p.z; } } },
    plantar() { if (k !== 'CONQUISTA') return; A.sitios.forEach((f, i) => { const ruta = i % rutas.length, m = W.sale('ESTANDARTE', ruta, 2), s = largo[ruta] * f, p = W.enRuta(ruta, s), libre = (o) => Math.min(...W.pads.map((q) => Math.min(W.lejos(q, { x: p.x + p.tz * o, z: p.z - p.tx * o }), W.lejos({ x: q.ex, z: q.ez }, { x: p.x + p.tz * o, z: p.z - p.tx * o })))), l = libre(1.8) >= libre(-1.8) ? 1.8 : -1.8; Object.assign(m, { bandera: true, fijo: true, libre: true, cual: i, s, x: p.x + p.tz * l, z: p.z - p.tx * l, hp: m.hp * A.aguante[i], maxHp: m.maxHp * A.aguante[i] }); }); est.asalto.hay = A.sitios.length; avisar('BANDERAS', {}); },
    abierta: (m) => m.cual === est.asalto.caidos && est.oleada >= A.abre[m.cual],
    /** Lo que de verdad le entra a un estandarte. */
    recibe(m, dano, de) { return !m.bandera ? dano : de === 'TORRE' || de === 'FUEGO' || de === 'VENENO' || !this.abierta(m) ? 0 : dano; },
    cae(m) { if (m.bandera) { est.asalto.caidos++; W.ganar('oro', 60, m.x, m.z, 'PREMIO'); avisar('CAE_BANDERA', { x: m.x, z: m.z, quedan: A.sitios.length - est.asalto.caidos }); } },
    /** ¿Se escapa el perseguido? En la última oleada ya no. */
    huye(m) { if (!m.caza || est.oleada >= ultima()) return false; const tope = 1 - (est.oleada - A.desde + 1) / (ultima() - A.desde + 1); if (m.hp > m.maxHp * tope) return false; est.asalto.vida = Math.max(0.05, tope); m.hp = 0; m.estado = 'MUERE'; m.escapa = true; W.ganar('oro', 40, m.x, m.z, 'PREMIO'); avisar('HUYE_JEFE', { x: m.x, z: m.z, que: m.tipo, vida: est.asalto.vida }); return true; },
    /** Lo que cuenta para dar por limpia la oleada. */
    quedan: () => enemigos.some((m) => !m.bandera),
    /** La invasión no espera: sigue a la hora, o antes si ya no queda nadie. */
    sigue: (vacio) => k === 'INVASION' && est.oleada < ultima() && (est.reloj >= est.asalto.prox || vacio), apunta() { est.asalto.prox = est.reloj + (A.cada || 0); },
    gana: () => (k === 'CONQUISTA' ? est.asalto.caidos >= A.sitios.length : est.oleada >= ultima()),
  };
}
