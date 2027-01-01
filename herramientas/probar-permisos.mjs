import {abrir} from './navegador.mjs';
import assert from 'node:assert/strict';
const n=await abrir('index.html',{consulta:'?basica',antes:"window.__prueba=true;Object.defineProperty(navigator,'getGamepads',{value(){throw new DOMException('Acceso bloqueado','SecurityError')}})"});
try{
 assert(await n.hasta('window.juego&&juego.ver().estado==="TITLE"',40000));
 await n.dormir(600);
 assert.equal(n.avisos.filter(a=>a.includes('SecurityError')).length,0,'El navegador bloquea los mandos');
 await n.hacer("document.getElementById('a-expediciones').click();document.querySelector('#expediciones button').click()");
 assert(await n.hasta('juego.partida?.est.paso>16&&juego.papel?.modo==="guia"',15000));
 assert(!n.avisos.some(a=>a.startsWith('EXCEPCIÓN')));
 console.log('Sin mando autorizado, el tutorial avanza.');
}finally{console.log(n.avisos.slice(-1));await n.cerrar()}
