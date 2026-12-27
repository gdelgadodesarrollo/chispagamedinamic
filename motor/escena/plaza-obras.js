// Las obras de los vecinos en la plaza (paquetes/universo/src/servicios.js): dónde se levanta cada una, qué se ve en cada cuarto pagado, qué se hace
// en ella cuando está acabada y quién se deja caer por allí. Módulo puro: ni dibuja ni guarda.
const f = Object.freeze, HECHA = 4;
/** Los mismos números que la receta del modelo (herramientas/arte/plaza.py). */
export const LINEA = f({ x: -4.4, z: 7.6, rumbo: -0.5236, largo: 10.4, sube: 0.95, mirador: 11.55, reposo: 1.0, tope: 9.7, suelo: 0.055 });
const VIAJE = f({ segundos: 8.5, techo: 1.30, delante: 0.38, ojo: 3.1, mira: 0.55, fov: 1.04, minimo: 0.8 });
const SITIO = f({
  TRANVIA: f([f({ modelo: 'linea_tranvia', x: LINEA.x, z: LINEA.z, rumbo: LINEA.rumbo })]),
  GRADERIO: f([f({ modelo: 'gradas', x: -4.15, z: 10.6, rumbo: Math.PI / 2 }), f({ modelo: 'puente_muelle', x: -11.9, z: -4.6, rumbo: -1.77 })]),
  CIRCUITO: f([f({ modelo: 'marcador_circuito', x: -9.6, z: 5.6, rumbo: 2.1 })]), ARCHIVO: f([f({ modelo: 'archivo_barrio', x: -9.6, z: -2.2, rumbo: Math.PI / 2 })]),
  HIELO: f([f({ modelo: 'torre_frio', x: -8.9, z: -7.2, rumbo: 0.9 })]), CONVOY: f([f({ modelo: 'fiesta_convoy', x: 10.8, z: -1.9, rumbo: -1.395 })]), DESAFIO: f([f({ modelo: 'poste_desafio', x: 4.9, z: 6.6, rumbo: Math.PI + 0.65 })]),
});
const FINO = f({ fino: true }), circulo = (id, x, z, r, alto, mas) => f({ id: `plaza-${id}`, forma: 'circulo', x, z, r, alto, ...mas }), caja = (id, x, z, mx, mz, alto, mas) => f({ id: `plaza-${id}`, forma: 'caja', x, z, mx, mz, alto, ...mas });
/** Lo que no se atraviesa. `desde`: en qué cuarto de la obra aparece. */
const SOLIDO = f({
  TRANVIA: f([f({ desde: 2, s: circulo('parada', -5.5, 7.5, 0.75, 1.9, FINO) }), f({ desde: HECHA, s: circulo('tranvia', -4.9, 8.47, 0.55, 1.4, FINO) })]), GRADERIO: f([f({ desde: 1, s: caja('gradas', -4.15, 10.6, 0.7, 1.35, 1.1, FINO) })]),
  CIRCUITO: f([f({ desde: 1, s: circulo('marcador', -9.6, 5.6, 0.6, 2.4, FINO) })]), ARCHIVO: f([f({ desde: 1, s: circulo('archivo', -9.6, -2.2, 1.1, 2) })]), HIELO: f([f({ desde: 1, s: circulo('hielo', -8.9, -7.2, 1.0, 1.8) })]),
  CONVOY: f([f({ desde: 1, s: caja('convoy', 10.8, -1.9, 1.0, 1.15, 1.3, FINO) })]), DESAFIO: f([f({ desde: 1, s: circulo('desafio', 4.9, 6.6, 0.45, 1.6, FINO) })]),
});
/** Dónde ponerse y qué se hace allí. Solo cuando la obra está acabada. */
export const ZONA_OBRA = f(Object.fromEntries([
  { obra: 'TRANVIA', nombre: 'Tranvía', hacia: 'al tranvía', usar: 'Subir al tranvía', x: -3.7, z: 7.9, r: 0.9, rotulo: [-5.3, 2.3, 7.7] }, { obra: 'CIRCUITO', nombre: 'Circuito de pruebas', hacia: 'al circuito', usar: 'Elegir una pista', x: -8.3, z: 6.3, r: 1.2, rotulo: [-9.6, 3.4, 5.6] },
  { obra: 'ARCHIVO', nombre: 'Archivo del barrio', hacia: 'al archivo', usar: 'Escuchar una grabación', x: -8.1, z: -2.0, r: 1.1, rotulo: [-9.6, 2.6, -2.2] }, { obra: 'HIELO', nombre: 'Canal de hielo', hacia: 'al canal de hielo', usar: 'Salir al canal de hielo', x: -7.3, z: -7.6, r: 0.9, rotulo: [-8.9, 2.6, -7.2] },
  { obra: 'CONVOY', nombre: 'Fiesta del convoy', hacia: 'a la fiesta', usar: 'Sentarte a la mesa', x: 9.0, z: -2.2, r: 1.1, rotulo: [10.8, 2.5, -1.9] }, { obra: 'DESAFIO', nombre: 'Desafío de Kadir', hacia: 'al poste del desafío', usar: 'Aceptar el desafío', x: 4.9, z: 6.6, r: 1.4, rotulo: [4.9, 2.4, 6.6] },
].map((z) => [z.obra, f({ ...z, id: `obra-${z.obra}`, rotulo: f(z.rotulo) })])));
const ROTULO = f({ GRADERIO: f({ texto: 'Gradas de la plaza', pos: f([-4.3, 2.9, 10.6]) }) }), CON_SITIO = Object.keys(SITIO);

/** Las obras de ese mundo que ya se ven: [{ que, fase }]. Solo se levantan en el primer puerto de la tripulación. */
export const plazaDe = (servicios, planetaId) => (servicios?.planetaId && servicios.planetaId === planetaId ? servicios.obras.filter((o) => SITIO[o.clave] && o.fase > 0).map((o) => ({ que: o.clave, fase: o.fase })) : []);
const faseDe = (plaza, que) => plaza.find((o) => o.que === que)?.fase || 0;
export const estaHecha = (plaza, que) => faseDe(plaza, que) >= HECHA;
export const solidosDePlaza = (plaza) => plaza.flatMap(({ que, fase }) => SOLIDO[que].filter((q) => fase >= q.desde).map((q) => q.s));
export const zonasDePlaza = (plaza) => plaza.filter((o) => o.fase >= HECHA && ZONA_OBRA[o.que]).map((o) => ZONA_OBRA[o.que]);
export const zonaEnPlaza = (plaza, x, z) => zonasDePlaza(plaza).find((q) => Math.hypot(x - q.x, z - q.z) <= q.r) || null;
/** Los nombres encima: el de lo acabado, y cuánto le falta a lo que está a medias. */
export const rotulosDePlaza = (plaza) => plaza.map(({ que, fase }) => { const z = ZONA_OBRA[que], q = z ? { texto: z.nombre, pos: z.rotulo } : ROTULO[que]; return { id: `plaza-${que}`, texto: fase >= HECHA ? q.texto : `${q.texto} · en obras, ${fase} de ${HECHA}`, pos: q.pos }; });
export const nombreDeObra = (que) => (ZONA_OBRA[que]?.nombre || ROTULO[que]?.texto || '').toLowerCase();

// ------------------------------------------------------------------ dibujo
/** Los modelos que piden esas obras. */
export const modelosDePlaza = (plaza = []) => plaza.flatMap(({ que, fase }) => [...SITIO[que].filter((p) => p.modelo !== 'puente_muelle' || fase >= HECHA).map((p) => p.modelo), ...(que === 'TRANVIA' && fase >= HECHA ? ['tranvia'] : [])]);
/** Qué se pone y dónde: [{ id, modelo, x, z, rumbo, fase }]. La fase dice qué partes del modelo se ven. */
export const piezasDePlaza = (plaza = []) => plaza.flatMap(({ que, fase }) => SITIO[que].filter((p) => p.modelo !== 'puente_muelle' || fase >= HECHA).map((p) => ({ ...p, id: `plaza-${p.modelo}`, fase })));
/** Si esa parte del modelo ya está hecha, y si gira. Las partes se llaman f1, f2, f3, f4 y f4_gira (con _L0 o _L1 según el detalle). */
export const parteDe = (nombre) => { const m = /^f(\d)(_gira)?(?:_L\d)?$/.exec(nombre || ''); return m ? { fase: Number(m[1]), gira: !!m[2] } : null; };
const subida = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
export const altoVia = (z) => LINEA.sube * subida((z - 2.6) / 6);
/** Un punto de la línea a `z` metros de su principio. `cuesta`: lo que se inclina hacia arriba. */
export const enLinea = (z, lado = 0) => { const s = Math.sin(LINEA.rumbo), c = Math.cos(LINEA.rumbo); return { x: LINEA.x + s * z + c * lado, y: altoVia(z), z: LINEA.z + c * z - s * lado, cuesta: Math.atan((altoVia(z + 0.1) - altoVia(z - 0.1)) / 0.2) }; };
/** Lo que alumbran de noche y a la sombra: los farolillos de cada obra acabada. */
export const lucesDePlaza = (plaza = []) => plaza.filter((o) => o.fase >= HECHA).flatMap(({ que }) => ({ CONVOY: [{ pos: [10.6, 1.6, -1.8], fuerza: 1.8, color: [1, 0.62, 0.28] }], ARCHIVO: [{ pos: [-9.6, 1.0, -2.2], fuerza: 1.4, color: [0.35, 0.65, 1] }], HIELO: [{ pos: [-8.4, 1.1, -6.6], fuerza: 1.2, color: [0.45, 0.85, 1] }] }[que] || []));

// ------------------------------------------------------------------ tranvía
/** El paseo hasta el mirador y la vuelta. Mientras dura, la cámara la mueve quien juega. `inmediato`: sin recorrido (movimiento reducido). */
export function crearViajeEnTranvia({ inmediato = false } = {}) {
  let k = inmediato ? 1 : 0, va = 1, reloj = 0, arriba = inmediato;
  const donde = () => LINEA.reposo + (LINEA.tope - LINEA.reposo) * subida(k);
  return {
    /** Un paso. -> 'LLEGA' al parar en el mirador, 'VUELVE' al estar otra vez en la plaza, o null. */
    avanzar(dt) {
      reloj += dt; if (arriba) return null; const antes = k; k = Math.min(1, Math.max(0, k + va * dt / VIAJE.segundos));
      if (va > 0 && k >= 1) { arriba = true; return 'LLEGA'; } return va < 0 && k <= 0 && antes > 0 ? 'VUELVE' : null;
    },
    enMirador: () => arriba, tranvia: donde, puede: () => reloj > VIAJE.minimo,
    /** En el mirador, volver; en marcha, dar por hecho el trayecto. */
    usar() { if (arriba) { arriba = false; va = -1; reloj = 0; if (inmediato) k = 0.001; } else k = va > 0 ? Math.max(k, 0.97) : Math.min(k, 0.03); },
    /** Dónde va Chispa: subida al techo del tranvía, o de pie en el mirador mirando al mar. */
    sitio() { if (arriba) { const p = enLinea(LINEA.mirador, 0.35); return { x: p.x, y: LINEA.sube + 0.04, z: p.z, rumbo: LINEA.rumbo, sentada: false }; } const z = donde(), p = enLinea(z), d = va > 0 ? VIAJE.delante : -VIAJE.delante, s = Math.sin(LINEA.rumbo), c = Math.cos(LINEA.rumbo); return { x: p.x + s * d, y: p.y + d * Math.tan(p.cuesta) + LINEA.suelo + VIAJE.techo, z: p.z + c * d, rumbo: LINEA.rumbo + (va < 0 ? Math.PI : 0), sentada: true }; },
    camara(entrada) { const s = this.sitio(), foco = [s.x, s.y + 0.4 + VIAJE.mira, s.z], a = Math.min(0.9, Math.max(0.08, entrada.inclinacion)), r = Math.min(VIAJE.ojo + 1.6, Math.max(VIAJE.ojo - 0.6, entrada.zoom * 0.72)), l = Math.cos(a) * r; return { ojo: [foco[0] + Math.sin(entrada.giro) * l, foco[1] + Math.sin(a) * r, foco[2] + Math.cos(entrada.giro) * l], objetivo: foco, fov: VIAJE.fov }; },
  };
}

// ------------------------------------------------------------------ archivo
/** Lo que se pudo salvar de las cintas del barrio. Lo que se encuentra volando se suma después (servicio.js). */
export const GRABACIONES = f([
  'Cinta del horno, muy rayada: «…y si se va la luz, que nadie abra la puerta, que el pan aguanta más que nosotros».', 'Cinta de la escuela: treinta voces cuentan hasta diez. En el siete se ríen todas a la vez y hay que volver a empezar.',
  'Cinta de la lonja: «Subasta de las seis. Una red, dos nasas y un reloj que no va, pero que da la hora bien dos veces».', 'Cinta sin rótulo: alguien aprende a tocar la guitarra. Al final, despacio, le sale entera la canción de la plaza.',
  'Cinta del faro viejo: «Turno de noche. Nada que contar. Lo cuento igual, por si alguien escucha».', 'Cinta de la primera nave: «¿Está grabando? Bueno. Hola. Ya hemos llegado. Es más pequeño de lo que decían. Nos lo quedamos».',
]);
/** Todo lo que guarda el archivo hoy, por orden. `paginas` y `testimonios`: los textos de lo que se halla volando. */
export const guardadoEn = (hallazgos, { paginas = [], testimonios = [], pecio = null } = {}) => [...GRABACIONES, ...paginas.slice(0, hallazgos?.CARTA || 0).map((t) => `Página de la carta. ${t}`), ...testimonios.slice(0, hallazgos?.COCINA || 0).map((t) => `Contado en la cocina de Eli. ${t}`), ...(pecio === 'HALLADO' ? ['Nota del carguero de las luces: «Si has llegado hasta aquí, ya no estás perdido. Deja las luces como están».'] : [])];

// ------------------------------------------------------------------ gente
const c3 = (a, b, c) => f([a, b, c]);
const ropa = (piel, pelo, camisa, prenda, pantalon, adorno) => f({ piel, pelo, camisa, manga: camisa, prenda, pantalon, adorno, cuero: c3(0.09, 0.06, 0.045) });
/**
 * Quien se queda a la fiesta del convoy: cada visita, alguien distinto. `ofrece`: además de su historia, un vuelo de prueba (`pista`) o
 * señalar algo en la carta (`mapa`). `lleva`: las prendas del modelo que se pone.
 */
export const INVITADOS = f([
  f({ id: 'olmo', nombre: 'Olmo', oficio: 'relojero de barcos', cara: 'CARTOGRAFO', lleva: f(['CARTOGRAFO']), talla: 1.04, ropa: ropa(c3(0.42, 0.25, 0.16), c3(0.62, 0.60, 0.58), c3(0.40, 0.09, 0.10), c3(0.12, 0.10, 0.09), c3(0.14, 0.11, 0.09), c3(0.62, 0.44, 0.10)), dice: 'Arreglo relojes de naves que ya no vuelan. Todos se pararon a la misma hora, y nadie me cree.' }),
  f({ id: 'runa', nombre: 'Runa', oficio: 'cazadora de cometas', cara: 'GUARDIA', lleva: f(['MEDICA']), talla: 1.0, ropa: ropa(c3(0.66, 0.44, 0.33), c3(0.45, 0.08, 0.05), c3(0.08, 0.26, 0.30), c3(0.55, 0.50, 0.42), c3(0.06, 0.08, 0.12), c3(0.85, 0.35, 0.08)), ofrece: f({ que: 'MAPA', texto: 'Mirar su carta' }), dice: 'He marcado en tu carta por dónde vi pasar uno. No lo sigas: espéralo donde se enfría.' }),
  f({ id: 'tadeo', nombre: 'Tadeo', oficio: 'piloto de remolcador', cara: 'MECANICO', lleva: f(['MECANICO']), talla: 1.08, ropa: ropa(c3(0.24, 0.13, 0.09), c3(0.02, 0.02, 0.02), c3(0.60, 0.45, 0.06), c3(0.10, 0.14, 0.30), c3(0.09, 0.09, 0.10), c3(0.10, 0.30, 0.52)), ofrece: f({ que: 'PISTA', cual: 'MULA', texto: 'Probar su remolcador' }), dice: 'La mía empuja más que corre. Te la dejo un rato, si me la devuelves con las cajas dentro.' }),
  f({ id: 'imelda', nombre: 'Imelda', oficio: 'maestra de una escuela con alas', cara: 'MEDICA', lleva: f(['AGRICULTORA']), talla: 0.97, ropa: ropa(c3(0.52, 0.32, 0.21), c3(0.09, 0.05, 0.03), c3(0.50, 0.20, 0.42), c3(0.22, 0.36, 0.30), c3(0.18, 0.13, 0.20), c3(0.80, 0.72, 0.40)), dice: 'Tengo doce alumnos y tres idiomas. Para «casa» usan la misma palabra que para «ventana».' }),
  f({ id: 'yaro', nombre: 'Yaro', oficio: 'corredor retirado', cara: 'COCINERO', lleva: f(['GUARDIA']), talla: 1.02, ropa: ropa(c3(0.60, 0.38, 0.26), c3(0.55, 0.42, 0.16), c3(0.09, 0.09, 0.11), c3(0.62, 0.10, 0.09), c3(0.12, 0.12, 0.15), c3(0.75, 0.75, 0.72)), ofrece: f({ que: 'PISTA', cual: 'AGUJA', texto: 'Probar su interceptor' }), dice: 'Gané una carrera porque los demás frenaron. Si frenas, el hilo se corta: ven y lo ves.' }),
  f({ id: 'brisa', nombre: 'Brisa', oficio: 'tejedora de velas', cara: 'AGRICULTORA', lleva: f(['MEDICA']), talla: 0.94, ropa: ropa(c3(0.32, 0.18, 0.11), c3(0.75, 0.72, 0.66), c3(0.70, 0.62, 0.50), c3(0.10, 0.34, 0.44), c3(0.24, 0.20, 0.16), c3(0.72, 0.20, 0.30)), dice: 'Cada vela lleva un hilo de la anterior. En la tuya hay uno de una nave que no volvió. Bueno: ya ha vuelto.' }),
  f({ id: 'senén', nombre: 'Senén', oficio: 'buscador de vetas', cara: 'MECANICO', lleva: f(['COCINERO']), talla: 0.99, ropa: ropa(c3(0.48, 0.30, 0.20), c3(0.20, 0.19, 0.20), c3(0.28, 0.22, 0.14), c3(0.36, 0.40, 0.42), c3(0.16, 0.13, 0.10), c3(0.30, 0.50, 0.16)), ofrece: f({ que: 'PISTA', cual: 'TOPO', texto: 'Probar su minera' }), dice: 'La roca te avisa antes de partirse. Lo dice bajito, con los pies. Sube a mi nave y escúchalo.' }),
  f({ id: 'noor', nombre: 'Noor', oficio: 'radio de un convoy lejano', cara: 'GUARDIA', lleva: f(['GUARDIA']), talla: 0.96, ropa: ropa(c3(0.56, 0.35, 0.24), c3(0.03, 0.02, 0.04), c3(0.12, 0.40, 0.28), c3(0.85, 0.82, 0.74), c3(0.10, 0.10, 0.20), c3(0.90, 0.55, 0.12)), ofrece: f({ que: 'MAPA', texto: 'Ver de dónde llaman' }), dice: 'Hay una voz que solo se oye desde fuera del puerto. Dice buenas noches a todo el mundo, uno por uno.' }),
]);
/** A quién le toca en esta visita: nunca el de la anterior. */
export const invitadoDe = (visita) => INVITADOS[((visita % INVITADOS.length) + INVITADOS.length) % INVITADOS.length];
const ASIENTO = f({ alto: 0.27, fila: 0.30, z: 0.45, atras: 0.42 }); // las filas de las gradas, como en la receta
const PUBLICO = f([
  f({ fila: 0, x: -0.75, cara: 'MEDICA', lleva: f(['AGRICULTORA']), talla: 0.86, ropa: ropa(c3(0.60, 0.38, 0.27), c3(0.30, 0.12, 0.05), c3(0.78, 0.55, 0.12), c3(0.20, 0.30, 0.46), c3(0.16, 0.20, 0.30), c3(0.70, 0.20, 0.16)) }), f({ fila: 0, x: 0.35, cara: 'COCINERO', lleva: f(['MECANICO']), talla: 0.98, ropa: ropa(c3(0.30, 0.17, 0.11), c3(0.03, 0.03, 0.03), c3(0.20, 0.42, 0.50), c3(0.30, 0.30, 0.32), c3(0.20, 0.17, 0.14), c3(0.6, 0.6, 0.5)) }),
  f({ fila: 1, x: -0.25, cara: 'CARTOGRAFO', lleva: f(['CARTOGRAFO']), talla: 0.95, ropa: ropa(c3(0.50, 0.31, 0.20), c3(0.58, 0.55, 0.52), c3(0.46, 0.14, 0.24), c3(0.16, 0.14, 0.12), c3(0.10, 0.12, 0.18), c3(0.24, 0.44, 0.30)) }), f({ fila: 1, x: 0.80, cara: 'AGRICULTORA', lleva: f(['GUARDIA']), talla: 0.82, ropa: ropa(c3(0.66, 0.43, 0.32), c3(0.50, 0.30, 0.10), c3(0.42, 0.60, 0.24), c3(0.44, 0.30, 0.18), c3(0.26, 0.16, 0.26), c3(0.8, 0.7, 0.3)) }),
  f({ fila: 2, x: 0.20, cara: 'GUARDIA', lleva: f(['COCINERO']), talla: 1.0, ropa: ropa(c3(0.40, 0.24, 0.15), c3(0.12, 0.07, 0.04), c3(0.30, 0.24, 0.50), c3(0.66, 0.62, 0.52), c3(0.12, 0.13, 0.13), c3(0.18, 0.50, 0.48)) }),
]);
/** Los vecinos sentados en las gradas (dos por fila levantada) y quien haya venido con el convoy. No están en el censo: no se les da trabajo. */
export function gentePlaza(plaza, visita = 0) {
  const lista = [], filas = Math.min(3, faseDe(plaza, 'GRADERIO')), g = SITIO.GRADERIO[0], s = Math.sin(g.rumbo), c = Math.cos(g.rumbo);
  if (filas > 0) PUBLICO.filter((p) => p.fila < filas).forEach((p, i) => { const z = ASIENTO.z - ASIENTO.atras * p.fila; lista.push({ id: `publico-${i}`, publico: true, nombre: 'Un vecino', oficio: p.cara, lleva: p.lleva, ropa: p.ropa, talla: p.talla, actividad: 'DESCANSAR', x: g.x + c * p.x + s * z, y: ASIENTO.alto + ASIENTO.fila * p.fila, z: g.z - s * p.x + c * z, rumbo: g.rumbo + 0.12 * Math.sin(i * 2.3), paso: 0, anda: 0, saludo: 0 }); });
  if (estaHecha(plaza, 'CONVOY')) { const q = invitadoDe(visita); lista.push({ id: `invitado-${q.id}`, invitado: q, nombre: q.nombre, oficio: q.cara, lleva: q.lleva, ropa: q.ropa, talla: q.talla, actividad: 'SOCIALIZAR', x: 9.35, y: 0, z: -3.35, rumbo: -0.75, paso: 0, anda: 0, saludo: 0 }); }
  return lista;
}
/** Que saluden cuando Chispa se acerca, como el resto. */
export function animarPlaza(lista, dt, chispa) { for (const p of lista) p.saludo = Math.hypot(chispa.x - p.x, chispa.z - p.z) < 2.1 ? Math.min(5, p.saludo + dt) : 0; }
export { HECHA };
