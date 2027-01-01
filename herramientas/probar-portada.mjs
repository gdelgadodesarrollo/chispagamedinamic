import { abrir } from './navegador.mjs';
import assert from 'node:assert/strict';
for (const movil of [1,0]) {
  const n = await abrir('index.html', movil ? {ancho:844,alto:390,movil,consulta:'?basica'} : {ancho:1366,alto:768});
  const clic = id => n.hacer('document.getElementById('+JSON.stringify(id)+').click()');
  try {
    await n.hasta('window.juego && juego.ver().estado==="TITLE"',50000);
    const inicio = await n.hacer('performance.now()');
    assert(await n.hacer('!!document.getElementById("salir-viaje").offsetWidth'));
    await n.dormir(750);
    await n.foto('capturas/portada-'+movil+'.jpg');
    await clic('a-viaje');
    assert(await n.hacer('document.querySelectorAll(".orbita").length===4 && !!document.querySelector(".nodo").offsetWidth'));
    await n.foto('capturas/orbita-'+movil+'.jpg');
    await clic('ver-zona');
    assert(await n.hacer('document.querySelectorAll("#mapa .nodo").length===5 && !!document.querySelector(".planeta").offsetWidth'));
    await n.foto('capturas/zona-'+movil+'.jpg');
    await clic('ver-zona');
    assert.equal(await n.hacer('document.querySelectorAll("#mapa .nodo").length'),20);
    await clic('a-portada');
    const antes = await n.hacer('performance.now()');
    await n.hacer('document.documentElement.requestFullscreen=undefined');
    await clic('salir-viaje');
    await n.hacer('document.querySelector("#pr-ofertas button").click()');
    await clic('b-pr-jugar');
    await n.hasta('juego.ver().estado==="PLAYING"',20000);
    console.log({movil,inicio,transicion:await n.hacer('performance.now()')-antes});
    assert.deepEqual(n.avisos,[]);
  } finally {console.log(n.avisos.slice(0,2));await n.cerrar();}
}
