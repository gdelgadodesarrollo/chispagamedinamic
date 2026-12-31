# Pendiente: el nivel 17 no se puede pasar

**Estado al 31-12-2026**. Ajuste local verificado con pilotos. Falta que Gustavo confirme su partida y lo pruebe a mano. El diagnóstico original queda debajo como referencia.

## Resultados del estreno real contra los gemelos

Se repitieron las semillas 11, 64 y 117 con los pilotos de torres y economía, primera oferta y sin Taller ni preparativos. Los dos recibieron daño en partidas de cada dificultad. No se reprodujo una inmunidad general. En Infierno hubo derrotas incluso antes de que aparecieran.

| Dificultad | Victorias antes | Victorias después |
| --- | ---: | ---: |
| Normal | 5/6 | 6/6 |
| Difícil | 4/6 | 5/6 |
| Pesadilla | 1/6 | 2/6 |
| Infierno | 0/6 | 2/6 |

En escenarios nuevos el vínculo solo permite una resurrección por pareja. El superviviente recibe un 50 % más de daño durante 14 segundos. Si sobrevive, el caído vuelve con el 25 % de vida. En Chispa al frente se reducen la vida y el golpe de los gemelos y, si hay dos caminos, el multiplicador de la oleada final queda en 0,82. Las repeticiones y partidas guardadas sin la marca xibalba conservan las reglas anteriores. Para jugar con el cambio, inicia una partida nueva.

Ejecutar `node herramientas/probar-estrenos.mjs` y añadir `antes` para comparar. Con `todos` se probaron los 60 estrenos en las cuatro dificultades con una sola estrategia y semilla. Victorias de torres en 60 partidas por dificultad, 49, 29, 17 y 8 respectivamente. Una derrota no demuestra que el nivel sea imposible. Los datos se guardan en `docs/medidas/estrenos-*.jsonl`. Añadir `seguir` para reanudar una ejecución interrumpida.

## Qué pasó

Gustavo llegó muy bien a la «oleada 17» y no hubo forma de destruir a ninguno de los dos jefes: «imposible de pasar».

Se entiende que es **Viaje 17, «Sola ante todos»**: es el nivel que estrena a Los Señores de Xibalbá, el único jefe que son dos. Falta confirmar con Gustavo la dificultad, si jugaba solo o a dos, y si alguno llegó a caer y se levantó o si no les bajaba la vida.

## Qué dice el código

| Regla | Valor | Dónde |
|---|---|---|
| Torres del nivel | 2 (regla `HEROE`), con 2 caminos | `juego/viaje.js`, `LISTA` y `crearNivel` |
| Salida | Un gemelo por cada camino | `juego/tropa.js`, `nacer` |
| Vida base | 800 cada uno, antes de la dureza | `juego/civilizaciones.js`, `GEMELO` y `GEMELA` |
| Si cae uno | Hay 10 s para tumbar al otro o lo levanta con el 45 % de la vida | `TROPA.levanta` y `TROPA.levantaVida` |
| Cuántas veces | Sin límite | `juego/tropa.js`, `m.levanta` |
| Cambio de sitio | Cada 9 s se intercambian camino y posición | `juego/jefes.js`, `PODER.GEMELO` |

## Causa probable (sin comprobar)

Se juntan dos cosas que piden lo contrario. El jefe exige hacer daño en dos caminos casi a la vez, y el nivel solo deja dos torres y carga el daño en Chispa, que no puede estar en los dos sitios. Como se levantan sin límite, la pelea puede no acabar nunca.

También hay que descartar un fallo: que en algún momento no reciban daño.

## Por qué no se detectó

Las medidas guardadas dan el nivel 17 por bueno (piloto: 20 de 24 en Normal, 13 de 18 en Pesadilla), pero **ninguna de esas 42 partidas fue contra los gemelos**: salieron otros jefes. En los demás niveles, el piloto les ganó 15 de 18 en Normal y 3 de 12 en Pesadilla. Datos: `docs/medidas/matriz-*.json`.

## Qué hay que hacer

1. Reproducirlo: nivel 17 en su estreno, con `GEMELO`, en todas las dificultades. Mirar si reciben daño y cuántas veces se levantan.
2. Elegir el arreglo y medirlo. Opciones:
   - Limitar las veces que se levantan, o que vuelvan con menos vida cada vez.
   - Dar más de 10 s cuando el nivel tiene solo dos torres.
   - Que al caer uno, el otro quede débil o quieto un momento.
   - Estrenar a los gemelos en otro nivel y poner aquí otro jefe.
3. Medir cada nivel con **su jefe de estreno**, que es lo que encuentra quien juega por primera vez. Puede haber otros niveles con el mismo hueco.

## Cuándo está arreglado

- El nivel 17 con los gemelos se gana en todas las dificultades, con cifras de partidas ejecutadas.
- Sigue siendo difícil: hay que tumbarlos casi a la vez, pero un fallo no alarga la pelea sin fin.
- Hay una prueba automática del nivel 17 con `GEMELO`.
- Gustavo lo pasa a mano.
