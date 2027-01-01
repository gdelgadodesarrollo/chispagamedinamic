// Pedir ayuda con una derrota: solo si el autor quiere, con plazo y con un código que él reparte. Cada intento es una historia aparte; la derrota no cambia.
import { perfiles,invasion } from '../repositorios/liga.js';
import { temporada } from '../../juego/liga.js';
import { LIMITES } from '../config.js'; import { noExiste, prohibido, regla } from '../errores.js'; import { juego, marcaDe } from '../repositorios/juego.js'; import { identidad } from '../repositorios/identidad.js'; import { rescates } from '../repositorios/rescates.js'; import { codigoAlAzar } from './sesiones.js'; import { DE_SISTEMA } from '../../juego/ordenes.js'; import { REGLAMENTO } from '../../juego/repeticion.js';
const cuando = (d) => new Date(d).toISOString(), quien = ({ alias, avatar }) => ({ alias, avatar });
export function crearRescates({ bd, P, verificador, partidas, sesiones }) {
  async function abierto(yo, codigo) { const s = await rescates.porCodigo(bd, P, codigo); if (!s) throw noExiste('Ese rescate'); if (s.revocado_en) throw regla('Quien lo pidió ya lo ha retirado.'); if (!s.vivo) throw regla('Ese rescate ya caducó.'); if (s.visibilidad === 'AMIGOS' && s.autor !== yo.id && (await identidad.entre(bd, P, s.autor, yo.id))?.estado !== 'ACEPTADO') throw prohibido('Ese rescate es solo para sus amigos.'); return s; }
  async function original(id) { const p = await juego.leer(bd, P, id), [e] = await juego.equipos(bd, P, id); return { v: 1, reglas: p.reglas, indice: p.nivel - 1, semilla: p.semilla, dificultad: p.dificultad, crea: p.condiciones, filas: await juego.filas(bd, P, e.id), pasos: e.duro, huella: Number(e.huella) }; }
  return {
    async mundo(yo) {
      const n = new Map((await rescates.intentos(bd,P)).map(a=>[a.rescate_id,a.intentos]));
      const senales=(await rescates.senales(bd,P,yo.id)).map(s=>({codigo:s.codigo,alias:s.alias,nivel:s.nivel,dificultad:s.dificultad,segundos:Math.ceil((s.pasos-s.desde)/40),intentos:n.get(s.id)||0}));
      return {senales,temporada:temporada(),perfiles:await perfiles(bd,P,yo.id),gracias:(await rescates.gracias(bd,P,yo.id)).map(f=>f.alias),invasion:await invasion(bd,P)};
    },
    async contacto(yo,id,amistad){
      const par=await rescates.contacto(bd,P,id,yo.id);
      if(!par) throw noExiste('Ese intento');
      if(amistad) return sesiones.solicitar(yo,yo.id===par.autor?par.amigo:par.autor);
      if(yo.id!==par.autor) throw prohibido('Solo puede agradecer quien pidió el rescate.');
      await rescates.agradecer(bd,P,id);
    },
    async pedir(yo, { repeticion: r, dias, visibilidad }) {
      if (r.reglas !== REGLAMENTO) throw regla(`Es de otra versión del juego (${r.reglas}).`); if (r.crea.heroes.join() !== 'CHISPA' || r.filas.some((f) => DE_SISTEMA.includes(f[3]))) throw regla('Esa partida no se puede compartir.'); const mios = await rescates.mios(bd, P, yo.id), ya = await rescates.misma(bd, P, yo.id, r.huella); if(visibilidad==='MUNDO' && yo.visible!=='TODOS') throw regla('Para emitir una señal hace falta un perfil público.');
      if(ya && ya.visibilidad!==visibilidad) throw regla('Retira primero la publicación anterior para cambiar su alcance.');
      if (ya) return { id: ya.id, codigo: ya.codigo, vence: cuando(ya.vence_en) }; /* la misma derrota, el mismo rescate */ if (mios.filter((s) => s.vivo).length >= LIMITES.rescatesActivos) throw regla('Tienes demasiados rescates abiertos: retira alguno.');
      const q = await verificador.comprobar('DERROTA', r), codigo = codigoAlAzar(10), vence = new Date(Date.now() + dias * 864e5).toISOString(); const id = await bd.tx(async (c) => { const e = await partidas.escenario(c, yo.actor_id, { indice: r.indice, reglas: r.reglas, semilla: r.semilla, modo: r.crea.escenario?.modo || 'VIAJE', dificultad: r.dificultad, condiciones: r.crea }), p = await juego.partida(c, P, yo.actor_id, e, [[{ perfil: yo.id, personaje: 'CHISPA' }]]); await partidas.guardar(c, yo.actor_id, p.id, p.equipos[0], r, 'PRACTICA', { ...q.marca, libre: 'Es una derrota compartida' }); return (await rescates.crear(c, P, yo.actor_id, { partida_id: p.id, codigo, desde: q.desde, visibilidad, vence_en: vence })).id; }); return { id, codigo, vence };
    },
    async abrir(yo, codigo) { const s = await abierto(yo, codigo); return { codigo, autor: quien(s), vence: cuando(s.vence_en), desde: s.desde, repeticion: await original(s.partida_id) }; },
    async entregar(yo, codigo, { filas, pasos, huella }) {
      const s = await abierto(yo, codigo); if(s.autor===yo.id) throw regla('No puedes rescatar tu propia señal en línea.'); if (filas.some((f) => DE_SISTEMA.includes(f[3]))) throw regla('Ese rescate tiene órdenes que no son de un jugador.'); const ya = await rescates.repetida(bd, P, s.id, yo.id, huella); if (ya) return { id: ya.id, gana: ya.victoria, marca: marcaDe(ya) }; if (await rescates.cuantas(bd, P, s.id) >= LIMITES.ramasPorRescate) throw regla('Ese rescate ya tiene demasiados intentos.');
      const o = await original(s.partida_id), q = await verificador.comprobar('RAMA', { v: 1, reglas: o.reglas, original: o, desde: s.desde, filas, pasos, huella }), id = await bd.tx(async (c) => { const e = await partidas.escenario(c, yo.actor_id, { indice: o.indice, reglas: o.reglas, semilla: o.semilla, modo: 'RESCATE', dificultad: o.dificultad, condiciones: o.crea }), p = await juego.partida(c, P, yo.actor_id, e, [[{ perfil: s.autor, personaje: 'CHISPA' }, { perfil: yo.id, personaje: 'IRIA' }]]); await partidas.guardar(c, yo.actor_id, p.id, p.equipos[0], { filas, pasos, huella }, 'RESCATE', q.marca); return (await rescates.rama(c, P, yo.actor_id, s.id, p.id)).id; }); return { id, gana: q.gana, marca: partidas.fuera(q.marca) };
    },
    async revocar(yo, id) { if (!await rescates.revocar(bd, P, id, yo.id)) throw noExiste('Ese rescate'); },
    async bandeja(yo) { const [M, R, A] = [await rescates.mios(bd, P, yo.id), await rescates.ramas(bd, P, yo.id), await rescates.deAmigos(bd, P, yo.id)]; return { mios: M.map((s) => ({ id: s.id, codigo: s.codigo, nivel: s.nivel, dificultad: s.dificultad, vence: cuando(s.vence_en), vivo: s.vivo, origen: s.partida_id, ramas: R.filter((r) => r.rescate_id === s.id).map((r) => ({ id: r.id, partida: r.partida, quien: quien(r), gana: r.victoria, integridad: +(+r.integridad).toFixed(3), pasos: r.pasos, nuevo: !r.visto_en })) })), amigos: A.map((s) => ({ codigo: s.codigo, autor: quien(s), nivel: s.nivel, dificultad: s.dificultad, vence: cuando(s.vence_en) })), nuevos: R.filter((r) => !r.visto_en).length }; },
    vistas: (yo) => rescates.vistas(bd, P, yo.id),
  };
}
