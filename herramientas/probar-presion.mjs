import assert from 'node:assert/strict';
import { crearPartida } from '../juego/nucleo.js';
import { pronosticar, MODO } from '../juego/escenarios.js';
import { AFINADO, DIFICULTAD } from '../juego/niveles.js';
import { PRIMERO, TODOS } from '../juego/viaje.js';
import { SALA } from '../servicio/config.js';
import { VERSUS } from '../juego/versus.js';
import { grabar, comprobar } from '../juego/repeticion.js';

const semilla = 31, indice = PRIMERO;
function contar(dificultad, pareja, estrella, actual = true) {
  const escenario = pronosticar(TODOS[indice], {semilla, modo:MODO.VERSUS});
  if (actual && pareja) escenario.refuerzoParejas = 1;
  const p = crearPartida(indice, {semilla, dificultad, afinado:AFINADO, escenario,
    ...(pareja ? {heroes:['CHISPA','IRIA'], amenaza:SALA.presion} : {})});
  if (estrella) p.ordenar('POSESION',[1]);
  p.atender();
  const cantidad = Object.values(p.proxima().tipos).reduce((a,b)=>a+b,0);
  p.ordenar('LANZA');
  p.dar();
  assert(comprobar(grabar(p)).igual);
  return cantidad;
}
for (const dificultad of Object.keys(DIFICULTAD)) {
  const base = contar(dificultad,false,false), duelo = contar(dificultad,false,true);
  const pareja = contar(dificultad,true,false), conEstrella = contar(dificultad,true,true);
  console.log({dificultad,base,duelo,pareja,conEstrella});
  assert.equal(contar(dificultad,true,true,false),pareja);
  assert(pareja > base && duelo > base);
  assert.equal(conEstrella, pareja + Math.floor(pareja * VERSUS.extra));
}
