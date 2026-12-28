// Prueba que el juego se puede guardar en la pantalla de inicio y que abre sin red. Uso: node herramientas/probar-instalar.mjs [dirección]
import { spawn } from 'node:child_process'; import { abrir } from './navegador.mjs';
const PUERTO = 8790, propia = !process.argv[2], U = process.argv[2] || `http://localhost:${PUERTO}/`, s = propia && spawn(process.execPath, ['herramientas/servir.mjs', String(PUERTO)], { stdio: 'ignore' }), fallos = [], exige = (si, que) => { console.log(si ? '  bien ' : '  MAL  ', que); if (!si) fallos.push(que); };
const n = await abrir('index.html', { ancho: 844, alto: 390, movil: 3 }), ve = () => n.hasta(`location.href===${JSON.stringify(U)}&&window.juego?.ver()?.estado==="TITLE"`, 40000);
try {
  await n.dormir(500); await n.pedir('Page.navigate', { url: U }); exige(await ve(), 'abre ' + U);
  const m = await n.pedir('Page.getAppManifest'); exige(m.result.url.endsWith('manifest.webmanifest') && !m.result.errors.length, 'el navegador lee el manifiesto sin errores');
  const e = (await n.pedir('Page.getInstallabilityErrors')).result.installabilityErrors.filter((x) => x.errorId !== 'in-incognito'); exige(!e.length, 'cumple lo que Chrome pide para instalarse ' + e.map((x) => x.errorId).join(', '));
  exige(await n.hacer('!document.getElementById("b-instalar").classList.contains("oculto")'), 'el botón Instalar se ve'); await n.hacer('document.getElementById("b-instalar").click()'); await n.dormir(300); await n.foto('capturas/m-instalar.jpg');
  exige(await n.hasta('navigator.serviceWorker.controller&&caches.match("./").then(r=>!!r)', 15000), 'queda guardado en el aparato');
  if (propia) { s.kill(); await n.dormir(300); } else await n.pedir('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 }); await n.pedir('Page.reload'); await n.dormir(1500); exige(await ve(), 'sin red, abre la versión guardada');
} finally { await n.cerrar(); s && s.kill(); }
console.log(fallos.length ? `\n${fallos.length} FALLOS` : '\nTodo correcto'); process.exit(fallos.length ? 1 : 0);
