import { json, mete } from './base.js';
const SALA = "SELECT s.id, s.codigo, s.modo, s.estado, s.clasificatoria, s.opciones, s.created_by, (SELECT json_agg(json_build_object('perfil', f.id, 'alias', f.alias, 'avatar', f.avatar, 'puesto', m.puesto) ORDER BY m.puesto) FROM miembro m JOIN perfil f ON f.proyecto_id = m.proyecto_id AND f.id = m.perfil_id WHERE m.proyecto_id = s.proyecto_id AND m.sala_id = s.id AND m.deleted_at IS NULL) AS miembros FROM sala s WHERE s.proyecto_id = $1 AND s.deleted_at IS NULL";
export const salas = {
  crear: (c, P, autor, { codigo, modo, clasificatoria, opciones }) => mete(c, P, autor, 'sala', { codigo, modo, estado: 'ABIERTA', clasificatoria, opciones: json(opciones) }),
  leer: async (c, P, id) => (await c.q(`${SALA} AND s.id = $2`, [P, id]))[0] || null, porCodigo: async (c, P, codigo) => (await c.q(`${SALA} AND s.codigo = $2 AND s.estado <> 'CERRADA'`, [P, codigo]))[0] || null,
  mias: (c, P, perfil) => c.q(`${SALA} AND s.estado <> 'CERRADA' AND EXISTS (SELECT 1 FROM miembro m WHERE m.proyecto_id = $1 AND m.sala_id = s.id AND m.perfil_id = $2 AND m.deleted_at IS NULL) ORDER BY s.updated_at DESC LIMIT 10`, [P, perfil]),
  entrar: (c, P, autor, sala, perfil, puesto) => mete(c, P, autor, 'miembro', { sala_id: sala, perfil_id: perfil, puesto }), salir: (c, P, sala, perfil) => c.q('UPDATE miembro SET deleted_at = now(), updated_at = now() WHERE proyecto_id = $1 AND sala_id = $2 AND perfil_id = $3 AND deleted_at IS NULL', [P, sala, perfil]),
  poner: (c, P, id, estado, opciones) => c.q('UPDATE sala SET estado = $3, opciones = $4::jsonb, updated_at = now() WHERE proyecto_id = $1 AND id = $2', [P, id, estado, json(opciones)]),
  viva: async (c, P, sala) => (await c.q("SELECT id FROM partida WHERE proyecto_id = $1 AND sala_id = $2 AND estado = 'JUGANDO'", [P, sala]))[0]?.id || null,
};
