import { tabla } from './tabla.js';
export default `ALTER TABLE rescate DROP CONSTRAINT rescate_visibilidad_check;
ALTER TABLE rescate ADD CONSTRAINT rescate_visibilidad_check CHECK(visibilidad IN ('MUNDO','AMIGOS','CODIGO'));
ALTER TABLE rama ADD COLUMN gracias_en timestamptz;
CREATE INDEX rescate_publico ON rescate(proyecto_id,created_at DESC) WHERE visibilidad='MUNDO' AND revocado_en IS NULL;
`+tabla('liga',['perfil_id uuid NOT NULL','temporada text NOT NULL','elo integer NOT NULL','ganadas integer NOT NULL','perdidas integer NOT NULL'],{perfil_id:'perfil'},['UNIQUE(proyecto_id,perfil_id,temporada)'])
+ 'CREATE INDEX podio ON liga(proyecto_id,temporada,elo DESC);';
