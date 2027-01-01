# Jugar juntos

Actualización del 1 de enero de 2027. El cooperativo en una PC se abre en Expediciones y funciona sin servidor. Para la liga, señales, pruebas e instalación véase [Expediciones](EXPEDICIONES.md).

El juego normal no necesita nada de esto. El ranking por internet va aparte: [RANKING-EN-LINEA.md](RANKING-EN-LINEA.md). Hace falta solo para el reto diario, la campaña a dos, el versus, los amigos y los rescates de otra persona.

## Partida rápida e invitaciones

Abre **Juntos**, elige **Cooperativo**, **Versus 1 vs 1** o **Versus 2 vs 2** y acepta la propuesta. Se inicia al aceptar todos. **Buscar otro** excluye a los jugadores de la propuesta durante esa búsqueda. Cada propuesta dura 45 segundos. El nivel mostrado es el mayor con estrellas guardado en el servidor, con 1 como nivel inicial.

Para jugar con una persona concreta, ambos deben estar en el menú del juego con su perfil en línea. En **Amigos** pulsa **Invitar a cooperativo** o **Invitar a versus** junto a su nombre. La invitación aparece incluso en otra pestaña del menú. Para hacerse amigos por primera vez usen **Agregar amigo con código** o agréguense al terminar una partida. La amistad requiere aceptación.

Al terminar pueden pedir revancha en el mismo nivel, volver a la sala para seguir, cambiar de modalidad o salir. Para elegir equipo o nivel manualmente, despliega **Sala privada**.

### Diseño técnico y continuidad

El canal autenticado de juego v1 acepta un saludo SOCIAL. El controlador valida mensajes con Zod y delega en encuentros, que mantiene presencia, colas y propuestas por proyecto en la instancia actual. Las reservas se pierden al reiniciar. La sala y todos sus miembros se insertan en una transacción al completar las aceptaciones. El cliente confirma automáticamente la disponibilidad por el canal habitual. No se añade infraestructura.

Esquema existente, sin migración de datos

```text
proyecto 1 ── N perfil 1 ── N miembro N ── 1 sala 1 ── N partida
perfil 1 ── N vinculo N ── 1 perfil
perfil 1 ── N progreso N ── 1 nivel
```

Plan de ejecución para Codex

1. Incorporar propuestas, control de amistad, creación transaccional y pruebas de red.
2. Integrar menú, invitaciones y acciones finales. Compilar con el perfil publica y conservar los cinco disfraces existentes.
3. Verificar y publicar conjuntamente cliente y servidor. Los clientes anteriores conservan sus salas por código.

Brechas previas. Las salas activas requieren una sola instancia. Antes de escalar hay que compartir la coordinación entre procesos. El servicio de salas conserva SQL antiguo en el cambio de lados y mensajes previos sin DTO de salida. Su migración compatible consiste en mover esa consulta al repositorio y validar los mensajes actuales conservando sus campos.

Pruebas locales del 31-12-2026 con base temporal

- `node herramientas/probar-salas.mjs encuentros` cubre los tres modos, rechazo, desconexión, permisos y amistad.
- `node herramientas/probar-juntos.mjs rapida` usa dos navegadores, uno con vista móvil, con victoria inducida para probar la revancha, amistad y cambio a versus.
- `node herramientas/probar-juntos.mjs duo` comprueba la sala con código, pausa, reconexión y avance. Falta una sesión con teléfonos físicos.

## Dos contra dos

En **Juntos → Sala privada**, una persona crea la sala **2 contra 2** y comparte el mismo código con las otras tres. En **Mi pareja**, el anfitrión elige a su compañero. Los demás forman el equipo rival. Antes de pulsar **Listo**, revisa tu letra de equipo y tu personaje. Si cambia la pareja, los cuatro deben confirmar de nuevo.

Cada isla tiene a Chispa e Iria. Iria repara más rápido. Usen **Señales y oro** para coordinarse y compartir recursos. Cada sabotaje consume el saldo del personaje que lo envía y puede usar el fondo común. La recarga afecta a los dos. Gana el equipo que llega a tres puntos o derriba el refugio rival. Si alguien pierde la conexión, debe volver antes de que se agote la espera o pierde su equipo. La revancha conserva los equipos. Es amistoso y queda fuera de la clasificación.

## Guía por voz en solitario

En **Viaje**, elige el primer nivel y pulsa **Jugar**. En la pantalla de ofertas pulsa **Activar guía por voz**. Elige una oferta y empieza. Sigue la flecha y detente en el círculo hasta completar cada acción. Para volver a escuchar la indicación, pausa y pulsa **Seguir**. Puedes apagar la voz desde la pausa. La preferencia se guarda en ese dispositivo. Activar la voz también quita el silencio general si estaba puesto.

Se usa la síntesis de voz del navegador, con preferencia por una voz local en español. Sin una voz disponible quedan las indicaciones visuales. Los pasos iniciales enseñan a reclutar, construir una torre y abrir minas. Luego se leen consejos según lo que ocurre en la partida.

## Empezar

1. Doble clic en `Jugar juntos.cmd`. La primera vez instala lo que necesita (hace falta [Node.js](https://nodejs.org) e internet).
2. La ventana enseña una dirección, del tipo `http://192.168.x.x:8760`. Ábrela en los aparatos, conectados a la misma red que el PC.
3. Pestaña **Juntos**, escribe un nombre y entra.
4. Ambos tocan el mismo modo y aceptan la propuesta. Si prefieren elegir a la persona, usen Amigos o Sala privada.

Si Windows pregunta por el cortafuegos, permite solo redes privadas. Al cerrar la ventana se apaga; las partidas a medias se guardan y siguen al volver a abrirla, también tras un corte de luz.

**La dirección pública de GitHub no sirve para esto.** Esa página es segura (https) y el navegador no la deja hablar con un PC de casa. Hay que entrar por la dirección que enseña la ventana. El progreso de cada dirección es distinto: para llevarlo de una a otra, Opciones → «Guardar una copia de mi progreso» y, en la otra, «Traer una copia».

## Qué hay

- **Reto de hoy**: el mismo nivel y las mismas condiciones para todos, sin Taller. Cuenta el primer intento. Cambia a medianoche UTC.
- **Campaña a dos**: uno lleva a Chispa, que aturde grupos. El otro a Iria: su «amparo» cubre una zona cuatro segundos y medio, repara barreras y levanta al compañero. Refugio y obras son de los dos; cada uno tiene su oro y hay un fondo común. La estrella se lanza de uno a otro: si la lanza Chispa aturde más, si la lanza Iria repara las barreras que cruza.
- **Versus**: dos islas iguales. Quien derrota antes a su guardián se lleva la estrella; un punto por ronda a quien la tiene, gana quien llega a tres o tira el refugio del otro. Con oro se mandan tropas, urracas, una tormenta o un portal, y todo se puede parar.
- **Rescates**: al perder, «Pedir rescate» da un código. El otro juega el final con Iria aunque tú no estés. Tu derrota no cambia; verás las dos versiones. Caduca a los tres días y se puede retirar.

Si alguien se corta, la partida lo espera 25 segundos. En la campaña se puede seguir sin él, pero ya no cuenta para las tablas. En versus, quien no vuelve pierde.

## Qué se comparte

Nombre, color y las partidas que termines desde que entras. El progreso, los cristales y el historial se quedan en el aparato. En «Tu sesión» se elige quién ve tus marcas. «Salir de línea» lo apaga y el juego sigue igual; no abrir `Jugar juntos.cmd` también.

## Copias

Con la ventana cerrada, desde la carpeta del juego:

```powershell
node servicio/copia.js guardar "D:\copias\juntos.tgz"
node servicio/copia.js recuperar "D:\copias\juntos.tgz"
```

Al recuperar, la base que había queda al lado, con «-antes-» en el nombre. Todo vive en `servicio/datos`, que no se sube a GitHub.

## Por internet

Encendido el 29-12-2026 en https://refugio-estelar.onrender.com, sin PC de por medio: los dos abren esa dirección, pestaña **Juntos**, y siguen los pasos 3 y 4 de arriba. Se apaga poniendo `SALAS: "0"` en [render.yaml](../render.yaml).

Medido con una sala cada vez, 35 segundos por modo (`node herramientas/probar-salas-real.mjs`): el servidor lleva el paso previsto (×1,2) a dos y en versus, ida y vuelta de unos 114 ms, el 95 % de los envíos cada 52 ms o menos y ninguno se descuadra. **Sin medir:** varias salas a la vez, oleadas largas y teléfonos con datos móviles. El plan gratis se duerme si nadie entra: la primera carga tarda.

## Volver a la versión anterior

La versión de antes de «La estrella robada» está guardada en GitHub con la etiqueta `version-1`. Para dejarla otra vez en la web, sin borrar nada de lo nuevo:

```powershell
git checkout version-1 -- index.html
git commit -m "Vuelve a la versión 1"
git push origin main
```

El progreso no se pierde en ningún sentido: estrellas, cristales, compras e historial del jugador principal valen en las dos versiones. Una partida a medias, los demás jugadores del Salón, los trajes y las repeticiones solo existen en la nueva, y siguen ahí si se vuelve a ella.
