import { tabla } from './tabla.js';
// Lo que un perfil lleva de un aparato a otro (objetos y cristales, cada movimiento con su clave para no contarlo dos veces), los códigos para entrar desde otro aparato y qué variante exacta se jugó.
export default tabla('objeto', ['codigo text NOT NULL', "clase text NOT NULL CHECK (clase IN ('TALLER', 'ADORNO', 'MONUMENTO'))", 'precio integer NOT NULL CHECK (precio > 0)'], {}, ['UNIQUE (proyecto_id, codigo)'])
+ tabla('inventario', ['perfil_id uuid NOT NULL', 'objeto_id uuid NOT NULL'], { perfil_id: 'perfil', objeto_id: 'objeto' }, ['UNIQUE (proyecto_id, perfil_id, objeto_id)'])
+ tabla('movimiento', ['perfil_id uuid NOT NULL', 'clave text NOT NULL CHECK (char_length(clave) BETWEEN 3 AND 80)', "motivo text NOT NULL CHECK (motivo IN ('HERENCIA', 'PARTIDA', 'DUO', 'COMPRA'))", 'cantidad integer NOT NULL'], { perfil_id: 'perfil' }, ['UNIQUE (proyecto_id, perfil_id, clave)'])
+ tabla('enlace', ['actor_id uuid NOT NULL', 'huella text NOT NULL', 'vence_en timestamptz NOT NULL', 'usado_en timestamptz'], { actor_id: 'actor' }, ['UNIQUE (proyecto_id, huella)'])
+ `ALTER TABLE progreso ADD COLUMN origen text NOT NULL DEFAULT 'COMPROBADO' CHECK (origen IN ('COMPROBADO', 'HEREDADO'));
ALTER TABLE escenario ADD COLUMN variante text GENERATED ALWAYS AS (md5(nivel_id::text || '|' || reglamento_id::text || '|' || semilla::text || '|' || modo || '|' || dificultad || '|' || COALESCE((condiciones -> 'escenario')::text, ''))) STORED;
CREATE INDEX escenario_variante ON escenario (proyecto_id, variante);
CREATE INDEX resultado_versus ON resultado (proyecto_id, created_at) WHERE clase = 'VERSUS' AND elegible AND deleted_at IS NULL;`;
