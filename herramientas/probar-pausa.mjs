// Pérdida de foco con enemigos activos en Viaje 4.
import assert from 'node:assert/strict';
import { abrir } from './navegador.mjs';
import { PRIMERO } from '../juego/viaje.js';
const n = await abrir('index.html');
try {
  await n.hasta('window.juego && juego.ver().estado === "TITLE" && !!juego.partida', 60000);
  await n.hacer('window.__prueba=true; juego.memoria.elegir("PESADILLA"); juego.verPronostico(' + (PRIMERO + 3) + ')');
  await n.hacer('document.querySelector("#pr-ofertas button").click(); document.querySelector("#b-pr-jugar").click()');
  await n.hasta('juego.ver().estado === "PLAYING"', 15000);
  await n.hacer('juego.partida.adelantar()');
  await n.hasta('juego.partida.enemigos.length > 0', 15000);
  await n.hacer('window.misma=juego.partida; window.historial=juego.memoria.historial().length');
  console.log(await n.hacer('({viaje:misma.def.viaje, dificultad:misma.est.dificultad, oleada:misma.est.oleada, vida:misma.castillo.hp, fase:misma.est.fase, asalto:misma.asalto?.k})'));
  assert.equal(await n.hacer('misma.asalto?.k'), 'INVASION');
  await n.hacer('dispatchEvent(new Event("blur")); dispatchEvent(new Event("focus"))');
  await n.dormir(800);
  assert.equal(await n.hacer('juego.ver().pausado'), false, 'una pérdida fugaz de foco no deja el menú abierto');
  await n.hacer('dispatchEvent(new Event("blur")); window.paso=misma.est.paso');
  await n.dormir(850);
  assert.ok(await n.hacer('document.getElementById("pausa").classList.contains("oculto")'));
  assert.ok(await n.hacer('misma.est.paso===paso && misma.enemigos.length>0'));
  await n.hacer('dispatchEvent(new Event("focus"))');
  assert.ok(await n.hacer('juego.ver().pausado'));
  await n.hacer('document.getElementById("b-seguir").click()');
  await n.hasta('misma.est.paso>paso', 3000);
  await n.hacer('juego.pausar(true); dispatchEvent(new Event("blur")); dispatchEvent(new Event("focus"))');
  assert.ok(await n.hacer('juego.ver().pausado && juego.partida===misma && juego.ver().estado==="PLAYING" && juego.memoria.historial().length===historial'));
  await n.hacer('juego.pausar(false); misma.est.asalto.prox=misma.est.reloj; misma.avisos.push({tipo:"GANA_NIVEL"})');
  await n.hasta('!!misma.est.cartas', 5000);
  console.log(await n.hacer('document.getElementById("c-texto").textContent'));
  assert.ok(await n.hacer('misma.enemigos.length>0 && document.getElementById("c-texto").textContent.includes("Invasión en curso")'));
  await n.dormir(3200);
  assert.ok(await n.hacer('juego.ver().estado==="PLAYING" && juego.memoria.historial().length===historial'));
  await n.hacer('document.querySelector("#c-lista button").click()');
  await n.hasta('!misma.est.cartas && misma.est.oleada===2 && misma.est.fase==="OLEADA"', 3000);
  // Acelerar las bajas sin alterar la cola de llegadas ni forzar la fase final.
  const cierre = await n.hacer(`(() => {
    const p = misma;
    let pasos = 0;
    while (p.est.fase === 'OLEADA' && ++pasos < 20000) {
      if (p.est.cartas) p.tomar(0);
      for (const m of p.enemigos) { m.hp = 0; m.estado = 'MUERE'; }
      p.dar();
      if (p.est.fase === 'OLEADA') p.avisos.length = 0;
    }
    return [p.est.oleada, p.totalOleadas(), p.quedan(), p.est.fase];
  })()`);
  console.log(cierre);
  assert.deepEqual(cierre, [5, 5, 0, 'GANADO']);
  await n.hasta('juego.ver().estado==="LEVEL_CLEAR"', 12000);
  assert.ok(await n.hacer('juego.memoria.historial().length===historial+1'));
  console.log('Pausa manual, automática y reanudación sin cierre correctas');
} finally { await n.cerrar(); }
