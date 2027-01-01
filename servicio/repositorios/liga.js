import { temporada, BASE_ELO, cambio, semana } from '../../juego/liga.js';
export async function puntos(c,P,id) {
  return (await c.q('SELECT elo FROM liga WHERE proyecto_id=$1 AND perfil_id=$2 AND temporada=$3 AND deleted_at IS NULL',[P,id,temporada()]))[0]?.elo ?? BASE_ELO;
}
export async function puntuar(c,P,actor,grupos,ganador) {
  const ids=grupos.flat().sort(), t=temporada();
  for(const id of ids) await c.q('INSERT INTO liga(proyecto_id,created_by,perfil_id,temporada,elo,ganadas,perdidas) VALUES($1,$2,$3,$4,$5,0,0) ON CONFLICT DO NOTHING',[P,actor,id,t,BASE_ELO]);
  const filas=await c.q('SELECT perfil_id,elo FROM liga WHERE proyecto_id=$1 AND temporada=$2 AND perfil_id=ANY($3::uuid[]) ORDER BY perfil_id FOR UPDATE',[P,t,ids]);
  const [a,b]=grupos.map(g=>g.reduce((n,id)=>n+filas.find(f=>f.perfil_id===id).elo,0)/g.length);
  const delta=cambio(a,b,ganador===0);
  for(const [k,g] of grupos.entries()) await c.q('UPDATE liga SET elo=elo+$4,ganadas=ganadas+$5,perdidas=perdidas+$6,updated_at=now() WHERE proyecto_id=$1 AND temporada=$2 AND perfil_id=ANY($3::uuid[])',[P,t,g,k?-delta:delta,+(k===ganador),+(k!==ganador)]);
}
export function perfiles(c,P,yo) {
  return c.q(`WITH historial AS (
    SELECT t.perfil_id,r.jefes,r.victoria,r.clase,m.rescate_id,t.heroe,t.equipo_id FROM participante t
    JOIN resultado r ON r.proyecto_id=t.proyecto_id AND r.equipo_id=t.equipo_id
    LEFT JOIN rama m ON m.proyecto_id=t.proyecto_id AND m.partida_id=t.partida_id
    WHERE t.proyecto_id=$1 AND t.deleted_at IS NULL AND r.deleted_at IS NULL AND (r.clase<>'RESCATE' OR t.heroe=1)
  ), resumen AS (SELECT perfil_id,sum(jefes)::int jefes,count(*) FILTER(WHERE victoria)::int victorias,count(*) FILTER(WHERE NOT victoria)::int derrotas,
    count(distinct rescate_id) FILTER(WHERE victoria)::int rescates FROM historial GROUP BY perfil_id),
  pares AS (SELECT h.perfil_id,f.alias,row_number() OVER(PARTITION BY h.perfil_id ORDER BY count(*) DESC,f.alias) pos FROM historial h
    JOIN participante t ON t.proyecto_id=$1 AND t.equipo_id=h.equipo_id AND t.perfil_id<>h.perfil_id
    JOIN perfil f ON f.proyecto_id=$1 AND f.id=t.perfil_id AND f.visible='TODOS' AND f.deleted_at IS NULL
    WHERE h.clase='DUO' AND h.victoria GROUP BY h.perfil_id,f.alias)
  SELECT f.alias,f.avatar,f.id=$2 mio,f.visible='TODOS' publico,coalesce(l.elo,$4)::int elo,coalesce(r.jefes,0) jefes,coalesce(r.victorias,0) victorias,coalesce(r.derrotas,0) derrotas,coalesce(r.rescates,0) rescates,p.alias pareja,
  EXISTS(SELECT 1 FROM liga a WHERE a.proyecto_id=$1 AND a.perfil_id=f.id AND a.temporada<$3 AND a.ganadas>0 AND a.deleted_at IS NULL) veterano
  FROM perfil f LEFT JOIN resumen r ON r.perfil_id=f.id LEFT JOIN pares p ON p.perfil_id=f.id AND p.pos=1
  LEFT JOIN liga l ON l.proyecto_id=$1 AND l.perfil_id=f.id AND l.temporada=$3 AND l.deleted_at IS NULL
  WHERE f.proyecto_id=$1 AND f.deleted_at IS NULL AND (f.id=$2 OR f.visible='TODOS')
  ORDER BY mio DESC,rescates DESC,elo DESC,f.alias LIMIT 101`,[P,yo,temporada(),BASE_ELO]);
}
export async function invasion(c,P){
  return (await c.q(`SELECT count(*)::int n FROM resultado WHERE proyecto_id=$1 AND victoria AND elegible AND deleted_at IS NULL AND created_at>=to_timestamp($2)`,[P,semana()*604800-259200]))[0].n;
}
