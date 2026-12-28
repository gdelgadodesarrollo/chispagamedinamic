import { tabla } from './tabla.js';
export default `CREATE TABLE proyecto (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), codigo text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz, created_by uuid NOT NULL);
` + tabla('actor', ['tipo text NOT NULL CHECK (tipo IN (\'SISTEMA\', \'JUGADOR\'))', 'proveedor text NOT NULL', 'sujeto text NOT NULL'], {}, ['UNIQUE (proyecto_id, proveedor, sujeto)'])
+ 'ALTER TABLE proyecto ADD FOREIGN KEY (created_by) REFERENCES actor(id) DEFERRABLE INITIALLY DEFERRED;\n'
+ tabla('perfil', ['actor_id uuid NOT NULL', 'alias text NOT NULL CHECK (char_length(alias) BETWEEN 1 AND 16)', 'alias_normal text NOT NULL', 'avatar text NOT NULL', 'visible text NOT NULL DEFAULT \'TODOS\' CHECK (visible IN (\'TODOS\', \'AMIGOS\', \'NADIE\'))', 'codigo text NOT NULL'], { actor_id: 'actor' }, ['UNIQUE (proyecto_id, actor_id)', 'UNIQUE (proyecto_id, alias_normal)', 'UNIQUE (proyecto_id, codigo)'])
+ tabla('sesion', ['actor_id uuid NOT NULL', 'huella text NOT NULL', 'vence_en timestamptz NOT NULL'], { actor_id: 'actor' }, ['UNIQUE (proyecto_id, huella)'])
+ tabla('vinculo', ['solicitante_id uuid NOT NULL', 'destinatario_id uuid NOT NULL', 'estado text NOT NULL CHECK (estado IN (\'PENDIENTE\', \'ACEPTADO\'))'], { solicitante_id: 'perfil', destinatario_id: 'perfil' }, ['CHECK (solicitante_id <> destinatario_id)'])
+ `CREATE UNIQUE INDEX vinculo_pareja ON vinculo (proyecto_id, LEAST(solicitante_id, destinatario_id), GREATEST(solicitante_id, destinatario_id)) WHERE deleted_at IS NULL;
CREATE INDEX vinculo_destinatario ON vinculo (proyecto_id, destinatario_id, estado);
CREATE VIEW amistad AS SELECT proyecto_id, solicitante_id AS perfil_id, destinatario_id AS amigo_id FROM vinculo WHERE estado = 'ACEPTADO' AND deleted_at IS NULL UNION ALL SELECT proyecto_id, destinatario_id, solicitante_id FROM vinculo WHERE estado = 'ACEPTADO' AND deleted_at IS NULL;`;
