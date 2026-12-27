# Prompt original del proyecto

> Guardado el 2026-12-27, tal como lo entregó Gustavo. Imagen de muestra: [referencia-visual.png](referencia-visual.png).
> Estado: solo guardado; la programación no ha empezado.

---

Construye un videojuego 3D completo, jugable, funcional, sin dependencias externas de audio ni modelos GLTF, en **un solo `index.html` autocontenido** (HTML5 + CSS + JS con **Three.js** cargado por CDN y **Web Audio API**). El género es **Action Tower Defense + Base Building Híbrido-Casual** con estética **cartoon / low-poly vibrante** (terreno verde, caminos de tierra/arena, rocas y árboles estilizados, aliados azul/dorado, enemigos rojo intenso, iluminación direccional con sombras suaves y niebla atmosférica sutil).

### 0. Regla de Entrega y Calidad (No Omitir Nada)
- Escribe el código completo sin placeholders (`// TODO`, `// implementar luego`).
- Incluye un **gestor de estados de juego** (`TITLE`, `PLAYING`, `LEVEL_CLEAR`, `GAME_OVER`, `VICTORY`), **reinicio limpio** (sin fugas de geometrías/listeners/intervalos) y **clamp de `dt`** (`Math.min(delta, 0.05)`) para que no se rompan físicas ni oleadas al cambiar de pestaña.
- Usa una **máquina de estados explícita** para entidades (Jugador, Trabajador, Enemigo, Proyectil, Edificio/Pad) y **objetos reutilizables o limpieza estricta** en partículas y números flotantes.
- Expón un pequeño debug/atajo opcional en consola o esquina discreta (`R` reiniciar nivel, `P` pausa, `M` mute) sin ensuciar el HUD.

### 1. Cámara, Controles y "Game Feel" (Juice)
- Cámara **isométrica/top-down 3D** con seguimiento suavizado (lerp), micro-screen-shake al recibir golpes grandes o explotar gigantes, y zoom sutil según nivel si ayuda a leer el mapa.
- Controles duales: **WASD / Flechas** en escritorio + **joystick virtual táctil** en móvil/pantalla táctil. Combate y construcción **100% por proximidad/automatización** (sin botones de ataque).
- **Jugador (Rey/Constructor):** muñeco cartoon con casco/corona, animación de trote con rebote y balanceo, ataque automático al enemigo más cercano en rango, radio magnético de recolección para Oro y Comida.
- **Feedback visual obligatorio:**
  - *Hit-flash* blanco breve en enemigos al recibir daño.
  - Números de daño flotantes grandes, legibles y con contorno/sombra que saltan y suben (más grandes si es crítico o golpe pesado).
  - Animación *pop-in* con rebote elástico al construir o subir de nivel un edificio.
  - Partículas al romper barreras, eliminar enemigos o completar un pad.
  - Sonidos sintéticos en Web Audio API (moneda, comida, pago en pad, martillo/construcción, flecha, impacto, daño a muralla, inicio/fin de oleada) con botón de silencio.

### 2. Economía Cerrada: Oro, Comida y Trabajadores (El Corazón del Juego)
No puede ser un contador estático; la economía tiene que sentirse viva y escalable:
- **Recursos:**
  - **Oro:** se usa para construir/mejorar **Minas/Casas de Impuestos**, **Barreras**, **Torres de Arqueros** y mejoras del Castillo.
  - **Comida:** se produce en **Granjas** y se usa para **reclutar Trabajadores** (y opcionalmente mejorar su velocidad/capacidad).
- **Trabajadores (NPCs autónomos):** muñecos con gorro/herramienta que **agilizan todo**:
  1. Recogen Oro de minas y Comida de granjas (con animación de carga visible en la espalda/manos) y los entregan al Castillo/reserva.
  2. **Aceleran la construcción/llenado de pads** cuando se acercan a un pad en progreso (multiplicador claro, ej. `+35%` velocidad por trabajador asignado/cercano).
  3. Reparan automáticamente barreras dañadas (priorizando la más rota).
- **Pads de Construcción en el Suelo:**
  - Círculos 3D con anillo de progreso radial y etiqueta flotante (`Costo`, `Nivel`, `Tipo`).
  - Al pararse el jugador sobre un pad con recursos suficientes, las monedas/iconos vuelan desde el HUD/personaje hacia el anillo hasta completar la obra.
- **Tipos de edificio:** Granja (Nvl 1–3), Mina/Casa de Impuestos (Nvl 1–3), Barrera/Muralla (bloquea paso, tiene HP, reparable), Torre de Arqueros (dispara flechas automáticas, Nvl 1–3), Punto/Choza de Reclutamiento de Trabajadores (gasta Comida y genera un NPC trabajador con tope claro por nivel).

### 3. Dos Niveles Jugables Completos (Con Identidad Real)
Implementa **exactamente 2 niveles** seleccionables o secuenciales (al terminar Nivel 1 pasas a Nivel 2; al terminar Nivel 2, Victoria con opción de Endless/Rejugar):

- **Nivel 1 — "Paso del Valle" (Introducción + Embudo Clásico):**
  - **Mapa:** 1 camino principal serpenteante con 1 cuello de botella claro frente al Castillo.
  - **Pads:** 2 Granjas, 2 Minas, 3–4 Barreras, 3 Torres de Arqueros, 1 Choza/Pad de Trabajadores.
  - **Duración:** 4 oleadas cortas y ritmadas.
  - **Escala de enemigos:**
    - *Soldado Rojo* (tamaño `1.0x`, rápido, enjambre).
    - *Bruto Acorazado* (tamaño `1.55x`, más ancho, HP alto, empuja barreras).
    - *Gigante de Asedio* (tamaño `2.35x`–`2.6x`, silueta imponente, pasos con vibración leve, aparece en la oleada final del Nivel 1 como prueba de fuego).

- **Nivel 2 — "Doble Muralla" (Bifurcación + Mayor Escala):**
  - **Mapa:** 2 rutas de entrada que convergen cerca de la base, con zona central rica en recursos pero más expuesta.
  - **Pads:** más espacios de Barreras y Torres en ambos flancos + 1 ranura extra de producción económica para forzar decisiones (¿cubrir ambos lados o invertir en más trabajadores?).
  - **Duración:** 5 oleadas con mayor densidad.
  - **Escala de enemigos:** reutiliza los arquetipos con **multiplicadores de tamaño y presencia** (ej. *Vanguardia* `1.1x`, *Bruto* `1.7x`, *Gigante* `2.8x` con ataque de área lento contra barreras).

### 4. Ritmo, Balance y HUD
- En los **primeros 15–20 segundos** del Nivel 1 el jugador ya debe poder construir su primera Granja, su primera Torre y reclutar su primer Trabajador.
- Temporizador corto entre oleadas + botón **"Siguiente Oleada"** (con pequeña bonificación de oro si se adelanta).
- **HUD minimalista:** Oro, Comida, Trabajadores (`activos/máx`), Nivel (`1/2`), Oleada, barra de HP del Castillo, selector rápido de Nivel 1/2 en pausa o inicio, y botón de sonido.
- Al final de cada nivel, resumen breve (oleadas superadas, enemigos derrotados, edificios levantados).

### 5. Estructura Interna del Código (Dentro del `index.html`)
Organiza el `<script type="module">` o `<script>` en secciones claras con comentarios:
1. `Config & LevelDefinitions` (parámetros de Nivel 1 y Nivel 2, arquetipos y escalas).
2. `SoundEngine` (Web Audio API).
3. `FloatingText & ParticleSystem`.
4. `BuildingPadSystem` (anillos, vuelo de recursos, niveles, reparación).
5. `EntityManagers` (Jugador, Trabajadores, Enemigos, Proyectiles).
6. `GameLoop & UIController` (colisiones, cámara, HUD, transiciones).
