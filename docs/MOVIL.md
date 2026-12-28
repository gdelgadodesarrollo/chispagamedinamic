# El juego en el móvil

## Cómo jugarlo

1. Doble clic en `Jugar en el movil.cmd` y deja esa ventana abierta.
2. Con el móvil en la misma red que el PC, abre en su navegador la dirección que sale, del tipo `http://192.168.x.x:8750`.
3. Si Windows pregunta por el cortafuegos, permite solo redes privadas.

El servidor entrega únicamente `index.html`; cualquier otra ruta da 404. No publica nada en internet.

## Qué cambia respecto al PC

- **Palanca**: nace donde se apoya el dedo, en cualquier punto libre, y lo sigue si se aleja.
- **Botones**: pulso, habilidad, siguiente oleada y especialidades responden aunque otro dedo esté en la palanca.
- **Horizontal y pantalla completa**: al empezar, donde el navegador lo permita. De pie, se pausa y pide girar. El iPhone no deja forzarlo: se gira a mano.
- **Calidad**: empieza en «media» y sube o baja sola. Con `?alta` o `?baja` en la dirección se fuerza.

## Comprobado y por comprobar

- Comprobado en Chrome simulando un móvil (844×390, 740×360, tableta 1180×820 y de pie), sin las texturas propias de PC: `node herramientas/probar-movil.mjs`.
- **Sin comprobar en un teléfono de verdad**: fluidez, calor, batería, sonido, y Safari en iPhone.
- El progreso se guarda en cada aparato: el del PC no pasa al móvil. Si cambia la dirección del PC en la red, el navegador del móvil lo ve como otro sitio y el progreso empieza de cero.
