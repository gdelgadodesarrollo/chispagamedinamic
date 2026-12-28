# Auditoría de La estrella robada

**Conclusión** · El plan original de `cec92ad` tiene 83 tareas. La revisión `51c01ae` marca las 83, pero hay requisitos parciales, desviaciones y pruebas pendientes. Esta revisión conserva el historial de las casillas y usa este archivo como lista de reapertura. El juego local y el servicio de salas tienen implementaciones y pruebas diferenciadas.

## Incidencias prioritarias

### A1 · El primer intento diario admite reinicios (10.3, 10.4)

- [x] Conservar en el servidor el avance confirmado del intento oficial. Al recargar, continuar desde ahí o cerrar el intento según una regla pública de desconexión. La práctica queda separada.
- **Hallazgo** · En `servicio/servicios/partidas.js` la reserva devuelve el mismo identificador, pero el cierre valida una repetición enviada al final. La práctica requiere que exista una reserva, sin exigir un cierre. [EVIDENCIA.md](EVIDENCIA.md) reconoce que puede reiniciarse. La unicidad de la entrega no demuestra que fuese la primera partida jugada.
- **Prueba de cierre** · Reservar, comprar, cambiar de pestaña, recargar y reconectar. Comprobar el mismo paso, oferta y oro. Intentar practicar con el oficial abierto y presentar dos finales distintos. Solo debe valer la continuación auténtica.

### A2 · Las clasificaciones mezclan condiciones distintas (08.4–08.5, 10.5, 13.3)

- [x] Conservar y filtrar por escenario, variante, reglas, modo y ayudas. En rescates incluir la derrota de origen y el punto de intervención. Mantener una vista general rotulada aparte.
- **Reproducción local** · Se llamó a `clasificar` de `juego/salon.js` con dos perfiles y victorias de rescate sintéticas del mismo nivel, orígenes 1 y 2. Al solicitar origen 1 devolvió ambos identificadores. La función no admite ese filtro. El contrato de `servicio/contratos.js` y la consulta de `servicio/repositorios/juego.js` tampoco ofrecen origen ni variante. La pantalla de `juego/en-linea.js` omite modo y ayudas al pedir la tabla general aunque el servicio admite esos dos filtros.
- **Prueba de cierre** · Dos derrotas del mismo nivel y dos intervenciones sobre una de ellas. La tabla de esa derrota debe contener únicamente sus dos intervenciones elegibles. Repetir con y sin Taller y entre Relámpago y Viaje.

### A3 · Conquistador usa otro desempate (08.4, 10.5, 12.6)

- [x] Ordenar por victorias del periodo y diferencia de rondas. Permitir consultar el puesto fuera de la primera página, con el mismo criterio de visibilidad y borrado lógico del resto de tablas.
- **Hallazgo** · La consulta `versus` en `servicio/repositorios/juego.js` ordena por victorias y después por cantidad de partidas ascendente. Limita a 20 filas, carece de periodo y no filtra explícitamente las bajas lógicas de resultado, participante y perfil. La tabla general sí dispone de paginación.
- **Prueba de cierre** · Dos perfiles con iguales victorias, distinta diferencia de rondas y distinto número de partidas. Incluir una amistosa, una partida antigua, una baja y más de veinte perfiles. Comprobar el orden y el puesto propio.

### A4 · El progreso permanece en el dispositivo (10.1–10.2, 11.7)

- [x] Completar la conciliación de perfil local y cuenta, con vista previa, progreso individual, inventario y movimientos idempotentes. Verificar la acreditación de ambos jugadores tras reconectar. Si se decide mantener las compras exclusivamente locales, registrar esa reducción de alcance.
- **Hallazgo** · Hay identidad en línea, progreso de pareja y copia manual. Las migraciones de `servicio/migraciones` no contienen los catálogos de objetos, inventario y movimientos previstos. `servicio/rutas.js` carece de `GET /yo/progreso`. Cambiar de dirección o aparato exige trasladar el progreso manualmente, como explica [JUGAR-JUNTOS.md](JUGAR-JUNTOS.md).
- **Prueba de cierre** · Vincular desde dos dispositivos, importar la misma copia dos veces y completar una campaña a dos con corte al acreditar. No duplicar saldo ni transformar marcas heredadas en oficiales.

## Otros ajustes y pruebas pendientes

| ID y tareas | Diferencia observada | Qué falta para cerrar |
|---|---|---|
| A5 · 03.4 | Veta remota y terremoto modifican partes del terreno. No hay trazados completos alternativos por nivel. | Probar al menos un trazado alternativo donde cambie la defensa y su regreso al mapa base si falla la validación. El plan no exige rehacer todos los niveles. |
| A6 · 03.5, 15.2 | La matriz final publicada usa pilotos sin Taller. En 21, 35 y 55 de 200 condiciones de Normal, Difícil y Pesadilla respectivamente, ninguna apertura probada ganó. Esto no demuestra que sean imposibles. | Repetir por semilla con y sin Taller. Revisar en especial el nivel 15 y la Colmena. Guardar casos concretos, aperturas vencedoras y tiempos de victoria y derrota separados. |
| A7 · 11.3, 11.6 | Las construcciones son comunes desde el inicio. No se ceden. El ajuste publicado de amenaza es 2,5 tras probar el doble con pilotos. | Implementar cesión si se mantiene el requisito o aceptar explícitamente propiedad compartida. Comparar también 1,6 en condiciones equivalentes y medir con dos personas antes de afirmar que la dificultad se duplicó. |
| A8 · 13.1 | `juego/principal.js` publica y trata de copiar el enlace al pulsar «Pedir rescate». Explica el alcance después. `juego/en-linea.js` fija tres días y omite la visibilidad, aunque el contrato admite amigos. | Mostrar contenido compartido, destinatarios, plazo y revocación antes de publicar. Verificar que cancelar no crea un rescate y que se puede elegir amigos o código. |
| A9 · 15.2–15.6 | Las pruebas automatizadas en Chrome y base local no acreditan el funcionamiento en equipos físicos, internet ni PostgreSQL externo. | Probar PC y teléfono físicos, Safari y Firefox, dos redes distintas, reconexión y restauración en PostgreSQL real. Medir fluidez con fusiones y dos héroes. Anotar resultados de jugadores nuevos y veteranos. |

## Cobertura del plan original

Los rangos incluyen todas las tareas. Una prueba de una fase acredita los casos que ejercita. Las diferencias identificadas arriba siguen abiertas aunque la prueba automatizada pase.

| Tareas | Evidencia de implementación consultada | Seguimiento |
|---|---|---|
| 00.1–00.4 | `aperturas.mjs`, pilotos y ejemplos v1 | Conservar línea base |
| 01.1–01.4 | Órdenes, guardado, esquemas, repeticiones y prueba de semilla 21 | A9 para otros motores de navegador |
| 02.1–02.6 | Ofertas, pronóstico, repetición y variante nueva | A6 para eficacia de aperturas |
| 03.1–03.5 | Escenarios y caminos dinámicos | A5 y A6 |
| 04.1–04.5 | Estrella, seis destinos, robo y recuperación | Pruebas de reglas y juego |
| 05.1–05.4 | Seis fusiones, consumo y cañón de oro | A9 para fluidez móvil |
| 06.1–06.6 | Terreno vivo, apuestas y Relámpago | A6 para duración real |
| 07.1–07.7 | Adaptación y jefes en reglas y simulaciones | A6 |
| 08.1–08.5 | Perfiles y Salón de la Fama | A2 y A3 |
| 09.1–09.5 | Repetición, segunda heroína, rescate y archivos | A2 para comparación |
| 10.1–10.5 | Servicio, migraciones, cuentas, retos y tablas | A1–A4 y A9 |
| 11.1–11.7 | Salas, Iria, pase, fondo común y reconexión | A4, A7 y A9 |
| 12.1–12.6 | Dos islas, árbitro, guardián y sabotajes | A3 y A9 |
| 13.1–13.4 | Código, ramas, bandeja, caducidad y retirada | A2 y A8 |
| 14.1–14.4 | Hogar, trajes, trabajadores, museo, opciones y repetición | A9 para dispositivos físicos |
| 15.1–15.6 | Construcción, pruebas, medidas y guía de juego | A6 y A9 |

## Verificación de esta auditoría

Se comprobó en memoria que la construcción de las fuentes con esbuild coincide con `index.html` tras normalizar los finales de línea. Las cifras de equilibrio indicadas arriba proceden de [EVIDENCIA.md](EVIDENCIA.md). No se repitió el estudio de balance completo.

### Ejecuciones del 28 de diciembre de 2026

| Prueba | Resultado observado |
|---|---|
| `node herramientas/todo.mjs` con Node 24.22.3 | 18 de 19 programas pasaron en la primera ejecución. Una comprobación falló en `probar-arranque.mjs`, al exigir un mensaje claro cuando el puerto está ocupado. El proceso general terminó con código 1. |
| `node herramientas/probar-arranque.mjs` por separado | 17 de 17 correctas, incluido el doble arranque. Con este reintento se observaron las 561 comprobaciones correctas entre las dos ejecuciones. No fue una pasada limpia en paralelo. |
| `node herramientas/probar-web.mjs` | Cinco comprobaciones correctas en GitHub Pages con Chrome en modo móvil. Llegó al título, presentó la interfaz táctil, entró al primer nivel, permitió escribir en almacenamiento local y no registró errores. No prueba sincronización ni el servicio multijugador en internet. |
| Firefox 162 sin ventana, perfil temporal y servidor local | El HTML local llegó al título y, tras invocar `juego.empezar(0)`, entró en juego y avanzó más de un segundo. Pendientes una partida completa, restauración, paridad de repeticiones y multijugador en este navegador. |

### A10 · Estabilidad de la prueba de arranque (15.1)

- [x] Repetir el doble arranque con carga controlada. En `herramientas/probar-arranque.mjs` la segunda instancia tiene un límite de 30 segundos y se comprueban simultáneamente código de salida y texto de error. Registrar duración, estado, motivo de terminación y mensaje depurado para distinguir una demora de un fallo real. El primer fallo no permite determinar la causa. Cerrar cuando se compruebe de forma estable el aviso y la primera instancia siga disponible.

**Orden recomendado** · Corregir A1–A3 antes de interpretar las clasificaciones como comparables. Resolver A4 y A8 antes de ampliar el uso entre cuentas. Repetir A10 y completar los controles de A5–A7 y A9 con evidencia por dispositivo, modo y versión. Esta auditoría solo cambia documentación.

## Cierre (28-12-2026, tarde)

| ID | Estado | Evidencia |
|---|---|---|
| A1–A4, A8 | Hecho | Confirmación `3eac285`. `probar-servicio` (61), `probar-cuentas` (29), `probar-juntos` (50 comprobaciones). |
| A5 | Hecho | Al repetir un nivel puede salir otro terreno: 9 por nivel. `probar-nemesis.mjs` comprueba 171 en los niveles 2 a 20: todos distintos, con los mismos sitios para construir, y se guardan y cargan igual. Si no hubiera uno válido se juega el de siempre. Con pilotos, 81 % de victorias en el de siempre (133 partidas) y 63 % en los otros (147). |
| A6 | Hecho | `node herramientas/matriz.mjs`. Caso por caso, con semilla y apertura vencedora, en `docs/medidas/`. Resumen abajo. |
| A7 | Aceptado y comparado | Las construcciones a dos son **propiedad compartida**; no se ceden. Presión 1,6: el dúo gana 90 % de 20. Presión 2,5: 80 % de 20 (solo: 75 %). Se queda 2,5. Son pilotos: falta medirlo con dos personas. |
| A9 | **Sin hacer** | No se puede comprobar desde aquí: necesita teléfonos físicos, Safari, dos redes distintas y un PostgreSQL externo. |
| A10 | Hecho | El segundo arranque se repite tres veces y anota duración, salida, señal y mensaje: 0,7 / 0,5 / 0,5 s, salida 1, con el aviso correcto y el primero sigue atendiendo. |

**A6, niveles 1 a 20, tres aperturas por condición (pilotos):**

| | Gana | Condiciones que no ganó ninguna apertura | Victoria | Derrota | Nivel 15 | Bachacos |
|---|---|---|---|---|---|---|
| Normal, sin Taller | 67 % | 8 de 80 | 3,8 min | 3,1 min | 6 de 12 | 79 % |
| Normal, con Taller | 69 % | 8 de 80 | 3,8 min | 2,9 min | 11 de 12 | 76 % |
| Pesadilla, sin Taller | 38 % | 20 de 60 | 3,8 min | 3,1 min | 1 de 9 | 22 % |
| Pesadilla, con Taller | 37 % | 23 de 60 | 3,9 min | 3,0 min | 3 de 9 | 30 % |

Que ningún piloto gane una condición no demuestra que sea imposible. El Taller casi no cambia el resultado: no hace falta para avanzar. Los Bachacos en Pesadilla son lo más duro y conviene vigilarlos.
