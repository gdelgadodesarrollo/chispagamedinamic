import { tabla } from './tabla.js';
export default tabla('reto', ['dia date NOT NULL', 'escenario_id uuid NOT NULL', 'inicio_utc timestamptz NOT NULL', 'fin_utc timestamptz NOT NULL'], { escenario_id: 'escenario' }, ['UNIQUE (proyecto_id, dia)', 'CHECK (fin_utc > inicio_utc)'])
+ `CREATE INDEX reto_vigencia ON reto (proyecto_id, inicio_utc, fin_utc);\n`
+ tabla('inscripcion', ['reto_id uuid NOT NULL', 'perfil_id uuid NOT NULL'], { reto_id: 'reto', perfil_id: 'perfil' }, ['UNIQUE (proyecto_id, reto_id, perfil_id)'])
+ tabla('intento', ['inscripcion_id uuid NOT NULL', 'partida_id uuid NOT NULL', "clase text NOT NULL CHECK (clase IN ('OFICIAL', 'PRACTICA'))", 'oferta text NOT NULL'], { inscripcion_id: 'inscripcion', partida_id: 'partida' }, ['UNIQUE (proyecto_id, partida_id)'])
+ `CREATE UNIQUE INDEX intento_oficial ON intento (proyecto_id, inscripcion_id) WHERE clase = 'OFICIAL';`;
