// Quién es quién: un perfil en línea nace solo cuando el jugador lo pide, y su llave vive en su aparato. Aquí se guarda solo la huella de esa llave.
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { LIMITES } from '../config.js'; import { conflicto, ErrorServicio, noExiste, regla } from '../errores.js'; import { identidad } from '../repositorios/identidad.js'; import { cuentas } from '../repositorios/cuentas.js';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codigoAlAzar = (n) => Array.from({ length: n }, () => LETRAS[randomInt(LETRAS.length)]).join(''), normal = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || s.toLowerCase();
export const fuera = ({ id, alias, avatar, visible, codigo }) => ({ id, alias, avatar, visible, codigo });
export function crearSesiones({ bd, P, cfg }) {
  const huella = (t) => createHmac('sha256', cfg.secreto).update(t).digest('base64url'); const ocupado = () => conflicto('Ese nombre ya lo usa alguien. Prueba con otro.');
  return {
    async alta({ alias, avatar }) { const token = randomBytes(32).toString('base64url'), n = normal(alias); return bd.tx(async (c) => { if (!await identidad.libre(c, P, n)) throw ocupado(); const p = await identidad.alta(c, P, { sujeto: randomBytes(16).toString('hex'), alias, normal: n, avatar, codigo: codigoAlAzar(8) }); await identidad.sesion(c, P, p.actor_id, huella(token), new Date(Date.now() + LIMITES.sesionDias * 864e5).toISOString()); return { token, perfil: fuera(p) }; }); },
    async quien(token) { const p = token && token.length < 200 ? await identidad.deSesion(bd, P, huella(token)) : null; if (!p) throw new ErrorServicio('SIN_SESION', 'Tu sesión en línea no vale o ha caducado.'); return p; },
    /** Un código corto y de un solo uso para abrir esta misma cuenta en otro aparato. */
    async enlazar(yo) { const codigo = codigoAlAzar(10), vence = new Date(Date.now() + LIMITES.enlaceMin * 6e4).toISOString(); await cuentas.enlazar(bd, P, yo.actor_id, huella('enlace:' + codigo), vence); return { codigo, vence }; },
    async usarEnlace(codigo) { const token = randomBytes(32).toString('base64url'); return bd.tx(async (c) => { const actor = await cuentas.usarEnlace(c, P, huella('enlace:' + codigo)); if (!actor) throw regla('Ese código no vale: caduca a los pocos minutos y sirve una sola vez.'); await identidad.sesion(c, P, actor, huella(token), new Date(Date.now() + LIMITES.sesionDias * 864e5).toISOString()); return { token, perfil: fuera(await identidad.deSesion(c, P, huella(token))) }; }); },
    salir: (token) => identidad.cerrarSesion(bd, P, huella(token)),
    async cambiar(yo, d) { const n = d.alias ? normal(d.alias) : null; if (n && !await identidad.libre(bd, P, n, yo.id)) throw ocupado(); return fuera(await identidad.cambiar(bd, P, yo.id, { ...d, normal: n })); },
    async vinculos(yo) { return { vinculos: (await identidad.vinculos(bd, P, yo.id)).map((v) => ({ id: v.id, estado: v.estado, mio: v.mio, quien: { alias: v.alias, avatar: v.avatar } })) }; },
    async pedir(yo, codigo) { const o = await identidad.porCodigo(bd, P, codigo); if (!o) throw noExiste('Ese código'); if (o.id === yo.id) throw regla('Ese código es el tuyo.'); const ya = await identidad.entre(bd, P, yo.id, o.id); if (ya) { if (ya.estado === 'PENDIENTE' && ya.destinatario_id === yo.id) return identidad.aceptar(bd, P, ya.id, yo.id); throw conflicto(ya.estado === 'ACEPTADO' ? 'Ya sois amigos.' : 'Ya se lo has pedido.'); } if ((await identidad.vinculos(bd, P, yo.id)).length >= LIMITES.amigos) throw regla('Has llegado al tope de amigos.'); const v = await identidad.pedir(bd, P, yo.actor_id, yo.id, o.id); return { id: v.id, estado: v.estado }; },
    async aceptar(yo, id) { const v = await identidad.aceptar(bd, P, id, yo.id); if (!v) throw noExiste('Esa petición'); return v; }, async quitar(yo, id) { if (!await identidad.quitar(bd, P, id, yo.id)) throw noExiste('Esa amistad'); },
  };
}
