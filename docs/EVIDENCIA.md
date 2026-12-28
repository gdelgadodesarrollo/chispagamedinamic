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
