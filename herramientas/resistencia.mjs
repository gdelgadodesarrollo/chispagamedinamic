import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import fs from 'node:fs';
import {VIAJE,PRIMERO,TODOS} from '../juego/viaje.js';
import {crearPartida} from '../juego/nucleo.js';
import {AFINADO,ORDEN_DIFICULTAD} from '../juego/niveles.js';
import {pronosticar} from '../juego/escenarios.js';
import {conMemoria} from '../juego/nemesis.js';
import {crearPiloto} from './piloto.mjs';
import os from 'node:os';
const planes=['economía','torres','a su aire'], limite=40*900;
if(!isMainThread){
 parentPort.on('message',({nivel,s,d})=>{
  const i=PRIMERO+nivel-1,semilla=s*31+7,e=pronosticar(TODOS[i],{semilla,estreno:s%3===0});
  const p=crearPartida(i,{afinado:AFINADO,semilla,dificultad:d,escenario:{...conMemoria(e,[]),elegida:e.oferta[s%2]}});
  const piloto=crearPiloto(planes[s%3],s+1,TODOS[i]);
  let n=0;
  while(['ESPERA','OLEADA'].includes(p.est.fase)&&n++<limite){
   piloto(p);p.dar();p.avisos.length=0;
   if(!Number.isFinite(p.castillo.hp+p.est.oro+p.est.t+p.jugador.x+p.jugador.z)||p.castillo.maxHp<=0)throw Error(JSON.stringify({nivel,s,d,n}));
  }
  parentPort.postMessage({nivel,d,s,jefe:!!TODOS[i].pico,fin:p.est.fase,vida:p.castillo.hp/p.castillo.maxHp,minima:p.est.peor,t:p.est.t,oleada:p.est.oleada});
 });
}else{
 const archivo=process.argv[2]||'capturas/resistencia.jsonl',cantidad=+(process.argv[3]||6);
 const filas=fs.existsSync(archivo)?fs.readFileSync(archivo,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
 const clave=r=>[r.nivel,r.d,r.s].join('/'),hechas=new Set(filas.map(clave)),cola=[];
 for(let s=900;s<900+cantidad;s++)for(let nivel=1;nivel<=VIAJE.length;nivel++)for(const d of ORDEN_DIFICULTAD){
  if(process.env.SOLO&&!process.env.SOLO.split(',').includes(String(nivel)))continue;
  if(process.env.DIF&&process.env.DIF!==d)continue;
  if(!hechas.has(clave({nivel,d,s})))cola.push({nivel,d,s});
 }
 os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
 await Promise.all(Array.from({length:Math.min(cola.length,4)},()=>new Promise((ok,mal)=>{
  const w=new Worker(new URL(import.meta.url));
  const lanzar=()=>cola.length?w.postMessage(cola.shift()):w.terminate().then(ok);
  w.on('error',mal);w.on('message',r=>{fs.appendFileSync(archivo,JSON.stringify(r)+'\n');filas.push(r);lanzar()});lanzar();
 })));
 for(const d of ORDEN_DIFICULTAD){
  const l=filas.filter(x=>x.d===d),g=l.filter(x=>x.fin==='GANADO');
  console.log(d,g.length,l.length,'jefes',g.filter(x=>x.jefe).length,'atascos',l.filter(x=>!['GANADO','PERDIDO'].includes(x.fin)).length);
 }
}
