# Refugio Estelar · La estrella robada

**Guía de implementación para Claude Code** · Proyecto `F:\Gametorre` · 28 de diciembre de 2026  
**Estado inicial** · Propuesta documentada. Todas las tareas de programación siguen pendientes.  
**Base inspeccionada** · Rama `main`, revisión `3d535f0`. Verificar el estado del árbol al reanudar.

## Encargo y punto de partida

El jugador ya conoce una apertura que le permite superar casi cualquier nivel. Quiere partidas cortas, intensas y distintas, saber qué cambia antes de gastar, comparar récords y jugar con otra persona. El objetivo de diseño es que al repetir un escenario tenga sentido cambiar la primera compra, el lugar que se protege y la forma de ganar.

**Primera entrega jugable** · En «Viaje 2 · Dos frentes», mostrar dos oportunidades antes de construir. Elegir una cambia los enemigos y la economía desde la primera oleada. Dejar jugar hasta el final, guardar, recuperar tras cerrar y elegir entre repetir las condiciones o recibir otras. Usar este nivel para probar el cambio antes de extenderlo a los veinte. Esta entrega funciona sin conexión.

**Cómo empezar** · Leer este archivo completo, [VIAJE.md](VIAJE.md) y [MOVIL.md](MOVIL.md). Revisar la última entrada de continuidad al pie. Empezar en F00 y seguir en orden de dependencias. Cada casilla corresponde a un commit pequeño con código, prueba y evidencia. Mantener el juego utilizable al cerrar cada tarea. Si una prueba depende de un teléfono o un servicio ausente, anotarlo y continuar con las tareas independientes. Al recibir el encargo de programar, ejecutar el trabajo y dejarlo probado en disco.

### Evidencia del problema

Se comparó el plan de oleadas de cada nivel del Viaje con las semillas de partida 1 a 100, usando `sortearOleadas` y la derivación de semilla de `crearPartida`. Se compararon los grupos, rutas y tiempos de aparición. Fue una inspección del generador, sin jugar combates completos.

| Observación | Resultado de la comprobación |
|---|---|
| Misma composición y rutas en las dos primeras oleadas al repetir el nivel | 20 de 20 niveles |
| Variación de grupos en la tercera oleada | 20 de 20 niveles |
| Mismos grupos en la última oleada | 20 de 20 niveles |
| Con el oro inicial base se pueden pagar dos minas y una torre de nivel 2 | 18 de 20 niveles. Cuestan 220 y sobran 10. Los otros dos carecen de minas |

El mapa de cada nivel usa una semilla fija y la primera carta llega después de la primera defensa. Hay variaciones de tesoros y combate. Las pruebas de [viaje.mjs](../herramientas/viaje.mjs) alternan dos planes de [jugadores.mjs](../herramientas/jugadores.mjs) que comparten las primeras doce metas de gasto en el Viaje. Esas pruebas por sí solas no demuestran que existan aperturas competitivas diferentes.

### Experiencia propuesta

| Modalidad | Duración objetivo por partida | Qué decide el jugador |
|---|---|---|
| Relámpago | 2–3 min | Una apuesta inicial, una transformación y un cierre rápido |
| Viaje | 4–6 min | Apertura, ubicación de la estrella, riesgo y evolución |
| Jefe | 5–7 min | Cómo contrarrestar la mecánica de cada jefe |
| Cooperativo | 6–8 min | Cómo dividir los frentes y cuándo pasar la estrella |
| Versus | 4–6 min | Cuándo disputar la estrella, atacar o protegerse |
| Supervivencia | Hasta caer | Cuánto arriesgar para superar la mejor oleada |

Estos tiempos, los límites y las reglas nuevas son hipótesis de diseño para probar. Medir tiempo de simulación y duración real por separado, distinguiendo victorias y derrotas. Informar la distribución, la dificultad, las ayudas, el equipo del Taller y si jugaron personas o simuladores.

**Ritmo del Viaje** · Primera oleada para ejecutar la apuesta, segunda para tentar al jugador, tercera para cambiar el terreno, cuarta para conseguir una evolución y quinta para resolver la amenaza. Mantener la sexta de los picos para el jefe. Evitar que todos los sucesos compitan por la atención a la vez. Las decisiones se anuncian con icono, texto breve y marcas sobre el terreno.

**Ejemplo de partida** · En «Dos frentes» hay oro al oeste y llegan urracas por ese flanco. El jugador elige escoltar una caravana al este, construye una barrera y deja que Chispa defienda la ruta. Durante la tormenta traslada la estrella a la barrera. Una urraca logra llevársela, Chispa la alcanza antes del portal y usa la estrella recuperada para cargar el cañón de la última defensa. En la revancha puede elegir explotar la veta y atraer a las urracas hacia una emboscada.

## Diseño técnico

### Qué conservar y dónde trabajar

| Fuente actual | Responsabilidad y cambio compatible |
|---|---|
| [juego/viaje.js](../juego/viaje.js), [niveles.js](../juego/niveles.js), [mapa.js](../juego/mapa.js) | Mantener los identificadores, el orden de `TODOS`, los tres clásicos, el sin fin, los veinte niveles, sus reglas, zonas y picos. Añadir catálogos y versiones de escenarios por separado. |
| [juego/nucleo.js](../juego/nucleo.js) | Extraer reglas puras de partida por dominio. Un único avance de la simulación para navegador, pruebas y servidor. Mantener un adaptador para partidas anteriores. |
| [juego/principal.js](../juego/principal.js), [pagina.html](../juego/pagina.html), [tactil.js](../juego/tactil.js) | Separar pantallas, mando, presentación y coordinación. Conservar construcción por proximidad, disparo automático, pulso y habilidad equipada. |
| [juego/vista.js](../juego/vista.js), [efectos.js](../juego/efectos.js), [sonido.js](../juego/sonido.js), [consejos.js](../juego/consejos.js) | Consumir eventos de la simulación para explicar, animar y sonorizar. Mantener el aspecto de Chispa y las optimizaciones móviles. |
| [juego/memoria.js](../juego/memoria.js) | Aislar persistencia detrás de repositorios de perfil, progreso, partida, historial y repeticiones. Mantener estrellas, cristales, compras, equipo, dificultad, ritmo y puntos de retorno. |
| [herramientas/construir.mjs](../herramientas/construir.mjs), [servir.mjs](../herramientas/servir.mjs) | Regenerar `index.html` con `npm run construir`. Editar las fuentes. El servidor móvil actual entrega únicamente el HTML. Conservar ese arranque y separar el servicio opcional de salas y resultados. |

**Brechas actuales** · La simulación depende del tiempo del fotograma y comparte azar entre acciones. La persistencia usa JSON local sin un esquema versionado completo. El historial redondea minutos y carece del registro de órdenes. Los guardados se realizan entre oleadas. El juego parte de un héroe y no existe una autoridad compartida para validar récords o sincronizar sesiones. El cliente sin conexión debe seguir funcionando si el servicio de red está apagado.

### Límite de responsabilidades

- **Cliente** · Entrada de teclado, mando y táctil → órdenes normalizadas → simulación local o sesión remota → eventos → vista y audio. La interfaz no decide daño, premios, puntuación ni propiedad de la estrella.
- **Dominio compartido** · Separar generador de escenarios, oleadas, economía, estrella, fusiones, terreno, jefes, puntuación y repeticiones. Usar módulos JavaScript sin DOM, WebGL ni acceso directo a almacenamiento. Centralizar estados, costes, intervalos, límites y coeficientes en catálogos con versión.
- **Servicio opcional propuesto** · Node.js y PostgreSQL. Rutas HTTP y canal de juego → controladores → servicios por dominio → repositorios. Validar DTO de entrada y salida con Zod estricto. Las sesiones oficiales ejecutan la misma simulación en el servidor. Las partidas libres locales se conservan aunque nunca se cree una cuenta.
- **Coherencia** · Paso fijo, contador entero de pasos, orden estable de acciones simultáneas y flujos de azar separados para escenario, oleadas, cartas, botín y combate. Separar efectos visuales. Conservar estado de cada generador, identificadores y órdenes pendientes. Cuantizar entradas y comparar estados en Node y navegador antes de confiar en una repetición.
- **Configuración** · Variables propuestas `DATABASE_URL`, `SESSION_SECRET`, `ALLOWED_ORIGINS` en el servidor y `API_BASE_URL` pública opcional. Validarlas al iniciar el servicio. Documentar nombres en un ejemplo sin valores reales, excluir `.env` y mantener credenciales fuera del paquete web. En ausencia de servicio, mostrar opciones locales y el estado de conexión.

### Guardado, identidad y migración compatible

1. Leer las claves existentes `refugio-progreso`, `refugio-partida` y `refugio-historial` sin sobrescribirlas al migrar. Validarlas, conservar copia y crear un perfil local heredado con identificador estable. En v1 el índice del progreso empieza en cero y el nivel del historial está desplazado en uno. Traducirlos con la tabla de orden original y verificar niveles clásicos y Viaje por separado.
2. Mantener el lector v1 y la definición de nivel original para terminar campañas en curso. Una partida antigua carece de la información para reconstruir una repetición exacta. Etiquetar su tiempo como aproximado y excluirla de marcas oficiales. Preservar las estrellas, los récords del sin fin y los puntos previos a la derrota.
3. Guardar el progreso nuevo en una transacción de IndexedDB con perfil, versión de formato, versión de reglas y generación anterior recuperable. Validar con JSON Schema estricto antes de activar la nueva generación. Conservar un respaldo exportable. Si el almacenamiento está bloqueado o lleno, permitir jugar en memoria, indicar el riesgo y ofrecer exportación al usuario.
4. **Punto de retorno** para continuar entre oleadas y **captura completa** para repetir, rescatar o reconectar tienen usos distintos. La segunda incluye reloj, equipo original, héroes, trabajadores, enemigos, efectos, proyectiles, pagos parciales, monedas, entidades, colas, cartas, terreno, estrella, estados de azar y siguiente identificador. No convertir automáticamente los pagos y las monedas en oro al restaurar una captura.
5. Registrar una orden por cambio de entrada con paso, jugador, secuencia y parámetros validados. Conservar capturas periódicas, resumen por oleada y versión del simulador. Si una versión deja de ser reproducible, mantener su resultado histórico e informar al abrir la repetición. Separar las ramas de rescate de la derrota original.
6. Aislar documentos locales por `proyecto_id` y `perfil_id`, con claves e índices compuestos, versión, identificador y campos de auditoría. Validar referencias y pertenencia al leer, importar y exportar. La migración debe poder ejecutarse dos veces sin duplicar premios. Mantener la lectura anterior hasta comprobar la conversión y el retorno.

**Regresión comprobada en la base** · Viaje 1, Normal, semilla 21, pasos de 1/60 s y estrategia «receta fija». Tras guardar al llegar a la primera carta, tomar la primera opción y adelantar en ambas ramas, el primer soldado de la segunda oleada apareció con velocidades distintas, 1,62816 en la partida continua y 1,74880 al restaurar. Reproducir el caso como prueba automatizada del nuevo formato.

### Entidades y relaciones

Modelo propuesto para el servicio opcional en tercera forma normal. La misma separación guía las colecciones locales. Cada fila tiene su propia clave primaria `id`, `created_at`, `updated_at`, `deleted_at` y `created_by`. Los datos de negocio llevan `proyecto_id` obligatorio. `created_by` referencia al actor del proyecto, incluido un actor de sistema inicial creado en la misma transacción. En la raíz proyecto, el creador se resuelve dentro de ese proyecto. Usar claves externas diferibles para el alta inicial.

```mermaid
erDiagram
    PROYECTO ||--o{ ACTOR : agrupa
    ACTOR ||--o| PERFIL : identifica
    PERFIL ||--o{ PROGRESO : alcanza
    NIVEL ||--o{ PROGRESO : registra
    PERFIL ||--o{ INVENTARIO : posee
    OBJETO ||--o{ INVENTARIO : desbloquea
    PERFIL ||--o{ MOVIMIENTO : obtiene
    NIVEL ||--o{ ESCENARIO : admite
    REGLAMENTO ||--o{ ESCENARIO : define
    ESCENARIO ||--o{ RETO : programa
    ESCENARIO ||--o{ PARTIDA : determina
    SALA o|--o{ PARTIDA : aloja
    SALA ||--o{ MIEMBRO : invita
    PERFIL ||--o{ MIEMBRO : acepta
    PARTIDA ||--|{ EQUIPO : organiza
    EQUIPO ||--|{ PARTICIPANTE : integra
    PERFIL ||--o{ PARTICIPANTE : juega
    EQUIPO ||--o| RESULTADO : obtiene
    PARTIDA ||--o{ CAPTURA : conserva
    PARTICIPANTE ||--o{ ORDEN : emite
    RETO ||--o{ INTENTO : recibe
    PARTIDA ||--o| INTENTO : representa
    PARTIDA ||--o{ RESCATE : origina
    RESCATE ||--o{ RAMA : admite
    PARTIDA ||--o| RAMA : materializa
    PERFIL ||--o{ VINCULO : solicita
    PERFIL ||--o{ VINCULO : recibe
```

| Grupo | Relaciones, claves e índices de consulta |
|---|---|
| Identidad | `proyecto`, `actor` y `perfil(actor_id)`. Identidad externa única por proveedor y sujeto. Índice único de alias normalizado por proyecto. `vinculo(solicitante_id, destinatario_id, estado)` referencia dos perfiles distintos, pareja única y vista de amistades aceptadas. |
| Catálogos y configuración | `nivel(codigo)`, `objeto(codigo, tipo)`, `reglamento(version)` y `escenario(nivel_id, reglamento_id, semilla, modo, dificultad)`. Versiones inmutables. `reto(escenario_id, inicio_utc, fin_utc)` indexado por vigencia. Parámetros de reglas y guiones con esquema validado. |
| Progreso | `progreso(perfil_id, nivel_id, dificultad, estrellas)` e `inventario(perfil_id, objeto_id)` únicos por sus referencias y dificultad cuando corresponda. `movimiento(perfil_id, origen, referencia, cantidad)` registra cristales una vez por operación. Calcular saldo desde movimientos. |
| Salas y juego | `sala`, `miembro(sala_id, perfil_id)`, `partida(escenario_id, sala_id?, estado)`, `equipo(partida_id, puesto)`, `participante(equipo_id, perfil_id, personaje)`. Índices por sala, estado, participante y partida. Un perfil ocupa un solo puesto por partida, incluso ante dos altas simultáneas. |
| Evidencia | `captura(partida_id, paso, formato, datos)` y `orden(participante_id, secuencia, paso, accion, parametros)`. Unicidad por partida y paso, o participante y secuencia. Índice de reproducción por participante y paso. Validar documentos de órdenes y capturas por versión. |
| Competición | `intento(reto_id, partida_id)` con partida única. Verificar que el escenario coincide. `resultado(equipo_id, estado_validacion, victoria, pasos, puntos, daño, gasto, oleadas)` con equipo único. Índices de resultados validados por puntos y pasos, y partidas por escenario y fecha. Las tablas de posiciones son vistas recalculables. |
| Rescates | `rescate(partida_origen_id, paso_inicio, visibilidad, vence_en)`, `rama(rescate_id, partida_derivada_id)`. Índices por origen, vigencia y derivada única. El autor y los colaboradores se resuelven desde los participantes. |

Aplicar `proyecto_id` como primer componente de los índices y las restricciones únicas de negocio. Para cada FK interna exigir correspondencia compuesta `(proyecto_id, referencia_id)` con `(proyecto_id, id)`. Toda operación de repositorio filtra el proyecto de la sesión y la visibilidad, incluido el ranking mundial del juego. Excluir registros con borrado lógico. Las claves de idempotencia de cobros y resultados se conservan tras dar de baja. Mantener los catálogos separados de hechos y datos derivados. Los cambios de esquema llevan migración, prueba sobre copia y procedimiento de recuperación.

### Contratos de red propuestos

Raíz HTTP `/api/v1`. Autenticación y pertenencia al proyecto antes de consultar datos privados. Autorización por sala, perfil o invitación, según corresponda. El servidor resuelve la identidad de la sesión. Los mensajes del navegador expresan intenciones. Validar entradas, respuestas y eventos con contratos compartidos. Versionar cualquier cambio incompatible.

| Operación | Contrato mínimo |
|---|---|
| `GET /yo`, `PATCH /yo`, `GET /yo/progreso` | Perfil propio, alias y avatar permitidos, progreso y versión. Resolver conflictos de guardado sin sumar compras ni estrellas dos veces. |
| `POST /vinculos`, `PATCH /vinculos/{id}` | Solicitar, aceptar o quitar amistad. Solo el destinatario acepta. |
| `GET /retos/diario`, `GET /clasificaciones` | Reto vigente con reglamento y fin UTC. Clasificación paginada por categoría, modo, dificultad, escenario, periodo y ámbito. |
| `POST /salas`, `POST /salas/{id}/ingresos` | Crear o unirse mediante invitación limitada. Devolver plaza, estado y datos de conexión para el participante. |
| `POST /partidas`, `GET /partidas/{id}`, `GET /partidas/{id}/repeticion` | Fijar las condiciones de inicio. Consultar estado, resultado y repetición autorizada. El servidor calcula y confirma el resultado una sola vez. |
| `POST /rescates`, `POST /rescates/{id}/ramas`, `GET /yo/rescates` | Compartir una derrota propia por decisión expresa, iniciar una rama y consultar desenlaces. Permitir revocar con `DELETE /rescates/{id}`. |
| WebSocket `/api/v1/juego` | Conexión autenticada por participante. Órdenes con versión, partida, secuencia, paso y acción. Responder con confirmación, eventos y correcciones de estado. Reconectar desde el último paso confirmado y una captura válida. |

Crear recursos con 201, lecturas y cambios válidos con 200 y bajas sin cuerpo con 204. Centralizar errores con código estable, mensaje en español e identificador de solicitud. Usar 400 para formato inválido, 401 para sesión ausente, 403 para falta de permiso, 404 para recurso ausente, 409 para conflicto, 422 para regla incumplida, 429 para exceso de solicitudes y 500 para fallos internos. Validar límites de tamaño, frecuencia, secuencia y caducidad. Probar escrituras repetidas, datos ajenos y aislamiento entre proyectos.
