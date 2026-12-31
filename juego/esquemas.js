import { ESQUEMA_LEGADO, ESQUEMA_PREPARATIVOS } from './preparativos.js';
// Lo que tiene que cumplir cada cosa que se guarda, se importa o llega de fuera. Un comprobador pequeño con las palabras de JSON Schema que hacen falta.
const tipoDe = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
/** Devuelve '' si `v` cumple el esquema, o qué falla y dónde. */
export function valida(e, v, en = 'raíz') {
  const t = tipoDe(v), tipos = [].concat(e.type || []); if (tipos.length && !tipos.includes(t) && !(t === 'integer' && tipos.includes('number'))) return `${en}: se esperaba ${tipos.join(' o ')}`;
  if (e.enum && !e.enum.includes(v)) return `${en}: valor no admitido`; if (t === 'integer' || t === 'number') { if (!Number.isFinite(v) || v < (e.minimum ?? -Infinity) || v > (e.maximum ?? Infinity)) return `${en}: fuera de límites`; }
  if (t === 'string' && (v.length > (e.maxLength ?? Infinity) || v.length < (e.minLength ?? 0) || (e.pattern && !new RegExp(e.pattern, 'u').test(v)))) return `${en}: texto no válido`;
  if (t === 'array') { if (v.length > (e.maxItems ?? Infinity) || v.length < (e.minItems ?? 0)) return `${en}: cantidad no válida`; if (e.items) for (let i = 0; i < v.length; i++) { const mal = valida(e.items, v[i], `${en}[${i}]`); if (mal) return mal; } }
  if (t === 'object') { for (const k of e.required || []) if (!Object.hasOwn(v, k)) return `${en}: falta ${k}`; for (const [k, x] of Object.entries(v)) { const s = e.properties?.[k] || (typeof e.additionalProperties === 'object' ? e.additionalProperties : null); if (s) { const mal = valida(s, x, `${en}.${k}`); if (mal) return mal; } else if (e.additionalProperties === false) return `${en}: sobra ${k}`; } }
  return '';
}
const num = { type: 'number' }, ent = (minimum = 0, maximum = 1e9) => ({ type: 'integer', minimum, maximum }), txt = (maxLength = 60) => ({ type: 'string', maxLength }), si = { type: 'boolean' }, obj = (properties, required = Object.keys(properties), extra = false) => ({ type: 'object', properties, required, additionalProperties: extra });
const DIF = { type: 'string', enum: ['NORMAL', 'DIFICIL', 'PESADILLA', 'INFIERNO'] };
/** Un punto o una captura. El interior lo entiende el núcleo; aquí se comprueba lo que haría daño si falta. */
export const PUNTO = { type: 'object', required: ['v', 'indice', 'semilla', 'dificultad', 'est', 'castillo', 'pads', 'trabajadores', 'tesoros', 'ids'], properties: { v: ent(1, 2), indice: ent(0, 99), semilla: ent(0, 4294967295), dificultad: DIF, ids: ent(), est: { type: 'object', required: ['oleada', 'oro', 'comida', 't'], properties: { oleada: ent(0, 9999), oro: num, comida: num, t: num } }, castillo: { type: 'object', required: ['hp', 'maxHp', 'nivel'] }, pads: { type: 'array', maxItems: 80, items: { type: 'object', required: ['id', 'tipo', 'nivel'] } }, trabajadores: { type: 'array', maxItems: 60 }, tesoros: { type: 'array', maxItems: 60 }, enemigos: { type: 'array', maxItems: 900 } } };
const FILA = { type: 'array', minItems: 4, maxItems: 7 }, FILAS = { type: 'array', maxItems: 200000, items: FILA };
export const DOCUMENTOS = Object.freeze({
  PREPARATIVOS: ESQUEMA_PREPARATIVOS, LEGADO: ESQUEMA_LEGADO,
  PERFIL: obj({ alias: { type: 'string', minLength: 1, maxLength: 16 }, avatar: txt(20) }),
  AJUSTES: obj({ activo: txt(60) }, ['activo'], true),
  PROGRESO: obj({ estrellas: { type: 'object', additionalProperties: ent(0, 3) }, record: { type: 'object', additionalProperties: ent() }, dificultad: DIF, ritmo: { type: 'number', minimum: 0.5, maximum: 3 }, cristales: ent(), compras: { type: 'array', items: txt(20), maxItems: 200 }, q: txt(20), talisman: { type: ['string', 'null'] } }, ['estrellas', 'record', 'dificultad', 'ritmo', 'cristales', 'compras', 'q'], true),
  PARTIDA: obj({ v: ent(1, 2), perdida: si, puntos: { type: 'array', minItems: 1, maxItems: 8, items: PUNTO }, registro: FILAS }, ['v', 'perdida', 'puntos'], true),
  RESULTADO: obj({ dia: num, nivel: ent(1, 99), dificultad: DIF, gana: si, oleada: ent(0, 9999) }, ['dia', 'nivel', 'dificultad', 'gana', 'oleada'], true),
  REPETICION: obj({ v: ent(1, 1), reglas: txt(12), indice: ent(0, 99), semilla: ent(0, 4294967295), dificultad: DIF, crea: { type: 'object' }, filas: FILAS, pasos: ent(0, 4e6), huella: ent(0, 4294967295) }, ['v', 'reglas', 'indice', 'semilla', 'dificultad', 'crea', 'filas', 'pasos', 'huella'], true),
  RESCATE: obj({ v: ent(1, 1), reglas: txt(12), original: { type: 'object' }, desde: ent(0, 4e6), filas: FILAS, pasos: ent(0, 4e6), huella: ent(0, 4294967295), gana: si, fase: txt(12) }, ['v', 'reglas', 'original', 'desde', 'filas', 'pasos', 'huella'], true), HOGAR: obj({ vistos: { type: 'object', additionalProperties: obj({ visto: ent(), caidos: ent() }) }, traje: txt(20), mascota: { type: ['string', 'null'], maxLength: 20 }, limite: ent() }, ['vistos'], true), VARIANTE: { type: 'object' },
});
