// Vitrina: enseña los modelos disponibles sobre el terreno del juego, para elegirlos viéndolos.
import { crearContexto } from '../motor/comun/gl.js';
import { m4 } from '../motor/comun/mat.js';
import { crearModelos } from '../motor/escena/render/modelos.js';
import { colocar, posar } from '../motor/escena/render/glb.js';
import { crearLista } from '../motor/escena/render/piezas.js';
import { crearPincel } from '../motor/escena/render/espacio/fuegos.js';
import { crearMundo } from '../juego/mundo.js';
import { crearChispa, FUENTES_CHISPA } from '../juego/chispa.js';
import TODOS from '../juego/modelos-usados.js';
const lienzo = document.getElementById('lienzo'); lienzo.width = innerWidth; lienzo.height = innerHeight;
const gl = crearContexto(lienzo, { preserveDrawingBuffer: true }), nombres = Object.keys(TODOS).filter((n) => n !== 'paneles'), modelos = crearModelos({ traer: async (n) => ({ default: TODOS[n] }) });
const t0 = performance.now(), mundo = await_(); let ch;
async function await_() { const m = await crearMundo(gl, modelos, nombres, { otras: [FUENTES_CHISPA] }); await m.poner({ caminos: [[-20, 0, 20, 0, 1.2]], claros: [], plaza: [0, 9, 3] }); ch = crearChispa(gl); window.__ms = Math.round(performance.now() - t0); window.__listo = true; return m; }
window.nombres = nombres; const alto = (m) => { let y0 = 1e9, y1 = -1e9, r = 0; const v = new Float32Array(m.niveles[0].vertices), b = new Uint8Array(m.niveles[0].vertices), h = posar(m, [], colocar(0, 0, 0)).huesos; for (let i = 0; i < v.length; i += 11) { const k = b[i * 4 + 32] * 16, x = h[k] * v[i] + h[k + 4] * v[i + 1] + h[k + 8] * v[i + 2] + h[k + 12], y = h[k + 1] * v[i] + h[k + 5] * v[i + 1] + h[k + 9] * v[i + 2] + h[k + 13], z = h[k + 2] * v[i] + h[k + 6] * v[i + 1] + h[k + 10] * v[i + 2] + h[k + 14]; y0 = Math.min(y0, y); y1 = Math.max(y1, y); r = Math.max(r, Math.hypot(x, z)); } return { y0, y1, r }; };
window.medir = () => Object.fromEntries(nombres.map((n) => { const m = modelos.dame(n), a = alto(m); return [n, [a.y0.toFixed(2), a.y1.toFixed(2), a.r.toFixed(2), m.materiales.map((x) => x.nombre).join('/')].join(' ')]; }));
window.pinta = async (cuales, { columnas = 7, paso = 2.6, dist = 17, pitch = 0.72, tam = 1.9, chispa = true, centro = [0, 0, 0] } = {}) => {
  const M = await mundo; document.querySelectorAll('div').forEach((d) => d.remove());
  const ojo = [centro[0], centro[1] + Math.sin(pitch) * dist, centro[2] + Math.cos(pitch) * dist], vista = m4.mirar(ojo, centro, [0, 1, 0]), proy = m4.perspectiva(0.72, lienzo.width / lienzo.height, 0.1, 400), camara = { ojo, vista, proy, vistaInv: m4.invertir(vista), proyInv: m4.invertir(proy), vp: m4.mul(proy, vista) };
  const copias = cuales.map((n, i) => { const m = modelos.dame(n), a = alto(m), e = tam ? tam / Math.max(a.y1 - a.y0, a.r * 1.5) : 1, x = (i % columnas - (Math.min(columnas, cuales.length) - 1) / 2) * paso, z = (Math.floor(i / columnas) - (Math.ceil(cuales.length / columnas) - 1) / 2) * paso * 1.15; const p = m4.aplicar(camara.vp, [x, 0, z + 1, 1]), d = document.createElement('div'); d.textContent = n; d.style.left = (p[0] / p[3] * 0.5 + 0.5) * innerWidth + 'px'; d.style.top = (0.5 - p[1] / p[3] * 0.5) * innerHeight + 'px'; document.body.append(d); return { modelo: m, nivel: 0, color: (q) => [...q.color, q.emite], ...posar(m, [], colocar(x, -a.y0 * e, z, 0.5, e)) }; });
  const s = { x: 0, z: 9, y: 0, rumbo: 0.4, paso: 1, anda: 0.6, apunta: null }; for (let i = 0; i < 20; i++) ch.animar(s, 0.05, i * 0.05); const pos = ch.pos(s);
  M.dibujar({ camara, t: 1, copias, vivas: crearLista(), bulto: crearLista(), chispa: chispa ? { x: s.x, z: s.z, pos } : null, dibujarChispa: () => ch.dibujar(camara, pos, M.solEnVista(camara)), pincel: crearPincel() }); return gl.getError();
};
