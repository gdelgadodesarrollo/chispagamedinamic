// La pestaña del Salón: quién juega en este aparato, las tablas y las partidas que se pueden volver a ver.
import { DIFICULTAD } from './niveles.js';
import { TODOS, rotulo } from './viaje.js';
import { CATEGORIAS, clasificar } from './salon.js';
import { AVATARES } from './memoria.js';
import { MODO, OFERTAS } from './escenarios.js';
const $ = (id) => document.getElementById(id), el = (tag, clase = '', texto = '') => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; };
export const cara = (q) => { const e = el('i', 'cara', (q?.alias || '?').slice(0, 1).toUpperCase()); e.style.background = AVATARES[q?.avatar] || '#8f8bd0'; return e; };
const NOMBRE_MODO = { [MODO.VIAJE]: 'Normal', [MODO.RELAMPAGO]: 'Relámpago', [MODO.JEFE]: 'Reto de jefe' };
/** `hacer`: { ver(id), repetir(resultado), cambio(), enLinea(caja, filtros) }. */
export function crearSalon({ memoria, hacer }) {
  let cat = 'ESTRATEGA', nivel = null, modo = MODO.VIAJE, sin = false, nuevo = false, avatar = 'ESTRELLA', donde = 'LOCAL';
  function perfiles() {
    const caja = $('s-perfiles'); caja.textContent = ''; for (const q of memoria().perfiles()) { const b = el('button', q.id === memoria().quien() ? 'perfil si' : 'perfil'); b.append(cara(q), document.createTextNode(q.alias)); b.dataset.perfil = q.id; b.onclick = () => { memoria().entrar(q.id); hacer.cambio(); }; caja.append(b); }
    const mas = el('button', 'perfil', nuevo ? 'Cancelar' : '+ Jugador'); mas.id = 's-nuevo'; mas.onclick = () => { nuevo = !nuevo; dibujar(); }; caja.append(mas); if (!nuevo) return;
    const f = el('form', 'fila'), t = el('input'); t.id = 's-alias'; t.maxLength = 16; t.placeholder = 'Nombre'; t.setAttribute('aria-label', 'Nombre'); f.append(t); for (const k of Object.keys(AVATARES)) { const b = el('button', k === avatar ? 'color si' : 'color'); b.type = 'button'; b.style.background = AVATARES[k]; b.setAttribute('aria-label', k.toLowerCase()); b.onclick = () => { avatar = k; for (const x of f.querySelectorAll('.color')) x.classList.toggle('si', x === b); }; f.append(b); } const ok = el('button', 'grande', 'Crear'); ok.type = 'submit'; f.append(ok); f.onsubmit = (ev) => { ev.preventDefault(); if (!memoria().crearPerfil(t.value, avatar)) return t.focus(); nuevo = false; hacer.cambio(); }; caja.append(f); if (!matchMedia('(pointer:coarse)').matches) setTimeout(() => t.focus(), 0);
  }
  function tabla() {
    const C = CATEGORIAS[cat], M = memoria(), dif = M.dificultad(), caja = $('s-tabla'), P = Object.fromEntries(M.perfiles().map((q) => [q.id, q])); caja.textContent = ''; $('s-texto').textContent = C.texto + '.'; if (donde !== 'LOCAL') return hacer.enLinea(caja, { cat, nivel: C.sinFin ? null : nivel, dificultad: dif, donde });
    const L = clasificar(M.resultados(), cat, { nivel: C.sinFin ? null : nivel, dificultad: dif, modo: C.sinFin ? null : modo, sinAyudas: sin }); if (!L.length) { caja.append(el('p', 'sub', `Todavía no hay marcas aquí en ${DIFICULTAD[dif].nombre}. Juega una partida entera, sin volver atrás.`)); return; }
    const t = el('table'), h = el('tr'); for (const x of ['', 'Jugador', 'Marca', 'Partida', '']) h.append(el('th', '', x)); t.append(h); for (const r of L.slice(0, 10)) { const f = el('tr'), quien = el('td'), nom = P[r.perfil] || { alias: 'Borrado' }; quien.append(cara(nom), document.createTextNode(' ' + nom.alias)); const pide = el('td'); if (M.repeticion(r.id)) { const b = el('button', 'otro mini', 'Ver'); b.onclick = () => hacer.ver(r.id); pide.append(b); } if (r.escenario) { const b = el('button', 'otro mini', 'Repetir'); b.title = 'Jugar con las mismas condiciones'; b.onclick = () => hacer.repetir(r); pide.append(b); } f.append(el('td', 'puesto', `${r.puesto}.º`), quien, el('td', '', C.valor(r.marca)), el('td', '', `${TODOS[r.nivel - 1] ? rotulo(TODOS[r.nivel - 1]) : r.nivel}${r.oferta ? ` · ${OFERTAS[r.oferta]?.nombre || ''}` : ''}${r.marca.ayudas.length ? ' · con Taller' : ''} · ${new Date(r.dia).toLocaleDateString('es')}`), pide); t.append(f); } caja.append(t);
  }
  function dibujar(elegido) {
    if (elegido != null) nivel = elegido + 1; perfiles(); const cats = $('s-cats'); cats.textContent = ''; for (const [k, C] of Object.entries(CATEGORIAS)) { const b = el('button', k === cat ? 'si' : '', C.nombre); b.dataset.cat = k; b.onclick = () => { cat = k; dibujar(); }; cats.append(b); }
    const s = $('s-nivel'); if (!s.options.length) { TODOS.forEach((d, i) => { const o = el('option', '', `${rotulo(d)}: ${d.nombre}`); o.value = i + 1; s.append(o); }); s.onchange = () => { nivel = +s.value; tabla(); }; const m = $('s-modo'); for (const [k, n] of Object.entries(NOMBRE_MODO)) { const o = el('option', '', n); o.value = k; m.append(o); } m.onchange = () => { modo = m.value; tabla(); }; $('s-sin').onchange = (ev) => { sin = ev.target.checked; tabla(); }; $('s-donde').onchange = (ev) => { donde = ev.target.value; tabla(); }; } s.value = nivel; s.disabled = !!CATEGORIAS[cat].sinFin; $('s-modo').disabled = !!CATEGORIAS[cat].sinFin || !!CATEGORIAS[cat].modo; tabla();
  }
  return { dibujar, categoria(k) { cat = k; } };
}
