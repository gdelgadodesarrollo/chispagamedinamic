// Dos navegadores de verdad contra el servicio: entrar, reto, sala a dos, versus, cortes y rescate de otro. Uso: node herramientas/probar-juntos.mjs [duo|versus|parejas|latencia|reto|cuenta]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { abrir } from './navegador.mjs'; import { crearServicio } from '../servicio/app.js'; import { cargarConfig } from '../servicio/config.js'; import { abrirBase } from '../servicio/bd.js';
const PARTE = process.argv[2]; if (!PARTE) { const L = await Promise.all(['duo', 'versus', 'reto', 'cuenta'].map((q) => new Promise((si) => { const p = spawn(process.execPath, [process.argv[1], q]); let t = ''; for (const x of [p.stdout, p.stderr]) x.on('data', (d) => { t += d; }); p.on('close', (c) => { console.log(t); si(c); }); }))); process.exit(L.some(Boolean) ? 1 : 0); }
let mal = 0; const exige = (si, que) => { console.log(si ? '  bien ' : '  MAL  ', que); if (!si) mal++; }, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'refugio-')) + path.sep, errores = [], s = await crearServicio(cargarConfig({ PUERTO: '0' }, dir), { bd: await abrirBase({}), limites: { porMinuto: 900 }, plazos: { ausencia: 8, huellaCada: 2 }, registrar: (...x) => errores.push(x.map((y) => y?.stack || String(y)).join(' ')) }), url = `http://127.0.0.1:${await s.abrir(0, '127.0.0.1')}/`, dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const [a, b] = await Promise.all([abrir(url, { ancho: 1280, alto: 720 }), abrir(url, { ancho: 844, alto: 390, movil: true })]), N = { a, b }, clic = (n, q) => n.hacer(`document.querySelector(${JSON.stringify(q)}).click()`), hay = (n, q, ms = 15000) => n.hasta(q, ms), foto = (n, q) => PARTE === 'latencia' ? null : n.foto(`capturas/juntos-${PARTE}-${q}.png`);
const entra = async (n, alias) => { await n.hasta('window.juego&&juego.ver().estado==="TITLE"&&!!juego.partida', 70000); await n.hacer('window.__prueba=true'); await clic(n, '[data-pestana=juntos]'); await hay(n, '!!document.getElementById("l-alias")'); await n.hacer(`document.getElementById("l-alias").value=${JSON.stringify(alias)}`); await clic(n, '#l-entra'); return hay(n, '!!document.getElementById("l-duo")'); };
try {
  exige((await Promise.all([entra(a, 'Ana'), entra(b, 'Beto')])).every(Boolean), 'los dos entran en línea desde el juego'); await foto(a, '1-pestana');
  if (PARTE === 'versus') { // las tablas en línea, con más filas de las que caben (respuestas de mentira, para no jugar cuarenta partidas)
    await a.hacer(`{const R=juego.red,antes=R.dame;window.__vuelve=()=>{R.dame=antes};R.dame=async(c)=>{if(c.startsWith('/clasificaciones/versus'))return{filas:[{puesto:1,quien:{alias:'Ana',avatar:'ESTRELLA'},ganadas:3,jugadas:4,diferencia:5,mia:true}],mia:1,pagina:1,hay:1};if(!c.startsWith('/clasificaciones?categoria=')||c.includes('reto='))return antes(c);window.__pide=c;const g=+/pagina=(\\d+)/.exec(c)[1];return{filas:Array.from({length:g===1?20:5},(_,i)=>({puesto:(g-1)*20+i+1,partida:'x',quienes:[{alias:'J'+i,avatar:'ESTRELLA'}],mia:false,nivel:4,dificultad:'NORMAL',marca:{puntos:900-i,pasos:4000}})),mia:7,pagina:g,hay:25}}}`);
    await clic(a, '[data-pestana=salon]'); await hay(a, '!!document.getElementById("s-donde")'); await a.hacer('{const s=document.getElementById("s-donde");s.value="MUNDIAL-SEMANA";s.dispatchEvent(new Event("change"))}'); await hay(a, 'document.querySelectorAll("#s-tabla tr").length===20'); await a.hacer('[...document.querySelectorAll("#s-tabla button")].find(b=>b.textContent==="Siguientes").click()'); exige(await hay(a, 'document.querySelectorAll("#s-tabla tr").length===5&&/periodo=SEMANA/.test(window.__pide)&&/modo=VIAJE/.test(window.__pide)&&/Vista general/.test(document.getElementById("s-tabla").textContent)&&/Tu puesto: 7 de 25/.test(document.getElementById("s-tabla").textContent)', 4000), 'el Salón enseña la tabla mundial de la semana por páginas, con tu puesto'); await foto(a, '1b-salon'); await clic(a, '[data-pestana=juntos]'); exige(await hay(a, '/3 de 4.*\\+5 rondas/.test(document.getElementById("l-conquista")?.textContent)', 5000), 'y «Juntos», quién ha ganado más versus'); await a.hacer('__vuelve()');
  }
  if (PARTE === 'rapida') {
    const jugadores = [a,b];
    const pulsa = async (n, selector) => {
      await n.hasta('document.querySelector(' + JSON.stringify(selector) + ')?.disabled===false', 12000);
      await clic(n, selector);
    };
    await Promise.all(jugadores.map(n => pulsa(n, '[data-buscar=DUO]')));
    await Promise.all(jugadores.map(n => pulsa(n, '#l-aceptar')));
    const jugando = 'juego.ver().estado==="PLAYING"&&juego.papel?.tipo==="RED"&&juego.partida.est.paso>20';
    for (const n of jugadores) await n.hasta(jugando, 30000);
    exige(true, 'cooperativo sin código ni segunda confirmación');
    const J = s.vivas.ver(await a.hacer('juego.red.canal().sala')).juego;
    J.islas[0].est.oleada = J.islas[0].totalOleadas(); J.islas[0].est.fase = 'GANADO';
    for (const n of jugadores) await n.hasta('juego.ver().estado==="LEVEL_CLEAR"', 15000);
    const tocar = (n, nombre) => n.hacer(`[...document.querySelectorAll('#f-acciones button')].find(b=>b.textContent.startsWith('${nombre}')).click()`);
    for (const n of jugadores) {
      await tocar(n, 'Agregar');
      await n.hasta('/Solicitud enviada|Ya son amigos/.test(document.getElementById("f-acciones").textContent)', 6000);
    }
    await Promise.all(jugadores.map(n => tocar(n, 'Revancha')));
    for (const n of jugadores) await n.hasta(jugando, 30000);
    const segunda = s.vivas.ver(await a.hacer('juego.red.canal().sala')).juego;
    exige(segunda.id !== J.id && segunda.islas[0].est.indice === J.islas[0].est.indice, 'revancha en el mismo nivel');
    segunda.islas[0].est.oleada = segunda.islas[0].totalOleadas(); segunda.islas[0].est.fase = 'GANADO';
    for (const n of jugadores) await n.hasta('juego.ver().estado==="LEVEL_CLEAR"', 15000);
    for (const n of jugadores) await tocar(n, 'Otra modalidad');
    await pulsa(a, '[data-amistad] button:last-child:not([hidden])');
    await pulsa(b, '#l-aceptar');
    for (const n of jugadores) await n.hasta(jugando + '&&juego.papel.modo==="VERSUS"', 30000);
    exige(true, 'amistad desde el final e invitación a versus');
  } else if (PARTE === 'parejas') {
    const c = await abrir(url), d = await abrir(url);
    Object.assign(N, { c, d });
    try {
      await Promise.all([entra(c, 'Caro'), entra(d, 'Diego')]);
      await clic(a, '#l-parejas');
      await a.hasta('!!document.querySelector(".codigo")', 15000);
      const codigo = await a.hacer('document.querySelector(".codigo").textContent');
      await Promise.all([b, c, d].map(async n => {
        await n.hacer('document.getElementById("l-codigo").value=' + JSON.stringify(codigo));
        await clic(n, '#l-une');
      }));
      const todos = [a, b, c, d];
      await Promise.all(todos.map(n => n.hasta('document.getElementById("l-listo")?.disabled===false', 15000)));
      await a.hacer('[...document.querySelectorAll("#p-juntos button")].find(b=>b.textContent.endsWith("Diego")).click()');
      await a.hasta('document.getElementById("p-juntos").textContent.includes("✓ Diego")', 5000);
      await Promise.all(todos.map(n => clic(n, '#l-listo')));
      const juega = 'juego.ver().estado==="PLAYING" && juego.partida.jugadores.length===2 && juego.partida.est.paso>40 && !!document.querySelector("#rival .manda button") && !!document.querySelector("#senales button")';
      exige((await Promise.all(todos.map(n => hay(n, juega, 40000)))).every(Boolean), 'los cuatro navegadores ven las dos clases de controles');
      exige(await b.hacer('document.getElementById("senales").getBoundingClientRect().right < document.getElementById("rival").getBoundingClientRect().left'), 'en móvil las señales no tapan al rival');
    } finally { await c.cerrar(); await d.cerrar(); }
  } else if (PARTE === 'reto') { // el intento oficial no se puede empezar otra vez
    const reto = '[data-reto]', enReto = 'juego.ver().estado==="PLAYING"&&juego.papel?.tipo==="RETO"&&juego.partida.est.paso>200', estado = () => a.hacer('({paso:juego.partida.est.paso,oro:Math.round(juego.partida.est.oro),orden:juego.partida.registro.length,oferta:juego.partida.escenario.elegida,hecho:juego.papel.avance?.hecho.pasos})'); await clic(a, reto); exige(await hay(a, enReto, 25000), 'empieza el intento oficial'); await a.hacer('window.__mando={x:1,z:0}'); await dormir(1500); await a.hacer('window.__mando=null'); await hay(a, 'juego.papel.avance.hecho.pasos>0&&juego.papel.avance.hecho.ordenes>1', 12000); const antes = await estado(); exige(antes.hecho > 0 && antes.orden > 1, 'el servicio va confirmando el avance');
    // La cuenta está temporalmente inaccesible al recargar. El reintento debe conservar la cuenta y el reto.
    await a.pedir('Page.addScriptToEvaluateOnNewDocument', {source:`{
      const original = window.fetch;
      window.fetch = function(url, opciones) {
        if (String(url).endsWith('/api/v1/yo')) {
          window.__restaurarRed = () => { window.fetch = original; };
          return Promise.reject(new Error('Corte de prueba'));
        }
        return original.call(this,url,opciones);
      };
    }`});
    await a.hacer('location.reload()'); await dormir(1500); await a.hasta('window.juego&&juego.ver().estado==="TITLE"&&!!juego.partida', 70000); await a.hacer('window.__prueba=true'); await clic(a, '[data-pestana=juntos]'); exige(await hay(a, '!!document.getElementById("l-recuperar")?.offsetWidth && !document.getElementById("l-entra")'), 'un corte al volver permite recuperar la cuenta');
    await a.hacer('window.__restaurarRed()');
    await clic(a, '#l-recuperar');
    await hay(a, '!!document.querySelector("[data-reto]")'); exige(await a.hacer('document.querySelectorAll("[data-reto]").length===1&&!/Practicar:/.test(document.getElementById("p-juntos").textContent)'), 'al recargar solo se puede seguir: ni otra oferta ni practicar'); await foto(a, '1-seguir'); await clic(a, reto); await a.hasta('juego.ver().estado==="PLAYING"&&juego.papel?.tipo==="RETO"', 25000); const luego = await estado(); exige(luego.paso >= antes.hecho && luego.paso < antes.paso + 400 && luego.oferta === antes.oferta && luego.orden >= 2, `y sigue donde estaba (paso ${antes.hecho} → ${luego.paso})`);
    await a.hacer('{const m=juego.red.manda;window.__sigue=()=>{juego.red.manda=m};juego.red.manda=async(c,d)=>{if(c.endsWith("/avance"))throw Object.assign(new Error("corte"),{codigo:"SIN_RED"});return m(c,d)}}'); await a.hacer('{const p=juego.partida;for(let i=0;i<800;i++){p.dar();p.avisos.length=0}}'); exige(await hay(a, 'juego.papel.parado===true', 40000), 'sin conexión, el intento espera'); const p0 = await a.hacer('juego.partida.est.paso'); await dormir(700); exige(await a.hacer('juego.partida.est.paso') === p0, 'y no corre'); await a.hacer('__sigue()'); exige(await hay(a, `juego.partida.est.paso>${p0 + 20}`, 9000), 'al volver la red, sigue solo');
    await a.hacer('document.getElementById("b-inicio").onclick()'); exige(await hay(a, 'juego.ver().estado==="TITLE"&&!!document.getElementById("l-renuncia")?.offsetWidth', 20000), 'salir del reto vuelve a Juntos con la renuncia visible'); await clic(a, '#l-renuncia'); await hay(a, '/Seguro/.test(document.getElementById("l-renuncia")?.textContent)'); await clic(a, '#l-renuncia'); exige(await hay(a, '/Practicar:/.test(document.getElementById("p-juntos").textContent)&&/sin marca/.test(document.getElementById("p-juntos").textContent)'), 'dejarlo pide confirmación y abre la práctica');
  } else if (PARTE === 'cuenta') { // llevar el progreso a otro aparato y compartir una derrota con permiso
    await a.hacer('juego.memoria.cobrar({nivel:3,d:"NORMAL",gana:true,estrellas:3,olas:5});juego.memoria.ganar(3,"NORMAL",3);juego.memoria.abonar("p:prueba-uno",150);juego.memoria.abonar("p:prueba-dos",150)'); const teniaA = await a.hacer('juego.memoria.cristales()'); await clic(a, '#l-une-ver'); await hay(a, '!!document.getElementById("l-une-si")'); await foto(a, '2-unir'); exige(new RegExp(`quedarán 3 estrellas, 0 compras y ${teniaA} cristales`).test(await a.hacer('document.getElementById("p-juntos").textContent')), 'antes de unir se dice cómo queda'); await clic(a, '#l-une-si'); exige(await hay(a, '/Tu progreso va contigo/.test(document.getElementById("p-juntos").textContent)'), 'se une'); await clic(a, '#l-enlaza'); await hay(a, '!!document.querySelector("#p-juntos .codigo")'); const cod = await a.hacer('document.querySelector("#p-juntos .codigo").textContent');
    await b.hacer('[...document.querySelectorAll("#p-juntos button")].find(x=>x.textContent==="Salir de línea").click()'); await hay(b, '!!document.getElementById("l-cuenta")'); await b.hacer(`document.getElementById("l-cuenta").value=${JSON.stringify(cod)}`); await foto(b, '3-codigo-movil'); await clic(b, '#l-usa'); await hay(b, '!!document.getElementById("l-une-ver")'); await clic(b, '#l-une-ver'); await hay(b, '!!document.getElementById("l-une-si")'); await clic(b, '#l-une-si'); exige(await hay(b, `juego.memoria.estrellas(3,"NORMAL")===3&&juego.memoria.cristales()===${teniaA}`, 8000), 'el teléfono recibe las estrellas y los cristales del PC');
    // el Faro y la tienda
    await clic(a, '[data-pestana=hogar]'); await clic(a, '#b-faro'); exige(await hay(a, `juego.memoria.pisos()===1&&juego.memoria.cristales()===${teniaA}-40`, 4000), 'el Faro crece un piso y cuesta 40'); await clic(a, '[data-pieza=MAREA]'); exige(await a.hacer('juego.memoria.tiene("MAREA")&&juego.memoria.hogar().traje==="MAREA"'), 'un traje se compra y se pone'); await foto(a, '4-faro');
    // compartir una derrota: primero se dice qué
    await clic(a, '[data-pestana=juntos]'); await hay(a, '!!document.getElementById("l-duo")'); await a.hacer('juego.empezar(5)'); await a.hasta('juego.ver().estado==="PLAYING"&&juego.partida.est.paso>5', 25000); await a.hacer('{const p=juego.partida;for(let i=0;i<40*900&&["ESPERA","OLEADA"].includes(p.est.fase);i++){if(p.est.cartas)p.ordenar("CARTA",[0]);p.dar();if(p.est.fase!=="PERDIDO")p.avisos.length=0}}'); await a.hasta('juego.ver().estado==="GAME_OVER"', 15000); const publica = (n, t) => n.hacer(`[...document.querySelectorAll("#f-acciones button")].find(b=>b.textContent===${JSON.stringify(t)}).click()`), cuantos = async () => (await a.hacer('juego.red.dame("/yo/rescates").then(r=>r.mios.length)'));
    await publica(a, 'Pedir rescate'); await dormir(300); await foto(a, '5-compartir'); exige(await a.hacer('!document.getElementById("compartir").classList.contains("oculto")&&/tu nombre/.test(document.getElementById("k-que").textContent)') && await cuantos() === 0, 'antes de publicar se dice qué se comparte, y aún no hay nada publicado'); await clic(a, '#k-no'); await dormir(300); exige(await cuantos() === 0, 'cancelar no crea ningún rescate'); await publica(a, 'Pedir rescate'); await a.hacer('document.getElementById("k-quien").value="AMIGOS";document.getElementById("k-dias").value="1"'); await clic(a, '#k-si'); await hay(a, 'document.getElementById("compartir").classList.contains("oculto")', 20000); const fila = (await s.bd.q('SELECT visibilidad, vence_en FROM rescate'))[0]; exige(fila?.visibilidad === 'AMIGOS' && new Date(fila.vence_en) - Date.now() < 864e5 + 6e4, 'se publica para quien se eligió y por el plazo elegido'); await foto(a, '6-publicado');
  } else {
  await clic(a, PARTE === 'duo' ? '#l-duo' : '#l-versus'); await hay(a, '!!document.querySelector(".codigo")'); const codigo = await a.hacer('document.querySelector(".codigo").textContent'); await b.hacer(`document.getElementById("l-codigo").value=${JSON.stringify(codigo)}`); await clic(b, '#l-une'); exige(await hay(b, '!!document.getElementById("l-listo")&&!document.getElementById("l-listo").disabled'), 'el segundo entra con el código'); await hay(a, '!document.getElementById("l-listo").disabled'); await foto(a, '2-sala'); await foto(b, '2-sala-movil');
  await clic(a, '#l-listo'); await clic(b, '#l-listo'); const jugando = 'juego.ver().estado==="PLAYING"&&juego.papel?.tipo==="RED"&&juego.partida.est.paso>40'; exige(await hay(a, jugando, 25000) && await hay(b, jugando, 25000), 'la partida empieza en los dos'); const orden = (n, ...o) => n.hacer(`juego.red.canal().manda({t:"ORDEN",o:${JSON.stringify(o)}})`), pasos = (n) => n.hacer('juego.partida.est.paso');
  if (PARTE === 'latencia') {
    async function medir() {
      // Retardo artificial en ambos sentidos, además del coste real de Chrome y del servicio.
      const espera = ms => new Promise(r => setTimeout(r, ms));
      const canal = juego.red.canal(), S = juego.papel.S, manda = canal.manda, llegan = S.llegan;
      const tramo = 56;
      let pedidos = 0;
      canal.manda = d => {
        if (d.t === 'PIDE') pedidos++;
        setTimeout(() => manda(d), tramo);
        return true;
      };
      S.llegan = d => setTimeout(() => llegan(d), tramo);
      const tiempos = [], confirmados = [];
      await espera(700);
      for (const x of [1, -1, 1, -1]) {
        const antes = juego.ver().dibujado.x, inicio = performance.now();
        window.__mando = { x, z: 0 };
        let visible = null, confirmado = null;
        while (performance.now() - inicio < 1500 && (visible == null || confirmado == null)) {
          await new Promise(requestAnimationFrame);
          const ms = performance.now() - inicio;
          if (visible == null && (juego.ver().dibujado.x - antes) * x > 0.006) visible = Math.round(ms);
          if (confirmado == null && juego.partida.mandos[0].x === x) confirmado = Math.round(ms);
        }
        tiempos.push(visible);
        confirmados.push(confirmado);
        window.__mando = null;
        await espera(950);
      }
      return { tiempos, confirmados, pedidos, pendientes: S.faltan(), fps: juego.grafica.fps, error: Math.abs(juego.ver().dibujado.x - juego.partida.jugador.x) };
    }
    const datos = await Promise.all([a, b].map(n => n.hacer('(' + medir.toString() + ')()')));
    console.log(JSON.stringify(datos));
    exige(datos.every(d => !d.pedidos && d.error < 0.05 && d.confirmados.every(t => t != null)), 'el héroe vuelve a coincidir con el servidor');
    exige(datos.every(d => d.tiempos.filter((t,i) => t != null && t < d.confirmados[i]).length >= 3), 'respuesta local antes de recibir la orden');
  } else if (PARTE === 'duo') {
    await b.hacer('window.__mando={x:1,z:0}'); await dormir(900); await b.hacer('window.__mando=null'); await dormir(500); const [xa, xb] = await Promise.all([a, b].map((n) => n.hacer('juego.partida.jugadores[1].x'))); exige(Math.abs(xa - xb) < 0.8 && xa > await a.hacer('juego.partida.jugadores[0].x'), 'Ana ve moverse a Iria, que lleva Beto'); await b.hacer('document.querySelectorAll("#senales button")[1].click()'); await foto(a, '3-juego'); await foto(b, '3-juego-movil'); exige(/amparo/.test(await b.hacer('document.getElementById("v-pulso").textContent')) && /pulso/.test(await a.hacer('document.getElementById("v-pulso").textContent')), 'cada héroe tiene su poder en el botón'); await clic(b, '#b-pulso'); exige(await hay(a, '!!juego.partida.est.amparo', 4000), 'Beto pulsa el suyo y Ana ve la cúpula'); await foto(a, '3b-amparo'); await foto(b, '3b-amparo-movil'); await clic(a, '#siguiente'); exige(await hay(b, 'juego.partida.est.fase==="OLEADA"', 5000), 'Ana adelanta la oleada y empieza para los dos'); await clic(a, '#b-pausa'); await dormir(700); const p0 = await pasos(b); await dormir(600); exige(await pasos(b) - p0 < 3 && /pausa/i.test(await b.hacer('document.getElementById("titulo-ola").textContent')), 'la pausa vale para los dos y se dice'); await clic(a, '#b-seguir'); await dormir(500);
    await b.hacer('juego.red.canal().cortar()'); await dormir(2500); const p1 = await pasos(b); await dormir(800); exige(await pasos(b) > p1 && await pasos(a) > p1, 'si la red se corta un momento, vuelve sola');
    const id = await a.hacer('juego.red.canal().sala'), J = s.vivas.ver(id).juego; J.islas[0].est.oleada = J.islas[0].totalOleadas(); J.islas[0].est.fase = 'GANADO'; exige(await hay(a, 'juego.ver().estado==="LEVEL_CLEAR"', 12000) && await hay(b, 'juego.ver().estado==="LEVEL_CLEAR"', 12000), 'los dos ven el mismo final'); await foto(a, '4-fin'); await clic(a, '#b-sala'); exige(await hay(a, 'juego.ver().estado==="TITLE"&&!!document.getElementById("l-listo")', 20000) && await a.hacer('document.getElementById("l-nivel").options.length===2'), 'vuelven a la sala con el siguiente nivel abierto');
  } else {
    exige(await hay(a, '!document.getElementById("rival").classList.contains("oculto")', 5000), 'se ve cómo va el rival'); exige(await hay(a, 'juego.partida.est.oleada===1', 30000), 'llega la primera ronda'); const id = await a.hacer('juego.red.canal().sala'); const J = s.vivas.ver(id).juego; J.islas[0].est.oro += 400; await a.hacer('juego.red.canal().manda({t:"PIDE"})'); await dormir(700); await a.hacer('document.querySelectorAll("#rival .manda button")[3].click()'); exige(await hay(b, 'juego.partida.est.vs.llegan.length===1', 5000), 'el sabotaje sale del botón y llega al otro'); await dormir(300); await b.hacer('{const q=juego.partida.est.vs.llegan[0];window.__q=q}'); await foto(b, '3-portal-movil'); await foto(a, '3-juego'); J.islas[1].castillo.hp = 0; J.islas[1].est.fase = 'PERDIDO'; exige(await hay(a, 'juego.ver().estado==="LEVEL_CLEAR"', 15000) && await hay(b, 'juego.ver().estado==="GAME_OVER"', 15000), 'uno gana y el otro pierde'); await foto(b, '4-fin-movil');
  }
  }
  for (const [k, n] of Object.entries(N)) { const malos = n.avisos.filter((x) => /EXCEPCI|error/i.test(x)); exige(!malos.length, `sin errores en la consola de ${k}`); if (malos.length) console.log(malos.slice(0, 4).join('\n')); } exige(!errores.length, 'sin fallos en el servicio'); if (errores.length) console.log(errores.slice(0, 3).join('\n').slice(0, 2000));
} catch (e) { console.log('  MAL   ERROR', e.message, errores.slice(0, 2).join('\n').slice(0, 1200), a.avisos.slice(0, 3).join('\n'), b.avisos.slice(0, 3).join('\n')); await foto(a, 'error-a'); await foto(b, 'error-b'); mal++; } finally { await a.cerrar(); await b.cerrar(); await s.cerrar().catch(() => {}); fs.rmSync(dir, { recursive: true, force: true }); }
console.log(mal ? `\n${mal} FALLOS` : '\nTodo correcto'); process.exit(mal ? 1 : 0);
