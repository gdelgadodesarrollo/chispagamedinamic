import { abrir } from './navegador.mjs';
import assert from 'node:assert/strict';
const n = await abrir('index.html',{ancho:844,alto:390,movil:true});
const clic = s=>n.hacer('document.querySelector('+JSON.stringify(s)+').click()');
const listo = ()=>n.hasta('window.juego && juego.ver().estado==="TITLE"',50000);
try {
  await listo();
  await n.hacer("document.documentElement.requestFullscreen=undefined");
  await clic('[data-pestana=taller]');
  assert(await n.hacer('document.getElementById("b-preparativos").disabled'));
  await n.hacer('for(let i=3;i<33;i++) juego.memoria.ganar(i,"NORMAL",3)');
  await clic('[data-pestana=taller]');
  await clic('#b-preparativos');
  await n.hacer('{const s=document.querySelector("#preparativos select");s.value="PERSONAL";s.onchange()}');
  assert.equal(await n.hacer('document.querySelectorAll(".piezas select").length'),5);
  await n.hacer('for(const [i,s] of Array.from(document.querySelectorAll(".piezas select")).entries()){const q=document.querySelectorAll(".piezas select")[i];q.value=["TORRE","MINA","CHOZA","BARRERA","GRANJA"][i];q.onchange()}');
  await n.foto('capturas/preparativos-movil.jpg');
  await clic('#guardar-preparativos');
  await n.hacer('juego.verPronostico(33)');
  assert.equal(await n.hacer('juego.pronostico.condiciones().escenario.inicio.piezas.length'),5);
  await clic('#pr-ofertas button');
  await clic('#b-pr-jugar');
  await n.hasta('juego.ver().estado==="PLAYING"',20000);
  // El Pacto cierra las minas y el puesto de mina mejora la granja existente.
  assert(await n.hacer('juego.partida.trabajadores.length>=1 && juego.partida.pads.reduce((s,p)=>s+(p.prestada||p.veta?0:p.nivel),0)>=4'));
  await n.hacer(`{const p=juego.partida,q=p.pads.find(x=>x.tipo==='TORRE'&&!x.prestada&&!x.nivel);p.jugador.x=q.x;p.jugador.z=q.z;for(let i=0;i<150&&!q.nivel;i++) p.dar();juego.pausar(true)}`);
  assert(await n.hacer('!document.getElementById("b-plano").hidden'));
  await clic('#b-plano');
  assert(await n.hacer('juego.memoria.almacen.leer(juego.memoria.quien(),"PREPARATIVOS").automatico'));
  await n.hacer('juego.memoria.almacen.terminar()');
  await n.pedir('Page.reload');
  await n.dormir(900);
  await listo();
  assert(await n.hacer('juego.memoria.almacen.leer(juego.memoria.quien(),"PREPARATIVOS").ruta.length>0'));
  assert.deepEqual(n.avisos,[]);
  console.log('Taller móvil, desbloqueo, personalización, pronóstico, partida y plano correctos.');
} catch (e) { console.log(n.avisos); await n.foto('capturas/error-preparativos.jpg'); throw e; }
finally {await n.cerrar();}