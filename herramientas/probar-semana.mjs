import assert from 'node:assert/strict';
import { PRIMERO } from '../juego/viaje.js';
import { TIPO } from '../juego/niveles.js';
import { semana,temporada,rango,cambio } from '../juego/liga.js';
global.document={documentElement:{dataset:{}}};
const datos=new Map();
global.localStorage={getItem:k=>datos.get(k),setItem:(k,v)=>datos.set(k,v)};
const {crearLocal,leer,acreditar,mandos}=await import('../juego/expediciones.js');
const m={quien:()=>1},original=Date.now;
for(let reto=0;reto<4;reto++){
  Date.now=()=>original()+((4+reto-semana(original())%4)%4)*604800000;
  const {hecha:p,papel:q}=crearLocal(m,'semana',PRIMERO+2);
  assert.equal(q.reto,reto);
  if(!reto){
    const [a,b]=p.pads.filter(j=>j.tipo===TIPO.TORRE);
    assert(p.pide(b));a.nivel=1;assert.equal(p.pide(b),null);
  }
  if(reto===1)assert(p.castillo.hp<p.castillo.maxHp/2);
  if(reto===3)assert.equal(p.est.estrella.en,'CAIDA');
  p.ordenar('ADELANTA');
  for(let i=0;i<150;i++)p.dar();
  if(reto===2)assert(p.enemigos.some(e=>e.tipo==='JEFE'));
  acreditar(m,p,true,'semana');acreditar(m,p,true,'semana');
  assert.equal(leer(m).retos,reto+1);
  console.log('Reto',reto,'OK');
}
Date.now=original;
const {hecha:p,papel:q}=crearLocal(m,'duo',PRIMERO);
navigator.getGamepads=()=>[{index:0,axes:[-1,0],buttons:[{pressed:true}]}];
const mover=mandos({p,q,soy:0,mover:{x:1,z:0},pedir:()=>assert.fail()});
p.dar();assert.equal(mover.x,1);assert.equal(p.mandos[1].x,-1);assert(p.jugadores[1].pulso>0);
acreditar(m,p,true,'duo');assert.equal(leer(m).nivel,PRIMERO+1);
assert.equal(leer({quien:()=>2}).nivel,PRIMERO);
assert.equal(cambio(1000,1000,true),16);
assert.notEqual(temporada(new Date('2027-03-31')),temporada(new Date('2027-04-01')));
assert.deepEqual([900,1000,1200,1400,1600].map(rango),['Bronce','Plata','Oro','Diamante','Estelar']);
console.log('Mando, progreso por perfil y liga OK');
