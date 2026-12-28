// Un reto más en cada nivel del viaje, siempre el mismo: se puede ganar sin cumplirlo, y cumplirlo da cristales una sola vez.
import { TIPO } from './niveles.js';
import { PRIMERO, TODOS } from './viaje.js';
export const PREMIO_OBJETIVO = 15;
const torres = (p) => p.pads.filter((q) => q.tipo === TIPO.TORRE && q.nivel > 0 && !q.prestada), barreras = (p) => p.pads.filter((q) => q.tipo === TIPO.BARRERA), sitios = (def, tipo) => def.pads.filter((q) => q.tipo === tipo).length;
const pocas = (def) => Math.max(2, Math.ceil(sitios(def, TIPO.TORRE) * 0.6)), SANO = 0.9;
// En los diez primeros niveles entra poco oro: se pide menos.
const alto = (def) => def.viaje > 10, refugio = (def) => (alto(def) ? 3 : 2), maestra = (def) => (alto(def) ? 5 : 4), ahorro = (def) => (alto(def) ? 600 : 400), cuadrilla = (def) => Math.ceil(def.topeTrabajadores * 2 / 3);
/** `texto(def)`: qué hay que hacer. `mira(p)`: { bien, falla, va }: si se cumple ahora, si ya no se puede y cómo va. */
export const OBJETIVOS = Object.freeze({
  REFUGIO: { texto: (def) => `Mejora el refugio hasta el nivel ${refugio(def)}`, mira: (p) => { const T = refugio(p.def); return { bien: p.castillo.nivel >= T, va: `${Math.min(T, p.castillo.nivel)}/${T}` }; } },
  MURALLA: { vale: (def) => sitios(def, TIPO.BARRERA) > 0, texto: () => 'Termina con todas las barreras en pie', mira: (p) => { const L = barreras(p), n = L.filter((q) => q.nivel > 0 && q.estado !== 'ROTO').length; return { bien: n === L.length, va: `${n}/${L.length}` }; } },
  FIRME: { texto: () => `Que el refugio no baje nunca del ${SANO * 100} %`, mira: (p) => ({ bien: p.est.peor >= SANO, falla: p.est.peor < SANO, va: `${Math.floor(p.est.peor * 100)} %` }) },
  MAESTRA: { texto: (def) => `Termina con una torre de nivel ${maestra(def)}`, mira: (p) => { const T = maestra(p.def), n = Math.max(0, ...torres(p).map((q) => q.nivel)); return { bien: n >= T, va: `${Math.min(n, T)}/${T}` }; } },
  SIN_Q: { texto: () => 'Gana sin usar la habilidad (Q)', mira: (p) => ({ bien: !p.est.meteoros, falla: p.est.meteoros > 0, va: p.est.meteoros ? 'usada' : 'sin usar' }) },
  FUNDE: { vale: (def) => sitios(def, TIPO.TORRE) >= 3, texto: () => 'Funde dos construcciones', mira: (p) => ({ bien: p.est.fusiones > 0, va: `${Math.min(1, p.est.fusiones)}/1` }) },
  POCAS: { vale: (def) => sitios(def, TIPO.TORRE) >= 4, texto: (def) => `Termina con ${pocas(def)} torres como mucho`, mira: (p) => { const n = torres(p).length, tope = pocas(p.def); return { bien: n <= tope, va: `${n}/${tope}` }; } },
  CUADRILLA: { texto: (def) => `Recluta a ${cuadrilla(def)} trabajadores`, mira: (p) => { const T = cuadrilla(p.def); return { bien: p.est.reclutados >= T, va: `${Math.min(T, p.est.reclutados)}/${T}` }; } },
  AHORRO: { texto: (def) => `Termina con ${ahorro(def)} de oro sin gastar`, mira: (p) => { const T = ahorro(p.def); return { bien: p.est.oro >= T, va: `${Math.min(T, Math.floor(p.est.oro))}/${T}` }; } },
  VARIEDAD: { vale: (def) => sitios(def, TIPO.TORRE) >= 3, texto: () => 'Termina con tres clases de torre', mira: (p) => { const n = new Set(torres(p).map((q) => q.rama).filter(Boolean)).size; return { bien: n >= 3, va: `${Math.min(3, n)}/3` }; } },
});
const CLAVES = Object.keys(OBJETIVOS);
/** El de ese nivel, o null en los tres clásicos. Va rotando; si en ese mapa no se puede, toca el siguiente. */
export function objetivoDe(indice) {
  const def = TODOS[indice]; if (indice < PRIMERO || !def) return null; let k = (indice - PRIMERO) * 3 + ((indice - PRIMERO) / 10 | 0); while (OBJETIVOS[CLAVES[k % CLAVES.length]].vale?.(def) === false) k++; const id = CLAVES[k % CLAVES.length]; return { id, texto: OBJETIVOS[id].texto(def), mira: OBJETIVOS[id].mira };
}
/** Con qué nombre se apunta el cobro: uno por nivel, así no se cobra dos veces ni desde dos aparatos. */
export const cobroDe = (indice) => `p:objetivo-${indice - PRIMERO + 1}`;
