// Chrome sin altavoces. Se intercepta la síntesis para verificar las frases y las cancelaciones.
import { abrir } from './navegador.mjs';
import assert from 'node:assert/strict';
const n = await abrir('index.html', { antes: `
  window.frases = [];
  window.cortes = 0;
  Object.defineProperty(window, 'speechSynthesis', {value: {
    getVoices: () => [],
    speak: f => frases.push([f.lang, f.text]),
    cancel: () => cortes++
  }});
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
` });
const clic = selector => n.hacer('document.querySelector("' + selector + '").click()');
try {
  await n.hasta('window.juego && juego.ver().estado === "TITLE" && !!juego.partida', 60000);
  await n.hacer('window.__prueba=true');
  await clic('#b-viaje');
  assert.equal(await n.hacer('frases.length'), 0);
  await clic('#pronostico [data-guia]');
  await clic('#pr-ofertas button');
  await clic('#b-pr-jugar');
  await n.hasta('frases.length >= 2', 15000);
  console.log(await n.hacer('frases'));
  assert.ok(await n.hacer('frases.every(f => f[0].startsWith("es")) && frases[1][1].includes("trabajador")'));
  await n.dormir(500);
  assert.equal(await n.hacer('frases.length'), 2);
  await n.hacer('{const p = juego.partida, q = p.pads.find(pad => pad.tipo === "CHOZA"); p.jugador.x = q.x; p.jugador.z = q.z; p.est.comida = 1000;}');
  await n.hasta('frases.some(f => f[1].includes("torre"))', 10000);
  await n.hacer('window.previos = cortes; window.emitidas = frases.length');
  await clic('#b-pausa');
  assert.ok(await n.hacer('cortes > previos'));
  await clic('#pausa [data-guia]');
  await clic('#b-seguir');
  await n.dormir(500);
  assert.ok(await n.hacer('frases.length === emitidas'));
  console.log('Guía, pausa y silencio correctos');
} finally { await n.cerrar(); }
