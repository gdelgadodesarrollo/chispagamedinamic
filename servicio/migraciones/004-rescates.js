import { tabla } from './tabla.js';
export default tabla('rescate', ['partida_id uuid NOT NULL', 'codigo text NOT NULL', 'desde integer NOT NULL', "visibilidad text NOT NULL CHECK (visibilidad IN ('CODIGO', 'AMIGOS'))", 'vence_en timestamptz NOT NULL', 'revocado_en timestamptz'], { partida_id: 'partida' }, ['UNIQUE (proyecto_id, codigo)', 'UNIQUE (proyecto_id, partida_id)'])
+ `CREATE INDEX rescate_vigencia ON rescate (proyecto_id, vence_en) WHERE revocado_en IS NULL;\n`
+ tabla('rama', ['rescate_id uuid NOT NULL', 'partida_id uuid NOT NULL', 'visto_en timestamptz'], { rescate_id: 'rescate', partida_id: 'partida' }, ['UNIQUE (proyecto_id, partida_id)']) + `CREATE INDEX rama_rescate ON rama (proyecto_id, rescate_id);`;
