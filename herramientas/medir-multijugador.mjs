// Mismos mapas, ofertas y semillas. Cada resultado se guarda al terminar.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { crearPartida, FASE } from '../juego/nucleo.js';
import { pronosticar, MODO } from '../juego/escenarios.js';
import { AFINADO, DIFICULTAD } from '../juego/niveles.js';
import { inicio } from '../juego/preparativos.js';
import { PRIMERO, TODOS } from '../juego/viaje.js';
import { PASOS_S } from '../juego/ordenes.js';
import { SALA } from '../servicio/config.js';
import { EQUIPO_BASE } from '../servicio/servicios/partidas.js';
import { crearPiloto, desde } from './piloto.mjs';

const archivo = 'capturas/comparacion-red.jsonl';
const niveles = [1, 6, 11, 17, 20, 31, 45, 60], limite = 25 * 60 * PASOS_S;
const previos = process.argv.includes('seguir') ? fs.readFileSync(archivo,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse) : [];
if (!previos.length) fs.writeFileSync(archivo,'');
for (const dificultad of Object.keys(DIFICULTAD)) {
  for (const modo of [MODO.VIAJE,MODO.DUO]) {
    let victorias = 0;
    for (const nivel of niveles) {
      const previo = previos.find(r => r.nivel === nivel && r.dificultad === dificultad && r.modo === modo);
      if (previo) { victorias += Number(previo.gana); continue; }
      const i = PRIMERO + nivel - 1, semilla = nivel * 31, duo = modo === MODO.DUO;
      // Usar el mapa de la sala también como control individual, sin asaltos privados.
      const escenario = pronosticar(TODOS[i], {semilla, modo:MODO.DUO});
      escenario.modo = modo;
      escenario.elegida = escenario.oferta[0];
      if (inicio(nivel)) escenario.inicio = inicio(nivel);
      const p = crearPartida(i, {semilla, dificultad, escenario, afinado:AFINADO, equipo:{...EQUIPO_BASE},
        ...(duo ? {heroes:['CHISPA','IRIA'], amenaza:SALA.presion} : {})});
      const pilotos = p.jugadores.map((_,n) => {
        const vista = duo ? desde(p,n) : p, actuar = crearPiloto(n ? 'torres' : 'economía', semilla+n,i);
        return () => actuar(vista);
      });
      while ([FASE.ESPERA,FASE.OLEADA].includes(p.est.fase) && p.est.paso < limite) {
        for (const jugar of pilotos) jugar();
        p.dar();
        p.avisos.length = 0;
      }
      assert([FASE.GANADO,FASE.PERDIDO].includes(p.est.fase), 'Partida sin terminar');
      const gana = p.est.fase === FASE.GANADO;
      victorias += Number(gana);
      fs.appendFileSync(archivo, JSON.stringify({dificultad,modo,nivel,semilla,gana,oleada:p.est.oleada})+'\n');
    }
    console.log(dificultad,modo,victorias,'de',niveles.length);
  }
}
