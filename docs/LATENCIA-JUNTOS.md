# Respuesta del movimiento en Juntos · 30 de diciembre de 2026

El navegador acumulaba pasos al cargar una partida y conservaba la demora mientras hubiera entre 3 y 14 pendientes. Ahora consume el exceso sobre 3 con un máximo de 16 por cuadro. Al recibir una nueva captura descarta la predicción anterior.

El héroe local y su cámara responden con una copia visual del desplazamiento. Se utilizan las mismas colisiones que en el núcleo. Se comparan las órdenes pendientes con los movimientos de ese jugador en el registro confirmado y se corrige la imagen de forma gradual. Se limita la anticipación a 250 ms. Al soltar el control se envía la parada sin esperar el intervalo de envío. La simulación sigue en el servidor, incluidas compras, daño, sabotajes y resultado. Se mantienen el contrato, los datos y la clasificación.

## Comprobaciones

- node herramientas/probar-juntos.mjs latencia abre dos Chrome sobre un servicio local. Añade 56 ms en cada sentido y mide cuatro arranques por navegador desde el mando simulado hasta que cambia la posición dibujada. Sin medir la demora física de la pantalla ni la del sensor táctil.
- Antes, PC 422–443 ms y móvil simulado 339–383 ms, con 12 y 10 pasos pendientes al final. Después, segunda prueba, PC 7–58 ms y móvil simulado 11–61 ms, un paso pendiente en cada uno, sin solicitar nuevas capturas. Confirmación de las órdenes entre 164 y 267 ms. En una ejecución anterior hubo un pico de confirmación de 718 ms.
- node herramientas/probar-nucleo.mjs y node herramientas/probar-salas.mjs pasaron. Las pruebas de navegador se hicieron en la carpeta de trabajo compartida con cambios gráficos móviles en curso.
- Prueba final del HTML preparado para el commit, aislado de los cambios gráficos. Con 112 ms de demora artificial, cuatro arranques por cliente. PC 14 ms, móvil simulado 13–14 ms, confirmaciones 167–201 ms. Quedaron 1 y 2 pasos pendientes respectivamente y no hubo resincronizaciones.
- Pendiente probar en el teléfono físico y en Render tras publicar. El movimiento local no elimina el retraso de las acciones que confirman las islas.
