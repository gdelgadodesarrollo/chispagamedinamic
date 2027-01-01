# Refugio Estelar · El último refugio

**Documento de decisión · 31 de diciembre de 2026 · Base local `1cd73b1`**

La propuesta original se conserva debajo. El guion y las duraciones siguen siendo ideas de diseño.

## Versión ligera implementada · 31 de diciembre

- La portada encuadra la isla del juego y ofrece jugar, continuar, reintentar o rescatar desde el perfil activo. El botón de Hogar muestra su evolución, el Faro y las luces de las zonas ganadas. Viaje conserva el mapa completo y permite explorar cada zona como una constelación de cinco niveles.
- En calidad básica, la cámara queda fija en el título y el fondo se dibuja como máximo cuatro veces por segundo después de los primeros 90 cuadros. El límite solo se aplica al menú. Las entradas de jefe, los cierres de zona, los equipos y los pases de estrella usan la interfaz existente. Sin vídeo, segunda simulación ni modelos nuevos.
- El HTML público local pasa de 16.985.393 a 16.994.607 bytes. En Chrome con vista móvil básica simulada, una apertura previa llegó al título en 5,05 s. Una apertura posterior durante las pruebas tardó 7,17 s. La carga del PC y los recorridos variaron. Estas observaciones aisladas no demuestran una mejora de velocidad. Falta medir en teléfono físico, incluida la autonomía.
- En la primera ejecución de `node herramientas/todo.mjs` pasaron 25 de 31 programas. Se corrigieron los botones táctiles, el orden del resumen y los ensayos de victoria que saltaban oleadas. Los seis programas fallidos pasaron al repetirlos. El auxiliar `terminar-oleadas.mjs` elimina enemigos para verificar pantallas y recompensas. No mide equilibrio. También pasaron las pruebas de cuatro navegadores, encuentros, rescate desde portada, aislamiento de perfil y rechazo de versión incompatible.
- Generar con `node herramientas/construir.mjs publica`. Las capturas locales están en `capturas/portada-1.jpg`, `capturas/portada-0.jpg` y `capturas/zona-1.jpg`. La película, la colonia autónoma, la foto de equipo y los planetas simultáneos quedan aplazados.

## Mi recomendación

**Invertiría primero en que la portada muestre al jugador qué está defendiendo y qué puede hacer ahora.** Mantendría a Chispa y su refugio a la vista, con una acción principal y un acceso directo a Juntos. Tras una derrota que admita rescate, ofrecería volver con Iria al instante en que todo empezó a salir mal. Poder salvar a tu propia Chispa es la idea más distintiva de esta propuesta.

Antes puse en primer lugar un mundo 3D en actividad permanente. Le di demasiado peso al espectáculo y demasiado poco al coste de mantenerlo mientras alguien lee el menú o espera a un amigo. La parte valiosa es reconocer tu hogar al volver. Se puede conseguir cambiando el encuadre, el traje, un monumento y la luz de una zona al ganar. Esos cambios pueden quedar quietos.

| Decisión | Alcance | Qué se gana |
|---|---|---|
| Probar primero | Portada despejada sobre la isla actual, Continuar, Juntos y rescate contextual | El jugador encuentra su próxima partida y reconoce algo suyo |
| Probar después | Una constelación ilustrada con una zona y sus cinco niveles | Comprobar si se entiende mejor el avance que con los puntos numerados |
| Reservar para una muestra | Una entrada de jefe y un encendido de zona, breves y omitibles | Un momento memorable que premia el avance |
| Aplazar | Película de apertura, colonia simulada, planetas 3D simultáneos, repeticiones automáticas | Evitar comprometer arranque, autonomía y presupuesto artístico antes de validar el beneficio |

Si se pudiera hacer una sola prueba, elegiría **la misma portada en tres momentos**. Al estrenarse el juego, Chispa espera frente a una cúpula apagada. Después de ganar, una luz nueva responde desde el cielo. Tras una derrota recuperable, Iria llama desde el refugio. Los tres estados deben entenderse incluso con la imagen inmóvil y el sonido apagado.

---

## La propuesta creativa completa

El orden de prioridad original era portada 3D evolutiva, mapa galáctico, introducción, entradas de jefes, rescates, presentación multijugador y celebraciones. Al tener en cuenta el hardware, subiría el rescate al primer experimento y dejaría el espectáculo para momentos puntuales.

### 1. Introducción · La última luz del universo

La historia propuesta para enlazar la campaña es volver a encender las doce zonas. Cada luz recuperada representa un hogar. Se conserva el nombre **Refugio Estelar**. «El último refugio» es el título de trabajo para esta presentación.

| Tiempo propuesto | Imagen y sonido |
|---|---|
| 0–5 s | Oscuridad, una transmisión entrecortada y la voz de Iria. «Aquí Iria… ¿Alguien me recibe?». La cámara atraviesa una nebulosa y descubre doce islas. |
| 5–12 s | Se abren portales. Caen torres, cruzan meteoritos y las luces se apagan una tras otra. Queda una. |
| 12–20 s | En el último asteroide, Chispa mira el cielo de espaldas. Una estrella dorada cae en sus manos. Su traje se ilumina. «Mientras quede una estrella… todavía tenemos un hogar». |
| 20–25 s | Una onda de luz recorre el suelo. Despiertan trabajadores y defensas. Entra la música, aparece el título y la cámara desciende hasta el refugio jugable. |

La versión completa se podría saltar desde el inicio, ver una vez y repetir desde el menú. Una invitación o una reconexión tendría prioridad. La primera interacción debe funcionar con el audio desactivado.

**Versión que probaría.** Al tocar «Jugar», la estrella ilumina la cúpula y una segunda luz responde en la distancia. La cámara adopta la vista normal y el jugador conserva el control. La película completa podría funcionar como tráiler independiente, sin que todo teléfono tenga que descargarla al abrir el juego.

### 2. Portada · Un hogar que recuerda

Hoy el paisaje rodea un [panel con veinte posiciones, pestañas, dificultades y controles](../juego/pagina.html). En las capturas de escritorio Chispa queda junto al borde inferior. En las de móvil el panel ocupa casi toda la pantalla. El arte del refugio puede contar una parte de lo que ahora se lee en esas opciones.

La visión completa incluye a Chispa descansando o jugando con su mascota, trabajadores transportando materiales, torres practicando, naves en el cielo, la cúpula iluminada, planetas y amenazas lejanas. El Faro crecería con los pisos que compró el perfil. Iria llegaría al aceptar una invitación o reunirse con un compañero.

Ejemplo para quien ya avanzó en la campaña. La zona, el nivel y el estado vendrían de su partida.

```text
REFUGIO ESTELAR                              Cristales   Opciones

El Valle · Nivel 5
El llanto del Valle                         Cielo y zona siguiente

[ Continuar ]                               Chispa y su mascota
[ Jugar juntos ]                            Refugio y Faro

Viaje    Taller    Hogar    Más
```

- **Primera visita.** «Jugar» abre el primer nivel. Mostrar cada control cuando haga falta. Mantener la dificultad visible al elegir nivel.
- **Al regresar.** «Continuar» identifica el nivel o la partida que va a abrir. Mantener accesibles las partidas guardadas y la selección manual.
- **Tras una derrota.** Una señal de Iria ofrece el rescate si resulta compatible. Conservar «Reintentar» y «Continuar» para quien prefiera otra ruta.
- **En compañía.** Mostrar el nombre y avance compartido solo cuando la pareja esté confirmada. Las invitaciones llevan directamente a la sala.
- **En móvil.** Priorizar los dos botones principales y dejar el centro libre. «Más» conserva Clásicos y sin fin, Salón, clasificación, colección, historial y partidas. Comprobar que sigan siendo fáciles de encontrar.

El [Hogar](../juego/hogar.js) ya conoce trajes, mascotas, logros y monumentos. Mostrar una selección. Evitar una segunda economía, premios por abrir el menú y personajes que sigan trabajando mientras el jugador está fuera.

### 3. Viaje · Encender el cielo

En la versión ambiciosa cada zona sería un planeta o asteroide. Al seleccionarlo, la cámara se acercaría y revelaría sus cinco niveles, su civilización, el paisaje y la silueta del jefe. Ganar el cierre de zona devolvería su luz al cielo de la portada.

La variante ligera dibuja las doce zonas como una constelación 2D. Solo se abre la zona seleccionada. Se conservan nombres, números, estrellas, dificultad, objetivos, acceso al nivel actual y posibilidad de repetir. Distinguir el estado con símbolos y texto además de color. El mapa de campaña puede esperar hasta que el usuario pulse «Viaje».

| Zona actual | Dirección artística propuesta |
|---|---|
| El Valle | Vegetación, cascadas y la primera cúpula encendida |
| Brasa | Lava, roca agrietada y meteoritos |
| Hielo | Cristales y nieve sobre el panal |
| El Trono | Puertas monumentales recortadas contra el cielo |
| Los Llanos | Sabana y relámpagos en el horizonte |
| El Amazonas | Río en serpentina bajo la selva |
| El Caribe | Arrecifes rodeando una isla |
| Los Andes | Cumbres y sombra de un cóndor |
| Atacama | Salar y un destello en el desierto |
| La Pampa | Hierba al viento y una luz distante |
| Tierra del Fuego | Hielo, mar y una nave en la niebla |
| El Mictlán | Un portal oscuro que se ilumina al vencer |

Los nombres y la distribución salen de [Viaje](../juego/viaje.js). Las escenas son sugerencias. La luz de zona es un recuerdo visual del progreso y se distingue de la estrella que se mueve durante el combate.

### 4. Jefes · Una entrada con personalidad

La visión completa oscurece el cielo, aparta a la tropa, hace temblar el terreno y muestra al jefe con una animación y una frase propias. Un ejemplo de guion para **Los Señores de Xibalbá**, presentados como dos sombras, sería «Ya te derroté una vez, Chispa. Puedo hacerlo de nuevo». Solo se usaría ante una derrota anterior verificable contra ese rival. Si falta ese dato, conviene una frase neutral.

Probaría primero una silueta, un cambio de luz y una frase breve ligada a [Némesis](../juego/nemesis.js). Mantener visibles las amenazas y permitir desactivar movimiento y destellos. En red, la presentación nunca debe detener el reloj, mover enemigos ni quitar al jugador su cámara en plena acción.

### 5. Rescates · «Salva a tu Chispa»

Un jugador vuelve tras perder. El refugio aparece dañado, con una señal de emergencia. Iria pregunta «¿Me recibes? Todavía podemos llegar a tiempo». Al pulsar **Rescatar a Chispa**, entra como Iria antes de la caída. Su Chispa anterior vuelve a ejecutar las órdenes originales y el jugador puede cambiar el desenlace. Al volver victorioso, ambas aparecen junto a la cúpula recuperada.

El [rescate local](../juego/rescate.js) y la opción de [pedir ayuda a otra persona por código](JUGAR-JUNTOS.md) ya existen. La aportación sería hacerlos visibles en el momento oportuno. Conservar la derrota original y la versión rescatada. Evitar reconstruir la batalla completa al abrir la portada. Comprobar la repetición al seleccionar el rescate y ofrecer reintentar si ya no es compatible. Compartir siempre requiere una acción explícita.

### 6. Juntos · Presentar a quienes están jugando

La propuesta completa presenta a los jugadores con traje y título, muestra dos islas enfrentadas con la estrella en medio, celebra la victoria y ofrece una repetición de la jugada decisiva. En cooperativo incluiría contribuciones individuales y una imagen final de la pareja.

Empezaría por usar la espera que ya existe en la sala para mostrar a los participantes y sus colores. Al terminar, destacar un hecho verificable, como un pase de estrella o una reanimación, si el registro identifica al autor. Evitar premiar solo el daño, porque Iria también protege y repara. Para versus bastaría una composición ilustrada de las dos islas. La repetición quedaría bajo demanda y la foto de equipo sería privada por defecto.

Frase de cierre propuesta para la campaña

> Cada estrella que recuperamos es un hogar que vuelve a encenderse.

---

## Hardware · Qué cuesta realmente

### Evidencia disponible

| Observación | Implicación |
|---|---|
| [La pantalla de título](../juego/principal.js) ya prepara una isla, oscila la cámara y la dibuja mientras el menú está visible y activo. La simulación de combate se ejecuta en partida. | Reencuadrar la isla aprovecha trabajo existente. Una colonia que construya de verdad añadiría trabajo continuo. |
| El [perfil básico](../juego/graficos.js) limita el dibujo a 750.000 píxeles, tiene escalones de calidad y puede reducir la frecuencia. | Un menú con muchos efectos podría consumir parte del margen que se quiere reservar al juego. El límite de píxeles tampoco limita la memoria de los modelos. |
| [El motor](../motor/escena/render/mallas.js) sube los niveles de detalle de las mallas aunque en básico se seleccione la versión sencilla. | Ocultar un modelo después de cargarlo no recupera por sí solo el coste de carga. Conviene evitar modelos adicionales en el arranque. |
| El `index.html` local del commit de referencia ocupa **16.985.393 bytes**, unos **16,20 MiB** en disco. | Es el tamaño del archivo local. La descarga comprimida, la RAM y la memoria gráfica requieren mediciones distintas. |
| Las [medidas de escritorio](EVIDENCIA.md) y el [ensayo móvil simulado](PENDIENTE-MOVIL-LIGERO.md) corresponden a versiones y escenas anteriores. El segundo usó dibujo por software en PC, resoluciones distintas y una observación por modo. | No hay una medida del rediseño en un teléfono físico. Se desconocen sus FPS, consumo, temperatura y memoria. |

### Comparación de alternativas

Estimación cualitativa del coste adicional frente al menú actual. Dependerá de la implementación.

| Elemento | Riesgo dominante | Alternativa de menor coste |
|---|---|---|
| Portada con escena actual | GPU y batería si se mantiene en movimiento mientras se lee | Encuadre fijo en básico, redibujar al cambiar el estado o el tamaño. Verificar que el fondo se conserva al volver a la aplicación. |
| Colonia trabajando | CPU para rutas y simulación, GPU para personajes y sombras | Posturas preparadas y un gesto al tocar a Chispa |
| Galaxia tridimensional | Memoria de geometría y texturas, renderizado de varias islas | Un mapa vectorial y una única zona abierta |
| Intro en vídeo | Descarga, almacenamiento y decodificación, sobre todo sin conexión | Tráiler independiente y breve transición con recursos actuales |
| Jefe con partículas y temblor | Picos de tiempo por cuadro y pérdida de legibilidad durante el combate | Silueta y cambio de color antes de la oleada |
| Repetición de fondo | CPU para reconstruir órdenes y memoria para otra partida | Portada quieta y reproducción al solicitarla |

**Dónde pondría el límite.** Una sola escena 3D activa. Sin obligar a descargar vídeo, sin simular una segunda batalla y sin cargar doce mundos para seleccionar uno. En móvil básico, priorizar imagen estable, texto legible y respuesta inmediata. En PC, permitir movimiento ambiental si las mediciones muestran margen. Todos los perfiles deben poder jugar, rescatar y ver su avance.

## Cómo decidir si merece la pena

1. **Comparar con el menú actual.** Misma versión del motor, perfil, resolución, calidad y dispositivo. Usar un teléfono modesto real, otro de referencia y un PC con gráfica integrada. Separar primera carga de reapertura con caché.
2. **Medir el recorrido completo.** Registrar tiempo hasta poder pulsar Jugar, entrada al primer nivel, memoria disponible para observación, tiempo de cuadro mediano y percentil 95, tirones, pérdida del contexto gráfico y respuesta táctil. En reposo medir trabajo de dibujo y consumo durante intervalos iguales. Una portada quieta puede dibujar pocos cuadros y responder bien.
3. **Probar casos sensibles.** Cambio de perfil, móvil en horizontal, volver desde segundo plano, recarga después de un corte, juego sin conexión, invitación, reconexión, rescate incompatible y combate con jefe. Separar la espera del servidor del tiempo gráfico.
4. **Observar a jugadores.** Pedir que continúen, busquen a un amigo y recuperen una derrota sin instrucciones. Registrar si encuentran cada acción, dónde se atascan y qué recuerdan del refugio. Preguntar si prefieren repetir la introducción o saltarla.
5. **Decidir por evidencia.** Si la versión sencilla facilita entrar y rescatar, y mantiene el rendimiento dentro de la variación normal observada, conservarla. Si aparece una regresión reproducible en carga, respuesta o combate, retirar primero el efecto responsable. Si la presentación no mejora la comprensión ni el deseo de volver, no ampliar la producción artística.

## Diseño técnico condicional

La portada puede leer una vista resumida del perfil mediante las funciones existentes de memoria y Hogar. Separar selección de la acción principal, presentación visual y control del renderizado. Una acción deriva al flujo actual de Viaje, rescate o sala. La portada no otorga premios ni altera el estado de combate.

### Mapa lógico de datos

```text
Proyecto → Perfil → PROGRESO ────────────── zona y nivel disponibles
                  → HOGAR y logros ─────── apariencia, Faro y recuerdos
                  → PARTIDA ─────────────── continuar
                  → REPETICION → RESCATE ─ historia original y alternativa
Viaje → Zona → Nivel ────────────────────── nombres, colores, jefe
Proyecto → Sala → Miembros → Perfiles ──── pareja o rivales confirmados
                          ↓
              Vista temporal de portada
```

Es un mapa de referencias funcionales. La vista temporal se descarta al cambiar de perfil. La primera prueba puede utilizar los [esquemas](../juego/esquemas.js) y el [almacén](../juego/almacen.js) existentes, con clave por proyecto, perfil, tipo e identificador, índice por fecha y auditoría. Sin tablas nuevas, migraciones de partidas ni cambios del contrato de red.

**Brechas y compatibilidad**

- [Memoria](../juego/memoria.js) permite buscar una repetición por identificador entre varios perfiles cuando falta en el activo. Para destacar una derrota personal, consultar solo el perfil y proyecto actuales. Comprobarlo alternando dos perfiles en el mismo aparato. Mantener aparte el acceso explícito por código compartido.
- El canal de salas tiene validaciones de salida pendientes según [Preparativos](PREPARATIVOS.md). La interfaz inicial debe limitarse a los datos ya disponibles. Si se añaden estadísticas de equipo que falten, primero definir su origen, alcance por proyecto, autorización y contrato validado. Cualquier cambio incompatible requerirá una versión nueva.
- Si se guarda la preferencia de introducción, añadirla como campo opcional validado por perfil, con lectura compatible de partidas antiguas y prueba de exportación e importación.

### Plan de ejecución para Codex si se aprueba

El siguiente orden se conserva como referencia de la propuesta original. El estado efectivo figura al inicio.

| Orden | Cambio independiente | Verificación antes de seguir |
|---|---|---|
| 1 | Medir la portada y el paso al juego actuales | Guardar resultados por dispositivo y distinguir medidas reales de emulación |
| 2 | Probar una portada despejada y reversible con la escena actual | Comparar las tres situaciones del inicio, teclado, móvil e invitaciones |
| 3 | Destacar el rescate disponible y la llegada de Iria | Comprobar repetición válida, incompatible, cambio de perfil e historial intacto |
| 4 | Reducir el dibujo en reposo del perfil básico si aporta una mejora | Comprobar redimensionado, vuelta al juego, batería y calidad de la primera oleada |
| 5 | Ensayar una zona ilustrada con cinco niveles | Comparar orientación, repetición de niveles y acceso al siguiente |
| 6 | Probar un encendido de zona y una presentación de jefe | Medir el peor momento, omisión, movimiento reducido y sincronía |
| 7 | Evaluar presentaciones de sala y celebración común | Verificar dúo, duelo, parejas y reconexión sin esperas nuevas |

La introducción completa, el mundo simulado y la galaxia en 3D quedan como alternativas creativas sujetas a una decisión posterior. El punto razonable para detenerse y evaluar es la portada con rescate.

## Publicación verificada

La revisión del juego `1723c62` llegó a GitHub Pages y Render. El HTML de ambos coincidió con el local al comparar SHA-256 con finales de línea normalizados. Salud devolvió HTTP 200 con salas habilitadas. La primera comprobación web intentó abrir Ranking desde el combate. Tras corregir el recorrido en el ensayo, `node herramientas/probar-web.mjs` pasó el inicio táctil, primer nivel, escritura local, regreso a la portada y clasificación visible con datos en la dirección pública. El ajuste posterior solo afecta a esta nota y al ensayo.

## Verificación del 1 de enero de 2027

En la revisión 294d7d3 pasaron 30 de los 31 programas de herramientas/todo.mjs. Juntos falló al volver al reto diario. Una repetición aislada pasó. Para cubrir la pérdida de conexión se simula ahora la indisponibilidad de la cuenta al recargar. El jugador puede recuperar la sesión guardada sin hacer otra alta. La salida del intento oficial vuelve a Juntos y la prueba exige que la opción de renunciar sea visible. También se corrigió el auxiliar que aceptaba esperas agotadas.

Tras recompilar con perfil publica pasaron las siete pruebas repetidas de Juntos (52 comprobaciones), ranking en el juego, nube, portada, controles móviles simulados, pausa e instalación. El 2 contra 2 pasó en cuatro navegadores locales. Sin cambios en los contratos, partidas guardadas ni reglas de combate.

En la nube se verificaron la página, la clasificación real y las salas. La prueba antigua de dúo dio 68 % de velocidad sin responder a las cartas. El ensayo corregido elige una carta y comprueba que ambos clientes avanzan, conservando el umbral de velocidad. Pasaron dos ejecuciones. La primera resolvió una carta, con 42 comparaciones iguales y un intervalo máximo entre mensajes de 2587 ms. La segunda tuvo 41 comparaciones iguales y un intervalo máximo de 125 ms en dúo y 922 ms en versus. La telemetría incluye esperas del juego, red y equipo local. Los usuarios de prueba quedaron ocultos y sin sesión. Queda pendiente medir con teléfonos físicos.
