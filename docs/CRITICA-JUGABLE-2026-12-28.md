# Refugio Estelar · Crítica jugable del 28 de diciembre de 2026

**16/20.** Volvería para probar otra estrategia y para rescatar una derrota. El juego pierde puntos al presentar demasiadas decisiones antes de que el jugador entienda qué arriesga. La nota es una valoración de diseño.

## Qué conservaría

- **Chispa y la estrella.** Al ir físicamente a construir, dejas un frente sin tu ayuda. Si llevas la estrella del refugio a una torre, pierdes el escudo y ganas un 80 % de daño y más alcance. En una mina duplicas el oro y atraes a las urracas. Esta decisión merece ser la protagonista del primer nivel.
- **El rescate con Iria.** Volver al momento crítico para salvar a tu propia Chispa da una historia a una derrota. Destacaría esta opción al perder. La revisé en las reglas y en las capturas existentes.
- **La identidad de las zonas.** Los Caimanes del Orinoco y los Bachacos se recuerdan por cómo hablan y cómo atacan. El mapa de puntos numerados adelanta poco de esa personalidad. Mostraría una silueta del jefe o un paisaje de cada zona.
- **Las respuestas de Némesis.** Si tapas un camino con muros y te avisan de que viene un ataque aéreo, puedes cambiar tu plan. Esa es la clase de dificultad que conservaría.

## Qué cambiaría primero

1. **El estreno.** Probaría una primera oleada sin ofertas, con tiempo para construir una torre y ver cómo dispara. Al terminar invitaría a mover la estrella y mostraría qué se pierde y qué se gana. Reservaría las ofertas para el segundo nivel y para repetir el primero.
2. **Los avisos.** En la prueba a 1366 × 768, junto a la torre aparecieron a la vez vender, mover, reclutar, colocar la estrella y adelantar la oleada. Al elegir una carta se seguían viendo detrás otras tres opciones con las mismas teclas. Ocultaría esas opciones mientras esté abierta la elección y dejaría los consejos secundarios para cuando te alejes de la torre.
3. **La repetición.** Los Llanos, Los Andes y Tierra del Fuego repiten en los niveles 21–25, 36–40 y 51–55 el mismo orden de reglas y cantidad de caminos. Cambian los escenarios y rivales. Daría a cada zona una decisión propia. Por ejemplo, en Los Andes podrías cerrar un paso a costa de desviar enemigos hacia la mina.
4. **La racha de defensa perfecta.** En Difícil y Pesadilla defender sin daño refuerza la oleada siguiente. Si el refugio pierde vida se reduce a la mitad el incremento acumulado. Puede incentivar dejar pasar un golpe. Probaría convertirlo en una apuesta voluntaria con recompensa, aprovechando «Doble o nada».

## Evidencia y límites

Probé el menú, el pronóstico, el movimiento, la construcción, el traslado de la estrella y la primera oleada en Chrome local con un perfil temporal. Con Pacto del mercader, una torre mejorada con la estrella y Chispa a su lado, el refugio conservó 650/650 al llegar a la elección de cartas. Capturas locales en `capturas/critica-local/`.

En el motor de juego ejecuté 48 simulaciones de «Primer paso» en Normal. Repetí las semillas del 1 al 24 con cada una de las dos ofertas propuestas en su escenario de estreno, sin historial. Dejé a Chispa quieta, sin construir ni usar habilidades. Al superar una oleada elegí siempre la primera carta para continuar.

| Oferta | Superó la primera oleada | En qué oleada cayó el refugio |
| --- | ---: | --- |
| Última guardia | 24 de 24 | 12 en la segunda y 12 en la tercera |
| Cuadrilla de constructores | 0 de 19 | Todas en la primera |
| Pacto del mercader | 0 de 5 | Todas en la primera |

La diferencia muestra cuánto puede aplazarse la primera construcción. No mide la probabilidad de victoria de una persona. Con el piloto «torres» en el mismo nivel y las semillas 7, 38, 69 y 100, las dos opciones de cada pareja acabaron en victoria. También probé al piloto en los niveles 2, 3, 5, 7, 9, 12, 20, 21, 40 y 60. La muestra es exploratoria.

El `index.html` que abrí ofrecía Normal, Difícil y Pesadilla. Las fuentes locales ya incluían Infierno. Las simulaciones usan las fuentes con `AFINADO = 2`. Quedan fuera de la nota el sonido, el rendimiento en teléfono físico, las partidas en red y una campaña completa con jugadores humanos. No se modificó el juego.

Referencias del proyecto en [estrella](../juego/estrella.js), [ofertas](../juego/escenarios.js), [viaje](../juego/viaje.js), [racha](../juego/nucleo.js), [Némesis](../juego/nemesis.js), [rescate](../juego/rescate.js) y [piloto](../herramientas/piloto.mjs).
