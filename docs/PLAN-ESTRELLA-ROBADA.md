# Refugio Estelar · La estrella robada

**Guía de implementación para Claude Code** · Proyecto `F:\Gametorre` · 28 de diciembre de 2026  
**Estado revisado** · Hay implementación en F00–F15. Las casillas reflejan el cierre inicial. Consultar los pendientes de la [auditoría de la versión 51c01ae](AUDITORIA-ESTRELLA-ROBADA.md) antes de dar el plan por cumplido. Las mediciones originales se conservan en [EVIDENCIA.md](EVIDENCIA.md).
**Base inspeccionada** · Rama `main`, revisión `3d535f0`. Verificar el estado del árbol al reanudar.

## Encargo y punto de partida

El jugador ya conoce una apertura que le permite superar casi cualquier nivel. Quiere partidas cortas, intensas y distintas, saber qué cambia antes de gastar, comparar récords y jugar con otra persona. El objetivo de diseño es que al repetir un escenario tenga sentido cambiar la primera compra, el lugar que se protege y la forma de ganar.

**Primera entrega jugable** · En «Viaje 2 · Dos frentes», mostrar dos oportunidades antes de construir. Elegir una cambia los enemigos y la economía desde la primera oleada. Dejar jugar hasta el final, guardar, recuperar tras cerrar y elegir entre repetir las condiciones o recibir otras. Usar este nivel para probar el cambio antes de extenderlo a los veinte. Esta entrega funciona sin conexión.

**Cómo empezar** · Leer este archivo completo, [VIAJE.md](VIAJE.md) y [MOVIL.md](MOVIL.md). Revisar la última entrada de continuidad al pie. Empezar en F00 y seguir en orden de dependencias. Cada casilla corresponde a un commit pequeño con código, prueba y evidencia. Mantener el juego utilizable al cerrar cada tarea. Si una prueba depende de un teléfono o un servicio ausente, anotarlo y continuar con las tareas independientes. Al recibir el encargo de programar, ejecutar el trabajo y dejarlo probado en disco.

### Relación con el análisis competitivo

[ANALISIS-COMPETITIVO.md](ANALISIS-COMPETITIVO.md) recoge alternativas que pueden probarse con las mismas herramientas. Para evitar programar dos versiones a la vez, adoptar estas decisiones iniciales y conservar la comparación en el informe de equilibrio.

- **Aperturas** · Presentar dos ofertas por partida. Constructor, Minero y Aventurera son candidatos adicionales al catálogo de F03. Si se habilita cambiar el sorteo, ofrecerlo una vez en partida libre antes de confirmar. En un reintento conservar la situación.
- **Reto diario** · El primer intento oficial de cada perfil cuenta en la clasificación del día. Guardar las repeticiones posteriores como práctica con mejor marca personal. La reanudación autorizada conserva el identificador original. Dos peticiones simultáneas del mismo perfil y reto deben resolver el mismo intento.
- **Cooperativo** · Tras generalizar los héroes en F09, probar dos mandos locales o WASD y flechas con habilidades independientes. Comparar la amenaza doble solicitada con el factor 1,6 sugerido en el otro análisis. Registrar duración y dificultad reales antes de decidir el equilibrio final. Mantener la opción de jugar en dos dispositivos.
- **Versus** · El reto asíncrono de F10 permite medirse a horas distintas. La guerra de las dos islas de F12 está pensada para enfrentarse en directo.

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
    RETO ||--o{ INSCRIPCION : admite
    PERFIL ||--o{ INSCRIPCION : registra
    INSCRIPCION ||--o{ INTENTO : recibe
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
| Competición | `inscripcion(reto_id, perfil_id)` única por pareja. `intento(inscripcion_id, partida_id, clase)` con partida única y un solo intento oficial por inscripción mediante índice único parcial. Verificar escenario y participante. `resultado(equipo_id, estado_validacion, victoria, pasos, puntos, dano, gasto, oleadas)` con equipo único. Índices de resultados validados por puntos y pasos, y partidas por escenario y fecha. Las tablas de posiciones son vistas recalculables. |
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

## Plan de ejecución para Codex y Claude Code

Orden sugerido de commits. Marcar cada casilla al pasar su prueba, con el identificador en el mensaje del commit y un asunto en español. Si una tarea necesita varios commits, conservar el identificador. Los títulos describen la entrega verificable. Cada fase debe poder desactivarse en partidas nuevas sin alterar las ya iniciadas. El registro de continuidad se actualiza al cerrar cada entrega.

| Entrega | Fases | Resultado para probar |
|---|---|---|
| A | F00–F02 | Dos frentes con arranques distintos, reanudación y revancha |
| B | F03–F06 | Viaje completo con estrella, fusiones, riesgos y escenarios cambiantes |
| C | F07–F09 | Jefes, Reina adaptable, Salón de la Fama local y rescate propio |
| D | F10–F13 | Clasificaciones compartidas, campaña en pareja, versus y rescate entre amigos |
| E | F14–F15 | Hogar, presentación y verificación final de las modalidades |

### F00 · Conservar la versión jugable y medir la apertura

**Inicio** · Sin dependencias. Revisar modificaciones de terceros antes de editar. Conservarlas y limitar cada commit a los archivos de su tarea.

- [x] **00.1** Registrar revisión, estado del árbol y pruebas actuales en un entorno de navegador aislado. Documentar qué funciona sin conexión, en móvil simulado y con almacenamiento denegado.
- [x] **00.2** Convertir la comprobación de las 100 semillas en una prueba repetible. Registrar grupos, rutas, primer y último ataque, oro, compras permitidas y valores de la versión anterior.
- [x] **00.3** Añadir al simulador estrategias con primeras compras distintas, al menos economía, barreras, torres y refugio con Chispa. Registrar cada compra con su paso y comparar las mismas semillas para todos los planes.
- [x] **00.4** Preparar ejemplos anónimos de progreso v1, partida a mitad de Viaje, derrota reintentable, historial y récord de supervivencia. Comprobar que los ejemplos se restauran en la versión inicial.

**Salida** · Informe repetible con resultados por estrategia y escenario. Una derrota o un fallo previo se conserva como evidencia. Trabajar por lotes reanudables y con concurrencia limitada.

### F01 · Hacer reproducible una partida

**Depende de F00**. Conservar la ruta de simulación v1 para guardados anteriores.

- [x] **01.1** Definir la partida por versión, nivel estable, semilla, dificultad, equipo, modo y ritmo. Crear generadores independientes y serializables. Probar que cambiar una partícula o abrir un menú no altera las cartas.
- [x] **01.2** Sustituir el tiempo variable de la nueva simulación por pasos fijos. Convertir mover, pagar, pulso, habilidad, rama, carta, adelanto y cambio de ritmo en órdenes con secuencia. Revisar el tiempo de construcción que hoy depende del ritmo.
- [x] **01.3** Introducir captura completa v2, lector v1, repositorio local y migración recuperable descritos arriba. Restaurar el equipo y la definición de nivel originales. Probar cierre durante guardado, cuota llena, documento corrupto y segunda migración.
- [x] **01.4** Grabar y reproducir órdenes. Comparar posición, recursos, enemigos, estado de azar y desenlace a 30, 60 y 120 Hz de presentación y en simulación sin gráficos. Cubrir el caso de la semilla 21, un pago parcial y un proyectil en vuelo.

**Salida** · Misma secuencia de estados relevantes con y sin pausa, cierre y reanudación. El usuario conserva progreso y controles. Las medidas de fluidez se evalúan aparte.

### F02 · Primer prototipo jugable en Dos frentes

**Depende de F01**. Para empezar, mantener la geometría del nivel 2 y variar los desafíos que llegan por cada camino.

- [x] **02.1** Crear el generador de pronósticos. Fijar para toda la partida las dos primeras oleadas, el flanco afectado, la regla ambiental, dos oportunidades compatibles y el anticipo del final. No consumir azar de combate al consultar la vista previa.
- [x] **02.2** Dibujar el mapa previo con rutas, amenazas, beneficio, coste y duración. Al señalar cada opción, resaltar lo que cambiaría. Esperar la confirmación antes de arrancar reloj y cobros. Permitir teclado y toque.
- [x] **02.3** Implementar «Pacto del mercader» con oro inicial extra y minas cerradas durante las dos primeras oleadas. Mostrar cuándo se reabren. Comprobar que se puede sobrevivir sin depender de una mina bloqueada.
- [x] **02.4** Implementar «Última guardia» con una torre legendaria prestada que se pierde al ser destruida. Definir cómo recibe daño y cómo vuelve a quedar disponible el espacio. Probar que la torre no reaparece al recargar.
- [x] **02.5** Añadir «Repetir condiciones» y «Nueva variante» al final. La primera reproduce mapa, oferta y amenazas y permite otra decisión. La segunda cambia el pronóstico y evita repetir la pareja cuando existen alternativas. Guardar la elección antes de gastar.
- [x] **02.6** Adaptar consejos y avisos. Comparar en idénticas condiciones las cuatro aperturas de F00. Registrar las diferencias de gasto, daño, victoria y duración, y probar ambas oportunidades en pantalla pequeña.

**Salida** · Jugar el nivel entero por ambas ramas. Debe haber escenarios en los que compense abrir con economía y otros con defensa o Chispa. Si una sola secuencia domina todas las alternativas, revisar costes, posición y amenazas antes de multiplicar el contenido.

### F03 · Extender el pronóstico a los veinte niveles

**Depende de F02**.

- [x] **03.1** Asignar a cada variante requisitos de nivel, caminos, edificios y dificultad. Validar combinaciones antes de ofrecerlas. Ejemplos incompatibles son bloquear las minas en «Sin minas» o exigir una compra del Taller que el jugador no posee.
- [x] **03.2** Añadir la veta remota con urracas, la tormenta anunciada sobre el norte y la caravana que concede trabajadores si llega. Mostrar objetivo, ruta, peligro, premio y alternativa si se pierde. Respetar el límite de trabajadores.
- [x] **03.3** Variar composición, llegada y dirección desde la primera oleada y el apoyo del combate final. Conservar las reglas características de cada nivel, los respiros y los picos 5, 10, 15 y 20. Mantener un aprendizaje gradual en «Primer paso».
- [x] **03.4** Habilitar mapas alternativos validados donde aporten decisiones. Verificar caminos transitables, círculos accesibles, alcance defensivo inicial, ausencia de solapamientos y límites de representación. Si falla el sorteo, usar un mapa válido conocido y registrar la causa.
- [x] **03.5** Ejecutar la matriz por nivel, variante, dificultad, apertura y equipo. Guardar resultados por semilla, con y sin ventajas del Taller. Revisar las combinaciones imposibles y los premios que permiten acumular recursos sin límite.

**Salida** · Toda variante ofertada coincide con el mapa jugado. Las semillas repetidas conservan condiciones. Cada nivel tiene alternativas significativas y las partidas v1 mantienen sus rutas.

### F04 · La estrella robada

**Depende de F02**. Integrar con F03 antes de completar el Viaje.

- [x] **04.1** Introducir una estrella única con estados de transporte, instalación, tránsito, caída, robo y recuperación. Una transición atómica cambia portador y efecto. Destacar la estrella y los enemigos marcados incluso fuera de cámara.
- [x] **04.2** Implementar recoger y colocar por proximidad y confirmación contextual. Mostrar el efecto al acercarse, respetar pagos y evitar otra fila permanente de botones. Usar una recarga visible de traslado para evitar distracciones infinitas.
- [x] **04.3** Programar los seis destinos de la tabla. Probar individualmente la activación, retirada, destrucción y carga de partida en cada destino.
- [x] **04.4** Añadir el robo. Los enemigos marcados persiguen la estrella y el resto mantiene la presión sobre el refugio. Mostrar la ruta de huida, el portal y la ventana para interceptar. Al derrotar al ladrón se recupera la estrella.
- [x] **04.5** Resolver el escape. Como regla inicial, perder la bonificación hasta terminar la oleada y devolver la estrella al refugio al comenzar la siguiente. Eliminar bloqueos al acabar el nivel o destruir el destino mientras viaja. Probar que nunca existen dos estrellas.

| Destino | Poder y contraparte |
|---|---|
| Mina | Aumenta la producción y atrae urracas. El oro debe recogerse. |
| Torre | Activa su forma legendaria mientras está instalada. Los marcados intentan desactivarla. |
| Barrera | Acumula golpes y explota al romperse. Retirar antes la estrella disipa la carga. |
| Refugio | Genera un escudo limitado. Reinstalarla no restaura la carga gratis. |
| Chispa | Se transforma, gana capacidad ofensiva y atrae la persecución. |
| Granja | Convierte trabajadores disponibles en milicianos. Al salir vuelven a producir y conservan su identidad. |

**Salida** · Una partida permite cambiar el objetivo enemigo, sufrir un robo, perseguir, recuperar y ganar. El riesgo y el efecto son visibles antes de confirmar el traslado.

### F05 · Fusiones que cambian la defensa

**Depende de F04**.

- [x] **05.1** Definir recetas, ubicación válida de los dos componentes, coste, resultado y posición final. Previsualizar alcance y edificios consumidos. Confirmar o cancelar sin gastar. Proteger el refugio, las rutas y los pagos activos.
- [x] **05.2** Implementar hielo con rayo, veneno con fuego y mortero con hielo. El fuego puede proceder de una barrera ígnea. Fijar las condiciones de cada reacción y limitar las cadenas a los blancos válidos.
- [x] **05.3** Implementar mina con torre, barrera con torre y dos torres de rayo. Mostrar el consumo de oro y permitir desactivar el gasto del cañón. Conservar los dos anclajes de la cerca como una sola estructura.
- [x] **05.4** Resolver la estrella instalada antes de consumir los componentes. Guardar la estructura resultante y el estado de ambos espacios. Actualizar trabajadores, cartas, consejos, reparaciones, ventas si existen y contadores de construcciones.

| Combinación | Resultado visible |
|---|---|
| Hielo y rayo | Tormenta que se propaga por enemigos congelados |
| Veneno y fuego | Nube inflamable que Chispa puede detonar con su pulso |
| Mortero y hielo | Meteoritos que dejan zonas de congelación |
| Mina y torre | Cañón alimentado con oro, con disparo básico si se agota |
| Barrera y torre | Fortaleza que dispara mientras resiste |
| Rayo y rayo | Cerca eléctrica que descarga al cruzarla |

**Salida** · Las seis recetas producen efectos diferentes con una elección real entre cobertura y potencia. Una cancelación, recarga o doble pulsación nunca duplica componentes ni consume dos veces.

### F06 · Escenarios vivos, ritmo y Doble o nada

**Depende de F03 y F05**.

- [x] **06.1** Crear la secuencia anuncio → zona señalada → decisión → efecto → resolución. Arbitrar prioridades con cartas, jefes y ayudas. Añadir iconos, contraste y señal sonora opcional. Evitar daños inevitables al aparecer.
- [x] **06.2** Añadir terremoto que abre una ruta, puente reparable o sacrificable e isla flotante que conecta caminos. Recalcular recorridos y objetivos sin teletransportar grupos, encerrar enemigos ni aislar al jugador.
- [x] **06.3** Añadir cráter con cristales, nave con tecnología recuperable y mercader en territorio peligroso. Definir cuándo se puede recoger cada premio y evitar que reaparezca al recargar.
- [x] **06.4** Añadir criatura neutral que aplasta ambos bandos y eclipse que desbloquea poderes temporales. Probar su retirada y la restauración exacta de efectos previos.
- [x] **06.5** Distinguir «Adelantar» en espera de «Doble o nada» durante el combate. Mostrar próxima amenaza y premio antes de solapar dos oleadas. Bloquear nuevos solapes hasta resolver ambas. Entregar una vez los premios y las cartas pendientes en orden. Desactivar en finales incompatibles.
- [x] **06.6** Incorporar Relámpago con objetivos condensados. Medir tiempos por modalidad, intervalos sin decisiones, duración de avisos y carga de pantalla. Ajustar la frecuencia de eventos y pausas, preservando el modo sin fin.

**Salida** · Probar los ocho sucesos del terreno y la apuesta tanto ganada como perdida. Ninguna ruta queda sin resolución ni se pueden duplicar premios o saltar el desenlace.

### F07 · Reina adaptable y siete jefes

**Depende de F06**.

- [x] **07.1** Registrar por perfil y nivel las primeras compras, el reparto del gasto, las especialidades, el tiempo cerca del refugio y el oro acumulado. Usar una ventana reciente limitada y permitir borrar o desactivar la adaptación.
- [x] **07.2** Elegir una respuesta legible según la tendencia anterior. Economía temprana atrae saboteadores, muchas torres traen interferencias, hielo repetido encuentra protección térmica, permanecer en casa arriesga edificios remotos y acumular oro atrae ladrones. Anticipar el cambio y dar una contramedida accesible. Congelar la respuesta en el pronóstico y excluirla de retos oficiales, versus y rescates históricos.
- [x] **07.3** Crear reglas comunes de entrada, señal, ataque, oportunidad de respuesta y recuperación para jefes. Conservar a la Reina Devoradora de las partidas antiguas. Distribuir los nuevos encuentros entre los picos y desafíos alternativos, sin exigir siete zonas nuevas.
- [x] **07.4** Incorporar al Coleccionista y a la Reina Espejo. Probar robo de una torre con estrella, devolución al terminar y copia con poderes limitados.
- [x] **07.5** Incorporar al Devoramundos y al Relojero. Separar los estados físicos reversibles de las compras, decisiones, premios y tiempo competitivo que se conservan.
- [x] **07.6** Incorporar al Mercader Oscuro y a la Colmena. Probar pactos rechazados y cierres de nidos, incluso si cae el último enemigo mientras se resuelve una invocación.
- [x] **07.7** Incorporar a la Reina Estelar. Combinar poderes anunciados según el historial o, en retos iguales para todos, mediante un guion predefinido. Verificar un desenlace posible con equipo base.

| Jefe | Decisión característica |
|---|---|
| Coleccionista | Recuperar la torre robada o exponerse a sus disparos para atacar al jefe |
| Reina Espejo | Gastar poderes ahora o reservarlos hasta que la copia deje de imitarlos |
| Devoramundos | Defender el desvío anunciado o salvar la construcción amenazada |
| Relojero | Aprovechar el regreso de enemigos a posiciones anteriores sin volver a cobrar |
| Mercader Oscuro | Aceptar una mejora que fortalece al jefe o rechazar el trato |
| Colmena | Sostener la línea o salir a destruir los nidos que regeneran tropas |
| Reina Estelar | Preparar una defensa ante la combinación anunciada de poderes conocidos |

**Salida** · Cada encuentro tiene una respuesta jugable, reconocible en móvil y reproducible por semilla. Ningún jefe requiere equipo comprado ni modifica el reglamento oficial según quién juegue.

### F08 · Salón de la Fama local

**Requiere F01**. Puede desarrollarse junto con F03–F07. Integrar categorías nuevas conforme existan los modos.

- [x] **08.1** Permitir perfiles locales distintos en el mismo dispositivo con alias, avatar, insignias, estadísticas, equipo y progreso separados. «Mis partidas» sigue abriendo el historial del perfil activo. Importar los datos previos en el perfil heredado.
- [x] **08.2** Medir tiempo por pasos activos desde el inicio confirmado hasta la resolución. Conservar también duración real, daño acumulado al refugio aunque se cure, gasto efectivo, riesgo cumplido, bajas y oleadas completas. Mostrar el tiempo preciso y la causa de una marca no elegible.
- [x] **08.3** Crear puntuación versionada. Para Estratega se propone sumar objetivos únicos cumplidos, bonificación por integridad mínima y apuestas resueltas, y descontar tiempo activo según el escenario. Centralizar pesos y topes, poner suelo en cero y desglosar el cálculo al terminar. Evitar ventajas por alargar oleadas o matar invocaciones infinitas.
- [x] **08.4** Construir pantalla desde menú y resultado con récord personal, diferencia frente a la mejor marca, tabla por categoría y acceso a repetir condiciones. Filtrar por perfil, modo, dificultad, nivel, versión, variante y ayudas. Mostrar vacíos y empates.
- [x] **08.5** Separar intentos libres, reanudaciones, reintentos, rescates y resultados verificados. Fijar equipo disponible, ritmo, dificultad, reglas de pausa y oferta de cartas en el reto oficial. Un cambio libre se conserva en el historial. Una reconexión confirmada por el servidor no equivale a retroceder una oleada.

| Categoría | Orden y condición |
|---|---|
| Velocista | Menos pasos activos entre victorias comparables |
| Estratega | Más puntos validados y luego menos pasos |
| Intocable | Cero daño acumulado al refugio durante la victoria, después tiempo |
| Economista | Menor gasto neto válido al ganar, después tiempo. No descontar premios como si fueran reembolsos |
| Leyenda | Más oleadas completas en supervivencia, después puntuación |
| Dúo perfecto | Resultado conjunto en cooperativo, después tiempo de victoria |
| Conquistador | Victorias de versus durante el periodo, después diferencia de rondas. Separar amistosas |
| Desafío diario | Puntos del primer intento oficial del mismo reto del día, después tiempo |
| Rescate | Victorias sobre el mismo escenario de derrota, con su propia tabla |

**Salida** · Dos perfiles pueden competir por turnos en el mismo aparato y conservar sus marcas al cerrar. Ante igualdad completa compartir puesto y usar un identificador estable solo para paginar. Una curación no convierte el daño sufrido en partida intacta.

### F09 · Rescata mi derrota y repeticiones locales

**Requiere F01, F04 y F08**.

- [x] **09.1** Conservar capturas recientes en un búfer con tamaño limitado y las órdenes hasta la derrota. Al perder, ofrecer «Ver final», «Rescatarme» y, cuando haya servicio, «Pedir rescate». Definir un punto de entrada anterior al golpe decisivo.
- [x] **09.2** Generalizar el héroe individual a participantes con identificadores y poderes propios. Reproducir la derrota original sin intervención y verificar su desenlace antes de abrir una rama.
- [x] **09.3** En la rama, la Chispa original repite sus órdenes y el jugador controla un segundo héroe. Si la intervención impide una compra o elimina un objetivo, omitir la acción inválida y dejar constancia. No forzar el resultado original una vez que cambió el mundo.
- [x] **09.4** Guardar por separado derrota, intervención y final alternativo. Permitir ver ambos finales y volver a intervenir. Evitar volver a pagar recompensas de campaña o reemplazar una derrota por una victoria individual.
- [x] **09.5** Permitir exportar e importar un desafío local con versión, captura y órdenes validadas, sin credenciales ni datos privados. Rechazar archivos dañados, demasiado grandes o con referencias inválidas. Mostrar incompatibilidad sin perder la partida del receptor.

**Salida** · Se puede perder, ver la derrota exacta, jugar junto al propio fantasma, cambiar el final y consultar los dos desenlaces después de reiniciar.

### F10 · Servicio compartido, amigos y reto diario

**Requiere F01 y F08**. Mantener el juego local disponible durante toda la integración.

- [x] **10.1** Crear servicio y migraciones del esquema técnico por grupos. Configurar sesiones, aislamiento, permisos, DTO, errores y pruebas de cada contrato. Probar instalación limpia, migración compatible y recuperación de una copia.
- [x] **10.2** Vincular por decisión del jugador una identidad en línea y un perfil local. Previsualizar la conciliación de progreso. Conservar historial heredado como local y evitar que una importación cree saldo oficial. Añadir amistades y controles de visibilidad.
- [x] **10.3** Crear reto diario con fecha UTC y cuenta atrás visible. Entregar mismo nivel, mapa, semilla, amenazas, alternativas, equipo disponible y cartas compatibles para todos. La oferta se fija antes de decidir. Reservar el primer intento oficial al confirmar con una restricción única por proyecto, reto y perfil en la relación de inscripciones al reto. El resto se registra como práctica.
- [x] **10.4** Ejecutar intentos oficiales en el servidor. Comprobar secuencia y legalidad de órdenes, terminar la partida una vez y calcular sus resultados. Rechazar puntos, tiempos y victorias autodeclarados. Guardar repetición autorizada y versión del reglamento.
- [x] **10.5** Añadir clasificaciones de amigos, del dispositivo, semanales y mundiales, con filtros, paginación y posición propia. Separar el ámbito local de los verificados. Mostrar la mejor marca elegible por perfil o pareja, respetando la regla del primer intento en el reto diario. Publicar solo alias, avatar y datos de juego elegidos.

**Salida** · Dos sesiones independientes completan el mismo reto y comparan marcas. Repetir una solicitud no duplica resultados. Una puntuación manipulada o una consulta cruzada de proyectos se rechaza. Sin red sigue disponible la tabla local.

### F11 · Campaña cooperativa para dos

**Requiere F07, F09 y F10**.

- [x] **11.1** Crear sala privada, código de invitación, selección de nivel, preparación de ambos, señales rápidas y reingreso. Probar dos navegadores en red local y acceso desde PC y móvil. El servicio de salas arranca por separado del servidor estático.
- [x] **11.2** Incorporar un segundo personaje complementario. Probar que Chispa interrumpa grupos y su compañero despliegue un escudo y repare. Ambos pueden construir, combatir y rescatar. Distinguir personajes por silueta, icono y color.
- [x] **11.3** Implementar órdenes simultáneas y corrección de estado por el servidor. Dar oro personal y un fondo común con aportes explícitos. Permitir transferir oro y ceder construcciones. Resolver compras concurrentes y el control de un mismo círculo una sola vez.
- [x] **11.4** Dar a cada héroe un estado de caída recuperable. El compañero puede reanimarlo al acercarse. Compartir refugio, objetivos, selección de oportunidades y avance de campaña. Acordar las pausas y las cartas sin bloquear la sala si alguien se desconecta.
- [x] **11.5** Lanzar la estrella entre héroes con trayectoria visible, daño a quienes atraviesa y efecto combinado según los poderes. Si el receptor cae o sale de la sala, dejar la estrella recuperable en la última posición válida.
- [x] **11.6** Probar como punto de partida el doble del presupuesto de amenaza individual, repartido en ataques simultáneos y patrones combinados. Evitar duplicar a la vez cantidad, vida y daño. Medir por nivel si realmente aumenta el desafío y ajustar duración, recursos y jefes para dos.
- [x] **11.7** Guardar progreso conjunto y acreditar una vez los resultados de ambos perfiles. Permitir retomar como pareja tras un corte. Ofrecer salida asistida fuera de clasificación si uno abandona. Probar reingreso durante un pase y al final del jefe.

**Salida** · Dos jugadores en aparatos distintos pueden iniciar, completar y retomar la campaña, pasarse la estrella, rescatarse y consultar un resultado común. Verificar por separado red local y conexión remota. La presión doble es una hipótesis para equilibrar.

### F12 · Versus, la guerra de las dos islas

**Requiere F10 y la sincronización de F11**. Las siguientes reglas resuelven posesión, empate y cierre para el primer prototipo. Ajustarlas según pruebas de equilibrio.

- [x] **12.1** Crear dos islas equivalentes, refugios separados, arranques simétricos, dos economías y una estrella neutral. Mostrar la isla propia y un resumen legible de la rival. Permitir intercambiar lados en la revancha.
- [x] **12.2** Abrir una disputa en cada ronda. Cada lado recibe una copia equivalente del guardián neutral. Quien lo derrote primero se lleva la estrella o se la arrebata al rival. En igualdad de paso, gana quien haya sufrido menos daño en la ronda. Si persiste el empate, mantener posesión neutral hasta un desempate breve.
- [x] **12.3** Dar poder al poseedor y dirigir hacia él el ataque más exigente. La posesión se resuelve en el mismo paso oficial para ambos. La estrella se conserva al cerrar la oleada si el refugio sigue en pie. Mostrar puntos, dueño y cuenta atrás.
- [x] **12.4** Añadir tropas enviadas, invasión de urracas, tormenta y portal temporal. Cada acción descuenta recursos, tiene recarga, se anuncia y admite una defensa. Ofrecer reconocimiento limitado de la estrategia rival y protección contra sabotajes. Impedir cadenas que dejen al otro sin control.
- [x] **12.5** Dar un punto al poseedor al cierre de cada oleada. Gana quien llega a tres puntos o destruye el refugio rival. Resolver primero la destrucción de refugios al cerrar el mismo paso. Declarar empate si caen ambos. Al límite de tiempo, desempatar por puntos, integridad mínima y finalmente una disputa neutral. Si la igualdad persiste, registrar empate.
- [x] **12.6** Probar comienzo en ambos lados, robos, sabotajes simultáneos, doble caída, latencia, salida y reconexión. Registrar el ganador una sola vez. Separar salas amistosas y clasificatorias. Medir si la primera posesión concede una ventaja irrecuperable.

**Salida** · La autoridad comunica a ambos jugadores la misma posesión, resultado y repetición. Cada sabotaje tiene respuesta visible desde PC y móvil.

### F13 · Rescates entre amigos mientras el autor está desconectado

**Requiere F09 y F10**.

- [x] **13.1** Publicar una derrota solo al elegir «Pedir rescate». Mostrar qué se comparte, destinatarios, caducidad y revocación. Generar un código o enlace de invitación dentro del juego. El autor decide cómo compartirlo.
- [x] **13.2** Cargar la captura y las órdenes en el servicio para que el amigo pueda jugar sin el equipo del autor conectado. Validar la derrota, abrir una rama por intento y conservar el original aunque haya varias respuestas.
- [x] **13.3** Añadir bandeja de rescates con alias del compañero, resultado, vida restante y acceso a la repetición. Notificar dentro del juego al regresar. Permitir nuevos intentos y consultar la clasificación de rescates equivalentes.
- [x] **13.4** Ensayar autor desconectado, dos amigos jugando en paralelo, invitación caducada, enlace revocado y versiones incompatibles. Respetar visibilidad, eliminación y límites de conservación.

**Salida** · Un jugador pierde y cierra el navegador. Otro rescata desde un equipo diferente. Al regresar, el autor ve el desenlace alternativo sin que cambie su historial individual.

### F14 · Hogar de Chispa y momentos memorables

**Requiere F07–F09**. Integrar logros sociales al estar disponibles.

- [x] **14.1** Crear un hogar que crece con las victorias y contiene monumentos a desafíos difíciles. Añadir museo de enemigos con habilidades descubiertas, contramedidas y mejores encuentros.
- [x] **14.2** Incorporar nombres, rasgos visuales y celebraciones de trabajadores. Añadir mascotas acompañantes, trajes desbloqueables y apariencia propia para las transformaciones legendarias. Separar cosméticos de atributos competitivos.
- [x] **14.3** Detectar la jugada decisiva, guardar una repetición corta, ofrecer cámara lenta al vencer a un jefe y una celebración especial por sobrevivir al límite. Aplicar los efectos tras confirmar el resultado y sin alterar el reloj.
- [x] **14.4** Añadir controles de volumen, reducción de movimiento y destellos, omisión de celebraciones e indicaciones visuales para señales sonoras. Asegurar que salud, ruta y peligro se leen aunque haya muchos efectos.

**Salida** · El hogar persiste por perfil, las repeticiones se pueden omitir y ninguna recompensa estética modifica la simulación oficial.

### F15 · Verificación integral y entrega

**Requiere las fases correspondientes a cada modalidad**. Ejecutar también los controles aplicables al cerrar cada entrega parcial.

- [x] **15.1** Ejecutar las pruebas de regresión existentes y las nuevas de dominio, guardado, reproducción, migración, servicio y red. Registrar comando, revisión, entorno, fecha, resultado y fallos pendientes.
- [x] **15.2** Comparar aperturas en los veinte niveles y las tres dificultades con semillas emparejadas. Separar una muestra de semillas sin utilizar para ajustes. Revisar partidas reales de nuevos jugadores y veteranos cuando estén disponibles. No inferir experiencia humana solo de simulaciones.
- [x] **15.3** Comprobar el HTML autónomo en PC sin conexión, móvil simulado, teléfono físico cuando esté disponible y dos sesiones separadas. Verificar cortes de red, cierre del navegador, reinicio del servicio, almacenamiento lleno y reconexión.
- [x] **15.4** Medir fluidez, uso de memoria y tiempo de carga en combate intenso, fusión, lluvia, base llena y dos participantes. Comparar frente a la misma escena de F00. Revisar acumulación de entidades, escuchas y recursos gráficos tras reinicios.
- [x] **15.5** Regenerar el HTML desde fuentes. Documentar cómo jugar localmente, iniciar el servicio opcional, recuperar copias, compartir una sala y desactivar funciones en línea. Actualizar los documentos de viaje, móvil y continuidad con los resultados reales.
- [x] **15.6** Comprobar que todo cambio entregado corresponde al alcance, que el paquete no contiene secretos y que se puede volver a la versión jugable anterior sin perder progreso. Identificar por separado funciones probadas, funciones experimentales y pruebas pendientes.

**Salida** · Paquete local listo para abrir y servicio opcional reproducible. Informar por separado qué se verificó en red local, qué se probó en internet y qué quedó sin comprobar.

## Verificación y continuidad

### Comandos disponibles en la base

Ejecutar en PowerShell desde el proyecto, en un entorno de prueba aislado. Revisar el árbol antes de reconstruir porque se regenera el archivo versionado `index.html`. Si faltan dependencias, restaurarlas con `npm ci` usando el archivo de bloqueo. Para las pruebas gráficas usar un perfil temporal ajeno a las partidas reales.

```powershell
Set-Location -LiteralPath 'F:\Gametorre'
git status --short --branch
git log -1 --oneline
npm run construir
npm run prueba
node herramientas/probar-viaje.mjs
node herramientas/probar-movil.mjs
if (Test-Path -LiteralPath 'herramientas/probar-nube.mjs') {
    node herramientas/probar-nube.mjs
}
git diff --check
```

Comprobar el código de salida y los fallos reportados tras cada ejecución. `probar-nube.mjs`, observado durante la redacción, ensaya un marco web restringido. No verifica partidas en línea. Las herramientas siguientes sirven para medir y comparar cuando se necesiten lotes o cambios visuales.

```powershell
node herramientas/viaje.mjs 30
node herramientas/viaje.mjs 14 medir DIFICIL
node herramientas/medir-calidad.mjs media
```

En la revisión inicial, solo la palabra `ajustar` activa la búsqueda de durezas. El argumento `medir` conserva los parámetros actuales y permite indicar la dificultad en PowerShell. Para comparar aperturas en igualdad de condiciones usar la nueva herramienta de F00 con configuración fija. Ejecutar lotes pequeños primero. Guardar el progreso de las mediciones por semilla y continuar desde el último lote completo tras un corte.

### Pruebas que se deben añadir durante el desarrollo

| Prueba | Criterio de aceptación |
|---|---|
| Pronóstico | Dos aperturas útiles compiten según el escenario. Lo anunciado coincide con las rutas y amenazas reales. «Repetir» reproduce las condiciones y «Nueva variante» entrega otra combinación válida. |
| Economía | No se puede generar oro, cristales ni puntos infinitos reteniendo a un enemigo, duplicando cobros, recargando o repitiendo una solicitud. |
| Restauración | Se conservan fondos, compras, equipo, inventario, progreso, datos de oleada y resultado. El formato v2 recupera incluso un robo, un pago y un pase de estrella en curso. |
| Reproducción | Mismo estado por paso con las mismas órdenes. Al intervenir, solo cambia la rama nueva. |
| Equilibrio | Informe por dificultad, modo, tiempo, aperturas, equipo y amenaza. Mostrar ejemplos donde gana cada estrategia y cualquier escenario todavía sin victoria comprobada. |
| Clasificación | No mezclar reglas, perfiles, ayudas, retrocesos, marcas aproximadas ni intentos no verificados. Reto diario independiente del progreso de compras. |
| Red | Compras y premios únicos, una estrella, reconexión consistente y resultado idéntico en dos clientes. El juego local sigue disponible durante una caída. |
| Datos | Importación y migración repetibles. DTO inválido rechazado. Un perfil o proyecto ajeno no puede consultar, modificar ni reanudar una partida privada. |
| Experiencia | En pantalla pequeña se distinguen avisos, precios, trayectoria y rival. Las órdenes responden sin levantar el dedo de la palanca. La presentación no retrasa una revancha. |

### Registro para reanudar

Actualizar este bloque en el mismo commit de cada tarea. Para evitar perder trabajo, conservar en disco los casos reproducibles, datos de prueba anónimos y resultados parciales. Si la revisión contiene cambios concurrentes, identificar sus archivos antes de reconstruir o confirmar cambios.

| Fecha | Fase y estado | Evidencia | Siguiente acción |
|---|---|---|---|
| 2026-12-28 | Documento inicial. Implementación pendiente | Base `3d535f0`. Análisis de grupos en 100 semillas por nivel y divergencia de restauración v1 con semilla 21. Durante la redacción aparecieron cambios ajenos en `juego/pagina.html`, `index.html` y `herramientas/probar-nube.mjs`. | Revisar el árbol actual y comenzar 00.1. No sobrescribir trabajo concurrente. |
| 2026-12-28 | Documento completo. F00–F15 pendientes | En `da5d7be` ya figuran los cambios del marco web y un análisis competitivo complementario. Se recogieron sus alternativas al inicio de esta guía. | Comenzar por 00.1. Primera entrega jugable al completar F02. |
| 2026-12-28 | F00 cerrada | [EVIDENCIA.md](EVIDENCIA.md), etiqueta `version-1`, `aperturas.mjs`, `ejemplos/v1.json` | 01.1 |
| 2026-12-28 | F01 cerrada | [EVIDENCIA.md](EVIDENCIA.md), `probar-nucleo.mjs`, `probar-guardado.mjs` | 02.1 |
| 2026-12-28 | F02–F07 cerradas | [EVIDENCIA.md](EVIDENCIA.md), `probar-reglas.mjs`, `probar-vivo.mjs`, `equilibrio.mjs` | 08.1 |
| 2026-12-28 | F08 y F09 cerradas | probar-salon 20, probar-rescate 15; docs/EVIDENCIA.md | F14 |
| 2026-12-28 | F14 cerrada | probar-hogar 12; docs/EVIDENCIA.md | F10: servicio |
| 2026-12-28 | F10 a F13 cerradas (11.3 sin ceder obras: son de los dos) | probar-servicio 51, probar-arranque 17, probar-duo 29, probar-salas 40, probar-juntos 26, probar-versus 15 | F15 |
| 2026-12-28 | F15 cerrada | todo.mjs 561 comprobaciones, equilibrio.mjs con semillas 100–104, rendimiento.mjs; teléfonos reales, Safari, Firefox, internet y PostgreSQL real sin comprobar | Subir y comprobar la web |

**Formato para nuevas entradas** · Fecha, tarea, revisión de referencia, archivos de evidencia, pruebas ejecutadas y resultado, decisión de equilibrio, trabajo pendiente y siguiente tarea exacta. Mantener las casillas pendientes hasta haber verificado la entrega correspondiente.
