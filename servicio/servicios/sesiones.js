// Quién es quién: un perfil en línea nace solo cuando el jugador lo pide, y su llave vive en su aparato. Aquí se guarda solo la huella de esa llave.
import { createHmac, randomBytes, randomInt } from 'node:crypto';
import { LIMITES } from '../config.js'; import { conflicto, ErrorServicio, noExiste, regla } from '../errores.js'; import { identidad } from '../repositorios/identidad.js'; import { cuentas } from '../repositorios/cuentas.js'; import { nombreVale } from '../nombres.js';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** El código privado se escribe en grupos de cuatro; al leerlo, los guiones dan igual. */
const LARGO = 12, enGrupos = (s) => s.match(/.{4}/g).join('-');
export const codigoAlAzar = (n) => Array.from({ length: n }, () => LETRAS[randomInt(LETRAS.length)]).join(''), normal = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') || s.toLowerCase();
export const fuera = ({ id, alias, avatar, visible, codigo }) => ({ id, alias, avatar, visible, codigo });
export function crearSesiones({ bd, P, cfg }) {
  const huella = (t) => createHmac('sha256', cfg.secreto).update(t).digest('base64url'); const malNombre = () => regla('Ese nombre no se puede usar. Prueba con otro.'), ocupado = () => conflicto('Ese nombre ya lo usa alguien. Prueba con otro.');
  const ponRecuperacion = async (c, actor) => { const codigo = codigoAlAzar(LARGO); await cuentas.recuperable(c, P, actor, huella('recupera:' + codigo)); return enGrupos(codigo); };
  return {
    async alta({ alias, avatar }) { const token = randomBytes(32).toString('base64url'), n = normal(alias); if (!nombreVale(alias)) throw malNombre(); return bd.tx(async (c) => { if (!await identidad.libre(c, P, n)) throw ocupado(); const p = await identidad.alta(c, P, { sujeto: randomBytes(16).toString('hex'), alias, normal: n, avatar, codigo: codigoAlAzar(8) }); await identidad.sesion(c, P, p.actor_id, huella(token), new Date(Date.now() + LIMITES.sesionDias * 864e5).toISOString()); const recuperacion = await ponRecuperacion(c, p.actor_id); return { token, perfil: fuera(p), recuperacion }; }); },
    /** Volver a entrar con el nombre y el código privado. No dice cuál de los dos falla. */
    async recuperar({ alias, codigo }) { const token = randomBytes(32).toString('base64url'); return bd.tx(async (c) => { const actor = await cuentas.recuperar(c, P, normal(alias), huella('recupera:' + codigo)); if (!actor) throw regla('El nombre o el código no coinciden.'); await identidad.sesion(c, P, actor, huella(token), new Date(Date.now() + LIMITES.sesionDias * 864e5).toISOString()); return { token, perfil: fuera(await identidad.deSesion(c, P, huella(token))) }; }); },
    renovar: async (yo) => ({ recuperacion: await bd.tx((c) => ponRecuperacion(c, yo.actor_id)) }),
    cerrarOtras: async (yo, token) => { await identidad.cerrarOtras(bd, P, yo.actor_id, huella(token)); },
    async quien(token) { const p = token && token.length < 200 ? await identidad.deSesion(bd, P, huella(token)) : null; if (!p) throw new ErrorServicio('SIN_SESION', 'Tu sesión en línea no vale o ha caducado.'); return p; },
    /** Un código corto y de un solo uso para abrir esta misma cuenta en otro aparato. */
    async enlazar(yo) { const codigo = codigoAlAzar(10), vence = new Date(Date.now() + LIMITES.enlaceMin * 6e4).toISOString(); await cuentas.enlazar(bd, P, yo.actor_id, huella('enlace:' + codigo), vence); return { codigo, vence }; },
    async usarEnlace(codigo) { const token = randomBytes(32).toString('base64url'); return bd.tx(async (c) => { const actor = await cuentas.usarEnlace(c, P, huella('enlace:' + codigo)); if (!actor) throw regla('Ese código no vale: caduca a los pocos minutos y sirve una sola vez.'); await identidad.sesion(c, P, actor, huella(token), new Date(Date.now() + LIMITES.sesionDias * 864e5).toISOString()); return { token, perfil: fuera(await identidad.deSesion(c, P, huella(token))) }; }); },
    salir: (token) => identidad.cerrarSesion(bd, P, huella(token)),
    async cambiar(yo, d) { const n = d.alias ? normal(d.alias) : null; if (n && !nombreVale(d.alias)) throw malNombre(); if (n && !await identidad.libre(bd, P, n, yo.id)) throw ocupado(); return fuera(await identidad.cambiar(bd, P, yo.id, { ...d, normal: n })); },
    async vinculos(yo) { return { vinculos: (await identidad.vinculos(bd, P, yo.id)).map((v) => ({ id: v.id, estado: v.estado, mio: v.mio, quien: { alias: v.alias, avatar: v.avatar } })) }; },
    async pedir(yo, codigo) { const o = await identidad.porCodigo(bd, P, codigo); if (!o) throw noExiste('Ese código'); return this.solicitar(yo, o.id); },
    async solicitar(yo, destino) { const o = { id: destino }; if (o.id === yo.id) throw regla('Ese código es el tuyo.'); const ya = await identidad.entre(bd, P, yo.id, o.id); if (ya) { if (ya.estado === 'PENDIENTE' && ya.destinatario_id === yo.id) return identidad.aceptar(bd, P, ya.id, yo.id); throw conflicto(ya.estado === 'ACEPTADO' ? 'Ya sois amigos.' : 'Ya se lo has pedido.'); } if ((await identidad.vinculos(bd, P, yo.id)).length >= LIMITES.amigos) throw regla('Has llegado al tope de amigos.'); const v = await identidad.pedir(bd, P, yo.actor_id, yo.id, o.id); return { id: v.id, estado: v.estado }; },
    async aceptar(yo, id) { const v = await identidad.aceptar(bd, P, id, yo.id); if (!v) throw noExiste('Esa petición'); return v; }, async quitar(yo, id) { if (!await identidad.quitar(bd, P, id, yo.id)) throw noExiste('Esa amistad'); },
  };
}
