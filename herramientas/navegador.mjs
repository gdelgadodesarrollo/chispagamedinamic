// Abre la página en Chrome sin ventana, con la tarjeta gráfica real, y deja ejecutar código y sacar fotos. Sin dependencias (CDP).
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', dormir = (ms) => new Promise((r) => setTimeout(r, ms));
export async function abrir(pagina, { ancho = 1600, alto = 900, consulta = '', movil = 0, antes = '' } = {}) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'gametorre-')), url = /^https?:/.test(pagina) ? pagina + consulta : 'file:///' + path.resolve(pagina).replace(/\\/g, '/') + consulta;
  const p = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, `--window-size=${ancho},${alto}`, ...(process.env.SIN_GRAFICA ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=d3d11', '--enable-gpu']), '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  const archivo = path.join(perfil, 'DevToolsActivePort'); for (let i = 0; i < 300 && !fs.existsSync(archivo); i++) await dormir(100); await dormir(150);
  const puerto = fs.readFileSync(archivo, 'utf8').split('\n')[0], ficha = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((x) => x.type === 'page'), ws = new WebSocket(ficha.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const espera = new Map(), avisos = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { espera.get(d.id)?.(d); espera.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') avisos.push('EXCEPCIÓN ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).slice(0, 1500)); else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning', 'log'].includes(d.params.type)) avisos.push(d.params.type + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 1500)); else if (d.method === 'Log.entryAdded' && !/^The AudioContext encountered an error from the audio device/.test(d.params.entry.text) /* la tarjeta de sonido del PC, no el juego */) avisos.push('registro ' + d.params.entry.text.slice(0, 600)); };
  const pedir = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await pedir('Runtime.enable'); await pedir('Log.enable'); await pedir('Page.enable'); await pedir('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: movil || 1, mobile: !!movil }); if (movil) await pedir('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); if (antes) await pedir('Page.addScriptToEvaluateOnNewDocument', { source: antes }); await pedir('Page.navigate', { url });
  const hacer = async (codigo) => { const r = await pedir('Runtime.evaluate', { expression: codigo, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
  return {
    avisos, hacer, pedir, dormir,
    async hasta(codigo, ms = 40000) { const fin = Date.now() + ms; while (Date.now() < fin) { if (await hacer(codigo).catch(() => false)) return true; await dormir(120); } return false; },
    async foto(ruta) { const r = await pedir('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); fs.mkdirSync(path.dirname(ruta), { recursive: true }); fs.writeFileSync(ruta, Buffer.from(r.result.data, 'base64')); },
    /** Dedos en la pantalla: [[x, y, id]...]. tipo: touchStart, touchMove o touchEnd. */
    dedos: (tipo, L) => pedir('Input.dispatchTouchEvent', { type: tipo, touchPoints: L.map(([x, y, id = 0]) => ({ x, y, id })) }),
    medida: (width, height) => pedir('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: movil || 1, mobile: !!movil }),
    tecla: (tipo, code, key) => pedir('Input.dispatchKeyEvent', { type: tipo, code, key: key || code }),
    /** Vacía lo guardado y deja solo lo que se pase, con el formato de la versión anterior. */
    async sembrar(viejo = {}) { await hacer(`(async()=>{window.juego?.memoria?.almacen.cerrar();await new Promise(r=>{const q=indexedDB.deleteDatabase('refugio-estelar');q.onsuccess=q.onerror=q.onblocked=()=>r()});localStorage.clear();for(const [k,v] of Object.entries(${JSON.stringify(viejo)}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))})()`); await pedir('Page.reload'); await dormir(1200); },
    async cerrar() { ws.close(); p.kill(); await dormir(300); try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome aún lo suelta */ } },
  };
}
