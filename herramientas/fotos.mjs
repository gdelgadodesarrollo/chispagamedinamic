// Fotos a 1440p de un refugio completo, con todos los edificios al nivel pedido. Uso: node herramientas/fotos.mjs [nivel de mejora]
import { abrir } from './navegador.mjs';
const n = await abrir('index.html', { ancho: 2560, alto: 1440 }), k = Number(process.argv[2] || 5); try {
  await n.hasta('window.juego && juego.ver().estado === "TITLE"', 40000); await n.hacer('window.__prueba=true;juego.empezar(0)'); await n.hasta('juego.ver().estado==="PLAYING"', 15000);
  await n.hacer(`{const p=juego.partida;for(const q of p.pads){p.est.oro=p.est.comida=9e4;for(let v=0;v<${k};v++){if(q.tipo==='CHOZA'&&v>4||!p.pide(q))break;p.jugador.x=q.x;p.jugador.z=q.z;const a=q.nivel,w=p.trabajadores.length;p.est.reloj=30;for(let i=0;i<90&&q.nivel===a&&p.trabajadores.length===w;i++)p.avanzar(.05,{})}}p.avisos.length=0;p.est.oro=640;p.est.comida=85;p.jugador.x=-1.2;p.jugador.z=7.6;p.est.fase='ESPERA';p.est.oleada=6;p.adelantar();for(let i=0;i<420;i++)p.avanzar(.05,{});p.avisos.length=0}`);
  await n.dormir(1800); await n.foto(`capturas/refugio-${k}-base.jpg`); await n.hacer('{const p=juego.partida;p.jugador.x=2;p.jugador.z=.2}'); await n.dormir(1500); await n.foto(`capturas/refugio-${k}-frente.jpg`); console.log(JSON.stringify(await n.hacer('({fps:juego.ver().fps,escalon:juego.ver().escalon,enemigos:juego.ver().enemigos})')), n.avisos.slice(0, 3));
} finally { await n.cerrar(); }
