# Plan Némesis: un enemigo que cambia y aprende

Pedido de Gustavo (28-12-2026): «el juego sigue pareciendo igual porque es los mismos enemigos una y otra vez». Quiere jefes y enemigos distintos, una IA que aprenda de quien juega y viva en su dispositivo, defensas acordes a cada enemigo y perfiles de civilización al estilo de Age of Empires, adaptados a un juego frenético. Aprobó la propuesta de Codex (civilizaciones, jefes que cambian la forma de jugar, Némesis, modos sin oleadas, IA que juega limpio).

## Reglas de diseño
1. **Variedad que se ve y que se juega.** Cada civilización tiene su propio soldado raso; nunca dos niveles seguidos con la misma.
2. **Todo enemigo tiene al menos dos respuestas**, y una no cuesta cristales. La ficha de la civilización dice cuáles.
3. **La IA juega limpio**: la vida total de la oleada no cambia, solo su composición, su forma y su camino. No ve lo que harás; solo lo que ya has hecho. Avisa. Se equivoca. En retos y clasificaciones no usa tu memoria: condiciones iguales para todos.
4. Todo sigue siendo determinista: misma semilla y mismas órdenes, misma partida.

## De Age of Empires se toma la lógica, no el contenido
Ficha con ventaja, debilidad y unidad única · edades (I, II y III dentro de la misma partida) · contras claros · la primera oleada como exploración · personalidades de la IA.

## Nombres
Gustavo pidió civilizaciones de América Latina, Europa y el Caribe, lo más criollas posible. Salen de leyendas, fauna y habla popular, nunca de pueblos reales: Caimanes del Orinoco, Bachacos, Espantos del Llano, Filibusteros de La Tortuga, Careyes, Molinos de La Mancha y Meigas. En el código siguen los nombres internos (`COLMENA`, `ESPECTROS`…), que no cambian aunque se retoque un nombre.

Los jefes llevan nombres de mitos, dioses y leyendas urbanas de Latinoamérica, elegidos por lo que hacen: La Llorona (su llanto apaga torres), El Silbón (te persigue), El Coco (se lleva torres), Tezcatlipoca (copia poderes), Itzamná (devuelve el tiempo), Ah Muzen Cab (panales), Cipactli (come edificios), El Minhocão (gusano), La Araña de Nazca, La Carreta sin Bueyes (por piezas), El Familiar (pactos), Los Señores de Xibalbá (son dos) y Mictlantecuhtli (el final).

## Fases
- [x] **1. Civilizaciones**: siete, con 21 enemigos nuevos, su edad, su llegada y su ficha.
- [x] **2. Defensas**: sísmica, perforante, faro y arpón; se ofrecen gratis en los niveles donde hacen falta.
- [x] **3. Jefes**: Madre Araña, Gusano de las Fosas, Fortaleza Caminante, Verdugo y Gemelos; jefe en casi todos los niveles.
- [x] **4. Némesis**: memoria por perfil en el dispositivo, tácticas que prueba y puntúa, cambios a mitad de partida, frases, general que vuelve con cicatrices, expediente de «lo que sabe de ti» y botón para olvidar.
- [x] **5. Modos sin oleadas**: invasión continua, cacería y conquista.
- [ ] **5b.** Asedio, evacuación, noche y guerra de territorios: sin hacer.
- [x] **6. Dureza medida**, batería completa, fotos, web.
- [x] **7. Más niveles** (21–60) sobre todo lo anterior, y lo pendiente de la auditoría (A5, A6, A7, A10).

- [ ] **8. Seguridad y cuentas** (la última; propuesta de Codex, añadida a petición de Gustavo el 28-12-2026). Detalle abajo.

## Fase 8 · Seguridad y cuentas
Meta: perder el teléfono, cambiar de equipo o reinstalar, y recuperar cuenta, récords, compras y hasta la Némesis. Se mantiene Node.js + PostgreSQL y el juego sigue funcionando sin internet. No empieza hasta terminar las fases 1 a 7. **Antes hace falta que Gustavo decida dónde se aloja el servicio**: hoy solo funciona con «Jugar juntos.cmd» abierto en un PC.

| Parte | Qué pide | Qué hay ya en `servicio/` | Qué falta |
|---|---|---|---|
| 8.1 Identidad | Perfil con nombre y avatar, sesión automática en el aparato, código privado de recuperación, entrar desde otro aparato, invitado sin clasificación; sin correo ni contraseña | Perfiles, sesión por aparato y código corto para llevar el progreso a otro | Código de recuperación duradero y modo invitado explícito |
| 8.2 Guardado | Perfil, estadísticas, niveles y estrellas, récords, cristales, inventario, historial, victorias y derrotas entre dos, memoria de Némesis; guardar al acabar cada oleada y recuperar tras un corte | Partidas, progreso, movimientos de cristales, inventario, avance por oleada del reto | Memoria de Némesis en la base, estadísticas y avance de las partidas normales |
| 8.3 Contra trampas | Validar en el servidor, transacciones, repetir las acciones, clave única por operación, sesiones revocables, límites de frecuencia, copias y restauración comprobada | Verificación repitiendo la partida, transacciones y claves únicas | Revisar límites por ruta, cerrar sesiones desde otro aparato, copias automáticas con restauración probada; repasar con las guías de OWASP |
| 8.4 El propio juego | Minificar, reglas competitivas en el servidor, proteger credenciales, quitar la depuración en producción, separar partidas libres y verificadas | El código ya sale minificado, las credenciales van por entorno y las partidas libres no cuentan | Revisar qué ayudas de prueba quedan en la versión publicada |
| 8.5 Administración | Panel privado: jugadores, récords sospechosos, invalidar, suspender, estadísticas, copias | Nada | Todo, con acceso propio de administración |

**Hecho (28-12-2026):** identidad con código privado, cerrar otros aparatos, clasificación general, cola sin conexión y comprobación contra copias. Pendiente: alojarlo ([RANKING-EN-LINEA.md](RANKING-EN-LINEA.md)) y el panel de administración.

Modelo: jugador → perfil, sesiones y aparatos, progreso, inventario, partidas (resultados y repeticiones), memoria de Némesis. Un juego de navegador siempre se puede copiar o modificar; lo que se garantiza es que eso no dé ventajas oficiales. Por eso la memoria de Némesis se diseña desde ahora pequeña, exportable y con versión.

## Lo que queda fuera por ahora
Vegetación que se come el mapa, dragón que aterriza, devorador que encoge el asteroide, impostor entre los trabajadores y guerra entre civilizaciones: necesitan terreno que cambie o dos bandos enemigos a la vez. Se apuntan para después.
