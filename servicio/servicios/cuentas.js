// La cuenta de un perfil: qué lleva de un aparato a otro. Lo que sube un aparato es heredado: nunca se convierte en una marca oficial, y subirlo dos veces no suma nada.
import { cuentas } from '../repositorios/cuentas.js'; import { juego } from '../repositorios/juego.js';
const estrellasDe = (L) => L.reduce((a, q) => a + q.estrellas, 0);
class Ensayo extends Error { constructor(r) { super('ensayo'); this.r = r; } }
export function crearCuentas({ bd, P }) {
  async function leer(c, yo) {
    const [propio, objetos, movimientos] = [await juego.progreso(c, P, yo.id), await cuentas.objetos(c, P, yo.id), await cuentas.movimientos(c, P, yo.id)];
    return { propio, objetos, movimientos, cristales: Math.max(0, movimientos.reduce((a, m) => a + m.cantidad, 0)) };
  }
  const resumen = (q) => ({ estrellas: estrellasDe(q.propio), objetos: q.objetos, cristales: q.cristales });
  return {
    progreso: (yo) => leer(bd, yo),
    /** Une lo de este aparato con la cuenta. Sin `confirmar` hace lo mismo y lo deshace: enseña justo lo que pasaría. */
    async unir(yo, { copia, confirmar }) {
      const hacer = async (c) => {
        await cuentas.bloquear(c, P, yo.id); const antes = await leer(c, yo);
        const e = copia.estrellas.length ? await cuentas.estrellas(c, P, yo.actor_id, yo.id, copia.estrellas) : [], m = copia.movimientos.length ? await cuentas.abonar(c, P, yo.actor_id, yo.id, copia.movimientos.map((q) => ({ ...q, motivo: 'PARTIDA' }))) : [];
        if (copia.herencia > 0) await cuentas.heredar(c, P, yo.actor_id, yo.id, copia.herencia); const o = copia.objetos.length ? await cuentas.comprar(c, P, yo.actor_id, yo.id, copia.objetos) : [], progreso = await leer(c, yo);
        const r = { hecho: confirmar, antes: resumen(antes), despues: resumen(progreso), nuevos: { niveles: e.length, objetos: o.length, movimientos: m.length }, progreso }; if (!confirmar) throw new Ensayo(r); return r;
      };
      try { return await bd.tx(hacer); } catch (e) { if (e instanceof Ensayo) return e.r; throw e; }
    },
  };
}
