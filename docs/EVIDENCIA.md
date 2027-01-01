# La estrella robada · pruebas y medidas

Lo que se ejecutó de verdad en cada fase de [PLAN-ESTRELLA-ROBADA.md](PLAN-ESTRELLA-ROBADA.md). Los jugadores simulados sirven para comparar, no para saber cuánta gente gana.

## F00 · La versión de partida (28-12-2026)

La versión anterior está guardada en Git con la etiqueta `version-1` (revisión `16ccd31`). Para volver a ella: `git checkout version-1 -- index.html juego` y construir.

**Pruebas de navegador**, en Chrome sin ventana con perfil temporal: `probar.mjs`, `probar-viaje.mjs`, `probar-movil.mjs` y `probar-nube.mjs` dieron «Todo correcto». La última cubre el almacenamiento denegado. `probar-instalar.mjs` confirma que abre sin red. En el combate de prueba: 119 y 138 FPS a 1920×1080 en el PC.

**Generador, 100 semillas por nivel** (`node herramientas/aperturas.mjs inspeccion`; el detalle por nivel está en `herramientas/ejemplos/inspeccion-v1.json`):

| Comprobación | Resultado |
|---|---|
| Dos primeras oleadas idénticas | 20 de 20 niveles |
| Tercera con variación | 20 de 20 |
| Última idéntica | 20 de 20 |
| El oro inicial paga dos minas y una torre de nivel 2 | 18 de 20 |

**Aperturas, mismas 10 semillas para todas** (`node herramientas/aperturas.mjs comparar 10`), porcentaje de victorias en los veinte niveles:

| Dificultad | Economía | Barreras | Torres | Refugio y Chispa |
|---|---|---|---|---|
| Normal | 80 % | 71 % | 54 % | 78 % |
| Difícil | 55 % | 42 % | 26 % | 49 % |

En «Dos frentes», Difícil: 90 / 20 / 20 / 50 %. Economía es la mejor apertura en 9 niveles de Normal y en 12 de Difícil: confirma la receta única.

**Ejemplos de guardado antiguo**: `herramientas/ejemplos/v1.json` (progreso, partida a mitad de Viaje, derrota reintentable, semilla 21 e historial), sin datos de nadie.

## F01 · Una partida que se puede repetir

`node herramientas/probar-nucleo.mjs` (23 comprobaciones) y `node herramientas/probar-guardado.mjs` (14, en Chrome con su disco de verdad). `node herramientas/todo.mjs` pasa todas las pruebas en paralelo.

- **Semilla 21**: el primer soldado de la oleada 2 sale con la misma velocidad en la partida continua y en la restaurada, y 1500 pasos después la huella es la misma.
- **Capturas** con un pago a medias, un proyectil en vuelo, monedas en el aire y una carta por elegir: 600 pasos idénticos en cada caso.
- **Repetición** desde las órdenes de tres partidas enteras: idénticas. Ocupan entre 7 y 17 KB.
- **30, 60 y 120 cuadros**: misma huella. La espera del círculo ya no depende del ritmo.
- **Guardado**: trae lo antiguo sin tocarlo, repetirlo no duplica, un documento dañado se recupera de su generación anterior, y con el disco lleno o prohibido se avisa y se puede jugar.

Las funciones trigonométricas son propias ([mates.js](../motor/comun/mates.js)) para que den lo mismo en cualquier navegador. Solo se ha comprobado entre Node y Chrome, que comparten motor; Safari y Firefox quedan sin comprobar.

## F02–F07 · Partidas distintas, estrella, fusiones, terreno vivo y jefes (2026-12-28)

| Qué | Con qué | Resultado |
|---|---|---|
| Reglas sin gráficos: 8 ofertas, 6 destinos de la estrella, robo, escape y recuperación, 6 fusiones, 8 sucesos, doble o nada ganado y perdido, 8 jefes, adaptación, guardar a mitad de cada cosa | `node herramientas/probar-reglas.mjs` | 178 comprobaciones, todo correcto |
| Lo que se ve y se toca en PC: pronóstico con teclado, estrella (F), fusión (G/X), doble (N), trato, repetir condiciones, nueva variante, Relámpago y Reto de jefe | `node herramientas/probar-vivo.mjs` | 24 comprobaciones, todo correcto |
| Móvil simulado, incluido el pronóstico con el dedo | `node herramientas/probar-movil.mjs` | 26 comprobaciones, todo correcto |
| 4000 pronósticos (20 niveles × 200 semillas) | `probar-reglas.mjs` | Todos válidos y repetibles; la nueva variante nunca repite la pareja |

**Equilibrio** (`node herramientas/equilibrio.mjs semillas dificultad`, un piloto automático con tres aperturas, no personas):

| Dificultad | Partidas | Gana | Atascos | Minutos |
|---|---|---|---|---|
| Normal | 360 | 68 % | 0 | 3,4 |
| Difícil | 240 | 55 % | 0 | 3,3 |
| Pesadilla | 360 | 46 % | 0 | 3,3 |

- Antes del ajuste el piloto ganaba un 42 % en Normal, con tres jefes sin ninguna victoria. Se bajó la vida de las oleadas un 8 %, la última un 10 % y la de los jefes un 28 % (`ALIVIO` en `juego/escenarios.js`), y la Colmena pasó de tres nidos a dos.
- En Normal todas las ofertas quedan entre el 61 % y el 81 %, y todos los niveles entre el 28 % (nivel 3) y el 100 % (nivel 18).
- **Sin resolver**: en Pesadilla, el piloto solo gana el 6 % de los encuentros con la Colmena y ninguno de los pocos con el Coleccionista en el nivel 5. Antes tampoco pasaba ese nivel en esa dificultad.
- **Mapas alternativos (03.4)**: lo que cambia del mapa es la mina de la «Veta remota» y el camino que abre el terremoto. Los dos buscan un sitio que no pise caminos ni círculos; si el camino no cabe, sale el puente. No hay trazados completos nuevos por nivel.

## F08, F09 y F14 · Salón, rescates y hogar (2026-12-28)

| Qué | Con qué | Resultado |
|---|---|---|
| Puntos con desglose, siete categorías, empates, marcas que no cuentan y por qué, rama de rescate, archivo de reto dañado o de otra versión | `node herramientas/probar-salon.mjs` | 20 comprobaciones, todo correcto |
| En Chrome: perder, ver el final, rescatarse con Iria, ver los dos finales, perfiles separados, historial tras recargar | `node herramientas/probar-rescate.mjs` | 15 comprobaciones, todo correcto |
| En Chrome: hogar vacío y lleno, trajes, mascotas, museo, opciones, victoria por los pelos, todo sigue al volver | `node herramientas/probar-hogar.mjs` | 12 comprobaciones, todo correcto |
| Todo lo demás | `node herramientas/todo.mjs` | De seis en seis falló `probar-viaje.mjs` por saturación del equipo; sola pasó sus 18. Se volvió a cuatro a la vez |

- La pantalla escribía en el estado de la partida (el pulso de los círculos, las grietas) y una repetición podía salir distinta. Corregido: el dibujo ya no toca nada que se guarde.
- Trajes y mascotas no entran en la partida: no dan ventaja ni cambian una repetición. Desde la cámara del juego el traje se nota en botas y cuello, y por el rastro de color al correr.
- «Ver la jugada» empieza doce segundos antes de que cayera el último jefe; sin jefe, enseña los últimos 45.
- El museo cuenta los enemigos por las oleadas jugadas, no uno a uno.

## F10–F13 · Servicio, a dos, versus y rescates entre amigos (2026-12-28)

| Qué | Con qué | Resultado |
|---|---|---|
| Servicio: sesiones, contratos, amigos, visibilidad, reto diario, intento oficial único, trampas rechazadas, tablas por páginas, rescates con caducidad y retirada, separación por proyecto, copia y migración | `node herramientas/probar-servicio.mjs` | 51 comprobaciones, todo correcto |
| Arranque real (como `Jugar juntos.cmd`), corte de golpe, puerto ocupado, copia guardada, recuperada y dañada | `node herramientas/probar-arranque.mjs` | 17 comprobaciones, todo correcto. El `.cmd` también se ejecutó aparte |
| Reglas a dos sin gráficos: poderes, oro, compras a la vez, caídas, pases, ausencias, repetición | `node herramientas/probar-duo.mjs` | 29 comprobaciones, todo correcto |
| Dos aparatos por la red: cortes, 60 ms de retraso, reinicio del servicio, corte en pleno pase, abandono con la estrella, vuelta al final del jefe, versus con sabotaje y abandono | `node herramientas/probar-salas.mjs` | 40 comprobaciones, todo correcto |
| Dos Chrome de verdad, uno de PC y otro como móvil | `node herramientas/probar-juntos.mjs` | 26 comprobaciones, todo correcto |
| Reglas del versus | `node herramientas/probar-versus.mjs` | 15 comprobaciones, todo correcto |

**Presión a dos** (`node herramientas/equilibrio-duo.mjs 5`, Normal, 100 partidas de cada, pilotos automáticos). En solitario gana el 83 %. Con el doble de presión que pedía el plan, dos ganaban más que uno solo (85 %, medido antes de quitar el daño de más): salía más fácil. Se dejó en 2,5: un 60 % más de enemigos y un 56 % más de vida, sin subir el daño. Así gana el 70 %.

**Versus** (59 partidas con ganador en primera posesión, de 60): quien coge primero la estrella gana 31. No decide la partida. Dura unos 4 minutos, con 1,2 robos.

**Fallos encontrados al cerrar estas fases, ya corregidos**

- Iria tenía el mismo pulso que Chispa. Ahora tiene el suyo, «amparo»: cubre una zona, repara y levanta.
- A dos también subía el daño de cada enemigo, además de cantidad y vida.
- Quien se iba de la sala se quedaba con la estrella y seguía gastando el oro común.
- El juego preguntaba por el servicio aunque estuviera dentro de otra página, donde está prohibido.

**Lo que se aparta del plan**

- «Ceder construcciones» (11.3) no existe: las obras son de los dos desde el principio.
- No hay tablas de objetos, inventario ni movimientos: cristales y compras siguen en cada aparato.
- Quien recarga la página en mitad de su intento oficial puede volver a empezarlo; solo se cuenta uno, el primero que entrega.
- A dos no se adelanta el movimiento en pantalla: se nota el retraso de la red.

## F15 · Verificación final (2026-12-28)

**Aperturas con condiciones nuevas** (`PLANES="economía,barreras,torres,refugio y Chispa" DESDE=100 node herramientas/equilibrio.mjs 5 DIFICULTAD`). Semillas 100 a 104, que no se habían usado para ajustar nada. 200 condiciones por dificultad, cada una con las cuatro aperturas. Son pilotos automáticos sin nada del Taller, no personas.

| | Normal | Difícil | Pesadilla |
|---|---|---|---|
| Economía | 80 % | 70 % | 57 % |
| Refugio y Chispa | 83 % | 72 % | 59 % |
| Barreras | 75 % | 62 % | 48 % |
| Torres | 71 % | 61 % | 50 % |
| Condiciones donde ganan dos aperturas o más | 165 | 145 | 118 |
| Donde solo gana una | 14 | 20 | 27 |
| Donde no gana ninguna | 21 | 35 | 55 |

- La receta única se acabó: en la base, Economía ganaba con claridad en Difícil (55 % frente a 26 % de Torres); ahora las cuatro van de 61 % a 72 %.
- **Los 20 niveles se ganaron al menos una vez en las tres dificultades**, sin Taller. El peor es el 15 en Pesadilla: una de 40.
- Sigue muy duro el nivel 15 (23 %, 15 % y 3 %) y la Colmena en Pesadilla (13 %).

**Fluidez** (`node herramientas/rendimiento.mjs index.html capturas/f00/version-1.html`), Chrome sin ventana, 1920×1080, este PC, una medida de cada:

| Escena | Antes | Ahora |
|---|---|---|
| Combate intenso | 144 FPS, 4,3 ms | 143 FPS, 3,8 ms |
| Base llena | 142 FPS, 5,3 ms | 142 FPS, 6,3 ms |
| Lluvia de meteoritos | 144 FPS, 5,2 ms | 144 FPS, 5,5 ms |
| Fusiones | no había | 145 FPS, 4,3 ms |
| Dos héroes, 47 enemigos | no había | 144 FPS, 4,1 ms |
| Abrir el archivo, navegador incluido | 7,1 s | 7,5 s |
| Memoria tras 12 reinicios | 4,4 → 4,7 MB | 5,3 → 5,9 MB |

La pantalla limita a unos 144 FPS; los milisegundos son lo que cuesta dibujar un cuadro. Las escuchas no crecen al reiniciar (123 y 123).

**Volver atrás**: la etiqueta `version-1` guarda la versión anterior. Comprobado en Chrome, misma dirección: progreso en la antigua, victoria en la nueva, vuelta a la antigua (con las estrellas y los cristales nuevos) y otra vez a la nueva, sin perder nada.

**Batería completa** (`node herramientas/todo.mjs`): 19 pruebas y 561 comprobaciones, todo correcto, Node 24 y Chrome sin ventana en este PC. En la primera pasada fallaron cinco: una era un fallo real (el juego preguntaba por el servicio dentro de otra página), las demás eran pruebas que dependían del azar o de abrir demasiados programas a la vez, y se arreglaron.

**Sin comprobar**

- Teléfonos de verdad con lo nuevo, Safari y Firefox.
- El servicio en internet y con un PostgreSQL real; solo se ha usado la base local.
- Personas jugando: todo el equilibrio sale de pilotos automáticos.
- Fluidez en móviles con dos héroes y con fusiones.

## Némesis · civilizaciones, jefes, modos y 60 niveles (28-12-2026)

- **Pruebas**: las 21 de `herramientas/todo.mjs` pasan. Con el equipo cargado fallaron alguna vez `probar-movil` (Chrome tardó en abrir), `probar-viaje` y `probar-juntos`; repetidas solas pasan enteras.
- **Repeticiones viejas**: cuatro partidas sin civilización dan la misma huella con el código anterior y con este.
- **Dureza** (`node herramientas/calibrar.mjs`, pilotos con civilización, jefes y Némesis): niveles 1–20, 68 % en Normal (200 partidas); antes de los modos nuevos, 62 % en Difícil y 50 % en Pesadilla (100 cada una). Niveles 21–60, 59 % en Normal (400 partidas). Sin atascos.
- **Por civilización** (1–20): Caimanes 64, Filibusteros 63, Bachacos 76, Molinos 68, Espantos 75, Careyes 60, Meigas 73 %.
- **Por modo** (1–20): normal 67, invasión 61, conquista 70, cacería 83 %.
- **Némesis**: con memoria de que la artillería no le funciona, deja de usarla (14 veces → 0 en 16 partidas) y sigue con las corazas, que sí le funcionan. Todo queda en el dispositivo.
- **Fluidez**: 144 fps a 1280 × 720 en los niveles 8, 27, 33 y 42 en este PC. En teléfonos físicos **no** está medido.
- **Peso**: `index.html` pasa de 12,7 a 15,6 MB por los 29 modelos nuevos.
- **Por saber**: las cifras son de pilotos, no de personas. El nivel 60 no lo ha jugado nadie entero a mano.

## «Doble o nada» era una trampa (28-12-2026)

Gustavo avisó de que casi siempre perdía al usarlo. Medido con las mismas condiciones, aceptándolo siempre y nunca (`node herramientas/doble.mjs`):

| | Nunca | Siempre, antes | Nunca | Siempre, ahora | Apuesta ganada, antes → ahora |
|---|---|---|---|---|---|
| Normal | 76 % | 47 % | 71 % | 70 % (−1,5 ± 3,4) | 51 → 75 % |
| Pesadilla | 50 % | 21 % | 47 % | 44 % (−2,5 ± 3,4) | 40 → 66 % |

(Antes: 160 y 80 condiciones. Ahora: 200 y 120, por eso cambia la columna «nunca».)

**Por qué:** el botón salía a los dos segundos, con la oleada entera viva; la siguiente caía encima y se perdía el rato de construir. **Ahora** sale cuando ya ha salido toda la oleada, quedan 4 o menos y el refugio tiene al menos el 60 %. Al aceptar se recargan el pulso y la habilidad, el refugio puede perder un 15 % (antes 10), el oro es el doble de verdad (antes ×1,7) y después hay 12 segundos más para construir. Las cartas no cambian: tres si sale bien, dos si no.

En los niveles clásicos el botón ya no sale: allí solo existía la versión vieja. Tampoco sale en invasión, cacería ni conquista.

## El camino del terremoto no se podía defender (28-12-2026)

Gustavo avisó de que, al pulsar «Doble o nada», salía una ruta alterna casi imposible de parar. Es el suceso **Terremoto** de la oleada 3: abría un camino siete segundos después de avisar, a mitad de la oleada, y el botón adelantaba esa oleada sin dejar tiempo de construir.

| | Antes | Ahora |
|---|---|---|
| Círculos de torre a menos de 5 pasos (un camino normal: 59 %) | 22 % | 84 % |
| Mapas en los que no lo veía ninguna torre | 36 de 120 | 0 de 236 |
| Barreras que lo cortan | ninguna | al menos una |

Mismas condiciones, 95 por casilla (`node herramientas/terremoto.mjs 5`):

| | Llegan al refugio por él, antes → ahora | Partidas ganadas sin terremoto | Con el de antes | Con el de ahora |
|---|---|---|---|---|
| Normal | 29 → 3 % | 89 % | 65 % | 84 % |
| Normal, aceptando siempre la apuesta | 30 → 1 % | 87 % | 59 % | 91 % |
| Pesadilla | 35 → 7 % | 60 % | 28 % | 62 % |
| Pesadilla, aceptando siempre la apuesta | 35 → 4 % | 64 % | 29 % | 64 % |

Con 95 partidas el margen ronda ±10 puntos: el «antes» es peor sin duda; entre «sin terremoto» y «ahora» no se ve diferencia. Son partidas de pilotos, no de personas.

**Qué cambia:** el camino nuevo desemboca en uno de los de siempre, antes de alguna de sus barreras; entre los trazados que caben se elige el que más torres ve. La tierra se agrieta durante la oleada 3, pero no se abre hasta el descanso (si se apuesta, hasta el siguiente). Va por él uno de cada cuatro, nunca gigantes ni jefes. El dibujo sigue la misma curva por la que andan.

Cuelga de `camino: 1` en las condiciones: las partidas ya grabadas conservan el camino de antes y se repiten igual.

## Gráficos ligeros para gráficas integradas (28-12-2026)

Pedido tras probarlo en un i7 de tercera generación sin gráfica dedicada. Medido con Chrome dibujando **por software** (`SIN_GRAFICA`, sin tarjeta), nivel 1 con la base llena y una oleada. Sirve para comparar modos entre sí; **no dice los FPS del i7**, que no se han podido medir aquí.

| Lo que se dibuja en una pantalla 1080p | Altos | Ligeros |
|---|---|---|
| Al arrancar | 1920×1080 ×4: 4668 ms | 1368×770: 1235 ms |
| Recorte medio | 1190×670: 1477 ms | 1216×684: 1008 ms |
| Recorte máximo medido | 960×540: 980 ms | 912×513: 618 ms |

- Qué se recorta: sombra de 1536 con cuatro lecturas en vez de nueve, una lectura por capa de suelo, reflejos solo en lo pulido, luces lejanas fuera, 34.000 matas de hierba en vez de 130.000, texturas de 512 y bordes suavizados al final en lugar de varias muestras por punto. Los letreros siguen a resolución completa.
- Si ni así llega a 60, baja escalones y acaba en 30 FPS fijos.
- Se elige solo por el nombre de la gráfica ([graficos.js](../juego/graficos.js)); si una desconocida no llega, se apunta y la próxima vez arranca en ligeros. A mano: Opciones → Gráficos.
- Repetir: `node herramientas/medir-ligera.mjs ligera index.html 1080` y lo mismo con `alta`.

## Vender y mover torres, y objetivo extra por nivel (28-12-2026)

- Entre oleadas, junto a una torre: **vender** (B, dos toques) devuelve el 60 % de lo pagado; **mover** (T y pisar un círculo de torre libre) cuesta el 15 %. No se tocan las fundidas, prestadas, robadas ni la que lleva la estrella. En versus no está.
- Cada nivel del viaje tiene un objetivo extra fijo que da 15 cristales una sola vez. Se ve en la ficha, en el pronóstico, durante la partida y al final.
- Con qué frecuencia lo cumple el piloto **sin buscarlo**, en 119 victorias de 180 partidas en Normal (3 por nivel): barreras en pie 5 %, cuadrilla 6 %, refugio 16 %, torre alta 27 %, fundir 29 %, sin habilidad 33 %, tres clases 45 %, ahorro 61 %, refugio sano 62 %, pocas torres 80 %. No mide lo que cuesta buscándolo a propósito.
- Pruebas: `node herramientas/probar-objetivos.mjs` y las secciones nuevas de `probar-reglas.mjs`.

## Espera de 0,6 s y trabajadores con puesto (28-12-2026)

Pedido: «1,5 segundos penaliza mucho» y «algunos trabajadores siguen quedándose sin nada que hacer en el camino».

**Por qué se paraban.** 40 partidas del viaje con el piloto «economía». Parados, cerca del 35 % del tiempo, y casi nunca por atasco (menos del 0,5 %): sobre todo porque nada producía (sin minas ni granjas, o filón agotado) o porque lo que había ya lo recogía otro. Además esperaban junto al refugio, muchas veces en pleno camino.

| Las mismas 40 partidas | Antes | Ahora |
|---|---|---|
| Tiempo parados en el camino | 6,89 % | 0,13 % |
| Entregas | 2270 | 2566 |
| Parados porque nada produce | 20,5 % | 18,9 % |
| Partidas que gana el piloto (720 en Normal, `calibrar.mjs 0 12`) | 73 % | 80 % |

- Quien está libre espera en la mina o granja con menos gente; si nada produce, cerca del refugio y fuera del camino. Si toda la cuadrilla está así, un consejo dice qué construir.
- Seguirá habiendo trabajadores parados si faltan minas: eso es del jugador, no un fallo.
- El juego queda **algo más fácil** (7 puntos con el piloto). No se ha compensado la dureza.
- Excepción: si la torre se puede fundir, o Chispa le trae la estrella, siguen siendo 1,5 s. Con 0,6 empezaba a pagarse la mejora y ya no dejaba fundir ni poner la estrella (lo cazaron las pruebas en Chrome).
- Las cifras de la tabla son de antes de esa excepción.
- Cuelga de `crea.afinado`: partidas guardadas, repeticiones y retos de antes conservan sus 1,5 s y se repiten igual. Comparar: `AFINADO=0 node herramientas/calibrar.mjs 0 12`.

## Ranking por internet (28-12-2026)

Usuario sin correo ni contraseña, con código privado para entrar en otro aparato. Las victorias se encolan y se envían al haber conexión; el servicio vuelve a jugar cada una antes de puntuarla. Rechazos probados: puntos inflados, partida recortada, copia de la de otra persona, nombre reservado. Pruebas: `probar-ranking.mjs` (servicio) y `probar-ranking-juego.mjs` (en Chrome, sin conexión y al volver). Encendido en Render y Neon el mismo día: [RANKING-EN-LINEA.md](RANKING-EN-LINEA.md).

## Dureza después de la espera corta, e Infierno (28-12-2026)

Pedido: con 0,6 s, Pesadilla se pasaba fácilmente; y una dificultad nueva que casi nadie gane. Piloto, viaje completo (`calibrar.mjs 0 <partidas por nivel> <DIFICULTAD>`):

| Victorias del piloto | Con 1,5 s | Con 0,6 s | Ahora |
|---|---|---|---|
| Normal | 73 % (720) | 80 % (720) | 79 % (480) |
| Difícil | sin medir | sin medir | 56 % (480) |
| Pesadilla | 47 % (480) | 57 % (480) | 38 % (480) |
| Infierno | no existía | no existía | 15 % (600) |

- **Base**: más vida para la tropa (Normal +7 %, Difícil +13 %, Pesadilla +22 %, Infierno +50 % y un ajuste propio por nivel).
- **Racha**: cada oleada que acaba sin que toquen el refugio hace la siguiente más dura (Difícil +5 % hasta +30 %, Pesadilla +10 % hasta +70 %, Infierno +12 % hasta +120 %). Si lo tocan, baja a la mitad. Se ve en el panel. Crítica recibida: puede compensar dejarse pegar.
- **Niveles de jefe** (múltiplos de 5): la subida va a la mitad. Con ella entera, el nivel 5 en Pesadilla pasó del 20 % al 0 % (60 partidas cada vez).
- **Infierno**: además, la IA enemiga cambia hasta el 70 % de una oleada para responder a tu defensa (50 % en Pesadilla). En los doce niveles de jefe el piloto gana entre el 4 % y el 18 % (50 partidas por nivel), y todos los demás tienen alguna victoria medida: difícil, pero posible sin pagar ni usar el Taller. El piloto no juega como una persona.
- Cuelga de `crea.afinado = 2`: partidas guardadas, repeticiones y retos anteriores no cambian. Constantes en `APRIETO` (`juego/niveles.js`) e `INFIERNO` (`juego/viaje.js`). El servicio lo admite desde la migración 007.

## Disfraces de jefe (28-12-2026)

`node herramientas/construir.mjs familia` hace una versión particular con jefes, estandartes, frases y color de marea propios, leídos de la carpeta `familia/` (fuera del repositorio). Solo cambia el aspecto y los textos: las reglas y las repeticiones son las mismas. La versión pública lleva la lista vacía.

## ¿A ×1,5 es más fácil? (29-12-2026)

Medido en Chrome: con el botón en ×1, ×1,2 y ×1,5, el juego y los enemigos van a ×1,00, ×1,19 y ×1,50. Piloto en Pesadilla, niveles 1 a 30, las mismas 240 partidas: gana el 33 % a ×1 y el 31 % a ×1,5. La velocidad no regala nada; lo único que no se acelera es la espera de 0,6 s para construir, que a ×1,5 perjudica un poco. No mide cómo juega una persona. Repetir: `PRISA=1.5 NIVELES=1-30 node herramientas/calibrar.mjs 0 8 PESADILLA`.

## Estabilidad y resistencia · 1 de enero de 2027

Versión pública 476e323. La batería inicial completó 32 programas sin fallo y falló probar-viaje al buscar el botón del taller tras la recarga. Pasó al repetir de forma aislada. Ahora la prueba espera explícitamente a que existan los controles y falla si no aparecen. Una prueba adicional reprodujo 72 excepciones al denegar Gamepad. El cliente deja de consultar los mandos si recibe SecurityError. La compilación publica conserva los cinco disfraces previos y pasó viaje, permisos, expediciones y nube. Esto no garantiza ausencia de fallos fuera de lo probado.

Se midieron 1.974 partidas únicas por nivel, dificultad y semilla, todas con resultado y sin atasco al límite de 900 segundos simulados. Para repetir la base, ejecutar node herramientas/resistencia.mjs capturas/resistencia-enero.jsonl 6. Guarda cada resultado y reanuda el mismo archivo. Usar otro fichero si cambian las reglas. Se usan las seis semillas de índice 900 a 905 por nivel, tres estrategias, oferta alternada, afinado vigente y resistencia del escenario sin sustituirla. Los promedios de vida incluyen derrotas con cero.

| Modo | Victorias en 360 | Vida final media |
|---|---:|---:|
| Normal | 252 | 61,7 % |
| Difícil | 175 | 40,1 % |
| Pesadilla | 108 | 24,3 % |
| Infierno | 49 | 9,5 % |

En Normal se ganó cada nivel al menos una vez. Comprobaciones adicionales con SOLO y DIF en el mismo script, sin mezclar estas muestras con las tasas base. Los niveles 30 y 60 de Normal dieron 15/30 y 9/30. En los doce jefes con 18 semillas por nivel se ganaron 18/216 en Pesadilla y 15/216 en Infierno. La diferencia entre ambos en jefes es pequeña. Se ampliaron las pruebas sin victorias hasta 50 intentos en Pesadilla 25 y 55 e Infierno 60, con 6, 3 y 1 victorias respectivamente. Pesadilla 35 dio 0/50 y luego 8/120. Conviene observar estos dos últimos cuellos de botella con jugadores reales. Se conserva la dificultad por la progresión global y la evidencia de victorias. Son simulaciones del piloto. [Resultados por nivel](resistencia-2027-01-01.csv).
