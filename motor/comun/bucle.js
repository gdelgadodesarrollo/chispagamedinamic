// Bucle de dibujo que se detiene de verdad. Reprogramar requestAnimationFrame «por si acaso» mientras no se dibuja
// despierta la página en cada refresco del monitor (5,5-5,8 % de un núcleo por ventana a 144 Hz, medido el 23-dic-2026).
// Aquí, en pausa, no queda ningún cuadro pedido: quien cambia algo de lo que mira `detenido` llama a revisar().
//
//   detenido() -> ¿toca parar?   dibujar(ahora) -> un cuadro.
//   alVolver(ahora) -> primer aviso tras una pausa (o al arrancar): pone el reloj a cero. Ese cuadro no se dibuja,
//   para que el siguiente tenga un intervalo normal y ninguna velocidad se calcule con dt = 0.
export function crearBucle({ dibujar, detenido, alVolver = () => {}, pedir = (f) => requestAnimationFrame(f) }) {
  let pedido = false, parado = true;
  function programar() {
    if (pedido) return;
    pedido = true;
    pedir(paso);
  }
  function paso(ahora) {
    pedido = false;
    if (detenido()) { parado = true; return; }
    programar(); // antes de dibujar: un fallo en un cuadro no apaga el bucle
    if (parado) { parado = false; alVolver(ahora); return; }
    dibujar(ahora);
  }
  return {
    revisar() { if (!detenido()) programar(); },
    enMarcha: () => pedido,
  };
}
