import { DESDE, PERSONAL, PRESUPUESTO, NOMBRES, ESTILOS, DESAFIOS, preferencias, guardarPreferencias, inicio } from './preparativos.js';

const el = (tag, texto = '', clase = '') => {
  const e = document.createElement(tag);
  e.className = clase;
  e.textContent = texto;
  return e;
};
const explicar = {
  GUERRERO:'Chispa hace un 25 % más de daño y sus poderes tardan un 25 % menos en recargarse hasta terminar la primera oleada.',
  CONSTRUCTOR:'Las construcciones cuestan un 25 % menos antes de la primera oleada. Reclutar mantiene su precio.',
  CLASICO:'Empieza sin infraestructura ni herencia.',
};
function selector(nombre, catalogo, valor, cambia) {
  const etiqueta = el('label',nombre), lista = el('select');
  for (const [k,v] of Object.entries(catalogo)) lista.add(new Option(v,k));
  lista.value=valor;
  lista.onchange=()=>cambia(lista.value);
  etiqueta.append(lista);
  return etiqueta;
}
function opcion(texto, valor, cambia) {
  const etiqueta=el('label'), check=el('input');
  check.type='checkbox';
  check.checked=valor;
  check.onchange=()=>cambia(check.checked);
  etiqueta.append(check,document.createTextNode(texto));
  return etiqueta;
}
export function abrirPreparativos(m, n, listo) {
  const d = document.getElementById('preparativos');
  const p = structuredClone(preferencias(m));
  const catalogo={...ESTILOS};
  if (n<PERSONAL) delete catalogo.PERSONAL;
  function dibujar() {
    const cabecera=el('div','','fila'), salir=el('button','Cerrar','otro mini');
    salir.onclick=()=>d.close();
    cabecera.append(el('h2','Preparativos'),salir);
    d.replaceChildren(cabecera,el('p','Viaje en solitario · Los primeros cinco niveles mantienen el inicio clásico.','sub'));
    d.append(selector('Estilo de inicio',catalogo,p.estilo,k=>{p.estilo=k;dibujar();}));
    const plan=inicio(n,p);
    if (p.estilo==='PERSONAL') {
      const grupo=el('div','','piezas');
      for(let i=0;i<PRESUPUESTO;i++) grupo.append(selector('Puesto '+(i+1),{'':'Libre',...NOMBRES},p.piezas[i]||'',k=>{
        if (k) p.piezas[Math.min(i,p.piezas.length)]=k;
        else p.piezas.splice(i,1);
        dibujar();
      }));
      d.append(grupo);
    }
    if (p.estilo==='PERSONAL') d.append(el('p','Cada puesto paga una obra, una mejora o un trabajador. Se asignan según el espacio disponible.','sub'));
    const detalle=explicar[p.estilo] || plan?.piezas.map(k=>NOMBRES[k]).join(' · ') || 'Elige hasta cinco obras o trabajadores.';
    d.append(el('p','En Viaje '+n+' · '+detalle,'sub'));
    if (p.estilo==='PROGRESO') d.append(el('p','Cada etapa suma mejoras. Viaje 6 trae un trabajador, 11 añade una mina, 16 una torre y 21 otro trabajador y una mejora de mina. En 31 puedes personalizar.','sub'));
    if (p.estilo!=='CLASICO') d.append(opcion('Conservar obras entre niveles de la misma zona',p.continuidad,v=>{p.continuidad=v;}));
    d.append(el('h3','Plano automático'));
    if (p.ruta.length) {
      d.append(el('p',p.ruta.map(o=>NOMBRES[o.tipo]+' '+o.nivel).join(' → '),'sub'),
        opcion('Ejecutar al empezar · Mueve a Chispa para cancelar',p.automatico,v=>{p.automatico=v;}));
      const borrar=el('button','Quitar plano','otro mini');
      borrar.onclick=()=>{p.ruta=[];p.automatico=false;dibujar();};
      d.append(borrar);
    } else d.append(el('p','Tras construir en Viaje, pulsa Pausa → Guardar inicio. Chispa repetirá tus primeras compras con los recursos de cada mapa.','sub'));
    d.append(selector('Desafío opcional · solo en la próxima partida',DESAFIOS,p.reto,k=>{p.reto=k;}));
    const guardar=el('button','Guardar preparativos','grande');
    guardar.id='guardar-preparativos';
    guardar.onclick=()=>{if (guardarPreferencias(m,p)) { d.close(); listo(); }};
    d.append(guardar);
  }
  dibujar();
  d.showModal();
}