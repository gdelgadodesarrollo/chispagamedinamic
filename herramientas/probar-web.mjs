// Prueba el juego en su dirección pública, como si fuera un teléfono: carga, se juega y guarda. Uso: node herramientas/probar-web.mjs [dirección]
import { abrir } from './navegador.mjs';
const U = process.argv[2] || 'https://gdelgadodesarrollo.github.io/chispagamedinamic/', fallos = [], exige = (si, que) => { console.log(si ? '  bien ' : '  MAL  ', que); if (!si) fallos.push(que); };
const n = await abrir('index.html', { ancho: 844, alto: 390, movil: 3 });
try {
  await n.pedir('Page.navigate', { url: U });
  exige(await n.hasta(`location.href===${JSON.stringify(U)}&&window.juego?.ver()?.estado==="TITLE"`, 40000), 'llega al título en ' + U);
  exige(await n.hacer('document.body.classList.contains("tactil")'), 'se ve como móvil');
  for (const q of ['#b-viaje', '.oferta', '#b-pr-jugar']) { const [x, y] = await n.hacer(`(()=>{const r=document.querySelector("${q}").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); await n.dedos('touchStart', [[x, y]]); await n.dedos('touchEnd', []); await n.dormir(500); }
  exige(await n.hasta('juego.ver().estado==="PLAYING"&&juego.ver().est.t>1', 20000), 'se juega el primer nivel');
  await n.foto('capturas/web.jpg');
  exige(await n.hacer('(()=>{localStorage.setItem("prueba","1");const v=localStorage.getItem("prueba")==="1";localStorage.removeItem("prueba");return v})()'), 'puede guardar el progreso');
  const malos = n.avisos.filter((a) => /EXCEPCIÓN|^error/.test(a)); exige(!malos.length, 'sin errores ' + malos.slice(0, 3).join(' | '));
} finally { await n.cerrar(); }
console.log(fallos.length ? `\n${fallos.length} FALLOS` : '\nTodo correcto'); process.exit(fallos.length ? 1 : 0);
