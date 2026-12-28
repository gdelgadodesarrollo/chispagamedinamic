// La base de datos: PostgreSQL con DATABASE_URL, o PGlite (el mismo PostgreSQL dentro de Node) para jugar en casa y para las pruebas. Las dos se usan igual.
import fs from 'node:fs'; import path from 'node:path';
/** `carpeta`: dónde guarda PGlite; sin ella, en memoria. `copia`: un Blob de volcar() con el que empezar. */
export async function abrirBase({ url = null, carpeta = null, copia = null } = {}) {
  if (url) {
    const { default: pg } = await import('pg'), pool = new pg.Pool({ connectionString: url, max: 10, statement_timeout: 8000 }); pool.on('error', () => { /* la base cerró una conexión en reposo: la siguiente consulta abre otra */ });
    return { q: async (t, v = []) => (await pool.query(t, v)).rows, guion: async (t) => { await pool.query(t); }, async tx(f) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await f({ q: async (t, v = []) => (await c.query(t, v)).rows, guion: async (t) => { await c.query(t); } }); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }, cerrar: () => pool.end(), volcar: null };
  }
  const { PGlite } = await import('@electric-sql/pglite'); if (carpeta) fs.mkdirSync(path.dirname(carpeta), { recursive: true }); const db = await PGlite.create({ ...(carpeta ? { dataDir: carpeta } : {}), ...(copia ? { loadDataDir: copia } : {}) });
  const de = (c) => ({ q: async (t, v = []) => (await c.query(t, v)).rows, guion: async (t) => { await c.exec(t); } }); return { ...de(db), tx: (f) => db.transaction((c) => f(de(c))), cerrar: () => db.close(), volcar: () => db.dumpDataDir('gzip') };
}
