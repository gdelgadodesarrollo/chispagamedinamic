// Junta todo (código, motor y modelos) en un solo index.html que funciona sin conexión. Uso: npm run construir [-- vitrina | familia]
// `familia` hace «Juego familiar.html» con los disfraces de familia/jefes.json y sus fotos. Ni la carpeta ni ese archivo se suben.
import { build } from 'esbuild';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
// «publica» conserva exclusivamente los cinco disfraces que ya estaban en la web.
// No lee fotos ni nombres de la carpeta familiar.
const publicada = { name: 'publicada', setup(b) {
  b.onLoad({ filter: /disfraces\.js$/ }, () => {
    const anterior = execFileSync('git', ['show', '5affab210cc246d0b4410ed4ec6c6b6f29c7dbb3:index.html'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    const lista = anterior.match(/var km=(\{5:\{nombre:.*?\}\}\});var\{CUBO:/s)?.[1];
    if (lista?.match(/data:image\//g)?.length !== 5) throw Error('Faltan los disfraces de la versión pública');
    return { contents: 'export const DISFRACES = ' + lista };
  });
} };
const cual = process.argv[2] || 'juego', entrada = cual === 'vitrina' ? 'herramientas/vitrina.js' : 'juego/principal.js', sale = { demo:'entrega/Demo.html',pc:'entrega/Completa.html',vitrina: 'capturas/vitrina.html', familia: 'Juego familiar.html' }[cual] || 'index.html';
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, fotoDe = (n) => { for (const [x, m] of Object.entries(MIME)) if (fs.existsSync(`familia/${n}.${x}`)) return `data:${m};base64,${fs.readFileSync(`familia/${n}.${x}`).toString('base64')}`; console.log(`Falta la foto familia/${n}.jpg: van las siglas`); return null; };
const casa = { name: 'familia', setup(b) { b.onLoad({ filter: /disfraces\.js$/ }, () => ({ contents: 'export const DISFRACES = ' + JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('familia/jefes.json', 'utf8'))).map(([n, q]) => [n, { ...q, foto: q.foto && fotoDe(q.foto) }]))) })); } };
const r = await build({ entryPoints: [entrada], bundle: true, format: 'iife', write: false, minify: true, charset: 'utf8', target: ['chrome110', 'safari16'], legalComments: 'none', plugins: cual === 'familia' ? [casa] : cual === 'publica' ? [publicada] : [] });
const html = fs.readFileSync(cual === 'vitrina' ? 'herramientas/vitrina.html' : 'juego/pagina.html', 'utf8'), js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.mkdirSync('capturas', { recursive: true }); const pagina = cual === 'publica' ? html.replace('<meta charset="utf-8">', '<meta charset="utf-8"><meta name="robots" content="noindex,nofollow">') : html;
if(['demo','pc'].includes(cual))fs.mkdirSync('entrega',{recursive:true});
fs.writeFileSync(sale, pagina.replace('<html lang="es">','<html lang="es" data-edicion="'+(cual==='demo'?'demo':'completa')+'">').replace('<!--CODIGO-->', () => `<script>${js}</script>`)); console.log(`${sale}: ${(fs.statSync(sale).size / 1048576).toFixed(1)} MB`);
