import { mete } from './base.js';
const PERFIL = 'p.id, p.actor_id, p.alias, p.avatar, p.visible, p.codigo';
export const identidad = {
  async proyecto(c, codigo) { // el proyecto y su actor de sistema nacen juntos
    const [ya] = await c.q("SELECT p.id, a.id AS sistema FROM proyecto p JOIN actor a ON a.proyecto_id = p.id AND a.tipo = 'SISTEMA' WHERE p.codigo = $1 AND p.deleted_at IS NULL", [codigo]); if (ya) return ya; const [{ p, a }] = await c.q('SELECT gen_random_uuid() AS p, gen_random_uuid() AS a');
    await c.q('INSERT INTO proyecto (id, codigo, created_by) VALUES ($1, $2, $3)', [p, codigo, a]); await c.q("INSERT INTO actor (id, proyecto_id, tipo, proveedor, sujeto, created_by) VALUES ($1, $2, 'SISTEMA', 'SISTEMA', 'sistema', $1)", [a, p]); return { id: p, sistema: a };
  },
  async alta(c, P, { sujeto, alias, normal, avatar, codigo }) { const [{ id }] = await c.q('SELECT gen_random_uuid() AS id'); await c.q("INSERT INTO actor (id, proyecto_id, tipo, proveedor, sujeto, created_by) VALUES ($1, $2, 'JUGADOR', 'DISPOSITIVO', $3, $1)", [id, P, sujeto]); return mete(c, P, id, 'perfil', { actor_id: id, alias, alias_normal: normal, avatar, codigo }); },
  sesion: (c, P, actor, huella, vence) => mete(c, P, actor, 'sesion', { actor_id: actor, huella, vence_en: vence }),
  deSesion: async (c, P, huella) => (await c.q(`SELECT ${PERFIL} FROM sesion s JOIN perfil p ON p.proyecto_id = s.proyecto_id AND p.actor_id = s.actor_id AND p.deleted_at IS NULL WHERE s.proyecto_id = $1 AND s.huella = $2 AND s.vence_en > now() AND s.deleted_at IS NULL`, [P, huella]))[0] || null,
  cerrarSesion: (c, P, huella) => c.q('UPDATE sesion SET deleted_at = now(), updated_at = now() WHERE proyecto_id = $1 AND huella = $2', [P, huella]),
  cerrarOtras: (c, P, actor, huella) => c.q('UPDATE sesion SET deleted_at = now(), updated_at = now() WHERE proyecto_id = $1 AND actor_id = $2 AND huella <> $3 AND deleted_at IS NULL', [P, actor, huella]),
  libre: async (c, P, normal, menos = null) => !(await c.q('SELECT 1 FROM perfil WHERE proyecto_id = $1 AND alias_normal = $2 AND ($3::uuid IS NULL OR id <> $3)', [P, normal, menos])).length,
  cambiar: async (c, P, id, { alias, normal, avatar, visible }) => (await c.q(`UPDATE perfil p SET alias = COALESCE($3, alias), alias_normal = COALESCE($4, alias_normal), avatar = COALESCE($5, avatar), visible = COALESCE($6, visible), updated_at = now() WHERE proyecto_id = $1 AND id = $2 AND deleted_at IS NULL RETURNING ${PERFIL}`, [P, id, alias ?? null, normal ?? null, avatar ?? null, visible ?? null]))[0],
  porCodigo: async (c, P, codigo) => (await c.q(`SELECT ${PERFIL} FROM perfil p WHERE p.proyecto_id = $1 AND p.codigo = $2 AND p.deleted_at IS NULL`, [P, codigo]))[0] || null,
  vinculos: (c, P, yo) => c.q('SELECT v.id, v.estado, v.solicitante_id = $2 AS mio, o.id AS otro, o.alias, o.avatar FROM vinculo v JOIN perfil o ON o.proyecto_id = v.proyecto_id AND o.id = CASE WHEN v.solicitante_id = $2 THEN v.destinatario_id ELSE v.solicitante_id END WHERE v.proyecto_id = $1 AND $2 IN (v.solicitante_id, v.destinatario_id) AND v.deleted_at IS NULL ORDER BY v.estado DESC, o.alias', [P, yo]),
  entre: async (c, P, a, b) => (await c.q('SELECT * FROM vinculo WHERE proyecto_id = $1 AND deleted_at IS NULL AND LEAST(solicitante_id, destinatario_id) = LEAST($2::uuid, $3::uuid) AND GREATEST(solicitante_id, destinatario_id) = GREATEST($2::uuid, $3::uuid)', [P, a, b]))[0] || null,
  pedir: (c, P, actor, de, a) => mete(c, P, actor, 'vinculo', { solicitante_id: de, destinatario_id: a, estado: 'PENDIENTE' }),
  aceptar: async (c, P, id, yo) => (await c.q("UPDATE vinculo SET estado = 'ACEPTADO', updated_at = now() WHERE proyecto_id = $1 AND id = $2 AND destinatario_id = $3 AND deleted_at IS NULL RETURNING id, estado", [P, id, yo]))[0] || null,
  quitar: async (c, P, id, yo) => (await c.q('UPDATE vinculo SET deleted_at = now(), updated_at = now() WHERE proyecto_id = $1 AND id = $2 AND $3 IN (solicitante_id, destinatario_id) AND deleted_at IS NULL RETURNING id', [P, id, yo]))[0] || null,
};
