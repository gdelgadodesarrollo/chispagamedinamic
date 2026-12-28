import { tabla } from './tabla.js';
// Con qué se vuelve a entrar sin contraseña ni correo: un código privado por jugador. Solo se guarda su huella, y al cambiarlo el anterior deja de valer.
export default tabla('recuperacion', ['actor_id uuid NOT NULL', 'huella text NOT NULL'], { actor_id: 'actor' }, ['UNIQUE (proyecto_id, huella)'])
+ `CREATE UNIQUE INDEX recuperacion_vigente ON recuperacion (proyecto_id, actor_id) WHERE deleted_at IS NULL;
CREATE INDEX sesion_actor ON sesion (proyecto_id, actor_id) WHERE deleted_at IS NULL;
CREATE INDEX resultado_general ON resultado (proyecto_id, clase, puntos DESC) WHERE elegible AND victoria AND NOT sin_fin AND deleted_at IS NULL;`;
