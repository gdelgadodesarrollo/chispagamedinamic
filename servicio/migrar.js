import jefes from './migraciones/010-jefes.js';
import liga from './migraciones/009-liga.js';
import parejas from './migraciones/008-parejas.js';
// Migraciones: cada una se aplica una sola vez, entera o nada, y queda apuntada con su huella. Si una ya aplicada cambia, el servicio no arranca.
import { createHash } from 'node:crypto';
import identidad from './migraciones/001-identidad.js'; import juego from './migraciones/002-juego.js'; import competicion from './migraciones/003-competicion.js'; import rescates from './migraciones/004-rescates.js'; import cuentas from './migraciones/005-cuentas.js'; import recuperacion from './migraciones/006-recuperacion.js'; import infierno from './migraciones/007-infierno.js';
export const MIGRACIONES = [['001-identidad', identidad], ['002-juego', juego], ['003-competicion', competicion], ['004-rescates', rescates], ['005-cuentas', cuentas], ['006-recuperacion', recuperacion], ['007-infierno', infierno], ['008-parejas', parejas], ['009-liga',liga],['010-jefes',jefes]];
export async function migrar(bd, { hasta = MIGRACIONES.length } = {}) {
  await bd.guion('CREATE TABLE IF NOT EXISTS migracion (nombre text PRIMARY KEY, huella text NOT NULL, created_at timestamptz NOT NULL DEFAULT now())'); const hechas = new Map((await bd.q('SELECT nombre, huella FROM migracion')).map((m) => [m.nombre, m.huella])); let n = 0;
  for (const [nombre, sql] of MIGRACIONES.slice(0, hasta)) { const h = createHash('sha256').update(sql).digest('hex'); if (hechas.has(nombre)) { if (hechas.get(nombre) !== h) throw new Error(`La migración ${nombre} cambió después de aplicarse`); continue; } await bd.tx(async (c) => { await c.guion(sql); await c.q('INSERT INTO migracion (nombre, huella) VALUES ($1, $2)', [nombre, h]); }); n++; }
  return n;
}
