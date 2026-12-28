// Una base al máximo, sin que Chispa recoja nada: ¿dan abasto los trabajadores? Uso: node herramientas/base-llena.mjs [carpeta del juego]
import { pathToFileURL } from 'node:url'; import path from 'node:path'; const raiz = path.resolve(process.argv[2] || 'juego'), { crearPartida } = await import(pathToFileURL(path.join(raiz, 'nucleo.js'))); let mal = 0;
for (let nivel = 0; nivel < 3; nivel++) for (const mejora of [3, 5]) {
  const p = crearPartida(nivel, { semilla: 3 }), ch = p.pads.find((q) => q.tipo === 'CHOZA'), N = p.def.topeTrabajadores; for (const q of p.pads) if (['GRANJA', 'MINA'].includes(q.tipo)) Object.assign(q, { nivel: mejora, estado: 'EN_PIE', queda: 1e9 });
  for (let i = 0; i < N; i++) p.trabajadores.push({ id: 900 + i, estado: 'LIBRE', x: ch.x + i * 0.4 - 2, z: ch.z, rumbo: 0, paso: 0, anda: 0, carga: 0, que: null, meta: null, reloj: 0, nace: 1, lado: i }); p.est.cuadrilla = mejora; ch.nivel = 1; p.jugador.x = 0; p.jugador.z = -17;
  const lleno = { MINA: [0, 0], GRANJA: [0, 0] }, trae = { oro: 0, comida: 0 }; for (let i = 0; i < 30 * 150; i++) { p.est.reloj = 9; p.avanzar(1 / 30, {}); for (const a of p.avisos.splice(0)) if (a.tipo === 'GANA' && a.quien === 'TRABAJADOR') trae[a.que] += a.cuanto; if (i > 900) for (const q of p.pads) if (lleno[q.tipo]) { lleno[q.tipo][1]++; if (q.pila >= 10) lleno[q.tipo][0]++; } }
  const pc = (t) => Math.round(100 * lleno[t][0] / lleno[t][1]); if (pc('MINA') > 25 || pc('GRANJA') > 35) mal++; console.log(`N${nivel + 1} todo a nivel ${mejora}, ${N} trabajadores: minas llenas ${pc('MINA')} % · granjas llenas ${pc('GRANJA')} % · por minuto: ${Math.round(trae.oro / 2.5)} de oro, ${Math.round(trae.comida / 2.5)} de comida`);
}
console.log(mal ? 'NO DAN ABASTO' : 'Todo correcto'); process.exit(mal ? 1 : 0);
