import {abrir} from './navegador.mjs';
import assert from 'node:assert/strict';
const n=await abrir(process.argv[2]||'index.html',{consulta:'?basica',antes:'window.__prueba=true'});
try{
 assert(await n.hasta('window.juego&&juego.ver().estado==="TITLE"',50000));
 const h=n.hacer;
 await h("document.querySelector('#a-expediciones').click()");
 console.log(await h("document.querySelector('#expediciones').innerText.slice(0,180)"));
 await h("window.gp=i=>({index:i,axes:[1,0],buttons:Array(16).fill({pressed:false})});Object.defineProperty(navigator,'getGamepads',{value:()=>[gp(0),gp(1)]});document.querySelector('#expediciones select+button').click()");
 assert(await n.hasta('juego.papel?.duo&&juego.partida.est.paso>12',15000));
 assert(await h('juego.partida.mandos.every(m=>m.x===1)&&juego.partida.jugadores.length===2'));
 console.log('Dos mandos OK');
 await h("document.querySelector('#a-expediciones').click();document.querySelectorAll('#expediciones button')[1].click()");
 assert(await n.hasta('juego.papel?.rivalLocal?.est.paso>10',12000));
 console.log('CPU OK');
 await h("document.querySelector('#a-expediciones').click();document.querySelectorAll('#expediciones button')[2].click()");
 assert(await n.hasta('juego.papel?.tipo==="RESCATE"',12000));
 console.log('Rescate OK');
 assert(!n.avisos.some(x=>x.startsWith('EXCEPCIÓN')));
}finally{console.log(n.avisos?.slice(-3));await n.cerrar()}
