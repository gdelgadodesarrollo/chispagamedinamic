# Encender el ranking por internet

**Encendido el 28-12-2026** en <https://refugio-estelar.onrender.com> (Render gratis, Virginia) con la base en Neon. Estado: <https://refugio-estelar.onrender.com/api/v1/salud>. Solo se conecta la página pública; las copias de casa no tocan el ranking. Lo de abajo queda por si hay que montarlo otra vez.

El juego es público. Hace falta un sitio donde vivan los puntos: un **servicio** (el programa que los comprueba) y una **base de datos** (donde se guardan). Los dos tienen plan gratuito. Las cuentas tiene que crearlas el dueño del juego.

Mientras no esté encendido no se pierde nada: cada partida ganada se queda en cola en el aparato y se envía cuando haya servicio.

## 1. La base de datos (Neon)

1. Entra en <https://neon.com> y elige **Sign up → GitHub**.
2. Crea un proyecto. Nombre libre; región, **AWS US East 1 (N. Virginia)**, la misma que usa el servicio.
3. Pulsa **Connect** y copia la dirección que empieza por `postgresql://`.

Esa dirección es una llave: no la pegues en un chat, en un archivo del proyecto ni en GitHub.

## 2. El servicio (Render)

1. Entra en <https://render.com> y elige **Sign up → GitHub**.
2. **New → Blueprint** y escoge el repositorio `chispagamedinamic`. Lee solo [render.yaml](../render.yaml), que ya trae todo configurado.
3. Pedirá un único dato, `DATABASE_URL`: pega ahí la dirección de Neon.
4. **Apply** y espera a que ponga «Live». Copia la dirección pública, del tipo `https://refugio-estelar-xxxx.onrender.com`.
5. Para comprobarlo, ábrela con `/api/v1/salud` al final: tiene que contestar.

## 3. Conectarlo al juego

Esa segunda dirección, la de `onrender.com`, no es secreta. Va en `SERVICIO`, al principio de [ranking.js](../juego/ranking.js). Después: `node herramientas/construir.mjs`, probar y publicar.

## Qué esperar del plan gratuito

- Se duerme tras 15 minutos sin uso y tarda alrededor de un minuto en despertar. El juego no espera: la cola se envía cuando contesta.
- Las partidas en directo (a dos y versus) no están en la página pública: siguen siendo para casa, con `Jugar juntos.cmd`.
- Las condiciones pueden cambiar: [Render](https://render.com/docs/free), [Neon](https://neon.com/pricing).

## Qué está blindado

| Intento | Qué pasa |
|---|---|
| Mandar puntos inventados | El servicio no se fía del número: vuelve a jugar la partida entera con las órdenes recibidas y calcula él los puntos |
| Recortar o retocar una partida | No cuadra y se rechaza |
| Mandar la partida de otra persona | Se rechaza si coincide demasiado con una ya publicada |
| Repetir la misma para sumar | Cuenta una vez, la mejor de cada nivel |
| Inundar el servicio | Límites por minuto, por hora y por tamaño |
| Entrar en el usuario de otro | Hace falta su código privado; se puede cambiar y cerrar los demás aparatos |
| Nombres ofensivos o que se hagan pasar por el sistema | Filtro al crear el usuario |
| Cambiar el juego publicado | Solo puede la cuenta de GitHub dueña del repositorio; la rama `main` no se puede borrar ni reescribir |

## Qué no se puede impedir

- Que alguien copie el código: el repositorio es público y un juego de navegador siempre se descarga entero.
- Que alguien cambie su propia copia para jugar en su casa. Esas partidas no entran en el ranking.
- Que un programa juegue «bien» siguiendo las reglas. El servicio ve una partida correcta.

Por eso lo más valioso que hay que proteger es la cuenta de GitHub: activa la verificación en dos pasos en **Settings → Password and authentication**.
