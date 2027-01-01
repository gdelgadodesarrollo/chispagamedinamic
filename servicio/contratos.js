// Lo que entra y lo que sale por cada puerta. Nada de más: un campo que no esté aquí (por ejemplo, unos puntos puestos a mano) se rechaza.
import { z } from 'zod';
import { filaValida } from '../juego/ordenes.js';
import { OFERTAS } from '../juego/escenarios.js';
import { CATEGORIAS } from '../juego/salon.js';
import { CATALOGO } from '../juego/tesoro.js';
import { LIMITES } from './config.js';
const o = z.strictObject, id = z.uuid(), ent = (a, b) => z.number().int().min(a).max(b), DIF = z.enum(['NORMAL', 'DIFICIL', 'PESADILLA', 'INFIERNO']), AVATAR = z.string().regex(/^[A-Z]{2,20}$/), VISIBLE = z.enum(['TODOS', 'AMIGOS', 'NADIE']);
const alias = z.string().trim().min(1).max(16).regex(/^[\p{L}\p{N} ._-]+$/u), huella = ent(0, 4294967295), pasos = ent(1, LIMITES.pasos), filas = z.array(z.array(z.union([z.string().max(20), z.number()])).min(4).max(7).refine(filaValida)).max(200000);
const crea = o({ equipo: o({ q: z.enum(['METEORO', 'TORRETA', 'CONGELA']), talisman: z.string().max(20).nullish(), ramas: z.array(z.string().max(20)).max(10).optional() }).partial(), heroes: z.array(z.enum(['CHISPA', 'IRIA'])).min(1).max(2), amenaza: z.number().min(1).max(3), afinado: z.union([z.literal(1), z.literal(2)]).optional(), escenario: z.looseObject({ v: ent(1, 9), modo: z.string().max(20) }).nullable() });
const repeticion = o({ v: z.literal(1), reglas: z.string().max(12), indice: ent(0, 99), semilla: ent(0, 4294967295), dificultad: DIF, crea, filas, pasos, huella, fase: z.string().max(12).optional() });
export const CODIGO = z.string().trim().toUpperCase().regex(/^[A-Z2-9]{6,12}$/);
/** Doce letras y números; se admite con guiones, espacios o minúsculas. */
const PRIVADO = z.string().max(40).transform((s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')).pipe(z.string().regex(/^[A-Z2-9]{12}$/));
export const ENTRA = {
  recupera: o({ alias, codigo: PRIVADO }), general: o({ pagina: z.coerce.number().int().min(1).max(500).default(1) }),
  amistad: o({ sala: id, alias }), alta: o({ alias, avatar: AVATAR }), yo: o({ alias: alias.optional(), avatar: AVATAR.optional(), visible: VISIBLE.optional() }), vinculo: o({ codigo: CODIGO }), acepta: o({ estado: z.literal('ACEPTADO') }), id: o({ id }), codigo: o({ codigo: CODIGO }), nada: o({}),
  inscribe: o({ oferta: z.enum(Object.keys(OFERTAS)), clase: z.enum(['OFICIAL', 'PRACTICA']) }), cierre: o({ filas, pasos, huella }), publica: o({ repeticion }),
  tabla: o({ categoria: z.enum(Object.keys(CATEGORIAS)), dificultad: DIF.optional(), nivel: z.coerce.number().int().min(1).max(99).optional(), modo: z.string().regex(/^[A-Z]{3,12}$/).optional(), periodo: z.enum(['HOY', 'SEMANA', 'SIEMPRE']).default('SIEMPRE'), ambito: z.enum(['MUNDIAL', 'AMIGOS']).default('MUNDIAL'), sinAyudas: z.enum(['0', '1']).default('0'), pagina: z.coerce.number().int().min(1).max(500).default(1), reto: z.iso.date().optional(), /** Las mismas condiciones exactas, o las intervenciones sobre una misma derrota. */ variante: z.string().regex(/^[0-9a-f]{32}$/).optional(), origen: id.optional() }),
  conquista: o({ periodo: z.enum(['HOY', 'SEMANA', 'SIEMPRE']).default('SIEMPRE'), ambito: z.enum(['MUNDIAL', 'AMIGOS']).default('MUNDIAL'), pagina: z.coerce.number().int().min(1).max(500).default(1) }), avance: o({ desde: ent(0, 200000), filas, pasos, huella }),
  une: o({ copia: o({ estrellas: z.array(o({ nivel: ent(1, 99), dificultad: DIF, estrellas: ent(1, 3) })).max(300), objetos: z.array(z.enum(Object.keys(CATALOGO))).max(200), movimientos: z.array(o({ clave: z.string().regex(/^p:[\w-]{4,70}$/), cantidad: ent(1, 200) })).max(20000), herencia: ent(0, 20000).default(0) }), confirmar: z.boolean().default(false) }),
  sala: o({ modo: z.enum(['DUO', 'VERSUS']), parejas: z.boolean().default(false), nivel: ent(1, 99).default(4), dificultad: DIF.default('NORMAL'), clasificatoria: z.boolean().default(false) }),
  rescate: o({ repeticion, dias: ent(1, LIMITES.rescateDias).default(3), visibilidad: z.enum(['CODIGO', 'AMIGOS','MUNDO']).default('CODIGO') }), rama: o({ filas, pasos, huella }),
};
const quien = o({ alias: z.string(), avatar: z.string() }), marca = o({ victoria: z.boolean(), pasos: z.number(), puntos: z.number(), dano: z.number(), gasto: z.number(), oleadas: z.number(), integridad: z.number(), elegible: z.boolean(), motivo: z.string().nullable() }), perfil = o({ id, alias: z.string(), avatar: z.string(), visible: VISIBLE, codigo: z.string() }), fecha = z.string();
const sala = o({ parejas: z.boolean(), id, codigo: z.string(), modo: z.string(), estado: z.string(), clasificatoria: z.boolean(), nivel: z.number(), dificultad: z.string(), miembros: z.array(quien.extend({ puesto: z.number() })) });
const progreso = o({ propio: z.array(o({ nivel: z.number(), dificultad: DIF, estrellas: z.number(), origen: z.enum(['COMPROBADO', 'HEREDADO']) })), objetos: z.array(z.string()), movimientos: z.array(o({ clave: z.string(), motivo: z.string(), cantidad: z.number() })), cristales: z.number() }), resumen = o({ estrellas: z.number(), objetos: z.array(z.string()), cristales: z.number() });
export const SALE = {
  mundo:o({temporada:z.string(),invasion:z.number(),gracias:z.array(z.string()),
    senales:z.array(o({codigo:CODIGO,alias:z.string(),nivel:z.number(),dificultad:DIF,segundos:z.number(),intentos:z.number()})),
    perfiles:z.array(o({alias:z.string(),avatar:AVATAR,mio:z.boolean(),jefes:z.number(),publico:z.boolean(),elo:z.number(),victorias:z.number(),derrotas:z.number(),rescates:z.number(),pareja:z.string().nullable(),veterano:z.boolean()}))}),
  alta: o({ token: z.string(), perfil, recuperacion: z.string().optional() }), recuperacion: o({ recuperacion: z.string() }), general: o({ filas: z.array(o({ puesto: z.number(), quien, puntos: z.number(), niveles: z.number(), estrellas: z.number(), mia: z.boolean() })), mia: z.number().nullable(), pagina: z.number(), hay: z.number() }), yo: perfil, progreso, union: o({ hecho: z.boolean(), antes: resumen, despues: resumen, nuevos: o({ niveles: z.number(), objetos: z.number(), movimientos: z.number() }), progreso }), enlace: o({ codigo: z.string(), vence: fecha }), vinculos: o({ vinculos: z.array(o({ id, estado: z.string(), mio: z.boolean(), quien })) }), vinculo: o({ id, estado: z.string() }),
  reto: o({ id, dia: z.string(), fin: fecha, reglas: z.string(), indice: z.number(), semilla: z.number(), dificultad: DIF, equipo: z.looseObject({}), afinado: z.union([z.literal(1), z.literal(2)]).optional(), escenario: z.looseObject({}), oficial: o({ partida: id, estado: z.string(), oferta: z.string(), marca: marca.nullable() }).nullable() }),
  inscrito: o({ partida: id, clase: z.string(), oferta: z.string(), nueva: z.boolean() }), cierre: o({ partida: id, clase: z.string(), marca, nueva: z.boolean() }), partida: o({ id, estado: z.string(), modo: z.string(), nivel: z.number(), dificultad: z.string(), marcas: z.array(marca.extend({ puesto: z.number(), quienes: z.array(quien) })) }), repeticion: o({ repeticiones: z.array(z.looseObject({ puesto: z.number() })) }),
  tabla: o({ filas: z.array(o({ puesto: z.number(), partida: id, quienes: z.array(quien), mia: z.boolean(), nivel: z.number(), dificultad: z.string(), modo: z.string(), variante: z.string(), oferta: z.string().nullable(), ayudas: z.number(), origen: id.nullable(), desde: z.number().nullable(), marca })), mia: z.number().nullable(), pagina: z.number(), hay: z.number() }),
  versus: o({ filas: z.array(o({ puesto: z.number(), quien, ganadas: z.number(), jugadas: z.number(), diferencia: z.number(), mia: z.boolean() })), mia: z.number().nullable(), pagina: z.number(), hay: z.number() }), avance: o({ pasos: z.number(), ordenes: z.number() }), sigue: o({ pasos: z.number(), huella: z.number().nullable(), filas: z.array(z.array(z.union([z.string(), z.number()]))), estado: z.string() }), sala, salas: o({ salas: z.array(sala), progreso: z.number() }), rescate: o({ id, codigo: z.string(), vence: fecha }), abre: o({ codigo: z.string(), autor: quien, vence: fecha, desde: z.number(), repeticion: z.looseObject({}) }), rama: o({ id, gana: z.boolean(), marca }),
  rescates: o({ mios: z.array(o({ id, codigo: z.string(), nivel: z.number(), dificultad: z.string(), vence: fecha, vivo: z.boolean(), origen: id, ramas: z.array(o({ id, partida: id, quien, gana: z.boolean(), integridad: z.number(), pasos: z.number(), nuevo: z.boolean() })) })), amigos: z.array(o({ codigo: z.string(), autor: quien, nivel: z.number(), dificultad: z.string(), vence: fecha })), nuevos: z.number() }), vista: z.looseObject({ v: z.number() }), salud: o({ bien: z.boolean(), reglas: z.string(), hora: fecha, salas: z.boolean() }),
};
/** Lo que un jugador puede mandar por el canal de juego. */
const tipo = z.enum(['DUO', 'VERSUS', 'PAREJAS']);
export const SOCIAL = z.discriminatedUnion('t', [
  o({ t: z.literal('AMISTADES') }),
  o({ t: z.literal('PRESENCIA'), amigos: z.array(id) }),
  o({ t: z.literal('COLA'), tipo }),
  o({ t: z.literal('PROPUESTA'), id, tipo, directa: z.boolean(), aceptada: z.boolean(), jugadores: z.array(o({ alias, nivel: ent(1, 999) })) }),
  o({ t: z.literal('UNIR'), sala: id }),
  o({ t: z.literal('LIBRE'), mensaje: z.string() }),
]);
export const CANAL = z.discriminatedUnion('t', [
  o({ t: z.literal('SOCIAL'), token: z.string().min(20).max(100) }),
  o({ t: z.literal('BUSCAR'), tipo }),
  o({ t: z.literal('INVITAR'), vinculo: id, tipo: z.enum(['DUO', 'VERSUS','PAREJAS']) }),
  o({ t: z.literal('RESPONDER'), id, si: z.boolean() }),
  o({ t: z.literal('CANCELAR') }), o({ t: z.literal('ACTUALIZAR'), vinculo: id }),
  o({ t: z.literal('HOLA'), token: z.string().min(20).max(100), sala: id }), o({ t: z.literal('ORDEN'), o: z.array(z.union([z.string().max(20), z.number()])).min(1).max(4) }), o({ t: z.literal('ALIADO'), puesto: ent(1, 3) }), o({ t: z.literal('ANTICIPAR'), ronda: ent(0,999) }), o({ t: z.literal('REVANCHA') }), o({ t: z.literal('LISTO'), si: z.boolean() }), o({ t: z.literal('NIVEL'), nivel: ent(1, 99), dificultad: DIF, oferta: ent(0, 1) }), o({ t: z.literal('PAUSA'), si: z.boolean() }), o({ t: z.literal('PIDE') }), o({ t: z.literal('SEGUIR') }), o({ t: z.literal('SALE') }), o({ t: z.literal('ECO'), n: z.number() })]);
