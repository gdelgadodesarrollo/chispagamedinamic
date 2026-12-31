# Refugio Estelar · Evaluación de Juntos del 31 de diciembre de 2026

Versión local `39ca433`. Valoración de diseño centrada en la facilidad de jugar con otra persona. Cada columna vale hasta cinco puntos. La nota global es la media simple de los tres modos. La [crítica del 28 de diciembre](CRITICA-JUGABLE-2026-12-28.md) dio 16/20 al juego y excluyó expresamente las partidas en red. Son evaluaciones de distinto alcance.

| Modalidad | Entrar | Decisiones durante el juego | Jugar con quien quieres | Continuar o repetir | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cooperativo | 5 | 5 | 5 | 3 | 18/20 |
| Versus 1 vs 1 | 5 | 4 | 5 | 4 | 18/20 |
| Versus 2 vs 2 | 3 | 5 | 3 | 4 | 15/20 |

**Global de Juntos · 17/20.** Las notas expresan criterio de diseño. Las comprobaciones y las simulaciones que lo informan se detallan abajo.

## Hallazgos

- **Cooperativo.** Chispa interrumpe a los enemigos e Iria puede proteger, reparar y reanimar. El pase de estrella cambia según quién la lance. La pareja ya tiene progreso conjunto, pero una invitación nueva inicia Viaje 1 en Normal. El nivel desbloqueado se consulta para el selector de la sala. Recomiendo destacar «Continuar con [nombre]» con el nivel compartido, dejando «Desde el principio» como opción.
- **Versus 1 vs 1.** Las islas empiezan iguales y los sabotajes tienen defensas. Las partidas rápidas comienzan siempre en Viaje 2 en Normal. La búsqueda agrupa por modalidad, sin usar el desempeño en duelos. El nivel que se muestra proviene del progreso con estrellas. Probaría una preferencia suave por experiencia similar, ampliándola cuando haya poca gente. Mantendría las invitaciones entre amigos libres de esa condición.
- **Versus 2 vs 2.** La sala privada permite elegir compañero. En búsqueda rápida no se puede invitar a una persona como pareja y buscar dos adversarios. La propuesta lista a los demás sin distinguir aliado y rivales. Daría prioridad a «Formar equipo con [nombre]» y mostraría ambos equipos antes de aceptar.
- **Cambio de modalidad.** Al pulsar «Otra modalidad» se abandona la sala. Para quien suele jugar con la misma persona, conservar la pareja permitiría alternar cooperativo y duelo con una sola propuesta, sin volver a buscar al amigo.

## Incidencia reproducida en 2 vs 2 y corregida en local

Prueba aislada del servicio real `crearEncuentros` con conexiones en memoria y consultas sin vínculos ni progreso. Se usaron cinco perfiles ficticios.

1. Ana, Beto, Caro y Diego buscan PAREJAS en ese orden. Reciben una propuesta.
2. Ana, primera en la cola, pulsa «Buscar otro». Eva entra a buscar PAREJAS.
3. Beto, Caro, Diego y Eva son compatibles. Los cinco recibieron como último evento COLA. Al cancelar Ana, los cuatro siguieron en COLA.

La búsqueda anterior en [encuentros.js](../servicio/servicios/encuentros.js) solo intentaba formar una lista a partir del primer perfil. La prueba de regresión con cinco conexiones WebSocket locales falló antes del cambio por falta de PROPUESTA. Tras el cambio Beto, Caro, Diego y Eva reciben la misma propuesta sin que Ana cancele.

### Corrección y continuidad

Cada incorporación o reingreso comprueba las combinaciones que incluyen al recién llegado, por orden de espera y respetando los rechazos en ambas direcciones. Si una selección parcial bloquea el grupo, se prueba la siguiente. Quitar a alguien de la cola no crea combinaciones nuevas entre los demás.

Esquema en memoria por proyecto — perfil → conexión → cola por modalidad → propuesta → sala aceptada. Sin migración ni cambios del canal v1.

Plan de ejecución para Codex en un cambio atómico — reproducir con cinco perfiles en `node herramientas/probar-salas.mjs encuentros`, corregir la búsqueda y repetir la prueba. Pasaron el rechazo, las invitaciones y la unanimidad en duelo y parejas. También pasaron las pruebas locales de preparativos, Taller móvil simulado, Viaje, guardado, reglas, núcleo, dúo y partida rápida. Pendiente medir con usuarios reales.

La prueba adicional `node herramientas/probar-juntos.mjs parejas` terminó sin errores de consola en los cuatro navegadores ni fallos del servicio.

## Pruebas locales de la evaluación anterior al arreglo

- `node herramientas/probar-salas.mjs encuentros` pasó las tres modalidades, cambio de compañero en dúo, permisos de amistad e invitación. No cubre el rechazo en 2 vs 2 descrito arriba.
- `node herramientas/probar-duo.mjs` pasó las comprobaciones de habilidades, recursos, pases de estrella, ausencias y repetición.
- `node herramientas/probar-versus.mjs 60` terminó sin fallos. Con dos pilotos de economía, semillas 100 a 159, cuatro escenarios y dificultad Normal, hubo 59 finales por puntos y uno por caída del refugio. Las islas ganaron 31 y 29 veces. Media de 4,3 minutos simulados y 1,4 robos. En las 59 partidas con primer poseedor registrado, ganó 41 veces quien obtuvo primero la estrella. La muestra inicial de cuatro partidas dio 4/4 y está incluida en las 60.
- [Evidencia anterior](EVIDENCIA.md) registraba 31/59 para la primera posesión. La diferencia merece revisión con jugadores humanos de experiencia semejante antes de cambiar el poder de la estrella. Estos ensayos no aíslan el efecto de capturarla primero.
- La evaluación se refiere a la versión local. No mide el tiempo de espera público, la red móvil real ni el equilibrio entre cuatro personas. No se modificó el juego ni se publicó ninguna versión durante la evaluación.
