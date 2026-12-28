# El juego en el móvil

## Cómo jugarlo

1. Doble clic en `Jugar en el movil.cmd` y deja esa ventana abierta.
2. Con el móvil en la misma red que el PC, abre en su navegador la dirección que sale, del tipo `http://192.168.x.x:8750`.
3. Si Windows pregunta por el cortafuegos, permite solo redes privadas.

El servidor entrega únicamente `index.html`; cualquier otra ruta da 404. No publica nada en internet.

## Como una aplicación, sin cable ni PC

Abre <https://gdelgadodesarrollo.github.io/chispagamedinamic/> en el teléfono.

- **Android (Chrome)**: botón «Instalar» del menú del juego.
- **iPhone**: tiene que ser en Safari. Compartir → «Añadir a pantalla de inicio».
- Dentro de WhatsApp, Instagram y parecidos no se puede: abre el enlace en el navegador.

Una vez abierto con red, funciona sin conexión. Para llevar el progreso de un aparato a otro: Opciones → «Guardar una copia de mi progreso» y «Traer una copia». Entra como otro jugador, sin tocar lo que hubiera.

Para jugar con otra persona: [JUGAR-JUNTOS.md](JUGAR-JUNTOS.md).

## Qué cambia respecto al PC

- **Palanca**: nace donde se apoya el dedo, en cualquier punto libre, y lo sigue si se aleja.
- **Botones**: pulso, habilidad, siguiente oleada y especialidades responden aunque otro dedo esté en la palanca.
- **Horizontal y pantalla completa**: al empezar, donde el navegador lo permita. De pie, se pausa y pide girar. El iPhone no deja forzarlo: se gira a mano.
- **Calidad**: empieza en «media» y sube o baja sola. Con `?alta` o `?baja` en la dirección se fuerza.

## Comprobado y por comprobar

- Comprobado en Chrome simulando un móvil (844×390, 740×360, tableta 1180×820 y de pie), sin las texturas propias de PC: `node herramientas/probar-movil.mjs`.
- **Sin comprobar en un teléfono de verdad**: fluidez, calor, batería, sonido, y Safari en iPhone.
- El progreso se guarda en cada aparato: el del PC no pasa al móvil. Si cambia la dirección del PC en la red, el navegador del móvil lo ve como otro sitio y el progreso empieza de cero.

## En la nube

- Página privada en la cuenta de Claude de Gustavo: <https://claude.ai/artifact/MxcXySdiBoXJWtwnN1NQ4s>. Solo la abre su cuenta mientras no la comparta. Para actualizarla se vuelve a subir `index.html`.
- **Dirección pública, sin cuenta:** <https://gdelgadodesarrollo.github.io/chispagamedinamic/>. La sirve GitHub Pages desde la rama `main` del repositorio `gdelgadodesarrollo/chispagamedinamic`, público desde el 28-12-2026. Cada subida a `main` actualiza el juego sola, en uno o dos minutos.
- Al ser público, cualquiera puede ver el código, los documentos y el historial. No subir claves ni datos de partidas.
- `node herramientas/probar-web.mjs` entra en la dirección pública como un móvil y empieza el primer nivel.
- `node herramientas/probar-nube.mjs` lo prueba dentro de un marco encerrado, con y sin permiso para guardar.

## Fluidez en Android

Un Android iba pixelado y a tirones. Al simular un procesador cinco veces más lento, el juego bajaba la nitidez al mínimo aunque la gráfica fuera sobrada, y eso casi no ahorraba nada. Ahora recorta antes sombras y hierba, reutiliza los rótulos ya dibujados y, si no llega a 60, se queda en 30.

| Mismo combate, procesador a 1/5 | Antes | Ahora |
|---|---|---|
| Imagen | 915×412 | 1610×725 |
| Cuadros por segundo | 31 | 28, a propósito |
| Tirones de más de 50 ms en 9 s | 22 | 7 |

Es una sola medida de cada versión, en el PC. Falta verlo en el teléfono: en la pausa aparecen los FPS, la calidad y el modelo de la gráfica.
