// Un error de negocio lleva código estable, estado HTTP y un mensaje en español. Lo que no se espera sale como 500 y sin detalles.
import { ZodError } from 'zod';
export const ERRORES = Object.freeze({ FORMATO: 400, SIN_SESION: 401, PROHIBIDO: 403, NO_EXISTE: 404, CONFLICTO: 409, DEMASIADO_GRANDE: 413, REGLA: 422, DEMASIADO: 429, INTERNO: 500 });
export class ErrorServicio extends Error { constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; } }
export const noExiste = (que = 'Eso') => new ErrorServicio('NO_EXISTE', `${que} no existe o no puedes verlo.`), regla = (m) => new ErrorServicio('REGLA', m), conflicto = (m) => new ErrorServicio('CONFLICTO', m), prohibido = (m = 'No tienes permiso para esto.') => new ErrorServicio('PROHIBIDO', m);
/** { estado, cuerpo } para cualquier fallo. `peticion`: el identificador con el que buscarlo en el registro. */
export function traducir(e, peticion, registrar = console.error) {
  if (e instanceof ErrorServicio) return { estado: ERRORES[e.codigo], cuerpo: { codigo: e.codigo, mensaje: e.message, peticion } };
  if (e instanceof ZodError) return { estado: 400, cuerpo: { codigo: 'FORMATO', mensaje: `La petición no es válida: ${e.issues.slice(0, 3).map((i) => `${i.path.join('.') || 'cuerpo'} (${i.code})`).join(', ')}`, peticion } };
  if (e?.code === '23505') return { estado: 409, cuerpo: { codigo: 'CONFLICTO', mensaje: 'Eso ya estaba hecho.', peticion } };
  registrar(`[${peticion}]`, e); return { estado: 500, cuerpo: { codigo: 'INTERNO', mensaje: 'Algo falló en el servicio.', peticion } };
}
