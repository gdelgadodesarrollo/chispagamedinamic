import { abrir } from './navegador.mjs';
const n = await abrir('capturas/vitrina.html', { ancho: 1900, alto: 1050 }); try {
  console.log('listo', await n.hasta('window.__listo', 60000), await n.hacer('window.__ms').catch(String));
  const todos = await n.hacer('window.nombres'); console.log(await n.hacer('JSON.stringify(window.medir(),null,0)'));
  for (let i = 0; i < todos.length; i += 21) { console.log('error gl', await n.hacer(`pinta(${JSON.stringify(todos.slice(i, i + 21))},{chispa:false})`)); await n.foto(`capturas/modelos-${i / 21}.jpg`); }
  await n.hacer('pinta(["roca","arbol"],{dist:16,centro:[0,0,6]})'); await n.foto('capturas/modelos-chispa.jpg'); await n.hacer('pinta(["roca","arbol"],{dist:52,centro:[0,0,0]})'); await n.foto('capturas/modelos-isla.jpg');
} finally { console.log(n.avisos.slice(0, 12).join('\n')); await n.cerrar(); }
