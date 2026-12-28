// Qué nombres no se admiten en una tabla que ve todo el mundo: insultos, y los que harían pasar a alguien por quien lleva el juego.
import { normal } from './servicios/sesiones.js';
const RESERVADOS = ['admin', 'administrador', 'moderador', 'sistema', 'soporte', 'oficial', 'refugioestelar', 'anonimo'];
/** Se buscan dentro del nombre, ya sin tildes, espacios ni signos. Solo raíces que no aparecen en nombres corrientes. */
const RAICES = ['mierda', 'cabron', 'gilipoll', 'maricon', 'hijodeput', 'hijueput', 'putamadre', 'pendej', 'malparid', 'gonorrea', 'mamaguev', 'mamahuev', 'cojeculo', 'conodetumadre', 'subnormal', 'violador', 'pedofil', 'nazi', 'hitler', 'fuck', 'nigger', 'nigga', 'faggot', 'cunt', 'bitch', 'whore'];
const CIFRAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' };
export function nombreVale(alias) { const n = normal(alias), letras = n.replace(/[013457]/g, (c) => CIFRAS[c]); return ![n, letras].some((x) => RESERVADOS.includes(x) || RAICES.some((r) => x.includes(r))); }
