// Sirve el juego a los aparatos de la misma wifi, para jugarlo en el móvil. Solo entrega index.html y lo necesario para instalarlo, nada más de la carpeta. Uso: node herramientas/servir.mjs [puerto] [página]
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import { fileURLToPath } from 'node:url'; import { gzipSync } from 'node:zlib';
const PUERTO = Number(process.argv[2] || 8750), pagina = fileURLToPath(new URL('../' + (process.argv[3] || 'index.html'), import.meta.url)); let hecho = null;
const PIEZAS = { '/manifest.webmanifest': 'application/manifest+json', '/sw.js': 'text/javascript', '/iconos/icono-180.png': 'image/png', '/iconos/icono-192.png': 'image/png', '/iconos/icono-512.png': 'image/png', '/iconos/mascara-512.png': 'image/png' };
const dame = () => { const { mtimeMs } = fs.statSync(pagina); if (hecho?.mtimeMs !== mtimeMs) hecho = { mtimeMs, datos: gzipSync(fs.readFileSync(pagina), { level: 6 }) }; return hecho.datos; };
const s = http.createServer((q, r) => {
  const pieza = PIEZAS[q.url.split('?')[0]]; if (['GET', 'HEAD'].includes(q.method) && pieza) { try { const d = fs.readFileSync(new URL('..' + q.url.split('?')[0], import.meta.url)); r.writeHead(200, { 'Content-Type': pieza, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); return r.end(q.method === 'HEAD' ? undefined : d); } catch { r.writeHead(404); return r.end(); } }
  if (!['GET', 'HEAD'].includes(q.method) || !['/', '/index.html'].includes(q.url.split('?')[0])) { r.writeHead(404); return r.end(); }
  try { const d = dame(); r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Content-Length': d.length, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); r.end(q.method === 'HEAD' ? undefined : d); } catch { r.writeHead(500); r.end('Falta index.html'); }
});
s.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está en uso: quizá ya está abierto en otra ventana.` : e.message); process.exit(1); });
s.listen(PUERTO, '0.0.0.0', () => {
  const FALSA = /vethernet|virtual|vmware|wsl|hyper-v|loopback|tailscale|wintun|tap-|tun[0-9]|zerotier|vpn/i, L = Object.entries(os.networkInterfaces()).flatMap(([n, a]) => a.filter((x) => x.family === 'IPv4' && !x.internal && !x.address.startsWith('169.254') && !FALSA.test(n)).map((x) => [n, x.address]));
  console.log('\n  REFUGIO ESTELAR EN EL MÓVIL\n\n  1. Conecta el móvil a la misma wifi que este PC.\n  2. Escribe esto en el navegador del móvil:\n'); for (const [n, a] of L) console.log(`       http://${a}:${PUERTO}      (${n})`); if (!L.length) console.log('       No encuentro ninguna red. ¿Está conectado el PC?');
  console.log('\n  Si Windows pregunta por el cortafuegos, permite solo «redes privadas».\n  Deja esta ventana abierta mientras juegas y ciérrala al terminar.\n');
});
