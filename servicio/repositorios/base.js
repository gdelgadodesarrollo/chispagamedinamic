// Consultas a la base: todas llevan el proyecto por delante y ninguna devuelve lo borrado.
export const json = (v) => JSON.stringify(v), num = (v) => (v == null ? null : Number(v));
/** Inserta y devuelve la fila. `si`: qué hacer si ya estaba ('ON CONFLICT …'). */
export async function mete(c, P, autor, tabla, datos, si = '') { const k = Object.keys(datos), v = Object.values(datos); return (await c.q(`INSERT INTO ${tabla} (proyecto_id, created_by, ${k.join(', ')}) VALUES ($1, $2, ${k.map((_, i) => `$${i + 3}`).join(', ')}) ${si} RETURNING *`, [P, autor, ...v]))[0] || null; }
