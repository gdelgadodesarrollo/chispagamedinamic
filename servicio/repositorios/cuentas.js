// Lo que un perfil tiene en su cuenta: estrellas, objetos y movimientos de cristales. Repetir cualquiera de estas órdenes no suma nada.
import { json, mete } from './base.js';
export const cuentas = {
  /** El código privado nuevo sustituye al anterior. */
  async recuperable(c, P, actor, huella) { await c.q('UPDATE recuperacion SET deleted_at = now(), updated_at = now() WHERE proyecto_id = $1 AND actor_id = $2 AND deleted_at IS NULL', [P, actor]); return mete(c, P, actor, 'recuperacion', { actor_id: actor, huella }); },
  /** El actor de ese nombre, solo si el código es el suyo. */
  recuperar: async (c, P, normal, huella) => (await c.q('SELECT p.actor_id FROM recuperacion r JOIN perfil p ON p.proyecto_id = r.proyecto_id AND p.actor_id = r.actor_id AND p.deleted_at IS NULL WHERE r.proyecto_id = $1 AND p.alias_normal = $2 AND r.huella = $3 AND r.deleted_at IS NULL', [P, normal, huella]))[0]?.actor_id || null,
  catalogo: (c, P, autor, objetos) => c.q("INSERT INTO objeto (proyecto_id, created_by, codigo, clase, precio) SELECT $1, $2, o->>'codigo', o->>'clase', (o->>'precio')::int FROM jsonb_array_elements($3::jsonb) o ON CONFLICT (proyecto_id, codigo) DO UPDATE SET precio = EXCLUDED.precio, clase = EXCLUDED.clase, updated_at = now() WHERE objeto.precio <> EXCLUDED.precio OR objeto.clase <> EXCLUDED.clase", [P, autor, json(objetos)]),
  /** Bloquea el perfil mientras se une: dos aparatos a la vez van uno detrás de otro. */
  bloquear: (c, P, perfil) => c.q('SELECT id FROM perfil WHERE proyecto_id = $1 AND id = $2 FOR UPDATE', [P, perfil]),
  objetos: async (c, P, perfil) => (await c.q('SELECT o.codigo FROM inventario i JOIN objeto o ON o.proyecto_id = i.proyecto_id AND o.id = i.objeto_id WHERE i.proyecto_id = $1 AND i.perfil_id = $2 AND i.deleted_at IS NULL ORDER BY i.created_at, o.codigo', [P, perfil])).map((f) => f.codigo),
  movimientos: (c, P, perfil) => c.q('SELECT clave, motivo, cantidad FROM movimiento WHERE proyecto_id = $1 AND perfil_id = $2 AND deleted_at IS NULL ORDER BY created_at, clave', [P, perfil]),
  estrellas: (c, P, autor, perfil, L) => c.q(`INSERT INTO progreso (proyecto_id, created_by, perfil_id, nivel_id, dificultad, estrellas, origen) SELECT $1, $2, $3, n.id, e->>'dificultad', (e->>'estrellas')::int, 'HEREDADO' FROM jsonb_array_elements($4::jsonb) e JOIN nivel n ON n.proyecto_id = $1 AND n.codigo = (e->>'nivel')::int
    ON CONFLICT (proyecto_id, perfil_id, nivel_id, dificultad) DO UPDATE SET estrellas = EXCLUDED.estrellas, origen = 'HEREDADO', updated_at = now() WHERE progreso.estrellas < EXCLUDED.estrellas RETURNING id`, [P, autor, perfil, json(L)]),
  comprar: async (c, P, autor, perfil, codigos) => {
    const L = await c.q('INSERT INTO inventario (proyecto_id, created_by, perfil_id, objeto_id) SELECT $1, $2, $3, o.id FROM objeto o WHERE o.proyecto_id = $1 AND o.codigo = ANY($4::text[]) ON CONFLICT (proyecto_id, perfil_id, objeto_id) DO NOTHING RETURNING id', [P, autor, perfil, codigos]);
    await c.q("INSERT INTO movimiento (proyecto_id, created_by, perfil_id, clave, motivo, cantidad) SELECT $1, $2, $3, 'compra:' || o.codigo, 'COMPRA', -o.precio FROM objeto o WHERE o.proyecto_id = $1 AND o.codigo = ANY($4::text[]) ON CONFLICT (proyecto_id, perfil_id, clave) DO NOTHING", [P, autor, perfil, codigos]); return L;
  },
  abonar: (c, P, autor, perfil, L) => c.q("INSERT INTO movimiento (proyecto_id, created_by, perfil_id, clave, motivo, cantidad) SELECT $1, $2, $3, m->>'clave', m->>'motivo', (m->>'cantidad')::int FROM jsonb_array_elements($4::jsonb) m ON CONFLICT (proyecto_id, perfil_id, clave) DO NOTHING RETURNING id", [P, autor, perfil, json(L)]),
  /** Lo que ya se tenía antes de llevar cuentas: de varias copias solo vale la mayor. */
  heredar: (c, P, autor, perfil, n) => c.q("INSERT INTO movimiento (proyecto_id, created_by, perfil_id, clave, motivo, cantidad) VALUES ($1, $2, $3, 'herencia', 'HERENCIA', $4) ON CONFLICT (proyecto_id, perfil_id, clave) DO UPDATE SET cantidad = EXCLUDED.cantidad, updated_at = now() WHERE movimiento.cantidad < EXCLUDED.cantidad RETURNING id", [P, autor, perfil, n]),
  // ---- entrar desde otro aparato
  enlazar: (c, P, actor, huella, vence) => mete(c, P, actor, 'enlace', { actor_id: actor, huella, vence_en: vence }),
  usarEnlace: async (c, P, huella) => (await c.q('UPDATE enlace SET usado_en = now(), updated_at = now() WHERE proyecto_id = $1 AND huella = $2 AND usado_en IS NULL AND vence_en > now() AND deleted_at IS NULL RETURNING actor_id', [P, huella]))[0]?.actor_id || null,
};
