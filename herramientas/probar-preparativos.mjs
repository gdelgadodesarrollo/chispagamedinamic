import assert from 'node:assert/strict';
import { crearPartida } from '../juego/nucleo.js';
import { AFINADO, ENEMIGOS } from '../juego/niveles.js';
import { pronosticar, escenarioValido } from '../juego/escenarios.js';
import { PRIMERO, VIAJE } from '../juego/viaje.js';
import { cuantizar } from '../juego/ordenes.js';
import { grabar, comprobar } from '../juego/repeticion.js';
import { seguirPlano } from '../juego/plano.js';
import { inicio, DESAFIOS, ESTILOS, conservar, prepararViaje, guardarPreferencias, preferencias } from '../juego/preparativos.js';
import { abrirAlmacen } from '../juego/almacen.js';
function crear(n,plan,modo='VIAJE') {
  const semilla=11, escenario = pronosticar(VIAJE[n-1],{semilla,estreno:true,modo});
  if (plan) escenario.inicio=plan;
  return crearPartida(PRIMERO+n-1,{semilla,afinado:AFINADO,escenario,heroes:modo==='DUO'?['CHISPA','IRIA']:['CHISPA']});
}
const de = (p,tipo)=>p.pads.filter(q=>q.tipo===tipo);
const cantidad = (p,tipo)=>de(p,tipo).reduce((s,q)=>s+q.nivel,0);
for (let n=1;n<=5;n++) assert.equal(inicio(n),null);
for (const [n,w,m,t] of [[6,1,0,0],[11,1,1,0],[16,1,1,1],[21,2,2,1]]) {
  const p=crear(n,inicio(n));
  assert.equal(p.trabajadores.length,w);
  assert.equal(cantidad(p,'MINA'),m);
  assert.equal(cantidad(p,'TORRE'),t);
}
console.log('Aprendizaje y evolución correctos');
// Fuerza una resurrección y comprueba ambos órdenes de caída sin esperar a que el piloto falle.
for (const tipo of ['GEMELO','GEMELA']) {
  const partida=crear(17,inicio(17));
  partida.est.oleada=partida.totalOleadas();
  const caido={tipo,id:5001,par:5002,ruta:0,s:2,maxHp:800,estado:'MUERE'};
  const vivo={tipo:tipo==='GEMELO'?'GEMELA':'GEMELO',id:5002,par:5001,ruta:1,estado:'MARCHA',x:0,z:0};
  partida.enemigos.push(caido,vivo);
  partida.tropa.cae(caido);
  assert.equal(vivo.levanta,14);
  assert.equal(partida.tropa.recibe(vivo,100,'CHISPA'),150);
  partida.tropa.pasa(vivo,ENEMIGOS[vivo.tipo],14);
  const nuevo=partida.enemigos.find(m=>m.id===vivo.par);
  assert.equal(nuevo.hp,200);
  assert(nuevo.renacido && vivo.renacido);
  nuevo.estado='MUERE'; partida.tropa.cae(nuevo);
  assert.equal(vivo.levanta,undefined);
}
console.log('Xibalbá revive solo una vez, en ambos órdenes');
for (const estilo of Object.keys(ESTILOS)) {
  const p=crear(31,inicio(31,{estilo,piezas:['GRANJA','TORRE']}));
  if(estilo==='CONSTRUCTOR') assert.equal(p.pide(de(p,'MINA')[0]).costo,30);
  if(estilo==='PERSONAL') assert.equal(cantidad(p,'GRANJA'),1);
  if(estilo==='GUERRERO') {p.jugador.pulso=1;p.dar();assert(p.jugador.pulso<0.975);}
  for(let i=0;i<80;i++) p.dar();
  assert(comprobar(grabar(p)).igual,estilo);
}
for (const reto of Object.keys(DESAFIOS)) {
  const p=crear(16,inicio(16,{reto,estilo:'PROGRESO'}));
  if(reto==='RUINAS') assert(p.pads.some(q=>q.estado==='ROTO'));
  if(reto==='RECONQUISTA') assert(p.pads.some(q=>q.poseida));
  if(reto==='ESTRELLA') assert.equal(p.est.estrella.en,'CAIDA');
  if(reto==='RESISTENCIA') assert.equal(p.est.oro,45);
  if(reto==='COMERCIO') assert.equal(cantidad(p,'TORRE'),0);
  if(reto==='EXPEDICION') assert.notEqual(p.jugador.x,p.def.inicio[0]);
  for(let i=0;i<120;i++) p.dar();
  if(reto==='EMBOSCADA') assert.equal(p.est.oleada,1);
  assert(comprobar(grabar(p)).igual,reto);
  const reanuda=crearPartida(0,{guardado:p.guardar()});
  for(let i=0;i<40;i++){p.dar();reanuda.dar();}
  assert.equal(p.huella(),reanuda.huella(),reto);
}
console.log('Estilos, desafíos, repeticiones y restauración correctos');
const almacen=await abrirAlmacen(), m={almacen,quien:()=>'uno'}, b={almacen,quien:()=>'dos'};
const base=crear(16,inicio(16));
conservar(m,base);
assert.equal(prepararViaje(m,17,'NORMAL').legado.length,1);
assert.equal(prepararViaje(b,17,'NORMAL').legado.length,0);
assert.equal(prepararViaje(m,17,'INFIERNO').legado.length,0);
assert.equal(prepararViaje(m,21,'NORMAL').legado.length,0);
assert.throws(()=>crear(16,inicio(16),'VERSUS'));
assert.throws(()=>crear(16,{...inicio(16),estilo:'PERSONAL'}));
assert.throws(()=>crear(16,{...inicio(16),piezas:['TORRE','TORRE','TORRE']}));
assert.throws(()=>crear(16,inicio(16,{estilo:'GUERRERO'}),'DUO'));
assert(!escenarioValido({...base.escenario,inicio:{...inicio(16),piezas:['TRAMPA']}}));
assert.equal(cantidad(crear(16,inicio(16),'DUO'),'TORRE'),1);
console.log('Aislamiento de perfiles, dificultad, zona y versus correcto');
const ruta=[{tipo:'MINA',lugar:0,nivel:1},{tipo:'MINA',lugar:1,nivel:1},{tipo:'TORRE',lugar:0,nivel:1},{tipo:'TORRE',lugar:0,nivel:2}];
assert(guardarPreferencias(m,{...preferencias(m),ruta,automatico:true}));
almacen.importar('copia',almacen.exportar('uno'));
assert.deepEqual(almacen.leer('copia','PREPARATIVOS').ruta,ruta);
const p=crear(11,inicio(11,{estilo:'CLASICO'})), mensajes=[];
const mover=seguirPlano(p,ruta,t=>mensajes.push(t));
const oro=p.est.oro;
for(let i=0;i<1400&&!mensajes.length;i++){p.ordenar('MUEVE',cuantizar(mover({x:0,z:0})));p.dar();}
console.log(mensajes,p.est.plano, p.est.gasto);
assert.equal(mensajes[0],'Plano terminado');
assert.deepEqual(p.est.plano,ruta);
assert(Math.abs(p.est.gasto-220)<0.01 && p.est.oro>=0 && p.est.oro<oro);
assert(comprobar(grabar(p)).igual);
const cortar=seguirPlano(base,ruta,t=>mensajes.push(t));
assert.equal(cortar({x:1,z:0}).x,1);
assert.equal(mensajes.at(-1),'Control manual');
const pobre=crear(11,inicio(11,{estilo:'CLASICO'})); pobre.est.oro=0;
seguirPlano(pobre,ruta,t=>mensajes.push(t))({x:0,z:0});
assert.match(mensajes.at(-1),/recursos/);
console.log('Plano pagado, cancelación y copia de perfil correctos');for (const d of VIAJE.slice(5)) {
  const partida=crear(d.viaje,inicio(d.viaje,{estilo:'CLASICO'}));
  const pedidos=ruta.filter(o=>de(partida,o.tipo).length>o.lugar);
  let estado;
  const guia=seguirPlano(partida,pedidos,t=>estado=t);
  for(let i=0;i<1500 && !estado;i++) {
    partida.ordenar('MUEVE',cuantizar(guia({x:0,z:0})));
    partida.dar();
    partida.avisos.length=0;
  }
  assert.equal(estado,'Plano terminado','Viaje '+d.viaje);
  assert.deepEqual(partida.est.plano,pedidos,'Compras del viaje '+d.viaje);
}
console.log('Plano completado en los 55 mapas de estreno de Viaje 6 a 60');
