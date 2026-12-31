# Modo básico para teléfonos de pocos recursos: qué falta

Para Codex. Escrito el 30-12-2026 a las 21:20. Pedido de Gustavo: que el juego detecte antes de empezar con qué gráficos arrancar en un teléfono humilde, que corra con lo elemental y que la imagen no pierda mucho.

Integrado en la versión pública del 30 de diciembre junto con la mejora de latencia. Pasaron las pruebas de reglas y móvil en el HTML público. Sigue pendiente medir en hardware móvil real.

## Qué hay hecho

Todos los teléfonos arrancaban en la calidad `movil`. Ahora hay otra, `basica`.

| Archivo | Cambio |
|---|---|
| `juego/graficos.js` | `esHumilde()`, escalones `DE_BASICA`, modo `basica` y elección en `calidadDe()` |
| `juego/principal.js` | Pasa memoria y núcleos a `calidadDe()`, marca de carga a medias, apunta el teléfono que no llega, rótulos a 1,5 de densidad como mucho |
| `juego/mundo.js` | Versión sencilla de cada modelo, 4 luces como mucho, sin muestras |
| `motor/comun/gl.js` | `aligerar(2)` define `LIGERO` y `BASICO` en los programas |
| `motor/escena/render/suelo/luz-dia.js` | Con `BASICO`, una lectura de sombra |
| `campo.js`, `cuerpos.js`, `texturas.js`, `tramas.js` | 16.000 matas, sombra de 1024, suelo de 512 y tramas de 256 |
| `herramientas/probar-reglas.mjs` | 16 casos de detección |
| `herramientas/medir-telefono.mjs` | Nuevo: medida y foto en un teléfono simulado |

Cuándo toca `basica` en un aparato táctil:

- 2 GB de memoria o menos, 4 núcleos o menos (salvo Apple), o una gráfica de la lista `MOVIL_FLOJA`.
- La gráfica quedó apuntada en `ajustes.floja`: no llegaba ni a 30 FPS recortando, perdió el contexto gráfico, o la carga anterior se cortó a medias.
- Opciones → Gráficos → Ligeros, o `?basica` en la dirección. «Altos» obliga a `movil`.

## Qué se ha comprobado

- `probar-reglas.mjs`: todo correcto, antes de tus últimos cambios en `juego/nucleo.js`.
- Con memoria y gráfica fingidas (2 GB, PowerVR GE8320), el juego eligió `basica` y llegó a la partida.
- Coste de un cuadro, nivel de índice 9, dibujando **por software** en el PC. Una medida de cada modo. Sirve para comparar, **no dice los FPS de un teléfono**:

| Modo al arrancar | Resolución | Por cuadro |
|---|---|---|
| `movil`, la página de antes | 1520×684 | 1341 ms |
| `basica` | 1200×540 | 482 ms |

- Fotos en `capturas/telefono/` (`movil.jpg` y `basica.jpg`; esa carpeta no va a git). Se reconoce todo. Se nota en las rocas, más lisas, y en la cúpula, que pierde el dibujo de los paneles.

## Qué falta

1. **Pasar todas las pruebas antes del commit** (`node herramientas/todo.mjs`). Con el `index.html` de las 21:20:14 y los archivos quietos se repitieron siete: móvil, reglas, pausa, instalar, nube, guía y arranque. Las demás no se han pasado con este cambio. En la primera tanda, lanzada mientras se reconstruía la página, fallaron guía y arranque; repetidas, pasaron. No se investigó la causa: si vuelven a fallar, mirar si dependen de la carga del equipo.
2. **Probar la carga cortada.** Escrito y sin ejecutar nunca. Con un teléfono bueno fingido (8 GB, 8 núcleos, `Adreno (TM) 740`):
   - Abrir y recargar normal: sigue en `movil` y `localStorage['refugio-cargando']` no existe.
   - Poner esa clave a `1` antes de cargar: arranca en `basica`, y la vez siguiente también.
   - Salir o cambiar de aplicación durante la carga: no debe pasar a `basica`.
   - Elegir otra opción en Gráficos borra `floja`.

   Dejarlo como prueba en `herramientas/`, con nombre `probar-….mjs` para que lo recoja `todo.mjs`.
3. **Probar la pérdida de contexto** con `WEBGL_lose_context`: el juego recarga a los 150 ms. Confirmar que `floja` alcanza a guardarse antes en IndexedDB.
4. **Aclarar el marcador vacío de la foto.** En `basica.jpg` salen 0 de oro y la oleada sin texto. Lo más probable es que la herramienta pausara antes del primer `hud()`, pero no está comprobado. Esperar en `medir-telefono.mjs` a que el oro tenga valor y repetir la foto.
5. **Mirar más escenas en `basica`**: nivel con hierba, lluvia, jefe grande y transparencias junto a Chispa. Solo se ha visto una.
6. **Medir en un teléfono de verdad.** En la pausa salen FPS, calidad y gráfica. Con eso, ajustar `MOVIL_FLOJA`: sus límites salen de lo que sé de esas gráficas, no de medidas.
7. **Documentar**: añadir el modo a `docs/MOVIL.md` (hoy dice que el móvil «empieza en media») y las medidas a `docs/EVIDENCIA.md`.
8. **Commit** en español, separado de los cambios de red.

## Mejoras posibles, sin empezar

- **Memoria**: en `basica` se suben a la gráfica los dos niveles de cada modelo (17,4 MB) y solo se usa el sencillo. Subir uno, en `subirModelo()` de `motor/escena/render/mallas.js`.
- **Chispa** se calcula punto a punto (`juego/chispa.js`). Puede pesar bastante; medirlo con `ajustes.chispa = false` antes de tocar nada.
- **Descarga**: el modo no reduce los 15,6 MB de `index.html`. Para eso habría que separar los modelos del archivo.

## Publicación

Usar `node herramientas/construir.mjs publica` con el historial de Git disponible. Conserva los cinco disfraces previamente publicados y la marca de exclusión de buscadores. No incorpora archivos de familia/. Las cinco imágenes coinciden con la versión anterior.
