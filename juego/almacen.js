// El disco del navegador (IndexedDB). Todo se lee al abrir y se escribe en transacciones: un corte de luz deja lo último entero o lo anterior entero.
// Cada documento guarda su generación anterior. Si no se puede escribir, se juega igual en memoria y se avisa.
import { DOCUMENTOS, valida } from './esquemas.js';
export const PROYECTO = 'refugio-estelar', HEREDADO = 'heredado', APARATO = 'aparato', MODO = Object.freeze({ DISCO: 'DISCO', MEMORIA: 'MEMORIA', LLENO: 'LLENO' });
const BASE = 'refugio-estelar', TABLA = 'documentos', FORMATO = 1, clave = (perfil, tipo, id) => `${perfil}|${tipo}|${id}`;
export const nuevoId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const pide = (q) => new Promise((si, no) => { q.onsuccess = () => si(q.result); q.onerror = () => no(q.error); });
async function abrirBase(idb) {
  const q = idb.open(BASE, 1); q.onupgradeneeded = () => { const t = q.result.createObjectStore(TABLA, { keyPath: ['proyecto_id', 'perfil_id', 'tipo', 'id'] }); t.createIndex('por_fecha', ['proyecto_id', 'perfil_id', 'tipo', 'updated_at']); };
  const base = await Promise.race([pide(q), new Promise((_, no) => { q.onblocked = () => no(new Error('ocupada')); setTimeout(() => no(new Error('tarda demasiado')), 4000); })]); base.onversionchange = () => base.close(); return base;
}
/** `alFallar(modo)` avisa si deja de poder guardar. */
export async function abrirAlmacen({ idb = null, alFallar = () => {} } = {}) {
  const docs = new Map(), recuperados = []; let base = null, modo = MODO.MEMORIA, cola = new Map(), marcha = Promise.resolve(), prevista = false;
  try {
    base = await abrirBase(idb || globalThis.indexedDB); for (const d of await pide(base.transaction(TABLA).objectStore(TABLA).getAll())) {
      if (d.proyecto_id !== PROYECTO || d.deleted_at || !DOCUMENTOS[d.tipo]) continue; const mal = d.formato !== FORMATO ? 'formato' : valida(DOCUMENTOS[d.tipo], d.datos);
      if (mal) { recuperados.push(`${d.tipo}: ${mal}`); if (d.anterior == null || valida(DOCUMENTOS[d.tipo], d.anterior)) continue; d.datos = d.anterior; }
      docs.set(clave(d.perfil_id, d.tipo, d.id), d);
    } modo = MODO.DISCO;
  } catch { base = null; }
  const fallo = (e) => { modo = e?.name === 'QuotaExceededError' ? MODO.LLENO : MODO.MEMORIA; alFallar(modo); };
  function volcar() { // todo lo pedido en el mismo instante va en una sola transacción
    prevista = false; const L = [...cola.values()]; cola = new Map(); if (!base || !L.length) return;
    marcha = marcha.then(() => new Promise((si) => { try { const t = base.transaction(TABLA, 'readwrite', { durability: 'strict' }), s = t.objectStore(TABLA); for (const d of L) s.put(d); t.oncomplete = () => { if (modo !== MODO.DISCO) { modo = MODO.DISCO; alFallar(modo); } si(); }; t.onabort = t.onerror = () => { fallo(t.error); for (const d of L) if (!cola.has(clave(d.perfil_id, d.tipo, d.id))) cola.set(clave(d.perfil_id, d.tipo, d.id), d); si(); }; } catch (e) { fallo(e); si(); } }));
  }
  const apuntar = (d) => { cola.set(clave(d.perfil_id, d.tipo, d.id), d); if (!prevista) { prevista = true; queueMicrotask(volcar); } };
  const yo = {
    modo: () => modo, recuperados, leer: (perfil, tipo, id = 'actual') => { const d = docs.get(clave(perfil, tipo, id)); return d ? structuredClone(d.datos) : null; },
    lista: (perfil, tipo) => [...docs.values()].filter((d) => d.tipo === tipo && (perfil === '*' || d.perfil_id === perfil)).sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : 1)).map((d) => ({ id: d.id, perfil_id: d.perfil_id, created_at: d.created_at, datos: structuredClone(d.datos) })),
    /** Guarda y devuelve true; si los datos no cumplen el esquema, no toca nada. */
    guardar(perfil, tipo, id, datos, { creado } = {}) {
      const limpio = JSON.parse(JSON.stringify(datos)), mal = valida(DOCUMENTOS[tipo], limpio); if (mal) { console.warn(`No se guarda ${tipo}: ${mal}`); return false; } const k = clave(perfil, tipo, id), antes = docs.get(k), ahora = Date.now();
      const d = { id, proyecto_id: PROYECTO, perfil_id: perfil, tipo, formato: FORMATO, generacion: (antes?.generacion || 0) + 1, datos: limpio, anterior: antes ? antes.datos : null, created_at: antes?.created_at ?? creado ?? ahora, updated_at: ahora, deleted_at: null, created_by: perfil }; docs.set(k, d); apuntar(d); return true;
    },
    borrar(perfil, tipo, id = 'actual') { const k = clave(perfil, tipo, id), d = docs.get(k); if (!d) return; docs.delete(k); apuntar({ ...d, datos: null, anterior: d.datos, deleted_at: Date.now(), updated_at: Date.now() }); },
    /** Espera a que todo lo pedido esté en el disco. */
    async terminar() { volcar(); await marcha; return modo; },
    /** Copia de un perfil en texto, para guardarla fuera del navegador. */
    exportar: (perfil) => JSON.stringify({ que: 'refugio-estelar-copia', formato: FORMATO, dia: new Date().toISOString(), docs: [...docs.values()].filter((d) => d.perfil_id === perfil).map(({ id, tipo, datos, created_at }) => ({ id, tipo, datos, created_at })) }),
    /** Mete una copia en un perfil. Lo que no cumpla el esquema no entra. Repetirla no duplica nada. */
    importar(perfil, texto) { if (texto.length > 4e7) throw new Error('El archivo es demasiado grande'); let c; try { c = JSON.parse(texto); } catch { throw new Error('El archivo está dañado'); } if (c?.que !== 'refugio-estelar-copia' || c.formato !== FORMATO || !Array.isArray(c.docs)) throw new Error('No es una copia de Refugio Estelar'); const mal = c.docs.find((d) => typeof d?.id !== 'string' || !DOCUMENTOS[d.tipo] || valida(DOCUMENTOS[d.tipo], d.datos)); if (mal) throw new Error('La copia tiene datos que no son válidos'); for (const d of c.docs) yo.guardar(perfil, d.tipo, d.id, d.datos, { creado: d.created_at }); return c.docs.length; },
    cerrar: () => base?.close(),
  }; return yo;
}
