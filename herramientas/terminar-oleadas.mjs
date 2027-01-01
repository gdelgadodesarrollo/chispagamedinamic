// Solo para comprobar la interfaz de fin. Se recorren las oleadas del motor
// retirando enemigos artificialmente. No sirve para medir dificultad.
export const terminarOleadas = `{
  const p = juego.partida;
  for (let i = 0; i < 60000 && ["ESPERA","OLEADA"].includes(p.est.fase); i++) {
    if (p.est.cartas) p.tomar(0);
    if (p.est.fase === "ESPERA") p.adelantar();
    for (const m of p.enemigos) { m.estado = "MUERE"; m.muerto = 1; }
    p.dar();
    if (p.est.fase !== "GANADO") p.avisos.length = 0;
  }
  if (p.est.fase !== "GANADO" || p.quedan()) throw Error("Quedó pendiente la oleada " + p.est.oleada);
}`;
