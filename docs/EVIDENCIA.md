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
