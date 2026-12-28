// Lo que llevan todas las tablas: identificador propio, proyecto, fechas, borrado lógico y quién la creó. Las referencias van con el proyecto delante, así una fila no puede apuntar a otro proyecto.
export const tabla = (nombre, columnas, refs = {}, extra = []) => `CREATE TABLE ${nombre} (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), proyecto_id uuid NOT NULL REFERENCES proyecto(id) DEFERRABLE INITIALLY DEFERRED,
  ${columnas.join(',\n  ')},
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz, created_by uuid NOT NULL,
  UNIQUE (proyecto_id, id)${nombre === 'actor' ? '' : ',\n  FOREIGN KEY (proyecto_id, created_by) REFERENCES actor(proyecto_id, id) DEFERRABLE INITIALLY DEFERRED'}${Object.entries(refs).map(([c, t]) => `,\n  FOREIGN KEY (proyecto_id, ${c}) REFERENCES ${t}(proyecto_id, id)`).join('')}${extra.map((x) => ',\n  ' + x).join('')}
);\n`;
