import { TIPO } from './niveles.js';
import { semana } from './liga.js';
import { cuantizar } from './ordenes.js';
import { PRIMERO,TODOS } from './viaje.js';
import { crearPartida } from './nucleo.js';
import { crearPiloto } from '../herramientas/piloto.mjs';
import { pronosticar } from './escenarios.js';
import { grabar } from './repeticion.js';

export const DEMO=document.documentElement.dataset.edicion==='demo', LIMITE=DEMO?PRIMERO+5:TODOS.length;
const RETOS=['La última torre','Refugio en ruinas','Cacería de jefes','Estrella perdida'];
export const XP=100, MINIMO=20, UMBRAL=0.18;
export const local=papel=>papel?.tipo==='LOCAL';
const llave=m=>'refugio.expedicion.1.'+m.quien();
export function leer(m){
  const d={nivel:PRIMERO,chispa:0,iria:0,jefes:0,retos:0};
  try{return Object.assign(d,JSON.parse(localStorage.getItem(llave(m))))}catch{return d}
}
function guardar(m,d){try{localStorage.setItem(llave(m),JSON.stringify(d))}catch{document.getElementById('guia-local').textContent='Sin espacio para guardar'}}
export function acreditar(m,p,gana,modo){
  const d=leer(m), puntos=gana?40:Math.min(MINIMO,p.est.oleada*4);
  if(modo!=='rescate')d.chispa+=puntos;
  if(['rescate','duo'].includes(modo))d.iria+=puntos;
  const sumar=(k,n)=>{d[k]=(d[k]||0)+Math.max(0,Math.floor(n||0))};
  if(modo!=='rescate'){
    sumar('ataque',p.est.bajas);sumar('pulso',p.est.pulsos-(p.amparos||0));
    sumar('torres',p.pads.filter(a=>a.tipo===TIPO.TORRE&&a.nivel).length);
  }
  if(['rescate','duo'].includes(modo)){
    sumar('proteccion',p.amparos);sumar('reparacion',p.reparado);
    sumar('barreras',p.pads.filter(a=>a.tipo===TIPO.BARRERA&&a.nivel).length);
  }
  d.jefes+=p.jefesLocales||0;
  if(gana&&modo==='solo')d['nivel'+p.est.indice]=true;
  if(gana&&modo==='duo')d.nivel=Math.max(d.nivel,p.est.indice+1);
  if(gana&&modo==='semana'&&d.semana!==semana()){d.semana=semana();d.retos++}
  guardar(m,d);
}
export function crearLocal(m,modo,i){
  const d=leer(m), reto=modo==='semana'?semana()%RETOS.length:-1;
  const semilla=modo==='semana'?semana():Math.floor(Math.random()*1e6);
  const escenario=pronosticar(TODOS[i],{semilla}); escenario.elegida=escenario.oferta[0];
  const opciones={semilla,escenario,dificultad:'NORMAL'};
  const duo=modo==='duo', p=crearPartida(i,{...opciones,heroes:duo?['CHISPA','IRIA']:['CHISPA'],especial:{reto,
    foco:duo&&d.chispa>=XP&&d.foco,cura:duo&&d.iria>=XP&&d.cura}});
  const papel={tipo:'LOCAL',modo,duo,reto,origen:[p.jugador.x,p.jugador.z],paso:0};
  if(reto===1)p.castillo.hp*=0.45;
  if(reto===3)Object.assign(p.est.estrella,{en:'CAIDA',x:p.pads[0].x,z:p.pads[0].z,t:0});
  if(modo==='cpu'){
    const rival=crearPartida(i,opciones), piloto=crearPiloto('economía',semilla,i);
    papel.rivalLocal=rival;
    papel.antes=()=>{if(['ESPERA','OLEADA'].includes(rival.est.fase)){piloto(rival);rival.dar();rival.avisos.length=0}};
  }
  return {hecha:p,papel};
}
export function practicaRescate(){
  const p=crearPartida(PRIMERO+2,{semilla:11,dificultad:'PESADILLA'});
  while(['ESPERA','OLEADA'].includes(p.est.fase)&&p.est.paso<60000){
    if(p.est.cartas)p.ordenar('CARTA',[0]);
    p.dar();p.avisos.length=0;
  }
  return grabar(p);
}
export function guia(p,q){
  if(q.modo==='guia'){
    if(!q.paso&&Math.hypot(p.jugador.x-q.origen[0],p.jugador.z-q.origen[1])>1)q.paso++;
    if(q.paso===1&&p.est.construidos)q.paso++;
    if(q.paso===2&&p.est.pulsos)q.paso++;
    return ['1 / 4 · Camina con WASD, flechas o stick','2 / 4 · Quédate sobre una plataforma para construir','3 / 4 · Usa el pulso con E o A','4 / 4 · Defiende el refugio hasta la última oleada'][q.paso];
  }
  if(q.duo&&q.ramas&&p.jugadores[1].eligiendo>=0)return 'Iria · '+q.ramas(p.pads[p.jugadores[1].eligiendo]).map(([,r],i)=>['A','B','X','Y'][i]+' '+r.nombre).join(' · ');
  if(q.duo)return 'Iria · '+(q.conectado?'A campo protector · X habilidad · Y estrella · '+Math.ceil(p.jugadores[1].pulso)+' s':'Conecta un mando y pulsa A');
  if(q.rivalLocal)return 'Carrera contra la CPU · Oleada '+q.rivalLocal.est.oleada+' · '+Math.ceil(100*q.rivalLocal.castillo.hp/q.rivalLocal.castillo.maxHp)+' %';
  if(q.modo==='solo')return TODOS[p.est.indice].nombre;
  return RETOS[q.reto]+(q.reto===3?(q.recuperada?' ✓':' · '+Math.max(0,Math.ceil(20-p.est.t))+' s'):'');
}
// Algunos marcos bloquean Gamepad por política de permisos durante toda la página.
let sinPermiso=false;
function dispositivos(){
  if(sinPermiso)return [];
  try{return navigator.getGamepads?.()||[]}
  catch(e){if(e.name!=='SecurityError')throw e;sinPermiso=true;return []}
}
export function mandos({p,q,soy,mover,pedir,pausa,carta,ramas}){
  const pads=Array.from(dispositivos()).filter(Boolean);
  const duo=local(q)&&q.duo;
  if(duo){q.conectado=!!pads.length;q.ramas=ramas}
  for(const [i,g] of pads.slice(0,duo?2:1).entries()){
    const n=duo?(pads.length===1?1:i):soy, j=p.jugadores[n];
    const enviar=(tipo,d=[])=>n===soy?pedir(tipo,d):p.ordenar(tipo,d,n);
    const eje=x=>Math.abs(x)>UMBRAL?x:0;
    const dir={x:eje(g.axes[0]),z:eje(g.axes[1])};
    if(n===soy){if(dir.x||dir.z)mover=dir}
    else{
      const v=cuantizar(dir),a=p.mandos[n];
      if(v[0]!==a.x*16||v[1]!==a.z*16)enviar('MUEVE',v);
    }
    const ahora=g.buttons.map(b=>b.pressed),antes=previos.get(g.index)||[];
    previos.set(g.index,ahora);
    const pulsa=k=>ahora[k]&&!antes[k];
    if(pulsa(9)){pausa();continue}
    if(p.est.cartas){for(let k=0;k<3;k++)if(pulsa(k))carta(k);continue}
    if(j.eligiendo>=0){
      const lista=ramas(p.pads[j.eligiendo]);lista.forEach(([clave],k)=>{if(pulsa(k))enviar('RAMA',[j.eligiendo,clave])});
    }else if(pulsa(0))enviar('PULSO');
    if(pulsa(2)&&j.eligiendo<0)enviar('HABILIDAD');
    if(pulsa(3)&&j.eligiendo<0)enviar('ESTRELLA');
    if(pulsa(5))enviar('ADELANTA');
  }
  if(duo&&!pads.length&&(p.mandos[1].x||p.mandos[1].z))p.ordenar('MUEVE',[0,0],1);
  return mover;
}
const previos=new Map();
export function navegar(){
  const pads=dispositivos();
  if(!pads)return;
  for(const g of pads){
    if(!g)continue;
    const antes=previos.get(g.index)||[],ahora=g.buttons.map(b=>b.pressed);
    previos.set(g.index,ahora);
    const pulso=k=>ahora[k]&&!antes[k];
    const paso=Number(pulso(13)||pulso(15))-Number(pulso(12)||pulso(14));
    if(!paso&&!pulso(0)&&!pulso(1)&&!pulso(9))continue;
    const foco=document.activeElement, dialogo=document.querySelector('dialog[open]');
    const capa=dialogo||Array.from(document.querySelectorAll('.pantalla:not(.oculto)')).filter(e=>e.offsetWidth).at(-1);
    if(!capa)continue;
    const lista=Array.from(capa.querySelectorAll('button:enabled,select:enabled,summary')).filter(e=>e.offsetWidth&&e.offsetHeight);
    if(!lista.length)continue;
    if(pulso(1)||pulso(9)){
      if(dialogo)dialogo.requestClose?.();
      else if(capa.id==='pausa')document.getElementById('b-seguir').click();
      else if(capa.id==='inicio')document.getElementById('a-portada').click();
      continue;
    }
    const n=lista.indexOf(foco);
    if(foco?.tagName==='SELECT'&&n>=0&&(pulso(14)||pulso(15))){
      foco.selectedIndex=Math.min(foco.length-1,Math.max(0,foco.selectedIndex+paso));
      foco.dispatchEvent(new Event('change',{bubbles:true}));continue;
    }
    if(pulso(0)&&n>=0){if(foco.tagName!=='SELECT')foco.click();continue}
    const el=lista[n<0?0:(n+paso+lista.length)%lista.length];
    el.focus();el.scrollIntoView({block:'nearest'});
  }
}
export function abrirExpediciones(m,jugar,rescatar){
  const caja=document.getElementById('expediciones'),d=leer(m);
  caja.replaceChildren();
  const poner=(tag,t)=>{const a=document.createElement(tag);a.textContent=t;caja.append(a);return a};
  function boton(t,f){const b=poner('button',t);b.className='otro';b.onclick=f;return b}
  const lanzar=(modo,i=PRIMERO)=>{caja.close();jugar(modo,i)};
  poner('h2',DEMO?'Refugio Estelar · Demo':'Expediciones');
  poner('p','Defiende tu refugio, juega con tus amigos y salva sus partidas incluso cuando estén desconectados.');
  if(DEMO){
    for(let i=PRIMERO;i<LIMITE;i++){
      const b=boton((i-PRIMERO+1)+' · '+TODOS[i].nombre,()=>lanzar('solo',i));
      b.disabled=i>PRIMERO&&!d['nivel'+(i-1)];
    }
  }
  boton('Tutorial interactivo',()=>lanzar('guia'));
  boton('Practicar contra la CPU',()=>lanzar('cpu'));
  boton('Rescate de práctica · Iria',()=>{caja.close();rescatar(practicaRescate(),{ajena:true})});
  poner('h3','Campaña cooperativa · '+Math.min(d.nivel-PRIMERO,LIMITE-PRIMERO)+' / '+(LIMITE-PRIMERO));
  poner('p','Teclado y mando o dos mandos · Stick para moverse · A pulso · X habilidad · Y estrella · RB adelantar · A/B/X elegir');
  const selector=poner('select','');
  for(let i=PRIMERO;i<=Math.min(d.nivel,LIMITE-1);i++){selector.add(new Option((1+i-PRIMERO)+' · '+TODOS[i].nombre,i));selector.value=i}
  boton('Jugar en esta PC',()=>lanzar('duo',+selector.value));
  if(!DEMO){
    poner('h3','Reto semanal · '+d.retos+' trofeos');
    boton(RETOS[semana()%RETOS.length]+(d.semana===semana()?' ✓':''),()=>lanzar('semana',PRIMERO+2));
  }
  poner('h3','Maestría local · '+d.jefes+' jefes vencidos');
  for(const [quien,k,t] of [['chispa','foco','Pulso concentrado · más daño, menos alcance'],['iria','cura','Reparación intensiva · cúpula más pequeña']]){
    poner('p',quien.toUpperCase()+' · '+d[quien]+' XP · '+(d[quien]>=XP?'✦ Aura desbloqueada':'Aura y alternativa a '+XP+' XP'));
    poner('p',quien==='chispa'?'Ataque '+(d.ataque||0)+' · Pulsos '+(d.pulso||0)+' · Torres '+(d.torres||0):'Protección '+(d.proteccion||0)+' · Reparación '+(d.reparacion||0)+' · Barreras '+(d.barreras||0));
    if(d[quien]>=XP)boton((d[k]?'✓ ':'○ ')+t,function(){d[k]=!d[k];guardar(m,d);this.textContent=(d[k]?'✓ ':'○ ')+t});
  }
  boton('Volver',()=>caja.close());
  if(!caja.open)caja.showModal();
  caja.scrollTop=0;
}
