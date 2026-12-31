# Preparativos y continuidad del refugio · 31-12-2026

## Cómo jugar

Abre index.html y entra en Taller → Preparativos. En los primeros cinco niveles se aprende con el inicio clásico. En Viaje 6 se activa la evolución del refugio. El estilo predeterminado concede un trabajador, en el 11 añade una mina, en el 16 una torre y desde el 21 un segundo trabajador y una mejora de mina. Si el mapa no admite minas o están cerradas, se intenta instalar o mejorar una granja.

También hay Economista, Defensor, Guerrero, Constructor y Fundación clásica. Desde el 31, Personalizado permite distribuir cinco puestos. Los edificios ocupan espacios compatibles y los repetidos pueden subir hasta nivel 2. El espacio disponible y el límite de trabajadores pueden impedir que entren todos. Los preparativos gratuitos no se contabilizan como compras.

- **Plano automático.** Desde Viaje 6, tras las primeras compras, abre Pausa → Guardar inicio. Se conservan hasta ocho compras de la preparación y primera oleada. Al comenzar otra partida normal, Chispa busca los lugares del mismo tipo y paga con los recursos reales. Moverse cancela la ruta. Si no hay recursos o hace falta elegir una rama, continúa a mano. Desactiva o quita el plano en Taller.
- **Zona.** Al ganar se conservan hasta cuatro obras para el nivel siguiente dentro de la zona de cinco. Se priorizan las de mayor nivel. Se transfiere una construcción básica del mismo tipo, sin arrastrar su posición, rama ni daño. El cambio de zona reinicia esta parte. Se puede desactivar.
- **Desafíos.** Siete aperturas opcionales desde el Taller para una partida. También aparecen invitaciones al completar zonas desde Viaje 10. No se ejecuta un plano en estos desafíos.
- **Cooperativo.** La partida rápida y la invitación reanudan el nivel desbloqueado por la pareja en Normal. Los beneficios dependen del nivel compartido. Las obras de la pareja se conservan al continuar dentro de la misma sala y dificultad. Los estilos y planos privados solo se aplican en solitario.
- **Versus.** Ambos lados conservan las mismas condiciones. Adelantar ronda requiere los votos de todos, tanto en duelo como en parejas. Sin unanimidad sigue la cuenta normal.

## Diseño técnico y esquema

El catálogo, las reglas de asignación y los esquemas están en juego/preparativos.js. El pronóstico y la partida reciben las mismas condiciones. El plano utiliza órdenes normales de movimiento y se registra en las repeticiones. El servidor decide la progresión compartida y los votos. El mensaje ANTICIPAR se añade al canal v1. El reto diario permanece independiente.

    proyecto → perfil → PREPARATIVOS (actual)
                       → LEGADO (dificultad y nivel de destino)
                       → PARTIDA y REPETICION → escenario.inicio
    proyecto → sala → miembro → perfil
                    → partida → equipo → participante y resultado

IndexedDB conserva sus claves, índices y auditoría por perfil y proyecto. Los dos tipos nuevos utilizan JSON Schema y se incluyen en la copia del perfil. Sin documentos previos se aplican valores predeterminados. El servidor usa sala.opciones para la herencia compartida y comprueba los dos participantes. No se crean tablas. Las partidas previas sin los marcadores de apertura y gemelos conservan sus reglas. Brecha existente pendiente en el servicio de salas, separar la consulta de cambio de lados y extender los contratos de salida del canal. Los perfiles locales no sincronizan sus planos entre aparatos automáticamente.

## Plan de ejecución para Codex y estado

1. Ajustar Xibalbá y medir los 60 estrenos. Ver PENDIENTE-NIVEL-17.md.
2. Aplicar la progresión, los planos y el legado en el núcleo y verificar copias y repeticiones.
3. Integrar los modos compartidos y comprobar el voto unánime.
4. Integrar Taller, pronóstico y pausa. Generar index.html con el perfil publica. Cambios guardados localmente.

## Pruebas

Comandos con node en herramientas

- probar-preparativos.mjs verificó estilos, desafíos, recursos, reposición de los gemelos en los dos órdenes, cancelación, copias, alcance por perfil y repetición. La ruta de dos minas y una torre de nivel 2 se completó en 55 mapas con semilla 11 omitiendo minas en las islas sin ellas.
- probar-estrenos.mjs progreso dio 6, 5, 4 y 2 victorias en seis simulaciones por dificultad en Viaje 17, de Normal a Infierno. Evidencia en medidas/estrenos-progreso.jsonl. Los pilotos no sustituyen una partida humana.
- probar-taller-inicial.mjs verificó en Chrome con vista móvil el desbloqueo, la elección personalizada, el guardado y la recarga. La pantalla completa se deshabilitó en el navegador de prueba. probar-viaje.mjs recorre las oleadas eliminando enemigos artificialmente para verificar el premio y el siguiente nivel.
- También pasaron probar-nucleo.mjs, probar-reglas.mjs, probar-guardado.mjs, probar-salas.mjs encuentros y probar-juntos.mjs con rapida y parejas.

Pendiente probar en teléfono físico, validar el equilibrio humano y confirmar publicación. La comprobación de la ruta cubre una selección de compras y mapas de estreno. No garantiza todos los trazados, ofertas ni combinaciones.
