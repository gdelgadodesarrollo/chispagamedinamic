# Refugio Estelar · Expediciones
1 de enero de 2027 · Rama main de F:\Gametorre

## Uso y continuidad

En el escritorio está Refugio Estelar Completa. Elige Expediciones para el tutorial, la carrera de defensa contra la CPU, la práctica con Iria, la campaña a dos o el desafío semanal. El botón EN cambia la interfaz y recarga el menú. La campaña individual original sigue en Jugar. Las copias locales usan un perfil de navegador separado del de la web. Desinstalar conserva ese perfil.

En cooperativo un mando controla a Iria y el teclado a Chispa. Con dos mandos el primero controla a Chispa. Usa el stick izquierdo, A para el pulso, X para la habilidad, Y para la estrella, RB para adelantar y Start para pausar. La cruceta recorre el menú, A confirma y B vuelve. En una elección usa A, B o X. La cámara sigue el punto medio y adapta la distancia a la separación y al ancho de la pantalla.

La campaña compartida guarda el mayor nivel abierto en el perfil local tras la victoria. No guarda una oleada cooperativa a medias. La maestría mide bajas, pulsos, torres, amparos, reparación y barreras del equipo. A partir de 100 XP por héroe habilita un aura y una variante seleccionable en cooperativo. El pulso concentrado cambia alcance por daño. La cúpula intensiva reduce el radio a cambio de mayor reparación. No se aplican al competitivo.

Para publicar una derrota verificada, elige Pedir rescate y abre el selector de audiencia. El código privado sigue siendo la opción inicial. Todo el mundo exige un perfil público. En Juntos, Rescates muestra las señales, los intentos de jugadores distintos, el tiempo desde la bifurcación, los agradecimientos y la clasificación. Retirar corta el acceso. El autor puede agradecer y cualquiera de los dos pedir amistad. La experiencia de rescate local no necesita servidor.

La CPU juega una defensa simultánea por órdenes con la misma semilla. La práctica durante la cola es una diana de precisión. En Juntos se puede invitar a un amigo a buscar 2 contra 2. Ambos confirman la propuesta final. Se conserva la sala compartida y el árbitro de versus.

## Diseño técnico y datos

El cliente conserva la simulación determinista. Los modos locales especiales usan otra ruta de cierre para no publicar resultados ni escribir estrellas de la campaña individual. La guía avanza al caminar, construir, usar el pulso y defender. La semana cambia el lunes UTC. Rotan una torre, ruinas, jefes y estrella perdida. La gran invasión acumula victorias elegibles en paralelo, con una meta provisional de 500.

Los servicios de rescates, encuentros y salas usan los repositorios por proyecto. Las rutas v1 validan con Zod y conservan el manejo de errores existente. GET /mundo requiere sesión. POST /ramas/:id/gracias y POST /ramas/:id/amistad requieren participación en esa rama. El verificador reproduce las órdenes. Las partidas oficiales se cierran dentro de la misma transacción que actualiza la liga. Cada trimestre UTC comienza en 1000 Elo. El cambio usa factor 32 y media por equipo. Bronce por debajo de 1000, Plata desde 1000, Oro desde 1200, Diamante desde 1400 y Estelar desde 1600. Con 12 candidatos del mismo modo se aplica un margen de 200 puntos. Estos umbrales son decisiones iniciales de diseño, pendientes de calibración.

Las recompensas son cosméticas. Un rescate distinto ganado da la medalla Socorrista, cinco dan Guardián y aura Aurora. Una victoria en temporada anterior da el distintivo Veterano. Los títulos se asignan automáticamente. Se muestra el compañero con más victorias de dúo que tenga visibilidad pública. El perfil resume partidas con resultado en el servicio. El contador de jefes comienza con la migración 010.

### Entidades y relaciones

~~~mermaid
erDiagram
  PROYECTO ||--o{ PERFIL : contiene
  PERFIL ||--o{ LIGA : temporada
  PERFIL ||--o{ PARTICIPANTE : juega
  PARTIDA ||--o{ EQUIPO : agrupa
  EQUIPO ||--o{ PARTICIPANTE : incluye
  EQUIPO ||--o| RESULTADO : obtiene
  PARTIDA ||--o| RESCATE : origen
  RESCATE ||--o{ RAMA : intentos
  RAMA o|--|| PARTIDA : desenlace
  PERFIL ||--o{ VINCULO : solicita
  SALA ||--o{ MIEMBRO : admite
  PERFIL ||--o{ MIEMBRO : ocupa
~~~

009 amplía la audiencia de rescate, añade gracias_en a rama, índices y liga con PK UUID, relaciones compuestas por proyecto, fechas de auditoría, autor y borrado lógico. La clave candidata de liga es proyecto, perfil y temporada. 010 añade el conteo de jefes con cero para filas antiguas. Las migraciones previas se mantienen intactas. Antes de publicar, respaldar la base, ejecutar el migrador del servicio y verificar salud, sesión, señales y salas en preproducción. Para volver al cliente anterior se pueden conservar las columnas nuevas. No eliminar temporadas ni señales.

Brechas existentes y pendientes de migración compatible. El despachador actual combina rutas y controladores. Las preferencias locales usan almacenamiento del navegador por perfil. Para sincronizar la maestría se necesita un contrato validado, almacenamiento auditado por proyecto y una migración local versionada. La clasificación muestra la ficha propia y hasta cien adicionales. El Elo se carga al conectar. Antes de escalar conviene paginar, medir la consulta y revisar las esperas con poca población. La repetición del mismo reto entre dos cuentas requiere controles de abuso antes de otorgar premios con valor económico.

## Plan de ejecución para Codex y evidencia

1. 262827f · Señales voluntarias, relaciones y perfiles.
2. 33df33f · Temporadas, emparejamiento e invitaciones.
3. 929e0ba · Control compartido, tutorial, práctica, retos y maestrías.
4. 196a42c · Pruebas de amistad en cola y reciprocidad de Elo.
5. 90afc2c · Ediciones PC, navegación por mando e inglés inicial.
6. Continuar con localización integral y accesibilidad, prueba física y evaluación de jugadores, revisión de derechos, firma y despliegue coordinado.

Pruebas ejecutadas desde F:\Gametorre con Node. Los programas de herramientas se ejecutan con node herramientas/nombre.mjs.

| Prueba | Evidencia |
|---|---|
| probar-servicio | Migraciones, restauración, proyectos, señal pública, permisos y agradecimiento pasaron |
| probar-salas encuentros | Amistad, aceptación conjunta, rechazo, búsqueda y salas de cuatro pasaron |
| probar-salas y probar-salas versus | Salas, desconexión y cierre pasaron. Ana y Caro acabaron en 1016 y 984. La primera aserción consultaba por error a Beto |
| probar-nucleo, probar-rescate, probar-duo, probar-versus | Pasaron las pruebas de simulación y repetición |
| probar-semana | Cuatro modificadores, trofeo semanal único, aislamiento de perfiles, teclado con mando simulado, rangos y cambio de trimestre pasaron |
| probar-portada | Pasó en escritorio y móvil emulados |
| probar-expediciones | Edge sobre la instalación completa y Chrome sobre entrega/Demo.html en inglés. Dos mandos simulados, pausa y retorno, CPU y rescate sin excepciones |

La primera prueba de mandos detectó acceso a la partida durante la carga. Se corrigió y se añadió aserción sobre excepciones. La primera prueba del equipo invitado consumía una propuesta anterior. Tras consumir el mensaje pendiente pasó el recorrido completo. Las pruebas sintéticas de progresión no acreditan haber jugado los 60 niveles ni el equilibrio de todos los jefes.

## Windows, derechos y salida comercial

Compilar la web con node herramientas/construir.mjs y ambos instaladores con powershell -NoProfile -ExecutionPolicy Bypass -File herramientas/windows.ps1. El script requiere NSIS. Los ejecutables de entrega quedan fuera de Git. Usan Edge o Chrome en modo aplicación. El instalador completo se ejecutó y se verificaron el acceso directo y la igualdad de hashes del HTML. La demo se probó desde su HTML. Ambos ejecutables carecen de firma. La demo ofrece los cinco primeros niveles de Viaje con el pico del quinto y la práctica de Iria. Los límites son de interfaz y ejecución normal. El paquete contiene también recursos del juego completo. No hay DRM, tienda ni sistema de pagos.

| Edición | SHA-256 del instalador |
|---|---|
| Completa | 29A0195C94916427462CA09D32619B8D3F17F54157595C52DCFC76DCDC41CBBC |
| Demo | AC60CF65870233F27DC43FB6E43C22E5CC083A4A683695288D0FD90AE048E6D2 |

Revisión local inicial. Los 78 archivos de motor/escena/modelos declaran TecnoRestart en la cabecera. El empaquetador normal usa el catálogo vacío de disfraces, sin las fotos familiares. El sonido usa el mezclador, repertorio, partituras y síntesis del motor. No se incorporó música nueva. Faltan documentos originales de cesión y procedencia de cada recurso, revisión de las partituras y avisos de terceros. Las cabeceras por sí solas no prueban derechos comerciales.

Propuesta para la ficha de tienda. «Defiende tu refugio, juega con tus amigos y salva sus partidas incluso cuando estén desconectados». Demo gratuita. Edición completa de pago único, sin publicidad ni ventajas de pago. Evaluar expansiones de regiones, personajes y campañas aparte. El intervalo de 4,99 a 9,99 USD es una hipótesis del encargo. No se ha fijado precio ni modificado la campaña web gratuita. La edición Windows usa el mismo contenido local que el navegador. Antes de vender hay que contrastar su valor adicional con jugadores.

### Evaluación pendiente

Reclutar con consentimiento a diez personas sin experiencia previa, sin explicar los controles. Observar en la demo cómo empiezan, construyen, encuentran el pulso, identifican la derrota y prueban a Iria. Registrar el primer obstáculo, la repetición espontánea y si invitarían a alguien. Preguntar al final qué pagarían, sin sugerir el intervalo. Usar la ficha anónima adjunta. No se ha contactado a terceros.

Quedan pendientes mandos reales, dos personas en una PC, traducción de narración, textos dinámicos y dibujos de interfaz, cinemáticas elaboradas, revisión de licencias y despliegue. La interfaz inglesa cubre principalmente portada, expediciones y controles. Los aspectos nuevos son auras y distintivos. No se publicaron cambios ni se alteró la base en producción. Consultar JUGAR-JUNTOS.md y RANKING-EN-LINEA.md para la operación del servicio.
