import {abrir} from './navegador.mjs';
import assert from 'node:assert/strict';
const n=await abrir(process.argv[2]||'index.html',{consulta:'?basica',antes:"window.__prueba=true;if(location.pathname.includes('Demo'))localStorage.setItem('refugio.idioma','en')"});
try{
 assert(await n.hasta('window.juego&&juego.ver().estado==="TITLE"',50000));
 const h=n.hacer;
 const demo=await h("document.documentElement.dataset.edicion==='demo'");
 if(demo)assert(await h("document.documentElement.lang==='en'"));
 await h("document.querySelector('#a-expediciones').click()");
 if(demo)assert(await h("document.querySelectorAll('#expediciones button:disabled').length===4&&document.querySelector('#expediciones').innerText.includes('Interactive tutorial')"));
 console.log(await h("document.querySelector('#expediciones').innerText.slice(0,180)"));
 await h("window.gp=i=>({index:i,axes:[1,0],buttons:Array(16).fill({pressed:false})});Object.defineProperty(navigator,'getGamepads',{value:()=>[gp(0),gp(1)]});document.querySelector('#expediciones select+button').click()");
 assert(await n.hasta('juego.papel?.duo&&juego.partida.est.paso>12',15000));
 assert(await h('juego.partida.mandos.every(m=>m.x===1)&&juego.partida.jugadores.length===2'));
 console.log('Dos mandos OK');
 await h("window.pausaPad=true;window.gp=i=>({index:i,axes:[0,0],buttons:Array.from({length:16},(_,n)=>({pressed:!i&&n===9&&pausaPad}))})");
 assert(await n.hasta("juego.ver().pausado",4000));
 await h("pausaPad=false");await n.dormir(350);await h("pausaPad=true");
 assert(await n.hasta("!juego.ver().pausado",4000));
 await h("pausaPad=false");console.log("Pausa con mando OK");
 await h("document.querySelector('#a-expediciones').click();Array.from(document.querySelectorAll('#expediciones button')).find(b=>b.textContent.includes('CPU')).click()");
 assert(await n.hasta('juego.papel?.rivalLocal?.est.paso>10',12000));
 console.log('CPU OK');
 await h("document.querySelector('#a-expediciones').click();Array.from(document.querySelectorAll('#expediciones button')).find(b=>b.textContent.includes('Iria')).click()");
 assert(await n.hasta('juego.papel?.tipo==="RESCATE"',12000));
 console.log('Rescate OK');
 assert(!n.avisos.some(x=>x.startsWith('EXCEPCIÓN')));
}finally{console.log(n.avisos?.slice(-3));await n.cerrar()}
