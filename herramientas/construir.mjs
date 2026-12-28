// Junta todo (código, motor y modelos) en un solo index.html que funciona sin conexión. Uso: npm run construir [-- vitrina]
import { build } from 'esbuild';
import fs from 'node:fs';
const cual = process.argv[2] || 'juego', entrada = cual === 'vitrina' ? 'herramientas/vitrina.js' : 'juego/principal.js', sale = cual === 'vitrina' ? 'capturas/vitrina.html' : 'index.html';
const r = await build({ entryPoints: [entrada], bundle: true, format: 'iife', write: false, minify: true, charset: 'utf8', target: ['chrome110', 'safari16'], legalComments: 'none' });
const html = fs.readFileSync(cual === 'vitrina' ? 'herramientas/vitrina.html' : 'juego/pagina.html', 'utf8'), js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.mkdirSync('capturas', { recursive: true }); fs.writeFileSync(sale, html.replace('<!--CODIGO-->', () => `<script>${js}</script>`)); console.log(`${sale}: ${(fs.statSync(sale).size / 1048576).toFixed(1)} MB`);
