# Continuidad · 30 de diciembre de 2026

## Diseño y compatibilidad

La API v1 conserva VERSUS y admite parejas como booleano opcional, falso por defecto. El servidor rechaza las combinaciones con campaña o clasificación. El canal admite ALIADO con un puesto entre 1 y 3. El puesto cero elige compañero antes de empezar. Cada orden se asigna al héroe y la isla en el servidor. Solo el resumen del rival cruza de isla. Se reutilizan la presión de la campaña a dos, los sabotajes y el árbitro de Versus. Falta medir el equilibrio con personas.

Esquema relacional existente, con referencias dentro del mismo proyecto

    sala 1 ── N miembro N ── 1 perfil
    sala 1 ── N partida 1 ── N equipo 1 ── N participante N ── 1 perfil
    equipo 1 ── N captura
    equipo 1 ── 0..1 resultado

La migración 008 amplía el rango de miembro.puesto a 0–3. Conserva las claves, auditoría e índices únicos. Las opciones de sala guardan parejas y aliado al iniciar la partida. Las salas antiguas mantienen dos plazas. No reducir el rango mientras existan puestos 2 o 3, incluso borrados lógicamente. La guía solo añade guiaVoz a los ajustes locales. No necesita claves ni permisos de micrófono.

## Plan de ejecución para Codex y estado

1. Ampliar la restricción, contratos, coordinación y controles de la sala. Implementado.
2. Integrar la narración opcional y regenerar index.html. Implementado.
3. Verificar la interfaz en cuatro navegadores y documentar la continuidad. Pruebas locales con base temporal.

## Evidencia local

- node herramientas/probar-servicio.mjs verificó contratos, aislamiento y migración desde una base anterior.
- node herramientas/probar-salas.mjs parejas verificó ingresos simultáneos, quinto rechazado, permisos, cuatro confirmaciones, órdenes por isla, reinicio y abandono. Se corrigió una carrera entre la reconexión del último jugador y el siguiente pulso del servidor.
- node herramientas/probar-juntos.mjs parejas abrió cuatro clientes Chrome, uno con vista móvil simulada. Mostraron las señales y los sabotajes sin solapamiento en esa vista.
- node herramientas/probar-guia.mjs interceptó la síntesis en Chrome y comprobó la oferta, el trabajador, el paso a la torre, la pausa y la desactivación.

Pendiente verificar la versión pública, la voz audible en teléfonos, el consumo con varias salas simultáneas y partidas completas con datos móviles.
