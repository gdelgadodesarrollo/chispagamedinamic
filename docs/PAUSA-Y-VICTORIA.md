# Viaje 4 · 30 de diciembre de 2026

Gustavo informa de victoria con enemigos visibles. La imagen es posterior a salir de la ventana para capturar. En Viaje 4, Pesadilla, se reprodujo la pausa al perder el foco y se encontró un aviso de oleada superada al elegir cartas durante una invasión en curso. No se reprodujo una victoria final espontánea con enemigos vivos.

## Diseño y comprobación

En solitario, al perder el foco se congela la escena sin cubrirla. Al recuperar el foco tras al menos 600 ms se muestra la pausa si seguía en combate. Una pausa manual se conserva. Una pestaña oculta mantiene la protección que ya tenía. Las salas siguen dependiendo del servidor.

Las cartas de invasión indican la oleada en curso. Se comprueban fase, condición del asalto, enemigos, refuerzos y naves antes del festejo y antes de escribir un resultado. Las órdenes de victoria del árbitro en partidas en línea conservan su significado. No cambian el motor, los contratos ni los guardados.

Esquema existente sin migraciones

    Perfil 1 ── N Resultado
    Perfil 1 ── 0..1 Partida pendiente

## Plan de ejecución para Codex y evidencia

1. Reproducir en Chrome la pérdida de foco en Viaje 4, Pesadilla. Antes del cambio falló la comprobación de foco breve con el refugio en 650 y la oleada 1 activa.
2. Corregir en un commit los avisos, validación final y foco. Regenerar index.html.
3. Ejecutar node herramientas/probar-pausa.mjs. Pasó en Chrome local. Se simularon eventos de foco, se adelantó la llegada de la segunda oleada y se inyectó un aviso de victoria erróneo que no generó resultado. Con bajas aceleradas, llegó al final en la oleada 5 de 5, cero pendientes y un resultado.

Pendiente comprobar con la herramienta de recortes de Windows y una partida real de la versión pública. Si reaparece, distinguir el panel de mejoras del panel de resultado con estrellas y consultar la repetición de Mis partidas.
