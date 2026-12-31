// Ejecutar con "todos" para medir también el estreno de cada mapa. Cada caso queda en disco.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { crearPartida } from '../juego/nucleo.js';
import { AFINADO, DIFICULTAD } from '../juego/niveles.js';
import { pronosticar } from '../juego/escenarios.js';
import { VIAJE, PRIMERO } from '../juego/viaje.js';
import { inicio } from '../juego/preparativos.js';
import { crearPiloto } from './piloto.mjs';

const todos = process.argv.includes('todos'), antes = process.argv.includes('antes');
const equipado = process.argv.includes('progreso');
const archivo = 'docs/medidas/estrenos-' + (equipado ? 'progreso' : todos ? 'viaje' : antes ? 'antes' : 'gemelos') + '.jsonl';
const anteriores = fs.existsSync(archivo) && process.argv.includes('seguir') ? fs.readFileSync(archivo,'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s)) : [];
if (!anteriores.length) fs.writeFileSync(archivo,'');
const resultados = [];
for (const dificultad of Object.keys(DIFICULTAD)) {
  for (const d of VIAJE) {
    if (!todos && d.viaje !== 17) continue;
    for (const semilla of todos ? [11] : [11,64,117]) {
      for (const estrategia of todos ? ['torres'] : ['torres','economía']) {
        const i = PRIMERO + d.viaje - 1;
        const escenario = pronosticar(d,{semilla, estreno:true});
        escenario.elegida = escenario.oferta[0];
        if (antes) delete escenario.xibalba;
        if (equipado && inicio(d.viaje)) escenario.inicio=inicio(d.viaje);
        if (d.viaje === 17) assert.equal(escenario.jefe,'GEMELO');
        const previo = anteriores.find(r=>r.nivel===d.viaje && r.dificultad===dificultad && r.semilla===semilla && r.estrategia===estrategia);
        if (previo) { resultados.push(previo); continue; }
        const p = crearPartida(i,{afinado:AFINADO,semilla,dificultad,escenario});
        const jugar = crearPiloto(estrategia,semilla,d);
        const heridos = new Set(), vistos = new Set();
        let vuelve = 0;
        while (['ESPERA','OLEADA'].includes(p.est.fase) && p.est.paso < 36000) {
          jugar(p); p.dar();
          if (d.viaje === 17) {
            for (const m of p.enemigos) if (['GEMELO','GEMELA'].includes(m.tipo)) {
              vistos.add(m.tipo);
              if (m.hp < m.maxHp) heridos.add(m.tipo);
            }
            for (const a of p.avisos) if (a.tipo === 'LEVANTA_UNO') vuelve++;
          }
          p.avisos.length = 0;
        }
        const r = {nivel:d.viaje,dificultad,semilla,estrategia,jefe:escenario.jefe,oferta:escenario.elegida,fin:p.est.fase,ola:p.est.oleada,vistos: vistos.size,heridos:heridos.size,vuelve};
        fs.appendFileSync(archivo,JSON.stringify(r)+'\n');
        resultados.push(r);
      }
    }
  }
  const grupo=resultados.filter(r=>r.dificultad===dificultad);
  console.log(dificultad,grupo.length,'ganadas',grupo.filter(r=>r.fin==='GANADO').length,'ambos dañados',grupo.filter(r=>r.heridos===2).length,'retornos',grupo.reduce((s,r)=>s+r.vuelve,0));
}
if (!antes && !todos) for (const dificultad of Object.keys(DIFICULTAD)) {
  assert(resultados.some(r=>r.dificultad===dificultad && r.fin==='GANADO' && r.heridos===2), dificultad);
  assert(resultados.every(r=>r.vuelve<=1));
}
