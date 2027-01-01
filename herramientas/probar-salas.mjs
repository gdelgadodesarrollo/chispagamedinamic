// Prueba las salas en vivo con dos jugadores por la red de verdad: a dos y versus, con cortes, reinicio del servicio y retraso. Uso: node herramientas/probar-salas.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import WebSocket from '../servicio/node_modules/ws/wrapper.mjs';
import { crearServicio } from '../servicio/app.js'; import { cargarConfig } from '../servicio/config.js'; import { abrirBase } from '../servicio/bd.js'; import { crearPartida } from '../juego/nucleo.js'; import { comprobar } from '../juego/repeticion.js'; import { crearSeguidor } from '../juego/seguidor.js'; import { spawn } from 'node:child_process';
const PARTE = process.argv[2]; if (!PARTE) { const L = await Promise.all(['duo', 'pase', 'versus', 'parejas'].map((q) => new Promise((si) => { const p = spawn(process.execPath, [process.argv[1], q]); let t = ''; p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; }); p.on('close', (c) => { console.log(t); si(c); }); }))); process.exit(L.some(Boolean) ? 1 : 0); }
let mal = 0; const exige = (si, que) => { console.log(si ? '  bien ' : '  MAL  ', que); if (!si) mal++; }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'refugio-')) + path.sep, cfg = cargarConfig({ PUERTO: '0' }, dir), bd = await abrirBase({}), errores = [], abrir = () => crearServicio(cfg, { bd, limites: { porMinuto: 900 }, plazos: { ausencia: 5, huellaCada: 2 }, registrar: (...x) => errores.push(x.map((y) => y?.stack || String(y)).join(' ')) }), dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let s = await abrir(), puerto = await s.abrir(0, '127.0.0.1'); const pide = async (m, c, token, cuerpo) => { const r = await fetch(`http://127.0.0.1:${puerto}/api/v1${c}`, { method: m, headers: token ? { Authorization: 'Bearer ' + token } : {}, body: cuerpo ? JSON.stringify(cuerpo) : undefined }), t = await r.text(); return { ...(t ? JSON.parse(t) : {}), http: r.status }; }, hasta = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (f()) return true; await dormir(20); } return false; };
/** Un aparato: sigue los pasos que manda el servicio con el mismo código que el juego. `retraso`: milisegundos de ida y de vuelta. */
function aparato(token, sala, retraso = 0) {
  const a = { sala: null, partida: null, rival: null, fin: null, rondas: [], errores: [], malas: 0, solo: null, seguidor: null, cerrado: null, log: {}, manda(d) { setTimeout(() => ws.readyState === 1 && ws.send(JSON.stringify(d)), retraso); }, ordena: (...o) => a.manda({ t: 'ORDEN', o }), corta: () => ws.terminate(), revuelve() { a.partida.est.oro += 7; } }; const ws = new WebSocket(`ws://127.0.0.1:${puerto}/api/v1/juego`);
  ws.on('open', () => ws.send(JSON.stringify({ t: 'HOLA', token, sala }))); ws.on('close', (c) => { a.cerrado = c; }); ws.on('error', () => {}); ws.on('message', (b) => setTimeout(() => { const d = JSON.parse(b); if (d.t === 'SALA') a.sala = d; else if (d.t === 'EMPIEZA') { a.empieza = d; a.partida = crearPartida(d.captura.indice, { guardado: d.captura }); a.seguidor = crearSeguidor(a.partida, { alDescuadrar: () => { a.malas++; a.manda({ t: 'PIDE' }); } }); } else if (d.t === 'PASOS') { a.seguidor?.llegan(d); while (a.seguidor?.dar()) { a.partida.avisos.length = 0; if (a.partida.est.paso % 10 === 0) a.log[a.partida.est.paso] = a.partida.huella(); } } else if (d.t === 'RIVAL') a.rival = d; else if (d.t === 'RONDA') a.rondas.push(d); else if (d.t === 'FIN') a.fin = d; else if (d.t === 'SOLO') a.solo = d; else if (d.t === 'ERROR') a.errores.push(d); }, retraso)); return a;
}
try {
  const alta = async (alias) => (await pide('POST', '/sesiones', null, { alias, avatar: 'ESTRELLA' })).token, [ta, tb, tc] = [await alta('Ana'), await alta('Beto'), await alta('Caro')];
  if (PARTE === 'encuentros') {
    const tokens = [ta, tb, tc, await alta('Diego')];
    const clientes = await Promise.all([...tokens, await alta('Eva')].map(async token => {
      const ws = new WebSocket(`ws://127.0.0.1:${puerto}/api/v1/juego`), mensajes = [];
      const manda = (t, datos = {}) => ws.send(JSON.stringify({ t, ...datos }));
      ws.on('open', () => manda('SOCIAL', { token }));
      ws.on('message', b => mensajes.push(JSON.parse(b)));
      const recibe = async t => {
        if (!await hasta(() => mensajes.some(m => m.t === t), 4000)) throw Error('Falta ' + t + JSON.stringify(mensajes));
        return mensajes.splice(mensajes.findIndex(m => m.t === t), 1)[0];
      };
      await recibe('PRESENCIA');
      return { manda, recibe, ws };
    }));
    const [a, b, c, d] = clientes;
    const buscar = (u, tipo = 'DUO') => u.manda('BUSCAR', { tipo });
    const aceptar = async (u, si = true) => u.manda('RESPONDER', { id: (await u.recibe('PROPUESTA')).id, si });
    const primeros = clientes.slice(0, 4);
    for (const u of primeros) { buscar(u, 'PAREJAS'); await u.recibe('COLA'); }
    await Promise.all(primeros.slice(1).map(u => u.recibe('PROPUESTA')));
    await aceptar(a, false);
    for (const u of primeros) { await u.recibe('LIBRE'); await u.recibe('COLA'); }
    buscar(clientes[4], 'PAREJAS');
    const propuestas = await Promise.all(clientes.slice(1).map(u => u.recibe('PROPUESTA')));
    exige(propuestas.every(p => p.id === propuestas[0].id && p.jugadores.length === 3 &&
      p.jugadores.every(j => j.alias !== 'Ana')), 'PAREJAS reúne a los cuatro compatibles tras un rechazo');
    a.manda('CANCELAR');
    b.manda('CANCELAR');
    await Promise.all(clientes.map(u => u.recibe('LIBRE')));
    buscar(a); buscar(b);
    await b.recibe('PROPUESTA');
    await aceptar(a, false);
    await Promise.all([a,b].map(u => u.recibe('LIBRE')));
    buscar(c);
    exige((await c.recibe('PROPUESTA')).jugadores[0].alias === 'Ana', 'buscar otro cambia de compañero');
    await a.recibe('PROPUESTA');
    c.ws.close();
    await a.recibe('LIBRE');
    b.manda('CANCELAR');
    await b.recibe('LIBRE');
    const codigo = (await pide('GET', '/yo', tb)).codigo;
    const v = await pide('POST', '/vinculos', ta, { codigo });
    a.manda('INVITAR', { vinculo: v.id, tipo: 'DUO' });
    exige((await a.recibe('ERROR')).codigo === 'PROHIBIDO', 'amistad pendiente no autoriza');
    await pide('PATCH', '/vinculos/' + v.id, tb, { estado: 'ACEPTADO' });
    b.manda('ACTUALIZAR', { vinculo: v.id });
    exige((await a.recibe('PRESENCIA')).amigos.includes(v.id), 'presencia mutua');
    a.manda('INVITAR',{vinculo:v.id,tipo:'PAREJAS'});
    await a.recibe('PROPUESTA');
    await aceptar(b);
    await Promise.all([a,b].map(u=>u.recibe('COLA')));
    buscar(d,'PAREJAS');buscar(clientes[4],'PAREJAS');
    const reto=await a.recibe('PROPUESTA');
    exige(reto.jugadores[0].alias==='Beto'&&reto.jugadores.length===3,'los amigos buscan otro equipo juntos');
    a.manda('CANCELAR');
    await Promise.all([a,b,d,clientes[4]].map(u=>u.recibe('LIBRE')));
    await b.recibe('PROPUESTA');await b.recibe('PROPUESTA');
    a.manda('INVITAR', { vinculo: v.id, tipo: 'DUO' });
    await aceptar(b);
    const sala = (await a.recibe('UNIR')).sala;
    exige(sala === (await b.recibe('UNIR')).sala, 'invitación directa aceptada');
    exige((await pide('POST', '/salas/amistades', tc, { sala, alias: 'Ana' })).http === 403, 'tercero ajeno rechazado');
    for (const u of clientes) u.ws.close();
    for (const tipo of ['DUO','VERSUS','PAREJAS']) {
      const grupo = tokens.slice(0, tipo === 'PAREJAS' ? 4 : 2);
      const lista = await Promise.all(grupo.map(token => new Promise((resolve, reject) => {
        const ws = new WebSocket(`ws://127.0.0.1:${puerto}/api/v1/juego`);
        const tiempo = setTimeout(() => reject(Error('Sin encuentro ' + tipo)), 7000);
        const envia = d => ws.send(JSON.stringify(d));
        ws.on('open', () => envia({ t: 'SOCIAL', token }));
        let buscando = false;
        ws.on('message', b => {
          const m = JSON.parse(b);
          if (m.t === 'PRESENCIA' && !buscando) { buscando = true; envia({ t: 'BUSCAR', tipo }); }
          if (m.t === 'PROPUESTA' && !m.aceptada) envia({ t: 'RESPONDER', id: m.id, si: true });
          if (m.t === 'UNIR') { clearTimeout(tiempo); ws.close(); resolve(m.sala); }
          if (m.t === 'ERROR') reject(Error(m.mensaje));
        });
      })));
      exige(new Set(lista).size === 1, tipo + ' comparte sala');
      const L = grupo.map(t => aparato(t, lista[0]));
      await hasta(() => L.every(x => x.sala));
      L.forEach(x => x.manda({ t: 'LISTO', si: true }));
      exige(await hasta(() => L.every(x => x.partida)), tipo + ' arranca en todos los aparatos');
      if (tipo !== 'DUO') {
        for (const u of L.slice(1)) u.manda({ t:'ANTICIPAR', ronda:0 });
        exige(await hasta(()=>L[0].rival?.votos===L.length-1 && L[0].rival.falta>0,3000),tipo+' espera todos los votos');
        L[0].manda({t:'ANTICIPAR',ronda:0});
        exige(await hasta(()=>L.every(x=>x.partida.est.oleada===1),3000),tipo+' adelanta por unanimidad');
      }
      if (grupo.length === 4) exige((await pide('POST', '/salas/amistades', ta, { sala: lista[0], alias: 'Caro' })).estado === 'PENDIENTE', 'amistad entre participantes');
      L.forEach(x => x.corta());
    }
  } else if (PARTE === 'parejas') {
    const tokens = [ta, tb, tc, await alta('Diego')];
    const sala = await pide('POST', '/salas', ta, { modo: 'VERSUS', parejas: true, nivel: 5 });
    const unir = token => pide('POST', '/salas/' + sala.codigo + '/ingresos', token);
    const entradas = await Promise.all(tokens.slice(1).map(unir));
    exige(entradas.every(r => r.http < 300), 'tres ingresos simultáneos');
    const nombres = ['Ana', 'Beto', 'Caro', 'Diego'];
    const porNombre = new Map(nombres.map((nombre, i) => [nombre, tokens[i]]));
    const completa = entradas.find(r => r.miembros?.length === 4);
    tokens.splice(0, tokens.length, ...completa.miembros.map(m => porNombre.get(m.alias)));
    exige((await unir(await alta('Elena'))).http === 409, 'no cabe un quinto jugador');
    let L = tokens.map(t => aparato(t, sala.id));
    await hasta(() => L.every(a => a.sala?.miembros.length === 4));
    L[1].manda({ t: 'ALIADO', puesto: 2 });
    await dormir(150);
    exige(L[0].sala.aliado === 1, 'solo el anfitrión elige compañero');
    L[0].manda({ t: 'ALIADO', puesto: 3 });
    await hasta(() => L.every(a => a.sala?.aliado === 3));
    const listo = a => a.manda({ t: 'LISTO', si: true });
    L.slice(0, 3).forEach(listo);
    await dormir(200);
    exige(!L[0].partida, 'espera al cuarto');
    listo(L[3]);
    await hasta(() => L.every(a => a.rival));
    exige(L.every(a => a.partida.capturar().crea.escenario.refuerzoParejas === 1), 'ambas islas aplican el refuerzo por estrella');
    exige(L.map(a => a.empieza.soy).join() === '0,0,1,1', 'dos héroes por isla');
    L[3].ordena('MUEVE', 16, 0);
    await dormir(2400);
    exige(L.map(a => a.partida.mandos[1].x).join() === '1,0,0,1' && L.every(a => !a.malas), 'órdenes privadas y sincronizadas');
    await s.cerrar({ base: false }); s = await abrir(); puerto = await s.abrir(0, '127.0.0.1');
    L = tokens.map(t => aparato(t, sala.id));
    await hasta(() => L.every(a => a.rival));
    exige(L.every(a => a.sala.aliado === 3) && L[3].empieza.soy === 1, 'reinicio con equipos intactos');
    L[2].corta();
    await hasta(() => L[0].fin && L[1].fin && L[3].fin);
    exige(L[0].fin?.gana === 'TU' && L[3].fin?.gana === 'TU' && L[1].fin?.gana === 'RIVAL', 'resultado por equipo tras abandono');
  } else if (PARTE === 'duo') { const S1 = await pide('POST', '/salas', ta, { modo: 'DUO' }); await pide('POST', `/salas/${S1.codigo}/ingresos`, tb);
  const intruso = aparato(tc, S1.id); await hasta(() => intruso.cerrado); exige(intruso.errores[0]?.codigo === 'PROHIBIDO', 'quien no está en la sala no entra al canal'); let a = aparato(ta, S1.id), b = aparato(tb, S1.id, 60); await hasta(() => a.sala?.miembros.every((m) => m.aqui) && b.sala); a.manda({ t: 'LISTO', si: true }); await dormir(150); exige(!a.partida, 'no empieza hasta que los dos dicen que sí'); b.manda({ t: 'LISTO', si: true }); await hasta(() => a.partida && b.partida); exige(a.partida?.jugadores.length === 2 && a.empieza.soy === 0 && b.empieza.soy === 1, 'empieza a dos: uno es Chispa y la otra Iria');
  a.ordena('MUEVE', 16, 0); b.ordena('MUEVE', -16, 0); b.ordena('PULSO'); a.ordena('LANZA'); a.ordena('PRISA', 30); await dormir(1200); exige(a.errores.length === 2, 'las órdenes de sistema o que cambian las condiciones se rechazan'); const v = () => s.vivas.ver(S1.id), juntos = async () => { const de = Math.max(a.partida.est.paso, b.partida.est.paso) + 1, comun = () => Object.keys(a.log).filter((k) => +k >= de && b.log[k] != null); await hasta(() => comun().length > 4, 5000); const L = comun(); return L.length > 4 && L.every((k) => a.log[k] === b.log[k]); }; exige(a.partida.mandos[1].x === -1 && await juntos(), 'los dos ven lo mismo, aunque uno vaya con retraso');
  // compra a la vez en el mismo círculo
  const J = v().juego.islas[0]; exige(J.registro.some((f) => f[2] === 1 && f[3] === 'PULSO'), 'el servicio pone cada orden en su paso'); b.revuelve(); await hasta(() => b.malas > 0, 13000); await dormir(400); exige(b.malas > 0, 'si un aparato se descuadra, se nota'); exige(await juntos(), 'y se corrige solo');
  a.manda({ t: 'PAUSA', si: true }); await hasta(() => a.sala.pausa); const q0 = v().juego.islas[0].est.paso; await dormir(300); exige(v().juego.islas[0].est.paso === q0, 'uno pausa y se para para los dos'); a.manda({ t: 'PAUSA', si: false }); await hasta(() => !a.sala.pausa);
  b.corta(); await hasta(() => a.sala.miembros[1].aqui === false); const q1 = v().juego.islas[0].est.paso; await dormir(300); exige(v().juego.islas[0].est.paso - q1 < 3, 'si uno se cae, la partida lo espera'); b = aparato(tb, S1.id); await hasta(() => b.partida); await dormir(300); exige(await juntos() && v().juego.islas[0].est.paso > q1, 'al volver sigue donde estaba');
  // reinicio del servicio a media partida
  const antes = v().juego.islas[0].est.paso, id = v().juego.id; await s.cerrar({ base: false }); s = await abrir(); puerto = await s.abrir(0, '127.0.0.1'); a = aparato(ta, S1.id); b = aparato(tb, S1.id); await hasta(() => a.partida && b.partida); exige(v()?.juego?.id === id && a.partida?.est.paso >= antes, 'tras reiniciar el servicio, la partida sigue'); await dormir(400); exige(await juntos(), 'y los dos siguen iguales');
  // el final: se acelera poniendo el refugio a punto de caer en la partida del servicio y volviendo a mandar la captura
  const K = v().juego; K.islas[0].castillo.hp = 1; K.islas[0].est.estrella.escudo = 0; a.manda({ t: 'PIDE' }); b.manda({ t: 'PIDE' }); await dormir(200); K.islas[0].ordenar('ADELANTA', [], 0); const cae = setInterval(() => { const p = K.islas[0]; if (p.est.fase === 'OLEADA') { p.castillo.hp = Math.min(p.castillo.hp, 1); p.est.estrella.escudo = 0; for (const m of p.enemigos) if (m.estado === 'MARCHA') { m.hp = 1e5; m.s = Math.max(m.s, p.largo[m.ruta] - 2); } } }, 100); await hasta(() => a.fin && b.fin, 45000); clearInterval(cae); exige(a.fin?.gana === 'RIVAL' && a.fin.partida === b.fin?.partida, 'los dos reciben el mismo final'); const n = await bd.q('SELECT count(*) AS n FROM resultado'); exige(Number(n[0].n) === 1, 'el resultado se guarda una sola vez'); await hasta(() => !a.sala.jugando); exige(a.sala.estado !== 'CERRADA' && !a.sala.jugando, 'la sala queda lista para otra');
  } else if (PARTE === 'pase') {
  // la estrella por la red: cortes en pleno vuelo, abandono, vuelta y el final del jefe
  const S1 = await pide('POST', '/salas', ta, { modo: 'DUO' }); await pide('POST', `/salas/${S1.codigo}/ingresos`, tb); let a = aparato(ta, S1.id), b = aparato(tb, S1.id, 40); await hasta(() => a.sala?.miembros.every((m) => m.aqui) && b.sala); a.manda({ t: 'LISTO', si: true }); b.manda({ t: 'LISTO', si: true }); await hasta(() => a.partida && b.partida); const V = () => s.vivas.ver(S1.id), I = () => V().juego.islas[0], juntos = async () => { const de = Math.max(a.partida.est.paso, b.partida.est.paso) + 1, comun = () => Object.keys(a.log).filter((k) => +k >= de && b.log[k] != null); await hasta(() => comun().length > 4, 6000); const L = comun(); return L.length > 4 && L.every((k) => a.log[k] === b.log[k]); };
  /** Coloca la partida del servicio y manda la captura a los dos. */ const monta = async (f) => { f(I()); a.manda({ t: 'PIDE' }); b.manda({ t: 'PIDE' }); await dormir(250); }, separa = (p, n) => { const L = []; for (let x = -14; x <= 14; x++) for (let z = -8; z <= 12; z++) if (Math.hypot(x - p.castillo.x, z - p.castillo.z) > 5 && p.pads.every((q) => Math.min(Math.hypot(q.x - x, q.z - z), Math.hypot(q.ex - x, q.ez - z)) > 3.2)) L.push({ x, z }); const [u, w] = L.flatMap((c) => L.filter((d) => { const l = Math.hypot(c.x - d.x, c.z - d.z); return l > 8 && l < 10; }).map((d) => [c, d]))[0]; Object.assign(p.jugadores[0], u); Object.assign(p.jugadores[1], w); Object.assign(p.est.estrella, { en: 'HEROE', j: n }); }, tiene = (p) => p.est.estrella;
  await monta((p) => { p.castillo.hp = p.castillo.maxHp = 1e6; separa(p, 0); }); a.ordena('ESTRELLA'); exige(await hasta(() => tiene(a.partida).en === 'HEROE' && tiene(a.partida).j === 1 && tiene(b.partida).j === 1, 5000), 'la estrella pasa de uno a otro por la red'); exige(await juntos(), 'y los dos la ven en el mismo sitio');
  await monta((p) => separa(p, 1)); b.ordena('ESTRELLA'); await hasta(() => tiene(I()).en === 'VUELO', 3000); a.corta(); await hasta(() => V().miembros.some((m) => !m.ws), 3000); const e0 = JSON.stringify(tiene(I())), paso = I().est.paso; await dormir(400); exige(I().est.paso - paso < 3, 'si quien la recibe se corta en pleno pase, todo espera'); a = aparato(ta, S1.id); await hasta(() => a.partida); exige(await hasta(() => tiene(I()).en === 'HEROE' && tiene(I()).j === 0, 6000), `al volver, el pase termina (estaba ${JSON.parse(e0).en})`); exige(await juntos(), 'y los dos siguen iguales');
  b.ordena('SENAL', 1); exige(!b.errores.length, 'las señales rápidas pasan'); const o = I().est.oro; await monta((p) => { p.jugadores[1].oro = 30; }); b.ordena('DA', 9999); exige(await hasta(() => I().jugadores[1].oro < 1, 4000), 'pedir dar más de lo que se tiene solo da lo que hay'); void o;
  // se va para no volver, con la estrella encima
  await monta((p) => separa(p, 1)); b.corta(); exige(await hasta(() => a.solo, 12000), 'si no vuelve a tiempo, se sigue sin él'); exige(await hasta(() => tiene(I()).en !== 'HEROE' || tiene(I()).j === 0, 3000), 'y la estrella que llevaba queda libre'); b = aparato(tb, S1.id); await hasta(() => b.partida); exige(await hasta(() => !I().jugadores[1].ausente, 4000) && await juntos(), 'si vuelve más tarde, entra en la misma partida');
  // último jefe: el otro se corta justo cuando cae
  await monta((p) => { p.est.oleada = p.plan.length - 1; p.est.fase = 'ESPERA'; p.est.cartas = null; p.est.reloj = 0.2; }); const jefe = await hasta(() => I().est.oleada >= I().plan.length && I().enemigos.length, 9000); exige(jefe, 'empieza la última oleada'); b.corta(); await hasta(() => V()?.miembros.some((m) => !m.ws)); const mata = setInterval(() => { const J = V()?.juego; if (!J) return; const p = J.islas[0]; for (const m of p.enemigos) if (m.estado !== 'MUERE') m.hp = 0.01; p.jugadores.forEach((j) => { j.pulso = 0; }); const m = p.enemigos.find((q) => q.estado !== 'MUERE'); if (m) { Object.assign(p.jugadores[0], { x: m.x, z: m.z }); p.ordenar('PULSO', [], 0); } }, 60);
  await dormir(500); b = aparato(tb, S1.id); await hasta(() => b.partida); exige(await hasta(() => a.fin && b.fin, 60000), 'vuelve al final del jefe y los dos reciben el resultado'); clearInterval(mata); exige(a.fin?.partida === b.fin?.partida && a.fin?.gana === 'TU' && b.fin?.gana === 'TU', 'el mismo para los dos: victoria'); const R = await bd.q('SELECT count(*) AS n FROM resultado'), E = await bd.q('SELECT count(*) AS n FROM progreso'); exige(Number(R[0].n) === 1, 'acreditado una sola vez'); exige(Number(E[0].n) === 0 && /se fue/.test(a.fin?.marca.libre || ''), 'y como hubo un abandono, no cuenta para las tablas ni da estrellas');
  } else {
  // versus: dos islas, sabotaje y abandono
  const S2 = await pide('POST', '/salas', ta, { modo: 'VERSUS', nivel: 5, clasificatoria: true }); await pide('POST', `/salas/${S2.codigo}/ingresos`, tc); const c = aparato(ta, S2.id), d = aparato(tc, S2.id, 40); await hasta(() => c.sala?.miembros.every((m) => m.aqui) && d.sala); c.manda({ t: 'LISTO', si: true }); d.manda({ t: 'LISTO', si: true }); await hasta(() => c.partida && d.partida && c.rival); const w = () => s.vivas.ver(S2.id).juego; exige(c.partida.semilla === d.partida.semilla && c.rival.rival.vida === 1 && c.rival.falta > 0, 'versus: cada uno en su isla, con resumen del rival y cuenta atrás'); await hasta(() => c.partida.est.oleada === 1 && d.partida.est.oleada === 1, 30000); exige(c.partida.est.fase === 'OLEADA' && c.rondas.some((r) => r.que === 'EMPIEZA_RONDA'), 'la ronda empieza en las dos');
  w().islas[0].est.oro += 500; c.manda({ t: 'PIDE' }); await dormir(200); c.ordena('ENVIA', 0); await hasta(() => d.partida.est.vs.llegan.length, 4000); exige(d.partida.est.vs.llegan.length === 1 && d.rondas.some((r) => r.que === 'ENVIO' && r.de === 'RIVAL'), 'un sabotaje llega a la otra isla y se anuncia'); d.corta(); await hasta(() => c.fin, 40000); exige(c.fin?.gana === 'TU' && c.fin.motivo === 'ABANDONO', 'si el rival se va y no vuelve, gana quien se queda'); await hasta(() => !c.sala.jugando); const r = await pide('GET', '/clasificaciones/versus', ta); exige(r.filas?.[0]?.quien.alias === 'Ana' && r.filas[0].ganadas === 1 && r.filas.length === 2, 'la clasificatoria cuenta una vez');
  const mundo=await pide('GET','/mundo',ta);
  exige(mundo.perfiles.find(p=>p.mio).elo===1016&&mundo.perfiles.find(p=>p.alias==='Caro').elo===984,'Elo recíproco al cerrar una sola vez'); const rep = await pide('GET', `/partidas/${c.fin.partida}/repeticion`, ta); exige(rep.repeticiones?.length === 2, 'quedan las dos islas para volver a verlas');
  }
  exige(!errores.length, 'sin fallos internos'); if (errores.length) console.log(errores.slice(0, 4).join('\n').slice(0, 2500));
} catch (e) { console.log('  MAL   ERROR', e.stack, errores.slice(0, 3).join('\n').slice(0, 1500)); mal++; } finally { await s.cerrar().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(mal ? `\n${mal} FALLOS` : '\nTodo correcto'); process.exit(mal ? 1 : 0);
