# Análisis de mejora · Refugio Estelar

Versión analizada: 41d0d32 (27 de diciembre de 2026). Es solo un análisis: el juego no se ha tocado.

## Lo esencial

1. **Perdiste por falta de oro.** Las minas dan cerca del 60 % del oro de una partida. El juego te hace construir una, pero no te dice que hay que subirla ni que hace falta la segunda.
2. **El nivel 1 es difícil por lo que calla, no por lo que exige.** Los mismos jugadores simulados, igual de torpes, pasan de ganar casi 4 de cada 10 partidas a ganarlas casi todas solo con cambiar en qué gastan.
3. **No hay que bajar la dificultad, hay que cambiarla de sitio.** Hoy consiste en adivinar una receta; cuando la sabes, el nivel se vuelve fácil. Hay que enseñar lo que está oculto y poner retos que obliguen a decidir durante la partida.

## Por qué no se pasa el nivel 1

El juego no graba las partidas, así que no puedo ver la tuya. Estos datos salen de jugadores simulados que fallan como una persona: tardan en decidir, ven solo lo que tienen cerca, se despistan y no saben para qué sirve cada cosa.

### En qué se gasta lo decide casi todo

| En qué gastan, después de seguir las flechas del principio | Partidas ganadas |
|---|---|
| Dos torres y las dos minas a la vez, 6 trabajadores, ni más granjas ni más barreras | 70 de 70 |
| Las dos minas a nivel 3 y luego las torres | 68 de 70 |
| Cada uno a su aire | 151 de 420 |
| Primero las granjas | 36 de 70 |
| Primero las barreras | 4 de 70 (6 de 40 con una simulación más fina) |

A los que pierden, el 49 % de lo que gastan se les va en barreras, en rehacerlas y en granjas. A los que ganan, el 35 %.

- **Granjas:** la comida solo sirve para contratar. Hacen falta 150 en todo el nivel, y una granja sin mejorar basta. Subir las dos al máximo son 1.290 de oro sin ninguna utilidad.
- **Barreras:** un jugador hábil que no pone ninguna gana igual (24 de 24).
- **Minas:** si se recoge todo, una nueva se paga sola en unos 20 segundos y cada mejora, en uno o dos minutos (cálculo).

### Si solo se cambia una cosa

Sin cambios, estos jugadores ganan 23 de 60. Una diferencia menor de unas 11 partidas puede ser casualidad.

| Cambio | Ganan de 60 |
|---|---|
| Torres primero y hasta nivel 5 | 47 |
| No gastar más en barreras | 42 |
| Minas primero, hasta nivel 3 | 36 |
| Una sola granja y sin mejorarla | 35 |
| Mejorar pronto el refugio | 29 (no concluyente) |
| Contratar a los 6 trabajadores | 22 (solo eso no cambia nada: con 3 ya se vacían las minas) |

### La derrota no avisa

- El 64 % de los que pierden cae en las oleadas 6 y 7.
- En la mitad de los casos, el refugio seguía al 100 % al acabar la oleada anterior. En la siguiente, entre el primer golpe y la derrota pasan unos 12 segundos.
- Todos los enemigos que llegan golpean a la vez, y ninguna torre por debajo de nivel 3 alcanza la puerta del refugio. A la primera fila de soldados solo llega una torre de nivel 5.
- El problema viene de antes: al acabar la oleada 3, los que ganan ya tienen un 46 % más de oro invertido en minas.

## Plan para pasarlo hoy

1. Sigue las flechas. Con esa granja basta: no la mejores ni hagas la segunda.
2. Haz la torre de arriba, la más lejana, y la segunda mina. La torre de la izquierda déjala para el final: al principio cubre un tercio del camino que cubren las otras dos.
3. Contrata un trabajador cada vez que tengas comida.
4. Sube por turnos: torres a 2, minas a 1; torres a 3, minas a 2; torres a 4, minas a 3; torres a 5.
5. Después, el refugio hasta arriba: también sube el daño de Chispa, de 7 a 34 por disparo.
6. No gastes en más barreras.

## ¿Cuánto se puede apretar?

Quien ya sabe en qué gastar gana casi siempre y con el refugio casi intacto. Este es el mismo plan con las oleadas 4 a 8 más fuertes:

| Fuerza de las oleadas 4 a 8 | Ganan |
|---|---|
| La de ahora | 70 de 70 |
| +25 % | 22 de 24 |
| +50 % | 20 de 24 |
| El doble | 9 de 24 |

Subir la fuerza sirve para ofrecer un modo difícil, pero no arregla el fondo: seguiría ganando la misma receta.

## Mejoras propuestas, por orden

El esfuerzo y el orden son estimaciones mías.

### 1. Que se entienda (no cambia la dificultad)

| Mejora | Qué resuelve | Esfuerzo |
|---|---|---|
| Mostrar el oro por minuto y avisar de «mina llena» | Con 1 o 2 trabajadores, una mina pasa el 24 % del tiempo llena y parada; con 3 o más, el 3 % | Pequeño |
| Que cada círculo diga qué se gana, y con color o icono propio | Hoy solo pone nombre, nivel y costo, y todos se ven iguales | Pequeño |
| Dibujar el alcance de la torre al acercarse | No hay forma de saber que una torre cubre tres veces más camino que otra | Pequeño |
| Enseñar qué trae la próxima oleada | La sorpresa pesa más que la decisión | Pequeño |
| Consejos según lo que pasa, durante todo el nivel 1 | La ayuda desaparece en la oleada 2, justo antes de lo difícil | Medio |
| Derrota con la causa: oro por minuto, en qué se gastó y qué oleada te superó | El mensaje actual es siempre el mismo y aconseja barreras | Medio |

### 2. Que sea difícil de verdad

| Mejora | Qué aporta | Esfuerzo |
|---|---|---|
| **Romper la receta única:** un segundo camino desde la oleada 5 o 6, y oleadas que cambien entre partidas | Obliga a decidir qué defender cada vez. Es la más importante | Medio |
| Enemigos que cambien el plan: uno que ataque las minas, uno que salte barreras, uno que solo Chispa pueda romper | Hoy hay tres tipos y todos hacen lo mismo | Medio cada uno |
| Una habilidad activa para Chispa, con recarga | Ahora apunta y dispara sola: en combate solo te mueves | Medio |
| Barreras que valgan lo que cuestan | Pasan de trampa a decisión | Pequeño |
| Un uso para la comida cuando ya no hay a quién contratar | Las granjas dejan de ser oro perdido | Pequeño |
| Dificultad a elegir: normal, difícil (+50 %) y pesadilla (el doble) | Reto a medida, con los números de la tabla anterior | Pequeño |

### 3. Que enganche

| Mejora | Qué aporta | Esfuerzo |
|---|---|---|
| Guardar progreso, estrellas por nivel y récord del modo sin fin | Hoy no se guarda nada | Pequeño |
| Reintentar desde una oleada intermedia | Una partida perdida dura unos 8 minutos y se vuelve a cero | Medio |
| Tesoros con premio especial (velocidad, daño, escudo) | Hoy dan el 2 % del oro: no compensan el paseo | Pequeño |
| Versión para móvil, con palanca táctil | Ya prevista | Medio |
| Niveles nuevos, cada uno con una regla propia | Más juego, no solo más caminos | Grande |

## Fallos que hay que corregir en cualquier caso

- **Oro infinito.** Si queda un solo enemigo golpeando una barrera que los trabajadores reparan más rápido, la oleada no termina nunca y las minas siguen dando oro. En una partida simulada llegó a 8.207 en la oleada 3.
- Los trabajadores siguen acarreando comida cuando ya no sirve.
- Crece hierba dentro del círculo para mejorar el refugio, y parece que no se puede usar.
- La barra del refugio y los contadores tapan los círculos de arriba.
- La mina que rinde el doble en el nivel 2 no se distingue de las demás.
- Las barreras de nivel alto parecen marcos vacíos y tapan lo que hay detrás. Chispa se ve a través de las torres altas.
- Mi simulador daba el nivel 1 por bueno porque jugaba demasiado bien. Hay que cambiarlo por estos jugadores torpes antes de tocar ningún número.

## Cuidado con esto

Estos cambios lo harían más fácil sin querer: más trabajadores, más reparación automática, más oro por adelantar la oleada o por los tesoros. Cada cambio de números hay que medirlo antes y después.

## Qué está medido y qué no

- Son unas 3.700 partidas simuladas con las reglas reales del juego. Sirven para comparar opciones entre sí; no significan que gane ese porcentaje de personas.
- El resultado depende algo de la precisión de la simulación: en las mismas 40 partidas, «primero las barreras» pasó de ganar 1 a ganar 6, y «a su aire», de 13 a 14.
- Adelantar la mina en las flechas del principio apenas cambió el resultado (171 de 420 frente a 151): no es concluyente.
- Las mejoras no están probadas. Lo siguiente que hace falta es que las juegue una persona.

## Estado (27-12-2026)

Hecho: espera de 1,5 s con devolución, flanco del nivel 1, tres enemigos nuevos, pulso, poderes, cuadrilla, barreras con pinchos, dificultades, nivel 3, próxima oleada, consejos, causa de la derrota, estrellas, reintento desde oleadas anteriores y guardado automático.

Pendiente: versión para móvil (palanca táctil y tamaños de pantalla).

Corrección: que Chispa se vea a través de las torres altas no es un fallo; el motor desvanece a propósito lo que la tapa.
