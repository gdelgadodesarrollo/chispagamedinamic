# Refugio Estelar · Encargo para Claude Code

Trabaja en `F:\Gametorre`. Implementa y verifica los cambios de este documento. Lee [la crítica jugable](CRITICA-JUGABLE-2026-12-28.md) y [la evidencia](EVIDENCIA.md). Contrástalas con el código, los archivos pendientes de Git y el juego que abre `index.html`. Respeta el trabajo en curso, incluido Infierno. Conserva los 60 niveles, Chispa, la estrella, Némesis, los rescates, la identidad latinoamericana y los modos existentes. Prioriza que se entienda la primera partida y que cada región invite a jugar distinto.

## Diseño técnico y compatibilidad

Separa presentación, reglas deterministas y persistencia. Usa los módulos actuales de `juego/`. Centraliza parámetros y textos nuevos. La cámara y los efectos nunca deben decidir el resultado ni consumir el azar de la simulación.

**Mapa de datos y referencias**

```text
Perfil ──< Progreso por nivel y dificultad
Perfil ──< Partida >── Nivel >── Zona
Partida ── Escenario inicial, semilla y versión de reglas
Partida ──< Orden ──> Reproducción de la partida
Partida ──< Punto de guardado
```

El esquema es conceptual. Reutiliza el almacenamiento y los validadores vigentes. La brecha principal es que cambiar reglas o mapas en el catálogo compartido puede alterar una repetición antigua. Versiona los cambios deterministas y conserva la configuración anterior para partidas ya creadas. Comprueba la compatibilidad local del cliente, el servicio y el ranking. Si amplías un contrato, valida lectura y escritura y prueba la migración de datos anteriores.

## Plan de ejecución para Codex y Claude Code

Claude Code se ocupa de todas las fases. Divide el trabajo en commits pequeños en español. Registra las pruebas de cada fase para poder reanudarla después de un corte.

1. **Fijar la referencia.** Guarda capturas y casos reproducibles antes de modificar el juego. Repite en Normal las semillas 1 a 24 de la crítica, con las dos ofertas de cada escenario. Distingue las pruebas sin intervenir de las partidas con piloto.
2. **Enseñar jugando.** En el estreno del nivel 1 de Viaje individual, entra directamente al terreno sin exigir una oferta. Guía al jugador a construir su primera torre, dale tiempo para verla disparar y, al terminar la oleada, invítalo a mover la estrella. Muestra el beneficio y el escudo que pierde. Permite omitir la guía. Recupera las ofertas al repetir el nivel y desde el segundo. Reanudar una partida debe conservar lo que estaba ocurriendo.
3. **Despejar la pantalla.** Mantén visibles los recursos, el refugio y las amenazas urgentes. Muestra una acción contextual principal y deja accesibles las secundarias. Al elegir cartas oculta y desactiva los controles del fondo, también con teclado y pantalla táctil. Al perder, destaca «Rescatar con Iria» cuando esté disponible.
4. **Corregir el equilibrio.** Revisa «Última guardia» en el nivel 1 para que la torre prestada ayude sin resolver sola todo el comienzo. Compara las mismas semillas con y sin intervención. Quita en nuevas partidas del Viaje el incremento automático de vida enemiga por defender sin daños. Conserva la dificultad base, las respuestas tácticas de Némesis y «Doble o nada» voluntario. Verifica que recibir un golpe deje de reducir ese incremento y que las dificultades sigan diferenciándose.
5. **Dar personalidad al mapa.** Sustituye el fondo uniforme de nodos por rutas ilustradas con paisajes, hitos regionales y siluetas de jefes. Haz reconocibles el nivel actual, las estrellas, los bloqueos y el siguiente objetivo. Mantén la selección rápida y la lectura en móvil.
6. **Romper la repetición.** Diferencia especialmente los bloques 21–25, 36–40 y 51–55. Cambia decisiones usando caminos, oleadas, economía y sucesos existentes. En Los Llanos puede importar cubrir dos frentes, en Los Andes defender un paso estrecho y en Tierra del Fuego mover la estrella durante apagones. Demuestra con partidas qué estrategia conviene en cada región. Conserva identificadores y desbloqueos.
7. **Presentar a los jefes.** Crea entradas breves, originales y saltables con el propio motor, nombre, gesto distintivo y una pista visual sobre el ataque. Evita daño mientras el jugador carece de control. Acórtalas al reintentar y evita desincronizar partidas compartidas.

## Verificación y entrega

- Prueba un perfil nuevo y uno con progreso. Construye, traslada la estrella, elige carta, guarda, recarga, termina el nivel y repítelo. Verifica que una repetición antigua mantenga su huella y resultado.
- Ejecuta las pruebas locales pertinentes de `herramientas/`, incluidas las de núcleo, reglas, Viaje, Némesis, rescate, guardado, móvil y ranking local. Añade cobertura de los cambios. Reconstruye con `npm run construir` y comprueba el `index.html` resultante en Chrome a 1366 × 768 y en móvil emulado.
- Documenta en `docs/` capturas comparables, resultados medidos, cambios de dificultad y cualquier limitación. Si falla algo, corrígelo y vuelve a probar. Deja fuera de los commits los cambios ajenos y los archivos privados de familia. Mantén la entrega local, sin publicar ni usar el ranking real.
