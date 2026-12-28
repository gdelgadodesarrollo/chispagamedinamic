// Junta todo (código, motor y modelos) en un solo index.html que funciona sin conexión. Uso: npm run construir [-- vitrina | familia]
// `familia` hace «Juego familiar.html» con los disfraces de familia/jefes.json y sus fotos. Ni la carpeta ni ese archivo se suben.
import { build } from 'esbuild';
import fs from 'node:fs';
const cual = process.argv[2] || 'juego', entrada = cual === 'vitrina' ? 'herramientas/vitrina.js' : 'juego/principal.js', sale = { vitrina: 'capturas/vitrina.html', familia: 'Juego familiar.html' }[cual] || 'index.html';
const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, fotoDe = (n) => { for (const [x, m] of Object.entries(MIME)) if (fs.existsSync(`familia/${n}.${x}`)) return `data:${m};base64,${fs.readFileSync(`familia/${n}.${x}`).toString('base64')}`; console.log(`Falta la foto familia/${n}.jpg: van las siglas`); return null; };
const casa = { name: 'familia', setup(b) { b.onLoad({ filter: /disfraces\.js$/ }, () => ({ contents: 'export const DISFRACES = ' + JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync('familia/jefes.json', 'utf8'))).map(([n, q]) => [n, { ...q, foto: q.foto && fotoDe(q.foto) }]))) })); } };
const r = await build({ entryPoints: [entrada], bundle: true, format: 'iife', write: false, minify: true, charset: 'utf8', target: ['chrome110', 'safari16'], legalComments: 'none', plugins: cual === 'familia' ? [casa] : [] });
const html = fs.readFileSync(cual === 'vitrina' ? 'herramientas/vitrina.html' : 'juego/pagina.html', 'utf8'), js = r.outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.mkdirSync('capturas', { recursive: true }); fs.writeFileSync(sale, html.replace('<!--CODIGO-->', () => `<script>${js}</script>`)); console.log(`${sale}: ${(fs.statSync(sale).size / 1048576).toFixed(1)} MB`);
