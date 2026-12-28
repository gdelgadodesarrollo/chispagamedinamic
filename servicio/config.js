// Configuración comprobada al arrancar: si algo falta o no vale, el servicio no abre. Nunca se imprime el valor de un secreto.
import { z } from 'zod';
import fs from 'node:fs'; import path from 'node:path'; import { randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url';
/** Dónde vive la base de casa: servicio/datos, o la carpeta que diga CARPETA_DATOS. */
export const carpetaDatos = (entorno = process.env) => (entorno.CARPETA_DATOS ? path.resolve(entorno.CARPETA_DATOS) + path.sep : fileURLToPath(new URL('./datos/', import.meta.url)));
const vacio = (v) => (v === '' ? undefined : v);
const Entorno = z.object({
  DATABASE_URL: z.preprocess(vacio, z.string().regex(/^postgres(ql)?:\/\//, 'tiene que ser una dirección postgres://').optional()),
  SESSION_SECRET: z.preprocess(vacio, z.string().min(32, 'al menos 32 caracteres').optional()),
  ALLOWED_ORIGINS: z.string().default('').transform((s) => s.split(',').map((o) => o.trim()).filter(Boolean)).pipe(z.array(z.string().regex(/^https?:\/\/[a-z0-9.-]+(:\d+)?$/i, 'origen no válido'))),
  PUERTO: z.coerce.number().int().min(0).max(65535).default(8760), DETRAS_DE_PROXY: z.enum(['0', '1']).default('0').transform((v) => v === '1'),
  /** 0: sin salas ni partidas en directo (para alojamientos pequeños). */ SALAS: z.enum(['0', '1']).default('1').transform((v) => v === '1'), VERIFICAR_MS: z.coerce.number().int().min(5000).max(600000).default(40000),
});
/** El secreto de casa: se crea una vez y se queda en servicio/datos, que no se sube. */
function secretoLocal(dir) { const f = path.join(dir, 'secreto'); fs.mkdirSync(dir, { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, randomBytes(32).toString('base64url'), { mode: 0o600 }); return fs.readFileSync(f, 'utf8').trim(); }
export function cargarConfig(entorno = process.env, dir = carpetaDatos(entorno)) {
  const r = Entorno.safeParse({ ...entorno, PUERTO: entorno.PUERTO || entorno.PORT || undefined }); if (!r.success) throw new Error('Configuración no válida: ' + r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  const e = r.data; if (e.DATABASE_URL && !e.SESSION_SECRET) throw new Error('Configuración no válida: con DATABASE_URL hace falta SESSION_SECRET'); return { url: e.DATABASE_URL || null, secreto: e.SESSION_SECRET || secretoLocal(dir), origenes: e.ALLOWED_ORIGINS, puerto: e.PUERTO, proxy: e.DETRAS_DE_PROXY, salas: e.SALAS, verificar: e.VERIFICAR_MS, dir };
}
/** Límites y plazos, todos aquí. */
export const LIMITES = Object.freeze({ cuerpo: 3e6, mensaje: 4096, porMinuto: 120, /** Por dirección de red: detrás de un proxy puede haber muchos en la misma. */ porRed: 1200, altasPorHora: 40, publicarPorHora: 60, /** Qué parte de las órdenes puede coincidir, en el mismo instante, con la partida de otra persona. */ copia: 0.5, parecidas: 20, ordenesPorSegundo: 60, sesionDias: 180, rescateDias: 7, rescatesActivos: 20, ramasPorRescate: 200, pagina: 20, amigos: 100, pasos: 60 * 60 * 40, retoHoras: 6, holgura: 5, /** Minutos que vale el código para entrar desde otro aparato. */ enlaceMin: 10 });
export const SALA = Object.freeze({ tic: 50, ritmo: 1.2, carta: 20, pausa: 90, ausencia: 25, capturaCada: 15, huellaCada: 10, vacia: 30 * 60, codigo: 6, /** Presión de la campaña a dos (1 = la de uno solo), medida con equilibrio-duo.mjs. */ presion: 2.5 });
export const PROYECTO = 'refugio-estelar';
