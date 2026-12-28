// Habla con el servicio opcional. Sin él, el juego sigue entero: aquí solo se pregunta si está y, si está, se le pide.
/** `base`: '' si el juego se abrió desde el propio servicio; si no, su dirección. `token()`: la llave de este perfil. */
export function crearRed({ token, alCaducar = () => {} }) {
  let base = null, canal = null, salas = true;
  async function pide(metodo, camino, cuerpo, { suelto = false, plazo = 45000 } = {}) {
    if (base === null) throw Object.assign(new Error('No hay servicio en línea'), { codigo: 'SIN_RED' }); const corta = new AbortController(), t = setTimeout(() => corta.abort(), plazo), k = token(); let r;
    try { r = await fetch(`${base}/api/v1${camino}`, { method: metodo, signal: corta.signal, headers: { ...(k ? { Authorization: 'Bearer ' + k } : {}), ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); } catch { throw Object.assign(new Error('El servicio no contesta. Tu partida sigue aquí.'), { codigo: 'SIN_RED' }); } finally { clearTimeout(t); }
    const d = r.status === 204 ? null : await r.json().catch(() => null); if (r.ok) return d; if (r.status === 401 && !suelto) alCaducar(); throw Object.assign(new Error(d?.mensaje || 'El servicio no contesta bien.'), { codigo: d?.codigo || 'SIN_RED' });
  }
  return {
    pide, dame: (c) => pide('GET', c), manda: (c, d = {}) => pide('POST', c, d), base: () => base, hay: () => base !== null,
    /** ¿Hay servicio en esa dirección? */
    async probar(donde, plazo = 3500) { const nueva = donde.replace(/\/+$/, ''), corta = new AbortController(), t = setTimeout(() => corta.abort(), plazo); try { const r = await fetch(`${nueva}/api/v1/salud`, { signal: corta.signal }), s = r.ok ? await r.json() : null; if (s?.bien) { base = nueva; salas = s.salas !== false; return s; } } catch { /* no hay */ } finally { clearTimeout(t); } return null; },
    /** ¿Se puede jugar en directo ahí? */ salas: () => salas,
    /** Abre el canal de una sala. Si se corta, vuelve solo; `oye(mensaje)` recibe también { t: 'CORTE' } y { t: 'VUELVE' }. */
    unir(sala, oye) {
      canal?.dejar(); let ws = null, vivo = true, veces = 0, espera = 0, visto = Date.now(); const direccion = (base || location.origin).replace(/^http/, 'ws') + '/api/v1/juego';
      const abrir = () => { if (!vivo) return; ws = new WebSocket(direccion); ws.onopen = () => { visto = Date.now(); if (veces) oye({ t: 'VUELVE' }); veces = 0; ws.send(JSON.stringify({ t: 'HOLA', token: token(), sala })); }; ws.onmessage = (ev) => { visto = Date.now(); let d; try { d = JSON.parse(ev.data); } catch { return; } oye(d); }; ws.onclose = (ev) => { if (!vivo) return; if ([4000, 4001, 4003].includes(ev.code)) { vivo = false; clearInterval(late); oye({ t: 'FUERA', codigo: ev.code }); return; } if (!veces++) oye({ t: 'CORTE' }); espera = setTimeout(abrir, Math.min(5000, 400 * veces)); }; };
      const late = setInterval(() => { if (Date.now() - visto > 9000) { visto = Date.now(); ws?.close(); } else if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'ECO', n: 1 })); }, 3000); abrir();
      canal = { sala, manda(d) { if (ws?.readyState !== 1) return false; ws.send(JSON.stringify(d)); return true; }, dejar() { vivo = false; clearInterval(late); clearTimeout(espera); ws?.close(); if (canal === yo) canal = null; }, /** Para las pruebas. */ cortar: () => ws?.close() }; const yo = canal; return canal;
    }, canal: () => canal,
  };
}
