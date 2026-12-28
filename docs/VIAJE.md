# El viaje: crecimiento del juego

Nace de lo que dijo Gustavo tras ganar todo en Pesadilla: «me aburrió, demasiado repetitivo». Sus partidas acababan siempre igual: todas las torres al máximo y 45 minutos del mismo bucle.

## Qué hay

- **60 niveles cortos** en doce zonas (El Valle, Brasa, Hielo, El Trono, Los Llanos, El Amazonas, El Caribe, Los Andes, Atacama, La Pampa, Tierra del Fuego, El Mictlán), de 5 oleadas (6 en los picos). Se abren de uno en uno.
- **Una regla por nivel**, en `REGLAS` de [viaje.js](../juego/viaje.js): sin respiro, nido de urracas, lluvia de meteoritos, tormenta que apaga torres, sin minas, Chispa al frente, enjambre, niebla, gigantes, Reina. Hay además dos niveles tranquilos al empezar y uno tras el pico del 10.
- **Picos** en 5, 10, 15 y 20, con la Reina. Después de cada uno baja la exigencia.
- **Una carta entre oleadas**, para que dos partidas al mismo nivel no salgan iguales.
- **Cristales**: 20 por ganar un nivel por primera vez (40 en los picos), 8 por cada estrella nueva en cada dificultad, 5 por repetir y 2 por oleada al perder. Quien ya jugaba empieza con los de sus estrellas y su récord.
- **Taller**: dos habilidades para la Q (torreta, ventisca), dos torres (veneno, mortero) y tres talismanes (se lleva uno). Sirve también en los clásicos y en el modo sin fin.

Los tres niveles de antes y el modo sin fin siguen en «Clásicos».

## Desde la versión 2.0: «La estrella robada»

Cada partida de un nivel es distinta. Antes de empezar se ve el pronóstico (amenaza, ambiente, por dónde vienen, jefe) y se elige una de dos ofertas. Además:

- **La estrella**: puesta en una torre, una mina, una barrera, la granja, el refugio o la propia Chispa, da un poder distinto. Los enemigos marcados van a robarla.
- **Fusiones** de dos edificios, **sucesos** que cambian el terreno, **doble o nada** y **ocho jefes**.
- **Relámpago** y **Reto de jefe**, el **Salón de la Fama**, jugadores distintos en el mismo aparato, ver otra vez una partida y **rescatar una derrota**.
- **Hogar**: museo, trajes y mascotas, solo de adorno.
- **Juntos**: a dos, versus, reto diario y rescates de otra persona. Va aparte: [JUGAR-JUNTOS.md](JUGAR-JUNTOS.md).

Los números actuales están en [EVIDENCIA.md](EVIDENCIA.md). La tabla de abajo es de la versión anterior.

## Némesis: quién te ataca y cómo

- **Siete civilizaciones**, cada una con su tropa, su unidad única, su debilidad y su torre: Los Caimanes del Orinoco, Los Bachacos, Los Filibusteros de La Tortuga, Los Molinos de La Mancha, Los Espantos del Llano, Los Careyes y Las Meigas. Avanzan de edad en las oleadas 3 y 5.
- **Jefes de leyenda**: La Llorona, El Silbón, El Coco, La Araña de Nazca, El Minhocão, La Carreta sin Bueyes, Cipactli, Itzamná, Tezcatlipoca, Mictlantecuhtli… cada uno se vence de otra manera.
- **Cuatro torres nuevas**, según quién venga: sísmica (bajo tierra), perforante (corazas), faro (sombras) y arpón (piratas y voladores).
- **Némesis** prueba once tácticas, puntúa cuál te hace daño y las repite. Se ve en Hogar → «Lo que Némesis sabe de ti»; se borra en Opciones → «Olvidar cómo juego».
- **Tres modos sin oleadas**: invasión continua, cacería y conquista.
- **Al repetir un nivel** cambian la civilización, el jefe, el modo y, a veces, el terreno (9 más por nivel).
- **Reto de hoy**: un nivel tuyo ya abierto con condiciones que salen de la fecha.

## Dificultad medida

Jugadores simulados, sin nada del taller. Normal con 30 partidas por nivel; Difícil y Pesadilla con 14, así que son orientativas.

| | Normal | Difícil | Pesadilla |
|---|---|---|---|
| Niveles corrientes | 47–93 % | 14–71 % | 0–43 % |
| Picos | 27–47 % | 7–36 % | 0–7 % |
| Duración media | 3,1–5,2 min | 3,3–5,2 min | 2,3–4,4 min |

En Pesadilla los simulados no ganaron ninguna de las 14 en ocho niveles (5, 8, 9, 11, 15, 16, 19 y 20). **No está demostrado que todos se puedan ganar en Pesadilla.** Gustavo juega mucho mejor que ellos: ganó los tres clásicos en Pesadilla.

El nivel 12 se retocó un poco después de esta medida (1,24 → 1,19), y los morteros, el veneno, las habilidades y los talismanes no se han medido con jugadores simulados.

## Retoque tras las primeras partidas de Gustavo

Jugó 7 partidas en Pesadilla: dos derrotas en el nivel 1 y los cinco primeros superados. El 1 le costó más que ninguno y el 2 y el 4 los pasó sin que tocaran el refugio. Por eso baja el 1, suben el 2 y el 4, y la Reina del 5 sube solo en Difícil y Pesadilla. La tabla de arriba es anterior. Medida nueva de los simulados (24 partidas en Normal, 20 en las otras):

| Nivel | Normal | Difícil | Pesadilla |
|---|---|---|---|
| 1 | 92 % | 65 % | 35 % |
| 2 | 71 % | 25 % | 0 % |
| 4 | 63 % | 30 % | 15 % |
| 5 (pico) | 38 % | 10 % | 0 % |

En el Taller, tocar algo puesto ya no lo quita: se cambia por otro, y el Meteoro es una opción más.

## Cómo tocarlo

- `node herramientas/viaje.mjs 30` mide los 20 niveles; `... 14 ajustar` busca durezas; `... 14 "" PESADILLA` mide otra dificultad.
- `node herramientas/probar-viaje.mjs fotos` lo prueba en Chrome y fotografía los mapas.
- Los mapas salen de una semilla: cambiar el generador los cambia todos, y con ellos las partidas guardadas a medias.

## Lo siguiente

Más niveles, el .exe y poner el servicio de «Juntos» en internet.
