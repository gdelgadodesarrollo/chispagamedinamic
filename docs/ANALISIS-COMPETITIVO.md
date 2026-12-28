# Variantes, récords, versus y cooperativo

Solo análisis, sin programar. Escrito el 28-12-2026.

## El problema, con tus datos

En tus 8 victorias guardadas, las torres se llevan entre el 45 % y el 73 % del oro, y 18 de las 34 torres con especialidad son de hielo. No es que juegues mal: el juego premia siempre la misma receta. Las cartas cambian el final de la partida, pero **el arranque es idéntico**, y ahí es donde decides lo de siempre.

## 1. Variantes de arranque

Antes de empezar, una pantalla con la **situación** de esta partida y una **decisión** tuya.

**La situación** (dos cambios, uno a favor y otro en contra, siempre a la vista):

| En contra | A favor |
|---|---|
| El hielo cuesta un 40 % más | El rayo salta a un enemigo más |
| Una mina está agotada | Hay un tesoro grande lejos del refugio |
| La primera oleada llega antes | Empiezas con una barrera hecha |
| Vienen más voladores | Los cañones también les aciertan |
| El refugio empieza dañado | Chispa pega un 50 % más |

**La decisión** (eliges uno de tres comienzos):
- **Constructor:** una torre ya levantada, pero menos oro.
- **Minero:** una mina de nivel 2, pero ninguna torre.
- **Aventurera:** sin regalos, pero Chispa pega más y ganas más puntos.

**Reglas para que sea justo**
- Se puede cambiar la situación una vez antes de empezar.
- Si pierdes y reintentas, la situación es la misma: así aprendes en vez de tirar los dados.
- Ninguna situación puede ser imposible. Se mide con los jugadores simulados antes de incluirla.
- El objetivo medible: que ninguna especialidad pase del 40 % de las torres, y que ningún comienzo gane mucho más que los otros.

Es lo más barato y ataca justo tu queja. No necesita internet.

## 2. Puntuación y récords

**Puntos** = vida del refugio + rapidez + oleadas adelantadas + oro sin robar, multiplicado por la dificultad y por lo mala que sea la situación. Los pesos hay que probarlos.

**Tablas:** por nivel, por modo sin fin y un **reto diario**: el mismo mapa, situación y cartas para todos, y cuenta el primer intento.

**Lo que hace falta:** un servidor pequeño con base de datos, y que cada jugador tenga un nombre. Dos avisos:
- **Trampas:** el juego corre en el aparato de cada uno, así que cualquiera con conocimientos puede enviar un récord falso. Entre amigos basta con rechazar lo imposible. Para una tabla abierta habría que enviar la repetición y comprobarla en el servidor.
- **Datos personales:** solo un apodo, sin correo. Si juegan menores desconocidos, hay que revisar las normas antes.

## 3. Versus

| Forma | Cómo es | Dificultad de hacerlo |
|---|---|---|
| **A. Mismo reto, cada uno cuando pueda** | Reciben el mismo nivel y situación; gana quien haga más puntos | Baja: sale casi gratis con los récords |
| **B. A la vez, cada uno en su mapa** | Ves la vida del otro, y al derribar enemigos le mandas refuerzos | Media: se envían pocos datos |
| **C. En el mismo mapa** | Uno defiende y otro ataca | Alta: es casi otro juego |

Recomiendo **A primero y B después**. La B da la tensión de competir sin los problemas de ir sincronizados.

## 4. Cooperativo

Dos Chispas en el mismo mapa, contra más enemigos.

- **Duplicar la dificultad no es lo justo.** Dos personas pelean el doble, pero comparten torres y minas. Yo partiría de 1,6 veces la fuerza y lo mediría con dos simulados a la vez.
- **Que se necesiten:** dos caminos que atender, un jefe que solo se abre si le pegan los dos, levantar al compañero caído.
- **Oro común**, y las cartas se eligen una cada uno.

**Lo que cuesta:** las reglas están hechas para un solo jugador (aparece 36 veces en `nucleo.js`), y las cartas y la pausa paran el juego entero. La forma segura es que un aparato lleve la partida y el otro mande sus movimientos y reciba el estado varias veces por segundo. Que los dos calculen lo mismo por su cuenta es arriesgado: un iPhone y un Android pueden redondear distinto y acabar viendo partidas diferentes. Hace falta un servidor que los conecte, y aguantar cortes de red y de luz.

Es, con diferencia, lo más grande de la lista. **Una prueba barata antes:** dos jugadores en el mismo PC, uno con WASD y otro con flechas. Si así no engancha, por internet tampoco.

## Orden que recomiendo

1. **Variantes de arranque.** Arregla el aburrimiento, y todo lo demás se apoya en ellas.
2. **Puntos, récords y reto diario**, que ya incluyen el versus A.
3. **Cooperativo en el mismo PC**, como prueba.
4. **Versus B**, y el cooperativo por internet solo si la prueba 3 gusta.

## Dónde vivirían

- Los pasos 2 a 4 necesitan un alojamiento propio con base de datos. Cloudflare es candidato: admite archivos de hasta 25 MiB y el juego pesa 8,8 MB. Falta confirmar precios y límites de su base de datos.
- La página privada de Claude vale para que juegues tú, no para una tabla con desconocidos: quien no sea de tu organización no puede guardar datos en ella salvo que lo invites como editor.
- Antes de abrirlo al público hay que aclarar los permisos de lo que viene de Chispagame.
